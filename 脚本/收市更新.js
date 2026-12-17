// 只对最新回复的持仓估值。定时检查弥补生成结束早于 MVU 写回、浏览器休眠和断网。
function startClosingPrices(){
  let disposed=false, pending=false, timer, revision=0;
  const checked=new Map();
  const context=()=>appWindow.SillyTavern?.getContext?.();
  const active=ctx=>ctx?.streamingProcessor && !ctx.streamingProcessor.isFinished && !ctx.streamingProcessor.isStopped;
  const stamp=state=>JSON.stringify([state?.世界?.当前校区,state?.世界?.日期,state?.世界?.时间段,state?.主角?.投资]);
  async function updateClose(force=false){
    if(disposed || pending) return '收市更新进行中';
    if(hkDesk) return '请在交易室使用更新行情';
    const ctx=context(),id=getLastFloorId(),chat=currentChatId();
    if(!chat || id<0 || ctx?.chat?.[id]?.is_user || active(ctx) || doc.querySelector('#mes_stop')?.offsetWidth) return '请等待当前回复完成';
    const read=api('getVariables'),update=api('updateVariablesWith');
    if(!read || !update) return '无法读写当前楼层';
    const options={type:'message',message_id:id};
    const s=read(options)?.stat_data,a=s?.主角?.投资;
    if(s?.世界?.当前校区!=='香港大学'||!a?.已开启) return '当前楼层未启用港美股投资';
    const swipe=ctx?.chat?.[id]?.swipe_id,version=revision,signature=stamp(s);
    const current=()=>!disposed && !hkDesk && version===revision && currentChatId()===chat &&
      getLastFloorId()===id && context()?.chat?.[id]?.swipe_id===swipe && !active(context()) &&
      !doc.querySelector('#mes_stop')?.offsetWidth;
    const positions=normalizePortfolio(a).持仓;
    const tasks=[];
    for(const [k,h] of Object.entries(positions)){
      if(!k || stockCode(k)!==k) continue;
      const end=hkCutoff(s.世界,hkCurrency(k)==='美元');
      const key=[chat,k,end,h.报价日,h.现价].join('|');
      if(h.报价日>end || (!force && (checked.get(key)||0)>Date.now())) continue;
      tasks.push({k,end,key,h});
    }
    if(!tasks.length) return '没有待更新的持仓';
    pending=true;
    try{
      const orders=[],checks=[];
      let offline=0;
      for(let i=0;i<tasks.length;i+=4){
        if(!current()) return '存档已变化，取消更新';
        await Promise.all(tasks.slice(i,i+4).map(async({k,end,key,h})=>{
          const {rows,name,online}=await hkHistory(appWindow,k,end);
          const last=rows.at(-1);
          if(!online) offline++;
          const expires=Date.now()+(online && last?.[0]===end?86400000:online?3600000:300000);
          checks.push([key,expires]);
          if(!last || last[0]<h.报价日 || (last[0]===h.报价日 && last[1]===h.现价 && h.名称!==k)) return;
          checks.push([[chat,k,end,last[0],last[1]].join('|'),expires]);
          orders.push({操作:'报价',代码:k,名称:name,行情日:last[0],价格:last[1]});
        }));
      }
      if(!current() || stamp(read(options)?.stat_data)!==signature) return '存档已变化，取消更新';
      if(orders.length){
        let expected;
        await update(vars=>{
          const state=vars.stat_data;
          if(!current() || stamp(state)!==signature) throw Error('持仓或楼层已变化');
          const player={...state.主角};
          hkSettle(player,orders,state.世界.日期,true);
          if(a.提示) player.投资.提示=a.提示;
          state.主角.投资=player.投资;
          expected=stamp(state);
          return vars;
        },options);
        if(!current() || !expected || stamp(read(options)?.stat_data)!==expected) return '未确认保存，请重新核对';
        appWindow.dispatchEvent(new appWindow.CustomEvent('jy-wallet-changed',{detail:id}));
      }
      if(checked.size>512) checked.clear();
      for(const [k,t] of checks) checked.set(k,t);
      return '已核对 '+tasks.length+' 只持股，更新 '+orders.length+' 只'+(offline?'，'+offline+' 只使用本地记录':'');
    } finally { pending=false; }
  }
  const safe=async force=>{
    try { return await updateClose(force); }
    catch(error){ console.warn('[港美股收市]',error); return '收市更新失败，请检查行情或楼层'; }
  };
  const schedule=()=>{
    revision++;
    appWindow.clearTimeout(timer);
    timer=appWindow.setTimeout(()=>safe(false),1800);
  };
  const subs=['MESSAGE_SWIPED','GENERATION_ENDED','MESSAGE_RECEIVED']
    .filter(key=>events?.[key]).map(key=>eventOn?.(events[key],schedule));
  const interval=appWindow.setInterval(()=>safe(false),60000);
  schedule();
  const {SlashCommandParser:parser,SlashCommand:command}=context()||{};
  let registered;
  if(parser?.addCommandObject && command?.fromProps && !parser.commands?.['jy-close']){
    registered=command.fromProps({name:'jy-close',helpString:'按剧情日期核对港美股持仓收盘价',callback:async()=>{
      const result=await safe(true);
      appWindow.toastr?.info(result);
      return result;
    }});
    parser.addCommandObject(registered);
  }
  return {schedule,stop(){
    disposed=true;
    appWindow.clearInterval(interval);
    appWindow.clearTimeout(timer);
    for(const sub of subs) sub?.stop?.();
    if(registered && parser.commands?.['jy-close']===registered) delete parser.commands['jy-close'];
  }};
}
