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
    const cents=Math.round(price*100)*h.股数;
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
