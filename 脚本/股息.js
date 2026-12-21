// 行情缓存只放公开日历。持股资格与入账记录属于各自的消息楼层。
async function dividendCalendar(host,k,force){
  const key='jy:div:v1:'+k,us=hkCurrency(k)==='美元';
  let saved;
  try { saved=JSON.parse(host.localStorage.getItem(key)); } catch {}
  const cached=Array.isArray(saved?.rows)?saved.rows:[];
  if(!force && Date.now()-saved?.time<86400000) return {rows:cached};
  async function request(url){
    const ctrl=new host.AbortController(),timer=host.setTimeout(()=>ctrl.abort(),4000);
    try {
      const res=await host.fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});
      if(res.status===404) return null;
      if(!res.ok) throw Error('HTTP '+res.status);
      return await res.json();
    }finally{ host.clearTimeout(timer); }
  }
  try{
    const paths=us?['s/'+k,'e/'+k]:['a/HKG-'+k.replace(/^0/,'')];
    let history;
    for(const path of paths){
      history=(await request('https://api.stockanalysis.com/api/symbol/'+path+'/dividend'))?.data?.history;
      if(Array.isArray(history) && history.length) break;
    }
    if(!Array.isArray(history)) throw Error('未取得派息日历');
    const rows=[];
    for(const r of history){
      const ex=stockDay(r.dt),pay=stockDay(r.pay);
      const match=String(r.amt).match(us?/^\$([\d.]+)$/:/^([\d.]+) HKD$/);
      if(!ex || !pay || pay<ex || !match || !(Number(match[1])>0)) continue;
      rows.push({ex,pay,amount:Number(match[1])});
    }
    if(history.length && !rows.length) throw Error('缺少有效派息日或金额');
    // 美股历史每股金额按当时单位核验。拆股后的调整金额不能直接乘旧股数。
    if(us && rows.length){
      const query="SELECT act_symbol,ex_date,amount FROM dividend WHERE act_symbol='"+k+"' ORDER BY ex_date DESC LIMIT 100";
      const raw=await request('https://www.dolthub.com/api/v1alpha1/post-no-preference/stocks/master?q='+encodeURIComponent(query));
      if(!Array.isArray(raw?.rows)) throw Error('未核实每股股息');
      for(const r of rows){
        const item=raw.rows.find(x=>x.act_symbol===k && x.ex_date===r.ex);
        if(item && Number(item.amount)>0) r.amount=Number(item.amount);
        else r.unverified=true;
      }
    }
    const merged=new Map(cached.map(r=>[r.ex,r]));
    for(const r of rows) if(!r.unverified || !merged.has(r.ex)) merged.set(r.ex,r);
    const result=[...merged.values()].sort((a,b)=>a.ex.localeCompare(b.ex));
    try{host.localStorage.setItem(key,JSON.stringify({time:Date.now(),rows:result}));}catch{}
    return {rows:result};
  }catch(e){
    return {rows:cached,error:k+' · '+(/^HTTP |^未|^缺少/.test(e.message)?e.message:'查询超时或连接失败')+(cached.length?'，沿用缓存':'')};
  }
}
async function dividendPlan(host,a,date,force=false){
  const today=stockDay(date),due=[],waiting=[],errors=[];
  const codes=Object.keys(a.股息?.持股||{}).filter(k=>stockCode(k)===k);
  for(let i=0;i<codes.length;i+=6){
    await Promise.all(codes.slice(i,i+6).map(async k=>{
      const changes=a.股息.持股[k];
      const days=Object.keys(changes).sort();
      if(!days.some(d=>d<today && changes[d]>0)) return;
      const {rows,error}=await dividendCalendar(host,k,force);
      if(error) errors.push(error);
      for(const r of rows){
        if(!r || !r.ex || stockDay(r.ex)!==r.ex || r.ex>today || !r.pay || stockDay(r.pay)!==r.pay || r.pay<r.ex) continue;
        const id=k+'@'+r.ex;
        const qty=changes[days.filter(d=>d<r.ex).at(-1)];
        if(!qty || Object.hasOwn(a.股息.到账,id)) continue;
        if(r.unverified || !Number.isFinite(r.amount) || r.amount<=0){errors.push(k+' · '+r.ex+' 每股股息待核实');continue;}
        (r.pay<=today?due:waiting).push({...r,k,id,qty});
      }
    }));
  }
  due.sort((x,y)=>x.pay.localeCompare(y.pay)||x.id.localeCompare(y.id));
  return {due,waiting,errors};
}
function applyDividends(player,plan,date,prices){
  let count=0;
  for(const {k,id,qty,pay,amount} of plan.due){
    const ledger=player.投资.股息;
    if(Object.hasOwn(ledger.到账,id)) continue;
    const currency=hkCurrency(k),rate=ledger.税率?.[currency]??0;
    const gross=Math.round(amount*qty*100);
    if(!Number.isSafeInteger(gross) || gross<0 || !(rate>=0 && rate<=100)) throw Error('股息金额或税率异常');
    const net=gross-Math.round(gross*rate/100);
    const cash=Math.round((player.钱包[currency]??0)*100)+net;
    if(!Number.isSafeInteger(cash)) throw Error('钱包金额超出范围');
    player.钱包[currency]=cash/100;
    const row=ledger.到账[id]={日期:pay,股数:qty,税前:gross/100,净额:net/100};
    const price=prices.get(k);
    const shares=ledger.再投 && price && player.投资.持仓[k]?Math.floor(net/Math.round(price[1]*100)):0;
    if(shares>0){
      row.再投=shares;
      hkSettle(player,[{操作:'买入',代码:k,股数:shares,价格:price[1],行情日:price[0]}],date,true);
    }
    count++;
  }
  if(count){
    const notice=player.投资.提示;
    hkSettle(player,[],date);
    player.投资.提示='已入账 '+count+' 笔股息'+(notice?' · '+notice:'');
  }
  return count;
}
