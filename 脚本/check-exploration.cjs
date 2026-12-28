// 轻量快速回归测试（默认全量 <1s；加 --fast 仅跑纯 Node 世界书/Zod/正则校验 <0.2s）
// NODE_PATH=/tmp/jy-expansion-check/node_modules node 脚本/check-exploration.cjs [--fast]
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ejs = require('ejs');
const { z } = require('zod');
const _ = require('lodash');

const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const fastOnly = process.argv.includes('--fast');

const card = JSON.parse(read('青春校园物语.json'));
const manifest = JSON.parse(read('tavern-cards-state.json'));
const entries = card.data.character_book.entries;
const regexByName = Object.fromEntries(card.data.extensions.regex_scripts.map(r => [r.scriptName, r]));
const compileRe = r => {
  const s = r.findRegex;
  return s.startsWith('/') && s.lastIndexOf('/') > 0
    ? new RegExp(s.slice(1, s.lastIndexOf('/')), s.slice(s.lastIndexOf('/') + 1))
    : new RegExp(s, 'g');
};

// 1. 世界书 EJS 合并编译 + 全局 order 零重复 + 开场白映射
for (const entry of entries) {
  if (!entry.enabled || !entry.content.includes('<%')) continue;
  assert.doesNotThrow(() => ejs.compile(entry.content, { async: true }), `EJS 编译失败：${entry.comment}`);
}
assert.doesNotThrow(
  () => ejs.compile(entries.map(e => e.content).join('\n---\n'), { async: true }),
  '合并世界书 EJS 编译失败（存在同名顶层声明冲突）'
);

const seenOrder = new Map();
for (const [group, items] of Object.entries(manifest.entryManifest)) {
  for (const [name, leaf] of Object.entries(items)) {
    const pos = leaf.position || {};
    const key = `${pos.type}:${pos.depth ?? ''}:${pos.order}`;
    assert.ok(!seenOrder.has(key), `世界书 order 冲突: ${name} 与 ${seenOrder.get(key)} 同占 ${key}`);
    seenOrder.set(key, `${group}/${name}`);
  }
}

const greetingFiles = fs.readdirSync(path.join(root, '开场白')).filter(f => /^\d+-.*\.txt$/.test(f)).sort();
const openingButtons = [...read('正则/开局设定界面.html').matchAll(/data-greeting="(\d+)"/g)].map(m => Number(m[1]));
assert.equal(greetingFiles.length, 21);
assert.equal(openingButtons.length, greetingFiles.length);

// 2. 正则自愈 / 裁剪 / 折叠 + 思考标签兼容 + 0-Token 导演
const fenced = '正文。\n```xml\n<UpdateVariable>\n<JSONPatch>\n[{"op":"replace","path":"/世界/天气","value":"雨"}]\n</JSONPatch>\n</UpdateVariable>\n```';
assert.doesNotMatch(fenced.replace(compileRe(regexByName['剥离变量块代码围栏']), regexByName['剥离变量块代码围栏'].replaceString), /```/);
const truncated = '正文。\n<UpdateVariable>\n<JSONPatch>\n[{"op":"replace","path":"/世界/天气","value":"雨"}]';
assert.match(truncated.replace(compileRe(regexByName['补全未闭合变量更新块']), regexByName['补全未闭合变量更新块'].replaceString), /<\/JSONPatch>\s*<\/UpdateVariable>$/);
assert.equal(regexByName['对AI裁剪旧开局设定'].minDepth, 2);
assert.equal(regexByName['对AI裁剪旧开局设定'].promptOnly, true);
assert.equal(regexByName['正文手机通讯渲染'].maxDepth, 3);
assert.equal(regexByName['旧楼层通讯折叠'].minDepth, 4);
assert.equal(regexByName['对AI裁剪旧通讯与社媒'].minDepth, 4);
assert.equal(regexByName['对AI裁剪旧平行视角'].minDepth, 2);
assert.equal(regexByName['对AI裁剪旧平行视角'].promptOnly, true);

const unclosedWithVar = '<chat app="WhatsApp" title="梁芷澄">\n梁芷澄：你在哪\n<UpdateVariable><JSONPatch>[]</JSONPatch></UpdateVariable>';
assert.match(
  unclosedWithVar.replace(compileRe(regexByName['正文手机通讯渲染']), regexByName['正文手机通讯渲染'].replaceString),
  /<\/section>\s*<UpdateVariable>/,
  '未闭合 chat 块不得吞掉 UpdateVariable'
);

const tpBox = { globalThis: {} };
vm.runInNewContext(read('脚本/MVU思考标签兼容.js'), tpBox);
const thinkMsg = '<think>引用 `<think>` 假例 <JSONPatch>[{"op":"replace","path":"/世界/天气","value":"雪"}]</JSONPatch></think>\n正文。\n<UpdateVariable><JSONPatch>[{"op":"replace","path":"/世界/天气","value":"晴"}]</JSONPatch></UpdateVariable>';
const rescued = [];
tpBox.globalThis.__jyMvuThinkPatch.repair({}, rescued, thinkMsg);
assert.equal(rescued.length, 1);
assert.equal(rescued[0].args[1], '"晴"');

const dirTpl = read('世界书/扮演准则/动态剧情导演.yaml');
const dirRun = sd => ejs.render(dirTpl, { getvar: () => sd }).trim();
assert.equal(dirRun({ 世界: { 当前校区: '香港大学', 天气: '晴', 时间段: '下午', 日期: '2024/09/03' }, 剧情: { 当前nsfw: false }, 梁芷澄: { 是否在场: true, 好感度: 10 } }), '');
assert.match(dirRun({ 世界: { 当前校区: '香港大学' }, 剧情: { 当前nsfw: false }, 梁芷澄: { 是否在场: true }, 傅清岚: { 是否在场: true } }), /母女暗涌/);

// 3. Schema + Zod 写回核心契约（旧档兼容、论坛上限 5、每日好感上限 15 与终阶确立锁）
(async () => {
  const schemaBox = { z, _ };
  vm.createContext(schemaBox);
  vm.runInContext(
    read('schema.ts').replace('export const Schema', 'const Schema').replace(/^export type .*$/gm, '') + '\nthis.schema = Schema;',
    schemaBox
  );
  const old = schemaBox.schema.parse({
    世界: { 当前位置: '小巷' },
    主角: { 姓名: '测试同学', 重要物品: [{ 名称: '旧字段' }] },
    校园: {
      动态流: Array.from({ length: 8 }, (_, i) => ({
        标识: 'p-' + i, 日期: '2024-09-01', 渠道: i === 0 ? '余波' : i === 1 ? '来信' : '八卦', 标题: 't' + i, 摘要: 's' + i
      }))
    },
    苏晚棠: { 好感度: 17 }
  });
  assert.equal(old.主角.重要物品, undefined, '旧档重要物品应被静默移除');
  assert.equal(old.校园.动态流.length, 5, '校园动态流硬上限应为 5');
  assert.equal(old.校园.动态流[0].标识, 'p-3');

  const cb = {
    z, _,
    registerMvuSchema: () => {},
    waitGlobalInitialized: async () => {},
    getChatMessages: () => [{ role: 'assistant', message: '' }],
    Mvu: { events: { BEFORE_MESSAGE_UPDATE: 'before', VARIABLE_UPDATE_ENDED: 'ended', VARIABLE_UPDATE_STARTED: 'started' } },
    eventOn(name, fn) {
      if (name === 'before') cb.write = fn;
      else if (name === 'ended') cb.pace = fn;
      else if (name === 'started') cb.start = fn;
    },
    $: fn => fn(),
  };
  vm.createContext(cb);
  await vm.runInContext(read('脚本/Zod.txt').replace(/^import .*$/m, '').replace('export const Schema', 'const Schema'), cb);

  // 每日好感上限 15 + 终阶关系确立锁
  const state = {
    世界: { 当前校区: '香港大学', 日期: '2024/09/10' },
    剧情: {},
    校园: {
      动态流: Array.from({ length: 9 }, (_, i) => ({ 标识: 'post-' + i, 日期: '2024-09-10', 渠道: '八卦', 标题: 't' + i, 摘要: 's' + i }))
    },
    梁芷澄: { 好感度: 0, 关系阶段: '初识' },
    黎思琪: { 好感度: 75, 关系阶段: '动心' },
  };
  const step = fn => {
    const prior = structuredClone(state);
    fn(state);
    cb.pace({ stat_data: state }, { stat_data: prior });
    cb.write({ variables: { stat_data: state } });
  };
  step(s => { s.梁芷澄.好感度 = 30; });
  assert.equal(state.梁芷澄.好感度, 15, '单日好感涨幅上限 15');
  assert.equal(state.校园.动态流.length, 5, '写回后校园动态流上限 5');
  assert.equal(state.校园.动态流[0].标识, 'post-4');

  step(s => { s.世界.日期 = '2024/09/11'; s.黎思琪.好感度 = 82; s.黎思琪.关系阶段 = '重生'; });
  assert.equal(state.黎思琪.关系阶段, '上岸', '旧别名重生应兼容迁移为上岸');
  step(s => { s.世界.日期 = '2024/09/12'; s.黎思琪.好感度 = 93; s.黎思琪.关系阶段 = '专属'; });
  assert.equal(state.黎思琪.关系阶段, '上岸', '终阶未写关系确立前硬锁 89');
  assert.equal(state.黎思琪.好感度, 89);
  step(s => { s.世界.日期 = '2024/09/13'; s.黎思琪.好感度 = 93; s.黎思琪.关系阶段 = '专属'; s.剧情.关系确立 = ['黎思琪']; });
  assert.equal(state.黎思琪.关系阶段, '专属');
  assert.equal(state.黎思琪.好感度, 93);
  assert.equal(state.剧情.关系确立, undefined);

  if (fastOnly) {
    console.log('PASS: --fast 核心世界书/正则/Schema/Zod 校验通过。');
    return;
  }

  // 4. 轻量 UI 冒烟（1 个 JSDOM 并行验证正文对白 + 媒介流式零闪烁 + 桌面小游戏）
  const { JSDOM } = require('jsdom');
  const chatRe = compileRe(regexByName['正文手机通讯渲染']);
  const feedRe = compileRe(regexByName['正文社媒校园墙渲染']);
  const parRe = compileRe(regexByName['正文平行视角渲染']);
  const renderMedia = raw => raw
    .replace(chatRe, regexByName['正文手机通讯渲染'].replaceString)
    .replace(feedRe, regexByName['正文社媒校园墙渲染'].replaceString)
    .replace(parRe, regexByName['正文平行视角渲染'].replaceString)
    .replaceAll('jy-media-', 'custom-jy-media-');

  const dom = new JSDOM(
    '<div id="chat"><div class="mes" is_user="false" mesid="10"><div class="mes_text"></div></div></div><textarea id="send_textarea"></textarea>',
    { url: 'http://localhost', runScripts: 'dangerously', pretendToBeVisual: true }
  );
  const w = dom.window, d = w.document;
  const streamState = { messageId: 10, isFinished: false, isStopped: false };
  const events = {};
  w.eventOn = (ev, fn) => { (events[ev] ||= []).push(fn); return { stop() {} }; };
  w.getVariables = () => ({ stat_data: { 世界: { 当前校区: '香港大学', 当前位置: '陆佑堂' }, 主角: { 姓名: '林默' }, 梁芷澄: { 是否在场: true }, 周嘉欣: { 是否在场: true } } });
  w.SillyTavern = { getContext: () => ({ streamingProcessor: streamState, chat: { 10: { mes: '<bbs_start>2024/9/3 22:10</bbs_start>正文<bbs_end>2024/9/3 22:18</bbs_end>' } } }) };
  w.eval(read('脚本/正文对白.js'));
  w.eval(read('脚本/正文媒介渲染.js'));
  w.eval(read('脚本/桌面小游戏.js'));

  const mesText = d.querySelector('[mesid="10"] .mes_text');
  const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); };

  // 流式 Chunk 1：未闭合对话 + 未闭合 WhatsApp（模拟酒馆 DOMPurify 事后给属性套 <q>）
  mesText.innerHTML = '<p>{梁芷澄}「你今</p>' +
    renderMedia('<chat app="WhatsApp" title="梁芷澄">\n@time 22:15\n梁芷澄：快点')
      .replace('title="梁芷澄"', 'title=<q>"梁芷澄"</q>');
  await flush();
  const row1 = mesText.querySelector('[data-jy-dialogue-row]');
  const img1 = row1.querySelector('img');
  const shell1 = mesText.querySelector('.jy-mc-wa');
  const chatRow0 = shell1.querySelector('.jy-mc-row');
  assert.equal(row1.dataset.jyStreaming, 'true');
  assert.equal(chatRow0.querySelector('.jy-mc-bubble').textContent, '快点');

  // 流式 Chunk 2：整块替换 innerHTML，验证零闪烁节点复用 + 未换行内联对白 + 过滤 </ch + feed/parallel
  mesText.innerHTML =
    '<p>她<em>一本正经</em>地转移话题：{梁芷澄}「你今晚有空吗？」说完抱紧书本。</p><p>{周嘉欣}「走啦！」{林清禾}「等等</p>' +
    renderMedia(
      '<chat app="WhatsApp" title="梁芷澄" draft="算了">\n@time 22:15\n梁芷澄：快点下来\n我：[红包：宵夜]\n</ch'
    ) +
    renderMedia('<feed board="HKU Secrets" title="智华馆">\n1L 匿名生 [楼主]：有人看到\n</feed><parallel>\n@scene 傅清岚 | 22:15 | 罗便臣道 | 微凉\n她放下茶杯。\n</parallel>');
  await flush();
  const rows2 = mesText.querySelectorAll('[data-jy-dialogue-row]');
  assert.equal(rows2.length, 3);
  assert.strictEqual(rows2[0], row1, '已渲染对话气泡应复用原 DOM 节点');
  assert.strictEqual(rows2[0].querySelector('img'), img1, '头像 img 应复用原节点');
  assert.equal(mesText.querySelector('[data-jy-dialogue-plain] em')?.textContent, '一本正经');
  assert.equal(rows2[2].dataset.jyStreaming, 'true');
  assert.strictEqual(mesText.querySelector('.jy-mc-wa'), shell1, '聊天外壳应复用原 DOM 节点');
  assert.strictEqual(shell1.querySelector('.jy-mc-row'), chatRow0, '聊天行应原地续写不重建');
  assert.equal(chatRow0.querySelector('.jy-mc-bubble').textContent, '快点下来');
  assert.ok(shell1.querySelector('.jy-mc-money.is-red') && shell1.querySelector('.jy-mc-draft'));
  assert.doesNotMatch(shell1.textContent, /<\/ch/);
  assert.ok(mesText.querySelector('.jy-mf-shell.is-hku') && mesText.querySelector('.jy-mp-scene'));

  // 流式结束 + 桌面小游戏核心结算
  streamState.isFinished = true;
  (events.generation_ended || []).forEach(fn => fn());
  await new Promise(r => w.setTimeout(r, 50));
  assert.ok(mesText.querySelector('[data-jy-scene]') && mesText.querySelector('[data-jy-clock]'));

  assert.equal(w.__jyPartyGame.evalBest7([
    { suit: '♠', rank: 'A' }, { suit: '♠', rank: 'K' }, { suit: '♠', rank: 'Q' },
    { suit: '♠', rank: 'J' }, { suit: '♠', rank: '10' }, { suit: '♥', rank: '2' }, { suit: '♣', rank: '3' }
  ]).label, '皇家同花顺');
  w.__jyPartyGame.open();
  const modal = d.getElementById('jy-party-game-modal');
  [...modal.querySelectorAll('[data-pick-game] button')].find(b => b.textContent.includes('德州')).click();
  modal.querySelector('[data-pg-foot-actions] .primary').click();
  [...modal.querySelectorAll('button')].find(b => b.textContent.includes('弃牌认输')).click();
  [...modal.querySelectorAll('button')].find(b => b.textContent.includes('填入聊天输入框')).click();
  assert.match(d.getElementById('send_textarea').value, /\[聚会小游戏战报\]/);

  w.__jyDialogue.destroy();
  w.__jyMediaRendererV1.destroy();
  w.__jyPartyGame.destroy();
  w.close();
  console.log('PASS: 轻量全链路回归校验通过（世界书/EJS/order、正则、Schema/Zod、流式零闪烁与行内对白、小游戏）。');
})().catch(e => { console.error(e); process.exit(1); });
