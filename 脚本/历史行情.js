// 第二列为腾讯不复权日线 2024-08-30 收盘价，仅作离线起始快照。
const HK_DEFAULTS = {
  '00700':['腾讯控股',382], '09988':['阿里巴巴',81.45], '01810':['小米集团',19.5],
  '03690':['美团',118.2], '00005':['汇丰控股',68.6], '01211':['比亚迪股份',241.2],
  AAPL:['苹果',229], NVDA:['英伟达',119.37], TSLA:['特斯拉',214.11],
  MSFT:['微软',417.14], AMZN:['亚马逊',178.5], GOOGL:['谷歌',163.38]
};
// 收盘日以港大剧情时间为界，且不晚于现实已完成的交易日。
function hkCutoff(world,us,now=Date.now()){
  const iso=String(world.日期).replaceAll('/','-');
  const day=Date.parse(iso+'T00:00:00Z');
  if(!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==iso) throw Error('请先确认剧情日期');
  const local=new Date(now+8*3600000);
  const cap=local.getTime()-(us?(local.getUTCHours()<6?2:1):(local.getUTCHours()<17?1:0))*86400000;
  const last=day-(us ? 1 : /傍晚|夜晚|深夜|夜间/.test(world.时间段)?0:1)*86400000;
  return new Date(Math.min(last,cap)).toISOString().slice(0,10);
}
async function hkHistory(host,k,end){
  if(!k || stockCode(k)!==k) throw Error('无效代码');
  const metaKey='jy:stock:v2:'+k;
  let meta={};
  try { meta=JSON.parse(host.localStorage.getItem(metaKey)||'{}')||{}; } catch {}
  const suffixes=['.OQ','.N','.AM'];
  const symbols=hkCurrency(k)==='港币'?['hk'+k]:suffixes.map(s=>'us'+k+s);
  if(symbols.includes(meta.symbol)) symbols.sort((a,b)=>Number(b===meta.symbol)-Number(a===meta.symbol));
  let name=HK_DEFAULTS[k]?.[0]||String(meta.name||k).slice(0,60);
  const start=new Date(Date.parse(end)-43*86400000).toISOString().slice(0,10);
  const key='jy:prices:v2:'+k;
  const byDay=new Map();
  function add(d,n) {
    if(/^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(n) && n>=.01 && Number.isSafeInteger(Math.round(n*100)))
      byDay.set(d,Math.round(n*100)/100);
  }
  if(HK_DEFAULTS[k]) add('2024-08-30',HK_DEFAULTS[k][1]);
  for(const symbol of symbols){
    try { for(const [d,n] of JSON.parse(host.localStorage.getItem('jy:close:v1:'+symbol)||'[]')) add(d,n); } catch {}
  }
  try { for(const [d,n] of JSON.parse(host.localStorage.getItem(key)||'[]')) add(d,n); } catch {}
  let online=false;
  const abort=new host.AbortController();
  const timeout=host.setTimeout(()=>abort.abort(),5500);
  for(const symbol of symbols) try {
    const url='https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param='+symbol+',day,'+start+','+end+',45,';
    const res=await host.fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:abort.signal});
    if(!res.ok) throw Error();
    const data=(await res.json()).data?.[symbol];
    const rows=data?.day;
    if(Array.isArray(rows)) for(const row of rows){
      if(!Array.isArray(row) || row[0]<start || row[0]>end) continue;
      add(row[0],Number(row[2]));
      if(byDay.get(row[0])===Math.round(Number(row[2])*100)/100) online=true;
    }
    if(online){
      const label=data.qt?.[symbol]?.[1];
      if(typeof label==='string' && label.trim()) name=label.trim().slice(0,60);
      try { host.localStorage.setItem(metaKey,JSON.stringify({symbol,name})); } catch {}
      break;
    }
  } catch { if(abort.signal.aborted) break; }
  host.clearTimeout(timeout);
  const rows=[...byDay].sort(([a],[b])=>a.localeCompare(b));
  if(online) try { host.localStorage.setItem(key,JSON.stringify(rows.slice(-360))); } catch {}
  return {online,name,rows:rows.filter(([d])=>d<=end).slice(-24)};
}
