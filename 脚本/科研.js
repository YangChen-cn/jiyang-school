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
