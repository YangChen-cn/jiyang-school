function publicationIndex(book){
  const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const groups=[['SCI','SCI 期刊','JOURNALS'],['顶会','顶级会议','PROCEEDINGS']];
  return '<div class="jy-bib">'+groups.map(([key,label,en])=>{
    const {rows,count}=paperList(book[key]);
    if(!rows.length) return '';
    return `<div class="jy-bib-head">${label} <span>${en}</span> · ${count} 篇</div>`+
      rows.reverse().map(({title,venue},i)=>`<div class="jy-cite"><span>[${String(rows.length-i).padStart(2,'0')}]</span><div><b>${escape(title)}</b>${venue?`<cite>${escape(venue)}</cite>`:''}</div></div>`).join('');
  }).join('')+'</div>';
}
const publicationCSS=`
  .jy-bib{overflow-wrap:anywhere;line-height:1.5;margin-top:8px}
  .jy-bib-head{margin-top:12px;border-top:2px double var(--acad-border,currentColor);padding:7px 0 4px;color:var(--acad-accent,var(--book,#145248));font:600 13px/1.6 system-ui,sans-serif;letter-spacing:.02em}
  .jy-bib-head span{font:10.5px Georgia,serif;letter-spacing:.14em;margin-left:5px;opacity:.78}
  .jy-cite{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;padding:8px 0;border-top:1px solid color-mix(in srgb,var(--acad-border,#888) 38%,transparent)}
  .jy-cite>span{color:var(--acad-accent,var(--book,#145248));font:600 12px/1.8 Georgia,serif;opacity:.9}
  .jy-cite b{display:block;font:600 14.5px/1.5 Georgia,"Songti SC","Noto Serif SC",serif;color:var(--acad-ink,inherit)}
  .jy-cite cite{display:block;margin-top:2px;font:italic 12.5px/1.45 Georgia,"Songti SC",serif;color:var(--acad-accent,var(--book,#145248));opacity:.88}
`;

function renderResearchShowcase(book,opts={}){
  const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const norm=researchStats(book||{});
  const realm=academicRealm(norm);
  const {current,next,gaps,progress,total,core,sciCount,confCount,otherCount,ability,phd,citations,field,topic,tiers}=realm;
  const openBtn=opts.showOpenBtn
    ?'<button type="button" class="jy-acad-open-btn" data-action="open-research-desk">科研手册 ↗</button>'
    :'';
  const phdStops=[[1,'入读'],[20,'开题'],[50,'中期'],[80,'成稿'],[90,'送审'],[99,'答辩'],[100,'授位']];
  const phdHtml=phd>0
    ?`<div class="jy-acad-phd" aria-label="博士进度里程碑">
        <div class="jy-acad-phd-head"><b>博士程碑</b><span>${phd===100?'已获授博士学位':phd+'% · 距下一步「'+(phdStops.find(([n])=>n>phd)?.[1]||'授位')+'」差 '+((phdStops.find(([n])=>n>phd)?.[0]||100)-phd)+' 点'}</span></div>
        <div class="jy-acad-phd-track">${phdStops.map(([val,label])=>`<span class="jy-acad-stop" data-done="${phd>=val}">${label}</span>`).join('')}</div>
      </div>`
    :`<div class="jy-acad-phd jy-acad-phd-idle"><b>博士程碑</b><span>本科自由探索阶段 · 积攒成果后可在剧情中申请入读</span></div>`;
  const bibHtml=publicationIndex(norm);
  const hasCoreRows=sciCount>0||confCount>0;
  const pubBlock=hasCoreRows
    ?bibHtml+(otherCount?`<div class="jy-acad-pub-note">另计入其他正式发表 ${otherCount} 篇（未单列核心书目）</div>`:'')
    :`<div class="jy-acad-pub-empty">${otherCount?'已计入其他正式发表 '+otherCount+' 篇；尚无 SCI / 顶会记录。':'尚无正式发表书目 · 录用并正式刊出后自动收录于此。'}</div>`;
  const nextTitle=next?`距「${esc(next.name)}」`:'已登绝巅';
  const nextSub=next?esc(gaps.join(' · ')):'已登象牙塔绝巅 · 垂范青史';
  const tierIndex=String(current.tier);
  return `<section class="jy-acad-card" data-acad-tier="${tierIndex}" aria-label="港大学术印鉴录">
    <div class="jy-acad-hero">
      <div class="jy-acad-crest" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${current.svg}</svg></div>
      <div class="jy-acad-title-wrap">
        <div class="jy-acad-eyebrow">ACADEMIC SEAL · 第 ${current.roman} 境 · ${esc(current.en.toUpperCase())}</div>
        <div class="jy-acad-name-row">
          <h3 class="jy-acad-name">${esc(current.name)}</h3>
          <span class="jy-acad-role">${esc(current.role)}</span>
        </div>
      </div>
      ${openBtn}
    </div>
    <ol class="jy-acad-ladder" aria-label="九境学阶">
      ${tiers.map(t=>`<li class="jy-acad-node" data-state="${t.tier===current.tier?'current':t.unlocked?'done':'locked'}" title="第 ${t.roman} 境 · ${esc(t.name)}｜${esc(t.role)}"><span>${t.roman}</span></li>`).join('')}
    </ol>
    <div class="jy-acad-desk">
      <div class="jy-acad-desk-row"><b>研究方向</b><span>${field?esc(field):'<em>待择定</em>'}</span></div>
      <div class="jy-acad-desk-row"><b>当前课题</b><span>${topic?esc(topic):'<em>自由探索中</em>'}</span></div>
      <div class="jy-acad-desk-row jy-acad-artifact"><b>案头信物</b><span>${esc(current.artifact)}</span></div>
    </div>
    <div class="jy-acad-metrics">
      <div class="jy-acad-metric">
        <div class="jy-acad-metric-top"><b>科研能力</b><strong>${ability}<span>/100</span></strong></div>
        <div class="jy-acad-bar" aria-hidden="true"><i style="width:${Math.min(100,ability)}%"></i></div>
      </div>
      <div class="jy-acad-metric">
        <div class="jy-acad-metric-top"><b>核心 / 总发表</b><strong>${core}<span>核心 · 共 ${total} 篇</span></strong></div>
        <div class="jy-acad-metric-sub">SCI ${sciCount} · 顶会 ${confCount} · 其他 ${otherCount}</div>
      </div>
      <div class="jy-acad-metric">
        <div class="jy-acad-metric-top"><b>学术被引</b><strong>${citations}<span>次</span></strong></div>
        <div class="jy-acad-metric-sub">${citations>=500?'业内频频援引':citations>=50?'初现学术回响':'待文献积淀'}</div>
      </div>
      <div class="jy-acad-metric jy-acad-metric-next">
        <div class="jy-acad-metric-top"><b>${nextTitle}</b><strong>${progress}<span>%</span></strong></div>
        <div class="jy-acad-bar" aria-hidden="true"><i style="width:${progress}%"></i></div>
        <div class="jy-acad-metric-sub">${nextSub}</div>
      </div>
    </div>
    ${phdHtml}
    <div class="jy-acad-perks" aria-label="本境权限">
      ${current.perks.map(p=>`<span class="jy-acad-perk">${esc(p)}</span>`).join('')}
    </div>
    <blockquote class="jy-acad-epigraph">「${esc(current.epigraph)}」</blockquote>
    <div class="jy-acad-pubs">${pubBlock}</div>
  </section>`;
}

const researchShowcaseCSS=`
  .jy-acad-host{margin:12px 14px 4px;min-width:0}
  .jy-acad-card{
    --acad-bg:#f8f7f3;
    --acad-ink:#1f2a2c;
    --acad-muted:#546468;
    --acad-accent:#5b6770;
    --acad-soft:rgba(91,103,112,.10);
    --acad-border:rgba(91,103,112,.34);
    --acad-head-bg:linear-gradient(135deg,rgba(91,103,112,.12),rgba(91,103,112,.03));
    --acad-seal-bg:#5b6770;
    --acad-seal-fg:#f8fafc;
    --acad-gold:rgba(91,103,112,.25);
    --acad-ring:none;
    position:relative;
    overflow:hidden;
    min-width:0;
    margin:0;
    padding:14px 15px 13px;
    border:1px solid var(--acad-border);
    border-radius:12px;
    background:var(--acad-bg);
    color:var(--acad-ink);
    box-shadow:var(--acad-ring);
    overflow-wrap:anywhere;
    line-height:1.5;
  }
  .jy-acad-card[data-acad-tier="0"]{--acad-accent:#5b6770;--acad-soft:rgba(91,103,112,.10);--acad-border:rgba(91,103,112,.34);--acad-head-bg:linear-gradient(135deg,rgba(91,103,112,.11),transparent);--acad-seal-bg:#4b565f;--acad-seal-fg:#f4f7f9}
  .jy-acad-card[data-acad-tier="1"]{--acad-accent:#2a6f63;--acad-soft:rgba(42,111,99,.11);--acad-border:rgba(42,111,99,.38);--acad-head-bg:linear-gradient(135deg,rgba(42,111,99,.14),rgba(42,111,99,.03));--acad-seal-bg:#2a6f63;--acad-seal-fg:#f2fbf9;--acad-ring:inset 3px 0 0 #2a6f63}
  .jy-acad-card[data-acad-tier="2"]{--acad-accent:#8a5d34;--acad-soft:rgba(138,93,52,.11);--acad-border:rgba(138,93,52,.42);--acad-head-bg:linear-gradient(135deg,rgba(138,93,52,.14),rgba(196,144,82,.05));--acad-seal-bg:#7e532c;--acad-seal-fg:#fdf7ee;--acad-ring:inset 0 2px 0 rgba(138,93,52,.55)}
  .jy-acad-card[data-acad-tier="3"]{--acad-accent:#7b2d43;--acad-soft:rgba(123,45,67,.10);--acad-border:rgba(123,45,67,.44);--acad-head-bg:linear-gradient(135deg,rgba(123,45,67,.14),rgba(166,80,104,.04));--acad-seal-bg:#7b2d43;--acad-seal-fg:#fff5f8;--acad-ring:inset 0 0 0 1px rgba(123,45,67,.14)}
  .jy-acad-card[data-acad-tier="4"]{--acad-accent:#284b7a;--acad-soft:rgba(40,75,122,.11);--acad-border:rgba(40,75,122,.46);--acad-head-bg:linear-gradient(135deg,rgba(40,75,122,.16),rgba(98,136,191,.05));--acad-seal-bg:#284b7a;--acad-seal-fg:#f2f7ff;--acad-ring:inset 0 0 0 1px rgba(40,75,122,.18),0 4px 16px rgba(40,75,122,.08)}
  .jy-acad-card[data-acad-tier="5"]{--acad-bg:#f6f8f4;--acad-accent:#1c5d4e;--acad-soft:rgba(28,93,78,.11);--acad-border:rgba(184,137,58,.58);--acad-head-bg:linear-gradient(135deg,rgba(28,93,78,.16),rgba(184,137,58,.14));--acad-seal-bg:linear-gradient(145deg,#1c5d4e,#133f35);--acad-seal-fg:#f7e8c2;--acad-gold:#b8893a;--acad-ring:inset 0 0 0 1px rgba(184,137,58,.30),0 6px 20px rgba(28,93,78,.10)}
  .jy-acad-card[data-acad-tier="6"]{--acad-bg:#f8f5f8;--acad-accent:#522f66;--acad-soft:rgba(82,47,102,.12);--acad-border:rgba(201,150,59,.66);--acad-head-bg:linear-gradient(135deg,rgba(82,47,102,.18),rgba(201,150,59,.15));--acad-seal-bg:linear-gradient(145deg,#522f66,#331c42);--acad-seal-fg:#f7e1aa;--acad-gold:#b9872e;--acad-ring:inset 0 0 0 1px rgba(201,150,59,.38),0 8px 24px rgba(82,47,102,.12)}
  .jy-acad-card[data-acad-tier="7"]{--acad-bg:#faf5f2;--acad-accent:#6b2131;--acad-soft:rgba(107,33,49,.11);--acad-border:rgba(212,168,79,.76);--acad-head-bg:linear-gradient(135deg,rgba(107,33,49,.20),rgba(212,168,79,.19));--acad-seal-bg:linear-gradient(145deg,#6b2131,#44121d);--acad-seal-fg:#fae5b4;--acad-gold:#c49234;--acad-ring:inset 0 0 0 1.5px rgba(212,168,79,.46),0 10px 28px rgba(107,33,49,.14)}
  .jy-acad-card[data-acad-tier="8"]{--acad-bg:radial-gradient(circle at 92% 6%,rgba(217,175,82,.20),transparent 42%),linear-gradient(160deg,#162036,#202a42 52%,#181f30);--acad-ink:#f3ecd8;--acad-muted:#b9c4dc;--acad-accent:#f0cc74;--acad-soft:rgba(240,204,116,.14);--acad-border:rgba(217,175,82,.72);--acad-head-bg:linear-gradient(135deg,rgba(217,175,82,.22),rgba(147,180,255,.10));--acad-seal-bg:linear-gradient(145deg,#f0cc74,#b7862c);--acad-seal-fg:#151c2e;--acad-gold:#e6be63;--acad-ring:inset 0 0 0 1.5px rgba(240,204,116,.44),0 12px 32px rgba(12,18,34,.32)}

  .jy-status[data-theme="dark"] .jy-acad-card,:host([data-theme="dark"]) .jy-acad-card{
    --acad-bg:#1b2029;--acad-ink:#e9eff2;--acad-muted:#9eb0b8;
  }
  .jy-status[data-theme="dark"] .jy-acad-card[data-acad-tier="0"],:host([data-theme="dark"]) .jy-acad-card[data-acad-tier="0"]{--acad-accent:#a7b6c2;--acad-soft:rgba(167,182,194,.14);--acad-border:rgba(167,182,194,.34);--acad-seal-bg:#38444e;--acad-seal-fg:#edf3f7}
  .jy-status[data-theme="dark"] .jy-acad-card[data-acad-tier="1"],:host([data-theme="dark"]) .jy-acad-card[data-acad-tier="1"]{--acad-accent:#7cd2c1;--acad-soft:rgba(124,210,193,.13);--acad-border:rgba(124,210,193,.38);--acad-ring:inset 3px 0 0 #7cd2c1}
  .jy-status[data-theme="dark"] .jy-acad-card[data-acad-tier="2"],:host([data-theme="dark"]) .jy-acad-card[data-acad-tier="2"]{--acad-accent:#e0b07e;--acad-soft:rgba(224,176,126,.14);--acad-border:rgba(224,176,126,.40);--acad-ring:inset 0 2px 0 rgba(224,176,126,.65)}
  .jy-status[data-theme="dark"] .jy-acad-card[data-acad-tier="3"],:host([data-theme="dark"]) .jy-acad-card[data-acad-tier="3"]{--acad-accent:#e695ad;--acad-soft:rgba(230,149,173,.14);--acad-border:rgba(230,149,173,.42);--acad-ring:inset 0 0 0 1px rgba(230,149,173,.22)}
  .jy-status[data-theme="dark"] .jy-acad-card[data-acad-tier="4"],:host([data-theme="dark"]) .jy-acad-card[data-acad-tier="4"]{--acad-accent:#8db9f2;--acad-soft:rgba(141,185,242,.15);--acad-border:rgba(141,185,242,.44);--acad-ring:inset 0 0 0 1px rgba(141,185,242,.24)}
  .jy-status[data-theme="dark"] .jy-acad-card[data-acad-tier="5"],:host([data-theme="dark"]) .jy-acad-card[data-acad-tier="5"]{--acad-bg:#162422;--acad-accent:#7ed4bd;--acad-soft:rgba(126,212,189,.13);--acad-border:rgba(224,186,108,.56);--acad-gold:#e0ba6c;--acad-ring:inset 0 0 0 1px rgba(224,186,108,.30)}
  .jy-status[data-theme="dark"] .jy-acad-card[data-acad-tier="6"],:host([data-theme="dark"]) .jy-acad-card[data-acad-tier="6"]{--acad-bg:#21192a;--acad-accent:#cba3eb;--acad-soft:rgba(203,163,235,.14);--acad-border:rgba(231,194,111,.62);--acad-gold:#e7c26f;--acad-ring:inset 0 0 0 1px rgba(231,194,111,.34)}
  .jy-status[data-theme="dark"] .jy-acad-card[data-acad-tier="7"],:host([data-theme="dark"]) .jy-acad-card[data-acad-tier="7"]{--acad-bg:#28171c;--acad-accent:#f099aa;--acad-soft:rgba(240,153,170,.14);--acad-border:rgba(240,202,117,.68);--acad-gold:#f0ca75;--acad-ring:inset 0 0 0 1.5px rgba(240,202,117,.40)}
  .jy-status[data-theme="dark"] .jy-acad-card[data-acad-tier="8"],:host([data-theme="dark"]) .jy-acad-card[data-acad-tier="8"]{--acad-bg:radial-gradient(circle at 92% 6%,rgba(245,216,140,.22),transparent 42%),linear-gradient(160deg,#101728,#1b243b 52%,#111829);--acad-ink:#f6efd9;--acad-muted:#b7c5e2;--acad-accent:#f5d88c;--acad-border:rgba(245,216,140,.72)}

  .jy-acad-hero{display:flex;align-items:center;gap:12px;margin:-14px -15px 11px;padding:12px 15px;background:var(--acad-head-bg);border-bottom:1px solid color-mix(in srgb,var(--acad-border) 55%,transparent);flex-wrap:wrap}
  .jy-acad-crest{width:46px;height:46px;flex:0 0 46px;border-radius:11px;display:grid;place-items:center;background:var(--acad-seal-bg);color:var(--acad-seal-fg);border:1px solid var(--acad-gold);box-shadow:0 3px 10px rgba(0,0,0,.16)}
  .jy-acad-crest svg{width:26px;height:26px}
  .jy-acad-title-wrap{flex:1;min-width:140px}
  .jy-acad-eyebrow{font:600 10px/1.4 Georgia,serif;letter-spacing:.14em;color:var(--acad-muted)}
  .jy-acad-name-row{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 10px;margin-top:1px}
  .jy-acad-name{margin:0;font:700 22px/1.25 "Songti SC","Noto Serif SC",Georgia,serif;color:var(--acad-accent);letter-spacing:.04em}
  .jy-acad-role{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;background:var(--acad-soft);border:1px solid color-mix(in srgb,var(--acad-border) 65%,transparent);font:600 11px/1.35 system-ui,sans-serif;color:var(--acad-ink)}
  .jy-acad-open-btn{min-height:36px;padding:0 11px;border-radius:8px;border:1px solid var(--acad-border);background:var(--acad-soft);color:var(--acad-accent);font:600 12px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap}
  .jy-acad-open-btn:hover{background:var(--acad-accent);color:var(--acad-bg)}
  .jy-acad-open-btn:focus-visible{outline:2px solid var(--acad-accent);outline-offset:2px}

  .jy-acad-ladder{list-style:none;margin:0 0 11px;padding:0;display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:4px}
  .jy-acad-node{display:grid;place-items:center;height:22px;border-radius:6px;border:1px solid color-mix(in srgb,var(--acad-border) 42%,transparent);font:600 10px/1 Georgia,serif;color:var(--acad-muted);background:transparent}
  .jy-acad-node[data-state="done"]{background:var(--acad-soft);color:var(--acad-accent);border-color:color-mix(in srgb,var(--acad-border) 72%,transparent)}
  .jy-acad-node[data-state="current"]{background:var(--acad-seal-bg);color:var(--acad-seal-fg);border-color:var(--acad-gold);box-shadow:0 0 0 2px var(--acad-soft);font-weight:700}

  .jy-acad-desk{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:6px 12px;padding:9px 11px;border-radius:8px;background:color-mix(in srgb,var(--acad-soft) 55%,transparent);margin-bottom:10px;font-size:12.5px}
  .jy-acad-desk-row{display:flex;gap:7px;min-width:0;align-items:baseline}
  .jy-acad-desk-row b{flex:0 0 auto;color:var(--acad-muted);font-weight:600;font-size:11.5px}
  .jy-acad-desk-row span{min-width:0;overflow-wrap:anywhere}
  .jy-acad-desk-row em{font-style:normal;opacity:.72}
  .jy-acad-artifact span{color:var(--acad-accent);font-weight:600}

  .jy-acad-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:10px}
  .jy-acad-metric{padding:8px 10px;border-radius:8px;border:1px solid color-mix(in srgb,var(--acad-border) 38%,transparent);background:color-mix(in srgb,var(--acad-soft) 24%,transparent);min-width:0}
  .jy-acad-metric-top{display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap}
  .jy-acad-metric-top b{font-size:11.5px;color:var(--acad-muted);font-weight:600}
  .jy-acad-metric-top strong{font:700 17px/1.2 Georgia,serif;color:var(--acad-ink)}
  .jy-acad-metric-top strong span{font:500 11px/1 system-ui,sans-serif;color:var(--acad-muted);margin-left:3px}
  .jy-acad-metric-sub{margin-top:3px;font-size:11px;color:var(--acad-muted);line-height:1.4}
  .jy-acad-bar{height:5px;margin-top:6px;border-radius:999px;background:color-mix(in srgb,var(--acad-border) 30%,transparent);overflow:hidden}
  .jy-acad-bar i{display:block;height:100%;border-radius:999px;background:var(--acad-accent);transition:width .35s ease}

  .jy-acad-phd{padding:8px 10px;border-radius:8px;border:1px dashed color-mix(in srgb,var(--acad-border) 55%,transparent);margin-bottom:10px;font-size:11.5px}
  .jy-acad-phd-head{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px}
  .jy-acad-phd-head b,.jy-acad-phd-idle b{color:var(--acad-accent);font-weight:700}
  .jy-acad-phd-idle{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;color:var(--acad-muted)}
  .jy-acad-phd-track{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
  .jy-acad-stop{text-align:center;padding:3px 2px;border-radius:5px;font-size:10.5px;color:var(--acad-muted);border:1px solid color-mix(in srgb,var(--acad-border) 35%,transparent)}
  .jy-acad-stop[data-done="true"]{background:var(--acad-soft);color:var(--acad-accent);border-color:var(--acad-border);font-weight:600}

  .jy-acad-perks{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:9px}
  .jy-acad-perk{padding:2px 8px;border-radius:999px;background:var(--acad-soft);color:var(--acad-accent);font-size:11px;font-weight:600;border:1px solid color-mix(in srgb,var(--acad-border) 42%,transparent)}
  .jy-acad-epigraph{margin:0 0 8px;padding:4px 0 4px 10px;border-left:2px solid var(--acad-accent);font:italic 12.5px/1.55 "Songti SC","Noto Serif SC",Georgia,serif;color:var(--acad-muted)}
  .jy-acad-pub-empty,.jy-acad-pub-note{font-size:11.5px;color:var(--acad-muted);padding-top:6px;border-top:1px solid color-mix(in srgb,var(--acad-border) 32%,transparent)}

  @media(max-width:480px){
    .jy-acad-host{margin:10px 8px 4px}
    .jy-acad-card{padding:12px 11px}
    .jy-acad-hero{margin:-12px -11px 10px;padding:11px}
    .jy-acad-metrics{grid-template-columns:1fr}
    .jy-acad-phd-track{grid-template-columns:repeat(4,minmax(0,1fr))}
    .jy-acad-open-btn{width:100%}
  }
  @media(prefers-reduced-motion:reduce){.jy-acad-bar i{transition:none}}
`;
