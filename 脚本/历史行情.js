// 第二列为腾讯不复权日线 2024-08-30 收盘价，仅作离线起始快照。
const HK_DEFAULTS = {
  '00700':['腾讯控股',382], '09988':['阿里巴巴',81.45], '01810':['小米集团',19.5],
  '03690':['美团',118.2], '00005':['汇丰控股',68.6], '01211':['比亚迪股份',241.2],
  AAPL:['苹果',229], NVDA:['英伟达',119.37], TSLA:['特斯拉',214.11],
  MSFT:['微软',417.14], AMZN:['亚马逊',178.5], GOOGL:['谷歌',163.38]
};
// 收盘日以港大剧情时间为界，且不晚于现实已完成的交易日。
function hkCutoff(world,us,now=Date.now()){
  const iso=stockDay(world.日期);
  const day=Date.parse(iso+'T00:00:00Z');
  if(!iso) throw Error('请先确认剧情日期');
  const local=new Date(now+8*3600000);
  const cap=local.getTime()-(us?(local.getUTCHours()<6?2:1):(local.getUTCHours()<17?1:0))*86400000;
  const last=day-(us ? 1 : /傍晚|夜晚|深夜|夜间/.test(world.时间段)?0:1)*86400000;
  return new Date(Math.min(last,cap)).toISOString().slice(0,10);
}
// 每日按代码批量缓存公开事件，不发送持仓或钱包。
async function loadSplitCalendar(host,codes,force=false){
  const keys=[...new Set(codes)].filter(k=>{
    if(!k || stockCode(k)!==k || hkCurrency(k)!=='美元') return false;
    try{if(!force && Date.now()-JSON.parse(host.localStorage.getItem('jy:splits:1:'+k))?.time<86400000) return false;}catch{}
    return true;
  });
  const failed=[];
  for(let i=0;i<keys.length;i+=16){
    const group=keys.slice(i,i+16);
    const q="SELECT act_symbol,ex_date,to_factor,for_factor FROM split WHERE act_symbol IN ('"+group.join("','")+"')";
    const abort=new host.AbortController(),timer=host.setTimeout(()=>abort.abort(),6000);
    try{
      const res=await host.fetch('https://www.dolthub.com/api/v1alpha1/post-no-preference/stocks/master?q='+encodeURIComponent(q),
        {signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(!res.ok) throw Error();
      const data=await res.json();
      if(data.query_execution_status!=='Success'||!Array.isArray(data.rows)) throw Error();
      for(const k of group){
        const rows=data.rows.filter(r=>r.act_symbol===k).map(r=>[r.ex_date,Number(r.to_factor),Number(r.for_factor)]);
        host.localStorage.setItem('jy:splits:1:'+k,JSON.stringify({time:Date.now(),rows}));
      }
    }catch{failed.push(...group);}
    finally{host.clearTimeout(timer);}
  }
  return failed;
}
async function hkHistory(host,k,end,holding,mode='auto',ledger){
  if(!k || stockCode(k)!==k) throw Error('无效代码');
  if(!stockDay(end) || stockDay(end)!==end) throw Error('无效行情日期');
  const metaKey='jy:stock:v2:'+k;
  let meta={};
  try { meta=JSON.parse(host.localStorage.getItem(metaKey)||'{}')||{}; } catch {}
  const suffixes=['.OQ','.N','.AM'];
  const symbols=hkCurrency(k)==='港币'?['hk'+k]:suffixes.map(s=>'us'+k+s);
  if(symbols.includes(meta.symbol)) symbols.sort((a,b)=>Number(b===meta.symbol)-Number(a===meta.symbol));
  let name=HK_DEFAULTS[k]?.[0]||String(meta.name||k).slice(0,60);
  const start=new Date(Date.parse(end)-43*86400000).toISOString().slice(0,10);
  const splits=splitEvents(k,host,ledger);
  const key=(splits.length?'jy:prices:v4:':'jy:prices:v2:')+k;
  const byDay=new Map();
  function add(d,n) {
    if(/^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(n) && n>=.01 && Number.isSafeInteger(Math.round(n*100)))
      byDay.set(d,Math.round(n*100)/100);
  }
  if(HK_DEFAULTS[k]) add('2024-08-30',HK_DEFAULTS[k][1]);
  if(!splits.length) for(const symbol of symbols){
    try { for(const [d,n] of JSON.parse(host.localStorage.getItem('jy:close:v1:'+symbol)||'[]')) add(d,n); } catch {}
  }
  try { for(const [d,n] of JSON.parse(host.localStorage.getItem(key)||'[]')) add(d,n); } catch {}
  // 周末沿用周五。无价指令只接受目标日缓存，或联网核实过的近期休市前报价。
  const target=new Date(end+'T00:00:00Z');
  const weekday=target.getUTCDay();
  if(weekday===0 || weekday===6) target.setUTCDate(target.getUTCDate()-(weekday===0?2:1));
  const expected=target.toISOString().slice(0,10);
  let verified='',source='本地记录';
  const errors=[];
  const request=async(url,signal)=>{
    let res;
    try { res=await host.fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal}); }
    catch { throw Error(signal.aborted?'请求超时':'连接失败或浏览器跨域限制'); }
    if(!res.ok) throw Error('HTTP '+res.status);
    try { return await res.json(); }
    catch { throw Error(signal.aborted?'请求超时':'返回格式异常'); }
  };
  const accept=(day,price)=>{
    if(typeof day!=='string'||day<start||day>end||stockDay(day)!==day||!(price>0)) return;
    add(day,price);
    if(byDay.get(day)===Math.round(price*100)/100 && day>verified) verified=day;
  };
  const abort=new host.AbortController();
  const timeout=host.setTimeout(()=>abort.abort(),5500);
  const tencent=mode==='auto'||mode==='tencent';
  if(tencent) for(const symbol of symbols) try {
    const url='https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param='+symbol+',day,'+start+','+end+',45,';
    const data=(await request(url,abort.signal))?.data?.[symbol];
    const rows=data?.day;
    if(Array.isArray(rows)) for(const row of rows){
      if(!Array.isArray(row) || row[0]<start || row[0]>end) continue;
      accept(row[0],Number(row[2]));
    }
    if(verified){
      source='腾讯';
      const label=data.qt?.[symbol]?.[1];
      if(typeof label==='string' && label.trim()) name=label.trim().slice(0,60);
      try { host.localStorage.setItem(metaKey,JSON.stringify({symbol,name})); } catch {}
      break;
    }
  } catch(e) {
    if(e.message==='HTTP 404') continue;
    errors.push('腾讯 · '+e.message);
    break;
  }
  host.clearTimeout(timeout);
  if(tencent && verified<expected && !errors.length)
    errors.push(verified?'腾讯 · 仅至 '+verified:'腾讯 · 无匹配日线');
  const us=hkCurrency(k)==='美元';
  const feeds=us?['analysis','dolt']:['east','analysis'];
  for(const feed of feeds){
    if(verified>=expected || (mode!=='auto' && mode!==feed)) continue;
    const backup={dolt:'DoltHub',analysis:'Stock Analysis',east:'东方财富'}[feed];
    const before=verified;
    let url;
    if(feed==='dolt'){
      // 只接受已校验的美股代码与 ISO 日期，查询公开历史收盘价。
      const query=`SELECT date,act_symbol,close FROM ohlcv WHERE act_symbol='${k}' AND date='${expected}'`;
      url='https://www.dolthub.com/api/v1alpha1/post-no-preference/stocks/master?q='+encodeURIComponent(query);
    }else if(feed==='analysis'){
      const ticker=us?'s/'+k:'a/HKG-'+k.replace(/^0/,'');
      url='https://api.stockanalysis.com/api/symbol/'+ticker+'/history?range=5Y';
    }else{
      url='https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=116.'+k+'&klt=101&fqt=0&beg='+start.replaceAll('-','')+'&end='+end.replaceAll('-','')+'&fields1=f1,f2,f3&fields2=f51,f52,f53';
    }
    const controller=new host.AbortController();
    const timer=host.setTimeout(()=>controller.abort(),feed==='dolt'?13000:6500);
    try {
      const payload=await request(url,controller.signal);
      const data=payload?.data;
      if(feed==='dolt'){
        if(payload?.query_execution_status!=='Success'||!Array.isArray(payload.rows)) throw Error('历史查询失败');
        for(const row of payload.rows) if(row?.act_symbol===k) accept(row.date,Number(row.close));
      }else if(feed==='analysis' && Array.isArray(data)){
        // 备用源历史价按拆股调整。以同日持仓价或本地收盘价核对单位，拒绝无法核对的大幅偏差。
        const anchor=data.find(r=>r?.t<=end && r.t===holding?.报价日 && r?.c>0 && holding?.现价>0)
          || data.find(r=>r?.t<=end && r.c>0 && byDay.has(r.t));
        let scale=1;
        if(anchor && !splits.length){
          const base=anchor.t===holding?.报价日?holding.现价:byDay.get(anchor.t);
          const ratio=base/anchor.c;
          if(Math.abs(ratio-1)>.02){
            scale=ratio>1?Math.round(ratio):1/Math.round(1/ratio);
            if(Math.abs(ratio/scale-1)>.001) throw Error('报价单位不匹配');
          }
        }
        for(const r of data) if(r?.t>verified || !byDay.has(r?.t)) accept(r?.t,r?.c*splits.reduce((v,[d,to,from])=>r.t<d?v*to/from:v,scale));
      }else if(feed==='east' && data?.code===k && data.market===116){
        for(const line of data.klines){
          const [d,,c]=line.split(',');
          accept(d,Number(c));
        }
        if(verified && data.name) name=String(data.name).slice(0,60);
      }
      if(verified>before){
        source=backup;
        if(verified<expected) errors.push(backup+' · 仅至 '+verified);
      }
      else errors.push(backup+' · 无更新日线');
    } catch(e){ errors.push(backup+' · '+e.message); }
    finally { host.clearTimeout(timer); }
  }
  const rows=[...byDay].sort(([a],[b])=>a.localeCompare(b));
  const recent=rows.filter(([d])=>d<=end).slice(-24);
  const last=recent.at(-1)?.[0];
  const online=!!verified && verified===last && Date.parse(end)-Date.parse(last)<=4*86400000;
  const tradable=(last===expected || online) && !splits.some(([d])=>last<d && d<=end);
  if(verified) try { host.localStorage.setItem(key,JSON.stringify(rows.slice(-360))); } catch {}
  if(!last || last!==verified) source=last?'本地记录':'无报价';
  return {online,name,rows:recent,tradable,source,errors};
}
