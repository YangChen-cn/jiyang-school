// 旧档仅有篇数，用一行保留评定权重，避免虚构书目。
function paperList(value){
  const text=Number.isSafeInteger(value)&&value>0?'旧档待补录 × '+value:typeof value==='string'?value:'';
  const entries=new Map();
  for(const line of text.split(/\r?\n/)){
    const raw=line.trim();
    if(!raw) continue;
    const legacy=raw.match(/^旧档待补录 × (\d+)$/);
    const [venue,...parts]=raw.split(/[｜|]/).map(x=>x.trim());
    const title=parts.join('｜')||venue;
    const weight=legacy?Number(legacy[1]):1;
    const key=legacy?'':title.toLowerCase().replace(/\s+/g,' ');
    entries.set(key,{title,venue:parts.length?venue:'',raw,weight:Number.isSafeInteger(weight)?weight:1});
  }
  const rows=[...entries.values()];
  return {rows,text:rows.map(x=>x.raw).join('\n'),count:rows.reduce((n,x)=>n+x.weight,0)};
}
