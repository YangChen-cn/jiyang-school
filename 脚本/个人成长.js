// 可选模块以开局快照为准。按目标余额写入，重复应用同一补丁不会二次扣款。
function settlePlayerGrowth(player, previous) {
  if (!player || !previous) return;
  const levels = ['初步','熟练','大成','大师'];
  if (previous.技能) {
    const skills = {...previous.技能};
    for (const [name, level] of Object.entries(player.技能 || {})) {
      if (!/^[\p{L}\p{N} ·_-]{1,24}$/u.test(name) || name in Object.prototype) continue;
      const rank = levels.indexOf(level);
      const old = levels.indexOf(skills[name]);
      if (rank >= 0 && rank === old + 1) skills[name] = level;
    }
    player.技能 = skills;
  } else delete player.技能;
  if (previous.钱包) {
    const wallet = {...previous.钱包};
    for (const key of ['人民币','港币','美元']) {
      const amount = player.钱包?.[key];
      if (Number.isFinite(wallet[key]) && Number.isFinite(amount) && amount >= 0 && Number.isSafeInteger(Math.round(amount * 100))) {
        wallet[key] = Math.round(amount * 100) / 100;
      }
    }
    player.钱包 = wallet;
  } else delete player.钱包;
}
