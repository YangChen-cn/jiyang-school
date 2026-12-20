// 正文与手册共用同一套项目状态转换。历史按项目保存，提示词只取最新进展。
function researchActions(stage){
  return ({
    选题:{开题:'研究中'},研究中:{完成初稿:'初稿'},初稿:{投稿:'在审',补研究:'研究中'},
    在审:{返修:'返修中',拒稿:'拒稿',录用:'已录用',撤稿:'初稿'},
    返修中:{交回修订稿:'在审',撤稿:'初稿'},拒稿:{改稿:'初稿',补研究:'研究中'},
    已录用:{发表:'已发表'},已发表:{}
  })[stage]||{};
}
function researchStep(book,order,date){
  const clean=(v,n=120)=>typeof v==='string'?v.trim().slice(0,n):'';
  const action=clean(order?.操作),title=clean(order?.题目),note=clean(order?.记录,300);
  const venue=clean(order?.刊会),team=clean(order?.团队),credit=clean(order?.署名);
  const projects=book.项目;
  let id=clean(order?.编号),p=projects[id];
  if(action==='立项'){
    if(!title) throw Error('请填写课题题目');
    if(Object.values(projects).some(x=>x.题目===title)) throw Error('已有同名课题');
    id='P'+(1+Math.max(0,...Object.keys(projects).map(k=>Number(k.slice(1))||0)));
    p=projects[id]={题目:title,阶段:'选题',团队:'',署名:'',刊会:'',返修轮次:0,历程:[]};
  }else{
    if(!/^P\d+$/.test(id)||!p) throw Error('请选择已有项目');
    const options=researchActions(p.阶段);
    if(action!=='记录' && !Object.hasOwn(options,action)) throw Error(id+' 当前阶段无法执行「'+action+'」');
    if(action==='投稿' && !venue) throw Error('请填写投稿期刊或会议');
    if(!note && ['开题','完成初稿','返修','拒稿','交回修订稿','录用','发表','撤稿'].includes(action)) throw Error('请填写本次进展或通知摘要');
    if(action==='记录' && !(note||title||team||credit)) throw Error('请填写进展或项目资料');
    if(title && Object.values(projects).some(x=>x!==p && x.题目===title)) throw Error('已有同名课题');
    if(title) p.题目=title;
    if(action==='投稿'){p.刊会=venue;p.返修轮次=0;}
    if(action==='返修') p.返修轮次++;
    if(action==='发表') p.发表日=date;
    if(action!=='记录') p.阶段=options[action];
  }
  if(team) p.团队=team;
  if(credit) p.署名=credit;
  const entry={日期:date,操作:action,记录:note,刊会:p.刊会};
  const last=p.历程.at(-1);
  if(!last || last.日期!==date || last.操作!==action || last.记录!==note) p.历程.push(entry);
  delete book.提示;
  return id;
}
function settleResearch(state,before){
  if(!state?.主角) return;
  const old=before?.主角?.科研;
  if(!old){delete state.主角.科研;return;}
  const orders=state.主角.科研?.指令;
  const book=JSON.parse(JSON.stringify(old));
  book.指令=[];
  state.主角.科研=book;
  if(!book.已开启 || state.世界?.当前校区!=='香港大学'||before.世界?.当前校区!=='香港大学'||!Array.isArray(orders)) return;
  const errors=[];
  for(const order of orders){
    try{ researchStep(book,order,state.世界.日期); }
    catch(e){errors.push(e.message);}
  }
  if(errors.length) book.提示=errors.join(' · ');
}
