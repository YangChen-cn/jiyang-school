// 剧情固定汇率，以百分之一港元为一单位。顺序即补兑优先级。
const HK_FX={港币:100,人民币:108,美元:780};
function hkCashValue(wallet) {
  return Math.round(Object.entries(HK_FX).reduce((sum,[key,rate])=>sum+Math.round((wallet[key]??0)*100)*rate,0)/100)/100;
}
function formatTotalAssets(player) {
  if(!player || (!player.钱包 && !player.投资)) return '';
  const hkd=Math.round((hkCashValue(player.钱包||{})+(Number.isFinite(player.投资?.市值)?player.投资.市值:0))*100)/100;
  const usd=Math.round(hkd*100/(HK_FX.美元/100))/100;
  const cny=Math.round(hkd*100/(HK_FX.人民币/100))/100;
  return hkd.toFixed(2)+' HKD / '+usd.toFixed(2)+' USD / '+cny.toFixed(2)+' CNY';
}
function syncPlayerAssets(state) {
  if(!state?.主角) return;
  delete state.主角.资产;
  const total=formatTotalAssets(state.主角);
  if(total) state.主角.总资产=total;
  else delete state.主角.总资产;
}
