let hkDesk;
function closeHkDesk(){
  hkDesk?.remove();
  hkDesk=null;
}
function openHkDesk(){
  const live=readLiveStatData();
  if(!live.chatId || live.stat?.世界?.当前校区!=='香港大学' || !live.stat.主角) return warn('请先完成港大开局。');
  closeHkDesk();
  const modal=hkDesk=doc.createElement('dialog');
  modal.id='jy-invest';
  modal.style.cssText='width:min(960px,96vw);max-width:96vw;max-height:92dvh;padding:0;border:0;border-radius:18px;background:#f4f5f9;color:#19253a;margin:auto;overflow:auto;box-shadow:0 24px 80px #09142666';
  doc.body.append(modal);
  const root=doc.createElement('div');
  modal.append(root);
  const ui=root.attachShadow({mode:'open'});
  const money=x=>x.toLocaleString('zh-HK',{minimumFractionDigits:2,maximumFractionDigits:2});
  const signed=x=>(x>0?'+':'')+money(x);
  const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const rate='固定剧情汇率 · 1 人民币 = 1.08 港币 · 1 美元 = 7.80 港币';
  const fxHelp='先扣本币，差额按港币、人民币、美元顺序补兑，扣款向上取整到分。';
  const pendingCodes=(live.stat.主角.投资?.待结算||[]).map(o=>stockCode(o?.代码)).filter(Boolean);
  const watchKey='jy:watch:v1:'+live.chatId;
  const initial=[...pendingCodes,...Object.keys(live.stat.主角.投资?.持仓||{}),...Object.keys(HK_DEFAULTS)];
  let saved;
  try { saved=JSON.parse(appWindow.localStorage.getItem(watchKey)); } catch {}
  const stocks=[...new Set((Array.isArray(saved?.codes)?saved.codes:initial).filter(k=>k && stockCode(k)===k))];
  const aliases=new Map(stocks.map(k=>[k,String(saved?.names?.[k]||'').slice(0,40)]));
  function saveWatch(){
    try { appWindow.localStorage.setItem(watchKey,JSON.stringify({codes:stocks,names:Object.fromEntries(aliases)})); }
    catch { report='浏览器无法保存，自选更改仅本次有效'; }
  }
  const watchName=k=>aliases.get(k)||quote(k).name;
  const allCodes=()=>[...new Set([...stocks,...pendingCodes,...Object.keys(view.stat.主角.投资.持仓)])].filter(k=>k && stockCode(k)===k);
  const quotes=new Map();
  function quote(k){
    const a=view.stat.主角.投资;
    const h=a.持仓[k], q=quotes.get(k);
    const heldDay=h?.报价日||a.报价日?.[k]||'';
    const heldPrice=h?.现价??a.行情?.[k];
    const name=h?.名称 && h.名称!==k?h.名称:q?.name||HK_DEFAULTS[k]?.[0]||k;
    if(heldPrice && heldDay>=(q?.day||'')) return {name,price:heldPrice,day:heldDay};
    return {...q,name};
  }
  const style=`<style>
    *{box-sizing:border-box}main{font:14px/1.55 system-ui,sans-serif;font-variant-numeric:tabular-nums;padding:22px;color:#19253a}
    header,section,.pair{display:flex;align-items:center;justify-content:space-between;gap:12px}
    h2,h3,p{margin:0}h2{font:600 24px/1.5 Georgia,"Songti SC",serif}h3{font-size:15px;margin-bottom:10px}
    button,input,select{font:inherit;color:inherit;border:1px solid #d8dfea;border-radius:9px;padding:9px 12px;background:white;min-height:42px}
    input{width:100%;min-width:0;margin:6px 0}button{cursor:pointer;font-weight:600}button:disabled{opacity:.46;cursor:default}
    button:hover:not(:disabled),button[aria-pressed=true]{border-color:#7562b9;background:#f1edff;color:#44308e}
    button.primary{background:#493599;color:white;border-color:#493599}small,footer{display:block;font-size:12px;color:#59677c}footer{margin-top:14px}
    article{background:white;padding:16px;border:1px solid #e2e5ee;border-radius:14px;min-width:0}
    .hero{margin:14px 0;background:linear-gradient(116deg,#182943,#403675);color:white;display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:14px}
    .hero small{color:#ccd3ef}.hero b{font-size:19px;overflow-wrap:anywhere}.sum{font-size:27px;font-weight:650}
    .grid{display:grid;grid-template-columns:1fr 1.3fr;gap:12px;align-items:start}
    .list{display:grid;gap:4px;margin-top:10px}.list button,.row{width:100%;display:flex;justify-content:space-between;text-align:left;align-items:center;gap:8px}
    .row{border-top:1px solid #eef0f5;padding:10px 0}.row span:last-child,.list button span:last-child{text-align:right}
    .row button{padding:5px}.up{color:#00755e}.down{color:#af384f}.hero .up{color:#78ebc8}.hero .down{color:#ffb5bf}
    svg{display:block;width:100%;height:104px;margin:8px 0}.pair>*{flex:1}.stack{display:grid;gap:12px;min-width:0}
    output{display:block;margin:10px 0;font-weight:550;color:#533e97;overflow-wrap:anywhere}
    .watch{display:flex;gap:5px;align-items:center;min-width:0}.watch [data-stock]{flex:1;min-width:0;overflow-wrap:anywhere}
    .watch .edit,.watch .remove{width:auto;min-height:44px;padding:6px;font-size:13px}.remove{color:#a73449}
    .list form{background:#f5f3fd;border-radius:10px;padding:10px;grid-column:1/-1}.list form .pair{gap:5px}
    .list form button{justify-content:center;min-height:44px}.watchhead{margin:6px 0 12px}
    .feeds{margin-bottom:12px}.feeds section{flex-wrap:wrap;gap:8px}.feeds label{flex:1;min-width:0;color:#59677c;font-size:12px}.feeds select{display:block;width:100%;margin-top:3px;font-size:14px;color:#19253a}.feeds section{align-items:end}
    .feeds button,.feeds select{min-height:44px}.feeds summary{cursor:pointer;padding:9px 0;font-weight:600}
    .feeds details{margin-top:6px}.feeds .results{max-height:220px;overflow:auto;overscroll-behavior:contain}
    .feeds .results div{padding:7px 0;border-top:1px solid #e2e5ee;overflow-wrap:anywhere}.feeds .issue{color:#914515}
    @media(max-width:650px){.feeds label{flex-basis:45%}.feeds button{flex:1;padding:8px}}
    @media(max-width:650px){main{padding:12px}.grid{grid-template-columns:1fr}.hero{grid-template-columns:1fr 1fr}.hero div:first-child{grid-column:1/-1}.list{grid-template-columns:minmax(0,1fr)}.list button{display:block;padding:7px;font-size:13px}.list button span:last-child{text-align:left}article{padding:12px}.sum{font-size:23px}h2{font-size:20px}}
  </style>`;
  let selected=stocks[0]||'',busy=false,view=live,report='',series={},qty=1;
  let market=selected?hkCurrency(selected):'港币',editing='';
  const choose=k=>{selected=k||'';if(k) market=hkCurrency(k);qty=1;editing='';};
  const visibleStocks=()=>stocks.filter(k=>hkCurrency(k)===market);
  const modes={美元:'auto',港币:'auto'};
  let details='',income={waiting:[],errors:[]};
  function feedSelect(currency){
    const market=currency==='美元'?'美股':'港股';
    const options=[['auto','自动换源'],['tencent','腾讯'],currency==='美元'?['dolt','DoltHub']:['east','东方财富'],['analysis','Stock Analysis']];
    return `<label>${market}行情源<select data-feed="${currency}">${options.map(([id,label])=>`<option value="${id}" ${modes[currency]===id?'selected':''}>${label}</option>`).join('')}</select></label>`;
  }
  const get=s=>ui.querySelector(s);
  const tone=n=>n<0?'down':n>0?'up':'';
  const fingerprint=s=>JSON.stringify([s?.世界?.当前校区,s?.世界?.日期,s?.世界?.时间段,s?.主角?.钱包,s?.主角?.投资]);
  function check(){
    const next=readLiveStatData();
    const ctx=appWindow.SillyTavern.getContext();
    if(hkDesk!==modal || live.chatId!==next.chatId || next.floorId!==view.floorId ||
        fingerprint(view.stat)!==fingerprint(next.stat) || ctx.chat?.[view.floorId]?.swipe_id!==swipe)
      throw Error('存档已变化，请关闭后重新打开。');
    if(ctx.streamingProcessor && !ctx.streamingProcessor.isFinished && !ctx.streamingProcessor.isStopped ||
       ctx.chat?.at(-1)?.is_user || doc.querySelector('#mes_stop')?.offsetWidth)
      throw Error('请等当前回复完成再操作。');
  }
  const swipe=appWindow.SillyTavern.getContext().chat?.[live.floorId]?.swipe_id;
  async function write(fn){
    check();
    const update=api('updateVariablesWith');
    if(!update) throw Error('酒馆助手不可写');
    const options={type:'message',message_id:view.floorId};
    let expected;
    await update(vars=>{
      check();
      if(fingerprint(vars.stat_data)!==fingerprint(view.stat)) throw Error('当前楼层已变化');
      const copy=JSON.parse(JSON.stringify(vars.stat_data.主角));
      fn(copy);
      syncPlayerAssets({世界:vars.stat_data.世界,主角:copy});
      vars.stat_data.主角=copy;
      expected=fingerprint(vars.stat_data);
      return vars;
    },options);
    view=readLiveStatData();
    if(view.chatId!==live.chatId || view.floorId!==options.message_id || expected!==fingerprint(view.stat)) throw Error('未能核实保存结果，请重新打开。');
    appWindow.dispatchEvent(new appWindow.CustomEvent('jy-wallet-changed',{detail:view.floorId}));
  }
  async function refresh(keys=stocks,forceIncome=false,forceQuotes=forceIncome){
    const a=normalizePortfolio(view.stat.主角.投资);
    const heldOrPending=[...new Set([...pendingCodes,...Object.keys(a.持仓)])].filter(k=>k && stockCode(k)===k);
    const failed=await loadSplitCalendar(appWindow,heldOrPending,forceIncome);
    check();
    const split=applySplits(a,view.stat.世界.日期,appWindow);
    const orders=[],prices=new Map();
    const incomeRequest=dividendPlan(appWindow,a,view.stat.世界.日期,forceIncome);
    let online=0;
    const priority=new Set([selected,...heldOrPending]);
    const queue=keys.map((k,idx)=>({k,idx})).sort((x,y)=>Number(priority.has(y.k))-Number(priority.has(x.k)));
    const result=new Array(keys.length);
    let nextIdx=0,done=0;
    const outEl=get('output');
    if(outEl && keys.length) outEl.textContent='正在拉取行情 · 0 / '+keys.length;
    const runWorker=async()=>{
      while(nextIdx<queue.length){
        check();
        const {k,idx}=queue[nextIdx++];
        result[idx]=await hkHistory(appWindow,k,hkCutoff(view.stat.世界,hkCurrency(k)==='美元'),a.持仓[k],modes[hkCurrency(k)],a.股息,forceQuotes);
        done++;
        if(outEl) outEl.textContent='正在拉取行情 · '+done+' / '+keys.length;
      }
    };
    await Promise.all(Array.from({length:Math.min(8,queue.length)},runWorker));
    check();
    income=await incomeRequest;
    check();
    const issues=result.filter(r=>!r.online).length;
    details='<details '+(issues?'open':'')+'><summary>行情明细 · '+(issues?issues+' 只未核实':'全部正常')+'</summary><div class="results">'+
      result.map(({source,errors,rows,online},i)=>{
        const k=keys[i],last=rows.at(-1);
        return '<div><b>'+esc(k)+'</b> · '+esc(source)+' · '+esc(last?last[0]+' · '+money(last[1]):'暂无日线')+
          (online?'':'<small class="issue">'+esc(errors.join(' / ')||'未取得近期收盘价')+'</small>')+'</div>';
      }).join('')+'</div></details>';
    result.forEach(({online:ok,rows,name,tradable},i)=>{
      const k=keys[i],latest=rows.at(-1);
      series[k]=rows;
      if(ok) online++;
      quotes.delete(k);
      if(!latest || latest[0]<latestSplit(a,k)) return;
      quotes.set(k,{name,tradable,day:latest[0],price:latest[1]});
      const h=a.持仓[k];
      if(tradable && latest[0]>=(h?.报价日||'')) prices.set(k,latest);
      if(!h || latest[0]<(h.报价日||'') || (latest[0]===h.报价日 && h.现价===latest[1] && h.名称!==k)) return;
      orders.push({操作:'报价',代码:k,名称:name,价格:latest[1],行情日:latest[0]});
    });
    const pendingOrders=Array.isArray(a.待结算)?a.待结算:[];
    const canSettlePending=pendingOrders.length>0 && pendingOrders.every(o=>!['买入','卖出'].includes(o?.操作) || o?.价格!=null || quotes.get(stockCode(o.代码))?.tradable);
    if(split || orders.length || canSettlePending || income.due.length || (!a.股息 && Object.keys(a.持仓).length)) await write(p=>{
      const lastNotice=p.投资.提示;
      if(split){p.投资=a;hkSettle(p,[],view.stat.世界.日期);}
      let pendingNotice='';
      if(canSettlePending){
        const filled=pendingOrders.map(o=>{
          if(!['买入','卖出'].includes(o.操作) || o.价格!=null) return {...o};
          const k=stockCode(o.代码), q=quotes.get(k);
          return {...o,代码:k,名称:o.名称||q.name,价格:q.price,行情日:q.day};
        });
        try{
          hkSettle(p,filled,view.stat.世界.日期,true);
          delete p.投资.待结算;
          const summary=filled.filter(o=>o.操作==='买入'||o.操作==='卖出')
            .map(o=>o.操作+' '+(o.名称||o.代码)+' × '+o.股数+' 股 @ '+o.价格.toFixed(2)+' '+hkCurrency(o.代码)).join('、');
          const fxNote=p.投资.提示?'（'+p.投资.提示+'）':'';
          pendingNotice=summary?'已按行情自动结算：'+summary+fxNote:(p.投资.提示||'');
          if(pendingNotice) p.投资.提示=pendingNotice;
        }catch(e){
          delete p.投资.待结算;
          pendingNotice='待结算未成交：'+e.message;
          p.投资.提示=pendingNotice;
        }
      }
      const remainingQuotes=orders.filter(q=>{
        const pos=p.投资.持仓?.[q.代码];
        return pos && (q.行情日>(pos.报价日||'') || (q.行情日===pos.报价日 && (pos.现价!==q.价格 || pos.名称===q.代码)));
      });
      if(remainingQuotes.length){
        hkSettle(p,remainingQuotes,view.stat.世界.日期,true);
        if(pendingNotice) p.投资.提示=pendingNotice;
        else if(lastNotice) p.投资.提示=lastNotice;
      }
      trackShares(p.投资,view.stat.世界.日期);
      applyDividends(p,income,view.stat.世界.日期,prices);
    });
    report=new Date().toLocaleTimeString('zh-CN')+' · 联网核实 '+online+' / '+keys.length+(online<keys.length?' · 其余保留原记录':'')+(failed.some(k=>a.持仓[k])?' · 拆并股日历使用本地记录':'');
  }
  function chart(points){
    if(points.length<2) return '<p>暂无连续记录</p>';
    const lo=Math.min(...points),span=Math.max(...points)-lo;
    const path=points.map((p,i)=>i*400/(points.length-1)+','+(span?94-(p-lo)*84/span:50)).join(' ');
    return '<svg viewBox="0 0 400 104" preserveAspectRatio="none" aria-label="走势"><path d="M0 10H400M0 52H400M0 94H400" stroke="#e3e6ef"/><polyline fill="none" stroke="#6954bc" stroke-width="2.5" points="'+path+'"/></svg>';
  }
  function render(){
    const p=view.stat.主角,a=p.投资,w=p.钱包||{};
    const head=style+`<main><header><div><small>香港大学　/　投资 DLC　 ·　${esc(view.stat.世界.日期)}</small><h2>港美股交易室</h2></div><button data-do="close">关闭</button></header>`;
    const foot=`<footer>${rate}<br>${fxHelp}<br>剧情交易 · 手动选源仅本次打开有效，后台收市自动换源。按整股撮合，未计交易费。美股自动查拆并股，港股可手动补录。</footer>`;
    if(!a?.已开启){
      ui.innerHTML=head+`<article style="margin-top:16px"><h3>${a?'恢复投资':'确认角色现金余额'}</h3>
        <p>使用当前存档的钱包。已有余额保留，未设币种可填入起始现金。开启后向腾讯、Stock Analysis、DoltHub 或东方财富查询代码和日期对应的历史收盘价，买股本币不足时自动按汇率补兑。</p>
        ${Object.keys(HK_FX).map(k=>`<label>${k}<input data-fund="${k}" type="number" min="0" step="0.01" value="${w[k]??0}" ${w[k]!=null?'disabled':''}></label>`).join('')}
        <button class="primary" data-do="enable">启用并读取行情</button><output role="status"></output></article>`+foot+'</main>';
      return;
    }
    const pos=a.持仓[selected],cur=market,price=quote(selected).price,rows=series[selected]||[];
    const stat=(title,value)=>`<div><small>${title}</small><b>${value}</b></div>`;
    const basis=performanceBasis(a);
    const dividends=dividendIncome(a),ledger=a.股息||{};
    const received=Object.entries(ledger.到账||{}).sort(([,x],[,y])=>y.日期.localeCompare(x.日期));
    const incomeDetails=received.map(([id,r])=>{
      const [code,ex]=id.split('@');
      return `<div class="row"><span>${esc(code)} · ${r.股数} 股<small>除息 ${esc(ex)} · 到账 ${esc(r.日期)}</small></span>
      <span>${hkCurrency(code)} ${money(r.净额)}<small>预扣 ${money(r.税前-r.净额)}${r.再投?' · 再投 '+r.再投+' 股':''}</small></span></div>`;
    }).join('');
    const pnl=(n,cost)=>`<span class="${tone(n)}">${signed(n)} · ${returnRate(n,cost)}</span>`;
    const holding=Object.entries(a.持仓).filter(([k])=>stockCode(k)===k).map(([k,h])=>{
      const cost=Math.round(averageEntry(h)*h.股数*100)/100;
      const gain=Math.round((quote(k).price*h.股数-cost)*100)/100;
      const sold=basis.book[k],incomeNet=dividendIncome(a,k);
      return `<div class="row"><button data-stock="${k}">${esc(quote(k).name)}<small>${k} · ${hkCurrency(k)}</small></button>
        <span>${h.股数} 股 · 均价 ${averageEntry(h).toLocaleString('zh-HK',{minimumFractionDigits:2,maximumFractionDigits:4})}
        <small>现价 ${money(quote(k).price)} · ${esc(quote(k).day)}</small>
        <small>浮动 ${pnl(gain,cost)}</small>
        ${incomeNet?`<small>税后股息 ${money(incomeNet)}</small>`:''}
        ${(sold||incomeNet)&&!basis.incomplete?`<small>累计 ${pnl(gain+(sold?.盈亏||0)+incomeNet,cost+(sold?.本金||0))}</small>`:''}</span></div>`;
    }).join('');
    const realized=Object.entries(basis.book).map(([k,h])=>`<div class="row"><span>${esc(k)} · ${hkCurrency(k)}</span><span>${pnl(h.盈亏,h.本金)}</span></div>`).join('');
    ui.innerHTML=head+`<article class="hero">
      <div><small>总资产折港元</small><div class="sum">${money(hkCashValue(w)+a.市值)}</div></div>
      ${stat('投资市值 · HKD',money(a.市值))}${stat('累计盈亏 · HKD',pnl(a.总盈亏,basis.total))}
      ${Object.keys(HK_FX).map(k=>stat(k+'现金',money(w[k]))).join('')}
      </article><article class="feeds">
      <h3>收盘行情</h3>
      <section>${feedSelect('美元')}${feedSelect('港币')}
      <button data-do="single" ${selected?'':'disabled'}>刷新 ${esc(selected)}</button><button class="primary" data-do="refresh">拉取最新行情</button></section>
      <small>剧情截止 · 美股 ${hkCutoff(view.stat.世界,true)}　港股 ${hkCutoff(view.stat.世界,false)}</small>
      <div role="status">${esc(report)}</div>${details}</article>
      <article class="feeds"><h3>股息 · 税后累计 HKD ${money(dividends)}　股息收益率 ${returnRate(dividends,basis.total)}</h3>
      ${income.waiting.map(r=>`<small>${esc(r.k)} · ${r.qty} 股 × ${r.amount} ${hkCurrency(r.k)} · ${r.pay} 待派</small>`).join('')}
      ${income.errors.length?`<details><summary class="issue">股息查询提示 · ${income.errors.length} 项</summary>${income.errors.map(e=>`<small>${esc(e)}</small>`).join('')}</details>`:''}
      <details data-income><summary>到账明细（${received.length}）与分红设置</summary>
      <section>${['美元','港币'].map(c=>`<label>${c==='美元'?'美股':'港股'}预扣税率 %<input type="number" min="0" max="100" step="0.01" required data-tax="${c}" value="${ledger.税率?.[c]??0}"></label>`).join('')}
      <label style="display:flex;align-items:center;gap:6px"><input type="checkbox" style="width:18px" data-drip ${ledger.再投?'checked':''}>股息再投资</label>
      <button data-do="income">保存设置</button></section>
      <small>设置对之后到账的股息生效。再投只买整股，已清仓或缺少有效报价时留作现金。</small>
      <div class="results">${incomeDetails||'<small>暂无到账记录</small>'}</div></details></article>
      <form data-lookup style="display:flex;align-items:center;gap:8px">
        <input aria-label="股票代码或列表内名称" maxlength="60" placeholder="输入代码，如 02800、SPY、BRK.B，或列表内名称" autocomplete="off" required>
        <button style="flex:none" type="submit">查询并添加</button>
      </form>
      <output role="status">${esc(a.提示)}</output>
      <div class="grid"><article>
      <section class="watchhead"><b>我的自选 · ${visibleStocks().length}</b><button data-add>＋ 添加</button></section>
      <div class="pair"><button data-market="港币" aria-pressed="${cur==='港币'}">港股 · HKD</button><button data-market="美元" aria-pressed="${cur==='美元'}">美股 · USD</button></div>
      <div class="list" style="max-height:425px;overflow:auto">
      ${editing==='new'?watchForm():''}
      ${visibleStocks().map(k=>editing===k?watchForm():`<div class="watch">
        <button data-stock="${k}" aria-pressed="${selected===k}"><span>${esc(watchName(k))}<small>${k}${a.持仓[k]?' · 持仓':''}</small></span><span>${quote(k).price?money(quote(k).price):'—'}<small>${esc(quote(k).day||'暂无报价')}</small></span></button>
        <button class="edit" data-edit="${k}" aria-label="修改 ${k}">修改</button>
        <button class="remove" data-remove="${k}" aria-label="移除 ${k}">移除</button></div>`).join('')||(!editing?'<small>暂无自选，点击添加或查询股票代码。</small>':'')}
      </div><small>移除自选不影响持仓、估值与股息。</small>
      </article><div class="stack"><article>
      <section><h2>${selected?esc(watchName(selected))+' · '+selected:'请选择股票'}</h2><b>${cur} ${price?money(price):'—'}</b></section>
      <small>${rows.length?'历史收盘 · '+esc(rows[0][0])+' 至 '+esc(rows.at(-1)[0]):'暂无历史曲线'}</small>
      ${chart(rows.map(r=>r[1]))}
      ${pos?`<details data-splits><summary style="cursor:pointer;padding:10px 0">拆并股记录与补录 · ${selected}</summary>
      ${Object.entries(ledger.拆并||{}).filter(([id])=>id.startsWith(selected+'@')).map(([id,[to,from]])=>`<small>${esc(id.split('@')[1])} · ${from} 股 → ${to} 股</small>`).join('')}
      <small>仅补录持有期间尚未处理的事件。按生效日顺序填写，股数和均价将立即调整。</small>
      <label>生效日<input data-ex type="date" max="${hkCutoff(view.stat.世界,cur==='美元')}"></label>
      <div class="pair"><label>原股数<input data-from type="number" min="1" value="1"></label><label>新股数<input data-to-shares type="number" min="1"></label></div>
      <button data-do="split">确认补录</button><small data-split-error role="alert"></small></details>`:''}
      <label>交易股数 · 可卖 ${pos?.股数||0} 股<input data-qty type="number" min="1" step="1" value="${qty}"></label>
      <small data-cost></small>
      <div class="pair" style="margin-top:10px"><button class="primary" data-do="buy" ${price?'':'disabled'}>买入</button><button data-do="sell" ${pos&&price?'':'disabled'}>卖出</button></div>
      ${pos && !Number.isInteger(pos.股数)?'<button data-do="liquidate">含零股全部卖出</button>':''}</article>
      <article><h3>持仓与收益 · HKD</h3><section style="flex-wrap:wrap"><span>浮动 ${pnl(a.浮盈,basis.open)}</span><span>已实现 ${pnl(a.已实现,basis.closed)}</span></section>
      <small>累计收益含浮动、已实现盈亏和税后股息。收益率以累计买入金额为基数。</small>
      ${basis.incomplete?'<small>旧档卖出成本不全，累计与已实现收益率暂缺。分股只列可核实的卖出记录。</small>':''}
      ${realized?'<details><summary style="cursor:pointer;padding:10px 0">已卖出 · 按股票汇总</summary>'+realized+'</details>':''}
      ${a.盈亏线.length>1?chart(a.盈亏线):''}${holding||'<small>暂无持仓</small>'}</article></div></div>
      <article style="margin-top:12px"><h3>最近五笔成交</h3>${a.最近成交.map(t=>`<div class="row"><span>${esc(t.日期)} · ${esc(t.操作)} ${esc(t.名称)} ${esc(t.代码)}</span><span>${t.股数} 股 × ${money(t.价格)} ${hkCurrency(t.代码)} ${t.盈亏!=null?pnl(t.盈亏,t.价格*t.股数-t.盈亏):''}</span></div>`).join('')||'<small>暂无成交</small>'}</article>
      ${foot}<button style="margin-top:14px" data-do="pause">暂停投资并保留持仓</button></main>`;
    if(selected) preview();
    if(editing){
      get('[data-alias]').value=aliases.get(editing)||'';
      get('[data-code]').focus();
    }
  }
  function watchForm(){
    return `<form data-watch><label>股票代码<input data-code required maxlength="16" placeholder="例如 SPY、00700" value="${editing==='new'?'':editing}"></label>
    <label>自选名称（可选）<input data-alias maxlength="40" placeholder="留空使用原名"></label>
    <div class="pair"><button type="button" data-cancel>取消</button><button class="primary" type="submit">保存</button></div>
    <small role="alert"></small></form>`;
  }
  function trade(side){
    const q=quote(selected);
    if((q.day||'')<latestSplit(view.stat.主角.投资,selected)) throw Error('请先更新拆并股后的行情');
    if(!quotes.get(selected)?.tradable && q.day && Date.parse(hkCutoff(view.stat.世界,hkCurrency(selected)==='美元'))-Date.parse(q.day)>4*86400000) throw Error('报价停在 '+q.day+'，请先更新行情');
    return [{操作:side,代码:selected,名称:quote(selected).name,股数:qty,价格:quote(selected).price,行情日:quote(selected).day}];
  }
  function preview(){
    qty=Number(get('[data-qty]').value);
    const copy=JSON.parse(JSON.stringify(view.stat.主角));
    try{
      const order=trade('买入');
      hkSettle(copy,order,view.stat.世界.日期);
      get('[data-cost]').textContent='买入预计 '+money(order[0].价格*qty)+' '+hkCurrency(selected)+' · '+(copy.投资.提示||'本币支付');
    }catch(e){get('[data-cost]').textContent='买入预览 · '+e.message;}
  }
  ui.addEventListener('change',e=>{if(e.target.matches('[data-feed]')) modes[e.target.dataset.feed]=e.target.value;});
  ui.addEventListener('input',e=>{if(e.target.matches('[data-qty]')) preview();});
  ui.addEventListener('submit',e=>{
    e.preventDefault();
    if(busy) return;
    if(e.target.matches('[data-watch]')){
      const code=stockCode(get('[data-code]').value),alias=get('[data-alias]').value.trim();
      if(!code || (code!==editing && stocks.includes(code))){
        get('[data-watch] [role=alert]').textContent=code?'代码已在自选中':'请输入有效的港股或美股代码';
        return;
      }
      if(editing==='new') stocks.unshift(code);
      else { stocks[stocks.indexOf(editing)]=code; aliases.delete(editing); }
      aliases.set(code,alias);
      choose(code);
      saveWatch();
      render();
      if(!quote(code).price) run('single');
    }else run('lookup');
  });
  async function run(action){
    if(busy) return;
    busy=true;
    const out=get('output');
    ui.querySelectorAll('input:not(:disabled)').forEach(i=>i.readOnly=true);
    const feeds=ui.querySelectorAll('[data-feed]');
    feeds.forEach(f=>f.disabled=true);
    out.textContent=['lookup','refresh','single','enable','auto'].includes(action)?'正在读取历史收盘价…':'正在结算…';
    try{
      check();
      if(action==='enable'){
        await write(p=>{
          p.钱包??={};
          for(const key of Object.keys(HK_FX)){
            const input=get('[data-fund="'+key+'"]');
            if(!input.checkValidity()||!Number.isFinite(input.valueAsNumber)||input.valueAsNumber>1e12) throw Error('请填写非负余额，最多两位小数');
            p.钱包[key]??=input.valueAsNumber;
          }
          p.投资??=hkAccount();
          p.投资.已开启=true;
        });
      }
      if(action==='lookup'){
        const input=get('[data-lookup] input').value.trim();
        const code=stocks.find(k=>watchName(k)===input||quote(k).name===input)||stockCode(input);
        if(!code) throw Error('请输入港股或美股代码，名称仅匹配当前列表。');
        await refresh([code],false,true);
        if(!quote(code).price){ report+=' · '+code+' 暂无报价，请核对代码或换源'; render(); return; }
        choose(code);
        if(!stocks.includes(code)){ stocks.unshift(code); saveWatch(); }
      }
      else if(action==='single') await refresh([selected],false,true);
      else if(action==='auto') await refresh(allCodes(),false,false);
      else if(action==='refresh'||action==='enable') await refresh(allCodes(),action==='refresh',true);
      else if(action==='income'){
        const rates={};
        for(const input of ui.querySelectorAll('[data-tax]')){
          const n=input.valueAsNumber;
          if(!Number.isFinite(n)||n<0||n>100||Math.abs(n*100-Math.round(n*100))>1e-6) throw Error('税率范围 0–100%，最多两位小数');
          rates[input.dataset.tax]=n;
        }
        const drip=get('[data-drip]').checked;
        await write(p=>{
          trackShares(p.投资,view.stat.世界.日期);
          Object.assign(p.投资.股息,{税率:rates,再投:drip});
        });
        report='股息设置已保存';
      }
      else if(action==='split'){
        const day=get('[data-ex]').value,to=get('[data-to-shares]').valueAsNumber,from=get('[data-from]').valueAsNumber;
        const latest=hkCutoff(view.stat.世界,hkCurrency(selected)==='美元');
        if(!day || day>latest || ![to,from].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=100000) || to===from)
          throw Error('请核对生效日和新旧股数');
        await write(p=>{
          if(day<=latestSplit(p.投资,selected) || !applySplits(p.投资,view.stat.世界.日期,appWindow,{k:selected,row:[day,to,from]}))
            throw Error('已处理该日期，或缺少生效日前的持股记录');
          hkSettle(p,[],view.stat.世界.日期);
        });
        quotes.delete(selected);
        report=selected+' 已补录 '+from+' 股换 '+to+' 股';
      }
      else if(action==='pause') await write(p=>{p.投资.已开启=false;});
      else {
        if(action==='liquidate') qty=view.stat.主角.投资.持仓[selected].股数;
        const side=action==='buy'?'买入':'卖出';
        await write(p=>hkSettle(p,trade(side),view.stat.世界.日期,true));
        report=side+' '+selected+' × '+qty+' 股已记账';
      }
      if(hkDesk===modal){
        render();
        if(action==='income') get('[data-income]').open=true;
      }
    }catch(e){out.textContent=e.message;if(action==='split' && get('[data-split-error]')) get('[data-split-error]').textContent=e.message;}
    finally{busy=false;feeds.forEach(f=>f.disabled=false);ui.querySelectorAll('input').forEach(i=>i.readOnly=false);}
  }
  ui.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.dataset.do==='close')return closeHkDesk();
    if(busy)return;
    if(btn.hasAttribute('data-add')||btn.dataset.edit){editing=btn.dataset.edit||'new';render();}
    else if(btn.hasAttribute('data-cancel')){editing='';render();}
    else if(btn.dataset.remove){
      const code=btn.dataset.remove,index=stocks.indexOf(code);
      if(index<0) return;
      stocks.splice(index,1);
      aliases.delete(code);
      editing='';
      if(selected===code) choose(visibleStocks()[0]);
      saveWatch();
      render();
    }
    else if(btn.dataset.market){market=btn.dataset.market;choose(visibleStocks()[0]);render();}
    else if(btn.dataset.stock){choose(btn.dataset.stock);render();}
    else if(btn.dataset.do) run(btn.dataset.do);
  });
  modal.addEventListener('close',()=>{if(hkDesk===modal)closeHkDesk();});
  modal.showModal?.();
  if(!modal.open)modal.setAttribute('open','');
  if(view.stat.主角.投资?.已开启){
    const ledger=view.stat.主角.投资.股息;
    for(const k of allCodes()){
      try{
        const cached=hkCachedQuote(appWindow,k,hkCutoff(view.stat.世界,hkCurrency(k)==='美元'),ledger);
        if(!cached) continue;
        series[k]=cached.rows;
        if(cached.day>=latestSplit(view.stat.主角.投资,k)){
          quotes.set(k,{name:cached.name,tradable:cached.verified,day:cached.day,price:cached.price});
        }
      }catch{}
    }
  }
  render();
  if(view.stat.主角.投资?.已开启) run('auto');
}
