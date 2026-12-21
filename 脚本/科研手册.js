let researchDesk;
function closeResearch(){
  researchDesk?.remove();
  researchDesk=null;
}
function openResearch(){
  const live=readLiveStatData(),ctx=()=>appWindow.SillyTavern.getContext();
  if(!live.chatId||live.stat?.世界?.当前校区!=='香港大学'||!live.stat.主角) return warn('请先完成港大开局。');
  closeResearch();
  const isDark=()=>{
    try{
      if(doc.documentElement?.dataset?.jyTheme==='dark') return true;
      return appWindow.localStorage?.getItem('jy-status-theme')==='dark'||appWindow.localStorage?.getItem('jy-status-theme-v1')==='dark';
    }catch(_){return false;}
  };
  const modal=researchDesk=doc.createElement('dialog');
  modal.id='jy-research';
  modal.setAttribute('aria-label','港大科研手册');
  modal.style.cssText='width:min(940px,96vw);max-width:96vw;max-height:92dvh;padding:0;border:0;border-radius:16px;background:transparent;overflow:auto;box-shadow:0 20px 80px rgba(0,12,24,.48)';
  doc.body.append(modal);
  const host=modal.appendChild(doc.createElement('div'));
  const ui=host.attachShadow({mode:'open'});
  const get=s=>ui.querySelector(s),copy=x=>JSON.parse(JSON.stringify(x));
  const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const swipe=ctx().chat?.[live.floorId]?.swipe_id,date=live.stat.世界.日期;
  const schools=[
    {name:'电子电气工程 · EEE',url:'https://gradsch.hku.hk/sites/default/files/content/2_news_and_events/srp2026/potential_mentors/SRP26_Potential_Mentors_Engineering_260114.pdf',rows:[
      ['Cheng Chen','医疗 AI、医学图像分析、医疗多模态大模型与智能体'],
      ['Wallace Choy','光电材料与器件、太阳能电池、LED、光电探测'],
      ['Hongyang Du','大语言模型、AI 基础设施、计算机与通信网络'],
      ['Edmund Yin Mun Lam','计算成像、图像分析'],
      ['Xihui Liu','计算机视觉、深度学习、生成式与多模态 AI'],
      ['Edith Cheuk Han Ngai','边缘智能、大模型及 AI 应用、智慧健康'],
      ['Evan Yifan Peng','计算成像与显示、计算机图形学、VR/AR/MR'],
      ['Yi Wang','电力与能源系统'],
      ['Chao Xiang','硅光子、半导体激光器、光子集成电路'],
      ['Yanchao Yang','具身智能、机器人、深度学习'],
      ['Yuhao Zhang','电力电子、半导体器件'],
      ['Xiaojuan Qi','多模态大模型、世界模型、以数据为中心的 AI、具身智能、智能体系统']
    ]},
    {name:'计算与数据科学 · CDS',url:'https://gradsch.hku.hk/sites/default/files/content/2_news_and_events/srp2026/potential_mentors/SRP26_Potential_Mentors_SCDS_260203.pdf',rows:[
      ['Lequan Yu','医疗 AI、多模态学习、医学大模型与智能体'],
      ['Bruno Oliveira','计算机科学基础'],
      ['Chao Huang','大语言模型与智能体'],
      ['Zhiyi Huang','理论计算机科学、算法博弈论、学习理论'],
      ['Kai Han','计算机视觉、机器学习、空间智能、世界模型、开放世界学习'],
      ['Hengshuang Zhao','计算机视觉、多模态与空间智能、生成式与具身 AI'],
      ['Yiming Qiu','计算机系统与网络'],
      ['Zhenqin Wu','计算生物学、空间组学'],
      ['Chenshu Wu','物联网、泛在计算、智能感知、AI 系统'],
      ['Qi Zhao','量子计算与量子信息'],
      ['Liangqiong Qu','医疗 AI、可信 AI、扩散与基础模型'],
      ['Alfred W.F. Chong','精算、量化风险管理、金融数学、风险分担与资源配置'],
      ['Jin-Hong Du','统计学、因果推断、统计基因组学'],
      ['Guodong Li','高维统计、时间序列分析'],
      ['Tim Boonen','精算学、保险经济学、风险分担'],
      ['Michael Boyuan Zhu','量化风险管理、精算与保险经济'],
      ['Yu Gu','生存分析、半参数模型、统计机器学习'],
      ['Dora Y Zhang','统计遗传学、生物统计与生物医学研究'],
      ['Yi Chen','网络安全'],
      ['Ka Ho Chow','可信与负责任 AI、网络安全、区块链'],
      ['Heming Cui','AI 系统、区块链系统'],
      ['Ruibang Luo','生物信息学、计算生物学'],
      ['Chuan Wu','分布式机器学习系统'],
      ['Tao Yu','大语言模型、智能体、自然语言处理'],
      ['Michael Minyi Zhang','贝叶斯方法与机器学习'],
      ['Ping Luo','生成式 AI 与具身智能']
    ]},
    {name:'人文社科与经管法 · 跨学科',url:'',rows:[
      ['沈砚秋博士','现当代文学、港漂叙事、档案文本细读与跨地域文化批评'],
      ['陆佑堂法政模拟法庭研究组','普通法判例追踪、跨境商事仲裁、宪政与模拟法庭辩论'],
      ['港岛城市空间与建筑田野组','西环唐楼更新、坡道动线测绘、旧区口述史与影像档案'],
      ['经管量化与大湾区经济研究组','港深跨境消费、高频交易成本回测、港美股事件研究与产业政策']
    ]}
  ];
  let original=copy(live.stat.主角.科研||{}),book=researchStats(original),busy=false,page='mentors',school=0;
  const drafts=new Map();
  const css=`
    ${publicationCSS}
    ${researchShowcaseCSS}
    :host{
      display:block;
      font:14.5px/1.6 system-ui,-apple-system,"PingFang SC",sans-serif;
      padding:clamp(14px,3vw,24px);
      background:#f6f4ee;
      color:#1a3632;
      --deep:#145248;
      --surface:#fffdf8;
      --line:#d8ddd6;
      --muted:#4c6862;
      --warn:#9d3719;
    }
    :host([data-theme="dark"]){
      background:#151822;
      color:#eaeef3;
      --deep:#75cdb8;
      --surface:#1e2330;
      --line:#31394a;
      --muted:#a6b3c6;
      --warn:#f5a287;
    }
    *{box-sizing:border-box}
    header,nav,footer{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    header{justify-content:space-between;padding-bottom:10px;border-bottom:1px solid var(--line)}
    nav,footer{margin:12px 0}
    h2,h3,p{margin:5px 0}
    h2{font:700 22px/1.35 "Songti SC","Noto Serif SC",Georgia,serif}
    h3{font:650 15.5px/1.4 "Songti SC","Noto Serif SC",Georgia,serif}
    .jy-rd-realm-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;background:color-mix(in srgb,var(--deep) 14%,transparent);color:var(--deep);border:1px solid color-mix(in srgb,var(--deep) 35%,transparent)}
    .jy-rd-head-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    button,input,textarea,select{font:inherit;color:inherit;border:1px solid var(--line);background:var(--surface);border-radius:9px;padding:8px 12px;min-height:42px}
    button,summary,select{cursor:pointer}
    button:hover{border-color:var(--deep)}
    button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:2px solid var(--deep);outline-offset:1px}
    button[aria-pressed=true],.primary{color:#fff;background:#145248;border-color:#145248}
    :host([data-theme="dark"]) button[aria-pressed=true],:host([data-theme="dark"]) .primary{color:#10221f;background:#75cdb8;border-color:#75cdb8;font-weight:650}
    .columns{display:grid;grid-template-columns:2fr 3fr;gap:14px;align-items:start}
    .jy-rd-progress-grid{display:grid;grid-template-columns:3fr 2fr;gap:14px;align-items:start}
    section,aside,details{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:13px;min-width:0}
    small,a{display:block;color:var(--muted);font-size:12.5px}
    a{margin-top:8px}
    textarea,input,progress,select{width:100%;accent-color:var(--deep)}
    textarea{resize:vertical;margin:6px 0}
    [data-list]{overflow:auto;max-height:40dvh;margin-top:8px}
    [data-id]{display:block;width:100%;text-align:left;margin:4px 0;padding:8px 10px}
    [aria-pressed=true] small{color:inherit;opacity:.88}
    output{display:block;margin-top:6px;color:var(--warn);font-size:13px}
    article{padding:10px 0;border-top:1px solid var(--line)}
    details{margin-top:12px}
    summary{font-weight:650;color:var(--deep);min-height:28px}
    form{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:10px}
    .jy-rd-target{padding:10px 11px;margin-top:8px;border:1px solid var(--line);border-radius:10px;background:color-mix(in srgb,var(--surface) 88%,var(--deep) 4%)}
    .jy-rd-target[data-ready="true"]{border-color:color-mix(in srgb,var(--deep) 55%,transparent);background:color-mix(in srgb,var(--deep) 9%,var(--surface))}
    .jy-rd-target-top{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
    .jy-rd-target-badge{font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;color:var(--deep);background:color-mix(in srgb,var(--deep) 14%,transparent)}
    .jy-rd-target-btn{margin-top:7px;min-height:36px;padding:4px 10px;font-size:12.5px}
    .jy-rd-realms-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px}
    .jy-rd-realm-item{border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--surface);display:flex;flex-direction:column;gap:7px;min-width:0}
    .jy-rd-realm-item[data-state="current"]{border-color:var(--deep);box-shadow:0 0 0 2px color-mix(in srgb,var(--deep) 24%,transparent)}
    .jy-rd-realm-item[data-state="done"]{border-color:color-mix(in srgb,var(--deep) 48%,transparent)}
    .jy-rd-realm-item[data-state="locked"]{opacity:.88}
    .jy-rd-realm-top{display:flex;align-items:center;gap:10px}
    .jy-rd-realm-icon{width:38px;height:38px;flex:0 0 38px;border-radius:10px;display:grid;place-items:center;background:color-mix(in srgb,var(--r-color,#5b6770) 15%,transparent);color:var(--r-color,#5b6770);border:1px solid color-mix(in srgb,var(--r-color,#5b6770) 40%,transparent)}
    .jy-rd-realm-icon svg{width:22px;height:22px}
    .jy-rd-realm-head{min-width:0;flex:1}
    .jy-rd-realm-head b{display:block;font:700 17px/1.25 "Songti SC","Noto Serif SC",Georgia,serif;color:var(--r-color,inherit)}
    .jy-rd-realm-tag{font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;background:color-mix(in srgb,var(--r-color,#5b6770) 14%,transparent);color:var(--r-color,#5b6770);white-space:nowrap}
    .jy-rd-realm-perks{margin:0;padding-left:18px;font-size:12.5px;color:var(--muted)}
    .jy-rd-realm-epigraph{font:italic 12px/1.45 "Songti SC",Georgia,serif;color:var(--muted);border-left:2px solid var(--r-color,#5b6770);padding-left:8px;margin:2px 0 0}
    @media(max-width:680px){
      .columns,.jy-rd-progress-grid{grid-template-columns:1fr}
      [data-list]{max-height:24dvh}
      nav button{flex:1}
      form{grid-template-columns:1fr}
    }
    @media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
  `;
  function syncHostState(){
    const realm=academicRealm(book);
    host.dataset.theme=isDark()?'dark':'light';
    host.dataset.acadTier=String(realm.current.tier);
    return realm;
  }
  function directory(){
    const group=schools[school];
    const sourceLink=group.url
      ?`<a href="${group.url}" target="_blank" rel="noopener noreferrer">港大 2026 暑研名单 ↗</a><small>方向为中文摘要。名单不代表剧情年份的任职或招生情况。</small>`
      :`<small>校内跨学科研究小组与剧情导师索引，具体指导安排随剧情发展。</small>`;
    return `<div class="columns"><section>
      <select aria-label="院系">${schools.map((x,i)=>`<option value="${i}" ${i===school?'selected':''}>${x.name} · ${x.rows.length} 位</option>`).join('')}</select>
      <input type="search" aria-label="搜索导师" placeholder="姓名或方向，如 计算成像">
      <div data-list></div>${sourceLink}
    </section><aside></aside></div>`;
  }
  function outreachDraft(name,fields,realm){
    const lead=name.endsWith('组')?name:`${name.replace(/博士$/,'').split(' ').at(-1)} 老师`;
    const firstTopic=fields.split('、')[0];
    if(realm.current.tier>=5){
      return `联系港大 ${schools[school].name} 的 ${name}，主题为「跨课题合作与学术交流」。\n\n${lead}您好！\n\n我目前处于${realm.current.name}（${realm.current.role}）阶段${realm.topic?'，近期在研「'+realm.topic+'」':''}。留意到贵组在${firstTopic}方向的新进展，不知是否方便找时间喝杯咖啡，聊聊后续联合课题或共同投稿的可能？\n\n祝研安！`;
    }
    if(realm.current.tier>=2){
      return `给港大 ${schools[school].name} 的 ${name} 写信，主题为「${firstTopic}方向交流与合作请教」。\n\n${lead}您好！\n\n我近期在${realm.field||firstTopic}方向积累了部分实验与论文经验${realm.total?'（已正式发表 '+realm.total+' 篇）':''}，对贵组的${firstTopic}很感兴趣。请问近期是否方便约一次 Office Hours，向您汇报我的想法并请教后续深入方向？\n\n感谢您的时间！`;
    }
    return `给港大 ${schools[school].name} 的 ${name} 写信，主题为「本科研究咨询」。\n\n${lead}您好！\n\n我想从本科阶段开始接触${firstTopic}。请问组里是否有适合本科生旁听的组会，或可以先试做的小任务？如果方便，也想请您推荐一篇入门论文。\n\n谢谢您的时间！`;
  }
  function selectMentor(i){
    const [name,fields]=schools[school].rows[i];
    const realm=academicRealm(book);
    for(const row of ui.querySelectorAll('[data-id]')) row.setAttribute('aria-pressed',String(row.dataset.id===String(i)));
    get('aside').innerHTML=`<small>${realm.current.tier>=5?'跨课题交流':realm.current.tier>=2?'进阶科研咨询':'本科科研咨询'}</small><h2>${esc(name)}</h2><p>${esc(fields)}</p>
      <label>套磁草稿<textarea rows="8"></textarea></label>
      <small>已根据当前学阶「${esc(realm.current.name)}」自动调整措辞；可自由补充课程、代码或过往成果。</small>
      <footer><button class="primary" data-fill>填入酒馆输入框</button></footer><small>只追加草稿，不会发送邮件或聊天消息。</small>`;
    const area=get('textarea');
    area.value=drafts.get(name)??outreachDraft(name,fields,realm);
    area.oninput=()=>drafts.set(name,area.value);
  }
  function filter(){
    const term=get('[type=search]').value.toLowerCase().trim();
    get('[data-list]').innerHTML=schools[school].rows.map(([name,fields],i)=>
      (name+' '+fields).toLowerCase().includes(term)?`<button data-id="${i}"><b>${esc(name)}</b><small>${esc(fields)}</small></button>`:'').join('');
    if(get('[data-id]')) selectMentor(get('[data-id]').dataset.id);
    else get('aside').textContent='没有匹配的导师，请换个关键词。';
  }
  function progress(){
    const {targets}=researchReview(book);
    return `<div class="jy-rd-progress-grid">
      <div style="min-width:0">
        ${renderResearchShowcase(book,{showOpenBtn:false})}
        <details><summary>校准档案与书目</summary><form>
          ${['科研能力','博士进度','其他论文','引用数'].map(k=>`<label>${k}<input required type="number" name="${k}" value="${book[k]||0}" min="0" max="${k==='科研能力'||k==='博士进度'?100:Number.MAX_SAFE_INTEGER}"></label>`).join('')}
          <label>研究方向<input type="text" name="研究方向" maxlength="60" placeholder="如 多模态视觉、港岛空间史" value="${esc(book.研究方向||'')}"></label>
          <label>当前课题<input type="text" name="当前课题" maxlength="80" placeholder="如 弱光街景重建对照实验" value="${esc(book.当前课题||'')}"></label>
          <small style="grid-column:1/-1">每篇一行，格式为「刊会名 年份｜论文完整标题」。补录旧作时同步减少待补录篇数。</small>
          ${['SCI','顶会'].map(k=>`<label style="grid-column:1/-1">${k} 书目<textarea rows="4" name="${k}">${esc(book[k])}</textarea></label>`).join('')}
          <button type="submit" class="primary" style="grid-column:1/-1">保存校准</button>
        </form></details>
      </div>
      <aside><h3>申请与评定</h3><small>游戏条件，满足后可在剧情中申请。实际结果由评审决定。</small>
        ${targets.map(t=>{
          const ready=t.missing.length===0;
          return `<div class="jy-rd-target" data-ready="${ready}">
            <div class="jy-rd-target-top"><b>${t.name}</b><span class="jy-rd-target-badge">${ready?'已达标':'进阶中'}</span></div>
            <small>能力 ${t.ability}${t.papers?' · 论文 '+t.papers+' 篇':''}${t.quality?'（含 SCI / 顶会 '+t.quality+' 篇）':''}${t.degree?' · 博士学位':''}</small>
            <div style="font-size:12.5px;margin-top:3px">${ready?'已满足申请条件':esc(t.missing.join('，'))}</div>
            ${ready?`<button type="button" class="jy-rd-target-btn" data-apply="${esc(t.name)}">填入申请行动草稿</button>`:''}
          </div>`;
        }).join('')}
      </aside>
    </div>`;
  }
  function realmsView(){
    const realm=academicRealm(book);
    const dark=isDark();
    return `<div class="jy-rd-realms-grid">
      ${realm.tiers.map(t=>{
        const color=dark?t.darkAccent:t.accent;
        const state=t.tier===realm.current.tier?'current':t.unlocked?'done':'locked';
        const stateLabel=state==='current'?'当前所处':state==='done'?'已达成':'未抵达';
        const req=[];
        if(t.ability>0) req.push('能力 '+t.ability);
        if(t.papers>0) req.push('论文 '+t.papers+' 篇');
        if(t.core>0) req.push('核心 '+t.core+' 篇');
        if(t.degree) req.push('博士学位');
        return `<article class="jy-rd-realm-item" data-state="${state}" style="--r-color:${color}">
          <div class="jy-rd-realm-top">
            <div class="jy-rd-realm-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${t.svg}</svg></div>
            <div class="jy-rd-realm-head">
              <small>第 ${t.roman} 境 · ${esc(t.en)}</small>
              <b>${esc(t.name)}</b>
            </div>
            <span class="jy-rd-realm-tag">${stateLabel}</span>
          </div>
          <small>席位：${esc(t.role)}</small>
          <small>门槛：${req.length?req.join(' · '):'开启学术 DLC 即可踏入'}</small>
          <small>信物：${esc(t.artifact)}</small>
          <ul class="jy-rd-realm-perks">${t.perks.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>
          <p class="jy-rd-realm-epigraph">「${esc(t.epigraph)}」</p>
          ${state==='locked'?`<small style="color:var(--warn)">还差：${esc(t.gaps.join('，'))}</small>`:''}
        </article>`;
      }).join('')}
    </div>`;
  }
  function appendToComposer(draft){
    const input=doc.querySelector('#send_textarea');
    if(!input||!draft||currentChatId()!==live.chatId){
      get('output').textContent='请检查当前聊天、输入框和草稿。';
      return;
    }
    input.value+=(input.value?'\n':'')+draft;
    input.dispatchEvent(new appWindow.Event('input',{bubbles:true}));
    closeResearch();
    input.focus();
  }
  function draw(){
    const realm=syncHostState();
    ui.innerHTML=`<style>${css}</style>
      <header>
        <div><small>香港大学 · ${esc(date)}</small><h2>科研手册</h2></div>
        <div class="jy-rd-head-right">
          ${book.已开启?`<span class="jy-rd-realm-pill">第 ${realm.current.roman} 境 · ${esc(realm.current.name)}</span>`:''}
          <button data-close>关闭</button>
        </div>
      </header>
      ${book.已开启?`<nav>
          <button data-page="mentors" aria-pressed="${page==='mentors'}">导师与套磁</button>
          <button data-page="progress" aria-pressed="${page==='progress'}">成果与评定</button>
          <button data-page="realms" aria-pressed="${page==='realms'}">九境学阶</button>
        </nav>
        ${page==='mentors'?directory():page==='realms'?realmsView():progress()}
        <footer><button data-run="pause">暂停科研</button><small>暂停后保留档案与境界进度</small></footer>`:
        `<section>
          <h3>从无名之辈到万世师表</h3>
          <p>在薄扶林山城开启学术之路：查找导师、投递咨询邮件、累积科研能力与核心论文，一路攀登九境学阶。课题细节由剧情与记忆插件保留。</p>
          <button class="primary" data-run="enable">开启科研</button>
        </section>`}
      <output role="status"></output>`;
    if(book.已开启&&page==='mentors'){
      get('select').onchange=e=>{school=Number(e.target.value);draw();};
      get('[type=search]').oninput=filter;
      filter();
    }
  }

  async function save(action){
    if(busy) return;
    busy=true;
    try{
      const next=copy(book);
      if(action==='calibrate'){
        for(const area of get('form').querySelectorAll('textarea')) next[area.name]=paperList(area.value).text;
        for(const input of get('form').querySelectorAll('input')){
          if(input.type==='number'){
            if(!input.checkValidity()||!Number.isSafeInteger(input.valueAsNumber)) throw Error('请填写范围内的整数。');
            next[input.name]=input.valueAsNumber;
          }else{
            const maxLen=input.name==='研究方向'?60:80;
            next[input.name]=input.value.replace(/\s+/g,' ').trim().slice(0,maxLen);
          }
        }
      }else next.已开启=action==='enable';
      const update=api('updateVariablesWith');
      if(!update) throw Error('酒馆助手不可写');
      const valid=()=>researchDesk===modal && currentChatId()===live.chatId && readLiveStatData().floorId===live.floorId &&
        ctx().chat?.[live.floorId]?.swipe_id===swipe && !ctx().chat?.at(-1)?.is_user &&
        (!ctx().streamingProcessor || ctx().streamingProcessor.isFinished || ctx().streamingProcessor.isStopped) && !doc.querySelector('#mes_stop')?.offsetWidth;
      const stale='楼层或档案已变化，请在回复结束后重新打开。';
      if(!valid()) throw Error(stale);
      await update(vars=>{
        const s=vars.stat_data;
        if(!valid()||s?.世界?.当前校区!=='香港大学'||s.世界.日期!==date||JSON.stringify(s.主角.科研||{})!==JSON.stringify(original)) throw Error(stale);
        s.主角.科研=next;
        return vars;
      },{type:'message',message_id:live.floorId});
      const saved=readLiveStatData();
      if(!valid()||saved.floorId!==live.floorId||JSON.stringify(saved.stat?.主角?.科研)!==JSON.stringify(next)) throw Error('未能确认保存，请重新打开核对。');
      original=copy(next);book=next;draw();
      try{appWindow.dispatchEvent(new appWindow.CustomEvent('jy-research-changed',{detail:live.floorId}));}catch(_){}
    }catch(e){get('output').textContent=e.message;get('output').scrollIntoView?.({block:'nearest'});}
    finally{busy=false;}
  }
  modal.addEventListener('close',()=>{if(researchDesk===modal) closeResearch();});
  ui.addEventListener('submit',e=>{e.preventDefault();save('calibrate');});
  ui.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||busy) return;
    if(b.hasAttribute('data-close')) closeResearch();
    else if(b.dataset.page){page=b.dataset.page;draw();}
    else if(b.dataset.id) selectMentor(b.dataset.id);
    else if(b.dataset.run) save(b.dataset.run);
    else if(b.dataset.apply){
      const realm=academicRealm(book);
      appendToComposer(`准备正式发起「${b.dataset.apply}」（当前学阶：${realm.current.name}，科研能力 ${realm.ability}/100，发表 ${realm.total} 篇）。先去查阅最新申请要求，并向导师或学院提交材料。`);
    }else if(b.hasAttribute('data-fill')){
      appendToComposer(get('textarea').value.trim());
    }
  });
  draw();modal.showModal?.();if(!modal.open)modal.setAttribute('open','');
}
