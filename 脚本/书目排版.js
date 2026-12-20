function publicationIndex(book){
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const groups=[['SCI','SCI 期刊','JOURNALS'],['顶会','顶级会议','PROCEEDINGS']];
  return '<div class="jy-bib">'+groups.map(([key,label,en])=>{
    const {rows,count}=paperList(book[key]);
    if(!rows.length) return '';
    return `<div class="jy-bib-head">${label} <span>${en}</span> · ${count} 篇</div>`+
      rows.reverse().map(({title,venue},i)=>`<div class="jy-cite"><span>[${String(rows.length-i).padStart(2,'0')}]</span><div><b>${escape(title)}</b>${venue?`<cite>${escape(venue)}</cite>`:''}</div></div>`).join('');
  }).join('')+'</div>';
}
const publicationCSS=`
  .jy-bib{overflow-wrap:anywhere;line-height:1.5}
  .jy-bib-head{margin-top:14px;border-top:3px double currentColor;padding:7px 0;color:var(--book,#145248);font:600 14px/1.6 system-ui,sans-serif}
  .jy-bib-head span{font:11px Georgia,serif;letter-spacing:.12em;margin-left:5px}
  .jy-cite{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;padding:9px 0;border-top:1px solid #8884}
  .jy-cite>span{color:var(--book,#145248);font:13px/1.8 Georgia,serif}
  .jy-cite b{display:block;font:600 16px/1.5 Georgia,"Songti SC",serif}
  .jy-cite cite{display:block;margin-top:3px;font:italic 14px/1.5 Georgia,"Songti SC",serif;color:var(--book,#145248)}
`;
