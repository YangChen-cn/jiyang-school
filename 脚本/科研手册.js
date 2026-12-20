let researchDesk;
function closeResearch(){
  researchDesk?.remove();
  researchDesk=null;
}
function openResearch(){
  const live=readLiveStatData(),ctx=()=>appWindow.SillyTavern.getContext();
  if(!live.chatId||live.stat?.世界?.当前校区!=='香港大学'||!live.stat.主角) return warn('请先完成港大开局。');
  closeResearch();
  const modal=researchDesk=doc.createElement('dialog');
  modal.id='jy-research';
  modal.setAttribute('aria-label','港大科研手册');
  modal.style.cssText='width:min(900px,96vw);max-width:96vw;max-height:92dvh;padding:0;border:0;border-radius:14px;background:#f7f5ef;color:#193c36;overflow:auto;box-shadow:0 16px 80px #001b2066';
  doc.body.append(modal);
  const ui=modal.appendChild(doc.createElement('div')).attachShadow({mode:'open'});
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
    ]}
  ];
  let original=copy(live.stat.主角.科研||{}),book=researchStats(original),busy=false,page='mentors',school=0;
  const drafts=new Map();
  const css=`
    ${publicationCSS}
    :host{display:block;font:15px/1.6 system-ui,sans-serif;padding:clamp(12px,3vw,26px);--deep:#145248}
    *{box-sizing:border-box}header,nav,footer{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    header{justify-content:space-between}nav,footer{margin:12px 0}h2,h3,p{margin:6px 0}h2{font:600 24px/1.4 serif}
    button,input,textarea,select{font:inherit;color:inherit;border:1px solid #cedad4;background:white;border-radius:9px;padding:9px 12px;min-height:44px}
    button,summary,select{cursor:pointer}button:hover{border-color:var(--deep)}
    button[aria-pressed=true],.primary{color:white;background:var(--deep)}
    .columns{display:grid;grid-template-columns:2fr 3fr;gap:16px}section,aside,details{background:#fffdf8;border:1px solid #dedfd8;border-radius:12px;padding:14px;min-width:0}
    small,a{display:block;color:#48675f;font-size:13px}a{margin-top:8px}
    textarea,input,progress,select{width:100%;accent-color:var(--deep)}textarea{resize:vertical;margin:8px 0}
    [data-list]{overflow:auto;max-height:38dvh;margin-top:8px}
    [data-id]{display:block;width:100%;text-align:left;margin:4px 0}
    [aria-pressed=true] small{color:#ebfcf5}output{color:#993818}
    article{padding:10px 0;border-top:1px solid #d9e2df}details{margin-top:12px}
    form{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
    @media(max-width:620px){.columns{grid-template-columns:1fr}[data-list]{max-height:23dvh}nav button{flex:1}}
  `;
  function directory(){
    const group=schools[school];
    return `<div class="columns"><section>
      <select aria-label="院系">${schools.map((x,i)=>`<option value="${i}" ${i===school?'selected':''}>${x.name} · ${x.rows.length} 位</option>`).join('')}</select>
      <input type="search" aria-label="搜索导师" placeholder="姓名或方向，如 计算成像">
      <div data-list></div><a href="${group.url}" target="_blank" rel="noopener noreferrer">港大 2026 暑研名单 ↗</a>
      <small>方向为中文摘要。名单不代表剧情年份的任职或招生情况。</small>
    </section><aside></aside></div>`;
  }
  function selectMentor(i){
    const [name,fields]=schools[school].rows[i];
    for(const row of ui.querySelectorAll('[data-id]')) row.setAttribute('aria-pressed',String(row.dataset.id===String(i)));
    get('aside').innerHTML=`<small>本科科研咨询</small><h2>${esc(name)}</h2><p>${esc(fields)}</p>
      <label>套磁草稿<textarea rows="8"></textarea></label>
      <small>写作建议：补充一门相关课程、想尝试的问题和每周空余时间。</small>
      <footer><button class="primary" data-fill>填入酒馆输入框</button></footer><small>只追加草稿，不会发送邮件或聊天消息。</small>`;
    const area=get('textarea');
    area.value=drafts.get(name)??`给港大 ${schools[school].name} 的 ${name} 写信，主题为「本科研究咨询」。\n\n${name.split(' ').at(-1)} 教授您好！\n\n我想从本科阶段开始接触${fields.split('、')[0]}。请问组里是否有适合本科生旁听的组会，或可以先试做的小任务？如果方便，也想请您推荐一篇入门论文。\n\n谢谢您的时间！`;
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
    const {total,next,targets}=researchReview(book);
    const phd=book.博士进度;
    return `<div class="columns"><section><small>科研能力</small><h2>${book.科研能力} / 100</h2>
      <progress aria-label="科研能力" max="100" value="${book.科研能力}"></progress>
      <h3>正式发表 · ${total} 篇</h3><small>其他论文 ${book.其他论文} 篇</small>${publicationIndex(book)}
      <h3>博士进度 · ${phd?phd+'%':'未入读'}</h3>
      ${phd?`<progress aria-label="博士进度" max="100" value="${phd}"></progress><p>${next?next[1]+'还差 '+(next[0]-phd)+' 点，距毕业 '+(100-phd)+' 点':'已获授博士学位'}</p>`:'<p>本科即可联系导师、参加研究和发表论文。正式入读博士后开启毕业进度。</p>'}
      <details><summary>校准档案</summary><form>${['科研能力','博士进度','其他论文'].map(k=>`<label>${k}<input required type="number" name="${k}" value="${book[k]}" min="0" max="${k==='科研能力'||k==='博士进度'?100:Number.MAX_SAFE_INTEGER}"></label>`).join('')}
        <small style="grid-column:1/-1">每篇一行，格式为「刊会名 年份｜论文完整标题」。补录旧作时同步减少待补录篇数。</small>
        ${['SCI','顶会'].map(k=>`<label style="grid-column:1/-1">${k} 书目<textarea rows="4" name="${k}">${esc(book[k])}</textarea></label>`).join('')}
        <button type="submit">保存校准</button></form></details>
    </section><aside><h3>申请与评定</h3><small>游戏条件，满足后可在剧情中申请。实际结果由评审决定。</small>
      ${targets.map(t=>`<article><b>${t.name}</b><small>能力 ${t.ability}${t.papers?' · 论文 '+t.papers+' 篇':''}${t.quality?'（含 SCI / 顶会 '+t.quality+' 篇）':''}${t.degree?' · 博士学位':''}</small>${t.missing.join('，')||'已满足申请条件'}</article>`).join('')}
    </aside></div>`;
  }
  function draw(){
    ui.innerHTML=`<style>${css}</style><header><div><small>香港大学 · ${esc(date)}</small><h2>科研手册</h2></div><button data-close>关闭</button></header>
      ${book.已开启?`<nav><button data-page="mentors" aria-pressed="${page==='mentors'}">导师与套磁</button><button data-page="progress" aria-pressed="${page==='progress'}">成果与评定</button></nav>
        ${page==='mentors'?directory():progress()}<footer><button data-run="pause">暂停科研</button><small>暂停后保留档案</small></footer>`:
        '<section><h3>从本科开始做研究</h3><p>查找导师，写第一封咨询邮件，追踪论文和学术进度。课题细节由剧情和记忆插件保留。</p><button class="primary" data-run="enable">开启科研</button></section>'}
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
          if(!input.checkValidity()||!Number.isSafeInteger(input.valueAsNumber)) throw Error('请填写范围内的整数。');
          next[input.name]=input.valueAsNumber;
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
    else if(b.hasAttribute('data-fill')){
      const input=doc.querySelector('#send_textarea'),draft=get('textarea').value.trim();
      if(!input||!draft||currentChatId()!==live.chatId) return get('output').textContent='请检查当前聊天、输入框和草稿。';
      input.value+=(input.value?'\n':'')+draft;
      input.dispatchEvent(new appWindow.Event('input',{bubbles:true}));
      closeResearch();
      input.focus();
    }
  });
  draw();modal.showModal?.();if(!modal.open)modal.setAttribute('open','');
}
