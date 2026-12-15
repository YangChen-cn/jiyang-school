// 模型写回只结算剧情。开关、起点与节奏归开局和控制台管理。
function preserveCultivation(state, previous) {
  if (!state || !previous) return;
  function restore(target, source, key) {
    if (!target) return;
    if (source?.[key] === undefined) delete target[key];
    else target[key] = JSON.parse(JSON.stringify(source[key]));
  }
  const config = previous.剧情?.灵气复苏;
  if (config) state.剧情 ??= {};
  restore(state.剧情, previous.剧情, '灵气复苏');
  if (config?.已开启 === true && String(state.世界?.当前校区 || previous.世界?.当前校区).trim() !== '香港大学') return;

  for (const name of ['云清晏','谢昭宁']) {
    restore(state, previous, name);
    if (state[name]) state[name].是否在场 = false;
  }
  if (previous.主角?.修行) state.主角 ??= {};
  restore(state.主角, previous.主角, '修行');
  for (const name of ['苏晚棠','温书语','沈若微','慕佳芊','陈芷汀','虞淑婉','许念安']) {
    for (const key of ['当前境界','灵根']) restore(state[name], previous[name], key);
  }
}
