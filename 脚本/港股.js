// 两个独立脚本共享同一结算器。汇总用港元，现金与总成本在计算时转为分。
// 第二列为腾讯不复权日线 2024-08-30 收盘价，仅作离线起始快照。
const HK_TAPE = {
  '00700':['腾讯控股',382], '09988':['阿里巴巴',81.45], '01810':['小米集团',19.5],
  '03690':['美团',118.2], '00005':['汇丰控股',68.6], '01211':['比亚迪股份',241.2],
  AAPL:['苹果',229], NVDA:['英伟达',119.37], TSLA:['特斯拉',214.11],
  MSFT:['微软',417.14], AMZN:['亚马逊',178.5], GOOGL:['谷歌',163.38]
};
function hkAccount() {
  return {已开启:true,市值:0,持仓:{},行情:{},报价日:{},已实现:0,浮盈:0,总盈亏:0,最近成交:[],指令:[],盈亏线:[0]};
}
function hkCurrency(k) { return /^\d/.test(k)?'港币':'美元'; }
function hkEquivalent(k,cents) { return Math.round(cents*HK_FX[hkCurrency(k)]/100); }
function hkSettle(player, orders, date, feed=false) {
  const base=player.投资;
  const wallet={...player.钱包};
  const conversions=[];
  function pay(currency,amount) {
    if(!Object.hasOwn(HK_FX,currency) || !Number.isSafeInteger(amount) || amount<=0) throw Error('付款币种或金额无效');
    const remaining=amount-cents(wallet[currency]);
    if(remaining<=0){wallet[currency]=Math.abs(remaining)/100;return;}
    wallet[currency]=0;
    let need=remaining*HK_FX[currency];
    if(!Number.isSafeInteger(need)) throw Error('金额超出范围');
    for(const [key,rate] of Object.entries(HK_FX)){
      if(key===currency || need<=0) continue;
      const used=Math.min(cents(wallet[key]),Math.ceil(need/rate));
      if(!used) continue;
      wallet[key]=(cents(wallet[key])-used)/100;
      conversions.push(key+' '+(used/100).toFixed(2));
      need-=used*rate;
    }
    if(need>0) throw Error('三币现金不足，未扣款');
    wallet[currency]=Math.floor(Math.abs(need)/HK_FX[currency])/100;
  }
  const a = JSON.parse(JSON.stringify(base));
  if (!a.已开启 || !Array.isArray(orders) || orders.length>12) throw Error('请检查账户和指令数量');
  const cents = x => Math.round(x*100);
  for(const o of orders) {
    if(o?.操作==='支付'){
      if(!Number.isFinite(o.金额)||cents(o.金额)/100!==o.金额) throw Error('付款金额无效');
      pay(o.币种,cents(o.金额)); continue;
    }
    const code=String(o?.代码 ?? '').trim().toUpperCase();
    const k=/^\d+$/.test(code)?code.padStart(5,'0'):code;
    const currency=hkCurrency(k);
    const side=o?.操作, price=o?.价格, qty=o?.股数;
    if(!Object.hasOwn(HK_TAPE,k)) throw Error('代码不在模拟行情内');
    if(!Number.isFinite(price) || price<=0 || price>100000 || cents(price)/100!==price) throw Error('价格须为正数，最多两位小数');
    if(side==='报价' || a.行情[k]!==price){
      a.行情[k]=price;
      a.报价日[k]=(feed && o.行情日) || String(date||'').replaceAll('/','-');
    }
    if(side==='报价') continue;
    if(!['买入','卖出'].includes(side) || !Number.isSafeInteger(qty) || qty<1 || qty>10000000) throw Error('股数须为正整数');
    const p=a.持仓[k] || {股数:0,成本:0};
    const value=cents(price)*qty;
    let gain=0;
    if(side==='买入') {
      pay(currency,value);
      a.持仓[k]={股数:p.股数+qty,成本:(cents(p.成本)+value)/100};
    } else {
      if(qty>p.股数) throw Error('可卖股数不足');
      const cost=Math.round(cents(p.成本)*(qty/p.股数));
      gain=value-cost;
      a.已实现=(cents(a.已实现)+hkEquivalent(k,gain))/100;
      wallet[currency]=(cents(wallet[currency])+value)/100;
      if(qty===p.股数) delete a.持仓[k];
      else a.持仓[k]={股数:p.股数-qty,成本:(cents(p.成本)-cost)/100};
    }
    a.最近成交=[{日期:String(date||'').slice(0,10),操作:side,代码:k,股数:qty,价格:price,...(side==='卖出'?{盈亏:gain/100}:{})},...a.最近成交].slice(0,5);
  }
  let market=0, floating=0;
  for(const [k,p] of Object.entries(a.持仓)){
    const value=cents(a.行情[k])*p.股数;
    market+=hkEquivalent(k,value);
    floating+=hkEquivalent(k,value-cents(p.成本));
  }
  a.市值=market/100;
  a.浮盈=floating/100;
  a.总盈亏=(floating+cents(a.已实现))/100;
  if(!Number.isSafeInteger(cents(a.总盈亏)) || Object.keys(HK_FX).some(k=>!Number.isSafeInteger(cents(wallet[k])) || wallet[k]<0)) throw Error('金额超出模拟范围');
  a.盈亏线=[...a.盈亏线,a.总盈亏].slice(-24);
  a.指令=[];
  delete a.提示;
  if(conversions.length) a.提示='自动换汇扣除 '+conversions.join('、');
  player.钱包=wallet;
  player.投资=a;
}
function settleHkStory(state, before) {
  if(!state?.主角 || !before?.主角) return;
  const old=before.主角.投资;
  if(!old) { delete state.主角.投资; return; }
  const orders=state.主角.投资?.指令;
  const active=old.已开启 && state.世界?.当前校区==='香港大学' && before.世界?.当前校区==='香港大学';
  state.主角.投资={...old,指令:[]};
  if(!active || !orders?.length) return;
  try { hkSettle(state.主角,orders,state.世界.日期); }
  catch(e) { state.主角.投资.提示='本轮未结算：'+e.message; }
}
