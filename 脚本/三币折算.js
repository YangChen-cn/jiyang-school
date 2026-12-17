// 剧情固定汇率，以百分之一港元为一单位。顺序即补兑优先级。
const HK_FX={港币:100,人民币:108,美元:780};
function hkCashValue(wallet) {
  return Math.round(Object.entries(HK_FX).reduce((sum,[key,rate])=>sum+Math.round((wallet[key]??0)*100)*rate,0)/100)/100;
}
