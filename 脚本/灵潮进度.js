function campusDlcProgress(originRaw, currentRaw, startYearRaw, paceRaw) {
  const oriYearMatch = String(originRaw || currentRaw || '').trim().match(/^(\d{4})/);
  const parsedYear = Number(startYearRaw);
  const startYear = (Number.isInteger(parsedYear) && parsedYear >= 1000 && parsedYear <= 9900)
    ? parsedYear
    : (oriYearMatch ? Number(oriYearMatch[1]) : 2020);
  function parseDay(raw) {
    const match = String(raw || '').trim().match(/^(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})(?!\d)/);
    if (!match) return null;
    const [, y, m, d] = match.map(Number);
    const day = new Date(Date.UTC(y, m - 1, d));
    return day.getUTCFullYear() === y && day.getUTCMonth() === m - 1 && day.getUTCDate() === d ? day.getTime() : null;
  }
  const oriMs = parseDay(originRaw) ?? parseDay(currentRaw) ?? Date.UTC(startYear, 8, 1);
  const curMs = parseDay(currentRaw) ?? oriMs;
  const originDate = new Date(oriMs).toISOString().slice(0, 10);
  const currentDate = new Date(curMs).toISOString().slice(0, 10);
  const gradMs = Date.UTC(startYear + 2, 6, 1);
  const isPostGradOrigin = oriMs >= gradMs;
  const remainDays = isPostGradOrigin ? 0 : Math.floor((gradMs - oriMs) / 86400000);
  const baseTotal = isPostGradOrigin ? 90 : Math.max(120, Math.min(400, Math.floor(remainDays * 0.92)));
  const pace = ['适中', '紧凑', '极速'].find(label => String(paceRaw).includes(label)) || '慢热';
  const paceScale = pace === '适中' ? 0.5 : pace === '紧凑' ? 0.25 : pace === '极速' ? 0.12 : 1;
  const totalDays = Math.max(8, Math.round(baseTotal * paceScale));
  const s1 = Math.max(1, Math.round(totalDays * 45 / 400));
  const s2 = Math.max(s1 + 1, Math.round(totalDays * 120 / 400));
  const s3 = Math.max(s2 + 1, Math.round(totalDays * 240 / 400));
  const s4 = totalDays;
  const dayNumber = Math.max(1, Math.floor((curMs - oriMs) / 86400000) + 1);
  const stageIndex = dayNumber <= s1 ? 0 : dayNumber <= s2 ? 1 : dayNumber <= s3 ? 2 : dayNumber <= s4 ? 3 : 4;
  const stageName = ['微兆潜龙期', '灵潮初涌期', '龙眼破禁期', '潜龙秘序期', '百宗出山期'][stageIndex];
  const modeLabel = pace === '慢热'
    ? (isPostGradOrigin ? '毕业后90日线' : totalDays < 400 ? `高三自适应${totalDays}日线` : '400日标准线')
    : `${pace} · ${totalDays}日线`;
  return { originDate, currentDate, dayNumber, stageIndex, stageName, stage: stageName, totalDays, s1, s2, s3, s4, isPostGradOrigin, pace, modeLabel };
}
