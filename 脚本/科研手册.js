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
  const snapshot=()=>({已开启:false,项目:{},指令:[]});
  let book=copy(live.stat.主角.科研||snapshot()),selected=Object.keys(book.项目)[0]||'',busy=false;
  const hints={选题:'把研究问题、材料来源和验证办法写进开题记录。',研究中:'记录一条证据或反例，整理方法、结果和局限后再完成初稿。',初稿:'核对作者顺序、投稿范围与匿名要求，收到回执后登记投稿。',在审:'等待编辑决定。可以记录回信、补充材料或撤稿。',返修中:'逐条回应审稿意见，标出修订位置与仍有争议的地方。',拒稿:'保留评审意见，改写定位后转投，或返回研究阶段补证据。',已录用:'核对校样与署名。正式上线后登记发表，可在记录中附 DOI。',已发表:'成果已归档。可继续登记交流、读者反馈或勘误。'};
  const style=`<style>
  *{box-sizing:border-box}main{font:14px/1.65 system-ui,sans-serif;overflow-wrap:anywhere}header,section,footer{display:flex;gap:12px;align-items:center;justify-content:space-between}
  header{background:#123e38;color:#fff;padding:20px 24px;border-bottom:4px solid #c59856}header small{color:#e4d4ab;letter-spacing:2px}
  h2,h3,p{margin:0}h2{font:600 26px/1.6 "Songti SC",serif}h3{font-size:17px}small,time{font-size:12px;color:#516761}
  button,input,textarea,select{min-height:44px;border-radius:7px;border:1px solid #c5d1c9;background:#fff;color:#193c36;padding:8px 12px;font:inherit}
  button{cursor:pointer;font-weight:600}button:hover,button[aria-pressed=true]{background:#dcebe2;border-color:#387569}.primary{background:#155c50;color:white}.primary:hover{background:#10433c}
  input,textarea,select,label{display:block;width:100%;min-width:0}label{margin:9px 0;font-size:13px}textarea{resize:vertical;min-height:82px}
  .body{padding:20px 24px}.layout{display:grid;grid-template-columns:minmax(170px,29%) minmax(0,1fr);gap:22px;margin-top:18px}
  nav button{width:100%;text-align:left;margin-bottom:7px;overflow-wrap:anywhere}nav small{display:block}article{min-width:0}
  .guide{padding:12px 15px;border-left:3px solid #b68c4d;background:#ede9db;margin:12px 0}section>*{flex:1}footer{margin-top:16px;flex-wrap:wrap}
  ol{list-style:none;padding:0}li{border-top:1px solid #d5dbd4;padding:10px 0;white-space:pre-wrap}output{display:block;color:#993b29}summary{cursor:pointer;padding:9px 0}
  @media(max-width:620px){.body,header{padding:14px}.layout{grid-template-columns:1fr;gap:10px}nav{display:flex;overflow:auto;gap:6px}nav button{min-width:125px}section{display:block}}
  </style>`;
  function draw(){
    const projects=Object.entries(book.项目),p=book.项目[selected];
    const count=stage=>projects.filter(([,v])=>v.阶段===stage).length;
    let body=`<h3>从一个问题开始</h3><p class="guide">课后找导师聊选题，加入暑研，或把一篇课程论文继续做下去。正文和这里共用当前楼层的科研档案。</p><p>选题与开题 → 研究与初稿 → 投稿与外审 → 录用与发表</p>
      <footer><small>暂停保留全部项目，重新开启可续写。</small><button class="primary" data-run="enable">${projects.length?'继续科研':'开启科研'}</button></footer>`;
    if(book.已开启) body=`
      <b>${projects.length} 个项目　·　在审 ${count('在审')}　返修 ${count('返修中')}　录用待刊 ${count('已录用')}　已发表 ${count('已发表')}</b>
      <div class="layout"><nav><button data-id="" aria-pressed="${!p}">＋ 新建课题</button>
      ${projects.map(([id,v])=>`<button data-id="${esc(id)}" aria-pressed="${id===selected}"><small>${esc(id)} · ${esc(v.阶段)}</small>${esc(v.题目)}</button>`).join('')}</nav>
      <article><h3>${p?esc(p.题目):'新建课题'}</h3>
      ${p?`<small>${esc(p.阶段)} · ${esc(p.刊会||'未投稿')} · 返修 ${p.返修轮次} 轮</small>`:''}
      <p class="guide">${p?hints[p.阶段]:'可以从课程里没解开的一个疑问起步。题目暂定，团队和署名可留空。'}</p>
      <form><details ${p?'':'open'}><summary>课题资料 · ${esc(p?.署名||'署名待定')}</summary>
      <label>题目<input name="题目" maxlength="120" value="${esc(p?.题目)}" placeholder="例如：坡道、升降机与西营盘的步行选择"></label>
      <section><label>导师与合作者<input name="团队" maxlength="120" value="${esc(p?.团队)}"></label><label>署名与分工<input name="署名" maxlength="120" value="${esc(p?.署名)}"></label></section></details>
      <label>登记进展<select name="操作">${(p?['记录',...Object.keys(researchActions(p.阶段))]:['立项']).map(k=>`<option>${k}</option>`).join('')}</select></label>
      <div data-target hidden><label>期刊或会议<input name="刊会" maxlength="120"></label></div>
      <label>研究日志 · ${esc(date)}<textarea name="记录" maxlength="300" placeholder="写下本次进展、评审原意或下一步问题"></textarea></label>
      <button class="primary" type="submit">${p?'保存进展':'立项'}</button></form>
      ${p?`<h3 style="margin-top:20px">项目历程</h3><ol>${[...p.历程].reverse().map(r=>`<li><time>${esc(r.日期)}　</time><b>${esc(r.操作)}</b>　${esc(r.刊会)}<p>${esc(r.记录)}</p></li>`).join('')}</ol>`:''}</article></div>
      <footer><small>只登记已经发生的进展。手册不会发送消息或推进日期。</small><button data-run="pause">暂停科研</button></footer>`;
    ui.innerHTML=style+`<main><header><div><small>香港大学　/　${esc(date)}</small><h2>科研手册</h2></div><button data-close>关闭</button></header><div class="body"><output role="status">${esc(book.提示)}</output>${body}</div></main>`;
  }
  async function save(action){
    if(busy) return;
    busy=true;
    try{
      const next=copy(book);
      let id=selected;
      if(action==='step') id=researchStep(next,{...Object.fromEntries(new appWindow.FormData(get('form'))),编号:selected},date);
      else next.已开启=action==='enable';
      const update=api('updateVariablesWith');
      if(!update) throw Error('酒馆助手不可写');
      const valid=()=>researchDesk===modal && currentChatId()===live.chatId && readLiveStatData().floorId===live.floorId &&
        ctx().chat?.[live.floorId]?.swipe_id===swipe && !ctx().chat?.at(-1)?.is_user &&
        (!ctx().streamingProcessor || ctx().streamingProcessor.isFinished || ctx().streamingProcessor.isStopped) && !doc.querySelector('#mes_stop')?.offsetWidth;
      const stale='楼层或项目已变化，请在回复结束后重新打开。';
      if(!valid()) throw Error(stale);
      await update(vars=>{
        const s=vars.stat_data;
        if(!valid()||s?.世界?.当前校区!=='香港大学'||s.世界.日期!==date||JSON.stringify(s.主角.科研||snapshot())!==JSON.stringify(book)) throw Error(stale);
        s.主角.科研=next;
        return vars;
      },{type:'message',message_id:live.floorId});
      const saved=readLiveStatData();
      if(!valid()||saved.floorId!==live.floorId||JSON.stringify(saved.stat?.主角?.科研)!==JSON.stringify(next)) throw Error('未能确认保存，请重新打开核对。');
      book=copy(next);selected=id;draw();
    }catch(e){get('output').textContent=e.message;get('output').scrollIntoView?.({block:'nearest'});}
    finally{busy=false;}
  }
  ui.addEventListener('change',e=>{if(e.target.name==='操作') get('[data-target]').hidden=e.target.value!=='投稿';});
  ui.addEventListener('submit',e=>{e.preventDefault();save('step');});
  ui.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||busy) return;
    if(b.hasAttribute('data-close')) closeResearch();
    else if(b.hasAttribute('data-id')){selected=b.dataset.id;draw();}
    else if(b.dataset.run) save(b.dataset.run);
  });
  modal.addEventListener('close',()=>{if(researchDesk===modal) closeResearch();});
  draw();modal.showModal?.();if(!modal.open)modal.setAttribute('open','');
}
