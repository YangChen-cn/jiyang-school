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
