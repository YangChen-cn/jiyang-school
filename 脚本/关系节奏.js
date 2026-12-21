const relationshipMetrics = [
  ['苏晚棠', '好感度'],
  ['温书语', '好感度'],
  ['沈若微', '好感度'],
  ['沈若微', '信任度'],
  ['陈芷汀', '好感度'],
  ['慕佳芊', '好感度'],
  ['虞淑婉', '好感度'],
  ['许念安', '好感度'],
  ['许念安', '控制欲'],
  ['云清晏', '好感度'],
  ['谢昭宁', '好感度'],
  ['梁芷澄', '好感度'],
  ['周嘉欣', '好感度'],
  ['林清禾', '好感度'],
  ['顾以宁', '好感度'],
  ['沈砚秋', '好感度'],
  ['伊丽莎白', '好感度'],
  ['叶咏诗', '好感度'],
  ['陆舒然', '好感度'],
  ['黎思琪', '好感度'],
];

const relationshipStageRules = {
  '苏晚棠': { stages: ['初识', '熟悉', '暧昧', '偏爱', '交付'], mins: [0, 20, 50, 80, 90], aliases: { '恋人初期': '偏爱', '亲密恋人': '交付' } },
  '温书语': { stages: ['初识', '熟悉', '暧昧', '敞怀', '归心'], mins: [0, 20, 50, 80, 90], aliases: { '恋人初期': '敞怀', '亲密恋人': '归心' } },
  '沈若微': { stages: ['戒备', '松动', '信任', '依赖', '归属'], mins: [0, 20, 50, 80, 90], trust: [0, 30, 50, 70, 85] },
  '陈芷汀': { stages: ['交易', '松动', '失衡', '卸妆', '交付'], mins: [0, 40, 60, 80, 90] },
  '慕佳芊': { stages: ['初识', '熟悉', '越界', '决定', '交付'], mins: [0, 20, 50, 80, 90] },
  '虞淑婉': { stages: ['师生', '留意', '动摇', '越界', '托付'], mins: [0, 25, 55, 80, 90] },
  '云清晏': { stages: ['观澜', '问道', '动念', '同参', '道侣'], mins: [0, 20, 50, 80, 90] },
  '谢昭宁': { stages: ['观风', '试锋', '折腰', '同袍', '执剑'], mins: [0, 20, 50, 80, 90] },
  '梁芷澄': { stages: ['初识', '留意', '试探', '动容', '交付'], mins: [0, 20, 50, 80, 90] },
  '周嘉欣': { stages: ['初识', '熟稔', '暧昧', '炽热', '并肩'], mins: [0, 20, 50, 80, 90], aliases: { '恋人初期': '炽热', '亲密恋人': '并肩', '生死拍档': '并肩' } },
  '林清禾': { stages: ['初识', '熟稔', '互相依赖', '倾心', '相依'], mins: [0, 20, 50, 80, 90], aliases: { '恋人初期': '倾心', '亲密恋人': '相依' } },
  '顾以宁': { stages: ['初识', '投契', '暧昧推拉', '沉溺', '交付'], mins: [0, 20, 50, 80, 90], aliases: { '热恋': '沉溺' } },
  '沈砚秋': { stages: ['师生', '留意', '动摇', '越界', '托付'], mins: [0, 25, 55, 80, 90] },
  '伊丽莎白': { stages: ['初识', '熟稔', '暧昧', '炽烈', '交付'], mins: [0, 20, 50, 80, 90], aliases: { '热恋': '炽烈' } },
  '叶咏诗': { stages: ['初识', '改观', '失衡', '驯服', '臣服'], mins: [0, 20, 50, 80, 90] },
  '陆舒然': { stages: ['初识', '卸防', '依恋', '眷恋', '归宿'], mins: [0, 20, 50, 80, 90], aliases: { '恋人初期': '眷恋', '亲密恋人': '归宿' } },
  '黎思琪': { stages: ['戒备', '松动', '动心', '重生', '归岸'], mins: [0, 25, 55, 80, 90], aliases: { '恋人初期': '重生' } },
};

const defaultDailyAffectionLimit = 15;

function normalizeRelationshipScore(value) {
  const score = Number(value);
  return Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : undefined;
}

function normalizeStageLabel(value) {
  return String(value ?? '').replace(/\(.*?\)|（.*?）/g, '').trim();
}

function resolveStageLabel(rule, value) {
  const clean = normalizeStageLabel(value);
  return rule.aliases && Object.prototype.hasOwnProperty.call(rule.aliases, clean)
    ? rule.aliases[clean]
    : clean;
}

function limitRelationshipGains(state, before, settings) {
  if (!state) return;

  const configuredLimit = settings?.limit;
  const dailyLimit = Number.isInteger(configuredLimit) && configuredLimit >= 1 && configuredLimit <= 100
    ? configuredLimit
    : defaultDailyAffectionLimit;
  const capped = settings?.enabled !== false;
  const previous = before?.剧情?.当日好感增量;
  const trackedDay = campusDate(previous?.日期);
  const day = [trackedDay, campusDate(before?.世界?.日期), campusDate(state.世界?.日期)].sort().at(-1);
  // 日期更正或暂缺时沿用本剧情分支的额度，直到剧情推进到更晚的一天。
  const previousUsage = !trackedDay || trackedDay === day ? previous?.已用 : undefined;
  const usage = {};
  const confirmed = new Set(
    (Array.isArray(state.剧情?.关系确立) ? state.剧情.关系确立 : [])
      .map(name => String(name ?? '').trim())
      .filter(Boolean)
  );

  for (const [person, metric] of relationshipMetrics) {
    const character = state[person];
    const score = normalizeRelationshipScore(character?.[metric]);

    if (score !== undefined) character[metric] = score;
    if (metric !== '好感度' || !before) continue;

    const already = normalizeRelationshipScore(previousUsage?.[person]) ?? 0;
    if (already) usage[person] = already;
    if (score === undefined) continue;

    const oldScore = normalizeRelationshipScore(before[person]?.[metric]) ?? 0;
    if (score > oldScore) {
      const requestedGain = score - oldScore;
      const remaining = Math.max(0, dailyLimit - already);
      const breakthroughAllowance = confirmed.has(person) && oldScore >= 80 && score >= 90
        ? Math.max(0, 90 - oldScore)
        : 0;
      const gain = capped ? Math.min(requestedGain, Math.max(remaining, breakthroughAllowance)) : requestedGain;
      character[metric] = oldScore + gain;
      if (gain) usage[person] = Math.min(100, already + gain);
    }
  }

  // 代码级阶段控制（方案 B）：严禁跳阶；前四阶（0~89）自然推进；仅终阶（90）须完成角色专属交付事件并写入 剧情.关系确立；未晋级时硬封顶于下一门槛减1。
  if (before) {
    for (const [person, rule] of Object.entries(relationshipStageRules)) {
      const character = state[person];
      if (!character || typeof character !== 'object') continue;
      const oldRaw = resolveStageLabel(rule, before[person]?.关系阶段);
      const reqRaw = resolveStageLabel(rule, character.关系阶段);
      const oldIdx = rule.stages.includes(oldRaw) ? rule.stages.indexOf(oldRaw) : 0;
      const reqIdx = rule.stages.includes(reqRaw) ? rule.stages.indexOf(reqRaw) : oldIdx;
      const trust = rule.trust ? (normalizeRelationshipScore(character.信任度) ?? normalizeRelationshipScore(before[person]?.信任度) ?? 0) : null;
      let score = normalizeRelationshipScore(character.好感度) ?? 0;
      let finalIdx = oldIdx;

      if (reqIdx < oldIdx) {
        finalIdx = reqIdx;
      } else if (reqIdx > oldIdx) {
        const nextIdx = oldIdx + 1;
        const meetsScore = score >= rule.mins[nextIdx];
        const meetsTrust = !rule.trust || trust >= rule.trust[nextIdx];
        const needsConfirm = nextIdx === rule.stages.length - 1;
        const isConfirmed = !needsConfirm || confirmed.has(person);
        if (reqIdx === nextIdx && meetsScore && meetsTrust && isConfirmed) {
          finalIdx = nextIdx;
        }
      }

      if (finalIdx < rule.stages.length - 1) {
        score = Math.min(score, rule.mins[finalIdx + 1] - 1);
      }
      if (person === '沈若微' && trust <= 30) {
        score = Math.min(score, 39);
      }
      character.好感度 = score;
      character.关系阶段 = rule.stages[finalIdx];
    }

    // 许念安双轴分支锁：依恋/紧绷封顶于 89；进入终阶共生/松绑须完成对应突破事件并写入 剧情.关系确立。
    const nian = state['许念安'];
    if (nian && typeof nian === 'object') {
      const oldStage = normalizeStageLabel(before['许念安']?.关系阶段) || '表面';
      const reqStage = normalizeStageLabel(nian.关系阶段) || oldStage;
      const control = normalizeRelationshipScore(nian.控制欲) ?? normalizeRelationshipScore(before['许念安']?.控制欲) ?? 0;
      let score = normalizeRelationshipScore(nian.好感度) ?? 0;
      let finalStage = oldStage;
      const isHigh = s => s === '共生' || s === '松绑';
      if (isHigh(oldStage)) {
        finalStage = (reqStage === '紧绷' && control >= 70) ? '紧绷' : oldStage;
      } else if (reqStage === '共生' && ['依恋', '紧绷'].includes(oldStage) && score >= 80 && control >= 85 && confirmed.has('许念安')) {
        finalStage = '共生';
      } else if (reqStage === '松绑' && ['依恋', '紧绷'].includes(oldStage) && score >= 90 && control < 40 && confirmed.has('许念安')) {
        finalStage = '松绑';
      } else if (reqStage === '紧绷' && ['依恋', '紧绷'].includes(oldStage) && score >= 50 && control >= 70) {
        finalStage = '紧绷';
      } else if (reqStage === '依恋' && oldStage === '观察' && score >= 50) {
        finalStage = '依恋';
      } else if (reqStage === '观察' && oldStage === '表面' && (score >= 20 || control >= 40)) {
        finalStage = '观察';
      } else if (reqStage === '表面') {
        finalStage = '表面';
      }
      if (finalStage === '表面') score = Math.min(score, 19);
      else if (finalStage === '观察') score = Math.min(score, 49);
      else if (finalStage === '依恋' || finalStage === '紧绷') score = Math.min(score, 89);
      nian.好感度 = score;
      nian.关系阶段 = finalStage;
    }

    (state.剧情 ??= {}).当日好感增量 = { 日期: day, 已用: usage };
  }

  if (state.剧情) {
    delete state.剧情.关系确立;
    delete state.剧情.当日关系增量;
    delete state.剧情.重大情感申请;
    delete state.剧情.已结算重大情感事件;
    delete state.剧情.推进节奏;
    delete state.剧情.事件冷却;
    delete state.剧情.上次焦点角色;
  }
}
