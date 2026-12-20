// 旧项目只提取可确认已发表的总数，未分类成果留给玩家校准。
function researchStats(old={},patch={}){
  const count=(key,max=Number.MAX_SAFE_INTEGER,fallback=0)=>{
    const n=Number.isSafeInteger(patch[key])?patch[key]:old[key];
    return Number.isSafeInteger(n)?Math.min(max,Math.max(n,0)):fallback;
  };
  const publications=key=>{
    const prior=paperList(old[key]).text;
    return typeof patch[key]==='string'?paperList(prior+'\n'+patch[key]).text:prior;
  };
  const legacy=Object.values(old.项目||{}).filter(p=>p?.阶段==='已发表').length;
  return {已开启:old.已开启===true,科研能力:count('科研能力',100),博士进度:count('博士进度',100),
    SCI:publications('SCI'),顶会:publications('顶会'),其他论文:count('其他论文',Number.MAX_SAFE_INTEGER,legacy)};
}
function settleResearch(state,before){
  if(!state?.主角) return;
  const old=before?.主角?.科研;
  if(!old){delete state.主角.科研;return;}
  const active=old.已开启 && state.世界?.当前校区==='香港大学' && before.世界?.当前校区==='香港大学';
  const baseline=researchStats(old);
  const next=researchStats(old,active?state.主角.科研||{}:{});
  for(const key of ['其他论文','博士进度','科研能力']) next[key]=Math.max(next[key],baseline[key]);
  state.主角.科研=next;
}
function researchReview(s){
  const core=paperList(s.SCI).count+paperList(s.顶会).count,total=core+s.其他论文;
  const milestones=[[1,'正式入读'],[20,'通过开题'],[50,'通过中期评估'],[80,'完成学位论文'],[90,'通过送审'],[99,'通过答辩'],[100,'获授博士学位']];
  const next=milestones.find(([n])=>n>s.博士进度);
  const targets=[
    ['参与研究助理遴选',15,0,0],['独立研究项目申请',35,1,0],['博士奖学金评选',50,2,1],
    ['博士后申请',65,3,2,true],['助理教授应聘',75,5,3,true],['副教授评审',85,9,5,true],['教授评审',95,15,8,true]
  ].map(([name,ability,papers,quality,degree])=>{
    const missing=[];
    if(ability>s.科研能力) missing.push('能力差 '+(ability-s.科研能力)+' 点');
    if(papers>total) missing.push('总论文差 '+(papers-total)+' 篇');
    if(quality>core) missing.push('其中 SCI 或顶会需再发 '+(quality-core)+' 篇');
    if(degree && s.博士进度<100) missing.push('需博士学位');
    return {name,ability,papers,quality,degree,missing};
  });
  return {total,core,next,targets};
}
