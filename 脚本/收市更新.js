// 只对最新回复的持仓估值。定时检查弥补生成结束早于 MVU 写回、浏览器休眠和断网。
function startClosingPrices(){
  let disposed=false, pending=false, timer, revision=0;
  const checked=new Map();
  const context=()=>appWindow.SillyTavern?.getContext?.();
  const active=ctx=>ctx?.streamingProcessor && !ctx.streamingProcessor.isFinished && !ctx.streamingProcessor.isStopped;
  const stamp=state=>JSON.stringify([state?.世界?.当前校区,state?.世界?.日期,state?.世界?.时间段,state?.主角?.钱包,state?.主角?.投资]);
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
    const projected=normalizePortfolio(a);

    const positions=projected.持仓;
    const pendingOrders=Array.isArray(a.待结算)?a.待结算:[];
    const pendingNeed=new Set();
    for(const o of pendingOrders){
      if((o?.操作==='买入'||o?.操作==='卖出') && o?.价格==null){
        const k=stockCode(o.代码);
        if(k) pendingNeed.add(k);
      }
    }
    const tasks=[], taskCodes=new Set();
    for(const k of pendingNeed){
      const end=hkCutoff(s.世界,hkCurrency(k)==='美元');
      const key=[chat,'pending',k,end].join('|');
      if(!force && (checked.get(key)||0)>Date.now()) continue;
      tasks.push({k,end,key,h:positions[k],forPending:true});
      taskCodes.add(k);
    }
    for(const [k,h] of Object.entries(positions)){
      if(!k || stockCode(k)!==k || taskCodes.has(k)) continue;
      const end=hkCutoff(s.世界,hkCurrency(k)==='美元');
      const key=[chat,k,end,h.报价日,h.现价].join('|');
      if(h.报价日>end || (!force && (checked.get(key)||0)>Date.now())) continue;
      tasks.push({k,end,key,h,forPending:false});
      taskCodes.add(k);
    }
    const incomeKey=[chat,'div',stockDay(s.世界.日期),JSON.stringify(a.股息?.持股),Object.keys(a.股息?.到账||{}).length].join('|');
    const initialize=!a.股息 && Object.keys(positions).length>0;
    const checkIncome=initialize || (Object.keys(a.股息?.持股||{}).length && (force || !(checked.get(incomeKey)>Date.now())));
    if(!checkIncome && !tasks.length && !pendingOrders.length) return '没有待更新的持仓';
    if(!checkIncome && !tasks.length && pendingNeed.size) return '待联网获取行情后结算';
    pending=true;
    try{
      await loadSplitCalendar(appWindow,Object.keys(positions).concat([...pendingNeed]),force);
      if(!current()) return '存档已变化，取消更新';
      const split=applySplits(projected,s.世界.日期,appWindow);
      const quoteOrders=[], checks=[], fetched=new Map(),prices=new Map();
      const plan=checkIncome||split?await dividendPlan(appWindow,projected,s.世界.日期,force):{due:[],errors:[]};
      if(checkIncome) checks.push([incomeKey,Date.now()+(plan.errors.length?300000:3600000)]);
      if(plan.due.length && a.股息?.再投){
        for(const {k} of plan.due){
          if(!positions[k] || taskCodes.has(k)) continue;
          const end=hkCutoff(s.世界,hkCurrency(k)==='美元');
          if(positions[k].报价日===end) prices.set(k,[end,positions[k].现价]);
        }
      }
      const offline=[];
      let nextIdx=0;
      const runWorker=async()=>{
        while(nextIdx<tasks.length){
          if(!current()) return;
          const {k,end,key,h,forPending}=tasks[nextIdx++];
          const {rows,name,online,tradable}=await hkHistory(appWindow,k,end,h,'auto',projected.股息,force);
          const row=rows.at(-1);
          const last=row?.[0]<latestSplit(projected,k)?null:row;
          if(!online) offline.push(k+' '+(last?.[0]||h?.报价日||'无报价'));
          if(tradable && last && last[0]>=(h?.报价日||'')) prices.set(k,last);
          fetched.set(k,{last:tradable?last:null,name});
          if(forPending){
            if(!tradable) checks.push([key,Date.now()+300000]);
            if(h && last && !(last[0]<h.报价日 || (last[0]===h.报价日 && last[1]===h.现价 && h.名称!==k))){
              quoteOrders.push({操作:'报价',代码:k,名称:name,行情日:last[0],价格:last[1]});
            }
            continue;
          }
          const expires=Date.now()+(online && last?.[0]===end?86400000:online?3600000:300000);
          checks.push([key,expires]);
          if(!last || last[0]<h.报价日 || (last[0]===h.报价日 && last[1]===h.现价 && h.名称!==k)) continue;
          checks.push([[chat,k,end,last[0],last[1]].join('|'),expires]);
          quoteOrders.push({操作:'报价',代码:k,名称:name,行情日:last[0],价格:last[1]});
        }
      };
      await Promise.all(Array.from({length:Math.min(8,tasks.length)},runWorker));
      if(!current()) return '存档已变化，取消更新';
      if(!current() || stamp(read(options)?.stat_data)!==signature) return '存档已变化，取消更新';
      const missingCodes=[...pendingNeed].filter(k=>!fetched.get(k)?.last);
      const canSettlePending=pendingOrders.length>0 && missingCodes.length===0;
      const missingHint=missingCodes.length?'待获取行情结算：'+missingCodes.join('、')+'（联网或执行 /jy-close 后自动结算）':'';
      const needWrite=split || initialize || plan.due.length || canSettlePending || quoteOrders.length>0 || (missingHint && a.提示!==missingHint);
      let pendingResult='';
      if(needWrite){
        const filledPending=canSettlePending?pendingOrders.map(o=>{
          if(!['买入','卖出'].includes(o.操作) || o.价格!=null) return {...o};
          const k=stockCode(o.代码), info=fetched.get(k);
          return {...o,代码:k,名称:o.名称||info.name,价格:info.last[1],行情日:info.last[0]};
        }):[];
        let expected;
        await update(vars=>{
          const state=vars.stat_data;
          if(!current() || stamp(state)!==signature) throw Error('持仓或楼层已变化');
          const player=JSON.parse(JSON.stringify(state.主角));
          if(split){ player.投资=projected; hkSettle(player,[],state.世界.日期); }
          let pendingNotice='';
          if(filledPending.length){
            try{
              hkSettle(player,filledPending,state.世界.日期,true);
              delete player.投资.待结算;
              const summary=filledPending.filter(o=>o.操作==='买入'||o.操作==='卖出')
                .map(o=>o.操作+' '+(o.名称||o.代码)+' × '+o.股数+' 股 @ '+o.价格.toFixed(2)+' '+hkCurrency(o.代码)).join('、');
              const fxNote=player.投资.提示?'（'+player.投资.提示+'）':'';
              pendingNotice=summary?'已按行情自动结算：'+summary+fxNote:(player.投资.提示||'');
              if(pendingNotice) player.投资.提示=pendingNotice;
              pendingResult='已自动结算 '+filledPending.length+' 笔交易';
            }catch(e){
              delete player.投资.待结算;
              pendingNotice='待结算未成交：'+e.message;
              player.投资.提示=pendingNotice;
              pendingResult=pendingNotice;
            }
          }
          const remainingQuotes=quoteOrders.filter(q=>{
            const pos=player.投资.持仓?.[q.代码];
            return pos && (q.行情日>(pos.报价日||'') || (q.行情日===pos.报价日 && (pos.现价!==q.价格 || pos.名称===q.代码)));
          });
          if(remainingQuotes.length){
            hkSettle(player,remainingQuotes,state.世界.日期,true);
            if(pendingNotice) player.投资.提示=pendingNotice;
            else if(missingHint) player.投资.提示=missingHint;
            else if(a.提示) player.投资.提示=a.提示;
          } else if(missingHint){
            player.投资.提示=missingHint;
          }
          if(initialize) trackShares(player.投资,state.世界.日期);
          applyDividends(player,plan,state.世界.日期,prices);
          state.主角.钱包=player.钱包;
          state.主角.投资=player.投资;
          syncPlayerAssets(state);
          expected=stamp(state);
          return vars;
        },options);
        if(!current() || !expected || stamp(read(options)?.stat_data)!==expected) return '未确认保存，请重新核对';
        appWindow.dispatchEvent(new appWindow.CustomEvent('jy-wallet-changed',{detail:id}));
      }
      if(checked.size>512) checked.clear();
      for(const [k,t] of checks) checked.set(k,t);
      if(pendingOrders.length){
        if(missingCodes.length) return missingHint;
        return pendingResult+(quoteOrders.length?'，更新 '+quoteOrders.length+' 只持股估值':'');
      }
      return (plan.due.length?'股息到账 '+plan.due.length+' 笔，':'')+(plan.errors.length?'股息待核实 '+plan.errors.length+' 项，':'')+'已核对 '+tasks.length+' 只持股，更新 '+quoteOrders.length+' 只'+(offline.length?'，未核实最新收盘价：'+offline.join('、'):'');
    } finally { pending=false; }
  }
  const safe=async force=>{
    try { return await updateClose(force); }
    catch(error){ console.warn('[港美股收市]',error); return '收市更新失败，请检查行情或楼层'; }
  };
  const schedule=()=>{
    revision++;
    appWindow.clearTimeout(timer);
    timer=appWindow.setTimeout(()=>safe(false),600);
  };
  const subs=['MESSAGE_SWIPED','GENERATION_ENDED','MESSAGE_RECEIVED']
    .filter(key=>events?.[key]).map(key=>eventOn?.(events[key],schedule));
  const mvuDone=appWindow.Mvu?.events?.VARIABLE_UPDATE_ENDED;
  if(mvuDone) subs.push(eventOn?.(mvuDone,schedule));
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
