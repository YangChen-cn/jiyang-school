#!/usr/bin/env node
/**
 * 生成 脚本/Zod.txt。
 *
 * 唯一事实源是仓库根目录的 schema.ts；本脚本只做一层包装：
 *   1) 加上 mvu_zod 的 registerMvuSchema 动态导入（卡内运行时从 CDN 加载）；
 *   2) 去掉仅供 TypeScript 类型系统的 `export type ...` 行；
 *   3) 末尾注册 Schema。
 *
 * 用法：node 脚本/生成Zod.mjs
 * recompile.sh 在构建前会自动调用本脚本；不要手工编辑 脚本/Zod.txt。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const schemaPath = path.join(root, 'schema.ts');
const outPath = path.join(here, 'Zod.txt');

const IMPORT_LINE = "import { registerMvuSchema } from 'https://testingcf.jsdelivr.net/gh/StageDog/tavern_resource/dist/util/mvu_zod.js';";

if (!fs.existsSync(schemaPath)) {
  console.error(`[生成Zod] 找不到 schema.ts: ${schemaPath}`);
  process.exit(1);
}

let src = fs.readFileSync(schemaPath, 'utf8');
const before = src.length;

// mvu_zod 的 registerMvuSchema 只需要运行时 Schema 对象；类型导出是 TS 语法，不能出现在运行时脚本里。
src = src.replace(/^export type\s+[\s\S]*?;\s*$/gm, '');
// 允许 schema.ts 顶部出现 TS 的 import 行（当前没有）；运行时脚本里不需要，直接剔除。
src = src.replace(/^import\s+.*?;\s*$/gm, '');
src = src.trimEnd();

if (!/^export const Schema\s*=\s*z\.object\(/m.test(src)) {
  console.error('[生成Zod] schema.ts 必须以 `export const Schema = z.object(` 开头');
  process.exit(1);
}

// The scripts and worldbook run in separate contexts. Inline the same standalone calendar function.
const progress = fs.readFileSync(path.join(here, '灵潮进度.js'), 'utf8').trimEnd();
for (const [file, name] of [
  ['../世界书/世界观/DLC_灵气复苏总纲与异象日程.yaml', 'campusDlcProgress'],
  ['开局设定按钮绑定脚本.js', 'computeOpeningDlcProgress'],
  ['多功能悬浮球.js', 'computeDlcProgress'],
  ['状态栏渲染引擎.js', 'dlcDayProgress'],
]) {
  const target = path.join(here, file);
  const text = fs.readFileSync(target, 'utf8');
  const marker = /  \/\/ DLC_PROGRESS_BEGIN\n[\s\S]*?  \/\/ DLC_PROGRESS_END/g;
  if (text.match(marker)?.length !== 1) throw Error(file + ' 灵潮进度标记错误');
  const body = progress.replace('campusDlcProgress', name).replace(/^/gm, '  ');
  fs.writeFileSync(target, text.replace(marker, () => '  // DLC_PROGRESS_BEGIN\n' + body + '\n  // DLC_PROGRESS_END'));
}

const bibliography=['论文书目.js','科研.js','书目排版.js'].map(file=>fs.readFileSync(path.join(here,file),'utf8')).join('\n');
const rates = fs.readFileSync(path.join(here,'三币折算.js'),'utf8');
const statusPath=path.join(here,'状态栏渲染引擎.js');
const statusSrc=fs.readFileSync(statusPath,'utf8');
const bibSlot=/  \/\/ BIB_BEGIN[\s\S]*?  \/\/ BIB_END/g;
if(statusSrc.match(bibSlot)?.length!==1) throw Error('缺少书目标记');
const fxSlot=/  \/\/ FX_BEGIN[\s\S]*?  \/\/ FX_END/g;
if(statusSrc.match(fxSlot)?.length!==1) throw Error('缺少汇率标记');
fs.writeFileSync(statusPath,statusSrc.replace(bibSlot,()=> '  // BIB_BEGIN\n'+bibliography+'  // BIB_END').replace(fxSlot,()=> '  // FX_BEGIN\n'+rates+'  // FX_END'));
const exchange = ['三币折算.js','港股.js','历史行情.js','股息.js','收市更新.js','港股页面.js','论文书目.js','科研.js','书目排版.js','科研手册.js'].map(file=>fs.readFileSync(path.join(here,file),'utf8')).join('\n');
const consolePath = path.join(here,'多功能悬浮球.js');
const consoleText = fs.readFileSync(consolePath,'utf8');
const slot = /  \/\/ HK_STOCK_BEGIN[\s\S]*?  \/\/ HK_STOCK_END/g;
if(consoleText.match(slot)?.length!==1) throw Error('缺少港股页面标记');
fs.writeFileSync(consolePath,consoleText.replace(slot,()=> '  // HK_STOCK_BEGIN\n'+exchange+'  // HK_STOCK_END'));
const campusHelpers = ['论文书目.js','科研.js','三币折算.js','港股.js','校园时间.js', '校园消息.js', '个人成长.js', '灵潮进度.js', '修行隔离.js']
  .map(file => fs.readFileSync(path.join(here, file), 'utf8').trimEnd()).join('\n\n');
const relationship = fs.readFileSync(path.join(here, '关系节奏.js'), 'utf8').trimEnd();
const periods = JSON.parse(fs.readFileSync(path.join(root, '数据/学期.json'), 'utf8'));
const periodDates = periods.map(({ id, start, end }) => ({ id, start, end }));
const activityIds = periods.flatMap(period => (period.activities || []).map(activity => activity.id));
const hkuPeriods = JSON.parse(fs.readFileSync(path.join(root, '数据/港大学期.json'), 'utf8'));
const hkuPeriodDates = hkuPeriods.map(({ id, start, end }) => ({ id, start, end }));
const hkuActivityIds = hkuPeriods.flatMap(period => (period.activities || []).map(activity => activity.id));

const out = [
  IMPORT_LINE,
  '',
  '// 本文件由 脚本/生成Zod.mjs 从根目录 schema.ts 生成，请勿手工编辑。',
  '// 当前 Zod schema 只影响变量面板的类型提示/校验回写；registerMvuSchema 不会拦截 MVU 的写入。',
  src,
  campusHelpers,
  relationship,
  `const periodDates = ${JSON.stringify(periodDates)};`,
  `const activityIds = ${JSON.stringify(activityIds)};`,
  `const hkuPeriodDates = ${JSON.stringify(hkuPeriodDates)};`,
  `const hkuActivityIds = ${JSON.stringify(hkuActivityIds)};`,
  '',
  '',
  '$(async () => {',
  '  registerMvuSchema(Schema);',
  '  const niananSchema = Schema.unwrap().shape.许念安.unwrap();',
  '  const isJiyangState = (st) => {',
  "    const c = String(st?.世界?.当前校区 || '').trim();",
  "    return c === '暨阳中学' || (!c && Boolean(st?.苏晚棠 || st?.许念安));",
  '  };',
  '  const isHkuState = (st) => String(st?.世界?.当前校区 || \'\').trim() === \'香港大学\';',
  "  await waitGlobalInitialized('Mvu');",
  '  eventOn(Mvu.events.VARIABLE_UPDATE_STARTED, ({ stat_data }) => {',
  '    if (stat_data && isJiyangState(stat_data)) stat_data.许念安 ??= niananSchema.parse({});',
  '  });',
  '  eventOn(Mvu.events.VARIABLE_UPDATE_ENDED, (variables, before) => {',
  '    let settings;',
  "    try { settings = getVariables({ type: 'chat' })?.jy_daily_affection_cap; } catch (_) {}",
  '    preserveCultivation(variables?.stat_data, before?.stat_data);',
  '    settlePlayerGrowth(variables?.stat_data?.主角, before?.stat_data?.主角);',
  '    settleResearch(variables?.stat_data, before?.stat_data);',
  '    settleHkStory(variables?.stat_data, before?.stat_data);',
  '    syncPlayerAssets(variables?.stat_data);',
  '    limitRelationshipGains(variables?.stat_data, before?.stat_data, settings);',
  '  });',
  '  eventOn(Mvu.events.BEFORE_MESSAGE_UPDATE, ({ variables }) => {',
  '    const state = variables?.stat_data;',
  '    const jiyang = isJiyangState(state);',
  '    const hku = isHkuState(state);',
  '    if (state && (state.许念安 || jiyang)) {',
  '      const character = niananSchema.safeParse(state.许念安 ?? {});',
  '      if (character.success) state.许念安 = character.data;',
  '    }',
  '    // MVU carries old fields forward. Retire these keys on the newly written floor only.',
  '    delete state?.凌知夏;',
  '    delete state?.世界?.私密程度;',
  '    delete state?.主角?.重要物品;',
  '    delete state?.云清晏?.已入班;',
  '    delete state?.剧情?.当日关系增量;',
  '    delete state?.剧情?.关系确立;',
  '    delete state?.剧情?.重大情感申请;',
  '    delete state?.剧情?.已结算重大情感事件;',
  '    delete state?.剧情?.推进节奏;',
  '    delete state?.剧情?.事件冷却;',
  '    delete state?.剧情?.上次焦点角色;',
  '    delete state?.主角?.科研?.能力事件;',
  '    const period = jiyang ? campusPeriod(periodDates, state?.世界?.日期, campusYear(state?.世界?.起始年份), state?.剧情?.学期) : hku ? campusPeriod(hkuPeriodDates, state?.世界?.日期, campusYear(state?.世界?.起始年份), state?.剧情?.学期) : null;',
  '    if (period && state?.剧情) state.剧情.学期 = period.id;',
  '    if (!hku && state?.剧情?.灵气复苏?.已开启 === true) {',
  '      const dlc = state.剧情.灵气复苏;',
  '      if (dlc.开启日期 || state.世界?.日期) dlc.阶段 = campusDlcProgress(dlc.开启日期, state.世界?.日期, state.世界?.起始年份, dlc.节奏).stage;',
  '    }',
  '    if (state?.主角) {',
  '      const age = campusAgeAt(state.主角.出生日期, state.世界?.日期);',
  "      if (age !== null) state.主角.年龄 = `${age}岁`;",
  '      if (jiyang) state.主角.班级 = campusPlayerClass(state.主角.班级, period?.id);',
  '    }',
  '    if (!state?.校园) return;',
  '    state.校园 = normalizeCampus(state.校园, state.世界?.日期, jiyang ? activityIds : hku ? hkuActivityIds : []);',
  '    for (const post of [...state.校园.有效公告, ...state.校园.动态流]) {',
  '      if (Array.isArray(post.点赞) || Array.isArray(post.互动)) {',
  '        Object.assign(post, CampusInteractions.parse(post));',
  '      }',
  '    }',
  '  });',
  '});',
  '',
].join('\n');

fs.writeFileSync(outPath, out, 'utf8');
console.log(`[生成Zod] 已生成 ${path.relative(root, outPath)}（schema.ts ${before} 字符 -> Zod.txt ${out.length} 字符）`);
