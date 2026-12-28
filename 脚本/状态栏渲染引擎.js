// 暨阳状态栏渲染引擎：集中注入样式、日历/论坛数据处理与顶层单例弹窗，消除每楼层重复静态 HTML 与脚本开销。
(() => {
  'use strict';

  const ENGINE_KEY = '__jyStatusEngineV1';
  // BIB_BEGIN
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

// 旧项目只提取可确认已发表的总数，未分类成果留给玩家校准。
const ACADEMIC_REALMS = [
  {
    tier: 0, roman: 'I', name: '无名之辈', en: 'Incognito',
    ability: 0, papers: 0, core: 0, degree: false,
    role: '旁听生 / 寻路人',
    artifact: '空白笔记本与智华馆门禁卡',
    perks: ['旁听系内公开组会', '智华馆自习与文献检索', '发起本科科研套磁'],
    epigraph: '薄扶林的山雾里，第一行读书笔记尚未落墨。',
    accent: '#5b6770', darkAccent: '#a7b6c2',
    svg: '<path d="M5 19l4-1 9-9-3-3-9 9-1 4z"/><path d="M13 7l3 3"/><path d="M5 19l1-4"/>',
  },
  {
    tier: 1, roman: 'II', name: '学术新人', en: 'Novice',
    ability: 12, papers: 0, core: 0, degree: false,
    role: '实习 RA / 试做生',
    artifact: '荧光笔批注的打印预印本',
    perks: ['接取组内复现试做任务', '参与研究助理遴选', '登记在研方向与课题'],
    epigraph: '能把前人的基线稳稳跑通，便算踏过了象牙塔第一道门槛。',
    accent: '#2a6f63', darkAccent: '#7cd2c1',
    svg: '<path d="M12 3l8 15H4L12 3z"/><path d="M12 3v15"/><path d="M8 18l4-6 4 6"/>',
  },
  {
    tier: 2, roman: 'III', name: '课题行者', en: 'Apprentice',
    ability: 28, papers: 1, core: 0, degree: false,
    role: '独立子课题负责人',
    artifact: '实验室独立工位铭牌',
    perks: ['主导小样本与档案课题', '申请独立研究项目', '受邀参加跨院系读书会'],
    epigraph: '纸上已有了自己的第一道铅字注脚，深夜走廊从此留着一盏灯。',
    accent: '#8a5d34', darkAccent: '#e0b07e',
    svg: '<circle cx="12" cy="12" r="8"/><path d="M12 6l2.5 5.5L20 12l-5.5 2.5L12 20l-2.5-5.5L4 12l5.5-2.5L12 6z"/>',
  },
  {
    tier: 3, roman: 'IV', name: '新锐学者', en: 'Emerging',
    ability: 45, papers: 2, core: 1, degree: false,
    role: '顶会讲者 / 初阶审稿人',
    artifact: '首篇核心抽印本（Offprint）',
    perks: ['登台顶会海报与分论坛', '收到期刊初阶审稿邀约', '竞逐博士全奖与名组席位'],
    epigraph: '第一封 Accept 落在凌晨收件箱里，姓名开始出现在他人参考文献中。',
    accent: '#7b2d43', darkAccent: '#e695ad',
    svg: '<path d="M19 4c-6 0-11 4-13 11l-2 5 5-2c7-2 11-7 10-14z"/><path d="M6 18L15 9"/><path d="M10 14h4"/>',
  },
  {
    tier: 4, roman: 'V', name: '青年才俊', en: 'Luminary',
    ability: 60, papers: 3, core: 2, degree: false,
    role: '跨校联合访学者 / 资深审稿人',
    artifact: '铜质审稿委任状与国际会议胸牌',
    perks: ['收到海外名校访问邀请', '担任顶会程序委员会审稿', '学术茶歇引发同行争相结识'],
    epigraph: '茶歇走廊里有人循着论文名牌走来，开口便问起下一季的合作。',
    accent: '#284b7a', darkAccent: '#8db9f2',
    svg: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="9" ry="3.8"/><path d="M12 3v18"/><circle cx="12" cy="12" r="2"/>',
  },
  {
    tier: 5, roman: 'VI', name: '中坚翘楚', en: 'Vanguard',
    ability: 72, papers: 5, core: 4, degree: true,
    role: '助理教授 (AP) / 独立 PI',
    artifact: '独立办公室钥匙与首份基金批文',
    perks: ['独立招收硕博与研究助理', '主持省级/港府重点基金', '拥有系内课程与方向裁量权'],
    epigraph: '推开贴着自己姓氏的木门，从今往后由你为下一代新人划线引路。',
    accent: '#1c5d4e', darkAccent: '#7ed4bd',
    svg: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="3"/>',
  },
  {
    tier: 6, roman: 'VII', name: '一方学阀', en: 'Magnate',
    ability: 82, papers: 9, core: 7, degree: true,
    role: '长聘副教授 / 期刊副编 (AE)',
    artifact: '鎏金课题组徽章与高桌主宾席卡',
    perks: ['执掌核心期刊分栏录用权', '筹办国际专题研讨与联名专刊', '席间一句话足以定夺学界风向'],
    epigraph: '高桌烛火映着烫金席卡，门生故旧与竞争者都在等你举杯表态。',
    accent: '#522f66', darkAccent: '#cba3eb',
    svg: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21"/><circle cx="12" cy="12" r="1.8"/>',
  },
  {
    tier: 7, roman: 'VIII', name: '当世宗师', en: 'Sovereign',
    ability: 90, papers: 14, core: 11, degree: true,
    role: '讲座教授 (Chair) / 顶会主旨讲者',
    artifact: '紫檀讲座名牌与特邀主旨讲稿',
    perks: ['执掌讲座教席与学院重器', '登台顶会主旨报告 Keynote', '所立学派成为全球主流范式'],
    epigraph: '千人礼堂落针可闻，投影亮起的公式与定义改写了整条学科脉络。',
    accent: '#6b2131', darkAccent: '#f099aa',
    svg: '<path d="M7 20l5-3 5 3"/><path d="M5 13c0-4 2.5-7.5 6-9-1 2.5-1 5 1 7"/><path d="M19 13c0-4-2.5-7.5-6-9 1 2.5 1 5-1 7"/><path d="M6 16c2 1 4 1 6-1 2 2 4 2 6 1"/><circle cx="12" cy="9" r="2.2"/>',
  },
  {
    tier: 8, roman: 'IX', name: '万世师表', en: 'Immortal',
    ability: 98, papers: 20, core: 16, degree: true,
    role: '学界泰斗 / 范式开创者',
    artifact: '象牙塔星轨大印 · 明德格物',
    perks: ['名列教科书与学科百年通史', '设立以姓名命名的讲座与奖章', '一言一行皆为后来者仰望坐标'],
    epigraph: '百年后的新生翻开导论第一章，依然会念起你的姓氏与那一夜灯火。',
    accent: '#1f2a44', darkAccent: '#f5d88c',
    svg: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(35 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-35 12 12)"/><path d="M12 6.5l1.6 3.9 3.9 1.6-3.9 1.6-1.6 3.9-1.6-3.9L6.5 12l3.9-1.6L12 6.5z"/>',
  },
];

const RESEARCH_GROWTH_BANDS = [
  { min: 0, max: 11, single: 3, day: 3, roll30: 10 },
  { min: 12, max: 27, single: 3, day: 3, roll30: 6 },
  { min: 28, max: 44, single: 2, day: 2, roll30: 4 },
  { min: 45, max: 59, single: 2, day: 2, roll30: 3 },
  { min: 60, max: 71, single: 2, day: 2, roll30: 2 },
  { min: 72, max: 81, single: 1, day: 1, roll30: 2 },
  { min: 82, max: 89, single: 1, day: 1, roll30: 1 },
  { min: 90, max: 99, single: 1, day: 1, roll30: 1 },
];

const RESEARCH_SOURCE_CAPS = [
  { name: '基础训练', cap: 12, def: 2, pattern: /基础|入门|工具|教材|练习/ },
  { name: '独立复现', cap: 28, def: 2, pattern: /复现|基线|baseline/i },
  { name: '实验消融', cap: 45, def: 2, pattern: /实验|消融|田野|档案|设计/ },
  { name: '方法创新', cap: 72, def: 3, pattern: /创新|新方法|提出|验证|改进/ },
  { name: '领域难题', cap: 90, def: 3, pattern: /难题|攻关|瓶颈|难点/ },
  { name: '开创突破', cap: 100, def: 4, pattern: /开创|新方向|重大理论|范式/ },
];

function parseResearchDay(raw){
  const m=String(raw??'').trim().match(/^(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})(?!\d)/);
  if(!m) return '';
  const y=Number(m[1]),mo=Number(m[2]),d=Number(m[3]);
  const dt=new Date(Date.UTC(y,mo-1,d));
  if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d) return '';
  return `${String(y).padStart(4,'0')}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
}
function researchDayDiff(laterIso,earlierIso){
  const a=Date.parse(laterIso+'T00:00:00Z'),b=Date.parse(earlierIso+'T00:00:00Z');
  if(!Number.isFinite(a)||!Number.isFinite(b)) return NaN;
  return Math.round((a-b)/86400000);
}
function normalizeResearchId(raw){
  return String(raw??'').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'').trim();
}
function resolveResearchSource(raw){
  const text=String(raw??'').trim();
  if(!text) return null;
  return RESEARCH_SOURCE_CAPS.find(r=>r.name===text)
    || RESEARCH_SOURCE_CAPS.find(r=>r.pattern.test(text))
    || null;
}
function researchGrowthBand(ability){
  if(!Number.isFinite(ability)||ability>=100) return null;
  const val=Math.max(0,Math.floor(ability));
  return RESEARCH_GROWTH_BANDS.find(b=>val>=b.min&&val<=b.max)||null;
}
function cleanResearchRecords(raw){
  if(!Array.isArray(raw)) return [];
  const out=[];
  for(const item of raw){
    if(!item||typeof item!=='object') continue;
    const 标识=String(item.标识??'').replace(/\s+/g,' ').trim().slice(0,60);
    const 日期=parseResearchDay(item.日期);
    const src=resolveResearchSource(item.类型);
    const 增量=Number.isSafeInteger(item.增量)?Math.min(6,Math.max(0,item.增量)):0;
    if(!标识||!日期||!src) continue;
    const 摘要=String(item.摘要??'').replace(/\s+/g,' ').trim().slice(0,40);
    out.push(摘要?{标识,日期,类型:src.name,增量,摘要}:{标识,日期,类型:src.name,增量});
  }
  return out.slice(-200);
}
function researchQuotaStatus(book,dateRaw){
  const norm=researchStats(book||{});
  const band=researchGrowthBand(norm.科研能力);
  const day=parseResearchDay(dateRaw);
  if(!band) return {band:null,dayUsed:0,dayLeft:0,roll30Used:0,roll30Left:0};
  let dayUsed=0,roll30Used=0;
  if(day){
    for(const r of norm.能力记录){
      if(r.日期===day) dayUsed+=r.增量;
      const diff=researchDayDiff(day,r.日期);
      if(diff>=0&&diff<=29) roll30Used+=r.增量;
    }
  }
  return {
    band,dayUsed,dayLeft:Math.max(0,band.day-dayUsed),
    roll30Used,roll30Left:Math.max(0,band.roll30-roll30Used),
  };
}

function researchStats(old={},patch={}){
  const count=(key,max=Number.MAX_SAFE_INTEGER,fallback=0)=>{
    const n=Number.isSafeInteger(patch[key])?patch[key]:old[key];
    return Number.isSafeInteger(n)?Math.min(max,Math.max(n,0)):fallback;
  };
  const publications=key=>{
    const prior=paperList(old[key]).text;
    return typeof patch[key]==='string'?paperList(prior+'\n'+patch[key]).text:prior;
  };
  const cleanText=(key,maxLen)=>{
    const raw=typeof patch[key]==='string'?patch[key]:typeof old[key]==='string'?old[key]:'';
    return raw.replace(/\s+/g,' ').trim().slice(0,maxLen);
  };
  const legacy=Object.values(old.项目||{}).filter(p=>p?.阶段==='已发表').length;
  return {
    已开启:old.已开启===true,
    科研能力:count('科研能力',100),
    博士进度:count('博士进度',100),
    SCI:publications('SCI'),
    顶会:publications('顶会'),
    其他论文:count('其他论文',Number.MAX_SAFE_INTEGER,legacy),
    引用数:count('引用数'),
    研究方向:cleanText('研究方向',60),
    当前课题:cleanText('当前课题',80),
    能力记录:cleanResearchRecords(Array.isArray(patch.能力记录)?patch.能力记录:old.能力记录),
  };
}
function settleResearch(state,before){
  if(!state?.主角) return;
  const old=before?.主角?.科研;
  if(!old){delete state.主角.科研;return;}
  const active=old.已开启 && state.世界?.当前校区==='香港大学' && before.世界?.当前校区==='香港大学';
  const baseline=researchStats(old);
  const incoming=active?state.主角.科研||{}:{};
  const next=researchStats(old,incoming);
  for(const key of ['其他论文','博士进度','引用数']) next[key]=Math.max(next[key],baseline[key]);
  for(const key of ['研究方向','当前课题']){
    if(!active || !next[key]) next[key]=baseline[key];
  }
  // 科研能力与能力记录一律以旧档为基准，只接受本轮有效能力事件结算，禁止直改刷分。
  let curAbility=baseline.科研能力;
  const records=baseline.能力记录.map(r=>({...r}));
  const rawEvents=active&&Array.isArray(incoming.能力事件)?incoming.能力事件:[];
  if(rawEvents.length){
    const today=parseResearchDay(state.世界?.日期)||parseResearchDay(before.世界?.日期);
    const settledIds=new Set(records.map(r=>normalizeResearchId(r.标识)).filter(Boolean));
    const ordered=rawEvents
      .map((ev,idx)=>{
        if(!ev||typeof ev!=='object') return null;
        let evDate=parseResearchDay(ev.日期)||today;
        if(today&&evDate&&evDate>today) evDate=today;
        return {ev,idx,evDate};
      })
      .filter(Boolean)
      .sort((a,b)=>(a.evDate||'').localeCompare(b.evDate||'')||a.idx-b.idx);
    for(const {ev,evDate} of ordered){
      if(!evDate) continue;
      const idText=String(ev.标识??'').replace(/\s+/g,' ').trim().slice(0,60);
      const idNorm=normalizeResearchId(idText);
      if(!idNorm||settledIds.has(idNorm)) continue;
      const src=resolveResearchSource(ev.类型);
      if(!src) continue;
      const band=researchGrowthBand(curAbility);
      let gain=0;
      if(band){
        let dayUsed=0,roll30Used=0;
        for(const r of records){
          if(r.日期===evDate) dayUsed+=r.增量;
          const diff=researchDayDiff(evDate,r.日期);
          if(diff>=0&&diff<=29) roll30Used+=r.增量;
        }
        const suggested=Number.isSafeInteger(ev.建议增量)?Math.max(0,Math.min(6,ev.建议增量)):src.def;
        gain=Math.max(0,Math.min(
          suggested,
          band.single,
          Math.max(0,band.day-dayUsed),
          Math.max(0,band.roll30-roll30Used),
          Math.max(0,src.cap-curAbility),
          100-curAbility
        ));
      }
      curAbility+=gain;
      settledIds.add(idNorm);
      const summary=String(ev.摘要??'').replace(/\s+/g,' ').trim().slice(0,40);
      records.push(summary?{标识:idText,日期:evDate,类型:src.name,增量:gain,摘要:summary}:{标识:idText,日期:evDate,类型:src.name,增量:gain});
    }
  }
  next.科研能力=curAbility;
  next.能力记录=records.slice(-200);
  state.主角.科研=next;
}
function academicRealm(raw){
  const s=researchStats(raw||{});
  const sciCount=paperList(s.SCI).count;
  const confCount=paperList(s.顶会).count;
  const core=sciCount+confCount;
  const total=core+s.其他论文;
  const tiers=ACADEMIC_REALMS.map(r=>{
    const gaps=[];
    if(r.ability>s.科研能力) gaps.push('能力差 '+(r.ability-s.科研能力)+' 点');
    if(r.papers>total) gaps.push('总论文差 '+(r.papers-total)+' 篇');
    if(r.core>core) gaps.push('核心论文(SCI/顶会)差 '+(r.core-core)+' 篇');
    if(r.degree && s.博士进度<100) gaps.push('需获授博士学位');
    return {...r,gaps,unlocked:gaps.length===0};
  });
  let current=tiers[0];
  for(const t of tiers){
    if(t.unlocked) current=t;
  }
  const next=tiers[current.tier+1]||null;
  const gaps=next?next.gaps:[];
  let progress=100;
  if(next){
    const ratios=[];
    if(next.ability>0) ratios.push(Math.min(1,s.科研能力/next.ability));
    if(next.papers>0) ratios.push(Math.min(1,total/next.papers));
    if(next.core>0) ratios.push(Math.min(1,core/next.core));
    if(next.degree) ratios.push(Math.min(1,s.博士进度/100));
    progress=ratios.length?Math.round((ratios.reduce((a,b)=>a+b,0)/ratios.length)*100):0;
  }
  return {
    current,next,gaps,progress,
    total,core,sciCount,confCount,otherCount:s.其他论文,
    ability:s.科研能力,phd:s.博士进度,citations:s.引用数,
    field:s.研究方向,topic:s.当前课题,tiers,
  };
}
function researchReview(s){
  const norm=researchStats(s||{});
  const realm=academicRealm(norm);
  const {core,total}=realm;
  const milestones=[[1,'正式入读'],[20,'通过开题'],[50,'通过中期评估'],[80,'完成学位论文'],[90,'通过送审'],[99,'通过答辩'],[100,'获授博士学位']];
  const next=milestones.find(([n])=>n>norm.博士进度);
  const targets=[
    ['参与研究助理遴选',15,0,0],['独立研究项目申请',35,1,0],['博士奖学金评选',50,2,1],
    ['博士后申请',65,3,2,true],['助理教授应聘',75,5,3,true],['副教授评审',85,9,5,true],['教授评审',95,15,8,true]
  ].map(([name,ability,papers,quality,degree])=>{
    const missing=[];
    if(ability>norm.科研能力) missing.push('能力差 '+(ability-norm.科研能力)+' 点');
    if(papers>total) missing.push('总论文差 '+(papers-total)+' 篇');
    if(quality>core) missing.push('其中 SCI 或顶会需再发 '+(quality-core)+' 篇');
    if(degree && norm.博士进度<100) missing.push('需博士学位');
    return {name,ability,papers,quality,degree,missing};
  });
  return {total,core,next,targets,realm};
}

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
  // BIB_END
  // FX_BEGIN
// 剧情固定汇率，以百分之一港元为一单位。顺序即补兑优先级。
const HK_FX={港币:100,人民币:108,美元:780};
function hkCashValue(wallet) {
  return Math.round(Object.entries(HK_FX).reduce((sum,[key,rate])=>sum+Math.round((wallet[key]??0)*100)*rate,0)/100)/100;
}
function formatTotalAssets(player) {
  if(!player || (!player.钱包 && !player.投资)) return '';
  const w=player.钱包||{};
  let hkStock=0, usStock=0;
  for(const [k,h] of Object.entries(player.投资?.持仓||{})){
    if(!h || !Number.isFinite(h.股数) || h.股数<=0) continue;
    const price=Number.isFinite(h.现价)?h.现价:(Number.isFinite(h.平均买入价)?h.平均买入价:(Number.isFinite(h.成本)?h.成本/h.股数:0));
    const cents=Math.round(Math.round(price*100)*h.股数);
    if(/^\d/.test(k)) hkStock+=cents;
    else usStock+=cents;
  }
  const parts=[];
  if(Number.isFinite(w.港币) || hkStock>0) parts.push(((Math.round((w.港币??0)*100)+hkStock)/100).toFixed(2)+' HKD');
  if(Number.isFinite(w.美元) || usStock>0) parts.push(((Math.round((w.美元??0)*100)+usStock)/100).toFixed(2)+' USD');
  if(Number.isFinite(w.人民币)) parts.push((Math.round((w.人民币??0)*100)/100).toFixed(2)+' CNY');
  return parts.join(', ');
}
function syncPlayerAssets(state) {
  if(!state?.主角) return;
  delete state.主角.资产;
  const total=formatTotalAssets(state.主角);
  if(total) state.主角.总资产=total;
  else delete state.主角.总资产;
}
// 原币按代码归集已售部分。持仓成本由均价推导，不随报价重复累计。
function recordSale(book,k,cost,gain){
  const row=book[k]??={本金:0,盈亏:0};
  row.本金=(Math.round(row.本金*100)+cost)/100;
  row.盈亏=(Math.round(row.盈亏*100)+gain)/100;
}
function saleHistory(a){
  if(a.卖出汇总) return {book:a.卖出汇总,incomplete:!!a.历史缺失};
  const book={},trades=a.最近成交||[];
  const sales=trades.filter(t=>t.操作==='卖出');
  let realized=0;
  for(const t of sales){
    if(!Number.isFinite(t.盈亏)||! /^(?:[A-Z]{1,8}(?:\.[A-Z]{1,2})?|[0-9]{5})$/.test(t.代码)) continue;
    const gain=Math.round(t.盈亏*100);
    recordSale(book,t.代码,Math.round(t.股数*t.价格*100)-gain,gain);
    realized+=Math.round(gain*(/^\d/.test(t.代码)?HK_FX.港币:HK_FX.美元)/100);
  }
  return {book,incomplete:realized!==Math.round((a.已实现||0)*100) || (sales.length>0 && trades.length>=5)};
}
function performanceBasis(a){
  const {book,incomplete}=saleHistory(a);
  const convert=(k,n)=>Math.round(Math.round(n*100)*(/^\d/.test(k)?HK_FX.港币:HK_FX.美元)/100);
  let open=0,closed=0;
  for(const [k,h] of Object.entries(a.持仓||{})) open+=convert(k,h.成本??h.平均买入价*h.股数);
  for(const [k,h] of Object.entries(book)) closed+=convert(k,h.本金);
  return {book,incomplete,open:open/100,closed:incomplete?null:closed/100,total:incomplete?null:(open+closed)/100};
}
function returnRate(gain,basis){
  return basis>0 && Number.isFinite(gain)?(gain>0?'+':'')+(100*gain/basis).toFixed(2)+'%':'—';
}
  // FX_END
  const STORAGE_PREFIX = 'jy-avatar:';
  const ALBUM_STORAGE_PREFIX = 'jy-album:';
  const THEME_KEY = 'jy-status-theme';
  const AVATAR_EVENT = 'jy-avatar-changed';
  const THEME_EVENT = 'jy-status-theme-changed';
  const DLC_EVENT = 'jy-aura-dlc-changed';
  const READY_EVENT = 'jy-status-engine-ready';
  const ASSET_BASE = 'https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/albums/v1';
  const ASSET_BASE_CDN = 'https://cdn.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/albums/v1';
  const ASSET_BASE_FALLBACK = 'https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/albums/v1';

  let hostWin = window;
  try { if (window.top && window.top.document) hostWin = window.top; } catch (_) {}
  const hostDoc = hostWin.document;

  if (hostWin[ENGINE_KEY] && typeof hostWin[ENGINE_KEY].destroy === 'function') {
    try { hostWin[ENGINE_KEY].destroy(); } catch (_) {}
  }

  // JY_PERIODS_BEGIN
  const JY_PERIODS = [{"id":"高二上","start":[0,"08-01"],"end":[1,"02-20"],"activities":[{"id":"opening","name":"开学周","start":[0,"09-01"],"end":[0,"09-07"],"window":"9月1至7日","places":"教学楼","source":"世界书/事件/开学周.yaml"},{"id":"national","name":"国庆假期","start":[0,"10-01"],"end":[0,"10-07"],"window":"10月1至7日","places":"暨阳站、老城生活圈","source":"世界书/事件/国庆假期.yaml"},{"id":"sports","name":"体育周","start":[0,"10-11"],"end":[0,"10-31"],"window":"10月中下旬","places":"操场、操场器材室","source":"世界书/事件/体育周.yaml"},{"id":"midterm","name":"期中考试","start":[0,"11-01"],"end":[0,"11-10"],"window":"11月上旬","places":"教学楼、图书馆","source":"世界书/事件/期中考试.yaml"},{"id":"hike","name":"远足","start":[0,"11-11"],"end":[0,"11-30"],"window":"11月中下旬","places":"老鹰山","source":"世界书/事件/远足.yaml"},{"id":"new-year","name":"元旦","start":[1,"01-01"],"end":[1,"01-01"],"window":"1月1日前后","places":"教学楼","source":"世界书/事件/元旦.yaml"},{"id":"winter","name":"寒假","start":[1,"01-21"],"end":[1,"02-20"],"window":"1月下旬至2月20日前后","places":"城区与家庭","source":"世界书/事件/寒假.yaml"},{"id":"spring-festival","name":"春节","start":null,"end":null,"window":"农历正月初一","places":"城区与家庭","source":"世界书/事件/寒假.yaml"}],"notice":"报到、日常课业与班级分工逐渐稳定。开学前以返校准备与学校公开安排为主。"},{"id":"高二下","start":[1,"02-21"],"end":[1,"06-30"],"activities":[{"id":"arts","name":"艺术周","start":[1,"04-01"],"end":[1,"04-30"],"window":"4月","places":"音乐教室、礼堂后台","source":"世界书/事件/艺术周.yaml"},{"id":"study-trip","name":"高校研学实践","start":[1,"05-10"],"end":[1,"05-20"],"window":"5月中旬","places":"暨阳站、高铁车厢、浙江大学校园","source":"世界书/事件/高校研学实践.yaml"}],"notice":"春季返校后恢复课业。排练、训练和校外集体活动都按各自的通知与报名安排。"},{"id":"暑假","start":[1,"07-01"],"end":[1,"08-31"],"activities":[{"id":"summer-practice","name":"暑期工读与家教实践","start":[1,"07-01"],"end":[1,"08-15"],"window":"7月至8月中旬","places":"遇见奶茶店、御江湾别墅区、老城居民楼、老鹰山、浣江步道","source":"世界书/事件/暑期工读与家教实践.yaml"}],"notice":"学校按假期开放，查看值班与借阅通知。城内家庭、补课、店铺排班各有安排。"},{"id":"高三上","start":[1,"09-01"],"end":[2,"02-20"],"activities":[{"id":"coming-of-age","name":"高三成人礼与首考誓师","start":[1,"10-20"],"end":[1,"11-10"],"window":"10月下旬至11月上旬，以学校正式通知为准","places":"操场（成人门）、大礼堂、高三教室","source":"世界书/事件/高三成人礼与首考誓师.yaml"}],"notice":"年级可能换教室并公布备考安排。社团与班务的交接由实际负责人确认。"},{"id":"高三下","start":[2,"02-21"],"end":[2,"06-30"],"activities":[{"id":"graduation-night","name":"最后一课与毕业散伙狂欢夜","start":[2,"06-01"],"end":[2,"06-20"],"window":"6月上旬至中旬，高考后按班级组织","places":"高三教室、青悦城大酒楼宴会厅、KTV、浣江步道","source":"世界书/事件/最后一课与毕业散伙狂欢夜.yaml"}],"notice":"复习、报考与毕业手续并行。聚会、录取和去向分别等公开通知或本人确认。"},{"id":"已毕业","start":[2,"07-01"],"end":[99,"12-31"],"notice":"返校需要按访客安排登记。同学各有去向，熟悉的地点也会继续日常营业。","activities":[]}];
  const HKU_PERIODS = [{"id":"大一上","start":[0,"08-15"],"end":[0,"12-31"],"activities":[{"id":"hku-ocamp","name":"Ocamp迎新周","start":[0,"08-25"],"end":[0,"09-10"],"window":"8月下旬至9月上旬","places":"薄扶林老牌舍堂Hall、百周年校园","source":"世界书/港大/事件/Ocamp迎新与破冰局.yaml"},{"id":"hku-typhoon","name":"八号风球停课夜","start":[0,"09-18"],"end":[0,"10-08"],"window":"9月下旬至10月初台风季","places":"薄扶林老牌舍堂Hall、坚尼地城海旁与唐楼、中环与兰桂坊","source":"世界书/港大/事件/八号风球困局.yaml"},{"id":"hku-high-table","name":"High Table高桌晚宴","start":[0,"10-10"],"end":[0,"10-31"],"window":"10月中下旬（以舍堂通知为准）","places":"薄扶林老牌舍堂Hall、本部大楼与陆佑堂","source":"世界书/港大/事件/HighTable高桌晚宴.yaml"},{"id":"hku-reading-week","name":"期中与Group Project周","start":[0,"10-14"],"end":[0,"11-25"],"window":"10月中旬至11月下旬","places":"百周年校园与智华馆、钮鲁诗楼建筑Studio","source":"世界书/港大/事件/GroupProject与DDL周.yaml"},{"id":"hku-holiday-stay","name":"圣诞跨年与维港夜","start":[0,"12-20"],"end":[0,"12-31"],"window":"12月下旬","places":"铜锣湾与维港夜景、坚尼地城海旁与唐楼","source":"世界书/港大/事件/维港跨年与暑期留港.yaml"}],"notice":"新生抵港选课、适应全英课堂与粤语圈层；在舍堂、智华馆与西环街巷间寻找立足点。"},{"id":"大一下","start":[1,"01-01"],"end":[1,"05-31"],"activities":[{"id":"hku-moot-cup","name":"模拟法庭公开赛与中环酒会","start":[1,"02-15"],"end":[1,"03-15"],"window":"2月中旬至3月中旬","places":"本部大楼与陆佑堂、中环与兰桂坊","source":"世界书/港大/事件/模拟法庭公开赛与律政酒会.yaml"},{"id":"hku-superpass","name":"Hall Superpass与续宿季","start":[1,"03-20"],"end":[1,"05-05"],"window":"3月下旬至5月初","places":"薄扶林老牌舍堂Hall、百周年校园与智华馆","source":"世界书/港大/事件/Hall续宿与Superpass.yaml"}],"notice":"春季学期节奏加快，公开赛事、舍堂续宿评估与暑期实习面试接踵而至。"},{"id":"暑期实习","start":[1,"06-01"],"end":[1,"08-31"],"activities":[{"id":"hku-summer-stay","name":"港岛暑期留守与实习","start":[1,"06-15"],"end":[1,"08-20"],"window":"6月中旬至8月下旬","places":"中环与兰桂坊、坚尼地城海旁与唐楼","source":"世界书/港大/事件/维港跨年与暑期留港.yaml"}],"notice":"暴雨与台风季交替，Hall 宿期切换或需在西环续租过渡，留港实习与校园暑研并行。"},{"id":"高年级","start":[1,"09-01"],"end":[4,"06-30"],"activities":[],"notice":"升入高年级后已摸清港校规则，围绕专业深造、中环秋招春招、Hall交接或交换规划自由展开。"},{"id":"已毕业","start":[4,"07-01"],"end":[99,"12-31"],"activities":[],"notice":"已自香港大学毕业，凭 IANG 签注留港发展或开启新阶段；可持校友身份返校。"}];
  // JY_PERIODS_END

  // JY_CAMPUS_BEGIN
  // Shared by the prompt, calendar and MVU. Dates are in the story's local calendar.
  function campusDate(value) {
    const date = typeof value === 'string' ? value.replaceAll('/', '-') : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
    const parsed = new Date(date + 'T12:00:00Z');
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : '';
  }

  function campusYear(value) {
    const year = Number(value);
    return Number.isInteger(year) && year >= 1000 && year <= 9900 ? year : 2020;
  }

  function campusAnchor(edge, year) {
    return edge ? `${year + edge[0]}-${edge[1]}` : '';
  }

  function campusPeriod(periods, date, year, academic) {
    if (academic === '已毕业') return periods.find(period => period.id === '已毕业');
    date = campusDate(date);
    if (!date) return null;
    return periods.find(period => date >= campusAnchor(period.start, year) && date <= campusAnchor(period.end, year)) || null;
  }

  function campusAgeAt(birthday, date) {
    const birth = campusDate(birthday);
    const now = campusDate(date);
    if (!birth || !now || birth > now) return null;
    return Number(now.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(now.slice(5) < birth.slice(5));
  }

  function campusPlayerClass(identity, academic) {
    // Keep custom identities, transfers and class changes from the story.
    if (identity !== '暨阳中学高二重点班学生' && identity !== '暨阳中学高三重点班学生') return identity;
    if (academic === '已毕业') return '暨阳中学毕业生';
    if (academic === '高三上' || academic === '高三下') return '暨阳中学高三重点班学生';
    return identity;
  }

  // Shared by the message writeback and the read-only preview of old snapshots.
  function normalizeCampus(value, today, activityIds) {
    const now = campusDate(today);
    const list = posts => Array.isArray(posts) ? posts.filter(post =>
      post && typeof post.标识 === 'string' && post.标识 && typeof post.标题 === 'string' && typeof post.摘要 === 'string'
    ) : [];
    const isNotice = post => post.渠道 === '公告' || (post.渠道 === '班群' &&
      /老师|班主任|班长|班委|吴臻臻|慕佳芊|教务|教导处|年级组|体育组|校方|学生会|团委|学校|组织者|负责人|Tutor|Dr\.|Hall|舍堂|宿生会|Student Union|港大|院方|梁芷澄|周嘉欣|沈砚秋/.test(post.来源 || ''));
    const knownActivity = post => isNotice(post) && activityIds.includes(post.活动标识);
    const dates = post => [campusDate(post.确认开始), campusDate(post.确认结束)];
    const scheduleRecord = (status, start, end) => {
      if (start && end && start <= end) return {状态: status, 开始: start, 结束: end};
      if (status === '已撤销' || status === '已结束') return {状态: status};
      return null;
    };
    const schedule = {};
    for (const id of activityIds) {
      const record = value?.日程?.[id];
      if (!['已确认', '已结束', '已撤销'].includes(record?.状态)) continue;
      const normalized = scheduleRecord(record.状态, campusDate(record.开始), campusDate(record.结束));
      if (normalized) {
        if (normalized.状态 === '已确认' && now && normalized.结束 < now) normalized.状态 = '已结束';
        schedule[id] = normalized;
      }
    }

    const legacy = list(value?.消息);
    // Only dated official notices, or explicit withdrawals of those notices,
    // may be promoted from the old mixed array.
    const legacyNotice = post => {
      const [start, end] = dates(post);
      return knownActivity(post) && (scheduleRecord('已确认', start, end) ||
        post.状态 === '已撤销' || (post.渠道 === '公告' && post.状态 === '已结束'));
    };
    const datedLegacy = legacy.filter(legacyNotice);
    const proposed = list(value?.有效公告);
    const notices = [...datedLegacy, ...proposed.filter(isNotice)];
    const seenPosts = new Set();
    const seenActivities = new Set();
    const active = [];
    const soon = now ? Date.parse(now) + 7 * 86400000 : 0;
    for (let i = notices.length - 1; i >= 0; i--) {
      const post = notices[i];
      const id = knownActivity(post) ? post.活动标识 : null;
      if (seenPosts.has(post.标识) || (id && seenActivities.has(id))) continue;
      seenPosts.add(post.标识);
      if (id) seenActivities.add(id);
      const [start, end] = dates(post);
      const dated = start && end && start <= end;
      const existing = id ? schedule[id] : null;
      const result = post.状态 === '已撤销' ? '已撤销'
        : post.状态 === '已结束' || (dated && now && end < now) ? '已结束' : '已确认';
      if (result === '已确认' && !dated && ['已撤销', '已结束'].includes(existing?.状态)) continue;
      if (id) {
        const record = scheduleRecord(result, dated ? start : existing?.开始, dated ? end : existing?.结束);
        if (record) schedule[id] = record;
      }
      if (result === '已确认') active.push({post, i, near: Boolean(id && now && dated && Date.parse(start) <= soon)});
    }
    const announcements = active.sort((a, b) => Number(b.near) - Number(a.near) || b.i - a.i)
      .slice(0, 3).sort((a, b) => a.i - b.i).map(({post}) => post);
    const seenDynamics = new Set();
    const feed = [...legacy.filter(post => !legacyNotice(post)), ...proposed.filter(post => !isNotice(post)), ...list(value?.动态流)]
      .reverse().filter(post => {
        if (seenDynamics.has(post.标识) || seenPosts.has(post.标识)) return false;
        seenDynamics.add(post.标识);
        return true;
      }).slice(0, 5).reverse().map(post => {
        const {活动标识, 确认开始, 确认结束, ...dynamic} = post;
        if (dynamic.渠道 === '余波') dynamic.渠道 = '八卦';
        else if (dynamic.渠道 === '来信') dynamic.渠道 = '班群';
        return dynamic;
      });
    return {有效公告: announcements, 动态流: feed, 日程: schedule};
  }
  // JY_CAMPUS_END

  // JY_MAP_SCENES_BEGIN
  const MAP_SCENES = {
    "office": ["高二教师办公室（英语组）的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/office.webp"],
    "canteen": ["食堂的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/canteen.webp"],
    "music": ["音乐教室的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/music.webp"],
    "qing": ["青悦城的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/qing.webp"],
    "mall": ["雄风老商场的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/mall.webp"],
    "tea": ["遇见奶茶店的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/tea.webp"],
    "heritage": ["西施故里与御江湾的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/heritage.webp"],
    "admin": ["行政楼的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/admin.webp"],
    "oldtown": ["老城生活圈的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/oldtown.webp"],
    "river": ["浣江步道的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/river.webp"],
    "station": ["暨阳站的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/station.webp"],
    "equipment": ["操场器材室的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/equipment.webp"],
    "garden": ["小花园的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/garden.webp"],
    "lab": ["实验楼的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/lab.webp"],
    "roof": ["天台的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/roof.webp"],
    "east": ["城东万风新天地的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/east.webp"],
    "wanda": ["万达宝龙商圈的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/wanda.webp"],
    "kfc": ["KFC与正新鸡排的场景照", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/kfc.webp"],
    "copyshop": ["暑假午后的晨光文具复印店", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/copyshop.webp"],
    "arts": ["艺术周彩排前从侧幕望向舞台", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/arts.webp"],
    "sports": ["体育周开赛前的篮球场", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/sports.webp"],
    "mountain": ["雨后老鹰山的听风亭与步道", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/mountain.webp"],
    "corridor": ["雨后湿润的教学楼连廊", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/corridor.webp"],
    "library": ["图书馆靠窗长桌，旧书上放着一张还书单", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/library.webp"],
    "bus": ["傍晚亮起灯的校门公交站", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/bus.webp"],
    "guiyuan": ["老鹰山归元眼的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/guiyuan.webp"],
    "zju": ["浙江大学紫金港校区的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/zju.webp"],
    "qtxie": ["钱塘谢氏剑庐的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/qtxie.webp"],
    "xixige": ["西溪葛氏丹霞的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/xixige.webp"],
    "nanping": ["南屏法华禅院的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/nanping.webp"],
    "shsufu": ["魔都苏氏水府的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/shsufu.webp"],
    "shzhong": ["申城天星钟氏的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/shzhong.webp"],
    "penglai": ["崇明归墟海坛的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/penglai.webp"],
    "siming": ["四明赤水剑宗的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/siming.webp"],
    "tiantai": ["天台赤城洞天的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/tiantai.webp"],
    "tianmu": ["天目灵虚宫的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/tianmu.webp"],
    "maoshan": ["茅山上清宗的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/maoshan.webp"],
    "longhu": ["龙虎山天师府的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/longhu.webp"],
    "wudang": ["武当山紫霄宫的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/wudang.webp"],
    "zhongnan": ["终南山楼观台的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/zhongnan.webp"],
    "qingcheng": ["青城山丈人洞天的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/qingcheng.webp"],
    "kunlun": ["西域昆仑祖脉的场景插图", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/kunlun.webp"],
    "hku-main-building": ["香港大学本部大楼的红砖拱廊", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/main-building.webp"],
    "hku-chi-wah": ["黄昏的百周年校园与智华馆", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/chi-wah.webp"],
    "hku-architecture-studio": ["钮鲁诗楼的深夜建筑工作室", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/architecture-studio.webp"],
    "hku-pok-fu-lam-hall": ["薄扶林舍堂的交谊室", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/pok-fu-lam-hall.webp"],
    "hku-shek-tong-tsui": ["石塘咀茶餐厅与街外电车", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/shek-tong-tsui.webp"],
    "hku-kennedy-town": ["坚尼地城海旁日落", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/kennedy-town.webp"],
    "hku-central-lan-kwai-fong": ["入夜的中环斜街与兰桂坊", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/central-lan-kwai-fong.webp"],
    "hku-victoria-harbour": ["从湾仔海滨望向维港夜景", "https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/victoria-harbour.webp"]
  };
  // JY_MAP_SCENES_END

  // JY_MAP_PLACES_BEGIN
  const MAP_PLACES = [
    {
      "group": "校园",
      "campus": "暨阳中学",
      "items": [
        { "place": "高二重点班教室", "aliases": ["八班", "高二（8）班", "高二(8)班", "高三八班", "高三教室", "教学楼", "教室"], "scene": "corridor", "notes": ["四楼东侧，楼梯通往英语办公室，出楼可去食堂。", "上课以本班师生为主；课间看布告栏和当天值日，放学后可能只剩值日生。"] },
        { "place": "高二教师办公室（英语组）", "aliases": ["英语办公室", "英语组", "教师办公室"], "scene": "office", "notes": ["教学楼三楼西侧，从八班下楼。", "课间可敲门询问，开会、上课或下班时桌前可能没人。"] },
        { "place": "操场", "aliases": ["篮球场", "跑道"], "scene": "sports", "notes": ["教学区外侧，从食堂与教学楼之间可绕过去。", "晨跑、体育课和放学训练共用场地；午休可能有人占球场。"] },
        { "place": "操场器材室", "aliases": ["操场器材室"], "scene": "equipment", "notes": ["从操场按标识到达。体育课与班赛按体育组值班开放，登记领还球、背心与记分牌。平时归还后锁门。"] },
        { "place": "音乐教室", "aliases": ["音乐教室"], "scene": "music", "notes": ["从教学楼按标识到达。上课优先，课外排练需预约并经值班老师同意。平时用于音乐课、练琴和合唱。"] },
        { "place": "礼堂后台", "aliases": ["礼堂后台"], "scene": "arts", "notes": ["从礼堂观众入口附近按标识到达。节目工作人员与获准演出者从侧门通行。演出后清点道具、断电锁门，平时不开放。"] },
        { "place": "图书馆", "aliases": ["借还台", "文学社长桌", "旧书库"], "scene": "library", "notes": ["校园东南角，从教学楼沿连廊过去。", "午休可查当天开放安排；二楼借还，三楼旧书库有门禁，闭馆后借还暂停。"] },
        { "place": "天台", "aliases": ["楼顶", "天台铁门"], "scene": "roof", "notes": ["教学楼楼梯尽头。", "铁门通常锁着；是否开放以现场为准。"] },
        { "place": "食堂", "aliases": ["小炒窗口", "食堂后门"], "scene": "canteen", "notes": ["教学楼与实验楼之间，后侧连廊可往实验楼。", "饭点开窗口，午餐最挤；过时只剩清理或个别窗口。"] },
        { "place": "小花园", "aliases": ["鹅卵石路", "花园长椅"], "scene": "garden", "notes": ["教学楼与实验楼之间的小路。", "可在课间或傍晚路过；雨后长椅潮湿，值班时可能有人巡视。"] },
        { "place": "实验楼", "aliases": ["竞赛自习室", "竞赛教室", "物理实验室"], "scene": "lab", "notes": ["食堂后侧连廊可到，三楼有竞赛自习室。", "实验室按教师安排开放；放学有训练时才容易见到竞赛组。"] },
        { "place": "行政楼", "aliases": ["年级组会议室", "家长接待室", "校长室", "校长办公室", "教务处"], "scene": "admin", "notes": ["从教学区往行政楼入口，校长室在一楼。", "办公室和会议室按公务开放，先敲门或问值班人员。"] }
      ]
    },
    {
      "group": "校门周边",
      "campus": "暨阳中学",
      "items": [
        { "place": "暨阳路校门口", "aliases": ["校门口", "校门公交站", "公交站", "暨阳路"], "scene": "bus", "notes": ["出门接暨阳路，沿临街店铺可走到老雄风或青悦城方向。", "上下学接送人多；校内进出看门卫安排，公交以站牌与当班车辆为准。"] },
        { "place": "雄风老商场", "aliases": ["雄风商场", "老雄风", "雄风"], "scene": "mall", "notes": ["从校门沿街可步行到达，街侧有快餐店。", "白天可逛；晚间按各铺营业情况，放学时学生更多在外街停留。"] },
        { "place": "KFC与正新鸡排", "aliases": ["肯德基", "KFC", "正新鸡排"], "scene": "kfc", "notes": ["雄风外侧临街，回校门沿同一条街走。", "放学高峰排队，打烊时间看门店；校服人群多时也可能碰不到熟人。"] },
        { "place": "青悦城", "aliases": ["无招牌咖啡馆", "青悦城四楼"], "scene": "qing", "notes": ["由校门沿主路步行可达，继续向城区可换乘。", "各楼层各自营业，周末午后人多；四楼咖啡馆可按约碰面。"] },
        { "place": "遇见奶茶店", "aliases": ["遇见奶茶", "遇见店"], "scene": "tea", "notes": ["在放学步行圈内，从校门沿临街铺面找。", "放学时常排队。沈若微平日只排晚自习前短班，考试周暂停，周末或假期可排长班。到店可向店员确认当班。"] },
        { "place": "晨光文具复印店", "aliases": ["晨光文具", "复印店", "文印店"], "scene": "copyshop", "notes": ["校门对面临街店铺之一。", "上课前及放学有学生买文具、打资料；晚间按店门公告。"] }
      ]
    },
    {
      "group": "城区",
      "campus": "暨阳中学",
      "items": [
        { "place": "浣江步道", "aliases": ["浣江边", "浦阳江", "浦阳江边", "河边步道", "浣江路"], "scene": "river", "notes": ["从老城临江街口下到步道，沿江可往西施故里方向。", "傍晚常有散步的人；降雨或水位变化时低处可能封闭。"] },
        { "place": "老城生活圈", "aliases": ["老城窄巷", "老城", "艮塔公园", "次坞打面"], "scene": "oldtown", "notes": ["由暨阳路往旧街和临江巷口走。", "早晚各有营业的食店，窄巷多住户；熟客知道街坊公开消息。"] },
        { "place": "西施故里与御江湾", "aliases": ["西施故里", "御江湾"], "scene": "heritage", "notes": ["从临江步道接景区入口；住宅区有独立门岗。", "景区按公告开放，住宅区访客需住户同意。"] },
        { "place": "城东万风新天地", "aliases": ["万风新天地", "万风"], "scene": "east", "notes": ["由老城向东，可坐公交或由接送车辆前往。", "周末午后餐饮和影院人多，各店分别打烊。"] },
        { "place": "万达宝龙商圈", "aliases": ["万达广场", "宝龙广场", "万达", "宝龙"], "scene": "wanda", "notes": ["两处在不同商业板块，查清目的地再换乘。", "电影、购物和吃饭各有时段；出发前确认是哪个商场。"] },
        { "place": "老鹰山", "aliases": ["老鹰山步道", "老鹰山山脚", "听风亭", "老鹰山观景台"], "scene": "mountain", "notes": ["路线：城区 → 山脚入口 → 主步道 → 听风亭 → 观景台；可原路返回。", "白天按公告开放，雨后侧路湿滑，雷雨或封山时另约。春季新叶、夏季阵雨、秋季远足和冬季短日照会改变现场。", "从城区先到山脚入口，再沿步道上山。", "周末天气好时有散步和登山的人；雨后或天黑后按现场管制。"] },
        { "place": "暨阳站", "aliases": ["高铁站", "暨阳火车站"], "scene": "station", "notes": ["在城西，从校门或老城坐公交或打车。", "按票面车次和站内公告通行，接送人可在站外公共区域等。"] }
      ]
    },
    { "group": "暨阳 · 灵脉", "dlc": true, "items": [
      {"place": "老鹰山归元眼", "aliases": ["归元眼", "太微云岫宗遗殿", "太微云岫宗山门", "听风归元窍", "荒径枯井"], "scene": "guiyuan", "notes": ["老鹰山荒径深处的封门与地下灵泉，山门随实际线索显露。"]}
    ] },
    { "group": "杭城", "dlc": true, "items": [
      {"place": "浙江大学紫金港校区", "aliases": ["浙大紫金港", "紫金港校区", "浙大管理学院"], "scene": "zju", "notes": ["现代大学校园，管理学院与图书馆是谢昭宁日常出入的地点。"]},
      {"place": "钱塘谢氏剑庐", "aliases": ["钱塘剑庐", "谢氏剑庐", "六和塔镇江古眼", "镇江古眼", "钱塘潮汐秘市", "钱塘秘市"], "scene": "qtxie", "notes": ["钱塘潮畔的藏书门庭，六和塔下古眼与潮汐秘市另有通路。"]},
      {"place": "西溪葛氏丹霞", "aliases": ["西溪葛氏", "抱朴丹霞小洞天", "葛氏丹霞", "古方药庄"], "scene": "xixige", "notes": ["西溪水巷深处的药庄与丹霞洞天。"]},
      {"place": "南屏法华禅院", "aliases": ["南屏古刹", "法华禅院", "南屏古寺"], "scene": "nanping", "notes": ["西湖南屏古刹后的止观禅院，内院与前山香火分开。"]}
    ] },
    { "group": "魔都与东海", "dlc": true, "items": [
      {"place": "魔都苏氏水府", "aliases": ["沧溟水府", "苏氏水府", "魔都苏氏", "东海苏家"], "scene": "shsufu", "notes": ["东海近海孤屿与浦江海底灵窍相通的隐世水府。"]},
      {"place": "申城天星钟氏", "aliases": ["静安古钟阁", "天星钟氏", "申城钟氏"], "scene": "shzhong", "notes": ["静安老洋房内的私人古钟阁，暗藏星算与测绘阵具。"]},
      {"place": "崇明归墟海坛", "aliases": ["崇明归墟", "崇明东滩海坛", "东海蓬莱", "蓬莱仙岛", "方丈仙岛", "瀛洲仙岛"], "scene": "penglai", "notes": ["崇明东滩落潮方露的海坛，是通往东海三仙岛的门户。"]}
    ] },
    { "group": "江浙山门", "dlc": true, "items": [
      {"place": "四明赤水剑宗", "aliases": ["四明山", "赤水剑宗", "四明山赤水剑宗"], "scene": "siming", "notes": ["四明山绝壁云瀑后的浙东古剑宗。"]},
      {"place": "天台赤城洞天", "aliases": ["天台山", "天台赤城", "赤城洞天"], "scene": "tiantai", "notes": ["与国清寺同山的赤城洞天，沿丹霞石阶可抵山门。"]},
      {"place": "天目灵虚宫", "aliases": ["天目山", "西天目山", "灵虚宫"], "scene": "tianmu", "notes": ["浙西天目山古杉间的道门净明宗。"]},
      {"place": "茅山上清宗", "aliases": ["茅山", "上清洞天", "茅山山门", "上清宗"], "scene": "maoshan", "notes": ["江南三茅峰上的上清祖庭。"]}
    ] },
    { "group": "华夏名山", "dlc": true, "items": [
      {"place": "龙虎山天师府", "aliases": ["龙虎山", "龙虎山张氏", "天师府"], "scene": "longhu", "notes": ["泸溪河与丹霞群峰之间的正一祖庭。"]},
      {"place": "武当山紫霄宫", "aliases": ["武当山", "武当", "紫霄宫"], "scene": "wudang", "notes": ["武当七十二峰中沿石阶展开的真武道场。"]},
      {"place": "终南山楼观台", "aliases": ["终南山", "楼观台", "终南隐修地"], "scene": "zhongnan", "notes": ["秦岭松林深处的全真清修地。"]},
      {"place": "青城山丈人洞天", "aliases": ["青城山", "青城丈人峰", "丈人洞天"], "scene": "qingcheng", "notes": ["川西青城山隐雾中的药岭与洞天入口。"]},
      {"place": "西域昆仑祖脉", "aliases": ["昆仑祖脉", "昆仑山", "西域昆仑"], "scene": "kunlun", "notes": ["西域雪岭深处的神州龙脉总枢。"]}
    ] },
    {
      "group": "香港大学校园",
      "campus": "香港大学",
      "items": [
        { "place": "本部大楼与陆佑堂", "aliases": ["本部大楼", "陆佑堂", "Loke Yew Hall", "Main Building", "太古桥"], "scene": "hku-main-building", "notes": ["薄扶林半山红砖钟楼与礼堂大厅，Mooting 与学术讲座集中区。"] },
        { "place": "百周年校园与智华馆", "aliases": ["百周年校园", "智华馆", "Chi Wah", "郑裕彤楼", "主图书馆", "HKU站", "香港大学站"], "scene": "hku-chi-wah", "notes": ["港铁出口直抵之校园中枢；智华馆通宵自习区与讨论室常满。"] },
        { "place": "钮鲁诗楼建筑Studio", "aliases": ["钮鲁诗楼", "Knowles", "Studio", "建筑学院"], "scene": "hku-architecture-studio", "notes": ["深夜常亮台灯与泡沫板模型的建筑系 Studio。"] },
        { "place": "薄扶林老牌舍堂Hall", "aliases": ["舍堂", "Hall", "Common Room", "Dining Hall", "宵夜档"], "scene": "hku-pok-fu-lam-hall", "notes": ["Ocamp、High Table 与传统舍堂夜谈的核心场域。"] }
      ]
    },
    {
      "group": "港岛生活圈",
      "campus": "香港大学",
      "items": [
        { "place": "西环石塘咀与茶餐厅", "aliases": ["石塘咀", "茶餐厅", "冰室", "大排档", "熟食中心", "皇后大道西", "山道"], "scene": "hku-shek-tong-tsui", "notes": ["香港烟火气最浓的平价宵夜与双语点单冷暖碰撞街头。"] },
        { "place": "坚尼地城海旁与唐楼", "aliases": ["坚尼地城", "科士街", "旧唐楼", "唐楼", "天台房", "海旁", "海景公寓", "新海旁", "爹核士街"], "scene": "hku-kennedy-town", "notes": ["海旁看落日、现代海景公寓与内地生合租旧唐楼交错并存的西环角落。"] },
        { "place": "中环与兰桂坊", "aliases": ["中环", "兰桂坊", "半山", "自动扶梯", "罗便臣道", "Soho"], "scene": "hku-central-lan-kwai-fong", "notes": ["金融律政写字楼、半山住宅区与夜生活酒吧集中地。"] },
        { "place": "铜锣湾与维港夜景", "aliases": ["铜锣湾", "时代广场", "SOGO", "诚品", "维港", "维多利亚港", "湾仔"], "scene": "hku-victoria-harbour", "notes": ["商圈、诚品书店与跨年维港长廊夜风。"] }
      ]
    }
  ];
  // JY_MAP_PLACES_END

  const MAP_ATLASES = {
    before: {
      title: '暨阳地图 · 灵气复苏前',
      file: 'jiyang-before.webp',
      pins: [['暨阳中学', 27, 35], ['万风新天地', 76, 33], ['旧城', 46, 50], ['浦阳江', 45, 68], ['老鹰山', 86, 76]]
    },
    after: {
      title: '华夏灵脉图 · 灵气复苏后',
      file: 'huaxia-after.webp',
      pins: [['昆仑祖脉', 19, 35], ['青城山', 39, 54], ['终南山', 50, 44], ['武当山', 59, 53], ['龙虎山', 63, 69], ['江浙山门', 69, 48], ['魔都', 78, 55], ['杭城', 73, 65], ['暨阳', 74, 76], ['东海', 87, 63]]
    }
  };

  // JY_HKU_PORTRAITS_BEGIN
  const HKU_PORTRAITS = {
    "梁芷澄": ["hku/liangzhicheng.webp", "原版 · 模拟法庭"],
    "周嘉欣": ["hku/zhoujiaxin.webp", "原版 · 舍堂日常"],
    "林清禾": ["hku/linqinghe-new.webp", "新版 · 图书馆"],
    "顾以宁": ["hku/guyining-new.webp", "新版 · 维港天台"],
    "沈砚秋": ["hku/shenyanqiu.webp", "原版 · 答疑时间"],
    "伊丽莎白": ["hku/elizabeth.webp", "坚尼地城海旁"],
    "陆舒然": ["hku/lushuran.webp", "西环下班夜"],
    "黎思琪": ["hku/laisiqi.webp", "尖沙咀霓虹"],
    "傅清岚": ["hku/fuqinglan.webp", "半山罗便臣道 · 窗畔茶叙"],
    "徐苡晴": ["hku/xuyiqing.webp", "铜锣湾唱片行 · 监听耳机"],
    "叶咏诗": ["hku/yeyongshi.webp", "原版 · 百周年校园"],
    "许浩然": ["hku/xuhaoran.webp", "工程课下课"],
    "陈子轩": ["hku/chenzixuan.webp", "舍堂会客厅"],
    "张家俊": ["hku/zhangjiajun.webp", "庙街夜游"],
    "冯耀祖": ["hku/fengyaozu.webp", "舍堂跟班"],
    "郑芷晴": ["hku/zhengzhiqing.webp", "百周年咖啡角"]
  };
  // JY_HKU_PORTRAITS_END

  const HKU_ALTERNATES = {
    梁芷澄: ['hku/liangzhicheng-new.webp', '新版 · 红砖长廊'],
    周嘉欣: ['hku/zhoujiaxin-new.webp', '新版 · 排球场'],
    林清禾: ['hku/linqinghe.webp', '原版 · 课间自习'],
    顾以宁: ['hku/guyining.webp', '原版 · 建筑 Studio'],
    沈砚秋: ['hku/shenyanqiu-new.webp', '新版 · 教学楼'],
    叶咏诗: ['hku/yeyongshi-new.webp', '新版 · 中庭']
  };
  const ALBUMS = {
    ...Object.fromEntries(Object.entries(HKU_PORTRAITS).map(([name, photo]) =>
      [name, HKU_ALTERNATES[name] ? [photo, HKU_ALTERNATES[name]] : [photo]])),
    '傅清岚': [
      ['hku/fuqinglan.webp', '半山罗便臣道 · 窗畔茶叙'],
      ['hku/fuqinglan-gallery.webp', '港大本部 · 艺术特展'],
      ['hku/fuqinglan-gala.webp', '中环马会 · 晚宴酒会']
    ],
    '许念安': [['nianan/campus.webp', '课间还作业'], ['nianan/library.webp', '图书馆的雨天'], ['nianan/home-diary.webp', '午后居家'], ['nianan/rainy-bookshop.webp', '雨天书店']],
    '苏晚棠': [
      ['su/campus.png', '校园走廊'], ['su/outdoor.png', '天台咖啡'],
      ['su/weekend-breakfast.webp', '周末的草莓吐司'], ['su/ps4-night.webp', '最后一个弯 · PS4 游戏夜'],
      ['su/pic-2.png', '书店闲逛'], ['su/pic-3.png', '雨夜街边'], ['su/pic-4.png', '街角午后']
    ],
    '温书语': [['wen/campus.png', '午后教室'], ['wen/outdoor.png', '旧书店']],
    '沈若微': [['shen/campus.png', '安静课间'], ['shen/outdoor.png', '奶茶店']],
    '慕佳芊': [
      ['mu/campus.png', '办公室'], ['mu/outdoor.png', '旧街散步'],
      ['mu/pic-1.png', '校外照片 01'], ['mu/pic-2.png', '校外照片 02'],
      ['mu/pic-3.png', '校外照片 03'], ['mu/pic-4.png', '校外照片 04'], ['mu/pic-5.png', '校外照片 05']
    ],
    '陈芷汀': [
      ['chen/campus.png', '校园门口'], ['chen/outdoor.png', '城市午后'],
      ['chen/pic-1.png', '校外照片 01'], ['chen/pic-2.png', '校外照片 02'], ['chen/pic-3.png', '校外照片 03'],
      ['chen/pic-4.png', '校外照片 04'], ['chen/pic-5.png', '校外照片 05'], ['chen/pic-6.png', '校外照片 06']
    ],
    '虞淑婉': [
      ['yu/campus.png', '校长室'], ['yu/outdoor.png', '书店傍晚'],
      ['yu/pic-2.png', '生活照片 02'], ['yu/pic-3.png', '生活照片 03'], ['yu/pic-4.png', '生活照片 04'], ['yu/pic-6.jpg', '生活照片 06']
    ],
    '云清晏': [['yunqingyan/campus.webp', '校服 · 初入暨阳'], ['yunqingyan/teahouse.webp', '便装 · 雨后茶铺'], ['yunqingyan/mountain.webp', '宗门服 · 老鹰山']],
    '谢昭宁': [
      ['xiezhaoning/campus.webp', '学院装 · 紫金港'], ['xiezhaoning/sword.webp', '剑庐装 · 钱塘潮'],
      ['xiezhaoning/market.webp', '夜行装 · 潮汐秘市'], ['xiezhaoning/spring.webp', '春日装 · 湖边桂糕'],
      ['xiezhaoning/city.webp', '城市装 · 暮色天台']
    ]
  };

  const CHAR_THRESHOLDS = {
    '苏晚棠': [20, 50, 80, 90],
    '温书语': [20, 50, 80, 90],
    '沈若微': [20, 50, 80, 90],
    '许念安': [20, 50, 80, 90],
    '慕佳芊': [20, 50, 80, 90],
    '陈芷汀': [40, 60, 80, 90],
    '虞淑婉': [25, 55, 80, 90],
    '云清晏': [20, 50, 80, 90],
    '谢昭宁': [20, 50, 80, 90],
    '梁芷澄': [20, 50, 80, 90],
    '周嘉欣': [20, 50, 80, 90],
    '林清禾': [20, 50, 80, 90],
    '顾以宁': [20, 50, 80, 90],
    '沈砚秋': [25, 55, 80, 90],
    '伊丽莎白': [20, 50, 80, 90],
    '叶咏诗': [20, 50, 80, 90],
    '陆舒然': [20, 50, 80, 90],
    '黎思琪': [25, 55, 80, 90],
    '傅清岚': [21, 55, 75, 95],
    '徐苡晴': [20, 50, 80, 90]
  };

  const PROFILES = {
    '许念安': { name: '念安', initial: '念', bg: '#4f688a' },
    '苏晚棠': { name: 'Margot.', initial: 'M', bg: '#c95b42' },
    '温书语': { name: '兰舟.', initial: '舟', bg: '#3c7399' },
    '沈若微': { name: '小微', initial: '微', bg: '#8a6d52' },
    '陈芷汀': { name: '汀汀不听话✨', initial: '汀', bg: '#b4456c' },
    '慕佳芊': { name: 'Mumu慕老师', initial: '芊', bg: '#c9882c' },
    '虞淑婉': { name: '虞淑婉', initial: '婉', bg: '#2e5950' },
    '云清晏': { name: '云清晏', initial: '云', bg: '#1d6b61' },
    '谢昭宁': { name: '谢昭宁', initial: '谢', bg: '#2b5f75' },
    '吴臻臻': { name: 'Zhen_23⚡', initial: 'Z', bg: '#1c1c1e' },
    'Zhen': { name: 'Zhen_23⚡', initial: 'Z', bg: '#1c1c1e' },
    '梁芷澄': { name: 'Ashley.L', initial: 'A', bg: '#3c5778' },
    '周嘉欣': { name: 'Kayan⚡', initial: 'K', bg: '#d16d3b' },
    '林清禾': { name: '清禾', initial: '禾', bg: '#2e7060' },
    '顾以宁': { name: 'Vesper.archive', initial: 'V', bg: '#6c4f8c' },
    '沈砚秋': { name: 'Yanqiu.S', initial: '秋', bg: '#2e5950' },
    '伊丽莎白': { name: 'Liz.hk', initial: 'E', bg: '#2f6f99' },
    '陆舒然': { name: '舒然.shuran', initial: '陆', bg: '#b56576' },
    '黎思琪': { name: 'Kelly.L', initial: '黎', bg: '#855d78' },
    '傅清岚': { name: 'Catherine.F', initial: '傅', bg: '#7d2948' },
    '徐苡晴': { name: 'mina.rnb', initial: '徐', bg: '#d97b54' },
    '许浩然': { name: '阿浩', initial: '浩', bg: '#4b6c5c' },
    '陈子轩': { name: 'Marcus.C', initial: 'M', bg: '#222831' },
    '叶咏诗': { name: 'Wincy.Y', initial: 'W', bg: '#6e7385' }
  };

  const IGNORED_MAP_ALIASES = new Set(['公交站', '高铁站', '复印店', '文印店', '教师办公室']);

  const SHARED_CSS = `
    .jy-status {
      position: relative;
      --c-ink: #1e2a27;
      --c-muted: #5d6e68;
      --c-soft: #85948e;
      --c-paper: #faf7f0;
      --c-panel: #ffffff;
      --c-wash: #f2ede1;
      --c-line: rgba(30, 86, 76, 0.16);
      --c-primary: #1e564c;
      --c-accent: #c97b36;
      --c-warm: #d8a657;
      --c-cool: #3c7399;
      --c-crimson: #b83c4c;
      --rose-ink: #95385f;
      --rose-wash: #f9e2eb;
      --rose-line: #e8bdd0;
      --shadow-panel: 0 12px 28px rgba(24, 42, 37, 0.1), 0 2px 6px rgba(24, 42, 37, 0.05);
      box-sizing: border-box;
      width: min(740px, calc(100% - 12px));
      margin: 10px auto;
      color: var(--c-ink);
      font-family: "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 12.5px;
      line-height: 1.48;
      color-scheme: light;
    }
    .jy-status *, .jy-status *::before, .jy-status *::after { box-sizing: border-box; }
    .jy-status [hidden] { display: none !important; }

    .jy-shell {
      position: relative;
      overflow: hidden;
      border: 1px solid var(--c-line);
      border-radius: 14px;
      background:
        radial-gradient(circle at 100% 0%, rgba(201, 123, 54, 0.09), transparent 38%),
        radial-gradient(circle at 0% 0%, rgba(30, 86, 76, 0.09), transparent 34%),
        var(--c-paper);
      box-shadow: var(--shadow-panel);
    }
    .jy-shell::before {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      background:
        linear-gradient(90deg, rgba(30, 86, 76, 0.035) 1px, transparent 1px) 0 0 / 20px 20px,
        linear-gradient(rgba(30, 86, 76, 0.03) 1px, transparent 1px) 0 0 / 20px 20px;
      mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.55), transparent 48%);
    }

    /* Header */
    .jy-head {
      position: relative;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 12px;
      padding: 12px 14px 10px;
      border-bottom: 1px solid var(--c-line);
      background: linear-gradient(120deg, rgba(235, 243, 238, 0.9), rgba(250, 245, 235, 0.94));
    }
    .jy-badge {
      position: relative;
      display: grid;
      place-items: center;
      flex: 0 0 auto;
      width: 40px;
      height: 40px;
      border: 1px solid rgba(255, 255, 255, 0.25);
      border-radius: 10px;
      background: linear-gradient(145deg, #1e564c, #2f7d72);
      color: #fdfaf2;
      font-family: ui-serif, "Noto Serif SC", "Songti SC", serif;
      font-size: 12px;
      font-weight: 850;
      line-height: 1.08;
      letter-spacing: 0.06em;
      box-shadow: 0 4px 10px rgba(30, 86, 76, 0.24), inset 0 0 0 2px rgba(216, 166, 87, 0.35);
    }
    .jy-title { flex: 1 1 180px; min-width: 0; }
    .jy-kicker-row { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
    .jy-kicker { color: var(--c-muted); font-size: 10.5px; font-weight: 700; letter-spacing: 0.04em; }
    .jy-loc-pill {
      display: inline-flex;
      align-items: center;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(30, 86, 76, 0.1);
      color: var(--c-primary);
      font-size: 10px;
      font-weight: 750;
    }
    .jy-loc-pill[data-empty="true"] { display: none; }
    .jy-location {
      margin-top: 2px;
      color: var(--c-ink);
      font-family: ui-serif, "Noto Serif SC", "Songti SC", serif;
      font-size: clamp(16px, 2.8vw, 20px);
      font-weight: 850;
      line-height: 1.24;
      overflow-wrap: anywhere;
    }
    .jy-time {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 8px;
      padding: 5px 10px;
      border: 1px solid var(--c-line);
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.78);
      font-variant-numeric: tabular-nums;
    }
    .jy-date { color: var(--c-accent); font-size: 12px; font-weight: 800; }
    .jy-weekday { color: var(--c-ink); font-size: 11px; font-weight: 700; }
    .jy-period {
      padding: 1px 6px;
      border-radius: 5px;
      background: rgba(30, 86, 76, 0.09);
      color: var(--c-primary);
      font-size: 10.5px;
      font-weight: 700;
    }

    .jy-scene-tools { display: flex; align-items: center; gap: 6px; }
    .jy-theme-button {
      display: inline-flex; align-items: center; justify-content: center;
      width: 58px; height: 34px; padding: 2px; border: 0; border-radius: 999px; background: transparent; cursor: pointer;
    }
    .jy-theme-track {
      position: relative; display: flex; align-items: center; justify-content: space-between;
      width: 52px; height: 28px; padding: 0 5px;
      border: 1px solid rgba(30, 86, 76, 0.22); border-radius: 999px;
      background: #e6eadf; color: #5c7067;
    }
    .jy-theme-track::before {
      content: ""; position: absolute; z-index: 0; top: 3px; left: 3px;
      width: 20px; height: 20px; border-radius: 50%; background: #fffcf5;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2); transition: transform .2s ease;
    }
    .jy-theme-icon { position: relative; z-index: 1; display: grid; place-items: center; width: 14px; height: 14px; }
    .jy-theme-icon svg { display: block; width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
    .jy-theme-sun { color: #c58432; }
    .jy-theme-moon { color: #5f7167; }
    .jy-status[data-theme="dark"] .jy-theme-track { border-color: #5b7268; background: #1a2822; color: #b7d3c2; }
    .jy-status[data-theme="dark"] .jy-theme-track::before { transform: translateX(24px); background: #d6e6d8; }

    .jy-map-button, .jy-phone-button, .jy-inventory-button {
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      min-height: 34px; border: 1px solid rgba(30, 86, 76, 0.22); border-radius: 8px;
      background: rgba(255, 255, 255, 0.86); color: var(--c-primary);
      cursor: pointer; font: inherit; font-size: 12px; font-weight: 750;
      transition: transform .14s ease, background .14s ease, border-color .14s ease;
    }
    .jy-map-button, .jy-phone-button { padding: 0 10px; }
    .jy-map-button svg, .jy-phone-button svg, .jy-inventory-button svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
    .jy-inventory-button { position: relative; width: 34px; padding: 0; color: var(--c-accent); border-color: rgba(201, 123, 54, 0.28); }
    .jy-map-button:hover, .jy-phone-button:hover, .jy-inventory-button:hover { transform: translateY(-1px); background: #fff; }
    .jy-mini-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .jy-mini-tool-btn {
      min-height: 26px; padding: 2px 9px; border: 1px solid var(--c-line); border-radius: 999px;
      background: color-mix(in srgb, var(--c-primary) 8%, var(--c-panel)); color: var(--c-primary);
      cursor: pointer; font: inherit; font-size: 11px; font-weight: 750;
      transition: transform .14s ease, background .14s ease, border-color .14s ease;
    }
    .jy-mini-tool-btn:hover { transform: translateY(-1px); border-color: var(--c-primary); background: color-mix(in srgb, var(--c-primary) 15%, var(--c-panel)); }
    .jy-breakthrough-chip {
      display: inline-flex; align-items: center; gap: 3px;
      padding: 1px 7px; border-radius: 999px;
      border: 1px solid color-mix(in srgb, var(--c-accent) 48%, transparent);
      background: color-mix(in srgb, var(--c-accent) 16%, transparent);
      color: var(--c-accent); font-size: 10px; font-weight: 800;
      animation: jyPulseSoft 2.2s ease-in-out infinite;
    }
    @keyframes jyPulseSoft { 0%, 100% { opacity: 1; } 50% { opacity: .68; } }
    .jy-inventory-count {
      position: absolute; right: -5px; bottom: -5px; display: grid; place-items: center;
      min-width: 16px; height: 16px; padding: 0 3px; border: 1px solid #fff; border-radius: 999px;
      background: var(--c-accent); color: #fff; font-size: 9.5px; font-weight: 800; line-height: 1;
    }

    /* Scene Strip */
    .jy-scene-now {
      position: relative;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 12px;
      padding: 7px 14px;
      border-bottom: 1px solid var(--c-line);
      background: var(--c-wash);
      font-size: 11.5px;
    }
    .jy-scene-now b { color: var(--c-primary); font-weight: 750; margin-right: 3px; }
    .jy-stage-chip {
      display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px;
      border-radius: 999px; background: rgba(30, 86, 76, 0.11); color: var(--c-primary); font-weight: 750;
    }
    .jy-aura-chip {
      display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px;
      border: 1px solid rgba(201, 146, 56, 0.42); border-radius: 999px;
      background: linear-gradient(120deg, rgba(29, 107, 97, 0.14), rgba(201, 146, 56, 0.12));
      color: var(--c-primary); font-weight: 750;
    }
    .jy-aura-chip b { color: var(--c-accent); }
    .jy-acad-chip {
      display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px;
      border: 1px solid rgba(91, 103, 112, 0.38); border-radius: 999px;
      background: rgba(91, 103, 112, 0.10); color: #3c4750; font-weight: 750; cursor: pointer;
    }
    .jy-acad-chip b { opacity: .82; }
    .jy-acad-chip:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    .jy-status[data-acad-tier="0"] .jy-acad-chip { border-color: rgba(91, 103, 112, 0.42); color: #46515a; background: rgba(91, 103, 112, 0.10); }
    .jy-status[data-acad-tier="1"] .jy-acad-chip { border-color: rgba(42, 111, 99, 0.44); color: #205a50; background: rgba(42, 111, 99, 0.11); }
    .jy-status[data-acad-tier="2"] .jy-acad-chip { border-color: rgba(138, 93, 52, 0.48); color: #754a24; background: rgba(138, 93, 52, 0.12); }
    .jy-status[data-acad-tier="3"] .jy-acad-chip { border-color: rgba(123, 45, 67, 0.48); color: #74283d; background: rgba(123, 45, 67, 0.11); }
    .jy-status[data-acad-tier="4"] .jy-acad-chip { border-color: rgba(40, 75, 122, 0.50); color: #23436e; background: rgba(40, 75, 122, 0.12); }
    .jy-status[data-acad-tier="5"] .jy-acad-chip { border-color: rgba(184, 137, 58, 0.65); color: #195446; background: linear-gradient(120deg, rgba(28, 93, 78, 0.13), rgba(184, 137, 58, 0.14)); }
    .jy-status[data-acad-tier="6"] .jy-acad-chip { border-color: rgba(201, 150, 59, 0.72); color: #4b2a5e; background: linear-gradient(120deg, rgba(82, 47, 102, 0.14), rgba(201, 150, 59, 0.16)); }
    .jy-status[data-acad-tier="7"] .jy-acad-chip { border-color: rgba(212, 168, 79, 0.80); color: #631d2c; background: linear-gradient(120deg, rgba(107, 33, 49, 0.15), rgba(212, 168, 79, 0.19)); }
    .jy-status[data-acad-tier="8"] .jy-acad-chip { border-color: rgba(217, 175, 82, 0.85); color: #f6e09f; background: linear-gradient(135deg, #162036, #243150); }
    .jy-status[data-theme="dark"][data-acad-tier="0"] .jy-acad-chip { color: #b8c6d1; border-color: rgba(167, 182, 194, 0.44); background: rgba(167, 182, 194, 0.14); }
    .jy-status[data-theme="dark"][data-acad-tier="1"] .jy-acad-chip { color: #82d9c8; border-color: rgba(124, 210, 193, 0.46); background: rgba(124, 210, 193, 0.14); }
    .jy-status[data-theme="dark"][data-acad-tier="2"] .jy-acad-chip { color: #e5b686; border-color: rgba(224, 176, 126, 0.48); background: rgba(224, 176, 126, 0.14); }
    .jy-status[data-theme="dark"][data-acad-tier="3"] .jy-acad-chip { color: #f0a1b8; border-color: rgba(230, 149, 173, 0.50); background: rgba(230, 149, 173, 0.15); }
    .jy-status[data-theme="dark"][data-acad-tier="4"] .jy-acad-chip { color: #9bc5f9; border-color: rgba(141, 185, 242, 0.52); background: rgba(141, 185, 242, 0.16); }
    .jy-status[data-theme="dark"][data-acad-tier="5"] .jy-acad-chip { color: #8ce0c9; border-color: rgba(224, 186, 108, 0.62); background: linear-gradient(120deg, rgba(28, 93, 78, 0.34), rgba(224, 186, 108, 0.18)); }
    .jy-status[data-theme="dark"][data-acad-tier="6"] .jy-acad-chip { color: #d8b5f5; border-color: rgba(231, 194, 111, 0.68); background: linear-gradient(120deg, rgba(82, 47, 102, 0.40), rgba(231, 194, 111, 0.20)); }
    .jy-status[data-theme="dark"][data-acad-tier="7"] .jy-acad-chip { color: #f7a7b6; border-color: rgba(240, 202, 117, 0.74); background: linear-gradient(120deg, rgba(107, 33, 49, 0.44), rgba(240, 202, 117, 0.22)); }
    .jy-status[data-theme="dark"][data-acad-tier="8"] .jy-acad-chip { color: #f7de96; border-color: rgba(245, 216, 140, 0.85); background: linear-gradient(135deg, #101728, #222f4d); }
    .jy-intimate-note { display: none; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 999px; background: var(--rose-wash); color: var(--rose-ink); font-weight: 800; }
    .jy-status[data-intimate-scene="true" i] .jy-intimate-note { display: inline-flex; }

    /* Bento Tabs */
    .jy-tabs {
      position: relative;
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 5px;
      padding: 7px 12px;
      border-bottom: 1px solid var(--c-line);
      background: color-mix(in srgb, var(--c-wash) 52%, var(--c-panel));
    }
    .jy-tab-btn {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      min-width: 0;
      min-height: 34px;
      padding: 4px 6px;
      border: 1px solid transparent;
      border-radius: 9px;
      background: transparent;
      color: var(--c-muted);
      cursor: pointer;
      font: inherit;
      font-size: 12px;
      font-weight: 750;
      white-space: nowrap;
      transition: background .16s ease, color .16s ease, border-color .16s ease, box-shadow .16s ease, transform .14s ease;
    }
    .jy-tab-btn:hover { background: color-mix(in srgb, var(--c-primary) 7%, transparent); color: var(--c-ink); }
    .jy-tab-btn[aria-selected="true"] {
      border-color: var(--c-line);
      background: var(--c-panel);
      color: var(--c-primary);
      box-shadow: 0 3px 10px rgba(24, 42, 37, 0.09);
    }
    .jy-tab-btn[aria-selected="true"]::after {
      content: "";
      position: absolute;
      left: 22%;
      right: 22%;
      bottom: 2px;
      height: 2px;
      border-radius: 999px;
      background: var(--c-accent);
    }
    .jy-tab-count {
      display: inline-grid;
      place-items: center;
      min-width: 17px;
      height: 17px;
      padding: 0 4px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--c-primary) 13%, transparent);
      color: var(--c-primary);
      font-size: 10px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
    }

    /* Tab Panels */
    .jy-panels { position: relative; padding: 11px 12px 13px; }
    .jy-tab-panel { display: none; animation: jyFadeIn .18s ease; }
    .jy-tab-panel[data-active="true"] { display: block; }
    @keyframes jyFadeIn { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }

    .jy-people-bar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 8px; margin-bottom: 10px;
    }
    .jy-people-hint { color: var(--c-muted); font-size: 11px; }
    .jy-filter-pills { display: inline-flex; padding: 2px; border: 1px solid var(--c-line); border-radius: 8px; background: var(--c-wash); }
    .jy-filter-pill {
      border: 0; border-radius: 6px; padding: 4px 10px; background: transparent;
      color: var(--c-muted); cursor: pointer; font: inherit; font-size: 11px; font-weight: 750;
      transition: background .14s ease, color .14s ease;
    }
    .jy-filter-pill[aria-pressed="true"] { background: var(--c-panel); color: var(--c-primary); box-shadow: 0 1px 4px rgba(0,0,0,0.08); }

    /* People Cards */
    .jy-people { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .jy-people[data-view="all"] { grid-template-columns: repeat(auto-fill, minmax(205px, 1fr)); }
    .jy-person {
      --tone: var(--c-primary);
      position: relative;
      min-width: 0;
      padding: 11px 12px;
      border: 1px solid var(--c-line);
      border-left: 3.5px solid var(--tone);
      border-radius: 11px;
      background:
        radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--tone) 9%, transparent), transparent 46%),
        var(--c-panel);
      box-shadow: 0 4px 14px rgba(24, 42, 37, 0.05);
      transition: transform .16s ease, box-shadow .16s ease, border-color .16s ease;
    }
    .jy-person:hover {
      transform: translateY(-1px);
      box-shadow: 0 8px 20px rgba(24, 42, 37, 0.09);
    }
    .jy-person[data-tone="warm"] { --tone: #c95b42; }
    .jy-person[data-tone="quiet"] { --tone: #3c7399; }
    .jy-person[data-tone="guard"] { --tone: #8a6d52; }
    .jy-person[data-tone="perfect"] { --tone: #4f688a; }
    .jy-person[data-tone="bright"] { --tone: #c9882c; }
    .jy-person[data-tone="silk"] { --tone: #b4456c; }
    .jy-person[data-tone="principal"] { --tone: #2e5950; }
    .jy-person[data-tone="immortal"] { --tone: #1d6b61; border-top-color: rgba(201, 146, 56, 0.36); }
    .jy-person[data-tone="azure-sword"] { --tone: #2b5f75; border-top-color: rgba(91, 164, 194, 0.38); }
    .jy-immortal-pill {
      padding: 0 5px; border: 1px solid rgba(201, 146, 56, 0.45); border-radius: 4px;
      background: linear-gradient(120deg, rgba(29, 107, 97, 0.14), rgba(201, 146, 56, 0.14));
      color: #1d6b61; font-size: 9.5px; font-weight: 750;
    }
    .jy-status[data-theme="dark"] .jy-immortal-pill { color: #8ad3be; border-color: rgba(226, 184, 98, 0.42); }
    .jy-cultivation-panel {
      grid-column: 1 / -1;
      margin-top: 8px; padding: 10px 12px;
      border: 1px solid rgba(180, 122, 46, 0.34);
      border-radius: 9px;
      background: linear-gradient(140deg, rgba(26, 84, 73, 0.08), rgba(180, 122, 46, 0.08));
      box-shadow: inset 0 0 0 1px rgba(180, 122, 46, 0.12);
    }
    .jy-cultivation-head {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px;
      margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px dashed var(--c-line);
    }
    .jy-cultivation-title {
      font-family: ui-serif, "Noto Serif SC", "Songti SC", serif;
      font-size: 12px; font-weight: 850; letter-spacing: 0.04em; color: var(--c-primary);
    }
    .jy-cultivation-title::before { content: "❖ "; color: var(--c-accent); }
    .jy-cultivation-stage-pill {
      padding: 1px 8px; border: 1px solid rgba(180, 122, 46, 0.4); border-radius: 999px;
      background: rgba(180, 122, 46, 0.12); color: var(--c-accent); font-size: 10.5px; font-weight: 800;
    }
    .jy-cultivation-metrics {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-bottom: 7px;
    }
    .jy-cult-tile {
      min-width: 0; padding: 6px 8px; border: 1px solid var(--c-line); border-radius: 7px;
      background: color-mix(in srgb, var(--c-panel) 84%, transparent);
      display: flex; flex-direction: column; gap: 2px;
    }
    .jy-cult-tile b { color: var(--c-muted); font-size: 10px; font-weight: 750; letter-spacing: 0.03em; }
    .jy-cult-tile span { color: var(--c-ink); font-size: 11.5px; font-weight: 800; overflow-wrap: anywhere; }
    .jy-cult-tile-realm span { color: var(--c-primary); font-family: ui-serif, "Noto Serif SC", "Songti SC", serif; }
    .jy-cult-tile-qi { grid-column: 1 / -1; }
    .jy-cult-state-val[data-state-alert="true"] { color: var(--c-crimson); }
    .jy-cult-qi-row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; }
    .jy-cult-qi-bar {
      position: relative; height: 5px; margin-top: 3px; border-radius: 999px;
      background: rgba(112, 86, 46, 0.14); overflow: hidden;
    }
    .jy-cult-qi-fill {
      display: block; height: 100%; width: calc(clamp(0, var(--qi, 0), 100) * 1%);
      border-radius: inherit;
      background: linear-gradient(90deg, var(--c-primary), var(--c-accent));
      transition: width .3s ease;
    }
    .jy-cultivation-lists { display: grid; gap: 5px; font-size: 11px; }
    .jy-cult-list-row {
      display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 6px; align-items: baseline;
      padding: 4px 7px; border-radius: 6px; background: color-mix(in srgb, var(--c-wash) 72%, transparent);
    }
    .jy-cult-list-row b { color: var(--c-primary); font-size: 10.5px; }
    .jy-cult-list-row span { color: var(--c-ink); overflow-wrap: anywhere; }
    .jy-person[data-present="false"],
    .jy-person[data-present="False"],
    .jy-person[data-present="0"],
    .jy-person[data-present="否"],
    .jy-person[data-present="不在场"] { display: none; }
    .jy-people[data-view="all"] .jy-person[data-present="false"],
    .jy-people[data-view="all"] .jy-person[data-present="False"],
    .jy-people[data-view="all"] .jy-person[data-present="0"],
    .jy-people[data-view="all"] .jy-person[data-present="否"],
    .jy-people[data-view="all"] .jy-person[data-present="不在场"] {
      display: block;
      opacity: 0.72;
    }
    .jy-people[data-view="all"] .jy-detail-grid,
    .jy-people[data-view="all"] .jy-thought { display: none; }
    .jy-person-offsite-loc { display: none; margin-top: 5px; color: var(--c-muted); font-size: 10.5px; overflow-wrap: anywhere; }
    .jy-people[data-view="all"] .jy-person-offsite-loc { display: block; }
    .jy-people-empty {
      grid-column: 1 / -1;
      padding: 22px 14px;
      border: 1px dashed var(--c-line);
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.48);
      color: var(--c-muted);
      text-align: center;
      font-size: 12px;
    }

    .jy-person-head { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .jy-avatar {
      flex: 0 0 auto; width: 44px; height: 44px;
      border: 2px solid var(--tone); border-radius: 50%;
      object-fit: cover; object-position: center top;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.12);
      cursor: zoom-in; transition: transform .16s ease;
    }
    .jy-avatar:hover { transform: scale(1.06); }
    .jy-name-wrap { flex: 1 1 auto; min-width: 0; }
    .jy-name-line { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 5px; }
    .jy-name { font-size: 13.5px; font-weight: 800; color: var(--c-ink); overflow-wrap: anywhere; }
    .jy-presence-dot {
      display: none; padding: 0 5px; border-radius: 4px;
      background: rgba(30, 86, 76, 0.12); color: var(--c-primary); font-size: 9.5px; font-weight: 750;
    }
    .jy-people[data-view="all"] .jy-person:not([data-present="false"]):not([data-present="False"]):not([data-present="0"]) .jy-presence-dot { display: inline-block; }
    .jy-unlock-heart {
      display: none; place-items: center; width: 18px; height: 18px;
      border: 1px solid var(--rose-line); border-radius: 50%;
      background: var(--rose-wash); color: var(--rose-ink); font-size: 11px; line-height: 1;
    }
    .jy-person[data-intimacy-unlocked="true" i] .jy-unlock-heart { display: inline-grid; }
    .jy-meta-line { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-top: 2px; }
    .jy-stage {
      padding: 1px 6px; border-radius: 5px;
      background: color-mix(in srgb, var(--tone) 12%, transparent);
      color: var(--tone); font-size: 10px; font-weight: 750;
    }
    .jy-mood {
      max-width: 100%; padding: 1px 7px; border-radius: 999px;
      background: rgba(216, 166, 87, 0.2); color: #865e14;
      font-size: 10px; font-weight: 700; overflow-wrap: anywhere;
    }
    .jy-lock-pill {
      padding: 0 5px; border-radius: 4px;
      background: rgba(138, 109, 82, 0.15); color: #7a5c3d;
      font-size: 9.5px; font-weight: 750;
    }
    .jy-control-pill {
      padding: 0 5px; border-radius: 4px;
      background: rgba(184, 60, 76, 0.14); color: var(--c-crimson);
      font-size: 9.5px; font-weight: 800;
    }
    .jy-album-button {
      display: inline-grid; place-items: center; flex: 0 0 auto;
      width: 28px; height: 28px; border: 1px solid var(--c-line); border-radius: 7px;
      background: var(--c-wash); color: var(--tone); cursor: pointer; font-size: 0;
    }
    .jy-album-button::before {
      content: ""; width: 14px; height: 11px; border: 1.8px solid currentColor; border-radius: 2.5px;
      background: radial-gradient(circle at 72% 30%, currentColor 0 1.4px, transparent 1.6px),
        linear-gradient(142deg, transparent 48%, currentColor 49% 53%, transparent 54%) 0 100% / 100% 65% no-repeat;
    }
    .jy-album-button:hover { background: var(--c-panel); border-color: var(--tone); }

    /* Progress Bars with Threshold Ticks */
    .jy-bar-row { margin-top: 7px; }
    .jy-bar-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; color: var(--c-muted); font-size: 10.5px; }
    .jy-num { color: var(--tone); font-weight: 800; font-variant-numeric: tabular-nums; }
    .jy-bar {
      position: relative; height: 6px; margin-top: 3px; overflow: hidden;
      border-radius: 999px; background: rgba(30, 42, 39, 0.1);
    }
    .jy-fill {
      --v: 0;
      display: block; width: clamp(0%, calc(var(--v) * 1%), 100%); height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, color-mix(in srgb, var(--tone) 68%, #fff), var(--tone));
      transition: width .25s ease;
    }
    .jy-bar[data-metric="control"][data-level="high"] .jy-fill,
    .jy-bar[data-metric="control"][data-level="critical"] .jy-fill {
      background: linear-gradient(90deg, #d8707c, #b83c4c);
    }
    .jy-tick {
      position: absolute; top: 0; bottom: 0; width: 1.5px;
      background: rgba(255, 255, 255, 0.72); pointer-events: none;
    }

    .jy-detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 8px; margin-top: 7px; }
    .jy-detail { display: flex; gap: 4px; align-items: baseline; min-width: 0; }
    .jy-detail-wide { grid-column: 1 / -1; }
    .jy-detail b { flex: 0 0 auto; color: var(--c-muted); font-size: 10px; font-weight: 700; }
    .jy-detail span { min-width: 0; color: var(--c-ink); font-size: 11px; overflow-wrap: anywhere; white-space: normal; }
    .jy-thought {
      margin-top: 7px; padding: 5px 8px;
      border-left: 2px solid color-mix(in srgb, var(--tone) 55%, transparent);
      border-radius: 0 7px 7px 0;
      background: color-mix(in srgb, var(--tone) 6%, var(--c-paper));
      color: var(--c-muted); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere;
    }
    .jy-thought::before { content: "「"; color: var(--tone); opacity: 0.7; }
    .jy-thought::after { content: "」"; color: var(--tone); opacity: 0.7; }

    /* Student ID Pass */
    .jy-student-card {
      position: relative;
      padding: 13px 14px;
      border: 1.5px solid var(--c-primary);
      border-radius: 12px;
      background:
        radial-gradient(circle at 96% 10%, rgba(201, 123, 54, 0.1), transparent 36%),
        linear-gradient(135deg, var(--c-panel) 0%, var(--c-wash) 100%);
      box-shadow: 0 6px 18px rgba(30, 86, 76, 0.1);
      overflow: hidden;
    }
    .jy-card-top-decor {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      padding-bottom: 7px; margin-bottom: 10px; border-bottom: 2px solid var(--c-primary);
    }
    .jy-card-school-cn { font-family: ui-serif, "Noto Serif SC", "Songti SC", serif; font-size: 14px; font-weight: 900; color: var(--c-primary); }
    .jy-card-school-en { font-size: 8px; font-weight: 750; color: var(--c-muted); letter-spacing: 0.08em; }
    .jy-card-barcode {
      width: 58px; height: 20px; border-radius: 2px; opacity: 0.55;
      background: repeating-linear-gradient(90deg, var(--c-primary) 0 2px, transparent 2px 4px, var(--c-primary) 4px 5px, transparent 5px 8px, var(--c-primary) 8px 11px, transparent 11px 13px);
    }
    .jy-card-body { display: grid; grid-template-columns: 78px minmax(0, 1fr); gap: 12px; align-items: start; }
    .jy-card-photo-frame {
      position: relative; width: 76px; height: 96px; border: 2px solid var(--c-primary); border-radius: 6px;
      overflow: hidden; background: #213e38;
    }
    .jy-card-photo-frame .jy-avatar.jy-me-avatar { width: 100%; height: 100%; border: 0; border-radius: 0; }
    .jy-card-photo-stamp {
      position: absolute; bottom: 2px; right: 2px; padding: 1px 4px; border-radius: 3px;
      background: rgba(30, 86, 76, 0.9); color: #fff; font-size: 8px; pointer-events: none;
    }
    .jy-card-info-table { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .jy-card-name-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px; margin-bottom: 2px; }
    .jy-card-name-val { font-size: 16px; font-weight: 900; color: var(--c-ink); }
    .jy-me-tag { padding: 1px 7px; border-radius: 999px; background: rgba(60, 115, 153, 0.14); color: var(--c-cool); font-size: 10px; font-weight: 700; }
    .jy-card-row { display: grid; grid-template-columns: 44px minmax(0, 1fr); font-size: 11.5px; line-height: 1.42; }
    .jy-card-row b { color: var(--c-primary); font-size: 10.5px; }
    .jy-card-id-num { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 750; color: var(--c-ink); }
    .jy-me-dot { margin: 0 4px; color: var(--c-soft); }
    .jy-me-look { margin-top: 3px; color: var(--c-muted); font-size: 10.5px; overflow-wrap: anywhere; }
    .jy-card-dossier { grid-column: 1 / -1; margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--c-line); position: relative; }
    .jy-card-dossier summary {
      list-style: none; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
      padding: 3px 8px; border-radius: 6px; background: rgba(30, 86, 76, 0.09);
      color: var(--c-primary); font-size: 11px; font-weight: 750;
    }
    .jy-card-dossier summary::-webkit-details-marker { display: none; }
    .jy-card-dossier-grid { display: grid; gap: 5px; margin-top: 7px; padding-right: 72px; font-size: 11px; }
    .jy-card-dossier-grid div { display: grid; grid-template-columns: 60px minmax(0, 1fr); gap: 6px; }
    .jy-card-dossier-grid b { color: var(--c-primary); font-size: 10.5px; }
    .jy-card-seal {
      position: absolute; bottom: 2px; right: 4px; width: 62px; height: 62px;
      border: 2px dashed rgba(184, 60, 76, 0.68); border-radius: 50%; transform: rotate(-12deg);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      color: rgba(184, 60, 76, 0.85); font-size: 6.5px; font-weight: 800; text-align: center; line-height: 1.1; pointer-events: none;
    }
    .jy-card-seal-star { font-size: 11px; margin: 1px 0; }
    .jy-id-actions { margin-top: 8px; display: flex; justify-content: flex-end; }

    /* Campus Forum & Calendar */
    .jy-readout { border: 0; margin: 0; background: transparent; }
    .jy-readout > summary.jy-bento-hidden-summary { display: none; }
    .jy-calendar-body { color: var(--c-ink); }
    .jy-page-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 9px; }
    .jy-page-toolbar label { display: inline-flex; align-items: center; gap: 6px; font-weight: 750; font-size: 12px; }
    .jy-calendar-body select { min-height: 32px; padding: 3px 8px; border: 1px solid var(--c-line); border-radius: 7px; background: var(--c-panel); color: var(--c-ink); font: inherit; }
    .jy-page-note { margin: 0; color: var(--c-muted); font-size: 11.5px; }
    .jy-calendar-foot { margin-top: 9px; }
    [data-schedule] { margin: 0 0 10px; padding: 6px 10px; border-left: 3px solid var(--c-primary); border-radius: 0 6px 6px 0; background: var(--c-wash); color: var(--c-muted); font-size: 11.5px; line-height: 1.55; }
    [data-calendar-events] { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
    .jy-calendar-entry {
      display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; align-items: center; gap: 8px;
      padding: 8px 10px; border: 1px solid var(--c-line); border-radius: 9px; background: var(--c-panel); overflow-wrap: anywhere;
      transition: border-color .15s ease, transform .14s ease;
    }
    .jy-calendar-entry:hover { border-color: color-mix(in srgb, var(--c-primary) 42%, var(--c-line)); }
    .jy-calendar-entry[data-near] { border-color: var(--c-primary); background: color-mix(in srgb, var(--c-primary) 7%, var(--c-panel)); }
    .jy-month-stamp { padding: 4px 2px; border-radius: 6px; background: var(--c-wash); color: var(--c-accent); text-align: center; font-size: 10.5px; font-weight: 800; }
    .jy-event-window { color: var(--c-muted); font-size: 10.5px; margin-top: 1px; }
    .jy-event-places { color: var(--c-soft); font-size: 10px; margin-top: 1px; }
    .jy-cal-right { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
    .jy-event-state { padding: 2px 6px; border-radius: 999px; background: var(--c-wash); color: var(--c-muted); font-size: 10px; font-weight: 700; white-space: nowrap; }
    .jy-calendar-entry[data-near] .jy-event-state { background: color-mix(in srgb, var(--c-primary) 15%, transparent); color: var(--c-primary); }

    /* Quick Action Chips & Channel Pills & Side-Quest Cards */
    .jy-person-actions {
      display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; padding-top: 7px;
      border-top: 1px dashed color-mix(in srgb, var(--c-line) 85%, transparent);
    }
    .jy-quick-chip {
      display: inline-flex; align-items: center; gap: 4px; min-height: 25px;
      padding: 2px 8px; border: 1px solid color-mix(in srgb, var(--c-primary) 26%, var(--c-line));
      border-radius: 999px; background: color-mix(in srgb, var(--c-primary) 7%, var(--c-panel));
      color: var(--c-primary); cursor: pointer; font: inherit; font-size: 10.5px; font-weight: 750;
      transition: background .14s ease, border-color .14s ease, transform .12s ease;
    }
    .jy-quick-chip:hover {
      background: color-mix(in srgb, var(--c-primary) 15%, var(--c-panel));
      border-color: var(--c-primary);
      transform: translateY(-1px);
    }
    .jy-quick-chip-subtle {
      min-height: 22px; padding: 1px 7px; font-size: 10px;
      border-color: var(--c-line); background: var(--c-wash); color: var(--c-muted);
    }
    .jy-quick-chip-subtle:hover { color: var(--c-primary); border-color: var(--c-primary); }

    .jy-channel-pills {
      display: flex; flex-wrap: wrap; gap: 5px; margin: 0 0 9px;
    }
    .jy-channel-pill {
      min-height: 26px; padding: 2px 9px; border: 1px solid var(--c-line); border-radius: 999px;
      background: var(--c-wash); color: var(--c-muted); cursor: pointer; font: inherit; font-size: 11px; font-weight: 750;
      transition: background .14s ease, color .14s ease, border-color .14s ease;
    }
    .jy-channel-pill[aria-pressed="true"] {
      border-color: var(--c-primary);
      background: color-mix(in srgb, var(--c-primary) 13%, var(--c-panel));
      color: var(--c-primary);
    }

    .jy-quest-head { display: grid; gap: 7px; margin-bottom: 9px; }
    .jy-quest-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .jy-quest-pill {
      min-height: 25px; padding: 2px 10px; border: 1px solid var(--c-line); border-radius: 999px;
      background: var(--c-wash); color: var(--c-muted); cursor: pointer; font: inherit; font-size: 11px; font-weight: 750;
      transition: background .14s ease, color .14s ease, border-color .14s ease;
    }
    .jy-quest-pill[aria-pressed="true"] {
      border-color: var(--c-primary);
      background: color-mix(in srgb, var(--c-primary) 13%, var(--c-panel));
      color: var(--c-primary);
    }
    .jy-quest-pill-night[aria-pressed="true"] {
      border-color: var(--rose-ink);
      background: var(--rose-wash);
      color: var(--rose-ink);
    }
    .jy-quest-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
    .jy-quest-grid[data-quest-view="story"] .jy-quest-card[data-quest-kind="night"],
    .jy-quest-grid[data-quest-view="night"] .jy-quest-card:not([data-quest-kind="night"]) { display: none; }
    .jy-quest-card {
      display: flex; flex-direction: column; justify-content: space-between; gap: 7px;
      padding: 10px 11px; border: 1px solid var(--c-line); border-left: 3px solid var(--c-accent);
      border-radius: 10px; background: var(--c-panel);
      box-shadow: 0 3px 10px rgba(24, 42, 37, 0.04);
      transition: transform .15s ease, border-color .15s ease;
    }
    .jy-quest-card:hover { transform: translateY(-1px); border-color: color-mix(in srgb, var(--c-accent) 50%, var(--c-line)); }
    .jy-quest-card[data-quest-kind="night"] {
      border-left-color: var(--rose-ink);
      background: linear-gradient(155deg, color-mix(in srgb, var(--rose-wash) 28%, var(--c-panel)), var(--c-panel) 62%);
    }
    .jy-quest-card[data-quest-kind="night"]:hover { border-color: color-mix(in srgb, var(--rose-ink) 52%, var(--c-line)); }
    .jy-quest-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 5px; }
    .jy-quest-tag {
      padding: 1px 6px; border-radius: 5px;
      background: color-mix(in srgb, var(--c-accent) 14%, transparent);
      color: var(--c-accent); font-size: 10px; font-weight: 800;
    }
    .jy-quest-card[data-quest-kind="night"] .jy-quest-tag {
      background: var(--rose-wash);
      color: var(--rose-ink);
    }
    .jy-quest-cast { color: var(--c-primary); font-size: 10.5px; font-weight: 750; }
    .jy-quest-title { margin: 2px 0 0; font-size: 13px; font-weight: 850; color: var(--c-ink); }
    .jy-quest-desc { margin: 0; color: var(--c-muted); font-size: 11.2px; line-height: 1.5; }
    .jy-quest-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding-top: 4px; }
    .jy-quest-loc { color: var(--c-soft); font-size: 10px; font-weight: 700; }

    .jy-draft-toast {
      margin: 0 12px 9px; padding: 7px 11px;
      border: 1px solid color-mix(in srgb, var(--c-primary) 34%, var(--c-line));
      border-radius: 9px;
      background: color-mix(in srgb, var(--c-primary) 10%, var(--c-panel));
      color: var(--c-primary); font-size: 11.5px; font-weight: 750;
      animation: jyFadeIn .16s ease;
    }

    .jy-forum-announcements { padding-bottom: 9px; margin-bottom: 9px; border-bottom: 1px dashed var(--c-line); }
    .jy-forum-edition { display: inline-flex; align-items: center; gap: 6px; margin: 0 0 6px; color: var(--c-primary); font-size: 12.5px; font-weight: 800; }
    .jy-forum-edition span { width: 7px; height: 7px; border-radius: 50%; background: var(--c-accent); }
    .jy-feed { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .jy-feed li {
      display: grid; grid-template-columns: 36px minmax(0, 1fr); gap: 9px;
      padding: 9px 11px; border: 1px solid var(--c-line); border-radius: 10px; background: var(--c-panel); overflow-wrap: anywhere;
    }
    .jy-moment-avatar { width: 36px; height: 36px; border-radius: 8px; display: grid; place-items: center; color: #fff; font-size: 14px; font-weight: 800; overflow: hidden; }
    .jy-moment-avatar img { width: 100%; height: 100%; object-fit: cover; object-position: center top; }
    .jy-moment-avatar img[src*="/albums/v1/hku/"] { object-position: 50% 0%; transform: scale(1.75); transform-origin: 50% 6%; }
    .jy-moment-box { min-width: 0; }
    .jy-feed-top { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-bottom: 2px; }
    .jy-moment-user { font-size: 12.5px; font-weight: 800; color: var(--c-cool); }
    .jy-feed-tag { padding: 1px 6px; border-radius: 4px; background: var(--c-wash); color: var(--c-muted); font-size: 9.5px; font-weight: 750; }
    .jy-feed-tag[data-channel="公告"] { background: #e3f2fd; color: #1565c0; }
    .jy-feed-tag[data-channel="班群"] { background: #e8f5e9; color: #2e7d32; }
    .jy-feed-tag[data-channel="朋友圈"] { background: #fce4ec; color: #c2185b; }
    .jy-feed-tag[data-channel="八卦"] { background: #fff3e0; color: #e65100; }
    .jy-feed-tag[data-channel="趣事"] { background: #e0f7fa; color: #00838f; }
    .jy-feed-tag[data-channel="修士风闻"] { background: #e9e8f3; color: #554478; }
    .jy-feed-tag[data-channel="学术新闻"] { background: #e4f1ee; color: #175449; }
    .jy-status[data-theme="dark"] .jy-feed-tag[data-channel="学术新闻"] { background: rgba(124, 210, 193, 0.16); color: #8be0c9; }
    .jy-feed-source { font-size: 10.5px; color: var(--c-muted); }
    .jy-moment-title { display: block; margin: 2px 0; font-size: 13px; font-weight: 800; color: var(--c-ink); }
    .jy-moment-body { margin: 0 0 4px; font-size: 12px; color: var(--c-ink); line-height: 1.5; }
    .jy-moment-footer { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
    .jy-moment-footer small { color: var(--c-muted); font-size: 10.5px; }
    .jy-moment-interactions { margin-top: 5px; padding: 6px 8px; border-radius: 7px; background: var(--c-wash); border: 1px solid var(--c-line); font-size: 11px; display: grid; gap: 3px; }
    .jy-moment-likes { color: var(--c-cool); font-weight: 650; }
    .jy-moment-likes::before { content: "♡ "; color: #d9534f; font-weight: 800; }
    .jy-comment-user { font-weight: 800; color: var(--c-cool); margin-right: 4px; }

    .jy-foot {
      display: flex; justify-content: space-between; gap: 10px;
      padding: 8px 14px 10px; border-top: 1px solid var(--c-line);
      color: var(--c-muted); font-size: 10.5px;
    }

    /* Dark Mode */
    .jy-status[data-theme="dark"] {
      --c-ink: #e2ebe5;
      --c-muted: #9eb3aa;
      --c-soft: #758a81;
      --c-paper: #161e1c;
      --c-panel: #1e2926;
      --c-wash: #25332f;
      --c-line: rgba(158, 208, 188, 0.17);
      --c-primary: #8bcbb5;
      --c-accent: #e5a365;
      --c-cool: #88b9e6;
      --rose-ink: #ffb9d4;
      --rose-wash: #512e42;
      --rose-line: #80526b;
      color: var(--c-ink);
      color-scheme: dark;
    }
    .jy-status[data-theme="dark"] .jy-head { background: linear-gradient(120deg, #1b2824, #222c27); }
    .jy-status[data-theme="dark"] .jy-time,
    .jy-status[data-theme="dark"] .jy-map-button,
    .jy-status[data-theme="dark"] .jy-inventory-button { background: #263530; border-color: var(--c-line); }
    .jy-status[data-theme="dark"] .jy-tabs { background: rgba(18, 25, 23, 0.55); }
    .jy-status[data-theme="dark"] .jy-mood { background: rgba(226, 165, 94, 0.16); color: #f1c482; }
    .jy-status[data-theme="dark"] .jy-bar { background: rgba(255, 255, 255, 0.1); }
    .jy-status[data-theme="dark"] .jy-tick { background: rgba(22, 30, 28, 0.8); }
    .jy-status[data-theme="dark"] .jy-card-barcode { opacity: 0.4; }
    .jy-status[data-theme="dark"] .jy-student-card { background: linear-gradient(135deg, #1e2a26 0%, #24322d 100%); }

    /* Intimate Scene Theme (preserves --scene-paper tokens) */
    .jy-status[data-intimate-scene="true" i] {
      --c-ink: #4b2b3a;
      --c-muted: #745565;
      --c-primary: var(--rose-ink);
      --scene-paper: #fff5f8;
      --scene-panel: #fffbfc;
      --scene-head: linear-gradient(115deg, #f6d7e4, #ffefee);
      --scene-shadow: 0 4px 0 -1px #f5d8e3, 0 9px 22px #6f2a4b21;
    }
    .jy-status[data-theme="dark"][data-intimate-scene="true" i] {
      --c-ink: #f8e5ee;
      --c-muted: #d1adbf;
      --scene-paper: #281c27;
      --scene-panel: #322330;
      --scene-head: linear-gradient(115deg, #49263c, #322436);
      --scene-shadow: 0 0 0 1px #d886ad1f, 0 9px 22px #120b1599;
    }
    .jy-status[data-intimate-scene="true" i] .jy-shell { background: var(--scene-paper); border-color: var(--rose-line); box-shadow: var(--scene-shadow); }
    .jy-status[data-intimate-scene="true" i] .jy-head { background: var(--scene-head); border-color: var(--rose-line); }
    .jy-status[data-intimate-scene="true" i] .jy-badge { background: #8a3c62; border-color: #a6577d; }
    .jy-status[data-intimate-scene="true" i] :is(.jy-time, .jy-person, .jy-student-card, .jy-calendar-entry, .jy-feed li) { background: var(--scene-panel); border-color: var(--rose-line); }
    .jy-status[data-intimate-scene="true" i] .jy-person { border-left-color: var(--tone); }
    .jy-status[data-intimate-scene="true" i] .jy-scene-now { background: var(--rose-wash); border-color: var(--rose-line); }

    /* Ancient-Ink Cultivation Skin (DLC Active · Day / Night / NSFW) */
    .jy-status[data-dlc-active="true"] {
      --c-ink: #1b1814;
      --c-muted: #5b5244;
      --c-soft: #857a69;
      --c-paper: #f3ecdc;
      --c-panel: #faf5e9;
      --c-wash: #e8dec7;
      --c-line: rgba(122, 92, 48, 0.24);
      --c-primary: #195348;
      --c-accent: #b37426;
      --c-cool: #34627d;
      --c-crimson: #9f2f3c;
      --shadow-panel: 0 14px 32px rgba(34, 24, 12, 0.14), inset 0 0 0 1px rgba(179, 116, 38, 0.18);
    }
    .jy-status[data-dlc-active="true"] .jy-shell {
      border-radius: 10px;
      border-color: rgba(122, 92, 48, 0.34);
      background:
        radial-gradient(circle at 96% 4%, rgba(179, 116, 38, 0.11), transparent 36%),
        radial-gradient(circle at 4% 0%, rgba(25, 83, 72, 0.09), transparent 34%),
        var(--c-paper);
      box-shadow: var(--shadow-panel);
    }
    .jy-status[data-dlc-active="true"] .jy-shell::before {
      background:
        linear-gradient(90deg, rgba(122, 92, 48, 0.05) 1px, transparent 1px) 0 0 / 26px 26px,
        linear-gradient(rgba(122, 92, 48, 0.045) 1px, transparent 1px) 0 0 / 26px 26px;
      mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.6), transparent 55%);
    }
    .jy-status[data-dlc-active="true"] .jy-head {
      background: linear-gradient(125deg, #e9dfc6 0%, #f5eedb 55%, #e6dcc2 100%);
      border-bottom: 1.5px solid var(--c-line);
    }
    .jy-status[data-dlc-active="true"] .jy-badge {
      border-radius: 7px;
      background: linear-gradient(155deg, #271e19, #151412);
      color: #f6e7c4;
      border: 1px solid rgba(214, 166, 86, 0.52);
      box-shadow: 0 4px 12px rgba(24, 18, 12, 0.28), inset 0 0 0 2px rgba(214, 166, 86, 0.34);
    }
    .jy-status[data-dlc-active="true"] :is(.jy-name, .jy-card-name-val, .jy-moment-title, .jy-map-title) {
      font-family: ui-serif, "Noto Serif SC", "Songti SC", serif;
    }
    .jy-status[data-dlc-active="true"] .jy-scene-now {
      background: color-mix(in srgb, var(--c-wash) 88%, var(--c-paper));
    }
    .jy-status[data-dlc-active="true"] .jy-aura-chip {
      border-color: rgba(179, 116, 38, 0.45);
      background: linear-gradient(120deg, rgba(25, 83, 72, 0.13), rgba(179, 116, 38, 0.14));
    }
    .jy-status[data-dlc-active="true"] .jy-tabs {
      background: color-mix(in srgb, var(--c-wash) 55%, transparent);
    }
    .jy-status[data-dlc-active="true"] .jy-tab-btn[aria-selected="true"] {
      border-color: var(--c-line);
      border-bottom: 2px solid var(--c-accent);
      box-shadow: 0 2px 8px rgba(34, 24, 12, 0.08);
    }
    .jy-status[data-dlc-active="true"] .jy-person {
      border-radius: 8px;
      border-top-color: rgba(179, 116, 38, 0.24);
      box-shadow: 0 3px 12px rgba(34, 24, 12, 0.06);
    }
    .jy-status[data-dlc-active="true"] .jy-fill {
      background: linear-gradient(90deg, var(--c-primary), var(--c-accent));
    }
    .jy-status[data-dlc-active="true"][data-theme="dark"] {
      --c-ink: #ece4d3;
      --c-muted: #a99e8a;
      --c-soft: #787061;
      --c-paper: #12110f;
      --c-panel: #1b1915;
      --c-wash: #23201a;
      --c-line: rgba(214, 173, 102, 0.22);
      --c-primary: #7dc9b6;
      --c-accent: #dfa252;
      --c-cool: #8db9d8;
      --c-crimson: #ef838f;
      --shadow-panel: 0 14px 34px rgba(0, 0, 0, 0.46), inset 0 0 0 1px rgba(223, 162, 82, 0.16);
    }
    .jy-status[data-dlc-active="true"][data-theme="dark"] .jy-head {
      background: linear-gradient(125deg, #1b1813 0%, #151917 60%, #1d1a14 100%);
    }
    .jy-status[data-dlc-active="true"][data-theme="dark"] .jy-badge {
      background: linear-gradient(155deg, #1d1a15, #100f0d);
      color: #f4deb0;
      border-color: rgba(223, 162, 82, 0.5);
    }
    .jy-status[data-dlc-active="true"][data-theme="dark"] :is(.jy-time, .jy-map-button, .jy-phone-button, .jy-inventory-button) {
      background: #23201a; border-color: var(--c-line);
    }
    .jy-status[data-dlc-active="true"][data-theme="dark"] .jy-student-card {
      background: linear-gradient(135deg, #1a1915 0%, #221f19 100%);
    }
    .jy-status[data-dlc-active="true"][data-theme="dark"] .jy-cultivation-panel {
      border-color: rgba(223, 162, 82, 0.34);
      background: linear-gradient(140deg, rgba(125, 201, 182, 0.08), rgba(223, 162, 82, 0.08));
    }
    .jy-status[data-dlc-active="true"][data-intimate-scene="true" i] {
      --c-ink: #381b24;
      --c-muted: #764a58;
      --c-primary: #992e49;
      --c-accent: #b86c36;
      --rose-ink: #992e49;
      --rose-wash: #f4dcdf;
      --rose-line: rgba(153, 46, 73, 0.3);
      --scene-paper: #faf0ee;
      --scene-panel: #fff8f6;
      --scene-head: linear-gradient(125deg, #efd2d4, #f7e6de);
      --scene-shadow: 0 12px 28px rgba(96, 30, 48, 0.14), inset 0 0 0 1px rgba(184, 108, 54, 0.22);
    }
    .jy-status[data-dlc-active="true"][data-intimate-scene="true" i] .jy-badge {
      background: linear-gradient(155deg, #7c2236, #561625);
      border-color: rgba(230, 179, 106, 0.52);
      color: #f9e8cb;
    }
    .jy-status[data-dlc-active="true"][data-theme="dark"][data-intimate-scene="true" i] {
      --c-ink: #f7e6ea;
      --c-muted: #cba6b2;
      --c-primary: #ee94ad;
      --c-accent: #e5aa66;
      --rose-ink: #ee94ad;
      --rose-wash: #381d29;
      --rose-line: rgba(238, 148, 173, 0.28);
      --scene-paper: #191014;
      --scene-panel: #24161c;
      --scene-head: linear-gradient(125deg, #341824, #1f141a);
      --scene-shadow: 0 14px 32px rgba(10, 4, 8, 0.6), inset 0 0 0 1px rgba(229, 170, 102, 0.18);
    }
    .jy-status[data-dlc-active="true"][data-theme="dark"][data-intimate-scene="true" i] .jy-cultivation-panel {
      border-color: rgba(238, 148, 173, 0.32);
      background: linear-gradient(140deg, rgba(153, 46, 73, 0.16), rgba(229, 170, 102, 0.08));
    }

    /* HKU Bauhinia & Victoria Harbour Editorial Skin ("紫荆晨曦 / 紫荆未眠") */
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"]) {
      --c-ink: #1b192e;
      --c-muted: #5a5778;
      --c-soft: #8582a4;
      --c-paper: #f7f6fb;
      --c-panel: #ffffff;
      --c-wash: #eeeaf8;
      --c-line: rgba(91, 52, 136, 0.17);
      --c-primary: #5b2e7a;
      --c-accent: #c86a38;
      --c-cool: #2c5b8e;
      --c-crimson: #b8385c;
      --shadow-panel: 0 14px 32px rgba(28, 18, 52, 0.11), 0 2px 6px rgba(28, 18, 52, 0.05);
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"]) .jy-shell {
      background:
        radial-gradient(circle at 100% 0%, rgba(200, 106, 56, 0.09), transparent 38%),
        radial-gradient(circle at 0% 0%, rgba(115, 35, 73, 0.09), transparent 36%),
        var(--c-paper);
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"]) .jy-head {
      background: linear-gradient(122deg, rgba(238, 232, 250, 0.94), rgba(251, 244, 247, 0.96));
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"]) .jy-badge {
      background: linear-gradient(145deg, #732349, #3c2c7a);
      box-shadow: 0 4px 12px rgba(72, 34, 96, 0.28), inset 0 0 0 2px rgba(245, 180, 97, 0.38);
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"]) .jy-loc-pill,
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"]) .jy-period,
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"]) .jy-stage-chip {
      background: rgba(91, 46, 122, 0.1);
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"]) .jy-card-photo-frame {
      background: #221d3a;
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"]) .jy-card-photo-stamp {
      background: rgba(91, 46, 122, 0.9);
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] {
      --c-ink: #eef0fb;
      --c-muted: #b3bbe0;
      --c-soft: #858fbc;
      --c-paper: #121426;
      --c-panel: #191d36;
      --c-wash: #222746;
      --c-line: rgba(180, 146, 255, 0.24);
      --c-primary: #c4a6ff;
      --c-accent: #f5b461;
      --c-cool: #8cc0ff;
      --c-crimson: #f27c9c;
      --rose-ink: #ffb8d6;
      --rose-wash: #4b2442;
      --rose-line: #8c4d78;
      --shadow-panel: 0 16px 36px rgba(6, 7, 20, 0.52), 0 0 0 1px rgba(180, 146, 255, 0.1);
      color: var(--c-ink);
      color-scheme: dark;
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-head {
      background: linear-gradient(125deg, #1b183a, #321936);
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-badge {
      background: linear-gradient(145deg, #872b58, #483594);
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.36), inset 0 0 0 2px rgba(245, 180, 97, 0.42);
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] :is(.jy-time, .jy-map-button, .jy-phone-button, .jy-inventory-button) {
      background: #222748;
      border-color: var(--c-line);
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-tabs {
      background: rgba(13, 15, 32, 0.56);
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-theme-track {
      border-color: rgba(180, 146, 255, 0.36);
      background: #1b1f3c;
      color: #d6c8ff;
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-theme-track::before {
      background: #e2d8ff;
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-student-card {
      background: linear-gradient(135deg, #1a1e38 0%, #23284a 100%);
    }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-person[data-tone="guard"] { --tone: #8fb4e8; }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-person[data-tone="warm"] { --tone: #f29b68; }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-person[data-tone="quiet"] { --tone: #74cfb8; }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-person[data-tone="silk"] { --tone: #cf9eff; }
    .jy-status[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] .jy-person[data-tone="principal"] { --tone: #84c9be; }

    .jy-status :is(button, input, select, summary):focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }

    @media (max-width: 640px) {
      .jy-status { width: min(100%, calc(100% - 8px)); margin: 8px auto; }
      .jy-people, [data-calendar-events], .jy-cultivation-metrics, .jy-quest-grid { grid-template-columns: 1fr; }
      .jy-tabs { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 420px) {
      .jy-head { padding: 10px 10px 9px; gap: 8px; }
      .jy-scene-tools { margin-left: auto; }
      .jy-panels { padding: 8px 9px 10px; }
      .jy-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .jy-card-body { grid-template-columns: 1fr; }
      .jy-card-dossier-grid { padding-right: 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      .jy-theme-track::before, .jy-tab-panel, .jy-fill, .jy-cult-qi-fill, .jy-avatar { transition: none; animation: none; }
    }
  `;

  const OVERLAY_CSS = `
    #jy-status-overlay-root {
      --c-ink: #1e2a27;
      --c-muted: #5d6e68;
      --c-paper: #faf7f0;
      --c-panel: #ffffff;
      --c-wash: #f2ede1;
      --c-line: rgba(30, 86, 76, 0.16);
      --c-primary: #1e564c;
      --c-accent: #c97b36;
      font-family: "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      color: var(--c-ink);
    }
    #jy-status-overlay-root[data-theme="dark"] {
      --c-ink: #e2ebe5;
      --c-muted: #9eb3aa;
      --c-paper: #161e1c;
      --c-panel: #1e2926;
      --c-wash: #25332f;
      --c-line: rgba(158, 208, 188, 0.18);
      --c-primary: #8bcbb5;
      --c-accent: #e5a365;
    }
    #jy-status-overlay-root[data-dlc-active="true"] {
      --c-ink: #1b1814;
      --c-muted: #5b5244;
      --c-paper: #f3ecdc;
      --c-panel: #faf5e9;
      --c-wash: #e8dec7;
      --c-line: rgba(122, 92, 48, 0.24);
      --c-primary: #195348;
      --c-accent: #b37426;
    }
    #jy-status-overlay-root[data-dlc-active="true"][data-theme="dark"] {
      --c-ink: #ece4d3;
      --c-muted: #a99e8a;
      --c-paper: #12110f;
      --c-panel: #1b1915;
      --c-wash: #23201a;
      --c-line: rgba(214, 173, 102, 0.22);
      --c-primary: #7dc9b6;
      --c-accent: #dfa252;
    }
    #jy-status-overlay-root[data-dlc-active="true"][data-intimate-scene="true" i] {
      --c-ink: #381b24;
      --c-muted: #764a58;
      --c-paper: #faf0ee;
      --c-panel: #fff8f6;
      --c-wash: #f4dcdf;
      --c-line: rgba(153, 46, 73, 0.28);
      --c-primary: #992e49;
      --c-accent: #b86c36;
    }
    #jy-status-overlay-root[data-dlc-active="true"][data-theme="dark"][data-intimate-scene="true" i] {
      --c-ink: #f7e6ea;
      --c-muted: #cba6b2;
      --c-paper: #191014;
      --c-panel: #24161c;
      --c-wash: #381d29;
      --c-line: rgba(238, 148, 173, 0.26);
      --c-primary: #ee94ad;
      --c-accent: #e5aa66;
    }
    #jy-status-overlay-root[data-campus="香港大学"]:not([data-dlc-active="true"]) {
      --c-ink: #1b192e;
      --c-muted: #5a5778;
      --c-paper: #f7f6fb;
      --c-panel: #ffffff;
      --c-wash: #eeeaf8;
      --c-line: rgba(91, 52, 136, 0.18);
      --c-primary: #5b2e7a;
      --c-accent: #c86a38;
    }
    #jy-status-overlay-root[data-campus="香港大学"]:not([data-dlc-active="true"])[data-theme="dark"] {
      --c-ink: #eef0fb;
      --c-muted: #b3bbe0;
      --c-paper: #121426;
      --c-panel: #191d36;
      --c-wash: #222746;
      --c-line: rgba(180, 146, 255, 0.24);
      --c-primary: #c4a6ff;
      --c-accent: #f5b461;
    }
    .jy-hku-atlas {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 8.2;
      min-height: 210px;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid var(--c-line);
      background: linear-gradient(165deg, #131933 0%, #1d2549 52%, #2b2248 100%);
      color: #eef0fb;
    }
    .jy-hku-atlas svg { display: block; width: 100%; height: 100%; }
    .jy-hku-pin {
      position: absolute;
      transform: translate(-50%, -50%);
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border: 1px solid rgba(245, 180, 97, 0.55);
      border-radius: 999px;
      background: rgba(18, 20, 40, 0.88);
      color: #f8f3ff;
      font: inherit;
      font-size: clamp(9.5px, 1.45vw, 11.5px);
      font-weight: 750;
      white-space: nowrap;
      cursor: pointer;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
      transition: transform .14s ease, background .14s ease, border-color .14s ease;
    }
    .jy-hku-pin::before {
      content: "";
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #f5b461;
    }
    .jy-hku-pin:hover,
    .jy-hku-pin[data-current="true"] {
      transform: translate(-50%, -50%) scale(1.06);
      background: linear-gradient(135deg, #732349, #46328a);
      border-color: #ffd48a;
    }
    .jy-hku-pin[data-current="true"]::before {
      background: #7ef2c8;
      box-shadow: 0 0 6px #7ef2c8;
    }
    .jy-hku-north-badge {
      position: absolute;
      right: 10px;
      top: 9px;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px dashed rgba(180, 146, 255, 0.45);
      background: rgba(18, 22, 44, 0.78);
      color: #d7cbff;
      font-size: 10px;
      font-weight: 700;
    }
    .jy-place-actions {
      display: flex;
      justify-content: flex-end;
      margin: 4px 0 8px;
    }
    .jy-place-go {
      min-height: 27px;
      padding: 3px 10px;
      border: 1px solid var(--c-primary);
      border-radius: 999px;
      background: color-mix(in srgb, var(--c-primary) 10%, var(--c-panel));
      color: var(--c-primary);
      cursor: pointer;
      font: inherit;
      font-size: 11px;
      font-weight: 750;
    }
    .jy-place-go:hover {
      background: var(--c-primary);
      color: #fff;
    }
    #jy-status-overlay-root *, #jy-status-overlay-root *::before, #jy-status-overlay-root *::after { box-sizing: border-box; }
    #jy-status-overlay-root [hidden] { display: none !important; }
    .jy-ov-modal {
      position: fixed;
      inset: 0;
      z-index: 2147482000;
      display: none;
      place-items: center;
      padding: 16px;
      background: rgba(18, 26, 24, 0.64);
      backdrop-filter: blur(6px);
    }
    .jy-ov-modal[data-open="true"] { display: grid; }
    .jy-photo-viewer { z-index: 2147482200; background: rgba(12, 18, 16, 0.82); }
    .jy-avatar-modal { z-index: 2147482150; }
    .jy-album-modal { z-index: 2147482100; }
    .jy-ov-card {
      width: min(860px, 100%);
      max-height: min(86dvh, 780px);
      overflow: auto;
      overscroll-behavior: contain;
      border: 1px solid var(--c-line);
      border-radius: 14px;
      background: var(--c-paper);
      color: var(--c-ink);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.34);
      padding: 14px;
    }
    .jy-inventory-card { width: min(540px, 100%); }
    .jy-avatar-card { width: min(460px, 100%); }
    .jy-map-head, .jy-album-head {
      position: sticky; top: -14px; z-index: 2;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      margin: -14px -14px 12px; padding: 12px 14px;
      border-bottom: 1px solid var(--c-line); background: var(--c-paper);
    }
    .jy-map-title, .jy-album-title { flex: 1 1 auto; min-width: 0; font-size: 15px; font-weight: 850; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .jy-avatar-button, .jy-album-action {
      min-height: 32px; padding: 6px 10px; border: 1px solid var(--c-line); border-radius: 7px;
      background: var(--c-panel); color: var(--c-ink); cursor: pointer; font: inherit; font-size: 12px; font-weight: 700;
    }
    .jy-avatar-button:hover, .jy-album-action:hover { border-color: var(--c-primary); color: var(--c-primary); }
    .jy-avatar-input { position: absolute; width: 1px; height: 1px; overflow: hidden; opacity: 0; pointer-events: none; }
    .jy-avatar-big { display: block; width: 100%; aspect-ratio: 1 / 1; border-radius: 10px; object-fit: cover; object-position: center top; background: var(--c-wash); }
    .jy-avatar-toolbar { display: grid; grid-template-columns: minmax(0, 1fr) auto auto auto; gap: 6px; align-items: center; margin-top: 10px; }
    .jy-avatar-title { font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .jy-avatar-notice { grid-column: 1 / -1; margin: 2px 0 0; color: var(--c-muted); font-size: 11.5px; }
    .jy-map-picture { margin: 0 0 10px; border: 1px solid var(--c-line); border-radius: 9px; padding: 6px 10px; background: var(--c-panel); }
    .jy-map-picture summary { cursor: pointer; font-weight: 750; color: var(--c-primary); }
    .jy-map-world { position: relative; width: min(100%, 82vh); margin: 8px auto 0; border-radius: 9px; overflow: hidden; }
    .jy-jiyang-svg-atlas { display: block; width: 100%; height: auto; aspect-ratio: 640 / 340; border-radius: 8px; }
    .jy-map-image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 8px; opacity: 0; transition: opacity .22s ease; pointer-events: none; }
    .jy-map-world[data-ready="true"]:not([data-atlas-mode="svg"]) .jy-map-image { opacity: 1; }
    .jy-map-atlas-toggle {
      position: absolute; top: 8px; right: 8px; z-index: 4;
      padding: 3px 8px; border: 1px solid rgba(255,255,255,.32); border-radius: 999px;
      background: rgba(18, 36, 32, 0.78); color: #f6f0df; font: inherit; font-size: 10.5px; font-weight: 750; cursor: pointer;
    }
    .jy-map-pins { display: block; position: absolute; inset: 0; z-index: 3; pointer-events: none; }
    .jy-map-pin {
      position: absolute; transform: translate(-50%, -50%); white-space: nowrap; pointer-events: auto; cursor: pointer;
      border: 1px solid #e1c990; border-radius: 999px; padding: 2px 8px; font: inherit;
      background: rgba(25, 59, 53, 0.9); color: #fff5d8; font-size: clamp(9.5px, 1.5vw, 11.5px); font-weight: 750; line-height: 1.3;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25); transition: transform .14s ease, background .14s ease;
    }
    .jy-map-pin:hover { transform: translate(-50%, -54%) scale(1.06); background: #266a5d; }
    .jy-map-pin[data-current="true"] { background: #c97b36; border-color: #fff6dc; color: #fff; box-shadow: 0 0 0 3px rgba(201, 123, 54, 0.34); }
    .jy-map-unavailable { display: none; padding: 8px 12px; text-align: center; color: var(--c-muted); font-size: 11px; }
    .jy-map-card[data-img-missing="true"] .jy-map-unavailable { display: block; }
    .jy-constellation-svg-wrap { border: 1px solid var(--c-line); border-radius: 11px; background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--c-primary) 12%, var(--c-panel)), var(--c-paper)); overflow: hidden; }
    .jy-constellation-svg { display: block; width: 100%; height: auto; }
    .jy-star-node { cursor: pointer; }
    .jy-star-detail { margin-top: 10px; padding: 10px 12px; border: 1px solid var(--c-line); border-radius: 10px; background: var(--c-panel); display: grid; gap: 6px; }
    .jy-star-detail-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }
    .jy-timeline-list { display: grid; gap: 8px; max-height: 60vh; overflow-y: auto; padding-left: 12px; border-left: 2px solid color-mix(in srgb, var(--c-primary) 34%, transparent); }
    .jy-timeline-item { position: relative; padding: 9px 11px; border: 1px solid var(--c-line); border-radius: 9px; background: var(--c-panel); }
    .jy-timeline-item::before { content: ""; position: absolute; left: -18px; top: 14px; width: 9px; height: 9px; border-radius: 50%; background: var(--c-primary); border: 2px solid var(--c-paper); }
    .jy-timeline-top { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 11px; color: var(--c-muted); font-weight: 750; }
    .jy-timeline-badge { padding: 1px 6px; border-radius: 999px; background: color-mix(in srgb, var(--c-accent) 15%, transparent); color: var(--c-accent); font-size: 10px; font-weight: 800; }
    .jy-timeline-body { margin-top: 4px; font-size: 12px; color: var(--c-ink); }
    .jy-phone-shell { display: grid; gap: 10px; }
    .jy-phone-bar { display: flex; justify-content: space-between; align-items: center; padding: 6px 10px; border-radius: 9px; background: color-mix(in srgb, var(--c-primary) 12%, var(--c-panel)); color: var(--c-primary); font-size: 11.5px; font-weight: 800; }
    .jy-phone-tabs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
    .jy-phone-tab { min-height: 32px; border: 1px solid var(--c-line); border-radius: 8px; background: var(--c-panel); color: var(--c-muted); cursor: pointer; font: inherit; font-size: 12px; font-weight: 750; }
    .jy-phone-tab[aria-selected="true"] { border-color: var(--c-primary); background: color-mix(in srgb, var(--c-primary) 14%, var(--c-panel)); color: var(--c-primary); }
    .jy-phone-contacts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
    .jy-phone-contact { display: flex; align-items: center; gap: 8px; padding: 7px 9px; border: 1px solid var(--c-line); border-radius: 9px; background: var(--c-panel); cursor: pointer; text-align: left; font: inherit; color: var(--c-ink); }
    .jy-phone-contact[aria-pressed="true"] { border-color: var(--c-primary); background: color-mix(in srgb, var(--c-primary) 11%, var(--c-panel)); }
    .jy-phone-contact img { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; object-position: center top; flex: 0 0 auto; }
    .jy-phone-contact-meta { min-width: 0; }
    .jy-phone-contact-name { font-size: 12px; font-weight: 800; display: flex; align-items: center; gap: 4px; }
    .jy-phone-contact-sub { font-size: 10.5px; color: var(--c-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .jy-phone-drafts { display: grid; gap: 6px; padding: 9px 10px; border: 1px dashed var(--c-line); border-radius: 9px; background: var(--c-wash); }
    .jy-oracle-card { padding: 14px 13px; border: 1px solid color-mix(in srgb, var(--c-accent) 42%, var(--c-line)); border-radius: 11px; background: linear-gradient(145deg, color-mix(in srgb, var(--c-accent) 10%, var(--c-panel)), var(--c-panel)); display: grid; gap: 9px; }
    .jy-oracle-text { margin: 0; font-size: 13px; line-height: 1.62; color: var(--c-ink); font-weight: 600; }
    .jy-oracle-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .jy-place-directory label { display: block; font-weight: 750; margin-bottom: 5px; }
    .jy-place-directory input[type="search"] {
      width: 100%; min-height: 38px; padding: 6px 10px; margin-bottom: 10px;
      border: 1px solid var(--c-line); border-radius: 8px; background: var(--c-panel); color: var(--c-ink); font: inherit;
    }
    .jy-place-group h3 { margin: 12px 0 4px; color: var(--c-primary); font-size: 13px; font-weight: 800; }
    .jy-place { border-bottom: 1px solid var(--c-line); padding: 2px 0; }
    .jy-place summary { min-height: 38px; display: flex; align-items: center; gap: 6px; cursor: pointer; font-weight: 700; }
    .jy-place p { margin: 4px 0 7px; color: var(--c-muted); font-size: 12px; }
    .jy-place-current { padding: 1px 6px; border-radius: 999px; background: rgba(30, 86, 76, 0.14); color: var(--c-primary); font-size: 10.5px; font-weight: 750; }
    .jy-map-scene-image { display: block; width: 100%; aspect-ratio: 16 / 7; object-fit: cover; border-radius: 8px; margin: 4px 0 8px; }
    .jy-map-scene-image:not([src]) { display: none; }
    .jy-inventory-list { display: grid; gap: 8px; }
    .jy-inventory-item { display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 10px; padding: 10px; border-left: 3px solid var(--c-accent); border-radius: 8px; background: var(--c-panel); border: 1px solid var(--c-line); border-left-width: 3px; border-left-color: var(--c-accent); }
    .jy-inventory-mark { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 7px; background: var(--c-wash); color: var(--c-accent); font-size: 11px; font-weight: 800; }
    .jy-inventory-name { font-weight: 800; }
    .jy-inventory-description { color: var(--c-muted); font-size: 12px; margin-top: 2px; overflow-wrap: anywhere; }
    .jy-inventory-empty, .jy-album-empty { padding: 20px; border: 1px dashed var(--c-line); border-radius: 9px; text-align: center; color: var(--c-muted); }
    .jy-album-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
    .jy-album-item { border: 1px solid var(--c-line); border-radius: 9px; overflow: hidden; background: var(--c-panel); }
    .jy-album-photo { display: block; width: 100%; height: auto; max-height: 46vh; object-fit: contain; background: var(--c-wash); cursor: zoom-in; }
    .jy-album-caption { padding: 6px 8px 2px; color: var(--c-muted); font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .jy-album-actions { display: flex; gap: 5px; padding: 5px 7px 8px; }
    .jy-album-action { flex: 1 1 auto; padding: 5px; font-size: 11px; }
    .jy-album-action[data-kind="remove"] { color: #b83c4c; }
    .jy-photo-viewer-card { position: relative; width: min(820px, 100%); max-height: 90vh; padding: 10px; border-radius: 14px; background: var(--c-paper); border: 1px solid var(--c-line); }
    .jy-photo-viewer-card > .jy-avatar-button { position: absolute; top: 16px; right: 16px; z-index: 2; }
    .jy-photo-viewer-image { display: block; width: 100%; max-height: calc(90vh - 64px); border-radius: 8px; object-fit: contain; }
    .jy-photo-viewer-caption { padding-top: 7px; text-align: center; font-size: 12px; font-weight: 700; }
    @media (max-width: 520px) {
      .jy-ov-modal { padding: 8px; }
      .jy-album-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .jy-avatar-toolbar { grid-template-columns: 1fr 1fr; }
      .jy-avatar-title { grid-column: 1 / -1; }
    }
  `;

  function escapeXml(value) {
    return String(value || '').replace(/[&<>'"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[ch]));
  }

  function fallbackAvatarUri(label) {
    const text = escapeXml(String(label || '?').trim().slice(0, 1) || '?');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="#e6eee9"/><text x="64" y="82" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif" font-size="54" font-weight="600" fill="#1e564c">${text}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function cdnAlternatives(url) {
    if (!url || typeof url !== 'string') return [];
    const list = [];
    if (url.includes('testingcf.jsdelivr.net/gh/')) {
      list.push(url);
      list.push(url.replace('https://testingcf.jsdelivr.net/gh/', 'https://cdn.jsdelivr.net/gh/'));
      list.push(url.replace(/^https:\/\/testingcf\.jsdelivr\.net\/gh\/([^/]+\/[^/@]+)@([^/]+)\//, 'https://raw.githubusercontent.com/$1/$2/'));
    } else if (url.includes('cdn.jsdelivr.net/gh/')) {
      list.push(url.replace('https://cdn.jsdelivr.net/gh/', 'https://testingcf.jsdelivr.net/gh/'));
      list.push(url);
      list.push(url.replace(/^https:\/\/cdn\.jsdelivr\.net\/gh\/([^/]+\/[^/@]+)@([^/]+)\//, 'https://raw.githubusercontent.com/$1/$2/'));
    } else {
      list.push(url);
    }
    return [...new Set(list)];
  }

  function guardImage(image) {
    if (!image || image.dataset.jyGuard === '1' || image.classList.contains('jy-map-scene-image')) return;
    image.dataset.jyGuard = '1';
    image.addEventListener('error', () => {
      const queue = (image.dataset.fallbackQueue || image.dataset.fallbackSrc || '').split('|').filter(Boolean);
      const current = image.getAttribute('src') || '';
      const next = queue.find(u => u && u !== current && !(image.dataset.triedUrls || '').split('|').includes(u));
      if (next) {
        image.dataset.triedUrls = (image.dataset.triedUrls ? image.dataset.triedUrls + '|' : '') + current;
        image.setAttribute('src', next);
        return;
      }
      if (image.dataset.jyFallbackDone === '1') return;
      image.dataset.jyFallbackDone = '1';
      if (image.classList.contains('jy-map-image')) {
        image.style.display = 'none';
        const card = image.closest('.jy-map-card');
        if (card) card.dataset.imgMissing = 'true';
        return;
      }
      if (image.classList.contains('jy-photo-viewer-image')) return;
      const label = image.getAttribute('alt') || image.dataset.avatarKey || image.dataset.albumKey || '?';
      image.src = fallbackAvatarUri(label);
    });
  }

  function readTheme() {
    try { return hostWin.localStorage.getItem(THEME_KEY) || 'light'; } catch (_) { return 'light'; }
  }

  const AVATAR_IDB_NAME = 'jy-campus-avatars-v1';
  const AVATAR_IDB_STORE = 'avatars';

  function getAvatarMemoryCache() {
    try {
      if (!hostWin.__jyAvatarCache || typeof hostWin.__jyAvatarCache !== 'object') {
        hostWin.__jyAvatarCache = Object.create(null);
      }
      return hostWin.__jyAvatarCache;
    } catch (_) {
      return Object.create(null);
    }
  }

  function openAvatarIdb() {
    return new Promise(resolve => {
      try {
        const idb = hostWin.indexedDB;
        if (!idb || typeof idb.open !== 'function') return resolve(null);
        const req = idb.open(AVATAR_IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(AVATAR_IDB_STORE)) {
            db.createObjectStore(AVATAR_IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function deleteAvatarFromIdb(name) {
    return openAvatarIdb().then(db => new Promise(resolve => {
      if (!db) return resolve(false);
      try {
        const tx = db.transaction(AVATAR_IDB_STORE, 'readwrite');
        tx.objectStore(AVATAR_IDB_STORE).delete(name);
        tx.oncomplete = () => { try { db.close(); } catch (_) {} resolve(true); };
        tx.onerror = () => { try { db.close(); } catch (_) {} resolve(false); };
        tx.onabort = () => { try { db.close(); } catch (_) {} resolve(false); };
      } catch (_) {
        try { db.close(); } catch (_) {}
        resolve(false);
      }
    }));
  }

  function saveAvatarToIdb(name, dataUrl) {
    return openAvatarIdb().then(db => new Promise(resolve => {
      if (!db) return resolve(false);
      try {
        const tx = db.transaction(AVATAR_IDB_STORE, 'readwrite');
        tx.objectStore(AVATAR_IDB_STORE).put(dataUrl, name);
        tx.oncomplete = () => {
          try { db.close(); } catch (_) {}
          getAvatarMemoryCache()[name] = dataUrl;
          try { hostWin.localStorage.removeItem(STORAGE_PREFIX + name); } catch (_) {}
          try { hostWin.dispatchEvent(new hostWin.CustomEvent(AVATAR_EVENT)); } catch (_) {}
          resolve(true);
        };
        tx.onerror = () => { try { db.close(); } catch (_) {} resolve(false); };
        tx.onabort = () => { try { db.close(); } catch (_) {} resolve(false); };
      } catch (_) {
        try { db.close(); } catch (_) {}
        resolve(false);
      }
    }));
  }

  function hydrateAvatarsFromIdb() {
    return openAvatarIdb().then(db => new Promise(resolve => {
      if (!db) return resolve(0);
      let loaded = 0;
      const cache = getAvatarMemoryCache();
      try {
        const tx = db.transaction(AVATAR_IDB_STORE, 'readonly');
        const req = tx.objectStore(AVATAR_IDB_STORE).openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) {
            const key = String(cursor.key || '');
            const val = cursor.value;
            let hasLocal = false;
            try { hasLocal = Boolean(hostWin.localStorage.getItem(STORAGE_PREFIX + key)); } catch (_) {}
            if (key && !hasLocal && typeof val === 'string' && val) {
              cache[key] = val;
              loaded += 1;
            }
            cursor.continue();
          }
        };
        tx.oncomplete = () => {
          try { db.close(); } catch (_) {}
          if (loaded > 0) {
            try { onAvatarChanged(); } catch (_) {}
            try { hostWin.dispatchEvent(new hostWin.CustomEvent(AVATAR_EVENT)); } catch (_) {}
          }
          resolve(loaded);
        };
        tx.onerror = () => { try { db.close(); } catch (_) {} resolve(0); };
        tx.onabort = () => { try { db.close(); } catch (_) {} resolve(0); };
      } catch (_) {
        try { db.close(); } catch (_) {}
        resolve(0);
      }
    }));
  }

  function encodeAvatarDataUrl(image, maxSize, quality) {
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    const canvas = hostDoc.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL('image/webp', quality);
    if (typeof webp === 'string' && webp.startsWith('data:image/webp')) return webp;
    ctx.fillStyle = '#f6f4ef';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  }

  function getStoredAvatar(name) {
    try {
      const local = hostWin.localStorage.getItem(STORAGE_PREFIX + name);
      if (local) return local;
    } catch (_) {}
    const cached = getAvatarMemoryCache()[name];
    return typeof cached === 'string' && cached ? cached : null;
  }

  function setStoredAvatar(name, dataUrl) {
    try {
      hostWin.localStorage.setItem(STORAGE_PREFIX + name, dataUrl);
      getAvatarMemoryCache()[name] = dataUrl;
      deleteAvatarFromIdb(name);
      hostWin.dispatchEvent(new hostWin.CustomEvent(AVATAR_EVENT));
      return true;
    } catch (_) { return false; }
  }

  function removeStoredAvatar(name) {
    let removed = false;
    try {
      hostWin.localStorage.removeItem(STORAGE_PREFIX + name);
      removed = true;
    } catch (_) {}
    const cache = getAvatarMemoryCache();
    if (name in cache) {
      delete cache[name];
      removed = true;
    }
    try {
      if (hostWin.indexedDB && typeof hostWin.indexedDB.open === 'function') {
        deleteAvatarFromIdb(name);
        removed = true;
      }
    } catch (_) {}
    try { hostWin.dispatchEvent(new hostWin.CustomEvent(AVATAR_EVENT)); } catch (_) {}
    return removed;
  }

  function getStoredAlbum(name) {
    try {
      const parsed = JSON.parse(hostWin.localStorage.getItem(ALBUM_STORAGE_PREFIX + name) || '[]');
      return Array.isArray(parsed) ? parsed.filter(item => item && typeof item.src === 'string') : [];
    } catch (_) { return []; }
  }

  function setStoredAlbum(name, items) {
    try {
      hostWin.localStorage.setItem(ALBUM_STORAGE_PREFIX + name, JSON.stringify(items.slice(-6)));
      return true;
    } catch (_) { return false; }
  }

  function compactImage(dataUrl, done, maxSize = 1536, quality = 0.95) {
    const image = new hostWin.Image();
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const canvas = hostDoc.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      done(canvas.toDataURL('image/jpeg', quality));
    };
    image.onerror = () => done(dataUrl);
    image.src = dataUrl;
  }

  function sceneValue(element) {
    const value = element?.textContent.trim() || '';
    const bracePair = String.fromCharCode(123, 123);
    return (value.startsWith(bracePair) || /^(?:undefined$|null$|待确定$)/i.test(value)) ? '' : value;
  }

  function parseInventory(raw) {
    if (!raw || raw === '[]' || raw === '{}') return [];
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch (_) {}
    const items = [];
    let current = null;
    raw.split(/\r?\n/).forEach(line => {
      const name = line.match(/^\s*-?\s*名称\s*:\s*(.+)\s*$/);
      const description = line.match(/^\s*描述\s*:\s*(.+)\s*$/);
      if (name) {
        current = { 名称: name[1].trim().replace(/^['"]|['"]$/g, ''), 描述: '' };
        items.push(current);
      } else if (description && current) {
        current.描述 = description[1].trim().replace(/^['"]|['"]$/g, '');
      }
    });
    return items;
  }

  // ---------- 顶层单例弹窗宿主机 ----------
  let overlayRoot = null;
  let activeReturnFocus = null;
  let activeSourceRoot = null;
  let activeAvatarEl = null;
  let activeAlbumKey = '';
  let avatarImportId = 0;
  const toastTimers = new WeakMap();

  function showDraftToast(root, message) {
    if (!root) return;
    const node = root.querySelector('[data-draft-toast]');
    if (!node) return;
    node.textContent = message;
    node.hidden = false;
    const prev = toastTimers.get(node);
    if (prev) clearTimeout(prev);
    const win = root.ownerDocument?.defaultView || hostWin;
    toastTimers.set(node, win.setTimeout(() => { node.hidden = true; }, 2800));
  }

  function stagePromptToChat(promptText, sourceRoot) {
    const clean = String(promptText || '').trim();
    if (!clean) return false;
    const doc = sourceRoot?.ownerDocument || hostDoc;
    const textarea = hostDoc.getElementById('send_textarea') || doc.getElementById('send_textarea');
    if (textarea) {
      const existing = String(textarea.value || '');
      if (!existing.trim()) {
        textarea.value = clean;
      } else if (!existing.includes(clean)) {
        textarea.value = existing.replace(/\s+$/, '') + '\n' + clean;
      }
      const win = textarea.ownerDocument?.defaultView || hostWin;
      try { textarea.dispatchEvent(new win.Event('input', { bubbles: true })); } catch (_) {}
      try { textarea.focus({ preventScroll: false }); } catch (_) {}
      showDraftToast(sourceRoot, `已填入输入框：「${clean}」`);
      return true;
    }
    showDraftToast(sourceRoot, `草稿提示：「${clean}」`);
    return false;
  }

  function ensureOverlayStyle() {
    if (hostDoc.getElementById('jy-status-overlay-style')) return;
    const style = hostDoc.createElement('style');
    style.id = 'jy-status-overlay-style';
    style.textContent = OVERLAY_CSS;
    hostDoc.head.append(style);
  }

  function syncHostTheme() {
    try { hostDoc.documentElement.dataset.jyTheme = readTheme() === 'dark' ? 'dark' : 'light'; } catch (_) {}
  }
  syncHostTheme();

  function syncOverlayTheme(sourceRoot) {
    syncHostTheme();
    if (!overlayRoot) return;
    if (sourceRoot) activeSourceRoot = sourceRoot;
    overlayRoot.dataset.theme = readTheme() === 'dark' ? 'dark' : 'light';
    const refRoot = sourceRoot || activeSourceRoot;
    if (refRoot && refRoot.dataset) {
      overlayRoot.dataset.campus = refRoot.dataset.campus || '暨阳中学';
      overlayRoot.dataset.dlcActive = refRoot.dataset.dlcActive === 'true' ? 'true' : 'false';
      overlayRoot.dataset.intimateScene = String(refRoot.dataset.intimateScene || 'false').toLowerCase() === 'true' ? 'true' : 'false';
    }
  }

  function buildPlaceDetails(placeItem) {
    const details = hostDoc.createElement('details');
    details.className = 'jy-place';
    details.dataset.place = placeItem.place;
    details.dataset.aliases = placeItem.aliases.join('|');
    details.dataset.scene = placeItem.scene;
    const summary = hostDoc.createElement('summary');
    summary.textContent = placeItem.place + ' ';
    const curr = hostDoc.createElement('span');
    curr.className = 'jy-place-current';
    curr.hidden = true;
    curr.textContent = '当前位置';
    summary.append(curr);
    details.append(summary);
    for (const note of placeItem.notes) {
      const p = hostDoc.createElement('p');
      p.textContent = note;
      details.append(p);
    }
    const actionWrap = hostDoc.createElement('div');
    actionWrap.className = 'jy-place-actions';
    const goBtn = hostDoc.createElement('button');
    goBtn.type = 'button';
    goBtn.className = 'jy-place-go';
    goBtn.dataset.action = 'stage-place-go';
    goBtn.dataset.placeTarget = placeItem.place;
    goBtn.textContent = '前往此处';
    actionWrap.append(goBtn);
    details.append(actionWrap);
    const img = hostDoc.createElement('img');
    img.className = 'jy-map-scene-image';
    img.alt = '';
    img.decoding = 'async';
    details.append(img);
    details.addEventListener('toggle', () => {
      const scene = MAP_SCENES[details.dataset.scene];
      if (details.open && scene && !img.hasAttribute('src')) {
        const [alt, src] = scene;
        img.alt = alt;
        const alts = cdnAlternatives(src);
        let idx = 0;
        img.addEventListener('error', () => {
          idx += 1;
          if (idx < alts.length) img.src = alts[idx];
          else img.hidden = true;
        });
        img.src = alts[0] || src;
      }
    });
    return details;
  }

  function ensureOverlayRoot() {
    ensureOverlayStyle();
    if (overlayRoot && overlayRoot.isConnected) {
      syncOverlayTheme();
      return overlayRoot;
    }
    hostDoc.getElementById('jy-status-overlay-root')?.remove();
    overlayRoot = hostDoc.createElement('div');
    overlayRoot.id = 'jy-status-overlay-root';
    syncOverlayTheme();
    overlayRoot.innerHTML = `
      <div class="jy-ov-modal jy-avatar-modal" data-open="false" aria-hidden="true">
        <div class="jy-ov-card jy-avatar-card" role="dialog" aria-modal="true" aria-label="人物头像">
          <img class="jy-avatar-big" alt="">
          <div class="jy-avatar-toolbar">
            <span class="jy-avatar-title"></span>
            <label class="jy-avatar-button">换头像<input class="jy-avatar-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="从本机导入头像"></label>
            <button class="jy-avatar-button" type="button" data-action="reset-avatar">还原</button>
            <button class="jy-avatar-button" type="button" data-action="close-avatar">关闭</button>
            <p class="jy-avatar-notice" role="status" aria-live="polite">图片仅保存在此浏览器，刷新后自动读取。</p>
          </div>
        </div>
      </div>
      <div class="jy-ov-modal jy-map-modal" data-open="false" aria-hidden="true">
        <div class="jy-ov-card jy-map-card" role="dialog" aria-modal="true" aria-label="暨阳地点册">
          <div class="jy-map-head">
            <span class="jy-map-title">暨阳地点册</span>
            <button class="jy-avatar-button" type="button" data-action="close-map">关闭</button>
          </div>
          <details class="jy-map-picture"><summary></summary>
            <div class="jy-map-world"></div>
            <p class="jy-map-unavailable" role="status">地图暂时无法加载。</p>
          </details>
          <p data-map-location></p>
          <div class="jy-place-directory">
            <label for="jy-place-search">查找地点</label>
            <input id="jy-place-search" type="search" placeholder="输入地点名或别名（如：奶茶店、听风亭、万风）" autocomplete="off">
            <p data-place-empty hidden>没有匹配的地点。</p>
            <div data-place-groups></div>
          </div>
        </div>
      </div>
      <div class="jy-ov-modal jy-album-modal" data-open="false" aria-hidden="true">
        <div class="jy-ov-card jy-album-card" role="dialog" aria-modal="true" aria-label="角色相册">
          <div class="jy-album-head">
            <div class="jy-album-title" data-album-title>角色相册</div>
            <label class="jy-avatar-button">添加照片<input class="jy-avatar-input" data-album-input type="file" accept="image/*"></label>
            <button class="jy-avatar-button" type="button" data-action="close-album">关闭</button>
          </div>
          <div class="jy-album-grid" data-album-grid></div>
        </div>
      </div>
      <div class="jy-ov-modal jy-photo-viewer" data-open="false" aria-hidden="true">
        <div class="jy-photo-viewer-card" role="dialog" aria-modal="true" aria-label="照片放大查看">
          <button class="jy-avatar-button" type="button" data-action="close-photo-viewer">关闭</button>
          <img class="jy-photo-viewer-image" alt="">
          <div class="jy-photo-viewer-caption"></div>
        </div>
      </div>
      <div class="jy-ov-modal jy-constellation-modal" data-open="false" aria-hidden="true">
        <div class="jy-ov-card" role="dialog" aria-modal="true" aria-label="关系羁绊星盘">
          <div class="jy-map-head">
            <span class="jy-map-title" data-constellation-title>关系羁绊星盘</span>
            <button class="jy-avatar-button" type="button" data-action="close-constellation">关闭</button>
          </div>
          <div class="jy-constellation-svg-wrap" data-constellation-svg></div>
          <div class="jy-star-detail" data-constellation-detail>点击星盘中任意角色节点，查看阶段进度与快捷互动。</div>
        </div>
      </div>
      <div class="jy-ov-modal jy-timeline-modal" data-open="false" aria-hidden="true">
        <div class="jy-ov-card" role="dialog" aria-modal="true" aria-label="青春纪事时间轴">
          <div class="jy-map-head">
            <span class="jy-map-title" data-timeline-title>青春纪事时间轴</span>
            <button class="jy-avatar-button" type="button" data-action="copy-timeline-md">复制 Markdown</button>
            <button class="jy-avatar-button" type="button" data-action="close-timeline">关闭</button>
          </div>
          <div class="jy-timeline-list" data-timeline-list></div>
          <p class="jy-avatar-notice" data-timeline-notice role="status"></p>
        </div>
      </div>
      <div class="jy-ov-modal jy-phone-modal" data-open="false" aria-hidden="true">
        <div class="jy-ov-card" role="dialog" aria-modal="true" aria-label="随身手机与奇遇抽签">
          <div class="jy-map-head">
            <span class="jy-map-title" data-phone-title>随身手机</span>
            <button class="jy-avatar-button" type="button" data-action="close-phone">关闭</button>
          </div>
          <div class="jy-phone-shell">
            <div class="jy-phone-bar"><span data-phone-app>微讯 · 暨阳圈</span><span>5G · 100%</span></div>
            <div class="jy-phone-tabs" role="tablist">
              <button type="button" class="jy-phone-tab" data-phone-tab="contacts" aria-selected="true">联系人私信</button>
              <button type="button" class="jy-phone-tab" data-phone-tab="oracle" aria-selected="false">突发奇遇签</button>
            </div>
            <div data-phone-panel="contacts">
              <div class="jy-phone-contacts" data-phone-contacts></div>
              <div class="jy-phone-drafts" data-phone-drafts style="margin-top:8px;">点选一位联系人，快速拟定发信或邀约草稿（不会自动发送）。</div>
            </div>
            <div data-phone-panel="oracle" hidden>
              <div class="jy-oracle-card">
                <span class="jy-timeline-badge" data-oracle-tag>随机突发引子</span>
                <p class="jy-oracle-text" data-oracle-text>点击下方「摇一签」，按当前舞台与时段随机抽取一条自然环境或偶遇引子。</p>
                <div class="jy-oracle-actions">
                  <button type="button" class="jy-avatar-button" data-action="roll-oracle">🎲 摇一签</button>
                  <button type="button" class="jy-avatar-button" data-action="stage-oracle" hidden>填入输入框</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    const groupsHost = overlayRoot.querySelector('[data-place-groups]');
    for (const group of MAP_PLACES) {
      const section = hostDoc.createElement('section');
      section.className = 'jy-place-group';
      section.dataset.dlcOnly = String(group.dlc === true);
      section.dataset.campus = group.campus || '暨阳中学';
      section.setAttribute('aria-label', group.group);
      const h3 = hostDoc.createElement('h3');
      h3.textContent = group.group;
      section.append(h3);
      for (const item of group.items) section.append(buildPlaceDetails(item));
      groupsHost.append(section);
    }
    overlayRoot.querySelectorAll('img').forEach(guardImage);

    const ov = overlayRoot;
    ov.querySelector('#jy-place-search').addEventListener('input', () => filterMapPlaces(ov));
    const mapDetails = ov.querySelector('.jy-map-picture');
    mapDetails.addEventListener('toggle', () => {
      if (mapDetails.open) loadMapImage(mapDetails);
    });
    syncMapPhase(ov, false);

    bindOverlayEvents(overlayRoot);
    hostDoc.body.append(overlayRoot);
    return overlayRoot;
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.dataset.open = 'false';
    modal.setAttribute('aria-hidden', 'true');
    if (modal.classList.contains('jy-avatar-modal')) {
      const inp = modal.querySelector('.jy-avatar-input');
      if (inp) inp.value = '';
      avatarImportId += 1;
    }
    if (modal.classList.contains('jy-album-modal')) {
      const inp = modal.querySelector('[data-album-input]');
      if (inp) inp.value = '';
    }
    try { activeReturnFocus?.focus?.({ preventScroll: true }); } catch (_) {}
  }

  function openModal(modal, opener, focusSelector) {
    if (!modal) return;
    activeReturnFocus = opener || null;
    syncOverlayTheme();
    modal.dataset.open = 'true';
    modal.setAttribute('aria-hidden', 'false');
    const target = focusSelector ? modal.querySelector(focusSelector) : modal.querySelector('button, input');
    try { target?.focus?.({ preventScroll: true }); } catch (_) {}
  }

  function renderAlbumOverlay(name) {
    const ov = ensureOverlayRoot();
    const grid = ov.querySelector('[data-album-grid]');
    const title = ov.querySelector('[data-album-title]');
    activeAlbumKey = name;
    if (title) title.textContent = `${name}的相册`;
    const remote = (ALBUMS[name] || []).map(([path, label]) => ({
      src: `${ASSET_BASE}/${path}`,
      fallbackQueue: `${ASSET_BASE_CDN}/${path}|${ASSET_BASE_FALLBACK}/${path}`,
      label
    }));
    const local = getStoredAlbum(name);
    grid.replaceChildren();
    if (!remote.length && !local.length) {
      const empty = hostDoc.createElement('div');
      empty.className = 'jy-album-empty';
      empty.textContent = '这本相册暂时没有照片。';
      grid.append(empty);
      return;
    }
    const appendCard = (item, isLocal) => {
      const card = hostDoc.createElement('article');
      card.className = 'jy-album-item';
      const image = hostDoc.createElement('img');
      image.className = 'jy-album-photo';
      image.src = item.src;
      image.alt = item.label;
      image.loading = 'lazy';
      image.dataset.fallbackQueue = item.fallbackQueue || '';
      image.setAttribute('role', 'button');
      image.setAttribute('tabindex', '0');
      image.dataset.action = 'open-album-photo';
      image.dataset.photoSrc = item.src;
      image.dataset.photoLabel = item.label;
      guardImage(image);
      const caption = hostDoc.createElement('div');
      caption.className = 'jy-album-caption';
      caption.textContent = item.label;
      const actions = hostDoc.createElement('div');
      actions.className = 'jy-album-actions';
      const use = hostDoc.createElement('button');
      use.className = 'jy-album-action';
      use.type = 'button';
      use.textContent = '设为头像';
      use.dataset.action = 'set-album-avatar';
      use.dataset.albumSrc = item.src;
      actions.append(use);
      if (isLocal) {
        const remove = hostDoc.createElement('button');
        remove.className = 'jy-album-action';
        remove.type = 'button';
        remove.textContent = '删除';
        remove.dataset.kind = 'remove';
        remove.dataset.action = 'remove-album-photo';
        remove.dataset.albumId = item.id;
        actions.append(remove);
      }
      card.append(image, caption, actions);
      grid.append(card);
    };
    remote.forEach(item => appendCard(item, false));
    local.forEach(item => appendCard(item, true));
  }

  function filterMapPlaces(ov) {
    const query = ov.querySelector('#jy-place-search').value.trim().toLowerCase();
    const active = ov.dataset.mapPhase === 'after';
    const activeCampus = ov.dataset.mapCampus || '暨阳中学';
    let hasPlace = false;
    for (const group of ov.querySelectorAll('.jy-place-group')) {
      const campusOk = !group.dataset.campus || group.dataset.campus === activeCampus;
      const permitted = campusOk && (group.dataset.dlcOnly !== 'true' || active);
      const groupName = group.getAttribute('aria-label').toLowerCase();
      for (const place of group.querySelectorAll('.jy-place')) {
        const names = [place.dataset.place, ...place.dataset.aliases.split('|'), groupName];
        place.hidden = !permitted || !names.some(name => name.toLowerCase().includes(query));
      }
      group.hidden = !group.querySelector('.jy-place:not([hidden])');
      if (!group.hidden) hasPlace = true;
    }
    ov.querySelector('[data-place-empty]').hidden = hasPlace;
  }

  function loadMapImage(details) {
    const img = details.querySelector('.jy-map-image');
    if (img && !img.hasAttribute('src')) img.src = img.dataset.initialSrc;
  }

  const HKU_ATLAS_PINS = [
    ['坚尼地城海旁与唐楼', '坚尼地城·唐楼', 13, 44],
    ['西环石塘咀与茶餐厅', '石塘咀·茶餐厅', 29, 37],
    ['百周年校园与智华馆', '百周年·智华馆', 28, 60],
    ['薄扶林老牌舍堂Hall', '薄扶林·Hall', 19, 80],
    ['钮鲁诗楼建筑Studio', '钮鲁诗·Studio', 42, 70],
    ['本部大楼与陆佑堂', '本部·陆佑堂', 48, 54],
    ['中环与兰桂坊', '中环·半山·兰桂坊', 70, 46],
    ['铜锣湾与维港夜景', '铜锣湾·维港', 87, 34]
  ];

  function renderHkuAtlas(world) {
    const wrap = hostDoc.createElement('div');
    wrap.className = 'jy-hku-atlas';
    wrap.innerHTML = `
      <svg viewBox="0 0 640 328" aria-hidden="true">
        <defs>
          <linearGradient id="jyHkuSea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0f1734"/>
            <stop offset="100%" stop-color="#1b2650"/>
          </linearGradient>
          <linearGradient id="jyHkuLand" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#252145"/>
            <stop offset="100%" stop-color="#352449"/>
          </linearGradient>
        </defs>
        <rect width="640" height="328" fill="url(#jyHkuSea)"/>
        <path d="M0,128 Q95,115 182,102 T365,98 Q468,96 565,78 L640,72 L640,328 L0,328 Z" fill="url(#jyHkuLand)" stroke="rgba(196,166,255,0.34)" stroke-width="1.5"/>
        <path d="M52,272 Q178,205 312,218 T542,196" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1.2" stroke-dasharray="4 4"/>
        <path d="M78,144 L186,122 L292,126 L448,118 L566,104" fill="none" stroke="rgba(126,242,200,0.45)" stroke-width="2" stroke-dasharray="5 4"/>
        <path d="M84,152 Q142,178 182,196 T308,176 Q388,162 448,150 T562,114" fill="none" stroke="#8cc0ff" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M448,150 L442,218" fill="none" stroke="#f5b461" stroke-width="2.2" stroke-dasharray="3 3"/>
        <text x="26" y="34" fill="rgba(198,214,255,0.62)" font-size="11" font-weight="700" letter-spacing="2">VICTORIA HARBOUR · 维多利亚港</text>
        <text x="415" y="236" fill="rgba(245,180,97,0.72)" font-size="10" font-weight="700">半山自动扶梯</text>
        <text x="96" y="114" fill="rgba(126,242,200,0.7)" font-size="9.5">叮叮车电车线</text>
        <text x="336" y="156" fill="rgba(140,192,255,0.82)" font-size="10" font-weight="700">港铁港岛线 MTR</text>
      </svg>
      <span class="jy-hku-north-badge">⇄ 深圳湾 / 福田口岸（周末北上圈）</span>
    `;
    for (const [place, shortLabel, x, y] of HKU_ATLAS_PINS) {
      const btn = hostDoc.createElement('button');
      btn.type = 'button';
      btn.className = 'jy-hku-pin';
      btn.dataset.hkuPin = place;
      btn.style.left = x + '%';
      btn.style.top = y + '%';
      btn.textContent = shortLabel;
      btn.title = `定位查看：${place}`;
      wrap.append(btn);
    }
    world.replaceChildren(wrap);
    world.dataset.ready = 'true';
  }

  const JIYANG_PIN_TARGETS = {
    '暨阳中学': '高二重点班教室',
    '万风新天地': '城东万风新天地',
    '旧城': '老城生活圈',
    '浦阳江': '浣江步道',
    '老鹰山': '老鹰山',
    '青悦城': '青悦城',
    '暨阳站': '暨阳站',
    '昆仑祖脉': '西域昆仑祖脉',
    '青城山': '青城山丈人洞天',
    '终南山': '终南山楼观台',
    '武当山': '武当山紫霄宫',
    '龙虎山': '龙虎山天师府',
    '江浙山门': '四明赤水剑宗',
    '魔都': '魔都苏氏水府',
    '杭城': '钱塘谢氏剑庐',
    '暨阳': '老鹰山归元眼',
    '东海': '崇明归墟海坛'
  };

  function buildJiyangSvgAtlas(phase) {
    const svg = hostDoc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 640 340');
    svg.setAttribute('class', 'jy-jiyang-svg-atlas');
    svg.setAttribute('aria-hidden', 'true');
    if (phase === 'after') {
      svg.innerHTML = `
        <defs>
          <linearGradient id="jyDaoBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#172320"/><stop offset="100%" stop-color="#221c15"/></linearGradient>
        </defs>
        <rect width="640" height="340" fill="url(#jyDaoBg)"/>
        <path d="M90,120 Q230,185 360,152 T560,215" fill="none" stroke="rgba(223,162,82,0.55)" stroke-width="2.4" stroke-dasharray="6 4"/>
        <path d="M320,150 Q420,235 474,258 T556,214" fill="none" stroke="rgba(125,201,182,0.5)" stroke-width="2"/>
        <circle cx="474" cy="258" r="18" fill="rgba(125,201,182,0.16)" stroke="#dfa252" stroke-width="1.2" stroke-dasharray="3 3"/>
        <text x="24" y="32" fill="rgba(244,222,176,0.72)" font-size="11" font-weight="700" letter-spacing="2">HUAXIA SPIRIT VEINS · 华夏灵脉堪舆图</text>
      `;
    } else {
      svg.innerHTML = `
        <defs>
          <linearGradient id="jyInkBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#eef3ec"/><stop offset="100%" stop-color="#f7f1e3"/></linearGradient>
          <linearGradient id="jyRiver" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#8ec1c9"/><stop offset="100%" stop-color="#5d9aa8"/></linearGradient>
        </defs>
        <rect width="640" height="340" fill="url(#jyInkBg)"/>
        <path d="M0,248 Q165,208 292,232 T640,186" fill="none" stroke="url(#jyRiver)" stroke-width="20" stroke-linecap="round" opacity="0.52"/>
        <path d="M476,304 Q535,212 588,244 L640,304 Z" fill="rgba(30,86,76,0.16)"/>
        <path d="M172,118 L294,170 L486,112" fill="none" stroke="rgba(30,86,76,0.25)" stroke-width="2" stroke-dasharray="4 4"/>
        <text x="24" y="30" fill="rgba(30,86,76,0.68)" font-size="11" font-weight="700" letter-spacing="2">JIYANG INK ATLAS · 暨阳青绿水墨导览</text>
        <text x="258" y="256" fill="rgba(30,86,76,0.62)" font-size="10" font-weight="700">浦阳江 · 浣江步道</text>
      `;
    }
    return svg;
  }

  function syncMapPhase(ov, active) {
    const phase = active ? 'after' : 'before';
    const campus = ov.dataset.mapCampus || '暨阳中学';
    const renderKey = `${campus}:${phase}`;
    ov.dataset.mapPhase = phase;
    if (renderKey === ov.dataset.renderedAtlasKey) {
      filterMapPlaces(ov);
      return;
    }
    ov.dataset.renderedAtlasKey = renderKey;
    const details = ov.querySelector('.jy-map-picture');
    const world = details.querySelector('.jy-map-world');
    const mapCard = ov.querySelector('.jy-map-card');
    delete mapCard.dataset.imgMissing;
    delete world.dataset.ready;
    delete world.dataset.atlasMode;
    ov.querySelector('#jy-place-search').value = '';
    if (campus === '香港大学' && phase === 'before') {
      details.hidden = false;
      details.querySelector('summary').textContent = '港岛中西区 · 港大与维港生活圈导览图（点击地标快速定位）';
      details.open = true;
      renderHkuAtlas(world);
      filterMapPlaces(ov);
      return;
    }
    details.hidden = false;
    const atlas = MAP_ATLASES[phase];
    details.querySelector('summary').textContent = atlas.title + '（点击地标快速定位）';
    const svgBackdrop = buildJiyangSvgAtlas(phase);
    const modeBtn = hostDoc.createElement('button');
    modeBtn.type = 'button';
    modeBtn.className = 'jy-map-atlas-toggle';
    modeBtn.dataset.action = 'toggle-atlas-mode';
    modeBtn.textContent = '切换矢量水墨';
    const img = hostDoc.createElement('img');
    img.className = 'jy-map-image';
    img.alt = atlas.title;
    img.decoding = 'async';
    const src = 'https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/maps/v1/' + atlas.file;
    img.dataset.initialSrc = src;
    img.dataset.fallbackQueue = cdnAlternatives(src).slice(1).join('|');
    img.addEventListener('load', () => {
      if (world.contains(img)) world.dataset.ready = 'true';
    });
    guardImage(img);
    const pins = hostDoc.createElement('div');
    pins.className = 'jy-map-pins';
    const extraPins = phase === 'before' ? [['青悦城', 61, 44], ['暨阳站', 14, 60]] : [];
    for (const [label, x, y] of [...atlas.pins, ...extraPins]) {
      const pin = hostDoc.createElement('button');
      pin.type = 'button';
      pin.className = 'jy-map-pin';
      pin.dataset.mapPin = JIYANG_PIN_TARGETS[label] || label;
      pin.textContent = label;
      pin.title = `定位查看：${JIYANG_PIN_TARGETS[label] || label}`;
      pin.style.left = x + '%';
      pin.style.top = y + '%';
      pins.append(pin);
    }
    world.replaceChildren(svgBackdrop, img, pins, modeBtn);
    if (details.open) loadMapImage(details);
    filterMapPlaces(ov);
  }

  function syncMapLocation(locationText) {
    const ov = ensureOverlayRoot();
    ov.querySelector('[data-map-location]').textContent = '当前位置：' + (locationText || '待确定');
    const locLower = String(locationText || '').toLowerCase();
    const places = [...ov.querySelectorAll('.jy-place')];
    let matched = null;
    let maxLen = 0;
    places.forEach(place => {
      place.querySelector('.jy-place-current').hidden = true;
      const group = place.closest('.jy-place-group');
      if (group.dataset.campus && group.dataset.campus !== ov.dataset.mapCampus) return;
      if (ov.dataset.mapPhase !== 'after' && group.dataset.dlcOnly === 'true') return;
      const aliases = [place.dataset.place, ...place.dataset.aliases.split('|')].map(s => s.toLowerCase());
      aliases.forEach(alias => {
        if (alias.length > maxLen && (locLower === alias || (locLower.includes(alias) && alias.length >= 3 && !IGNORED_MAP_ALIASES.has(alias)))) {
          matched = place;
          maxLen = alias.length;
        }
      });
    });
    if (matched) matched.querySelector('.jy-place-current').hidden = false;
    ov.querySelectorAll('[data-hku-pin], [data-map-pin]').forEach(pin => {
      const target = pin.dataset.hkuPin || pin.dataset.mapPin || '';
      pin.dataset.current = String(Boolean(matched && target === matched.dataset.place));
    });
  }

  const ORACLE_POOL = {
    '暨阳中学': [
      { tag: '校园突发', text: '走廊顶灯忽然闪了两下跳闸，教室瞬间安静下来，窗外雨声骤然清晰。' },
      { tag: '雨天偶遇', text: '放学铃刚响，校门口突然下起急雨，屋檐下挤满了没带伞的学生。' },
      { tag: '班群风声', text: '手机震了一下，班群里有人刚发出一张模糊的校园抓拍，几秒后又匆忙撤回。' },
      { tag: '旧物线索', text: '翻开课桌抽屉或借来的参考书，夹页里掉出一张没有署名的便利贴。' },
      { tag: '傍晚街角', text: '校门外奶茶店与老城巷口飘起晚饭烟火气，转角忽然传来熟悉的脚步声。' },
      { tag: '晚自习间隙', text: '晚自习课间走廊吹过凉风，天台方向的铁门虚掩着一条缝。' }
    ],
    '香港大学': [
      { tag: '维港骤雨', text: '香港天文台刚发出黄雨警告，百周年校园连廊与 HKU 站电梯口瞬间挤满避雨人群。' },
      { tag: '电梯偶遇', text: '教学楼电梯在下行途中轻轻晃了一下，窄小轿厢里飘着熟悉的香水与咖啡味。' },
      { tag: '树洞热帖', text: '手机弹出一条港大树洞热帖推送，评论区正暗暗议论着刚才某场课间或酒局的小插曲。' },
      { tag: '深夜便利店', text: '凌晨的西环 7-Eleven 亮着暖白灯，微波炉叮的一声，门铃响起有人推门进来。' },
      { tag: '海风渡轮', text: '末班天星小轮鸣笛离岸，维港两岸霓虹倒映在晃动海面上，甲板风势微凉。' },
      { tag: '山城夜色', text: '半山自动扶梯刚过十点停运，长石阶灯影安静下来，远处隐约传来高跟鞋声。' }
    ]
  };

  function collectHeroinesFromRoot(root) {
    return [...root.querySelectorAll('.jy-person')].filter(p => !p.hidden).map(p => {
      const name = p.querySelector('.jy-name')?.textContent.trim() || '';
      const aff = Number(sceneValue(p.querySelector('.jy-bar[data-metric="affection"]')?.previousElementSibling?.querySelector('.jy-num'))) || 0;
      const stage = sceneValue(p.querySelector('.jy-stage')) || '初识';
      const present = /^(?:true|1|是|在场)$/i.test((p.dataset.present || '').trim());
      const nsfw = String(p.dataset.intimacyUnlocked || '').toLowerCase() === 'true';
      const loc = root.dataset.viewpoint === 'story' ? '' : sceneValue(p.querySelector('.jy-person-offsite-loc [data-scene-value]')) || '行踪未明';
      const mood = sceneValue(p.querySelector('.jy-mood')) || '平静';
      const thought = sceneValue(p.querySelector('.jy-thought')) || '';
      const avatarSrc = p.querySelector('.jy-avatar')?.src || '';
      const thresholds = CHAR_THRESHOLDS[name] || [20, 50, 80, 90];
      const breakthrough = thresholds.slice(1).includes(aff + 1);
      return { name, aff, stage, present, nsfw, loc, mood, thought, avatarSrc, breakthrough };
    });
  }

  let latestTimelineMarkdown = '';
  let latestOracleText = '';

  function renderConstellationOverlay(root) {
    const ov = ensureOverlayRoot();
    syncOverlayTheme(root);
    const campus = root.dataset.campus || resolveCampus(root);
    const heroines = collectHeroinesFromRoot(root);
    const wrap = ov.querySelector('[data-constellation-svg]');
    const detail = ov.querySelector('[data-constellation-detail]');
    const title = ov.querySelector('[data-constellation-title]');
    if (title) title.textContent = `${campus} · 关系羁绊星盘`;
    const cx = 210, cy = 160;
    const nodes = heroines.map((h, i) => {
      const angle = (-Math.PI / 2) + (Math.PI * 2 * i) / Math.max(1, heroines.length);
      const radius = 128 - Math.min(100, Math.max(0, h.aff)) * 0.86;
      return { ...h, x: Math.round(cx + Math.cos(angle) * radius), y: Math.round(cy + Math.sin(angle) * radius) };
    });
    const tense = nodes.filter(n => n.present && n.aff >= 55);
    let tensionArcs = '';
    if (tense.length >= 2) {
      for (let i = 0; i < tense.length - 1; i++) {
        tensionArcs += `<line x1="${tense[i].x}" y1="${tense[i].y}" x2="${tense[i + 1].x}" y2="${tense[i + 1].y}" stroke="#d14c6a" stroke-width="1.6" stroke-dasharray="4 3" opacity="0.78"/>`;
      }
    }
    const spokes = nodes.map(n => `<line x1="${cx}" y1="${cy}" x2="${n.x}" y2="${n.y}" stroke="currentColor" stroke-opacity="${n.present ? '0.32' : '0.14'}" stroke-width="${n.present ? '1.6' : '1'}"/>`).join('');
    const circles = nodes.map(n => `
      <g class="jy-star-node" data-star-node="${escapeXml(n.name)}" tabindex="0" role="button" aria-label="${escapeXml(n.name)} 好感${n.aff}">
        ${n.present ? `<circle cx="${n.x}" cy="${n.y}" r="18" fill="none" stroke="var(--c-primary)" stroke-width="1.5" opacity="0.45"/>` : ''}
        ${n.breakthrough ? `<circle cx="${n.x}" cy="${n.y}" r="21" fill="none" stroke="var(--c-accent)" stroke-width="1.4" stroke-dasharray="3 2"/>` : ''}
        <circle cx="${n.x}" cy="${n.y}" r="13" fill="${n.nsfw ? 'var(--rose-ink)' : 'var(--c-primary)'}" stroke="var(--c-paper)" stroke-width="2"/>
        <text x="${n.x}" y="${n.y + 4}" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="800">${escapeXml(n.name.slice(-1))}</text>
        <text x="${n.x}" y="${n.y + 27}" text-anchor="middle" fill="currentColor" font-size="10" font-weight="750">${escapeXml(n.name)} ${n.aff}${n.nsfw ? '♥' : ''}</text>
      </g>
    `).join('');
    wrap.innerHTML = `
      <svg class="jy-constellation-svg" viewBox="0 0 420 320">
        <circle cx="${cx}" cy="${cy}" r="42" fill="none" stroke="currentColor" stroke-opacity="0.16" stroke-dasharray="3 4"/>
        <circle cx="${cx}" cy="${cy}" r="85" fill="none" stroke="currentColor" stroke-opacity="0.14" stroke-dasharray="3 4"/>
        <circle cx="${cx}" cy="${cy}" r="128" fill="none" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="3 4"/>
        ${spokes}${tensionArcs}
        <circle cx="${cx}" cy="${cy}" r="16" fill="var(--c-accent)" stroke="var(--c-paper)" stroke-width="2.5"/>
        <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="850">我</text>
        ${circles}
      </svg>
    `;
    const showDetail = item => {
      if (!item || !detail) return;
      detail.innerHTML = '';
      const head = hostDoc.createElement('div');
      head.className = 'jy-star-detail-head';
      const strong = hostDoc.createElement('strong');
      strong.textContent = `${item.name} · ${item.stage}（好感 ${item.aff}${item.nsfw ? ' ♥' : ''}）`;
      const chip = hostDoc.createElement('span');
      chip.className = 'jy-timeline-badge';
      chip.textContent = item.breakthrough ? '临门突破 · 待事件跃迁' : (item.present ? '当前在场' : `最近位置：${item.loc}`);
      head.append(strong, chip);
      const p = hostDoc.createElement('div');
      p.style.fontSize = '12px';
      p.style.color = 'var(--c-muted)';
      p.textContent = item.thought ? `「${item.thought}」` : `当前心情：${item.mood}`;
      const act = hostDoc.createElement('button');
      act.type = 'button';
      act.className = 'jy-avatar-button';
      act.dataset.action = 'stage-star-prompt';
      act.dataset.prompt = item.breakthrough
        ? `找个合适时机约${item.name}单独聊聊，借眼前的契机把这层关系再往前推进一步。`
        : (item.present ? `走近${item.name}身边搭话。` : `给${item.name}发条消息问问她这会儿在忙什么。`);
      act.textContent = item.breakthrough ? '填入突破邀约草稿' : (item.present ? '填入搭话草稿' : '填入发消息草稿');
      detail.append(head, p, act);
    };
    ov._starMap = new Map(nodes.map(n => [n.name, n]));
    if (nodes[0]) showDetail(nodes[0]);
    ov._showStarDetail = showDetail;
  }

  function renderTimelineOverlay(root) {
    const ov = ensureOverlayRoot();
    syncOverlayTheme(root);
    const list = ov.querySelector('[data-timeline-list]');
    const notice = ov.querySelector('[data-timeline-notice]');
    if (notice) notice.textContent = '';
    const entries = [];
    const readVars = hostWin.getVariables || hostWin.TavernHelper?.getVariables;
    const msgNodes = [...hostDoc.querySelectorAll('#chat .mes[mesid]')];
    if (typeof readVars === 'function' && msgNodes.length) {
      const seenStages = new Map();
      for (const node of msgNodes) {
        const id = Number(node.getAttribute('mesid'));
        if (id > Number(root.dataset.bookFloor)) continue;
        if (!Number.isInteger(id)) continue;
        try {
          const stat = readVars({ type: 'message', message_id: id })?.stat_data;
          if (!stat?.世界) continue;
          const date = String(stat.世界.日期 || '').trim();
          const place = String(stat.世界.当前位置 || '').trim();
          const ev = String(stat.剧情?.当前事件 || '').trim();
          const milestones = [];
          for (const [k, v] of Object.entries(stat)) {
            if (!v || typeof v !== 'object' || !('好感度' in v)) continue;
            const prev = seenStages.get(k);
            if (root.dataset.viewpoint !== 'story' && v.关系阶段 && prev && prev !== v.关系阶段) milestones.push(`${k} → ${v.关系阶段}`);
            if (v.关系阶段) seenStages.set(k, v.关系阶段);
          }
          const sig = `${date}|${place}|${ev}|${milestones.join(',')}`;
          if (!date && !place && !ev) continue;
          if (entries.length && entries[entries.length - 1].sig === sig) continue;
          entries.push({ sig, floor: id, date: date || `第${id}回`, place: place || '未知地点', ev: ev || '日常推进', milestones });
        } catch (_) {}
      }
    }
    if (!entries.length) {
      const date = sceneValue(root.querySelector('.jy-date')) || '当前回合';
      const place = sceneValue(root.querySelector('.jy-location')) || '当前舞台';
      const ev = sceneValue(root.querySelector('[data-event-name]')) || '自由探索中';
      entries.push({ sig: 'cur', floor: 0, date, place, ev, milestones: [] });
    }
    list.replaceChildren();
    latestTimelineMarkdown = entries.map(e => `- **${e.date}** · ${e.place}：${e.ev}${e.milestones.length ? `（里程碑：${e.milestones.join('、')}）` : ''}`).join('\n');
    for (const item of entries.slice(-24).reverse()) {
      const card = hostDoc.createElement('article');
      card.className = 'jy-timeline-item';
      const top = hostDoc.createElement('div');
      top.className = 'jy-timeline-top';
      top.textContent = `${item.date} · ${item.place}`;
      for (const m of item.milestones) {
        const badge = hostDoc.createElement('span');
        badge.className = 'jy-timeline-badge';
        badge.textContent = m;
        top.append(badge);
      }
      const body = hostDoc.createElement('div');
      body.className = 'jy-timeline-body';
      body.textContent = item.ev;
      card.append(top, body);
      list.append(card);
    }
  }

  function renderPhoneOverlay(root) {
    const ov = ensureOverlayRoot();
    syncOverlayTheme(root);
    const campus = root.dataset.campus || resolveCampus(root);
    const appLabel = ov.querySelector('[data-phone-app]');
    if (appLabel) appLabel.textContent = campus === '香港大学' ? 'WhatsApp / IG · HKU' : '微讯 · 暨阳圈';
    const contactsBox = ov.querySelector('[data-phone-contacts]');
    const draftsBox = ov.querySelector('[data-phone-drafts]');
    const heroines = collectHeroinesFromRoot(root);
    contactsBox.replaceChildren();
    const showDraftsFor = h => {
      draftsBox.replaceChildren();
      const templates = campus === '香港大学'
        ? [
            { label: '约石塘咀宵夜', text: `给${h.name}发条 WhatsApp，问她今晚忙完要不要一起去石塘咀吃顿宵夜。` },
            { label: '聊课业/借笔记', text: `给${h.name}发条消息，聊起最近的课程与小组进度顺便借份笔记参考。` },
            { label: '关切近况', text: `在 IG 上回复了${h.name}的动态，顺手问问她今天在「${h.loc}」那边忙不忙。` },
            { label: '深夜吹风试探', text: `夜里给${h.name}发了条消息，问她睡了没有、要不要出来吹吹海风散散步。` }
          ]
        : [
            { label: '放学约小吃', text: `给${h.name}发条消息，问她放学后要不要顺路去校门外买杯喝的。` },
            { label: '借笔记/问作业', text: `给${h.name}发条微讯，问问今天的作业进度顺便约个时间借笔记。` },
            { label: '问候近况', text: `给${h.name}发了条消息，随口问问她在「${h.loc}」那边忙完了没有。` },
            { label: '晚自习后散步', text: `晚自习前给${h.name}发了条私信，问她下课后要不要一起沿着浣江边走走。` }
          ];
      for (const tpl of templates) {
        const b = hostDoc.createElement('button');
        b.type = 'button';
        b.className = 'jy-avatar-button';
        b.style.textAlign = 'left';
        b.dataset.action = 'stage-phone-draft';
        b.dataset.prompt = root.dataset.viewpoint === 'story' && tpl.text.includes('「」') ? '给'+h.name+'发条消息，问问最近怎么样。' : tpl.text;
        b.textContent = `✉ ${tpl.label}：${tpl.text}`;
        draftsBox.append(b);
      }
    };
    heroines.forEach((h, idx) => {
      const btn = hostDoc.createElement('button');
      btn.type = 'button';
      btn.className = 'jy-phone-contact';
      btn.dataset.phoneContact = h.name;
      btn.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
      const img = hostDoc.createElement('img');
      img.src = h.avatarSrc || fallbackAvatarUri(h.name);
      img.alt = h.name;
      const meta = hostDoc.createElement('div');
      meta.className = 'jy-phone-contact-meta';
      const nm = hostDoc.createElement('div');
      nm.className = 'jy-phone-contact-name';
      nm.textContent = `${h.name}${h.present ? ' · 在场' : ''}`;
      const sub = hostDoc.createElement('div');
      sub.className = 'jy-phone-contact-sub';
      sub.textContent = root.dataset.viewpoint === 'story' ? '写消息' : `${h.stage} · ${h.loc}`;
      meta.append(nm, sub);
      btn.append(img, meta);
      contactsBox.append(btn);
    });
    ov._phoneHeroines = new Map(heroines.map(h => [h.name, h]));
    ov._showPhoneDrafts = showDraftsFor;
    if (heroines[0]) showDraftsFor(heroines[0]);
  }

  function bindOverlayEvents(ov) {
    if (ov.dataset.bound === '1') return;
    ov.dataset.bound = '1';
    const avatarModal = ov.querySelector('.jy-avatar-modal');
    const big = ov.querySelector('.jy-avatar-big');
    const avatarTitle = ov.querySelector('.jy-avatar-title');
    const avatarNotice = ov.querySelector('.jy-avatar-notice');
    const avatarInput = ov.querySelector('.jy-avatar-input');
    const mapModal = ov.querySelector('.jy-map-modal');
    const albumModal = ov.querySelector('.jy-album-modal');
    const albumInput = ov.querySelector('[data-album-input]');
    const photoViewer = ov.querySelector('.jy-photo-viewer');
    const photoImg = ov.querySelector('.jy-photo-viewer-image');
    const photoCap = ov.querySelector('.jy-photo-viewer-caption');
    const showNotice = msg => { if (avatarNotice) avatarNotice.textContent = msg; };

    ov.addEventListener('click', event => {
      const atlasToggle = event.target.closest('[data-action="toggle-atlas-mode"]');
      if (atlasToggle) {
        const world = ov.querySelector('.jy-map-world');
        if (world) {
          const toSvg = world.dataset.atlasMode !== 'svg';
          world.dataset.atlasMode = toSvg ? 'svg' : 'img';
          atlasToggle.textContent = toSvg ? '切换手绘底图' : '切换矢量水墨';
        }
        return;
      }
      const mapPin = event.target.closest('[data-hku-pin], [data-map-pin]');
      if (mapPin) {
        const targetPlace = mapPin.dataset.hkuPin || mapPin.dataset.mapPin || '';
        const search = ov.querySelector('#jy-place-search');
        if (search && search.value) {
          search.value = '';
          filterMapPlaces(ov);
        }
        const detail = [...ov.querySelectorAll('.jy-place')].find(el => el.dataset.place === targetPlace);
        if (detail) {
          detail.open = true;
          detail.dispatchEvent(new hostWin.Event('toggle'));
          try { detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
        }
        return;
      }
      const starNode = event.target.closest('[data-star-node]');
      if (starNode && ov._starMap) {
        const item = ov._starMap.get(starNode.dataset.starNode);
        if (item) ov._showStarDetail?.(item);
        return;
      }
      const starPrompt = event.target.closest('[data-action="stage-star-prompt"]');
      if (starPrompt) {
        closeModal(ov.querySelector('.jy-constellation-modal'));
        stagePromptToChat(starPrompt.dataset.prompt || '', activeSourceRoot);
        return;
      }
      if (event.target.closest('[data-action="close-constellation"]')) return closeModal(ov.querySelector('.jy-constellation-modal'));
      if (event.target.closest('[data-action="close-timeline"]')) return closeModal(ov.querySelector('.jy-timeline-modal'));
      if (event.target.closest('[data-action="copy-timeline-md"]')) {
        const notice = ov.querySelector('[data-timeline-notice]');
        const done = msg => { if (notice) notice.textContent = msg; };
        if (hostWin.navigator?.clipboard?.writeText) {
          hostWin.navigator.clipboard.writeText(latestTimelineMarkdown || '').then(() => done('已复制 Markdown 回忆录到剪贴板。')).catch(() => done('复制受限，可手动选中时间轴内容。'));
        } else {
          done('已生成回忆录内容（当前环境不支持自动剪贴板）。');
        }
        return;
      }
      if (event.target.closest('[data-action="close-phone"]')) return closeModal(ov.querySelector('.jy-phone-modal'));
      const phoneTab = event.target.closest('[data-phone-tab]');
      if (phoneTab) {
        const tab = phoneTab.dataset.phoneTab;
        ov.querySelectorAll('[data-phone-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.phoneTab === tab)));
        ov.querySelectorAll('[data-phone-panel]').forEach(p => { p.hidden = p.dataset.phonePanel !== tab; });
        return;
      }
      const phoneContact = event.target.closest('[data-phone-contact]');
      if (phoneContact && ov._phoneHeroines) {
        const key = phoneContact.dataset.phoneContact;
        ov.querySelectorAll('[data-phone-contact]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.phoneContact === key)));
        const h = ov._phoneHeroines.get(key);
        if (h) ov._showPhoneDrafts?.(h);
        return;
      }
      const phoneDraft = event.target.closest('[data-action="stage-phone-draft"]');
      if (phoneDraft) {
        closeModal(ov.querySelector('.jy-phone-modal'));
        stagePromptToChat(phoneDraft.dataset.prompt || '', activeSourceRoot);
        return;
      }
      if (event.target.closest('[data-action="roll-oracle"]')) {
        const campus = ov.dataset.campus || '暨阳中学';
        const pool = ORACLE_POOL[campus] || ORACLE_POOL['暨阳中学'];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        latestOracleText = pick.text;
        const tagNode = ov.querySelector('[data-oracle-tag]');
        const textNode = ov.querySelector('[data-oracle-text]');
        const stageBtn = ov.querySelector('[data-action="stage-oracle"]');
        if (tagNode) tagNode.textContent = `${campus} · ${pick.tag}`;
        if (textNode) textNode.textContent = pick.text;
        if (stageBtn) stageBtn.hidden = false;
        return;
      }
      if (event.target.closest('[data-action="stage-oracle"]')) {
        if (latestOracleText) {
          closeModal(ov.querySelector('.jy-phone-modal'));
          stagePromptToChat(latestOracleText, activeSourceRoot);
        }
        return;
      }
      const goPlaceBtn = event.target.closest('[data-action="stage-place-go"]');
      if (goPlaceBtn) {
        const placeName = goPlaceBtn.dataset.placeTarget || '';
        closeModal(mapModal);
        if (placeName) stagePromptToChat(`动身前往「${placeName}」。`, activeSourceRoot);
        return;
      }
      const albumPhoto = event.target.closest('[data-action="open-album-photo"]');
      if (albumPhoto && activeAlbumKey) {
        photoImg.src = albumPhoto.dataset.photoSrc || '';
        photoImg.alt = albumPhoto.dataset.photoLabel || '相册照片';
        photoCap.textContent = albumPhoto.dataset.photoLabel || '相册照片';
        openModal(photoViewer, albumPhoto, '[data-action="close-photo-viewer"]');
        return;
      }
      const setAv = event.target.closest('[data-action="set-album-avatar"]');
      if (setAv && activeAlbumKey) {
        const src = setAv.dataset.albumSrc || '';
        if (src && !setStoredAvatar(activeAlbumKey, src)) {
          showNotice('头像未保存：浏览器缓存不可用或空间不足。请换一张较小的图片。');
        }
        return;
      }
      const rmPhoto = event.target.closest('[data-action="remove-album-photo"]');
      if (rmPhoto && activeAlbumKey) {
        const remaining = getStoredAlbum(activeAlbumKey).filter(item => item.id !== rmPhoto.dataset.albumId);
        setStoredAlbum(activeAlbumKey, remaining);
        renderAlbumOverlay(activeAlbumKey);
        return;
      }
      if (event.target.closest('[data-action="reset-avatar"]') && activeAvatarEl) {
        const key = activeAvatarEl.dataset.avatarKey || activeAvatarEl.dataset.avatarName || activeAvatarEl.getAttribute('alt') || '头像';
        avatarImportId += 1;
        if (removeStoredAvatar(key)) {
          big.src = activeAvatarEl.dataset.defaultSrc || activeAvatarEl.src;
          showNotice('已还原默认头像并清除自选缓存。');
        } else showNotice('还原失败：浏览器缓存不可用。');
        return;
      }
      if (event.target === avatarModal || event.target.closest('[data-action="close-avatar"]')) return closeModal(avatarModal);
      if (event.target === mapModal || event.target.closest('[data-action="close-map"]')) return closeModal(mapModal);
      if (event.target === albumModal || event.target.closest('[data-action="close-album"]')) return closeModal(albumModal);
      if (event.target === photoViewer || event.target.closest('[data-action="close-photo-viewer"]')) return closeModal(photoViewer);
    });

    ov.addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-action="open-album-photo"]')) {
        event.preventDefault();
        photoImg.src = event.target.dataset.photoSrc || '';
        photoImg.alt = event.target.dataset.photoLabel || '相册照片';
        photoCap.textContent = event.target.dataset.photoLabel || '相册照片';
        openModal(photoViewer, event.target, '[data-action="close-photo-viewer"]');
        return;
      }
      if (event.key === 'Escape') {
        if (photoViewer.dataset.open === 'true') closeModal(photoViewer);
        else if (avatarModal.dataset.open === 'true') closeModal(avatarModal);
        else if (albumModal.dataset.open === 'true') closeModal(albumModal);
        else if (mapModal.dataset.open === 'true') closeModal(mapModal);
      }
    });

    avatarInput.addEventListener('change', () => {
      const file = avatarInput.files && avatarInput.files[0];
      avatarInput.value = '';
      if (!file || !activeAvatarEl) return;
      if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
        showNotice('请选择不超过 10 MB 的 PNG、JPEG、WebP 或 GIF 图片。');
        return;
      }
      const key = activeAvatarEl.dataset.avatarKey || activeAvatarEl.getAttribute('alt') || '头像';
      const requestId = ++avatarImportId;
      showNotice('正在读取图片…');
      const reader = new hostWin.FileReader();
      const fail = () => { if (requestId === avatarImportId) showNotice('图片读取失败，原头像已保留，请换一张图片。'); };
      reader.onerror = fail;
      reader.onload = () => {
        const image = new hostWin.Image();
        image.onerror = fail;
        image.onload = async () => {
          if (requestId !== avatarImportId) return;
          try {
            const tiers = [[512, 0.85], [360, 0.78], [256, 0.72]];
            const bestUrl = encodeAvatarDataUrl(image, tiers[0][0], tiers[0][1]);
            for (let i = 0; i < tiers.length; i++) {
              const candidate = i === 0 ? bestUrl : encodeAvatarDataUrl(image, tiers[i][0], tiers[i][1]);
              if (setStoredAvatar(key, candidate)) {
                big.src = candidate;
                showNotice(i === 0
                  ? '已保存到本机缓存，状态栏和正文头像已同步。'
                  : '空间较紧，已自动压缩保存到本机缓存，状态栏和正文头像已同步。');
                return;
              }
            }
            const savedIdb = await saveAvatarToIdb(key, bestUrl);
            if (requestId !== avatarImportId) return;
            if (savedIdb) {
              big.src = bestUrl;
              showNotice('已改存至浏览器持久缓存（IndexedDB），状态栏和正文头像已同步。');
              return;
            }
            showNotice('头像未保存：浏览器存储不可用或被禁用，原头像已保留。');
          } catch (_) { fail(); }
        };
        image.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });

    albumInput.addEventListener('change', () => {
      const file = albumInput.files && albumInput.files[0];
      if (!file || !activeAlbumKey || !file.type.startsWith('image/')) return;
      const reader = new hostWin.FileReader();
      reader.onload = () => {
        compactImage(String(reader.result || ''), compactUrl => {
          const items = getStoredAlbum(activeAlbumKey);
          items.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, src: compactUrl, label: '自定义照片' });
          if (setStoredAlbum(activeAlbumKey, items)) renderAlbumOverlay(activeAlbumKey);
          albumInput.value = '';
        }, 960, 0.88);
      };
      reader.readAsDataURL(file);
    });
  }

  // ---------- 单个消息楼层状态栏挂载 ----------
  const mountedFrames = new Set();

  function injectFrameStyles(frameDoc) {
    if (!frameDoc || !frameDoc.head) return;
    let style = frameDoc.getElementById('jy-status-shared-style');
    if (!style) {
      style = frameDoc.createElement('style');
      style.id = 'jy-status-shared-style';
      frameDoc.head.append(style);
    }
    if (style.textContent !== SHARED_CSS) style.textContent = SHARED_CSS;
  }

  function syncThemeInFrame(root) {
    const dark = readTheme() === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    const button = root.querySelector('[data-action="toggle-theme"]');
    if (button) {
      button.setAttribute('aria-pressed', String(dark));
      button.title = dark ? '切换日间模式' : '切换夜间模式';
    }
  }

  function applyStoredAvatarsInFrame(root) {
    root.querySelectorAll('.jy-avatar').forEach(avatar => {
      const name = avatar.dataset.avatarName || avatar.getAttribute('alt') || '头像';
      const key = avatar.dataset.avatarKey || name;
      if (!avatar.dataset.defaultSrc) {
        const fallback = avatar.getAttribute('src') || fallbackAvatarUri(key === '主角' ? '我' : name);
        const portrait = HKU_PORTRAITS[key]?.[0];
        avatar.dataset.defaultSrc = portrait ? `${ASSET_BASE}/${portrait}` : fallback;
        if (portrait) {
          avatar.loading = 'lazy';
          avatar.decoding = 'async';
          avatar.dataset.fallbackQueue = [...cdnAlternatives(avatar.dataset.defaultSrc).slice(1), fallback].join('|');
        }
      }
      if (!avatar.dataset.fallbackQueue && avatar.dataset.fallbackSrc) {
        avatar.dataset.fallbackQueue = cdnAlternatives(avatar.getAttribute('src') || '').concat(avatar.dataset.fallbackSrc).join('|');
      }
      avatar.dataset.avatarName = name;
      avatar.dataset.avatarKey = key;
      avatar.setAttribute('role', 'button');
      avatar.setAttribute('tabindex', '0');
      avatar.setAttribute('title', name + '头像');
      guardImage(avatar);
      const saved = getStoredAvatar(key);
      if (saved && avatar.getAttribute('src') !== saved) {
        delete avatar.dataset.jyFallbackDone;
        avatar.src = saved;
      } else if (!saved && avatar.dataset.defaultSrc && avatar.getAttribute('src') !== avatar.dataset.defaultSrc && !avatar.dataset.jyFallbackDone) {
        avatar.src = avatar.dataset.defaultSrc;
      }
    });
  }

  function parseJsonVar(node) {
    const raw = String(node?.textContent || '').trim();
    if (!raw || raw.startsWith('{{') || raw === 'null' || raw === 'undefined') return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  // DLC_PROGRESS_BEGIN
  function dlcDayProgress(originRaw, currentRaw, startYearRaw, paceRaw) {
    const oriYearMatch = String(originRaw || currentRaw || '').trim().match(/^(\d{4})/);
    const parsedYear = Number(startYearRaw);
    const startYear = (Number.isInteger(parsedYear) && parsedYear >= 1000 && parsedYear <= 9900)
      ? parsedYear
      : (oriYearMatch ? Number(oriYearMatch[1]) : 2020);
    function parseDay(raw) {
      const match = String(raw || '').trim().match(/^(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})(?!\d)/);
      if (!match) return null;
      const [, y, m, d] = match.map(Number);
      const day = new Date(Date.UTC(y, m - 1, d));
      return day.getUTCFullYear() === y && day.getUTCMonth() === m - 1 && day.getUTCDate() === d ? day.getTime() : null;
    }
    const oriMs = parseDay(originRaw) ?? parseDay(currentRaw) ?? Date.UTC(startYear, 8, 1);
    const curMs = parseDay(currentRaw) ?? oriMs;
    const originDate = new Date(oriMs).toISOString().slice(0, 10);
    const currentDate = new Date(curMs).toISOString().slice(0, 10);
    const gradMs = Date.UTC(startYear + 2, 6, 1);
    const isPostGradOrigin = oriMs >= gradMs;
    const remainDays = isPostGradOrigin ? 0 : Math.floor((gradMs - oriMs) / 86400000);
    const baseTotal = isPostGradOrigin ? 90 : Math.max(120, Math.min(400, Math.floor(remainDays * 0.92)));
    const pace = ['适中', '紧凑', '极速'].find(label => String(paceRaw).includes(label)) || '慢热';
    const paceScale = pace === '适中' ? 0.5 : pace === '紧凑' ? 0.25 : pace === '极速' ? 0.12 : 1;
    const totalDays = Math.max(8, Math.round(baseTotal * paceScale));
    const s1 = Math.max(1, Math.round(totalDays * 45 / 400));
    const s2 = Math.max(s1 + 1, Math.round(totalDays * 120 / 400));
    const s3 = Math.max(s2 + 1, Math.round(totalDays * 240 / 400));
    const s4 = totalDays;
    const dayNumber = Math.max(1, Math.floor((curMs - oriMs) / 86400000) + 1);
    const stageIndex = dayNumber <= s1 ? 0 : dayNumber <= s2 ? 1 : dayNumber <= s3 ? 2 : dayNumber <= s4 ? 3 : 4;
    const stageName = ['微兆潜龙期', '灵潮初涌期', '龙眼破禁期', '潜龙秘序期', '百宗出山期'][stageIndex];
    const modeLabel = pace === '慢热'
      ? (isPostGradOrigin ? '毕业后90日线' : totalDays < 400 ? `高三自适应${totalDays}日线` : '400日标准线')
      : `${pace} · ${totalDays}日线`;
    return { originDate, currentDate, dayNumber, stageIndex, stageName, stage: stageName, totalDays, s1, s2, s3, s4, isPostGradOrigin, pace, modeLabel };
  }
  // DLC_PROGRESS_END

  function statusFloorId(win) {
    try {
      const floor = win?.frameElement?.closest('.mes')?.getAttribute('mesid');
      if (floor && /^\d+$/.test(floor)) return Number(floor);
      return win?.getCurrentMessageId?.() ?? hostWin.getCurrentMessageId?.();
    } catch (_) {}
  }

  function readStatusFloor(win, id) {
    const read = win?.getVariables || win?.parent?.TavernHelper?.getVariables || hostWin.TavernHelper?.getVariables || hostWin.getVariables;
    if (!Number.isInteger(id) || id < 0 || typeof read !== 'function') throw new Error('message unavailable');
    return read({ type: 'message', message_id: id });
  }

  const CAMPUS_BRANDS = {
    '暨阳中学': {
      badge: '暨<br>阳',
      kicker: '暨阳中学 v3.3 · 当前坐标',
      idCn: '浙江省暨阳高级中学 · 学生证',
      idEn: 'ZHEJIANG JIYANG SENIOR HIGH SCHOOL · CAMPUS PASS',
      stamp: '教务验讫',
      classLabel: '班级',
      seal: '<span>浙江省暨阳高级中学</span><span class="jy-card-seal-star">★</span><span>教务处学籍专用章</span>',
      footLeft: '浣江边的风还在走廊尽头',
      footRight: 'CAMPUS LIFE · Jiyang High',
      mapTitle: '暨阳地点册',
      mapSearch: '输入地点名或别名（如：奶茶店、听风亭、万风）'
    },
    '香港大学': {
      badge: '港<br>大',
      kicker: '香港大学 HKU v3.3 · 当前坐标',
      idCn: '香港大學 · 學生證',
      idEn: 'THE UNIVERSITY OF HONG KONG · STUDENT REGISTRATION CARD',
      stamp: '注册有效',
      classLabel: '院系',
      seal: '<span>香港大學 HKU</span><span class="jy-card-seal-star">★</span><span>教務處學籍專用章</span>',
      footLeft: '薄扶林山风吹过百周年校园与维港夜色',
      footRight: 'CAMPUS LIFE · HKU',
      mapTitle: '港大与港岛地点册',
      mapSearch: '输入地点名或别名（如：智华馆、石塘咀、兰桂坊、天台）'
    }
  };

  const CAMPUS_QUESTS = {
    '香港大学': [
      {
        tag: '人物暗线',
        cast: '梁芷澄',
        title: '半山夜梯与大状家宴',
        loc: '中环扶梯 · 罗便臣道',
        desc: '十点停梯后的半山长石阶偶有薄荷烟冷香，中环律所酒会与大状门第的审视暗流涌动。',
        prompt: '夜里沿中环至半山自动扶梯往上走走，看看廊顶有没有熟悉的身影。'
      },
      {
        tag: '市井支线',
        cast: '周嘉欣',
        title: '深水埗周记冰室危局',
        loc: '深水埗北河街',
        desc: '老街坊茶餐厅面临新业主大幅加租与晚市缺人，平日罩着所有人的组妈正独自对着账单发愁。',
        prompt: '搭港铁去深水埗北河街探访周嘉欣家的「周记冰室」，看看店里忙不忙。'
      },
      {
        tag: '港漂支线',
        cast: '林清禾',
        title: '西环黑中介与回南天惊魂',
        loc: '坚尼地城科士街唐楼',
        desc: '无良二房东借故克扣两个月按金，潮湿回南天老楼跳闸时她仍咬牙报喜不报忧。',
        prompt: '去智华馆静音区或坚尼地城科士街一带留意林清禾这两天的动静。'
      },
      {
        tag: '午夜奇遇',
        cast: '顾以宁',
        title: '天台暗房与废墟夜拍',
        loc: '科士街天台 · 西环泳棚',
        desc: '评图散场后的午夜海边旧泳棚与六楼天台红灯暗房，显影液里浮出没公开过的底片。',
        prompt: '入夜后去钮鲁诗楼 Studio 或科士街唐楼天台找顾以宁，看看她在洗什么胶卷。'
      },
      {
        tag: '师生暗涌',
        cast: '沈砚秋',
        title: '西半山红笔与评教风波',
        loc: '逸夫楼 · 般咸道旧洋楼',
        desc: '树洞突现针对年轻女讲师打分严苛的恶意节奏，续聘窗口与半山夜雨同时逼近。',
        prompt: '留意近期关于通识课评教的传闻，去逸夫教学楼 Office Hour 探望沈砚秋。'
      },
      {
        tag: '群像修罗场',
        cast: '多角色交锋',
        title: '兰桂坊暗流与天星夜渡',
        loc: 'Soho 清吧 · 中环码头',
        desc: '周五夜陈子轩攒局的洋酒游戏暗藏机锋，中途拉人逃上末班天星小轮吹海风最易破防。',
        prompt: '周五晚上去中环兰桂坊与 Soho 斜街一带转转，看看熟人们攒了什么酒局。'
      },
      {
        tag: '双城调剂',
        cast: '深港反差',
        title: '深圳湾过关北上周末',
        loc: '深圳湾口岸 · 南山商圈',
        desc: '过关北上吃平价牛肉火锅与夜市烧烤——港岛大小姐初次体验扫码点单，主客身份彻底倒转。',
        prompt: '趁周末约上熟识的同伴经深圳湾口岸过关北上深圳吃顿火锅放松一下。'
      },
      {
        kind: 'night',
        tag: '夜色擦火',
        cast: '顾以宁 · 梁芷澄',
        title: '兰桂坊后巷与VIP暗角',
        loc: '德己立街 · 云咸街清吧',
        desc: '午夜清吧 VIP 卡座的大尺度国王游戏与霓虹后巷暗角，微醺水汽里偶遇热吻或擦枪走火。',
        prompt: '深夜去中环兰桂坊的酒吧后巷与VIP卡座暗角转转，看看微醺局里有什么动静。'
      },
      {
        kind: 'night',
        tag: '薄墙湿身',
        cast: '林清禾 · 顾以宁',
        title: '科士街唐楼薄墙与红灯暗房',
        loc: '坚尼地城步梯唐楼',
        desc: '深夜旧唐楼薄木隔墙传来邻室晃床声响，天台雷雨浇透单衣、红灯暗房水汽与呼吸交织。',
        prompt: '深夜冒雨去坚尼地城科士街唐楼与天台红灯暗房避雨，听听薄墙隔壁的动静。'
      },
      {
        kind: 'night',
        tag: '混宿暗涌',
        cast: '周嘉欣 · 宿生暗角',
        title: '薄扶林舍堂混宿层深夜',
        loc: '舍堂洗衣房 · 消防梯',
        desc: '凌晨混宿走廊地脚灯微暗，暗灯 Pantry 偶有偷欢喘息，烘干机旁撞见刚冲完凉只套球衣的身影。',
        prompt: '凌晨去薄扶林舍堂混宿走廊、Pantry茶水间与深夜洗衣房转转。'
      },
      {
        kind: 'night',
        tag: '禁果温室',
        cast: '沈砚秋 · 梁芷澄',
        title: '半山夜雨旧洋楼与更衣间',
        loc: '般咸道 · 陆佑堂更衣室',
        desc: '山雨打湿青年女讲师的真丝衬衫，或僻静后台更衣间卡住的后背拉链——越守规矩的人失控越汹涌。',
        prompt: '傍晚夜雨时分去西半山般咸道旧洋楼避雨，或留意陆佑堂后台更衣室的动静。'
      },
      {
        kind: 'night',
        tag: '海景微醺',
        cast: '伊丽莎白',
        title: '坚尼地城海景公寓与落日微醺',
        loc: '坚尼地城新海旁 · 28楼阳台',
        desc: '金发欧美留学生独居的海景落地窗公寓，黑胶唱机、冰白葡萄酒与西博寮海峡晚风交织着直球试探。',
        prompt: '傍晚沿着坚尼地城新海旁走走，顺道看看伊丽莎白有没有在海旁慢跑或公寓楼下买面包。'
      },
      {
        kind: 'night',
        tag: '昼夜反差',
        cast: '叶咏诗',
        title: '智华馆暗锁与西环私密契约',
        loc: '智华馆隔音室 · 西环单身公寓',
        desc: '白天滴水不漏的 IBGM 优等生深夜遗落黑色丝绒暗袋，安全词与权控契约藏在极致自律背后。',
        prompt: '周五深夜去百周年校园智华馆三楼隔音讨论室或西环一带转转，看看叶咏诗散会后还在忙什么。'
      },
      {
        tag: '新港漂线',
        cast: '陆舒然',
        title: '过关北上与西环孤岛夜',
        loc: '石塘咀 · 福田/南山口岸',
        desc: '城大社科 IANG 留港的浙江新港漂，周中在中环与石塘咀倍感格格不入，唯周末过关去深圳找本科室友才重拾呼吸。',
        prompt: '周五傍晚去石塘咀旧茶餐厅吃晚饭，或周末过关北上深圳南山逛逛，看看会不会遇见陆舒然。'
      },
      {
        kind: 'night',
        tag: '暗夜霓虹',
        cast: '黎思琪',
        title: '富士发利霓虹与上岸暗夜',
        loc: '尖沙咀发利大厦 · 铜锣湾富士大厦',
        desc: '白天戴细框眼镜低马尾的港大女生，为公屋房贷与父亲换瓣手术费每隔两三个月短租几日，霓虹雨夜撞破与剪卡上岸。',
        prompt: '周五夜晚去尖沙咀发利大厦或铜锣湾富士大厦附近避雨走走，留意楼下霓虹与旧电梯口的动静。'
      },
      {
        kind: 'night',
        tag: '半山暗香',
        cast: '傅清岚 · 梁芷澄',
        title: '罗便臣道主卧与半山暗香',
        loc: '半山罗便臣道大宅 · 中环马会',
        desc: '保养极佳的 39 岁半山名门贵妇，在无爱婚姻里压抑着旺盛需求，每周反锁主卧与衣帽间暗格的秘密只留给雨夜。',
        prompt: '傍晚顺路去半山罗便臣道大宅归还港大美术馆建筑测绘图册，或参加中环画廊酒会看看傅清岚是否在场。'
      },
      {
        tag: '台北音律',
        cast: '徐苡晴',
        title: '维港耳机与千禧歌单',
        loc: '铜锣湾唱片行 · 利园公寓录音角',
        desc: '台北信义区出身的甜辣系传媒留学生，私藏十万粉匿名 R&B 翻唱毒舌马甲 @mina.rnb；抢碟斗嘴、台媒滤镜大型真香打脸与录音角深夜推拉。',
        prompt: '周五傍晚去铜锣湾罗素街二楼二手唱片行淘华语旧碟，顺便碰碰运气看能不能撞见来抢陶喆绝版 CD 的徐苡晴。'
      }
    ],
    '暨阳中学': [
      {
        tag: '城市支线',
        cast: '苏晚棠 · 陈芷汀',
        title: '山下湖珍珠局与澹珠记',
        loc: '青悦城 · 山下湖珠宝城',
        desc: '原珠开蚌分级、冷白玫瑰晕彩鉴辨与长辈商务茶叙，看谁懂行话又不卑不亢。',
        prompt: '周末去青悦城「澹珠记」门店或山下湖珍珠市场逛逛，看看原珠分级。'
      },
      {
        tag: '山野奇缘',
        cast: '温书语 · 周伯',
        title: '老鹰山听风亭与旧书补遗',
        loc: '图书馆三楼 · 老鹰山',
        desc: '旧书库夹层里的清末地方游记与听风亭屋檐青铜铎，藏着暨阳山水的安静回响。',
        prompt: '沿老鹰山步道走上听风亭歇歇脚，和守亭的周伯聊两句山里旧事。'
      },
      {
        tag: '市井日常',
        cast: '沈若微',
        title: '遇见奶茶店放学短班',
        loc: '校门外临街铺面',
        desc: '晚自习前匆忙排班的放学高峰与老城窄巷归途，守信与分寸比追问更让人安心。',
        prompt: '放学后去校门外的遇见奶茶店买杯喝的，看看今天是谁当班。'
      },
      {
        kind: 'night',
        tag: '夜场暗流',
        cast: '陈芷汀',
        title: '万风新天地夜场与地库',
        loc: '城东万风 B1/B2',
        desc: '晚自习散场后的商业街霓虹与地下车库暗角，熄火车窗水雾背后藏着高风险刺激。',
        prompt: '晚自习散场后去城东万风新天地商街，坐电梯下到 B2 地下车库暗角看看。'
      },
      {
        kind: 'night',
        tag: '闭门暗涌',
        cast: '虞淑婉',
        title: '行政楼黄昏闭门汇报',
        loc: '行政楼校长办公室',
        desc: '放学后空旷安静的行政楼走廊与半掩木门，公务由头之下藏着成年女性克制与释放的边界。',
        prompt: '傍晚放学行政楼人少时，借活动审批由头去校长办公室找虞校长单独汇报。'
      }
    ]
  };

  function resolveCampus(root, stat) {
    const raw = String(stat?.世界?.当前校区 ?? sceneValue(root.querySelector('[data-campus-source]')) ?? '').trim();
    if (CAMPUS_BRANDS[raw]) return raw;
    return '暨阳中学';
  }

  function syncCampusBrandInFrame(root, campus) {
    const brand = CAMPUS_BRANDS[campus] || CAMPUS_BRANDS['暨阳中学'];
    root.dataset.campus = campus;
    const badge = root.querySelector('[data-campus-badge]');
    if (badge) badge.innerHTML = brand.badge;
    const kicker = root.querySelector('[data-campus-kicker]');
    if (kicker) kicker.textContent = brand.kicker;
    const idCn = root.querySelector('[data-idcard-cn]');
    if (idCn) idCn.textContent = brand.idCn;
    const idEn = root.querySelector('[data-idcard-en]');
    if (idEn) idEn.textContent = brand.idEn;
    const stamp = root.querySelector('[data-idcard-stamp]');
    if (stamp) stamp.textContent = brand.stamp;
    const classLabel = root.querySelector('[data-idcard-class-label]');
    if (classLabel) classLabel.textContent = brand.classLabel;
    const uidNode = root.querySelector('[data-idcard-uid]');
    if (uidNode) {
      const y = campusYear(sceneValue(root.querySelector('[data-start-year]')));
      uidNode.textContent = campus === '香港大学' ? `3036${String(y).slice(-2)}0142` : `${y}020142`;
    }
    const seal = root.querySelector('[data-idcard-seal]');
    if (seal) seal.innerHTML = brand.seal;
    const footLeft = root.querySelector('[data-campus-foot-left]');
    if (footLeft) footLeft.textContent = brand.footLeft;
    const footRight = root.querySelector('[data-campus-foot-right]');
    if (footRight) footRight.textContent = brand.footRight;
    if (overlayRoot) {
      overlayRoot.dataset.campus = campus;
      overlayRoot.dataset.mapCampus = campus;
      const mapTitle = overlayRoot.querySelector('.jy-map-modal .jy-map-title');
      if (mapTitle) mapTitle.textContent = brand.mapTitle;
      const mapSearch = overlayRoot.querySelector('#jy-place-search');
      if (mapSearch) mapSearch.placeholder = brand.mapSearch;
      filterMapPlaces(overlayRoot);
    }
  }

  function renderQuestsInFrame(root, campus, dlcActive) {
    const doc = root.ownerDocument;
    const list = root.querySelector('[data-quest-list]');
    const countNode = root.querySelector('[data-quest-count]');
    const base = (CAMPUS_QUESTS[campus] || CAMPUS_QUESTS['暨阳中学']).slice();
    if (campus === '暨阳中学' && dlcActive) {
      base.unshift({
        tag: '灵脉秘藏',
        cast: '云清晏 · 谢昭宁',
        title: '老鹰山归元眼与古宗遗迹',
        loc: '老鹰山荒径 · 听风亭',
        desc: '镇风青铜铎微鸣、图书馆《暨阳风物补遗》暗合阵图，封山荒径深处灵泉暗涌。',
        prompt: '带着《暨阳风物补遗》的线索前往老鹰山听风亭后山荒径探查灵脉异动。'
      });
    }
    if (countNode) countNode.textContent = String(base.length);
    if (!list) return;
    list.replaceChildren();
    for (const q of base) {
      const card = doc.createElement('article');
      card.className = 'jy-quest-card';
      card.dataset.questKind = q.kind === 'night' ? 'night' : 'story';
      const topWrap = doc.createElement('div');
      const meta = doc.createElement('div');
      meta.className = 'jy-quest-top';
      const tag = doc.createElement('span');
      tag.className = 'jy-quest-tag';
      tag.textContent = q.tag;
      const cast = doc.createElement('span');
      cast.className = 'jy-quest-cast';
      cast.textContent = q.cast;
      meta.append(tag, cast);
      const title = doc.createElement('h4');
      title.className = 'jy-quest-title';
      title.textContent = q.title;
      const desc = doc.createElement('p');
      desc.className = 'jy-quest-desc';
      desc.textContent = q.desc;
      topWrap.append(meta, title, desc);
      const foot = doc.createElement('div');
      foot.className = 'jy-quest-foot';
      const loc = doc.createElement('span');
      loc.className = 'jy-quest-loc';
      loc.textContent = q.loc;
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'jy-quick-chip';
      btn.dataset.action = 'stage-prompt';
      btn.dataset.prompt = q.prompt;
      btn.textContent = '探查此线';
      foot.append(loc, btn);
      card.append(topWrap, foot);
      list.append(card);
    }
  }

  function syncDlcUiInFrame(root, stat) {
    const doc = root.ownerDocument;
    const campus = resolveCampus(root, stat);
    syncCampusBrandInFrame(root, campus);
    root.querySelectorAll('.jy-person[data-campus-heroine]').forEach(card => {
      card.hidden = card.dataset.campusHeroine !== campus;
    });
    const dlc = stat ? stat.剧情?.灵气复苏 : parseJsonVar(root.querySelector('[data-dlc-source]'));
    const cult = stat ? stat.主角?.修行 : parseJsonVar(root.querySelector('[data-cultivation-source]'));
    const active = campus !== '香港大学' && dlc?.已开启 === true;
    root.dataset.dlcActive = String(active);

    const curDate = stat?.世界?.日期 || sceneValue(root.querySelector('.jy-date'));
    const startYear = stat?.世界?.起始年份 ?? sceneValue(root.querySelector('[data-start-year]'));
    const { dayNumber: dayNum, stage: stageText } = dlcDayProgress(dlc?.开启日期, curDate, startYear, dlc?.节奏);
    const realmText = cult?.境界 && !String(cult.境界).startsWith('{{') ? String(cult.境界) : '未引气（凡躯）';
    const qiVal = cult && cult.灵气感应 !== undefined ? String(cult.灵气感应) : '0';
    const rootText = cult?.灵根资质 && !String(cult.灵根资质).startsWith('{{') ? String(cult.灵根资质) : '未测';
    const physiqueText = cult?.体质 && !String(cult.体质).startsWith('{{') ? String(cult.体质) : '未明';
    const stateText = cult?.修行状态 && !String(cult.修行状态).startsWith('{{') ? String(cult.修行状态) : '平顺';
    const artsList = Array.isArray(cult?.功法与秘术) && cult.功法与秘术.length ? cult.功法与秘术.join('、') : '暂无';
    const artifactsList = Array.isArray(cult?.法器与灵物) && cult.法器与灵物.length ? cult.法器与灵物.join('、') : '暂无';

    const badge = root.querySelector('[data-aura-badge]');
    const badgeText = root.querySelector('[data-aura-badge-text]');
    if (badge) badge.hidden = !active;
    if (badgeText) badgeText.textContent = `第${dayNum}日 · ${stageText}${realmText && realmText !== '未引气（凡躯）' ? ' · ' + realmText : ''}`;

    const resData = stat ? stat.主角?.科研 : parseJsonVar(root.querySelector('[data-research-source]'));
    const resActive = campus === '香港大学' && resData?.已开启 === true;
    root.dataset.researchActive = String(resActive);
    const acadBadge = root.querySelector('[data-acad-badge]');
    const acadBadgeText = root.querySelector('[data-acad-badge-text]');
    if (resActive) {
      const rInfo = academicRealm(resData);
      root.dataset.acadTier = String(rInfo.current.tier);
      if (acadBadge) {
        acadBadge.hidden = false;
        if (!acadBadge.dataset.bound) {
          acadBadge.dataset.bound = '1';
          const jumpToAcad = () => {
            const idBtn = root.querySelector('[data-to="idcard"]') || root.querySelector('[data-tab-target="idcard"]');
            idBtn?.click();
            root.querySelector('.jy-acad-card')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
          };
          acadBadge.addEventListener('click', jumpToAcad);
          acadBadge.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jumpToAcad(); }
          });
        }
      }
      if (acadBadgeText) {
        acadBadgeText.textContent = `${rInfo.current.name} · 能力${rInfo.ability}${rInfo.total ? ' · ' + rInfo.total + '篇' : ''}`;
      }
    } else {
      delete root.dataset.acadTier;
      if (acadBadge) acadBadge.hidden = true;
    }

    const dlcRealmDefaults = { '云清晏': '炼气大圆满·重修', '谢昭宁': '筑基中期' };
    root.querySelectorAll('.jy-person[data-dlc-heroine]').forEach(card => {
      const matchCampus = !card.dataset.dlcCampus || card.dataset.dlcCampus === campus;
      card.hidden = !(active && matchCampus);
      const roleName = card.dataset.dlcHeroine || '';
      const roleStat = roleName ? stat?.[roleName] : null;
      const realmPill = card.querySelector('[data-yun-realm], [data-dlc-realm]');
      if (realmPill) {
        const liveRealm = roleStat?.当前境界;
        const txt = liveRealm || sceneValue(realmPill) || dlcRealmDefaults[roleName] || '修行中';
        realmPill.textContent = txt;
      }
      if (roleStat && typeof roleStat.是否在场 === 'boolean') {
        card.dataset.present = String(roleStat.是否在场);
      } else if (active && matchCampus && !/^(?:true|false|1|0|是|否|在场|不在场)$/i.test((card.dataset.present || '').trim())) {
        card.dataset.present = 'false';
      }
    });

    const visibleTotal = [...root.querySelectorAll('.jy-person')].filter(p => !p.hidden).length;
    const allBtn = root.querySelector('[data-people-all-btn]');
    if (allBtn) allBtn.textContent = `全部角色 (${visibleTotal})`;
    const emptyNotice = root.querySelector('[data-people-empty]');
    if (emptyNotice) emptyNotice.textContent = `当前场景暂无主要角色在场，可切换「全部角色 (${visibleTotal})」查看各自位置与好感。`;

    root.querySelectorAll('.jy-person:not([data-dlc-heroine])').forEach(card => {
      const roleName = (card.querySelector('.jy-name')?.textContent || '').trim();
      const roleStat = roleName ? stat?.[roleName] : null;
      const realmPill = card.querySelector('[data-heroine-realm]');
      const rootNode = card.querySelector('[data-heroine-root]');
      if (!realmPill) return;
      const realmVal = roleStat?.当前境界 || sceneValue(realmPill);
      const rootVal = roleStat?.灵根 || (rootNode ? sceneValue(rootNode) : '');
      const trained = !/^(?:凡人|凡躯|未引气(?:（凡躯）)?|未测|未明|无)?$/.test(String(realmVal || '').trim());
      const known = !/^(?:未测|未明|未知|未觉醒|无灵根|无)?$/.test(String(rootVal || '').trim());
      const awakened = active && (trained || known);
      realmPill.hidden = !awakened;
      if (awakened) {
        realmPill.textContent = trained ? realmVal : `灵根·${rootVal}`;
        realmPill.title = known ? `灵根：${rootVal}` : '';
      } else {
        realmPill.title = '';
      }
    });

    const cultPanel = root.querySelector('[data-cultivation-panel]');
    if (cultPanel) {
      cultPanel.hidden = !active;
      const stEl = cultPanel.querySelector('[data-cultivation-stage]');
      const rlEl = cultPanel.querySelector('[data-cultivation-realm]');
      const qiEl = cultPanel.querySelector('[data-cultivation-qi]');
      const qiFillEl = cultPanel.querySelector('[data-cultivation-qi-fill]');
      const rtEl = cultPanel.querySelector('[data-cultivation-root]');
      const phEl = cultPanel.querySelector('[data-cultivation-physique]');
      const csEl = cultPanel.querySelector('[data-cultivation-state]');
      const arEl = cultPanel.querySelector('[data-cultivation-arts]');
      const afEl = cultPanel.querySelector('[data-cultivation-artifacts]');
      if (stEl) stEl.textContent = active ? `第${dayNum}日 · ${stageText}` : '未启封';
      if (rlEl) rlEl.textContent = realmText;
      if (qiEl) qiEl.textContent = qiVal;
      if (qiFillEl) {
        const qiNum = Math.max(0, Math.min(100, Number(qiVal) || 0));
        qiFillEl.style.setProperty('--qi', String(qiNum));
      }
      if (rtEl) rtEl.textContent = rootText;
      if (phEl) phEl.textContent = physiqueText;
      if (csEl) {
        csEl.textContent = stateText;
        csEl.dataset.stateAlert = String(stateText !== '平顺' && !stateText.startsWith('平顺（'));
      }
      if (arEl) arEl.textContent = artsList;
      if (afEl) afEl.textContent = artifactsList;
    }
    if (root.contains(activeReturnFocus) && overlayRoot?.querySelector('.jy-ov-modal[data-open="true"]')) {
      syncOverlayTheme(root);
    }

    renderQuestsInFrame(root, campus, active);
    enhanceCharacters(root, doc);
  }

  function enhanceCharacters(root, doc) {
    const people = [...root.querySelectorAll('.jy-person')].filter(person => !person.hidden);
    const present = people.filter(person => /^(?:true|1|是|在场)$/i.test((person.dataset.present || '').trim()));
    const knownPresence = Boolean(sceneValue(root.querySelector('.jy-location'))) &&
      people.some(person => /^(?:true|false|1|0|是|否|在场|不在场)$/i.test((person.dataset.present || '').trim()));

    const countBadge = root.querySelector('[data-present-count]');
    if (countBadge) countBadge.textContent = String(present.length);
    const presentNames = root.querySelector('[data-present-names]');
    if (presentNames) {
      presentNames.textContent = present.map(p => p.querySelector('.jy-name')?.textContent || '').filter(Boolean).join('、')
        || (knownPresence ? '暂无主要角色在场' : '待确定');
    }

    const emptyNotice = root.querySelector('[data-people-empty]');
    if (emptyNotice) {
      const view = root.querySelector('.jy-people')?.dataset.view || 'present';
      emptyNotice.hidden = !(view === 'present' && present.length === 0);
    }

    people.forEach(person => {
      const name = person.querySelector('.jy-name')?.textContent.trim() || '';
      const thresholds = CHAR_THRESHOLDS[name] || [20, 50, 80, 90];
      person.querySelectorAll('.jy-bar').forEach(bar => {
        if (bar.querySelector('.jy-tick')) return;
        const metric = bar.dataset.metric || 'affection';
        if (metric === 'affection') {
          thresholds.forEach(mark => {
            const tick = doc.createElement('i');
            tick.className = 'jy-tick';
            tick.style.left = mark + '%';
            tick.title = `阶段门槛 ${mark}`;
            bar.append(tick);
          });
        } else if (metric === 'control') {
          [40, 70, 85].forEach(mark => {
            const tick = doc.createElement('i');
            tick.className = 'jy-tick';
            tick.style.left = mark + '%';
            bar.append(tick);
          });
        }
      });

      // 沈若微信任锁与许念安控制警示徽标
      if (name === '沈若微') {
        const trustNum = Number(sceneValue(person.querySelector('[data-metric-val="trust"]')));
        const lockPill = person.querySelector('[data-trust-lock]');
        if (lockPill) lockPill.hidden = !(Number.isFinite(trustNum) && trustNum < 30 && person.dataset.present === 'true');
      }
      if (name === '许念安') {
        const ctrlNum = Number(sceneValue(person.querySelector('[data-metric-val="control"]')));
        const ctrlBar = person.querySelector('.jy-bar[data-metric="control"]');
        const ctrlPill = person.querySelector('[data-control-warn]');
        const level = Number.isFinite(ctrlNum) ? (ctrlNum >= 85 ? 'critical' : ctrlNum >= 70 ? 'high' : ctrlNum >= 40 ? 'mid' : 'low') : 'low';
        if (ctrlBar) ctrlBar.dataset.level = level;
        if (ctrlPill) {
          ctrlPill.hidden = !(level === 'high' || level === 'critical');
          ctrlPill.textContent = level === 'critical' ? '高压共生' : '紧绷警戒';
        }
      }

      // 临门突破微标（卡在下一阶段门槛-1时亮起）
      const affVal = Number(sceneValue(person.querySelector('.jy-bar[data-metric="affection"]')?.previousElementSibling?.querySelector('.jy-num')));
      const isBreakthrough = Number.isFinite(affVal) && thresholds.slice(1).includes(affVal + 1);
      const metaLine = person.querySelector('.jy-meta-line');
      if (metaLine) {
        let btChip = metaLine.querySelector('.jy-breakthrough-chip');
        if (isBreakthrough) {
          if (!btChip) {
            btChip = doc.createElement('span');
            btChip.className = 'jy-breakthrough-chip';
            btChip.dataset.breakthrough = 'true';
            btChip.textContent = '临门突破 · 待事件';
            metaLine.append(btChip);
          }
        } else if (btChip) {
          btChip.remove();
        }
      }

      // 角色卡片快捷行动条（在场搭话 / 不在场发消息与寻访 / 临门突破推进）
      const isPres = /^(?:true|1|是|在场)$/i.test((person.dataset.present || '').trim());
      const locNode = person.querySelector('.jy-person-offsite-loc [data-scene-value]');
      const knownLoc = sceneValue(locNode);
      let actionRow = person.querySelector('.jy-person-actions');
      if (!actionRow) {
        actionRow = doc.createElement('div');
        actionRow.className = 'jy-person-actions';
        person.append(actionRow);
      }
      const sig = `${isPres ? '1' : '0'}:${knownLoc}:${isBreakthrough ? '1' : '0'}`;
      if (actionRow.dataset.sig !== sig && name) {
        actionRow.dataset.sig = sig;
        actionRow.replaceChildren();
        if (isPres) {
          const talk = doc.createElement('button');
          talk.type = 'button';
          talk.className = 'jy-quick-chip';
          talk.dataset.action = 'stage-prompt';
          talk.dataset.prompt = `走近${name}身边搭话。`;
          talk.textContent = '上前搭话';
          actionRow.append(talk);
        } else {
          const msg = doc.createElement('button');
          msg.type = 'button';
          msg.className = 'jy-quick-chip';
          msg.dataset.action = 'stage-prompt';
          msg.dataset.prompt = `给${name}发条消息问问她这会儿在忙什么。`;
          msg.textContent = '发消息';
          const seek = doc.createElement('button');
          seek.type = 'button';
          seek.className = 'jy-quick-chip jy-quick-chip-subtle';
          seek.dataset.action = 'stage-prompt';
          seek.dataset.prompt = knownLoc ? `动身前往「${knownLoc}」看看能不能遇见${name}。` : `去${name}平时常待的地方找找她。`;
          seek.textContent = knownLoc ? '前往寻访' : '留意行踪';
          actionRow.append(msg, seek);
        }
        if (isBreakthrough) {
          const btBtn = doc.createElement('button');
          btBtn.type = 'button';
          btBtn.className = 'jy-quick-chip';
          btBtn.dataset.action = 'stage-prompt';
          btBtn.dataset.prompt = `找个合适时机约${name}单独聊聊，借眼前的契机把这层关系再往前推进一步。`;
          btBtn.textContent = '推动突破';
          actionRow.append(btBtn);
        }
      }
    });
  }

  function renderInventoryCount(root) {
    const source = root.querySelector('[data-inventory-source]');
    const countNode = root.querySelector('[data-inventory-count]');
    const items = parseInventory(String(source?.textContent || '').trim()).filter(i => i && i.名称);
    if (countNode) countNode.textContent = String(items.length);
    return items;
  }

  function openInventoryFor(root, opener) {
    const ov = ensureOverlayRoot();
    syncOverlayTheme(root);
    const items = renderInventoryCount(root);
    const list = ov.querySelector('[data-inventory-list]');
    const title = ov.querySelector('[data-inventory-title]');
    if (title) title.textContent = items.length ? `重要物品栏 · ${items.length}` : '重要物品栏';
    list.replaceChildren();
    if (!items.length) {
      const empty = hostDoc.createElement('div');
      empty.className = 'jy-inventory-empty';
      empty.textContent = '暂无会影响后续剧情的重要物品。';
      list.append(empty);
    } else {
      items.forEach((item, index) => {
        const row = hostDoc.createElement('div');
        row.className = 'jy-inventory-item';
        const mark = hostDoc.createElement('div');
        mark.className = 'jy-inventory-mark';
        mark.textContent = String(index + 1).padStart(2, '0');
        const copy = hostDoc.createElement('div');
        const name = hostDoc.createElement('div');
        name.className = 'jy-inventory-name';
        name.textContent = String(item.名称);
        const desc = hostDoc.createElement('div');
        desc.className = 'jy-inventory-description';
        desc.textContent = String(item.描述 || '暂无说明');
        copy.append(name, desc);
        row.append(mark, copy);
        list.append(row);
      });
    }
    openModal(ov.querySelector('.jy-inventory-modal'), opener, '[data-action="close-inventory"]');
  }

  function mount(root, frameWin) {
    if (!root) return;
    const doc = root.ownerDocument;
    const win = frameWin || doc.defaultView || window;
    injectFrameStyles(doc);
    mountedFrames.add(root);
    syncThemeInFrame(root);
    ensureOverlayRoot();

    if (root.dataset.jyEngineBound === '1') {
      applyStoredAvatarsInFrame(root);
      return;
    }
    root.dataset.jyEngineBound = '1';

    // 清理占位或空字段
    root.querySelectorAll('[data-scene-value], .jy-stage, .jy-num, .jy-detail span').forEach(field => {
      if (!sceneValue(field)) field.textContent = '待确定';
    });
    root.querySelectorAll('.jy-loc-pill').forEach(pill => {
      pill.dataset.empty = sceneValue(pill) ? 'false' : 'true';
    });
    root.querySelectorAll('.jy-mood, .jy-thought, .jy-me-look').forEach(field => {
      if (!sceneValue(field)) field.hidden = true;
    });
    const eventNode = root.querySelector('[data-event-name]');
    const eventName = sceneValue(eventNode);
    if (eventNode?.parentElement) eventNode.parentElement.hidden = !eventName || eventName === '无';

    applyStoredAvatarsInFrame(root);
    syncDlcUiInFrame(root);

    // 地点映射
    const currentLocation = sceneValue(root.querySelector('.jy-location'));
    if (overlayRoot?.querySelector('.jy-map-modal')?.dataset.open !== 'true') syncMapLocation(currentLocation);

    // 校历、学籍、论坛数据
    const activeCampus = resolveCampus(root);
    const isJiyangCampus = activeCampus === '暨阳中学';
    const campusPeriods = isJiyangCampus ? JY_PERIODS : activeCampus === '香港大学' ? HKU_PERIODS : [];
    const date = sceneValue(root.querySelector('.jy-date')).replaceAll('/', '-');
    const year = campusYear(sceneValue(root.querySelector('[data-start-year]')));
    const academicRaw = sceneValue(root.querySelector('[data-academic]'));
    const currentPeriod = campusPeriods.length ? campusPeriod(campusPeriods, date, year, academicRaw) : null;
    const stageDisplay = root.querySelector('[data-stage-display]');
    if (stageDisplay) stageDisplay.textContent = (campusPeriods.length ? currentPeriod?.id : academicRaw) || '待确定';

    const identity = root.querySelector('[data-player-class]');
    if (identity) identity.textContent = (isJiyangCampus ? campusPlayerClass(sceneValue(identity), currentPeriod?.id) : sceneValue(identity)) || '待确定';
    const ageNode = root.querySelector('[data-player-age]');
    const currentAge = campusAgeAt(sceneValue(root.querySelector('[data-player-birthday]')), date);
    if (ageNode && currentAge !== null) ageNode.textContent = currentAge + '岁';
    else if (ageNode && sceneValue(ageNode)) ageNode.title = '档案年龄，仅在生日或新年龄得到确认时更新';

    const select = root.querySelector('[data-period-select]');
    if (select && !select.options.length) {
      for (const period of campusPeriods) {
        const option = doc.createElement('option');
        option.value = period.id;
        option.textContent = period.id;
        select.append(option);
      }
    }
    if (select && campusPeriods.length) select.value = currentPeriod?.id || campusPeriods[0].id;

    const activityIds = campusPeriods.flatMap(period => (period.activities || []).map(a => a.id));
    let campus = normalizeCampus(null, date, activityIds);

    const renderCalendar = () => {
      if (!select) return;
      const period = campusPeriods.find(p => p.id === select.value);
      if (!period) return;
      const ctx = root.querySelector('[data-calendar-context]');
      if (ctx) ctx.textContent = currentPeriod ? '当前学期 · ' + currentPeriod.id : '当前学期未定';
      const list = root.querySelector('[data-calendar-events]');
      if (!list) return;
      list.replaceChildren();
      for (const activity of period.activities || []) {
        const schedule = campus.日程[activity.id];
        const confirmed = Boolean(schedule?.开始);
        const start = schedule?.开始 || campusAnchor(activity.start, year);
        const end = schedule?.结束 || campusAnchor(activity.end, year);
        const days = start && campusDate(date) ? Math.round((Date.parse(start) - Date.parse(date)) / 86400000) : null;
        const cancelled = schedule?.状态 === '已撤销';
        const ended = schedule?.状态 === '已结束';
        const state = cancelled ? '已撤销' : ended ? '已过' : days === null ? '日期待确认' : date > end ? '已过' : days > 7 ? '尚未到期' : days > 0 ? '临近' : '窗口内';
        const windowText = cancelled ? '正式通知已撤销' : confirmed ? (start === end ? start : start + ' 至 ' + end) + '（正式通知）' : activity.window;
        const li = doc.createElement('li');
        li.className = 'jy-calendar-entry';
        if (!cancelled && !ended && days !== null && date <= end && days <= 7) li.dataset.near = '';
        const stamp = doc.createElement('span');
        stamp.className = 'jy-month-stamp';
        stamp.textContent = start ? Number(start.slice(5, 7)) + '月' : '农历';
        const info = doc.createElement('div');
        const title = doc.createElement('strong');
        title.textContent = activity.name;
        const when = doc.createElement('div');
        when.className = 'jy-event-window';
        when.textContent = windowText;
        info.append(title, when);
        if (activity.places) {
          const places = doc.createElement('div');
          places.className = 'jy-event-places';
          places.textContent = activity.places;
          info.append(places);
        }
        const rightCol = doc.createElement('div');
        rightCol.className = 'jy-cal-right';
        const badge = doc.createElement('span');
        badge.className = 'jy-event-state';
        badge.textContent = state;
        rightCol.append(badge);
        if (!cancelled && state !== '已过') {
          const actBtn = doc.createElement('button');
          actBtn.type = 'button';
          actBtn.className = 'jy-quick-chip jy-quick-chip-subtle';
          actBtn.dataset.action = 'stage-prompt';
          actBtn.dataset.prompt = `留意「${activity.name}」的近期安排与现场动向。`;
          actBtn.textContent = '切入';
          rightCol.append(actBtn);
        }
        li.append(stamp, info, rightCol);
        list.append(li);
      }
      if (!list.childElementCount) list.textContent = '本阶段暂无校历活动。';
    };
    select?.addEventListener('change', renderCalendar);
    renderCalendar();

    if (currentPeriod) {
      const day = new Date(date + 'T12:00:00Z').getUTCDay();
      const md = date.slice(5);
      const holiday = currentPeriod.id === '暑假' || (md >= '01-21' && md <= '02-20') || (md >= '10-01' && md <= '10-07');
      const schedNode = root.querySelector('[data-schedule]');
      if (schedNode) {
        if (currentPeriod.id === '已毕业') schedNode.textContent = isJiyangCampus ? '已毕业。返校先确认访客登记与开放安排。' : '已毕业。返校或进出校园设施需按校友访客规定登记。';
        else if (holiday || day === 0 || day === 6) schedNode.textContent = isJiyangCampus ? '周末或预计假期窗口；是否补课、值班和开放，以已公布通知为准。' : '周末或非授课窗口（Public Holiday / Reading Week / Sem Break）；堂食、自习室与 Hall 安排以实际通告为准。';
        else if (activeCampus === '香港大学') schedNode.textContent = '本科常规教学日；按 Lecture 与 Tutorial 时间表推进，Library 与 Hall 开放状态以当刻公告为准。';
      }
    }

    // 校园论坛渲染
    const panel = root.querySelector('[data-campus-messages]');
    const channel = panel?.querySelector('[data-campus-channel]');
    const pillBar = panel?.querySelector('[data-channel-pills]');
    const cultivationChannel = channel?.querySelector('[data-cultivation-channel]');
    const researchChannel = channel?.querySelector('[data-research-channel]');
    const messageList = panel?.querySelector('[data-campus-list]');
    const messageStatus = panel?.querySelector('[data-campus-status]');
    const announcementList = panel?.querySelector('[data-campus-announcements]');
    const announcementStatus = panel?.querySelector('[data-campus-announcement-status]');
    let readState = '正在读取本层消息…';

    const syncChannelPills = () => {
      if (!pillBar || !channel) return;
      const dlcActive = root.dataset.dlcActive === 'true';
      const resActive = root.dataset.researchActive === 'true';
      const opts = [...channel.options].filter(opt => (
        (dlcActive || !opt.hasAttribute('data-cultivation-channel')) &&
        (resActive || !opt.hasAttribute('data-research-channel'))
      ));
      const keySig = opts.map(o => o.value).join('|');
      if (pillBar.dataset.keys !== keySig) {
        pillBar.dataset.keys = keySig;
        pillBar.replaceChildren();
        for (const opt of opts) {
          const btn = doc.createElement('button');
          btn.type = 'button';
          btn.className = 'jy-channel-pill';
          btn.dataset.channelPick = opt.value;
          btn.textContent = opt.textContent;
          pillBar.append(btn);
        }
      }
      pillBar.querySelectorAll('[data-channel-pick]').forEach(btn => {
        btn.setAttribute('aria-pressed', btn.dataset.channelPick === channel.value ? 'true' : 'false');
      });
    };

    const getAuthorProfile = item => {
      const source = String(item.来源 || '');
      const isHku = (root.dataset.campus || activeCampus) === '香港大学';
      if (item.渠道 === '修士风闻') return { name: isHku ? '香江秘闻' : '暨阳风闻', initial: '闻', bg: '#554478' };
      if (item.渠道 === '学术新闻') return { name: source || '港大学术速递', initial: '学', bg: '#175449' };
      if (source.trim() === '俞嘉豪' || source.trim() === '嘉豪') {
        return { name: '俞嘉豪', initial: '俞', bg: '#535d6e', portrait: 'yujiahao.webp' };
      }
      for (const [key, prof] of Object.entries(PROFILES)) {
        if (source.includes(key) || source.trim() === prof.name) {
          return { ...prof, albumPortrait: HKU_PORTRAITS[key]?.[0] };
        }
      }
      if (isHku) {
        if (item.渠道 === '公告') return { name: 'HKU 教务电邮通告', initial: '港', bg: '#5b2e7a' };
        if (item.渠道 === '班群') return { name: source || 'Hall 宿生与课程群', initial: '群', bg: '#2e6b62' };
        if (item.渠道 === '八卦') return { name: source ? `${source}投稿` : 'HKU Secrets 树洞', initial: '洞', bg: '#b45309' };
        if (item.渠道 === '趣事') return { name: source || '西环街坊见闻', initial: '趣', bg: '#0891b2' };
        if (item.渠道 === '朋友圈') return { name: source || 'IG Story 动态', initial: 'IG', bg: '#3c5778' };
        return { name: source || '港大校园简讯', initial: '讯', bg: '#475569' };
      }
      if (item.渠道 === '公告') return { name: '暨中教务处公告', initial: '校', bg: '#1e564c' };
      if (item.渠道 === '班群') return { name: '班级群', initial: '班', bg: '#2e7d32' };
      if (item.渠道 === '八卦') return { name: source ? `${source}情报员` : '暨中校园树洞', initial: '洞', bg: '#b45309' };
      if (item.渠道 === '趣事') return { name: source || '暨阳市井见闻', initial: '趣', bg: '#0891b2' };
      if (item.渠道 === '朋友圈') return { name: source || '同级好友', initial: '友', bg: '#3c7399' };
      return { name: source || '暨阳校园简讯', initial: '讯', bg: '#475569' };
    };

    const renderMessages = () => {
      if (!panel) return;
      const dlcActive = root.dataset.dlcActive === 'true';
      const resActive = root.dataset.researchActive === 'true';
      if (cultivationChannel) {
        cultivationChannel.hidden = cultivationChannel.disabled = !dlcActive;
        if (!dlcActive && channel.value === cultivationChannel.value) channel.value = '全部';
      }
      if (researchChannel) {
        researchChannel.hidden = researchChannel.disabled = !resActive;
        if (!resActive && channel.value === researchChannel.value) channel.value = '全部';
      }
      syncChannelPills();
      messageList.replaceChildren();
      announcementList.replaceChildren();
      const announcements = campus.有效公告.slice().reverse();
      const visible = campus.动态流.slice().reverse().filter(item => (
        (dlcActive || item.渠道 !== '修士风闻') &&
        (resActive || item.渠道 !== '学术新闻') &&
        (channel.value === '全部' || item.渠道 === channel.value)
      ));
      announcementStatus.textContent = readState || (announcements.length ? '' : '暂无有效公告。');
      announcementStatus.hidden = !announcementStatus.textContent;
      messageStatus.textContent = readState || (visible.length ? '' : '这个分类暂时没有动态。');
      messageStatus.hidden = !messageStatus.textContent;

      const renderPost = (item, target) => {
        const li = doc.createElement('li');
        const profile = getAuthorProfile(item);
        const avatar = doc.createElement('div');
        avatar.className = 'jy-moment-avatar';
        avatar.style.background = profile.bg;
        avatar.textContent = profile.initial;
        avatar.setAttribute('aria-hidden', 'true');
        if (profile.albumPortrait || profile.portrait) {
          const folder = profile.albumPortrait ? 'albums/v1' : 'statusbar/v2/avatars';
          const path = profile.albumPortrait || profile.portrait;
          const image = doc.createElement('img');
          image.alt = profile.name;
          image.loading = 'lazy';
          image.style.objectPosition = 'center top';
          const src = `https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/${folder}/${path}`;
          image.dataset.fallbackQueue = cdnAlternatives(src).slice(1).join('|');
          guardImage(image);
          image.src = src;
          avatar.replaceChildren(image);
        }
        const box = doc.createElement('div');
        box.className = 'jy-moment-box';
        const header = doc.createElement('div');
        header.className = 'jy-feed-top';
        const user = doc.createElement('span');
        user.className = 'jy-moment-user';
        user.textContent = profile.name;
        const tag = doc.createElement('span');
        tag.className = 'jy-feed-tag';
        tag.dataset.channel = item.渠道 || '';
        tag.textContent = item.渠道 || '动态';
        const srcSpan = doc.createElement('span');
        srcSpan.className = 'jy-feed-source';
        srcSpan.textContent = typeof item.来源 === 'string' ? item.来源 : '';
        header.append(user, tag, srcSpan);
        const title = doc.createElement('strong');
        title.className = 'jy-moment-title';
        title.textContent = item.标题;
        const body = doc.createElement('p');
        body.className = 'jy-moment-body';
        body.textContent = item.摘要;
        const footer = doc.createElement('div');
        footer.className = 'jy-moment-footer';
        const meta = doc.createElement('small');
        meta.textContent = [item.日期, item.状态 !== '有效' ? item.状态 : ''].filter(Boolean).join(' · ');
        footer.append(meta);
        if (item.标题) {
          const followBtn = doc.createElement('button');
          followBtn.type = 'button';
          followBtn.className = 'jy-quick-chip jy-quick-chip-subtle';
          followBtn.dataset.action = 'stage-prompt';
          followBtn.dataset.prompt = `顺着论坛动态「${item.标题}」打听一下来龙去脉。`;
          followBtn.textContent = '顺着打听';
          footer.append(followBtn);
        }
        box.append(header, title, body, footer);

        const rawLikes = Array.isArray(item.点赞) ? [...new Set(item.点赞.filter(v => typeof v === 'string').map(v => v.trim()).filter(Boolean))].slice(-6) : [];
        const rawComments = Array.isArray(item.互动) ? item.互动.filter(c => c && typeof c === 'object' && (c.用户 || c.角色) && (c.内容 || c.评论)).slice(-3) : [];
        if (rawLikes.length || rawComments.length) {
          const inter = doc.createElement('div');
          inter.className = 'jy-moment-interactions';
          if (rawLikes.length) {
            const likesRow = doc.createElement('div');
            likesRow.className = 'jy-moment-likes';
            likesRow.textContent = rawLikes.join(', ');
            inter.append(likesRow);
          }
          for (const c of rawComments) {
            const cRow = doc.createElement('div');
            cRow.className = 'jy-moment-comment';
            const cU = doc.createElement('span');
            cU.className = 'jy-comment-user';
            cU.textContent = String(c.用户 || c.角色) + ': ';
            const cT = doc.createElement('span');
            cT.className = 'jy-comment-text';
            cT.textContent = Array.from(String(c.内容 || c.评论)).slice(0, 40).join('');
            cRow.append(cU, cT);
            inter.append(cRow);
          }
          box.append(inter);
        }
        li.append(avatar, box);
        target.append(li);
      };

      announcements.forEach(item => renderPost(item, announcementList));
      visible.forEach(item => renderPost(item, messageList));
    };

    channel?.addEventListener('change', renderMessages);
    renderMessages();

    let campusRead = 0;
    const readCampus = async () => {
      const sequence = ++campusRead;
      try {
        const data = await readStatusFloor(win, statusFloorId(win));
        if (sequence !== campusRead) return;
        if (!data?.stat_data) throw new Error('invalid snapshot');
        campus = normalizeCampus(data.stat_data.校园, date, activityIds);
        syncDlcUiInFrame(root, data.stat_data);
        readState = '';
      } catch (_) {
        if (sequence !== campusRead) return;
        campus = normalizeCampus(null, date, activityIds);
        readState = '暂时无法读取本页动态。';
      }
      renderCalendar();
      renderMessages();
    };
    readCampus();
    panel?.addEventListener('toggle', () => { if (panel.open) readCampus(); });

    // Tab 切换与人物过滤
    const switchTab = tabKey => {
      root.querySelectorAll('[data-tab-target]').forEach(btn => {
        btn.setAttribute('aria-selected', btn.dataset.tabTarget === tabKey ? 'true' : 'false');
      });
      root.querySelectorAll('[data-tab-panel]').forEach(p => {
        const active = p.dataset.tabPanel === tabKey;
        p.dataset.active = active ? 'true' : 'false';
        if (p.tagName === 'DETAILS') p.open = active;
      });
      if (tabKey === 'forum') readCampus();
    };

    const switchPeopleView = view => {
      const grid = root.querySelector('.jy-people');
      if (grid) grid.dataset.view = view;
      root.querySelectorAll('[data-people-filter]').forEach(btn => {
        btn.setAttribute('aria-pressed', btn.dataset.peopleFilter === view ? 'true' : 'false');
      });
      const emptyNotice = root.querySelector('[data-people-empty]');
      if (emptyNotice) {
        const hasPresent = [...root.querySelectorAll('.jy-person')].some(p => !p.hidden && /^(?:true|1|是|在场)$/i.test((p.dataset.present || '').trim()));
        emptyNotice.hidden = !(view === 'present' && !hasPresent);
      }
    };

    root.addEventListener('click', event => {
      const stageBtn = event.target.closest('[data-action="stage-prompt"]');
      if (stageBtn) {
        stagePromptToChat(stageBtn.dataset.prompt || '', root);
        return;
      }

      const chanBtn = event.target.closest('[data-channel-pick]');
      if (chanBtn && channel) {
        channel.value = chanBtn.dataset.channelPick;
        channel.dispatchEvent(new win.Event('change'));
        return;
      }

      const tabBtn = event.target.closest('[data-tab-target]');
      if (tabBtn) return switchTab(tabBtn.dataset.tabTarget);

      const filterBtn = event.target.closest('[data-people-filter]');
      if (filterBtn) return switchPeopleView(filterBtn.dataset.peopleFilter);

      const questFilterBtn = event.target.closest('[data-quest-filter]');
      if (questFilterBtn) {
        const view = questFilterBtn.dataset.questFilter || 'all';
        const qList = root.querySelector('[data-quest-list]');
        if (qList) qList.dataset.questView = view;
        root.querySelectorAll('[data-quest-filter]').forEach(btn => {
          btn.setAttribute('aria-pressed', btn.dataset.questFilter === view ? 'true' : 'false');
        });
        return;
      }

      if (event.target.closest('[data-action="toggle-theme"]')) {
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { hostWin.localStorage.setItem(THEME_KEY, next); } catch (_) {}
        mountedFrames.forEach(r => { if (r.isConnected) syncThemeInFrame(r); });
        syncOverlayTheme();
        try { hostWin.dispatchEvent(new hostWin.CustomEvent(THEME_EVENT)); } catch (_) {}
        return;
      }
      const mapBtn = event.target.closest('[data-action="open-map"]');
      if (mapBtn) {
        const ov = ensureOverlayRoot();
        syncOverlayTheme(root);
        syncCampusBrandInFrame(root, root.dataset.campus || resolveCampus(root));
        syncMapPhase(ov, root.dataset.dlcActive === 'true');
        ov.querySelectorAll('.jy-place > p').forEach(p => { p.hidden = root.dataset.viewpoint === 'story'; });
        syncMapLocation(sceneValue(root.querySelector('.jy-location')));
        openModal(ov.querySelector('.jy-map-modal'), mapBtn, '[data-action="close-map"]');
        return;
      }
      const phoneBtn = event.target.closest('[data-action="open-phone"]');
      if (phoneBtn) {
        const ov = ensureOverlayRoot();
        renderPhoneOverlay(root);
        openModal(ov.querySelector('.jy-phone-modal'), phoneBtn, '[data-action="close-phone"]');
        return;
      }
      const starBtn = event.target.closest('[data-action="open-constellation"]');
      if (starBtn) {
        const ov = ensureOverlayRoot();
        renderConstellationOverlay(root);
        openModal(ov.querySelector('.jy-constellation-modal'), starBtn, '[data-action="close-constellation"]');
        return;
      }
      const tlBtn = event.target.closest('[data-action="open-timeline"]');
      if (tlBtn) {
        const ov = ensureOverlayRoot();
        renderTimelineOverlay(root);
        openModal(ov.querySelector('.jy-timeline-modal'), tlBtn, '[data-action="close-timeline"]');
        return;
      }
      const albumBtn = event.target.closest('[data-action="open-album"]');
      if (albumBtn) {
        const key = albumBtn.dataset.albumKey || '';
        if (key) {
          const ov = ensureOverlayRoot();
          syncOverlayTheme(root);
          renderAlbumOverlay(key);
          openModal(ov.querySelector('.jy-album-modal'), albumBtn, '[data-action="close-album"]');
        }
        return;
      }
      const av = event.target.closest('.jy-avatar');
      if (av && root.contains(av)) {
        const ov = ensureOverlayRoot();
        syncOverlayTheme(root);
        activeAvatarEl = av;
        const name = av.dataset.avatarName || av.getAttribute('alt') || '头像';
        ov.querySelector('.jy-avatar-big').src = av.src;
        ov.querySelector('.jy-avatar-big').alt = name;
        ov.querySelector('.jy-avatar-title').textContent = name;
        ov.querySelector('.jy-avatar-notice').textContent = '图片仅保存在此浏览器，刷新后自动读取。';
        openModal(ov.querySelector('.jy-avatar-modal'), av, '[data-action="close-avatar"]');
      }
    });

    root.addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target.classList.contains('jy-avatar')) {
        event.preventDefault();
        event.target.click();
      }
    });

    const eventOnFn = root.dataset.bookFloor == null && (win.eventOn || hostWin.eventOn);
    if (typeof eventOnFn === 'function') {
      eventOnFn('mag_variable_update_ended', () => {
        win.setTimeout(readCampus, 250);
      });
    }
  }

  // HANDBOOK_BEGIN
  const handbookHTML = "<style>\n  .jy-status {\n    box-sizing: border-box;\n    width: min(740px, calc(100% - 12px));\n    margin: 10px auto;\n    font-family: \"Noto Sans SC\", \"PingFang SC\", \"Microsoft YaHei\", system-ui, sans-serif;\n    font-size: 12.5px;\n    color: var(--c-ink, #1e2a27);\n  }\n  .jy-status [hidden] { display: none !important; }\n  .jy-shell { border: 1px solid rgba(30, 86, 76, 0.16); border-radius: 14px; background: #faf7f0; overflow: hidden; }\n  .jy-person[data-present=\"false\"], .jy-person[data-present=\"False\"], .jy-person[data-present=\"0\"], .jy-person[data-present=\"否\"], .jy-person[data-present=\"不在场\"] { display: none; }\n</style>\n<body>\n<div class=\"jy-status\" data-intimate-scene=\"【MVU.剧情.当前nsfw】\">\n  <div class=\"jy-shell\" aria-label=\"青春校园物语状态栏\">\n    <header class=\"jy-head\">\n      <div class=\"jy-badge\" data-campus-badge aria-hidden=\"true\">暨<br>阳</div>\n      <div class=\"jy-title\">\n        <div class=\"jy-kicker-row\">\n          <span class=\"jy-kicker\" data-campus-kicker>青春校园物语 v3.3 · 当前坐标</span>\n          <span class=\"jy-loc-pill\" data-scene-value>【MVU.世界.所在区域】</span>\n        </div>\n        <div class=\"jy-location\" data-scene-value>【MVU.世界.当前位置】</div>\n      </div>\n      <div class=\"jy-time\">\n        <span class=\"jy-date\" data-scene-value>【MVU.世界.日期】</span>\n        <span class=\"jy-weekday\" data-scene-value>【MVU.世界.星期】</span>\n        <span class=\"jy-period\" data-scene-value>【MVU.世界.时间段】</span>\n      </div>\n      <div class=\"jy-scene-tools\">\n        <button class=\"jy-theme-button\" type=\"button\" data-action=\"toggle-theme\" aria-label=\"夜间模式\" aria-pressed=\"false\" title=\"切换夜间模式\"><span class=\"jy-theme-track\" aria-hidden=\"true\"><span class=\"jy-theme-icon jy-theme-sun\"><svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M19.07 4.93l-1.42 1.42M6.35 17.65l-1.42 1.42\"/></svg></span><span class=\"jy-theme-icon jy-theme-moon\"><svg viewBox=\"0 0 24 24\"><path d=\"M20 15.4A8 8 0 0 1 8.6 4a8 8 0 1 0 11.4 11.4Z\"/></svg></span></span></button>\n        <button class=\"jy-map-button\" type=\"button\" data-action=\"open-map\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z\"/><circle cx=\"12\" cy=\"11\" r=\"2.2\"/></svg><span>地图</span></button>\n        <button class=\"jy-phone-button\" type=\"button\" data-action=\"open-phone\" aria-label=\"打开随身手机\" title=\"随身手机与奇遇抽签\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"6\" y=\"2.5\" width=\"12\" height=\"19\" rx=\"2.5\"/><path d=\"M10 18h4\"/></svg><span>手机</span></button>\n      </div>\n    </header>\n\n    <div class=\"jy-scene-now\">\n      <span class=\"jy-intimate-note\"><span aria-hidden=\"true\">♥</span>亲密场景</span>\n      <span class=\"jy-stage-chip\"><b>阶段</b> <span data-stage-display>待确定</span></span>\n      <span class=\"jy-aura-chip\" data-aura-badge hidden><b>灵潮</b> <span data-aura-badge-text>未启</span></span>\n      <span class=\"jy-acad-chip\" data-acad-badge hidden role=\"button\" tabindex=\"0\" title=\"点击查看学术印鉴录\"><b>学术</b> <span data-acad-badge-text>无名之辈</span></span>\n      <span class=\"jy-weather\" data-weather><b>天气</b> <span data-scene-value>【MVU.世界.天气】</span></span>\n      <span><b>在场</b> <span data-present-names>待确定</span></span>\n      <span data-scene-event hidden><b>本段</b> <span data-event-name>【MVU.剧情.当前事件】</span></span>\n      <span hidden data-campus-source>【MVU.世界.当前校区】</span>\n      <pre hidden data-dlc-source>【MVU.剧情.灵气复苏】</pre>\n      <pre hidden data-cultivation-source>【MVU.主角.修行】</pre>\n      <pre hidden data-research-source>【MVU.主角.科研】</pre>\n    </div>\n\n    <nav class=\"jy-tabs\" role=\"tablist\" aria-label=\"状态栏面板\">\n      <button class=\"jy-tab-btn\" type=\"button\" role=\"tab\" data-tab-target=\"people\" aria-selected=\"true\"><span>在场态势</span><span class=\"jy-tab-count\" data-present-count>0</span></button>\n      <button class=\"jy-tab-btn\" type=\"button\" role=\"tab\" data-tab-target=\"idcard\" aria-selected=\"false\"><span>学生证</span></button>\n      <button class=\"jy-tab-btn\" type=\"button\" role=\"tab\" data-tab-target=\"forum\" aria-selected=\"false\"><span>校园论坛</span></button>\n      <button class=\"jy-tab-btn\" type=\"button\" role=\"tab\" data-tab-target=\"calendar\" aria-selected=\"false\"><span>校历作息</span></button>\n      <button class=\"jy-tab-btn\" type=\"button\" role=\"tab\" data-tab-target=\"quests\" aria-selected=\"false\"><span>风物奇遇</span><span class=\"jy-tab-count\" data-quest-count>4</span></button>\n    </nav>\n\n    <div class=\"jy-panels\">\n      <section class=\"jy-tab-panel\" data-tab-panel=\"people\" data-active=\"true\">\n        <div class=\"jy-people-bar\">\n          <div class=\"jy-mini-tools\" role=\"group\" aria-label=\"关系与纪事快捷工具\">\n            <button class=\"jy-mini-tool-btn\" type=\"button\" data-action=\"open-constellation\" title=\"查看当前舞台关系羁绊星盘\">✦ 羁绊星盘</button>\n            <button class=\"jy-mini-tool-btn\" type=\"button\" data-action=\"open-timeline\" title=\"回溯本段青春纪事时间轴\">◷ 纪事轴</button>\n          </div>\n          <div class=\"jy-filter-pills\" role=\"group\" aria-label=\"人物显示筛选\">\n            <button class=\"jy-filter-pill\" type=\"button\" data-people-filter=\"present\" aria-pressed=\"true\">仅看在场</button>\n            <button class=\"jy-filter-pill\" type=\"button\" data-people-filter=\"all\" aria-pressed=\"false\" data-people-all-btn>全部角色 (7)</button>\n          </div>\n        </div>\n        <div class=\"jy-people\" data-view=\"present\">\n          <div class=\"jy-people-empty\" data-people-empty hidden>当前场景暂无主要角色在场，可切换「全部角色 (7)」查看各自位置与好感。</div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"暨阳中学\" data-tone=\"warm\" data-present=\"【MVU.苏晚棠.是否在场】\" data-intimacy-unlocked=\"【MVU.苏晚棠.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"苏晚棠\" data-avatar-key=\"苏晚棠\" src=\"https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/v2/avatars/xiaoqiang.png\" data-fallback-src=\"https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/statusbar/v2/avatars/xiaoqiang.png\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">苏晚棠</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span><span class=\"jy-immortal-pill\" data-heroine-realm hidden>【MVU.苏晚棠.当前境界】</span><span hidden data-heroine-root>【MVU.苏晚棠.灵根】</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.苏晚棠.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.苏晚棠.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"苏晚棠\" aria-label=\"查看苏晚棠相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.苏晚棠.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.苏晚棠.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.苏晚棠.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.苏晚棠.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.苏晚棠.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.苏晚棠.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.苏晚棠.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.苏晚棠.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"暨阳中学\" data-tone=\"quiet\" data-present=\"【MVU.温书语.是否在场】\" data-intimacy-unlocked=\"【MVU.温书语.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"温书语\" data-avatar-key=\"温书语\" src=\"https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/v2/avatars/shuyu.png\" data-fallback-src=\"https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/statusbar/v2/avatars/shuyu.png\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">温书语</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span><span class=\"jy-immortal-pill\" data-heroine-realm hidden>【MVU.温书语.当前境界】</span><span hidden data-heroine-root>【MVU.温书语.灵根】</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.温书语.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.温书语.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"温书语\" aria-label=\"查看温书语相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.温书语.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.温书语.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.温书语.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.温书语.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.温书语.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.温书语.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.温书语.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.温书语.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"暨阳中学\" data-tone=\"guard\" data-present=\"【MVU.沈若微.是否在场】\" data-intimacy-unlocked=\"【MVU.沈若微.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"沈若微\" data-avatar-key=\"沈若微\" src=\"https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/v2/avatars/youchu.png\" data-fallback-src=\"https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/statusbar/v2/avatars/youchu.png\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">沈若微</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span><span class=\"jy-immortal-pill\" data-heroine-realm hidden>【MVU.沈若微.当前境界】</span><span hidden data-heroine-root>【MVU.沈若微.灵根】</span><span class=\"jy-lock-pill\" data-trust-lock hidden>信任锁&lt;30</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.沈若微.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.沈若微.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"沈若微\" aria-label=\"查看沈若微相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.沈若微.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.沈若微.好感度】;\"></span></div></div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>信任</span><span class=\"jy-num\" data-metric-val=\"trust\">【MVU.沈若微.信任度】</span></div><div class=\"jy-bar\" data-metric=\"trust\"><span class=\"jy-fill\" style=\"--v: 【MVU.沈若微.信任度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.沈若微.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.沈若微.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.沈若微.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.沈若微.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.沈若微.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.沈若微.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"暨阳中学\" data-tone=\"perfect\" data-present=\"【MVU.许念安.是否在场】\" data-intimacy-unlocked=\"【MVU.许念安.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"许念安\" data-avatar-key=\"许念安\" src=\"https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/v2/avatars/nianan.png\" data-fallback-src=\"https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/statusbar/v2/avatars/nianan.png\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">许念安</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span><span class=\"jy-immortal-pill\" data-heroine-realm hidden>【MVU.许念安.当前境界】</span><span hidden data-heroine-root>【MVU.许念安.灵根】</span><span class=\"jy-control-pill\" data-control-warn hidden>紧绷警戒</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.许念安.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.许念安.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"许念安\" aria-label=\"查看许念安相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.许念安.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.许念安.好感度】;\"></span></div></div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>控制/不安</span><span class=\"jy-num\" data-metric-val=\"control\">【MVU.许念安.控制欲】</span></div><div class=\"jy-bar\" data-metric=\"control\"><span class=\"jy-fill\" style=\"--v: 【MVU.许念安.控制欲】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.许念安.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.许念安.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.许念安.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.许念安.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.许念安.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.许念安.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"暨阳中学\" data-tone=\"bright\" data-present=\"【MVU.慕佳芊.是否在场】\" data-intimacy-unlocked=\"【MVU.慕佳芊.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"慕佳芊\" data-avatar-key=\"慕佳芊\" src=\"https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/v2/avatars/jiaqian.png\" data-fallback-src=\"https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/statusbar/v2/avatars/jiaqian.png\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">慕佳芊</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span><span class=\"jy-immortal-pill\" data-heroine-realm hidden>【MVU.慕佳芊.当前境界】</span><span hidden data-heroine-root>【MVU.慕佳芊.灵根】</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.慕佳芊.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.慕佳芊.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"慕佳芊\" aria-label=\"查看慕佳芊相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.慕佳芊.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.慕佳芊.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.慕佳芊.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.慕佳芊.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.慕佳芊.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.慕佳芊.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.慕佳芊.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.慕佳芊.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"暨阳中学\" data-tone=\"silk\" data-present=\"【MVU.陈芷汀.是否在场】\" data-intimacy-unlocked=\"【MVU.陈芷汀.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"陈芷汀\" data-avatar-key=\"陈芷汀\" src=\"https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/v2/avatars/zhiting.png\" data-fallback-src=\"https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/statusbar/v2/avatars/zhiting.png\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">陈芷汀</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span><span class=\"jy-immortal-pill\" data-heroine-realm hidden>【MVU.陈芷汀.当前境界】</span><span hidden data-heroine-root>【MVU.陈芷汀.灵根】</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.陈芷汀.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.陈芷汀.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"陈芷汀\" aria-label=\"查看陈芷汀相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.陈芷汀.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.陈芷汀.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.陈芷汀.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.陈芷汀.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.陈芷汀.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.陈芷汀.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.陈芷汀.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.陈芷汀.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"暨阳中学\" data-tone=\"principal\" data-present=\"【MVU.虞淑婉.是否在场】\" data-intimacy-unlocked=\"【MVU.虞淑婉.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"虞淑婉\" data-avatar-key=\"虞淑婉\" src=\"https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/v1/avatars/shuwan.png\" data-fallback-src=\"https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/statusbar/v1/avatars/shuwan.png\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">虞淑婉</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span><span class=\"jy-immortal-pill\" data-heroine-realm hidden>【MVU.虞淑婉.当前境界】</span><span hidden data-heroine-root>【MVU.虞淑婉.灵根】</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.虞淑婉.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.虞淑婉.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"虞淑婉\" aria-label=\"查看虞淑婉相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.虞淑婉.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.虞淑婉.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.虞淑婉.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.虞淑婉.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.虞淑婉.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.虞淑婉.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.虞淑婉.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.虞淑婉.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-tone=\"immortal\" data-dlc-heroine=\"云清晏\" data-dlc-campus=\"暨阳中学\" hidden data-present=\"【MVU.云清晏.是否在场】\" data-intimacy-unlocked=\"【MVU.云清晏.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"云清晏\" data-avatar-key=\"云清晏\" loading=\"lazy\" src=\"https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/albums/v1/yunqingyan/campus.webp\" data-fallback-src=\"https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/albums/v1/yunqingyan/campus.webp\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">云清晏</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span><span class=\"jy-immortal-pill\" data-yun-realm>【MVU.云清晏.当前境界】</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.云清晏.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.云清晏.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"云清晏\" aria-label=\"查看云清晏相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.云清晏.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.云清晏.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.云清晏.所在位置】</span> · <span data-scene-value>【MVU.云清晏.伤势余韵】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.云清晏.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.云清晏.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.云清晏.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.云清晏.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.云清晏.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-tone=\"azure-sword\" data-dlc-heroine=\"谢昭宁\" data-dlc-campus=\"暨阳中学\" hidden data-present=\"【MVU.谢昭宁.是否在场】\" data-intimacy-unlocked=\"【MVU.谢昭宁.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"谢昭宁\" data-avatar-key=\"谢昭宁\" loading=\"lazy\" src=\"https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/albums/v1/xiezhaoning/campus.webp\" data-fallback-src=\"https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/albums/v1/xiezhaoning/campus.webp\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">谢昭宁</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span><span class=\"jy-immortal-pill\" data-dlc-realm>【MVU.谢昭宁.当前境界】</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.谢昭宁.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.谢昭宁.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"谢昭宁\" aria-label=\"查看谢昭宁相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.谢昭宁.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.谢昭宁.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.谢昭宁.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.谢昭宁.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.谢昭宁.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.谢昭宁.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.谢昭宁.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.谢昭宁.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"guard\" hidden data-present=\"【MVU.梁芷澄.是否在场】\" data-intimacy-unlocked=\"【MVU.梁芷澄.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"梁芷澄\" data-avatar-key=\"梁芷澄\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%233c5778'/><text x='32' y='40' font-size='26' fill='%23f5f8fc' text-anchor='middle' font-family='serif' font-weight='700'>梁</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">梁芷澄</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.梁芷澄.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.梁芷澄.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"梁芷澄\" aria-label=\"查看梁芷澄相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.梁芷澄.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.梁芷澄.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.梁芷澄.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.梁芷澄.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.梁芷澄.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.梁芷澄.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.梁芷澄.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.梁芷澄.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"warm\" hidden data-present=\"【MVU.周嘉欣.是否在场】\" data-intimacy-unlocked=\"【MVU.周嘉欣.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"周嘉欣\" data-avatar-key=\"周嘉欣\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%23d16d3b'/><text x='32' y='40' font-size='26' fill='%23fff8f2' text-anchor='middle' font-family='serif' font-weight='700'>周</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">周嘉欣</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.周嘉欣.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.周嘉欣.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"周嘉欣\" aria-label=\"查看周嘉欣相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.周嘉欣.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.周嘉欣.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.周嘉欣.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.周嘉欣.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.周嘉欣.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.周嘉欣.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.周嘉欣.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.周嘉欣.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"quiet\" hidden data-present=\"【MVU.林清禾.是否在场】\" data-intimacy-unlocked=\"【MVU.林清禾.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"林清禾\" data-avatar-key=\"林清禾\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%232e7060'/><text x='32' y='40' font-size='26' fill='%23f3faf7' text-anchor='middle' font-family='serif' font-weight='700'>林</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">林清禾</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.林清禾.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.林清禾.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"林清禾\" aria-label=\"查看林清禾相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.林清禾.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.林清禾.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.林清禾.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.林清禾.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.林清禾.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.林清禾.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.林清禾.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.林清禾.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"silk\" hidden data-present=\"【MVU.顾以宁.是否在场】\" data-intimacy-unlocked=\"【MVU.顾以宁.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"顾以宁\" data-avatar-key=\"顾以宁\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%236c4f8c'/><text x='32' y='40' font-size='26' fill='%23faf7fc' text-anchor='middle' font-family='serif' font-weight='700'>顾</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">顾以宁</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.顾以宁.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.顾以宁.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"顾以宁\" aria-label=\"查看顾以宁相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.顾以宁.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.顾以宁.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.顾以宁.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.顾以宁.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.顾以宁.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.顾以宁.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.顾以宁.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.顾以宁.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"principal\" hidden data-present=\"【MVU.沈砚秋.是否在场】\" data-intimacy-unlocked=\"【MVU.沈砚秋.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"沈砚秋\" data-avatar-key=\"沈砚秋\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%232e5950'/><text x='32' y='40' font-size='26' fill='%23f6faf8' text-anchor='middle' font-family='serif' font-weight='700'>沈</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">沈砚秋</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.沈砚秋.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.沈砚秋.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"沈砚秋\" aria-label=\"查看沈砚秋相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.沈砚秋.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.沈砚秋.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.沈砚秋.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.沈砚秋.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.沈砚秋.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.沈砚秋.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.沈砚秋.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.沈砚秋.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"cool\" hidden data-present=\"【MVU.伊丽莎白.是否在场】\" data-intimacy-unlocked=\"【MVU.伊丽莎白.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"伊丽莎白\" data-avatar-key=\"伊丽莎白\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%232f6f99'/><text x='32' y='40' font-size='26' fill='%23f4faff' text-anchor='middle' font-family='serif' font-weight='700'>伊</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">伊丽莎白</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.伊丽莎白.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.伊丽莎白.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"伊丽莎白\" aria-label=\"查看伊丽莎白相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.伊丽莎白.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.伊丽莎白.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.伊丽莎白.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.伊丽莎白.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.伊丽莎白.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.伊丽莎白.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.伊丽莎白.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.伊丽莎白.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"guard\" hidden data-present=\"【MVU.叶咏诗.是否在场】\" data-intimacy-unlocked=\"【MVU.叶咏诗.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"叶咏诗\" data-avatar-key=\"叶咏诗\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%235f6478'/><text x='32' y='40' font-size='26' fill='%23f8f8fc' text-anchor='middle' font-family='serif' font-weight='700'>叶</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">叶咏诗</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.叶咏诗.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.叶咏诗.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"叶咏诗\" aria-label=\"查看叶咏诗相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.叶咏诗.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.叶咏诗.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.叶咏诗.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.叶咏诗.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.叶咏诗.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.叶咏诗.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.叶咏诗.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.叶咏诗.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"warm\" hidden data-present=\"【MVU.陆舒然.是否在场】\" data-intimacy-unlocked=\"【MVU.陆舒然.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"陆舒然\" data-avatar-key=\"陆舒然\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%23b56576'/><text x='32' y='40' font-size='26' fill='%23fdf6f8' text-anchor='middle' font-family='serif' font-weight='700'>陆</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">陆舒然</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.陆舒然.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.陆舒然.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"陆舒然\" aria-label=\"查看陆舒然相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.陆舒然.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.陆舒然.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.陆舒然.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.陆舒然.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.陆舒然.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.陆舒然.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.陆舒然.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.陆舒然.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"plum\" hidden data-present=\"【MVU.黎思琪.是否在场】\" data-intimacy-unlocked=\"【MVU.黎思琪.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"黎思琪\" data-avatar-key=\"黎思琪\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%23855d78'/><text x='32' y='40' font-size='26' fill='%23f9f2f7' text-anchor='middle' font-family='serif' font-weight='700'>黎</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">黎思琪</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.黎思琪.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.黎思琪.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"黎思琪\" aria-label=\"查看黎思琪相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.黎思琪.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.黎思琪.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.黎思琪.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.黎思琪.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.黎思琪.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.黎思琪.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.黎思琪.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.黎思琪.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"wine\" hidden data-present=\"【MVU.傅清岚.是否在场】\" data-intimacy-unlocked=\"【MVU.傅清岚.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"傅清岚\" data-avatar-key=\"傅清岚\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%237d2948'/><text x='32' y='40' font-size='26' fill='%23fdf5f8' text-anchor='middle' font-family='serif' font-weight='700'>傅</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">傅清岚</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.傅清岚.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.傅清岚.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"傅清岚\" aria-label=\"查看傅清岚相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.傅清岚.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.傅清岚.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.傅清岚.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.傅清岚.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.傅清岚.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.傅清岚.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.傅清岚.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.傅清岚.内心独白】</div>\n          </div>\n\n          <div class=\"jy-person\" data-campus-heroine=\"香港大学\" data-tone=\"amber\" hidden data-present=\"【MVU.徐苡晴.是否在场】\" data-intimacy-unlocked=\"【MVU.徐苡晴.NSFW】\">\n            <div class=\"jy-person-head\">\n              <img class=\"jy-avatar\" alt=\"徐苡晴\" data-avatar-key=\"徐苡晴\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%23d97b54'/><text x='32' y='40' font-size='26' fill='%23fff8f4' text-anchor='middle' font-family='serif' font-weight='700'>徐</text></svg>\">\n              <div class=\"jy-name-wrap\">\n                <div class=\"jy-name-line\"><div class=\"jy-name\">徐苡晴</div><span class=\"jy-presence-dot\">在场</span><span class=\"jy-unlock-heart\" role=\"img\" aria-label=\"亲密已解锁\" title=\"亲密已解锁\">♥</span></div>\n                <div class=\"jy-meta-line\"><div class=\"jy-stage\">【MVU.徐苡晴.关系阶段】</div><div class=\"jy-mood\" data-scene-value>【MVU.徐苡晴.心情】</div></div>\n              </div>\n              <button class=\"jy-album-button\" type=\"button\" data-action=\"open-album\" data-album-key=\"徐苡晴\" aria-label=\"查看徐苡晴相册\" title=\"查看相册\">▧</button>\n            </div>\n            <div class=\"jy-bar-row\"><div class=\"jy-bar-top\"><span>好感</span><span class=\"jy-num\">【MVU.徐苡晴.好感度】</span></div><div class=\"jy-bar\" data-metric=\"affection\"><span class=\"jy-fill\" style=\"--v: 【MVU.徐苡晴.好感度】;\"></span></div></div>\n            <div class=\"jy-person-offsite-loc\">最近位置：<span data-scene-value>【MVU.徐苡晴.所在位置】</span></div>\n            <div class=\"jy-detail-grid\"><div class=\"jy-detail\"><b>上装</b><span>【MVU.徐苡晴.当前上装】</span></div><div class=\"jy-detail\"><b>下装</b><span>【MVU.徐苡晴.当前下装】</span></div><div class=\"jy-detail jy-detail-wide\"><b>位置</b><span>【MVU.徐苡晴.所在位置】</span></div><div class=\"jy-detail jy-detail-wide\"><b>动作</b><span>【MVU.徐苡晴.动作】</span></div></div>\n            <div class=\"jy-thought\" data-scene-value>【MVU.徐苡晴.内心独白】</div>\n          </div>\n        </div>\n      </section>\n\n      <section class=\"jy-tab-panel\" data-tab-panel=\"idcard\" data-active=\"false\">\n        <div class=\"jy-student-card jy-me\">\n          <div class=\"jy-card-top-decor\">\n            <div class=\"jy-card-school\">\n              <span class=\"jy-card-school-cn\" data-idcard-cn>浙江省暨阳高级中学 · 学生证</span>\n              <span class=\"jy-card-school-en\" data-idcard-en>ZHEJIANG JIYANG SENIOR HIGH SCHOOL · CAMPUS PASS</span>\n            </div>\n            <div class=\"jy-card-barcode\" aria-hidden=\"true\"></div>\n          </div>\n          <div class=\"jy-card-body\">\n            <div class=\"jy-card-photo-box\">\n              <div class=\"jy-card-photo-frame\">\n                <img class=\"jy-avatar jy-me-avatar\" data-avatar-key=\"主角\" data-avatar-name=\"主角\" alt=\"主角\" role=\"button\" tabindex=\"0\" title=\"主角免冠学生照：点击导入本机图片\" src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 74 94' fill='%233a6073'><rect width='74' height='94' fill='%23213e38'/><circle cx='37' cy='36' r='18' fill='%23e0ece8'/><path d='M14 84 c0 -18 12 -28 23 -28 s23 10 23 28 Z' fill='%23e0ece8'/><text x='37' y='90' font-size='8' fill='%2388b0a5' text-anchor='middle' font-family='sans-serif'>一寸免冠照</text></svg>\" data-default-src=\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 74 94' fill='%233a6073'><rect width='74' height='94' fill='%23213e38'/><circle cx='37' cy='36' r='18' fill='%23e0ece8'/><path d='M14 84 c0 -18 12 -28 23 -28 s23 10 23 28 Z' fill='%23e0ece8'/><text x='37' y='90' font-size='8' fill='%2388b0a5' text-anchor='middle' font-family='sans-serif'>一寸免冠照</text></svg>\">\n                 <span class=\"jy-card-photo-stamp\" data-idcard-stamp>教务验讫</span>\n              </div>\n            </div>\n            <div class=\"jy-card-info-table\">\n              <div class=\"jy-card-name-row\">\n                <span class=\"jy-card-name-val\" data-scene-value>【MVU.主角.姓名】</span>\n                <span class=\"jy-me-tag\" data-scene-value>【MVU.主角.性别】</span>\n                <span class=\"jy-me-tag\" data-player-age data-scene-value>【MVU.主角.年龄】</span>\n                <span hidden data-player-birthday>【MVU.主角.出生日期】</span>\n              </div>\n              <div class=\"jy-card-row\"><b>学号</b><span class=\"jy-card-id-num\" data-idcard-uid><span data-scene-value>【MVU.世界.起始年份】</span>020142</span></div>\n              <div class=\"jy-card-row\"><b data-idcard-class-label>班级</b><span><span data-player-class data-scene-value>【MVU.主角.班级】</span><span class=\"jy-me-dot\">·</span><span data-scene-value>【MVU.主角.当前位置】</span></span></div>\n              <div class=\"jy-me-look\" data-scene-value>【MVU.主角.外貌】</div>\n            </div>\n            <details class=\"jy-card-dossier jy-me-more\" open>\n              <summary>档案详录与学籍签章</summary>\n              <div class=\"jy-card-dossier-grid jy-me-grid\">\n                <div><b>性格</b><span data-scene-value>【MVU.主角.性格】</span></div>\n                <div><b>擅长与学业</b><span data-scene-value>【MVU.主角.擅长与学业】</span></div>\n                <div><b>家庭背景</b><span data-scene-value>【MVU.主角.家庭背景】</span></div>\n              </div>\n              <div class=\"jy-card-seal\" data-idcard-seal aria-hidden=\"true\"><span>浙江省暨阳高级中学</span><span class=\"jy-card-seal-star\">★</span><span>教务处学籍专用章</span></div>\n            </details>\n            <div class=\"jy-cultivation-panel\" data-cultivation-panel hidden>\n              <div class=\"jy-cultivation-head\">\n                <span class=\"jy-cultivation-title\">太虚灵枢 · 个人修行录</span>\n                <span class=\"jy-cultivation-stage-pill\" data-cultivation-stage>未启封</span>\n              </div>\n              <div class=\"jy-cultivation-metrics\">\n                <div class=\"jy-cult-tile jy-cult-tile-realm\"><b>当前境界</b><span data-cultivation-realm>未引气（凡躯）</span></div>\n                <div class=\"jy-cult-tile\"><b>灵根资质</b><span data-cultivation-root>未测</span></div>\n                <div class=\"jy-cult-tile\"><b>体质</b><span data-cultivation-physique>未明</span></div>\n                <div class=\"jy-cult-tile\"><b>修行状态</b><span class=\"jy-cult-state-val\" data-cultivation-state data-state-alert=\"false\">平顺</span></div>\n                <div class=\"jy-cult-tile jy-cult-tile-qi\">\n                  <div class=\"jy-cult-qi-row\"><b>灵气感应</b><span class=\"jy-num\" data-cultivation-qi>0</span></div>\n                  <div class=\"jy-cult-qi-bar\" aria-hidden=\"true\"><span class=\"jy-cult-qi-fill\" data-cultivation-qi-fill style=\"--qi: 0;\"></span></div>\n                </div>\n              </div>\n              <div class=\"jy-cultivation-lists\">\n                <div class=\"jy-cult-list-row\"><b>功法与秘术</b><span data-cultivation-arts>暂无</span></div>\n                <div class=\"jy-cult-list-row\"><b>法器与灵物</b><span data-cultivation-artifacts>暂无</span></div>\n              </div>\n            </div>\n          </div>\n        </div>\n      </section>\n\n      <details class=\"jy-readout jy-tab-panel\" data-tab-panel=\"forum\" data-active=\"false\" data-campus-messages>\n        <summary class=\"jy-bento-hidden-summary\">校园论坛</summary>\n        <div class=\"jy-calendar-body\">\n          <section class=\"jy-forum-announcements\" aria-label=\"有效公告\">\n            <p class=\"jy-forum-edition\"><span aria-hidden=\"true\"></span>有效公告</p>\n            <p class=\"jy-page-note\" data-campus-announcement-status role=\"status\"></p>\n            <ul class=\"jy-feed\" data-campus-announcements></ul>\n          </section>\n          <div class=\"jy-page-toolbar jy-forum-toolbar\">\n            <p class=\"jy-forum-edition\"><span aria-hidden=\"true\"></span>校园动态</p>\n            <label>栏目 <select data-campus-channel><option>全部</option><option>趣事</option><option>八卦</option><option>朋友圈</option><option>公告</option><option>班群</option><option data-cultivation-channel hidden disabled>修士风闻</option><option data-research-channel hidden disabled>学术新闻</option></select></label>\n          </div>\n          <div class=\"jy-channel-pills\" data-channel-pills role=\"group\" aria-label=\"动态栏目快筛\"></div>\n          <p class=\"jy-page-note\" data-campus-status role=\"status\"></p>\n          <ul class=\"jy-feed\" data-campus-list></ul>\n        </div>\n      </details>\n\n      <details class=\"jy-readout jy-calendar jy-tab-panel\" data-tab-panel=\"calendar\" data-active=\"false\">\n        <summary class=\"jy-bento-hidden-summary\">校历与作息</summary>\n        <div class=\"jy-calendar-body\">\n          <p data-schedule>普通上课日有早自习、上午课、午休、下午课与晚自习。周末、假期和临时活动以通知为准。</p>\n          <span hidden data-start-year>【MVU.世界.起始年份】</span>\n          <span hidden data-academic>【MVU.剧情.学期】</span>\n          <div class=\"jy-page-toolbar\">\n            <label>学期 <select data-period-select aria-label=\"查阅学期\"></select></label>\n            <p class=\"jy-page-note\" data-calendar-context></p>\n          </div>\n          <ul class=\"jy-calendar-list\" data-calendar-events></ul>\n          <p class=\"jy-page-note jy-calendar-foot\">日期为预计窗口，以正式通知为准；点「切入」可将行动草稿填入输入框。</p>\n        </div>\n      </details>\n\n      <section class=\"jy-tab-panel\" data-tab-panel=\"quests\" data-active=\"false\">\n        <div class=\"jy-quest-head\">\n          <p class=\"jy-page-note\" data-quest-intro>当前舞台可自由触发的人物暗线、城市支线与夜色探索，点击即可将行动草稿填入输入框（不会自动发送）。</p>\n          <div class=\"jy-quest-toolbar\" data-quest-filters role=\"group\" aria-label=\"奇遇类型筛选\">\n            <button type=\"button\" class=\"jy-quest-pill\" data-quest-filter=\"all\" aria-pressed=\"true\">全部线索</button>\n            <button type=\"button\" class=\"jy-quest-pill\" data-quest-filter=\"story\" aria-pressed=\"false\">人物与风物</button>\n            <button type=\"button\" class=\"jy-quest-pill jy-quest-pill-night\" data-quest-filter=\"night\" aria-pressed=\"false\">夜色暗涌 ♥</button>\n          </div>\n        </div>\n        <div class=\"jy-quest-grid\" data-quest-list data-quest-view=\"all\"></div>\n      </section>\n    </div>\n\n    <div class=\"jy-draft-toast\" data-draft-toast role=\"status\" aria-live=\"polite\" hidden></div>\n\n    <div class=\"jy-foot\">\n      <span data-campus-foot-left>浣江边的风还在走廊尽头</span>\n      <span data-campus-foot-right>CAMPUS LIFE · Jiyang High</span>\n    </div>\n  </div>\n</div>\n</body>\n";
  // HANDBOOK_END
  const slates = new Map();
  const preference = (key, fallback) => {
    try { return hostWin.localStorage.getItem('jy-cinema:' + key) || fallback; }
    catch (_) { return fallback; }
  };
  function closeBook(source) {
    const panel = source.querySelector('#jy-floor-panel');
    if (!panel) return;
    const current = panel.querySelector('.jy-status');
    if (current) {
      source.dataset.lastPage = current.dataset.page || 'people';
      mountedFrames.delete(current);
    }
    panel.replaceChildren();
    panel.hidden = true;
    source.querySelector('.jy-slate-toggle').setAttribute('aria-expanded','false');
    source.querySelector('[data-toggle-text]').textContent = '展开';
  }
  function fillBook(doc, panel, stat) {
    // Only the static build-time template is parsed as HTML.
    const template = doc.createElement('template');
    template.innerHTML = handbookHTML;
    const bind = raw => raw.replace(/【MVU\.([^】]+)】/g, (_, key) => {
      const v = key.split('.').reduce((obj, field) => obj?.[field], stat);
      return v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    });
    for (const el of template.content.querySelectorAll('*')) {
      for (const attr of el.attributes) {
        if (!attr.value.includes('【MVU.')) continue;
        if (attr.name === 'style') attr.value = bind(attr.value).replace(/[^0-9.%:a-z-]/gi,'');
        else if (attr.name.startsWith('data-')) attr.value = bind(attr.value);
      }
      for (const node of el.childNodes) if (node.nodeType === 3) node.data = bind(node.data);
    }
    panel.replaceChildren(template.content);
    return panel.querySelector('.jy-status');
  }
  function openBook(source, win, id, stat) {
    const doc = source.ownerDocument;
    const panel = source.querySelector('#jy-floor-panel');
    closeBook(source);
    const root = fillBook(doc, panel, stat);
    panel.hidden = false;
    source.querySelector('.jy-slate-toggle').setAttribute('aria-expanded','true');
    source.querySelector('[data-toggle-text]').textContent = '收起';
    const full = preference('view','story') === 'all';
    root.dataset.viewpoint = full ? 'all' : 'story';
    root.dataset.bookFloor = id;
    const style = doc.createElement('style');
    style.textContent = `
      #jy-floor-panel{overflow-wrap:anywhere}
      .jy-status{width:100%!important;margin:0!important;font-size:14px!important;--book:#216553}
      .jy-status[data-campus="香港大学"]{--book:#64518a}
      .jy-status[data-theme="dark"]{--book:#accdbf}
      .jy-status .jy-shell{border:0!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important}
      .book-nav,.book-prefs{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 14px}
      .book-nav button,.book-prefs select,[data-settings],[data-close]{font:inherit;border:0;background:transparent;color:inherit;cursor:pointer;min-height:44px;padding:0 6px}
      .jy-status [data-close]{display:block;margin:auto;width:100%;color:var(--book);border-top:1px solid #8884}
      .jy-status [data-settings]{font-size:13px}
      .book-nav{padding:0 8px;flex-wrap:nowrap;border-bottom:1px solid #8884}
      .book-nav button{flex:1;white-space:nowrap}
      .book-nav [aria-pressed=true]{color:var(--book);box-shadow:inset 0 -3px var(--book);font-weight:700}
      .book-prefs{font-size:13px;border-bottom:1px solid #8884}
      .book-prefs select{border:1px solid #8885;border-radius:6px}
      .book-prefs label{display:flex;align-items:center;gap:4px;min-height:40px}
      ${publicationCSS}
      ${researchShowcaseCSS}
      .book-growth{padding:14px 16px;line-height:2;font-size:15px;border-bottom:1px solid #8884}
      .book-now img{display:block;width:100%;aspect-ratio:2.5;object-fit:cover;border-radius:8px;margin-bottom:12px}
      .book-now strong{display:block;font:600 20px/1.6 "Songti SC",serif;margin-bottom:8px}
      .book-now button{display:block;width:100%;border:0;border-block-start:1px solid #8884;cursor:pointer;background:transparent;color:inherit;text-align:left;min-height:48px;padding:10px 0;font:inherit}
      .book-now button b{color:var(--book);margin-right:12px}
      .jy-status[data-page=now] [data-tab-panel=people]{display:none!important}
      .book-growth:empty,.jy-status .jy-tabs,.jy-status .jy-foot,.jy-status .jy-scene-tools .jy-map-button{display:none!important}
      .jy-status .jy-head{padding:4px 12px!important}
      .jy-status .jy-head :is(.jy-time,.jy-location,.jy-badge),.jy-status .jy-scene-now :is(.jy-weather,span:has(>[data-present-names])){display:none!important}
      .jy-status .jy-scene-tools{flex-wrap:wrap}
      .jy-status .jy-scene-now:not(:has(> :is(.jy-aura-chip,.jy-acad-chip,[data-scene-event]):not([hidden]))){padding-block:0;border:0}
      @media(max-width:480px){
        .jy-status .jy-head{gap:0}
        .jy-status .jy-title{display:none}
        .jy-status .jy-scene-tools{width:100%;justify-content:space-between}
        .book-nav{gap:0;padding:0}
        .book-nav button{padding:0 2px;min-width:0}
      }
      .jy-status .jy-person{box-shadow:none!important;border-radius:7px!important}
      .jy-status .jy-tab-panel[data-active=false]{display:none!important}
      .jy-status[data-viewpoint=story] :is(.jy-bar-row,.jy-thought,.jy-unlock-heart,.jy-stage,.jy-person-offsite-loc,.jy-breakthrough-chip,.jy-mood,.jy-intimate-note,[data-action=open-constellation],[data-people-filter],.jy-quest-pill,.jy-quest-grid,.jy-stage-chip){display:none!important}
      .jy-status[data-viewpoint=story] .jy-person:not([data-present=true]){display:none!important}
      .jy-status [hidden]{display:none!important}
      button:focus-visible{outline:2px solid #b67a35}
      @media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
    `;
    const header = doc.createElement('div');
    header.innerHTML = `<button type="button" data-settings>阅读设置</button><button type="button" data-close>收起状态栏 ⌃</button>
      <div class="book-prefs" hidden>
        <select aria-label="信息可见度" data-key="view"><option value="story">沉浸视角</option><option value="all">全知视角</option></select>
        <small data-dialogue-status style="flex-basis:100%" role="status"></small>
        <select aria-label="阅读模式" data-key="reading"><option value="cinema">电影模式 · 气泡</option><option value="simple">简洁模式 · 无框</option><option value="raw">原文模式</option></select>
        <label><input type="checkbox" data-key="photo">场景图</label><label><input type="checkbox" data-key="avatar">头像</label><label><input type="checkbox" data-key="motion">动效</label>
      </div>
      <nav class="book-nav"><button data-to="now">此刻</button><button data-to="people">人物</button><button data-to="forum">校园</button><button data-to="map">地图</button><button data-to="idcard">我的</button></nav>
      <nav class="book-nav" data-life hidden><button data-to="forum">动态</button><button data-to="calendar">校历</button><button data-to="quests">奇遇</button></nav>`;
    root.querySelector('.jy-head').after(header);
    const settings = header.querySelector('[data-settings]');
    root.querySelector('.jy-scene-tools').append(settings);
    const collapse = header.querySelector('[data-close]');
    root.append(collapse);
    const prefs = header.querySelector('.book-prefs');
    function showDialogueStatus() {
      const status = prefs.querySelector('[data-dialogue-status]');
      if (!hostWin.__jyDialogue) {
        status.textContent = '未检测到「正文对白」脚本，请检查酒馆助手的角色脚本。';
        return;
      }
      const message = win.frameElement?.closest('.mes');
      const count = message?.querySelectorAll('.mes_text [data-jy-dialogue-row]').length;
      status.textContent = '正文对白已加载' + (count == null ? '' : count ? ' · 本楼识别 ' + count + ' 句' : ' · 本楼未识别到带姓名的对白');
    }
    settings.onclick = () => {
      prefs.hidden = !prefs.hidden;
      if (!prefs.hidden) showDialogueStatus();
    };
    collapse.onclick = () => {
      closeBook(source);
      source.querySelector('.jy-slate-toggle').focus();
    };
    root.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !prefs.hidden) {
        prefs.hidden = true;
        settings.focus();
      } else if (e.key === 'Escape') collapse.click();
    });
    for (const control of prefs.querySelectorAll('[data-key]')) {
      const key = control.dataset.key;
      if (control.type === 'checkbox') control.checked = preference(key,'yes') === 'yes';
      else control.value = preference(key,control.value);
      control.onchange = () => {
        try { hostWin.localStorage.setItem('jy-cinema:' + key, control.type === 'checkbox' ? (control.checked?'yes':'no') : control.value); } catch (_) { return; }
        hostWin.dispatchEvent(new hostWin.CustomEvent('jy-reading-changed'));
        if (key === 'view') openBook(source,win,id,stat);
      };
    }
    const player = stat.主角 || {};
    const growth = doc.createElement('div');
    growth.className = 'book-growth';
    root.querySelector('[data-tab-panel=idcard]').prepend(growth);
    const line = text => { const div = doc.createElement('div'); div.textContent = text; growth.append(div); };
    if (player.技能) line('技能　' + (Object.entries(player.技能).map(([k,v])=>k+' · '+v).join('　') || '尚无记录'));
    if (player.钱包) {
      let prior;
      try { if (id > 0) prior = readStatusFloor(win,id-1)?.stat_data?.主角?.钱包; } catch (_) {}
      for (const key of ['人民币','港币','美元']) {
        const value = player.钱包[key];
        if (!Number.isFinite(value)) continue;
        const diff = value - prior?.[key];
        line('现金 · ' + key + '　' + value.toFixed(2) + (diff ? '　'+(diff>0?'+':'')+diff.toFixed(2) : ''));
      }
    }
    const totalAssets = formatTotalAssets(player);
    if(stat.世界?.当前校区==='香港大学' && player.科研?.已开启){
      const acadHost = doc.createElement('div');
      acadHost.className = 'jy-acad-host';
      acadHost.innerHTML = renderResearchShowcase(player.科研, { showOpenBtn: true });
      acadHost.querySelector('[data-action="open-research-desk"]')?.addEventListener('click', () => {
        hostWin.dispatchEvent(new hostWin.CustomEvent('jy-open-research-desk'));
      });
      const idPanel = root.querySelector('[data-tab-panel=idcard]');
      const studentCard = idPanel.querySelector('.jy-student-card');
      if (studentCard) idPanel.insertBefore(acadHost, studentCard);
      else growth.after(acadHost);
    }
    if (totalAssets && (stat.世界?.当前校区==='香港大学' || player.投资)) {
      const a = player.投资;
      if (a) line('投资市值（港元）　' + a.市值.toFixed(2) + '　累计盈亏　' + a.总盈亏.toFixed(2) + '　' + returnRate(a.总盈亏,performanceBasis(a).total));
      line('总资产　' + totalAssets);
      if (a?.提示) line(a.提示);
    }
    // Keep the original message window for all scoped reads.
    mount(root,win);
    panel.append(style);
    if (!full) {
      header.querySelector('[data-to=quests]').hidden = true;
      root.querySelector('[data-people-empty]').textContent = '暂无主要角色在场';
    }
    const now = doc.createElement('section');
    now.className = 'book-growth book-now';
    const photo = win.frameElement?.closest('.mes')?.querySelector('[data-jy-scene] img');
    if (photo?.naturalWidth && preference('photo','yes') === 'yes' && preference('reading','cinema') === 'cinema') {
      const still = doc.createElement('img');
      still.alt = stat.世界.当前位置 || '';
      still.onerror = () => still.remove();
      still.src = photo.currentSrc || photo.src;
      now.append(still);
    }
    const summary = doc.createElement('strong');
    summary.textContent = [stat.剧情?.当前事件,stat.剧情?.校园活动].filter(v=>v && v!=='无').join(' · ') || '校园日常';
    now.append(summary);
    for (const item of (stat.校园?.有效公告 || []).slice(-3)) {
      const headline = doc.createElement('div');
      headline.textContent = '公告　' + item.标题;
      now.append(headline);
    }
    for (const card of root.querySelectorAll('.jy-person[data-present=true]:not([hidden])')) {
      const name = card.querySelector('.jy-name')?.textContent.trim();
      if (!name || !stat[name]) continue;
      const row = doc.createElement('button');
      const label = doc.createElement('b');
      label.textContent = name;
      row.append(label, stat[name].动作 || '在场', '　›');
      row.onclick = () => {
        visit('people');
        card.scrollIntoView?.({block:'nearest'});
        card.querySelector('button')?.focus({preventScroll:true});
      };
      now.append(row);
    }
    root.querySelector('.jy-panels').prepend(now);
    function visit(page) {
      if (page === 'map') { root.querySelector('[data-action=open-map]').click(); return; }
      const campus = ['forum','calendar','quests'].includes(page);
      header.querySelector('[data-life]').hidden = !campus;
      for (const b of header.querySelectorAll('[data-to]')) b.setAttribute('aria-pressed',String(b.dataset.to === (campus && !b.closest('[data-life]') ? 'forum' : page)));
      root.dataset.page = page;
      now.hidden = page !== 'now';
      root.querySelector('[data-tab-target="'+(page==='now'?'people':page)+'"]').click();
      root.querySelector('[data-people-filter="present"]').click();
    }
    header.querySelectorAll('[data-to]').forEach(b=>{b.onclick=()=>visit(b.dataset.to);});
    const last = source.dataset.lastPage;
    visit(last && (full || last !== 'quests') ? last : 'people');
  }
  function slate(root, win) {
    if (slates.has(root) || !root.querySelector('.jy-slate-toggle')) return;
    const id = statusFloorId(win);
    if (!Number.isInteger(id)) {
      root.querySelector('small').textContent = '正在等待楼层数据';
      root.querySelector('button').onclick = () => slate(root,win);
      return;
    }
    const chat = getChatId();
    const button = root.querySelector('button');
    let stamp = 0;
    let pending = false;
    async function refresh(open = false, updatePanel = false) {
      if (open) pending = true;
      const token = ++stamp;
      if (chat !== getChatId() || !root.isConnected) return;
      try {
        const stat = (await readStatusFloor(win,id))?.stat_data;
        if (token !== stamp || chat !== getChatId() || !root.isConnected) return;
        if (!stat?.世界) throw Error();
        const world = stat.世界;
        root.dataset.hk = String(world.当前校区 === '香港大学');
        root.dataset.night = String(readTheme() === 'dark');
        root.querySelector('small').textContent = [world.日期,world.星期,world.时间段,world.天气].filter(Boolean).join(' · ');
        root.querySelector('b').textContent = world.当前位置 || '场景待定';
        const slateAcad = button.querySelector('[data-slate-acad]');
        if (slateAcad) {
          if (world.当前校区 === '香港大学' && stat.主角?.科研?.已开启 === true) {
            const rInfo = academicRealm(stat.主角.科研);
            slateAcad.hidden = false;
            slateAcad.dataset.acadTier = String(rInfo.current.tier);
            slateAcad.textContent = `${rInfo.current.roman} · ${rInfo.current.name}`;
          } else {
            slateAcad.hidden = true;
            delete slateAcad.dataset.acadTier;
            slateAcad.textContent = '';
          }
        }
        button.querySelector('[data-present-names]').textContent = Object.keys(CHAR_THRESHOLDS).filter(k=>stat[k]?.是否在场 === true && (!['云清晏','谢昭宁'].includes(k) || (world.当前校区 !== '香港大学' && stat.剧情?.灵气复苏?.已开启 === true))).join('、');
        if (pending || (updatePanel && button.getAttribute('aria-expanded') === 'true')) {
          openBook(root,win,id,stat);
          pending = false;
        }
      } catch (err) {
        if (token !== stamp || chat !== getChatId() || !root.isConnected) return;
        root.querySelector('small').textContent = '本楼场记暂不可用，点击重试';
        if (pending) { pending = false; closeBook(root); console.warn('[校园手册]',err); }
      }
    }
    slates.set(root, refresh);
    button.onclick = () => {
      if (button.getAttribute('aria-expanded') === 'true' || pending) {
        pending = false;
        ++stamp;
        closeBook(root);
      } else refresh(true);
    };
    win.addEventListener('pagehide', () => {
      slates.delete(root);
      closeBook(root);
    }, {once:true});
    if (typeof win.eventOn === 'function') {
      win.eventOn('mag_variable_update_ended', () => win.setTimeout(() => refresh(false,true),250));
    }
    refresh();
  }
  function openLatest() {
    const last = [...slates.keys()].filter(r=>r.isConnected && r.ownerDocument.defaultView).sort((a,b)=>statusFloorId(b.ownerDocument.defaultView)-statusFloorId(a.ownerDocument.defaultView))[0];
    if (last) {
      last.ownerDocument.defaultView.frameElement?.scrollIntoView?.({block:'start'});
      if (last.querySelector('.jy-slate-toggle').getAttribute('aria-expanded') !== 'true') slates.get(last)(true);
    }
  }

  function scanHostIframes() {
    for (const root of slates.keys()) {
      if (!root.isConnected || !root.ownerDocument.defaultView) {
        closeBook(root);
        slates.delete(root);
      }
    }
    mountedFrames.forEach(r => { if (!r.isConnected) mountedFrames.delete(r); });
    hostDoc.querySelectorAll('.jy-status').forEach(root => mount(root, hostWin));
    hostDoc.querySelectorAll('iframe').forEach(frame => {
      try {
        const fWin = frame.contentWindow;
        const fDoc = frame.contentDocument || fWin?.document;
        if (fDoc) fDoc.querySelectorAll('.jy-slate').forEach(root => slate(root,fWin));
        if (fDoc) fDoc.querySelectorAll('.jy-status').forEach(root => mount(root, fWin));
      } catch (_) {}
    });
  }

  const onAvatarChanged = () => {
    mountedFrames.forEach(root => { if (root.isConnected) applyStoredAvatarsInFrame(root); });
  };
  const getChatId = () => hostWin.SillyTavern?.getContext?.()?.getCurrentChatId?.();
  const onDlcChanged = event => {
    const { chatId, messageId } = event.detail || {};
    if (!Number.isInteger(messageId) || chatId !== getChatId()) return;
    mountedFrames.forEach(async root => {
      const win = root.ownerDocument.defaultView;
      if (!root.isConnected || statusFloorId(win) !== messageId) return;
      try {
        const data = await readStatusFloor(win, messageId);
        if (data?.stat_data && root.isConnected && chatId === getChatId() && statusFloorId(win) === messageId) {
          syncDlcUiInFrame(root, data.stat_data);
          if (overlayRoot?.querySelector('.jy-map-modal')?.dataset.open === 'true' && root.contains(activeReturnFocus)) {
            syncMapPhase(overlayRoot, root.dataset.dlcActive === 'true');
            ov.querySelectorAll('.jy-place > p').forEach(p => { p.hidden = root.dataset.viewpoint === 'story'; });
        syncMapLocation(sceneValue(root.querySelector('.jy-location')));
          }
          root.querySelector('[data-campus-channel]')?.dispatchEvent(new win.Event('change'));
        }
      } catch (_) {}
    });
  };
  const onThemeStorage = () => {
    syncHostTheme();
    mountedFrames.forEach(root => { if (root.isConnected) syncThemeInFrame(root); });
    syncOverlayTheme();
  };
  function openCharacter(name) {
    if (!name) return;
    if (ALBUMS[name]) {
      const ov = ensureOverlayRoot();
      syncOverlayTheme();
      renderAlbumOverlay(name);
      openModal(ov.querySelector('.jy-album-modal'), null, '[data-action="close-album"]');
    }
  }
  const onOpenCharacterAlbum = event => {
    const name = event?.detail?.name;
    if (name) openCharacter(name);
  };

  hostWin.addEventListener(AVATAR_EVENT, onAvatarChanged);
  hostWin.addEventListener(DLC_EVENT, onDlcChanged);
  hostWin.addEventListener('jy-open-character-album', onOpenCharacterAlbum);
  function onStorage(event) {
    if (event.key === null || event.key?.startsWith(STORAGE_PREFIX)) onAvatarChanged();
    if (event.key === null || event.key === THEME_KEY) onThemeStorage();
  }
  const refreshSlates = () => slates.forEach(refresh => refresh());
  hostWin.addEventListener('storage', onStorage);
  const refreshWallet = e => slates.forEach((refresh,root)=>{
    if(statusFloorId(root.ownerDocument.defaultView)===e.detail) refresh(false,true);
  });
  hostWin.addEventListener('jy-wallet-changed',refreshWallet);
  hostWin.addEventListener('jy-research-changed',refreshWallet);
  hostWin.addEventListener(THEME_EVENT, refreshSlates);
  hostWin.addEventListener(DLC_EVENT, refreshSlates);
  window.addEventListener('pagehide', destroy);

  function destroy() {
    for (const root of slates.keys()) closeBook(root);
    slates.clear();
    window.removeEventListener('pagehide',destroy);
    hostWin.removeEventListener('storage',onStorage);
    hostWin.removeEventListener(THEME_EVENT,refreshSlates);
    hostWin.removeEventListener('jy-wallet-changed',refreshWallet);
    hostWin.removeEventListener('jy-research-changed',refreshWallet);
    hostWin.removeEventListener(DLC_EVENT,refreshSlates);
    hostWin.removeEventListener(AVATAR_EVENT, onAvatarChanged);
    hostWin.removeEventListener(DLC_EVENT, onDlcChanged);
    hostWin.removeEventListener('jy-open-character-album', onOpenCharacterAlbum);
    mountedFrames.clear();
    overlayRoot?.remove();
    overlayRoot = null;
    hostDoc.getElementById('jy-status-overlay-style')?.remove();
    if (hostWin[ENGINE_KEY]?.destroy === destroy) delete hostWin[ENGINE_KEY];
  }

  hostWin[ENGINE_KEY] = { mount, slate, openLatest, scan: scanHostIframes, openCharacter, destroy, version: 1 };
  try { hostWin.dispatchEvent(new hostWin.CustomEvent(READY_EVENT)); } catch (_) {}
  scanHostIframes();
  hydrateAvatarsFromIdb();
})();
