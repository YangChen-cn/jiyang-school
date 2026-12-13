#!/usr/bin/env node
/**
 * 将各 DLC 模块元数据同步嵌入：
 *   1) 脚本/多功能悬浮球.js 的 JY_DLC_MANIFEST_BEGIN/END 与 JY_CAMPUS_MANIFEST_BEGIN/END；
 *   2) 脚本/开局设定按钮绑定脚本.js 的 JY_DLC_NAMES_BEGIN/END。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const statePath = path.join(root, 'tavern-cards-state.json');
const playerPath = path.join(here, '多功能悬浮球.js');
const openingPath = path.join(here, '开局设定按钮绑定脚本.js');

const DLC_KEYS = [
  ['世界观', '[DLC]灵气复苏总纲与异象日程'],
  ['世界观', '[DLC]境界描述'],
  ['世界观', '[DLC]破境判定'],
  ['世界观', '[DLC]华夏修行界与三教总览'],
  ['世界观', '[DLC]世家_钱塘谢氏剑庐'],
  ['世界观', '[DLC]世家_西溪葛氏丹霞'],
  ['世界观', '[DLC]世家_魔都苏氏水府'],
  ['世界观', '[DLC]世家_申城天星钟氏'],
  ['世界观', '[DLC]仙宗_南屏法华禅院'],
  ['世界观', '[DLC]仙宗_天台赤城洞天'],
  ['世界观', '[DLC]仙宗_四明赤水剑宗'],
  ['世界观', '[DLC]仙宗_天目灵虚宫'],
  ['世界观', '[DLC]仙宗_茅山上清宗'],
  ['世界观', '[DLC]仙宗_龙虎山天师府'],
  ['世界观', '[DLC]仙宗_终南山楼观台'],
  ['世界观', '[DLC]仙宗_青城山丈人洞天'],
  ['世界观', '[DLC]仙宗_武当山紫霄宫'],
  ['世界观', '[DLC]仙宗_东海蓬莱与崇明归墟'],
  ['世界观', '[DLC]仙宗_西域昆仑祖脉'],
  ['事件', '[DLC]老鹰山灵脉与古宗秘藏'],
  ['角色', '云清晏_基础信息'],
  ['角色', '云清晏_性格调色盘'],
  ['NSFW指导', '云清晏_NSFW指导'],
  ['角色', '谢昭宁_基础信息'],
  ['角色', '谢昭宁_性格调色盘'],
  ['NSFW指导', '谢昭宁_NSFW指导'],
];

const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
const manifestEntries = DLC_KEYS.map(([group, comment]) => {
  const leaf = state?.entryManifest?.[group]?.[comment];
  if (!leaf || !leaf.path) {
    throw new Error(`[生成DLC] tavern-cards-state.json 缺少 ${group}.${comment}`);
  }
  const fullPath = path.join(root, leaf.path);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`[生成DLC] 找不到源文件: ${leaf.path}`);
  }
  return {
    name: comment,
    enabled: true,
    strategy: leaf.strategy || { type: 'constant' },
    position: leaf.position || { type: 'after_character_definition', role: 'system', depth: 0, order: 100 },
    content: fs.readFileSync(fullPath, 'utf8'),
    probability: 100,
    recursion: { prevent_incoming: true, prevent_outgoing: true, delay_until: null },
    effect: { sticky: null, cooldown: null, delay: null },
  };
});

const allManifestNames = Object.values(state?.entryManifest || {}).flatMap(group => Object.keys(group || {}));
const campusModules = {
  jiyang: allManifestNames.filter(name => name.startsWith('[暨阳]')),
  hku: allManifestNames.filter(name => name.startsWith('[港大]')),
};
const CORE_RULE_KEYS = [
  ['扮演准则', '扮演准则'],
  ['扮演准则', '修罗场冲突'],
  ['扮演准则', '正文对白格式'],
];
const coreRuleEntries = CORE_RULE_KEYS.map(([group, comment]) => {
  const leaf = state?.entryManifest?.[group]?.[comment];
  if (!leaf || !leaf.path) return null;
  const fullPath = path.join(root, leaf.path);
  if (!fs.existsSync(fullPath)) return null;
  return { name: comment, content: fs.readFileSync(fullPath, 'utf8') };
}).filter(Boolean);

let playerSrc = fs.readFileSync(playerPath, 'utf8');
const pattern = /(\/\*\s*JY_DLC_MANIFEST_BEGIN\s*\*\/)\s*[\s\S]*?(\s*\/\*\s*JY_DLC_MANIFEST_END\s*\*\/)/;
if (pattern.test(playerSrc)) {
  const payload = `const DLC_ENTRIES = ${JSON.stringify(manifestEntries)};`;
  playerSrc = playerSrc.replace(pattern, (_, head, tail) => `${head}\n  ${payload}\n  ${tail.trimStart()}`);
} else {
  console.warn('[生成DLC] 多功能悬浮球.js 尚未包含 JY_DLC_MANIFEST_BEGIN/END 锚点，跳过写入');
}

const campusPattern = /(\/\*\s*JY_CAMPUS_MANIFEST_BEGIN\s*\*\/)\s*[\s\S]*?(\s*\/\*\s*JY_CAMPUS_MANIFEST_END\s*\*\/)/;
if (campusPattern.test(playerSrc)) {
  const campusPayload = [
    `const CAMPUS_ENTRY_NAMES = ${JSON.stringify(campusModules)};`,
    `const CORE_RULE_ENTRIES = ${JSON.stringify(coreRuleEntries)};`,
  ].join('\n  ');
  playerSrc = playerSrc.replace(campusPattern, (_, head, tail) => `${head}\n  ${campusPayload}\n  ${tail.trimStart()}`);
}

fs.writeFileSync(playerPath, playerSrc, 'utf8');
console.log(`[生成DLC] 已同步 ${manifestEntries.length} 条修仙 DLC、${campusModules.jiyang.length} 条暨阳 DLC、${campusModules.hku.length} 条港大 DLC 到 脚本/多功能悬浮球.js`);

if (fs.existsSync(openingPath)) {
  const openingSrc = fs.readFileSync(openingPath, 'utf8');
  const namesPattern = /(\/\*\s*JY_DLC_NAMES_BEGIN\s*\*\/)\s*[\s\S]*?(\s*\/\*\s*JY_DLC_NAMES_END\s*\*\/)/;
  if (namesPattern.test(openingSrc)) {
    const namesList = manifestEntries.map(item => item.name);
    const namesPayload = [
      `var DLC_ENTRY_NAMES = ${JSON.stringify(namesList)};`,
      `var CAMPUS_ENTRY_NAMES = ${JSON.stringify(campusModules)};`,
      `var CORE_RULE_ENTRIES = ${JSON.stringify(coreRuleEntries)};`,
    ].join('\n  ');
    const nextOpening = openingSrc.replace(namesPattern, (_, head, tail) => `${head}\n  ${namesPayload}\n  ${tail.trimStart()}`);
    fs.writeFileSync(openingPath, nextOpening, 'utf8');
    console.log(`[生成DLC] 已同步 DLC/校区名录到 脚本/开局设定按钮绑定脚本.js`);
  }
}
