// 两个独立脚本共享同一结算器。汇总用港元，现金与总成本在计算时转为分。
function stockCode(input){
  const raw=String(input??'').trim().toUpperCase();
  const hk=raw.match(/^(?:HK[:.]?)?(\d{1,5})(?:\.HK)?$/);
  if(hk && Number(hk[1])) return hk[1].padStart(5,'0');
  const us=raw.replace(/^US[:.]/,'').replace(/\.US$/,'').replace('-','.');
  return /^[A-Z]{1,8}(?:\.[A-Z]{1,2})?$/.test(us)?us:'';
}
function stockDay(value){
  const m=String(value??'').trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if(!m) return '';
  const iso=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
  const date=new Date(iso+'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(iso)?iso:'';
}
function averageEntry(h){
  return Number.isFinite(h.成本) ? h.成本/h.股数 : h.平均买入价;
}
function normalizePortfolio(base){
  const a=JSON.parse(JSON.stringify(base));
  for(const [k,h] of Object.entries(a.持仓)){
    h.名称 ||= k;
    h.平均买入价=averageEntry(h);
    delete h.成本;
    h.现价 ??= a.行情?.[k] ?? Math.round(100*h.平均买入价)/100;
    h.报价日=stockDay(h.报价日??a.报价日?.[k]);
  }
  delete a.行情;
  delete a.报价日;
  return a;
}
function trackShares(a,date){
  const day=stockDay(date);
  if(!day) return;
  const book=(a.股息??={持股:{},到账:{}}).持股;
  for(const k of new Set([...Object.keys(book),...Object.keys(a.持仓)])){
    if(!k || stockCode(k)!==k) continue;
    const history=book[k]??={},qty=a.持仓[k]?.股数||0;
    const last=Object.keys(history).sort().at(-1);
    if(history[last]!==qty) history[day]=qty;
  }
}
function dividendIncome(a,code){
  let cents=0;
  for(const [id,r] of Object.entries(a.股息?.到账||{})){
    const k=id.split('@')[0];
    if(!code) cents+=hkEquivalent(k,Math.round(r.净额*100));
    else if(k===code) cents+=Math.round(r.净额*100);
  }
  return cents/100;
}
function hkAccount() {
  return {已开启:true,市值:0,持仓:{},已实现:0,浮盈:0,总盈亏:0,最近成交:[],指令:[],盈亏线:[0]};
}
function hkCurrency(k) { return /^\d/.test(k)?'港币':'美元'; }
function hkEquivalent(k,cents) { return Math.round(cents*HK_FX[hkCurrency(k)]/100); }
// 公告日历与持仓分离。旧版内置的 SCHD 事件离线仍可用。
const splitSeed={SCHD:[['2024-10-11',3,1]]};
function splitEvents(k,host=globalThis,ledger){
  const days=new Map();
  let rows;
  try{rows=JSON.parse(host.localStorage.getItem('jy:splits:1:'+k))?.rows;}catch{}
  for(const [day,to,from] of [...(Array.isArray(rows)?rows:[]),...(splitSeed[k]||[])]){
    if(day && stockDay(day)===day && [to,from].every(v=>Number.isFinite(v)&&v>0) && to!==from)
      days.set(day,[day,to,from]);
  }
  for(const [id,[to,from]] of Object.entries(ledger?.拆并||{})){
    if(id.startsWith(k+'@')) days.set(id.split('@')[1],[id.split('@')[1],to,from]);
  }
  return [...days.values()].sort(([a],[b])=>a.localeCompare(b));
}
function applySplits(a,date,host=globalThis,manual=null){
  const today=stockDay(date);
  let changed=false;
  for(const [k,h] of Object.entries(a.持仓)){
    const events=manual?(manual.k===k?[manual.row]:[]):splitEvents(k,host);
    for(const [day,to,from] of events){
      const key=k+'@'+day;
      if(!today || (hkCurrency(k)==='美元'?today<=day:today<day) ||
        a.股息?.拆并?.[key] || (key==='SCHD@2024-10-11' && a.股息?.SCHD拆股)) continue;
      const history=a.股息?.持股?.[k]||{};
      const prior=Object.keys(history).filter(d=>d<day).sort().at(-1);
      const qty=prior?history[prior]:(h.报价日 && h.报价日<day?h.股数:0);
      if(!qty || Object.entries(history).some(([d,n])=>d>=day && !n)) continue;
      const delta=qty*(to/from-1);
      const adjust=n=>Number((n+delta).toFixed(10));
      const after=adjust(h.股数);
      if(!(after>0 && after<=Number.MAX_SAFE_INTEGER) || Object.entries(history).some(([d,n])=>d>=day&&adjust(n)<=0)) continue;
      const basis=Math.round(h.平均买入价*h.股数*100);
      h.股数=after;
      h.平均买入价=basis/100/after;
      if(h.报价日<day) h.现价=Math.max(.01,Math.round(h.现价*100*from/to)/100);
      const ledger=a.股息??={持股:{},到账:{}};
      ledger.持股[k]=history;
      history[day]??=qty;
      for(const d of Object.keys(history)) if(d>=day) history[d]=adjust(history[d]);
      (ledger.拆并??={})[key]=[to,from];
      changed=true;
    }
  }
  return changed;
}
function latestSplit(a,k){
  const days=Object.keys(a.股息?.拆并||{}).filter(key=>key.startsWith(k+'@')).map(key=>key.split('@')[1]);
  if(k==='SCHD' && a.股息?.SCHD拆股) days.push('2024-10-11');
  return days.sort().at(-1)||'';
}
function hkSettle(player, orders, date, feed=false) {
  const base=player.投资;
  const wallet={...player.钱包};
  const conversions=[];
  function pay(currency,amount) {
    if(!Object.hasOwn(HK_FX,currency) || !Number.isSafeInteger(amount) || amount<=0) throw Error('付款币种或金额无效');
    const remaining=amount-cents(wallet[currency]);
    if(remaining<=0){wallet[currency]=Math.abs(remaining)/100;return;}
    wallet[currency]=0;
    let need=remaining*HK_FX[currency];
    if(!Number.isSafeInteger(need)) throw Error('金额超出范围');
    for(const [key,rate] of Object.entries(HK_FX)){
      if(key===currency || need<=0) continue;
      const used=Math.min(cents(wallet[key]),Math.ceil(need/rate));
      if(!used) continue;
      wallet[key]=(cents(wallet[key])-used)/100;
      conversions.push(key+' '+(used/100).toFixed(2));
      need-=used*rate;
    }
    if(need>0) throw Error('三币现金不足，未扣款');
    wallet[currency]=Math.floor(Math.abs(need)/HK_FX[currency])/100;
  }
  const a = normalizePortfolio(base);
  applySplits(a,date);
  if (!a.已开启 || !Array.isArray(orders)) throw Error('请检查账户和指令格式');
  const cents = x => Math.round(x*100);
  for(const o of orders) {
    if(o?.操作==='支付'){
      if(!Number.isFinite(o.金额)||cents(o.金额)/100!==o.金额) throw Error('付款金额无效');
      pay(o.币种,cents(o.金额)); continue;
    }
    const k=stockCode(o?.代码);
    if(!k) throw Error('请填写港股数字代码或美股交易代码');
    const currency=hkCurrency(k);
    const p=a.持仓[k] || {股数:0,平均买入价:0};
    const side=o?.操作, price=o?.价格 ?? p.现价, qty=o?.股数;
    const name=String(o?.名称||'').trim().slice(0,60);
    if(!Number.isFinite(price) || price<=0 || !Number.isSafeInteger(cents(price)) || cents(price)/100!==price) throw Error('价格须为正数，最多两位小数');
    if(!p.名称 || p.名称===k) p.名称=name||k;
    if(side==='报价' || p.现价!==price){
      p.现价=price;
      p.报价日=(feed && o.行情日) || stockDay(date);
    }
    if(side==='报价') continue;
    if(!['买入','卖出'].includes(side) || !(side==='卖出' && qty===p.股数) && (!Number.isSafeInteger(qty) || qty<1 || qty>10000000)) throw Error('股数须为正整数');
    const value=Math.round(cents(price)*qty);
    if(!Number.isSafeInteger(value)) throw Error('成交额超出范围');
    const basis=cents(p.平均买入价*p.股数);
    let gain=0;
    if(side==='买入') {
      pay(currency,value);
      a.持仓[k]={...p,股数:p.股数+qty,平均买入价:(basis+value)/100/(p.股数+qty)};
    } else {
      if(qty>p.股数) throw Error('可卖股数不足');
      const cost=Math.round(basis*(qty/p.股数));
      gain=value-cost;
      const {book,incomplete}=saleHistory(a);
      recordSale(book,k,cost,gain);
      a.卖出汇总=book;
      if(incomplete) a.历史缺失=true;
      a.已实现=(cents(a.已实现)+hkEquivalent(k,gain))/100;
      wallet[currency]=(cents(wallet[currency])+value)/100;
      if(qty===p.股数) delete a.持仓[k];
      else a.持仓[k]={...p,股数:p.股数-qty,平均买入价:(basis-cost)/100/(p.股数-qty)};
    }
    a.最近成交=[{日期:String(date||'').slice(0,10),操作:side,代码:k,名称:p.名称,股数:qty,价格:price,...(side==='卖出'?{盈亏:gain/100}:{})},...a.最近成交].slice(0,5);
  }
  let market=0, floating=0;
  for(const [k,p] of Object.entries(a.持仓)){
    const value=Math.round(cents(p.现价)*p.股数);
    market+=hkEquivalent(k,value);
    floating+=hkEquivalent(k,value-cents(p.平均买入价*p.股数));
  }
  a.市值=market/100;
  a.浮盈=floating/100;
  trackShares(a,date);
  a.总盈亏=(floating+cents(a.已实现)+cents(dividendIncome(a)))/100;
  if(!Number.isSafeInteger(cents(a.总盈亏)) || Object.keys(HK_FX).some(k=>!Number.isSafeInteger(cents(wallet[k])) || wallet[k]<0)) throw Error('金额超出模拟范围');
  a.盈亏线=[...a.盈亏线,a.总盈亏].slice(-24);
  a.指令=[];
  delete a.提示;
  if(conversions.length) a.提示='自动换汇扣除 '+conversions.join('、');
  player.钱包=wallet;
  player.投资=a;
}
function normalizePendingOrder(o) {
  const cents = x => Math.round(x*100);
  if(!o || typeof o!=='object') throw Error('请检查账户和指令格式');
  if(o.操作==='支付'){
    if(!Object.hasOwn(HK_FX,o.币种) || !Number.isFinite(o.金额) || o.金额<=0 || !Number.isSafeInteger(cents(o.金额)) || cents(o.金额)/100!==o.金额) throw Error('付款币种或金额无效');
    return {操作:'支付',币种:o.币种,金额:o.金额};
  }
  const k=stockCode(o.代码);
  if(!k) throw Error('请填写港股数字代码或美股交易代码');
  const side=o.操作;
  const name=String(o.名称||'').trim().slice(0,60);
  const clean={操作:side,代码:k};
  if(name) clean.名称=name;
  if(side==='报价'){
    if(!Number.isFinite(o.价格) || o.价格<=0 || !Number.isSafeInteger(cents(o.价格)) || cents(o.价格)/100!==o.价格) throw Error('价格须为正数，最多两位小数');
    clean.价格=o.价格;
    return clean;
  }
  if(!['买入','卖出'].includes(side)) throw Error('请检查账户和指令格式');
  const qty=o.股数;
  if(!Number.isSafeInteger(qty) || qty<1 || qty>10000000) throw Error('股数须为正整数');
  clean.股数=qty;
  if(o.价格!=null){
    if(!Number.isFinite(o.价格) || o.价格<=0 || !Number.isSafeInteger(cents(o.价格)) || cents(o.价格)/100!==o.价格) throw Error('价格须为正数，最多两位小数');
    clean.价格=o.价格;
  }
  return clean;
}
function settleHkStory(state, before) {
  if(!state?.主角 || !before?.主角) return;
  const old=before.主角.投资;
  if(!old) { delete state.主角.投资; return; }
  const orders=state.主角.投资?.指令;
  const active=old.已开启 && state.世界?.当前校区==='香港大学' && before.世界?.当前校区==='香港大学';
  const oldPending=Array.isArray(old.待结算)?old.待结算.map(o=>({...o})):[];
  state.主角.投资={...normalizePortfolio(old),指令:[]};
  if(oldPending.length) state.主角.投资.待结算=oldPending;
  else delete state.主角.投资.待结算;
  if(active) trackShares(state.主角.投资,before.世界.日期);
  if(active && applySplits(state.主角.投资,state.世界.日期)){
    hkSettle(state.主角,[],state.世界.日期);
  }
  if(!active || !orders?.length) return;
  const hasUnpriced=orders.some(o=>(o?.操作==='买入'||o?.操作==='卖出') && o?.价格==null);
  if(!oldPending.length && !hasUnpriced){
    try { hkSettle(state.主角,orders,state.世界.日期); }
    catch(e) { state.主角.投资.提示='本轮未结算：'+e.message; }
    return;
  }
  try {
    const normalizedOrders=orders.map(normalizePendingOrder);
    const firstDeferred=oldPending.length?0:normalizedOrders.findIndex(o=>(o.操作==='买入'||o.操作==='卖出') && o.价格==null);
    let syncHint='';
    if(firstDeferred>0){
      hkSettle(state.主角,normalizedOrders.slice(0,firstDeferred),state.世界.日期);
      syncHint=state.主角.投资.提示||'';
    }
    const pending=[...oldPending,...normalizedOrders.slice(firstDeferred)];
    state.主角.投资.待结算=pending;
    const desc=pending.filter(o=>o.操作==='买入'||o.操作==='卖出').map(o=>o.操作+' '+(o.名称||o.代码)+' × '+o.股数+' 股').join('、');
    const pendingHint='待自动拉取行情结算：'+(desc||pending.length+' 笔指令');
    state.主角.投资.提示=syncHint?syncHint+'；'+pendingHint:pendingHint;
  } catch(e) {
    state.主角.投资.提示='本轮未结算：'+e.message;
  }
}
