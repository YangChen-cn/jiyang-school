// 剧情固定汇率，以百分之一港元为一单位。顺序即补兑优先级。
const HK_FX={港币:100,人民币:108,美元:780};
function hkCashValue(wallet) {
  return Math.round(Object.entries(HK_FX).reduce((sum,[key,rate])=>sum+Math.round((wallet[key]??0)*100)*rate,0)/100)/100;
}
function computePlayerAssets(player, campus='') {
  if(!player || (!player.钱包 && !player.投资)) return null;
  const wallet=player.钱包||{};
  const useHkd=String(campus||'').trim()==='香港大学'
    || Boolean(player.投资)
    || Number.isFinite(wallet.港币)
    || Number.isFinite(wallet.美元);
  const cash=useHkd
    ? hkCashValue(wallet)
    : Math.round((wallet.人民币??0)*100)/100;
  const invest=useHkd && Number.isFinite(player.投资?.市值)
    ? Math.round(player.投资.市值*100)/100
    : 0;
  return {
    现金:cash,
    投资:invest,
    总资产:Math.round((cash+invest)*100)/100,
    计价币种:useHkd?'港币':'人民币',
  };
}
function syncPlayerAssets(state) {
  if(!state?.主角) return;
  const assets=computePlayerAssets(state.主角, state.世界?.当前校区);
  if(assets) state.主角.资产=assets;
  else delete state.主角.资产;
}
