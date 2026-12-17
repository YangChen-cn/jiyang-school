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
  const symbol=hkCurrency(k)==='港币'?'hk'+k:'us'+k+'.OQ';
  const start=new Date(Date.parse(end)-43*86400000).toISOString().slice(0,10);
  const key='jy:close:v1:'+symbol;
  const byDay=new Map();
  function add(d,n) {
    if(/^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(n) && n>=.01 && n<=100000)
      byDay.set(d,Math.round(n*100)/100);
  }
  add('2024-08-30',HK_TAPE[k][1]);
  try { for(const [d,n] of JSON.parse(host.localStorage.getItem(key)||'[]')) add(d,n); } catch {}
  let online=false;
  const abort=new host.AbortController();
  const timeout=host.setTimeout(()=>abort.abort(),5500);
  try {
    const url='https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param='+symbol+',day,'+start+','+end+',45,';
    const res=await host.fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:abort.signal});
    if(!res.ok) throw Error();
    const rows=(await res.json()).data[symbol].day;
    if(Array.isArray(rows)) for(const row of rows){
      if(!Array.isArray(row) || row[0]<start || row[0]>end) continue;
      add(row[0],Number(row[2]));
      if(byDay.get(row[0])===Math.round(Number(row[2])*100)/100) online=true;
    }
  } catch {} finally { host.clearTimeout(timeout); }
  const rows=[...byDay].sort(([a],[b])=>a.localeCompare(b));
  if(online) try { host.localStorage.setItem(key,JSON.stringify(rows.slice(-360))); } catch {}
  return {online,rows:rows.filter(([d])=>d<=end).slice(-24)};
}
