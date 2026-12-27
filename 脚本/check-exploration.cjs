// NODE_PATH=/tmp/jy-expansion-check/node_modules node 脚本/check-exploration.cjs
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { JSDOM, VirtualConsole } = require('jsdom');
const ejs = require('ejs');
const { z } = require('zod');
const _ = require('lodash');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('正则/校园手册.html');
const periods = JSON.parse(read('数据/学期.json'));
const template = read('世界书/时间线/学期生活.txt');
const cardEntries = JSON.parse(read('青春校园物语.json')).data.character_book.entries;
for (const entry of cardEntries) {
  if (!entry.enabled || !entry.content.includes('<%')) continue;
  assert.doesNotThrow(() => ejs.compile(entry.content, { async: true }), `EJS 编译失败：${entry.comment}`);
}
// Prompt Template 合并条目后一次编译，单条编译无法发现同名声明。
const combinedWorldbook = cardEntries.map(entry => entry.content).join('\n---\n');
assert.doesNotThrow(() => ejs.compile(combinedWorldbook, { async: true }), '合并后的世界书 EJS 编译失败');
const cases = [['2020-08-31','高二上'],['2021-02-20','高二上'],['2021-02-21','高二下'],['2021-06-30','高二下'],['2021-07-01','暑假'],['2021-08-31','暑假'],['2021-09-01','高三上'],['2022-02-20','高三上'],['2022-02-21','高三下'],['2022-06-30','高三下'],['2022-07-01','已毕业']];
const engineSrc = read('脚本/状态栏渲染引擎.js');
const pure = engineSrc.slice(engineSrc.indexOf('  // JY_PERIODS_BEGIN'), engineSrc.indexOf('  // JY_CAMPUS_END'));
const sandbox = {}; vm.createContext(sandbox); vm.runInContext(pure + '\nthis.pick = (date, year) => campusPeriod(JY_PERIODS, date, year);', sandbox);
for (const [date, id] of cases) {
  assert.equal(sandbox.pick(date, 2020)?.id, id);
}
assert.equal(sandbox.pick('2031-07-04',2030).id, '暑假');
assert.equal(sandbox.pick('2021-02-30',2020),null);
assert.equal(sandbox.pick('',2020),null);
const dlcBox = {}; vm.createContext(dlcBox);
vm.runInContext(engineSrc.slice(engineSrc.indexOf('  function dlcDayProgress('), engineSrc.indexOf('  function statusFloorId(')) + '\nthis.progress = dlcDayProgress;', dlcBox);
assert.equal(dlcBox.progress('2020-09-01', '2020-09-12', 2020, '紧凑').stage, '灵潮初涌期');
assert.equal(dlcBox.progress('2020-09-01', '2020-09-12', 2020, '慢热').stage, '微兆潜龙期');
assert.equal(dlcBox.progress('2022-07-05', '2022-07-16', 2020, '极速').stage, '百宗出山期');
for (const [file, fn] of [['开局设定按钮绑定脚本.js','computeOpeningDlcProgress'], ['多功能悬浮球.js','computeDlcProgress'], ['状态栏渲染引擎.js','dlcDayProgress'], ['Zod.txt','campusDlcProgress']]) {
  const code = read('脚本/灵潮进度.js').trim().replace('campusDlcProgress',fn);
  assert.ok(read('脚本/'+file).replace(/^  /gm,'').includes(code) || read('脚本/'+file).includes(code), file);
}
assert.equal(dlcBox.progress('2024年2月29日','2024-03-01',2023,'适中').dayNumber,2);
assert.equal(dlcBox.progress('2023-02-29','2023-03-02',2022,'慢热').dayNumber,1);
assert.equal(dlcBox.progress('2022-07-01','2022-06-30',2020,'慢热').totalDays,90);
const schemaBox = {z,_}; vm.createContext(schemaBox);
vm.runInContext(read('schema.ts').replace('export const Schema','const Schema').replace(/^export type .*$/gm,'')+'\nthis.schema = Schema;', schemaBox);
const old = schemaBox.schema.parse({世界:{当前位置:'我找到的小巷'},主角:{姓名:'测试同学',重要物品:[{名称:'借书',描述:'已借未还'}]},苏晚棠:{好感度:17}});
assert.equal(old.世界.当前位置,'我找到的小巷');assert.equal(old.苏晚棠.好感度,17);assert.equal(old.主角.重要物品,undefined);
assert.equal(old.校园.有效公告.length,0);
assert.equal(old.校园.动态流.length,0);
const manifest = JSON.parse(read('tavern-cards-state.json'));
const npc = manifest.entryManifest.NPC['[暨阳]凌知夏_基础信息'];
assert.equal(npc.uid,12);
assert.equal(npc.enabled,false);
assert.ok(npc.strategy.keys.includes('凌知夏'));
assert.ok(!Object.keys(manifest.entryManifest.角色).some(key=>key.includes('凌知夏')));
assert.ok(!Object.keys(manifest.entryManifest.NSFW指导).some(key=>key.includes('凌知夏')));

async function checkOpeningMappings() {
 const greetingNames=['开学第一天','慕佳芊','苏晚棠','温书语','沈若微','许念安','陈芷汀','虞淑婉','云清晏','港大报到','梁芷澄','周嘉欣','顾以宁','林清禾','沈砚秋','伊丽莎白','叶咏诗','陆舒然','黎思琪','傅清岚'];
 const files=fs.readdirSync(path.join(root,'开场白')).filter(name=>/^\d+-.*\.txt$/.test(name)).sort();
 assert.equal(files.length,greetingNames.length);
 const greetings=files.map(file=>read('开场白/'+file));
 const exported=read('脚本/开局设定按钮绑定脚本.js').replace('  function stop() {',
   '  globalThis.openings = {names: GREETING_NAMES, scenes: GREETING_SCENES, patches: buildMvuPatches, preview: greetingTextAt, infer: inferGreetingIndex}; return;\n  function stop() {');
 const context={window:{getCharacter:()=>({first_messages:['<OpeningSetupUI/>',...greetings]})}};
 vm.runInNewContext(exported,context);
 const {names,scenes,patches,preview,infer}=context.openings;
 assert.deepEqual(Array.from(names).slice(1),greetingNames);
 const menu=read('正则/开局设定界面.html');
 const buttons=Array.from(menu.matchAll(/data-greeting="(\d+)"[^>]*>.*?class="jy-opening-scene-name">([^<]+)</g))
   .sort((a,b)=>Number(a[1])-Number(b[1]));
 assert.deepEqual(buttons.map(match=>match[2]),greetingNames);
 for(const [index,name] of greetingNames.entries()){
   assert.equal(Number(buttons[index][1]),index+1);
   assert.ok(files[index].includes(name));
   assert.equal(await preview(index+1),greetings[index].replace(/<OpeningSetupUI\s*\/>/gi,'').trim());
   assert.equal(await infer(greetings[index]),index+1);
   const isHkuGreeting = index >= 9;
   const state=Object.fromEntries(patches({
     '开始年份': isHkuGreeting ? '2024' : '2020',
     '重要物品':''
   },'preset',scenes[index+1],{ campus: isHkuGreeting ? '香港大学' : '暨阳中学' }));
   assert.ok(state['世界.当前位置']);
   assert.ok(!Object.keys(state).some(key=>key.startsWith('凌知夏.')));
   if(isHkuGreeting) assert.doesNotMatch(greetings[index], /勾着你肩膀|鼓起勇气|你开口问道|捏着八达通不知|同届赴港死党/);
   if((index>0 && index<8) || (index>9 && index<13)) assert.equal(state[name+'.是否在场'],true);
 }
 assert.match(scenes[2].location,/高二教师办公室/);
 assert.match(scenes[6].location,/高二（8）班教室/);
 assert.match(scenes[7].location,/咖啡馆/);
 assert.match(scenes[8].location,/校长办公室/);
 assert.match(scenes[9].location,/高二（8）班教室/);
 assert.equal(scenes[9].present['云清晏'].action.length>0,true);
 const custom = Object.fromEntries(patches({
   '开始年份':'2023', '开场日期':'2024-09-01', '开场地点':'桥下旧书摊', '开场时段':'傍晚',
   '班级或身份':'暨阳中学高二重点班学生'
 }, 'custom'));
 assert.equal(custom['世界.当前位置'], '桥下旧书摊');
 assert.equal(custom['主角.当前位置'], '桥下旧书摊');
 assert.equal(custom['世界.日期'], '2024/09/01');
 assert.equal(custom['世界.星期'], '星期日');
 assert.equal(custom['剧情.学期'], '高三上');
 assert.equal(custom['主角.班级'], '暨阳中学高三重点班学生');
 assert.equal(custom['温书语.是否在场'], false);
 const free = Object.fromEntries(patches({'开始年份':'2020'}, 'custom'));
 assert.equal(free['世界.当前位置'], '');
 assert.equal(free['剧情.学期'], '');
 assert.equal(scenes[8].time, '下午课');
 const first = Object.fromEntries(patches({'开始年份':'2020'}, 'preset', scenes[1]));
 const other = Object.fromEntries(patches({'开始年份':'2020'}, 'preset', scenes[2]));
 assert.equal(first['许念安.是否在场'],true);
 assert.equal(first['许念安.控制欲'],0);
 assert.equal(first['许念安.关系阶段'],'表面');
 assert.equal(first['苏晚棠.关系阶段'],'初识');
 assert.equal(first['沈若微.关系阶段'],'戒备');
 assert.equal(other['陈芷汀.关系阶段'],'交易');
 assert.equal(other['虞淑婉.关系阶段'],'师生');
 assert.equal(other['许念安.是否在场'],false);
}

async function checkOpeningArchives() {
 const openingHtml = read('正则/开局设定界面.html');
 const dom = new JSDOM('<main>' + openingHtml + '</main><textarea id="send_textarea">原有聊天草稿</textarea><button id="send_but" type="button">发送</button>', {
   runScripts:'outside-only', url:'http://localhost:8000'
 });
 const w = dom.window;
 const d = w.document;
 try {
   if (d.readyState === 'loading') await new Promise(resolve => d.addEventListener('DOMContentLoaded', resolve, {once:true}));
   const greetingTexts = fs.readdirSync(path.join(root,'开场白')).filter(name=>/^\d+-.*\.txt$/.test(name)).sort().map(f=>read('开场白/'+f));
   const messages = [{message:'<OpeningSetupUI/>'}];
   let writes = 0;
   let sentLetter = '';
   let savedFloorZero = null;
   let mockWorldbook = manifest.entryManifest['世界观']['[DLC]灵气复苏总纲与异象日程']
     ? Object.values(manifest.entryManifest).flatMap(group => Object.entries(group).map(([name, spec]) => ({ name, comment: name, enabled: spec.enabled ?? true })))
     : [];
   w.SillyTavern = { getContext: () => ({ getCurrentChatId: () => 'open-chat' }) };
   w.getChatMessages = () => messages;
   w.getCharacter = async () => ({ first_messages: ['<OpeningSetupUI/>', ...greetingTexts] });
   w.getCharWorldbookNames = () => ({ primary: '暨阳测试主书' });
   w.getWorldbookNames = () => ['暨阳测试主书'];
   w.getWorldbook = async () => mockWorldbook;
   w.updateWorldbookWith = async (_name, fn) => { mockWorldbook = fn(mockWorldbook); return mockWorldbook; };
   w.setChatMessages = async updates => {
     writes++;
     for (const up of updates) {
       if (up.message_id === 0) {
         messages[0] = { message: up.message };
         savedFloorZero = up.data;
       } else {
         messages[up.message_id].message = up.message;
       }
     }
   };
   const initStatTemplate = () => ({
     世界: { 当前校区:'', 起始年份:'', 日期:'', 星期:'', 时间段:'', 天气:'', 当前位置:'', 所在区域:'' },
     剧情: { 当前事件:'', 当前nsfw:false, 校园活动:'', 学期:'' },
     校园: { 有效公告:[], 动态流:[], 日程:{} },
     主角: { 姓名:'', 年龄:'', 出生日期:'', 性别:'', 班级:'', 当前位置:'', 外貌:'', 性格:'', 擅长与学业:'', 家庭背景:'' }
   });
   w.Mvu = {
     getMvuData: async () => savedFloorZero || ({ stat_data: initStatTemplate() }),
     setMvuVariable: async (data, keyPath, value) => {
       // 与真酒馆 MagVarUpdate _.has(e, t) 行为对齐：目标末级键未先建立时返回 false
       const parts = keyPath.split('.');
       let cur = data.stat_data;
       for (let i = 0; i < parts.length - 1; i++) {
         if (!cur || typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) return false;
         cur = cur[parts[i]];
       }
       const leaf = parts[parts.length - 1];
       if (!cur || typeof cur !== 'object' || !Object.hasOwn(cur, leaf)) return false;
       cur[leaf] = value;
       return true;
     }
   };
   const sendBtn = d.getElementById('send_but');
   Object.defineProperty(sendBtn, 'offsetParent', { value: d.body, configurable: true });
   sendBtn.addEventListener('click', () => {
     sentLetter = d.getElementById('send_textarea').value;
     messages.push({ is_user: true, message_id: 1, message: sentLetter });
   });
   w.eval(read('脚本/开局设定按钮绑定脚本.js'));
   const get = selector => d.querySelector(selector);
   const click = action => get('[data-action="' + action + '"]').click();
   const field = name => get('[data-field="' + name + '"]');
   const dlcBox = get('[data-opening-dlc]');
   const cultivationFields = get('[data-opening-dlc-fields]');
   assert.equal(dlcBox.checked, false);
   assert.equal(cultivationFields.hidden, true);
   assert.equal(cultivationFields.disabled, true);
   assert.equal(get('[data-jy-opening]').dataset.openingStep, 'portal', '初次打开应先停在双校择校门户');
   assert.equal(get('[data-opening-title]').textContent, '青衿暨阳 · 紫荆未眠');
   assert.notEqual(get('[data-preview-content]').tagName, 'PRE', '开场白预览不使用 pre 标签，避免酒馆全局 pre 背景盖白字');

   messages[0].message = greetingTexts[8];
   w.__jiyangOpeningSetupControllerV7.bind();
   await new Promise(r => w.setTimeout(r, 40));
   assert.equal(dlcBox.checked, true, '酒馆原生切到云清晏开场也应启用修行设定');
   assert.equal(cultivationFields.hidden, false);
   assert.equal(get('[data-jy-opening]').dataset.openingStep, 'form', '原生切到云清晏开场时应直达建档表单');
   messages[0].message = '<OpeningSetupUI/>';
   w.__jiyangOpeningSetupControllerV7.bind();
   await new Promise(r => w.setTimeout(r, 40));

   click('back-portal');
   assert.equal(get('[data-jy-opening]').dataset.openingStep, 'portal');
   assert.equal(get('[data-jy-opening]').dataset.campusAnim, undefined);
   assert.equal(get('[data-opening-title]').textContent, '青衿暨阳 · 紫荆未眠');
   get('.jy-opening-portal [data-action="select-campus"][data-campus-choice="香港大学"]').click();
   assert.equal(get('[data-jy-opening]').dataset.openingStep, 'form');
   assert.equal(get('[data-jy-opening]').dataset.campus, '香港大学');
   assert.equal(get('[data-jy-opening]').dataset.campusAnim, 'hku', '切入港大应触发紫荆未眠过渡动画');
   assert.match(get('[data-opening-kicker]').textContent, /紫荆未眠/);
   assert.equal(get('[data-opening-stamp]').textContent, '港島建檔');
   click('back-portal');
   assert.equal(get('[data-jy-opening]').dataset.openingStep, 'portal');
   get('.jy-opening-portal [data-action="select-campus"][data-campus-choice="暨阳中学"]').click();
   assert.equal(get('[data-jy-opening]').dataset.openingStep, 'form');
   assert.equal(get('[data-jy-opening]').dataset.campus, '暨阳中学');
   assert.equal(get('[data-jy-opening]').dataset.campusAnim, 'jiyang', '切入暨阳应触发青衿暨阳过渡动画');
   assert.match(get('[data-opening-kicker]').textContent, /青衿暨阳/);
   assert.equal(get('[data-opening-stamp]').textContent, '宣纸入学');

   click('show-archives');
   assert.equal(get('[data-opening-archives]').open, true);
   assert.equal(get('[data-opening-archives] summary').textContent, '学籍档案');
   field('姓名').value = '陈默';
   field('开场日期').value = '2020-11-06';
   field('开场地点').value = '桥下旧书摊';
   field('性格').value = '说话直\n喜欢旧书';
   field('年龄').value = '';
   get('[data-mode="custom"]').click();
   get('[data-custom-opening]').value = ' 雨停了。\n有人把书摞到木箱上。';
   get('[data-opening-action]').value = '把伞收起来。';
   dlcBox.checked = true;
   dlcBox.dispatchEvent(new w.Event('change', { bubbles: true }));
   assert.equal(cultivationFields.disabled, false);
   assert.ok([...field('灵根资质').list.options].some(option => option.value === '水灵根'));
   field('灵根资质').value = '水灵根';
   field('体质').value = '寒潭灵体';
   field('灵潮节奏').value = '紧凑';
   field('灵潮节奏').dispatchEvent(new w.Event('change', { bubbles: true }));
   assert.match(get('[data-opening-dlc-hint]').textContent, /100日线.*第 101 日起百宗出山/);
   click('save-archive');
   const first = get('[data-archive-select]').value;
   assert.ok(first);
   get('[data-archive-name]').value = '<b>另一个开局</b>';
   field('姓名').value = '陈小桥';
   dlcBox.checked = false;
   dlcBox.dispatchEvent(new w.Event('change', { bubbles: true }));
   assert.equal(cultivationFields.hidden, true);
   click('save-archive');
   const second = get('[data-archive-select]').value;
   assert.notEqual(second, first);
   assert.match(get('[data-archive-select] option:checked').textContent, /<b>另一个开局<\/b>/);
   click('clear');
   assert.equal(dlcBox.checked, false);
   assert.equal(field('灵潮节奏').value, '慢热');
   assert.equal(w.localStorage.length, 2);

   field('姓名').value='未完成草稿';
   field('姓名').dispatchEvent(new w.Event('input',{bubbles:true}));
   assert.equal(w.sessionStorage.length,1);
   get('main').innerHTML = openingHtml;
   w.__jiyangOpeningSetupControllerV7.bind();
   assert.equal(get('[data-action=resume-form]').hidden,false);
   click('resume-form');
   assert.equal(field('姓名').value,'未完成草稿');
   click('clear');
   assert.equal(w.sessionStorage.length,0);
   // Remount the actual opening in a new chat. The archive belongs to the site, independent of either form.
   get('main').innerHTML = openingHtml;
   w.__jiyangOpeningSetupControllerV7.bind();
   const panel = get('[data-opening-archives]');
   panel.open = true;
   panel.dispatchEvent(new w.Event('toggle'));
   assert.equal(get('[data-archive-select]').options.length, 2);
   get('[data-archive-select]').value = first;
   click('load-archive');
   assert.equal(field('姓名').value, '陈默');
   assert.equal(field('年龄').value, '');
   assert.equal(field('性格').value, '说话直\n喜欢旧书');
   assert.equal(field('开场日期').value, '2020-11-06');
   assert.equal(field('开场地点').value, '桥下旧书摊');
   assert.equal(get('[data-opening-dlc]').checked, true);
   assert.equal(field('灵根资质').value, '水灵根');
   assert.equal(field('体质').value, '寒潭灵体');
   assert.equal(field('灵潮节奏').value, '紧凑');
   assert.equal(get('[data-jy-opening]').dataset.openingMode, 'custom');
   assert.equal(get('[data-custom-opening]').value, ' 雨停了。\n有人把书摞到木箱上。');
   assert.equal(get('[data-opening-action]').value, '把伞收起来。');
   assert.equal(get('#send_textarea').value, '原有聊天草稿');
   assert.equal(writes, 0);
   assert.equal(get('[data-id-preview-name]').textContent, '陈默');

   get('[data-opening-dlc]').checked = false;
   get('[data-opening-dlc]').dispatchEvent(new w.Event('change', { bubbles: true }));
   get('[data-action="apply-template"][data-template="merchant"]').click();
   assert.equal(field('开场地点').value, '暨阳路校门口');
   assert.equal(field('开场日期').value, '2020-09-01');
   assert.equal(get('[data-id-preview-class]').textContent, '暨阳中学高二重点班插班生');
   get('[data-action="apply-template"][data-template="eagle"]').click();
   assert.equal(field('开场地点').value, '老鹰山 听风亭');
   get('[data-action="apply-template"][data-template="gaokao"]').click();
   assert.equal(field('开场日期').value, '2022-02-26');
   assert.equal(get('[data-opening-action]').value.length > 0, true);
   get('[data-action="apply-template"][data-template="graduated"]').click();
   assert.equal(field('开场日期').value, '2022-07-18');
   assert.equal(field('班级或身份').value, '暨阳中学毕业生');
   get('[data-action="apply-template"][data-template="immortal"]').click();
   assert.equal(field('开场日期').value, '2020-09-03');
   assert.equal(get('[data-opening-dlc]').checked, true);

   // Select preset scene 09 (云清晏转学) and toggle DLC OFF->auto-revert / ON->submit cleanly
   get('[data-opening-dlc]').checked = false;
   get('[data-opening-dlc]').dispatchEvent(new w.Event('change', { bubbles: true }));
   get('[data-mode="preset"]').click();
   get('[data-action="select-greeting"][data-greeting="9"]').click();
   await new Promise(r => w.setTimeout(r, 40));
   assert.equal(get('[data-opening-dlc]').checked, true, '选云清晏转学开场应自动勾选修仙DLC');
   assert.match(get('[data-preview-content]').textContent, /外省转来借读的新同学[\s\S]*云清晏/);
   get('[data-opening-dlc]').checked = false;
   get('[data-opening-dlc]').dispatchEvent(new w.Event('change', { bubbles: true }));
   assert.equal(get('[data-jy-opening]').dataset.greetingIndex, '1', '关闭DLC应退回开学第一天');
   get('[data-action="select-greeting"][data-greeting="9"]').click();
   await new Promise(r => w.setTimeout(r, 40));
   get('[data-action="close-preview"]').click();
   get('[data-opening-action]').value = '递过一叠新课本并示意旁边的空位。';
   let dlcEvents = 0;
   w.addEventListener('jy-aura-dlc-changed', () => { dlcEvents++; });
   field('起始技能').value='摄影：熟练';
   field('港币').value='0';
   field('美元').value='81.25';
   const fullWorldbook = mockWorldbook;
   mockWorldbook = fullWorldbook.filter(e => e.name !== '云清晏_基础信息');
   get('[data-page="review"]').click();
   click('confirm');
   await new Promise(r => w.setTimeout(r, 40));
   assert.equal(writes, 0, '缺失必需 DLC 条目时不提交首楼');
   assert.match(d.body.textContent, /当前世界书缺少修仙条目/);
   mockWorldbook = fullWorldbook;
   get('[data-page="review"]').click();
   click('confirm');
   await new Promise(r => w.setTimeout(r, 250));
   assert.equal(writes, 1);
   assert.equal(savedFloorZero.stat_data.主角.技能.摄影,'熟练');
   assert.equal(savedFloorZero.stat_data.主角.钱包.港币,0);
   assert.equal(savedFloorZero.stat_data.主角.钱包.美元,81.25);
   assert.equal(savedFloorZero.stat_data.主角.总资产,'0.00 HKD, 81.25 USD');
   assert.equal(dlcEvents > 0, true);
   assert.match(sentLetter, /当前开场: 云清晏[\s\S]*修仙DLC: 开启/);
   assert.match(sentLetter, /灵根资质: 水灵根\n体质: 寒潭灵体\n灵潮节奏: 紧凑/);
   assert.equal(savedFloorZero.stat_data.剧情.灵气复苏.已开启, true);
   assert.equal(savedFloorZero.stat_data.剧情.灵气复苏.开启日期, '2020-09-03');
   assert.equal(savedFloorZero.stat_data.剧情.灵气复苏.节奏, '紧凑');
   assert.equal(savedFloorZero.stat_data.主角.修行.灵根资质, '水灵根');
   assert.equal(schemaBox.schema.parse(savedFloorZero.stat_data).主角.修行.体质, '寒潭灵体');
   assert.match(get('[data-opening-summary-text]').textContent, /灵根资质：水灵根 · 体质：寒潭灵体 · 灵潮节奏：紧凑/);
   assert.equal(savedFloorZero.stat_data.世界.当前校区, '暨阳中学');
   assert.equal(savedFloorZero.stat_data.苏晚棠.关系阶段, '初识');
   assert.equal(savedFloorZero.stat_data.云清晏.是否在场, true);
   assert.equal(savedFloorZero.stat_data.谢昭宁.是否在场, false);
   assert.equal(mockWorldbook.find(e => e.name === '[暨阳]世界设定').enabled, true);
   assert.equal(mockWorldbook.find(e => e.name === '[DLC]灵气复苏总纲与异象日程').enabled, true);
   assert.equal(mockWorldbook.find(e => e.name === '云清晏_基础信息').enabled, true);
   assert.equal(schemaBox.schema.parse(savedFloorZero.stat_data).云清晏.是否在场, true);
   // 预览香港大学舞台切换（Step B 已开放，切换触发对应主题与动画且自动切至港大开场）
   get('.jy-opening-stagebar [data-action="select-campus"][data-campus-choice="香港大学"]').click();
   assert.equal(get('[data-jy-opening]').dataset.campus, '香港大学');
   assert.equal(get('[data-jy-opening]').dataset.campusAnim, 'hku');
   assert.equal(get('[data-campus-notice]').hidden, true);
   get('.jy-opening-stagebar [data-action="select-campus"][data-campus-choice="暨阳中学"]').click();
   assert.equal(get('[data-jy-opening]').dataset.campusAnim, 'jiyang');
   assert.equal(get('[data-campus-notice]').hidden, true);

   click('reset-opening');
   assert.equal(field('体质').value, '寒潭灵体');
   assert.equal(field('灵潮节奏').value, '紧凑');
   field('灵潮节奏').value = '慢热';
   field('灵潮节奏').dispatchEvent(new w.Event('change', { bubbles: true }));
   get('[data-custom-opening]').value = '';
   field('开场日期').value = '';
   field('开场时段').value = '';
   field('开场地点').value = '';
   get('[data-action="select-greeting"][data-greeting="9"]').click();
   await new Promise(r => w.setTimeout(r, 40));
   click('rewrite-preview');
   assert.match(get('[data-custom-opening]').value, /云清晏。请多指教/);
   get('[data-page="review"]').click();
   click('confirm');
   await new Promise(r => w.setTimeout(r, 40));
   assert.equal(writes, 2);
   assert.equal(savedFloorZero.stat_data.云清晏.是否在场, true);
   click('reset-opening');
   field('灵根资质').value = '';
   field('体质').value = '';
   get('[data-custom-opening]').value = '花名册上有个名字叫云清晏。教室里还没来人。';
   field('开场日期').value = '2022-06-30';
   field('开场日期').dispatchEvent(new w.Event('input', { bubbles: true }));
   assert.match(get('[data-opening-dlc-hint]').textContent, /高三自适应120日线.*第 121 日起百宗出山/);
   get('[data-page="review"]').click();
   click('confirm');
   await new Promise(r => w.setTimeout(r, 40));
   assert.equal(writes, 3);
   assert.equal(messages.length, 2, '改写首楼只更新已有开局消息');
   assert.equal(savedFloorZero.stat_data.云清晏.是否在场, false);
   assert.equal(savedFloorZero.stat_data.云清晏.动作, '');
   assert.equal(savedFloorZero.stat_data.主角.修行.灵根资质, '未测');
   assert.equal(savedFloorZero.stat_data.主角.修行.体质, '未明');

   w.confirm = () => false;
   click('delete-archive');
   assert.ok(w.localStorage.getItem(first));
   w.confirm = () => true;
   click('delete-archive');
   assert.equal(w.localStorage.getItem(first), null);
   assert.ok(w.localStorage.getItem(second));

   // 切换至香港大学舞台、选中 12-周嘉欣 预设开场并提交：应互斥切换世界书并仅写入港大变量
   savedFloorZero = { stat_data: initStatTemplate() };
   click('reset-opening');
   get('[data-mode="preset"]').click();
   get('[data-action="select-campus"][data-campus-choice="香港大学"]').click();
   assert.equal(get('[data-jy-opening]').dataset.campus, '香港大学');
   assert.equal(get('[data-opening-dlc]').checked, false);
   get('[data-action="select-greeting"][data-greeting="12"]').click();
   await new Promise(r => w.setTimeout(r, 40));
   get('[data-action="close-preview"]').click();
   get('[data-page="review"]').click();
   click('confirm');
   await new Promise(r => w.setTimeout(r, 250));
   assert.equal(writes, 4);
   assert.equal(savedFloorZero.stat_data.世界.当前校区, '香港大学');
   assert.equal(savedFloorZero.stat_data.周嘉欣.是否在场, true);
   assert.equal(savedFloorZero.stat_data.梁芷澄.是否在场, false);
   assert.equal(savedFloorZero.stat_data.伊丽莎白.是否在场, false);
   assert.equal(savedFloorZero.stat_data.苏晚棠, undefined);
   assert.equal(mockWorldbook.find(e => e.name === '[港大]世界设定').enabled, true);
   assert.equal(mockWorldbook.find(e => e.name === '[暨阳]世界设定').enabled, false);

   // 选中 16-伊丽莎白 预设开场并提交：应正确激活伊丽莎白在场与港大校区
   savedFloorZero = { stat_data: initStatTemplate() };
   get('[data-page="scene"]').click();
   get('[data-action="select-greeting"][data-greeting="16"]').click();
   await new Promise(r => w.setTimeout(r, 40));
   get('[data-action="close-preview"]').click();
   get('[data-page="review"]').click();
   click('confirm');
   await new Promise(r => w.setTimeout(r, 250));
   assert.equal(savedFloorZero.stat_data.世界.当前校区, '香港大学');
   assert.equal(savedFloorZero.stat_data.伊丽莎白.是否在场, true);
   assert.equal(savedFloorZero.stat_data.梁芷澄.是否在场, false);
   assert.match(savedFloorZero.stat_data.伊丽莎白.内心独白, /^[A-Za-z0-9\s.,'"!?—\-…]+$/);
   assert.match(read('世界书/变量/变量更新规则.yaml'), /伊丽莎白\.内心独白用英文/);

   // 选中 17-叶咏诗 预设开场并提交：应正确激活叶咏诗在场与港大校区
   savedFloorZero = { stat_data: initStatTemplate() };
   get('[data-page="scene"]').click();
   get('[data-action="select-greeting"][data-greeting="17"]').click();
   await new Promise(r => w.setTimeout(r, 40));
   get('[data-action="close-preview"]').click();
   get('[data-page="review"]').click();
   click('confirm');
   await new Promise(r => w.setTimeout(r, 250));
   assert.equal(savedFloorZero.stat_data.世界.当前校区, '香港大学');
   assert.equal(savedFloorZero.stat_data.叶咏诗.是否在场, true);
   assert.equal(savedFloorZero.stat_data.伊丽莎白.是否在场, false);

   // 选中 18-陆舒然 预设开场并提交：应正确激活陆舒然在场与港大校区
   savedFloorZero = { stat_data: initStatTemplate() };
   get('[data-page="scene"]').click();
   get('[data-action="select-greeting"][data-greeting="18"]').click();
   await new Promise(r => w.setTimeout(r, 40));
   get('[data-action="close-preview"]').click();
   get('[data-page="review"]').click();
   click('confirm');
   await new Promise(r => w.setTimeout(r, 250));
   assert.equal(savedFloorZero.stat_data.世界.当前校区, '香港大学');
   assert.equal(savedFloorZero.stat_data.陆舒然.是否在场, true);
   assert.equal(savedFloorZero.stat_data.叶咏诗.是否在场, false);

   // 选中 19-黎思琪 预设开场并提交：应正确激活黎思琪在场（戒备）与港大校区
   savedFloorZero = { stat_data: initStatTemplate() };
   get('[data-page="scene"]').click();
   get('[data-action="select-greeting"][data-greeting="19"]').click();
   await new Promise(r => w.setTimeout(r, 40));
   get('[data-action="close-preview"]').click();
   get('[data-page="review"]').click();
   click('confirm');
   await new Promise(r => w.setTimeout(r, 250));
   assert.equal(savedFloorZero.stat_data.世界.当前校区, '香港大学');
   assert.equal(savedFloorZero.stat_data.黎思琪.是否在场, true);
   assert.equal(savedFloorZero.stat_data.黎思琪.关系阶段, '戒备');
   assert.equal(savedFloorZero.stat_data.陆舒然.是否在场, false);

   // AI 按自定义指令生成开场：不填地点/第一幕/开局动作也可提交，首楼保持干净不塞 OOC 指令，letter 带完整生成契约并匹配开局档案通知书正则
   savedFloorZero = { stat_data: initStatTemplate() };
   click('reset-opening');
   get('[data-page="scene"]').click();
   get('[data-mode="custom"]').click();
   get('[data-action="select-custom-kind"][data-custom-kind-pick="ai"]').click();
   field('开场地点').value = '';
   field('开场日期').value = '';
   field('开场时段').value = '';
   get('[data-custom-opening]').value = '';
   get('[data-opening-action]').value = '';
   get('[data-custom-prompt]').value = '暴雨夜在铜锣湾旧书店躲雨，偶遇刚打完辩论赛的梁芷澄，氛围冷冽拉扯。';
   get('[data-page="review"]').click();
   assert.match(get('[data-review]').textContent, /AI 自定义生成开场[\s\S]*暴雨夜在铜锣湾旧书店躲雨/);
   click('confirm');
   await new Promise(r => w.setTimeout(r, 250));
   assert.equal(messages[0].message.trim(), '<OpeningSetupUI/>', 'AI 指令开局未填坐标时首楼仅保留占位，不把指令写入首楼正文');
   assert.match(messages[1].message, /当前开场: 自定义开局/);
   assert.match(messages[1].message, /自定义开局指令: 暴雨夜在铜锣湾旧书店躲雨，偶遇刚打完辩论赛的梁芷澄，氛围冷冽拉扯。/);
   assert.match(messages[1].message, /本次由你直接创作故事的正式开场白与第一幕剧情/);
   const letterRegexSrc = manifest.regex_scripts['开局档案通知书'].findRegex;
   const letterRegex = new RegExp(letterRegexSrc.slice(1, letterRegexSrc.lastIndexOf('/')), letterRegexSrc.slice(letterRegexSrc.lastIndexOf('/') + 1));
   assert.ok(letterRegex.test(messages[1].message), 'AI 自定义开局发送的 letter 必须继续匹配开局档案通知书正则');
   // 重建界面同步应正确还原 AI 自定义指令与模式
   get('main').innerHTML = openingHtml;
   w.__jiyangOpeningSetupControllerV7.bind();
   await new Promise(r => w.setTimeout(r, 40));
   assert.equal(get('[data-jy-opening]').dataset.openingMode, 'custom');
   assert.equal(get('[data-jy-opening]').dataset.customKind, 'ai');
   assert.equal(get('[data-custom-prompt]').value, '暴雨夜在铜锣湾旧书店躲雨，偶遇刚打完辩论赛的梁芷澄，氛围冷冽拉扯。');
   assert.equal(get('[data-custom-opening]').value, '');
 } finally {
   w.__jiyangOpeningSetupControllerV7?.stop();
   w.close();
 }
}

function checkRetiredCharacter(write) {
 const history={世界:{日期:'2020-09-03'},剧情:{当日关系增量:{日期:'2020-09-03',已用:{'凌知夏.好感度':3}}},主角:{重要物品:[{名称:'竞赛笔记',描述:'借来查解法'}]},凌知夏:{好感度:97,关系阶段:'熟悉'},苏晚棠:{好感度:12}};
 history.剧情.重大情感申请=[{事件:'旧申请'}];
 history.剧情.已结算重大情感事件=[{事件:'旧记录'}];
 history.剧情.推进节奏 = '日常铺垫';
 history.剧情.事件冷却 = 2;
 history.剧情.上次焦点角色 = '苏晚棠';
 const exact=JSON.stringify(history);
 const checked=schemaBox.schema.parse(history);
 assert.equal(checked.凌知夏,undefined);
 assert.equal(checked.主角.重要物品,undefined);
 assert.equal(checked.苏晚棠.好感度,12);
 const snapshot=ejs.render(read('世界书/变量/变量列表.txt'),{getvar:()=>history});
 assert.doesNotMatch(snapshot,/凌知夏|重要物品|竞赛笔记|当日关系增量|重大情感申请|已结算重大情感事件|推进节奏|事件冷却|上次焦点角色/);
 const continued=structuredClone(history);
 write({variables:{stat_data:continued}});
 assert.equal(continued.凌知夏,undefined);
 assert.equal(continued.剧情.当日关系增量,undefined);
 assert.equal(continued.剧情.重大情感申请,undefined);
 assert.equal(continued.剧情.已结算重大情感事件,undefined);
 assert.equal(continued.剧情.推进节奏,undefined);
 assert.equal(continued.剧情.事件冷却,undefined);
 assert.equal(continued.剧情.上次焦点角色,undefined);
 assert.equal(continued.苏晚棠.好感度,12);
 assert.equal(continued.主角.重要物品,undefined);
 assert.equal(JSON.stringify(history),exact);
 assert.doesNotMatch(html,/stat_data\.凌知夏|avatars\/zhixia/);
 assert.doesNotMatch(read('脚本/正文对白.js'),/avatars\/zhixia/);
}
for (const alias of ['老鹰山仙人','听风亭','旧值守屋','周伯','山路旧照']) assert.ok(manifest.entryManifest.事件['[暨阳]老鹰山仙人'].strategy.keys.includes(alias));
assert.ok(!manifest.entryManifest.事件['[暨阳]远足'].strategy.keys.includes('老鹰山'));
const eventEntries = Object.values(manifest.entryManifest.事件);
assert.equal(eventEntries.length, 40);
for (const side of [
  '[暨阳]万风地库', '[暨阳]珍珠局',
  '[港大]半山夜梯与大状家宴', '[港大]深水埗冰室危局', '[港大]西环黑中介与回南天惊魂',
  '[港大]天台暗房与废墟夜拍', '[港大]西半山红笔与评教风波', '[港大]兰桂坊暗流与北上周末',
  '[港大]兰桂坊后巷与VIP暗角', '[港大]唐楼薄墙夜声与天台湿身',
  '[港大]舍堂混宿层深夜暗流', '[港大]半山夜雨与禁果温室',
  '[港大]坚尼地城海景公寓与落日微醺',
  '[港大]智华馆暗锁与西环私密契约',
  '[港大]过关北上与西环孤岛夜',
  '[港大]富士发利霓虹与上岸暗夜',
  '[港大]罗便臣道主卧与半山暗香',
]) {
  const entry = manifest.entryManifest.事件[side];
  assert.ok(entry && entry.enabled === false && entry.strategy.scan_depth === 2);
  assert.ok(read(entry.path || entry.contents?.[0]?.file).length > 0);
}
assert.ok(manifest.entryManifest.事件['[暨阳]万风地库'].strategy.keys.includes('万风'));
assert.ok(manifest.entryManifest.事件['[暨阳]珍珠局'].strategy.keys.includes('澹珠记'));
const worldbookByName = new Map(cardEntries.map(entry => [entry.comment, entry]));
const matchesWorldbookKey = (entryName, ...messages) => {
  const entry = worldbookByName.get(entryName);
  const buffer = '\x01' + messages.slice(0, entry.extensions.scan_depth ?? 2).join('\n\x01');
  return entry.keys.some(key => {
    const pattern = key.match(/^\/(.+)\/([gimsuy]*)$/);
    return pattern ? new RegExp(pattern[1], pattern[2]).test(buffer) : buffer.includes(key);
  });
};
for (const [name, misses, hits] of [
  ['[暨阳]老鹰山仙人', ['聊到老鹰山远处的风景'], ['周末去老鹰山步道跑步', '问周伯那张山路旧照', '在听风亭歇一会']],
  ['[DLC]老鹰山灵脉与古宗秘藏', ['老家的院子有口枯井', '云清晏说自己来自太微云岫宗'], ['走到听风亭和周伯打个招呼', '找镇风铎', '查一下云岫宗山门', '去老鹰山灵脉看看']],
  ['[暨阳]珍珠局', ['我家在山下湖，手链用的是淡水珍珠'], ['去澹珠记看看', '去珍珠市场看开蚌']],
  ['[DLC]境界描述', ['他说这首诗的境界很高'], ['我现在是什么境界', '开始炼气']],
  ['[暨阳]虞淑婉_日常接触', ['去英语老师办公室交作业', '到行政楼一楼交表'], ['去校长办公室找虞校长']],
  ['[暨阳]虞淑婉_基础信息', ['听同学说今天校长在升旗台讲话'], ['去找虞校长汇报', '虞淑婉在办公室']],
  ['[暨阳]虞淑婉_NSFW指导', ['听同学说今天校长在升旗台讲话'], ['虞淑婉轻轻贴近']],
  ['[暨阳]俞嘉豪_基础信息', ['他们在聊电视剧里的联姻'], ['问问苏俞联姻是怎么回事', '去见俞嘉豪']],
  ['[暨阳]慕佳芊_基础信息', [], ['慕老师，作业交给你']],
  ['[暨阳]慕佳芊_性格调色盘', [], ['慕老师，作业交给你']],
  ['[暨阳]许念安_基础信息', [], ['学委，我来交作业']],
  ['[暨阳]许念安_性格调色盘', [], ['学委，我来交作业']],
]) {
  for (const line of misses) assert.equal(matchesWorldbookKey(name, line), false, name + ' 误触发：' + line);
  for (const line of hits) assert.equal(matchesWorldbookKey(name, line), true, name + ' 漏触发：' + line);
}
const garageGate = worldbookByName.get('[暨阳]万风地库').content.split('\n')[0];
assert.match(garageGate, /^@@if /);
const allowsGarage = (place, zone, message, previous = '') =>
  matchesWorldbookKey('[暨阳]万风地库', message, previous) &&
  ejs.render('<%- !!(' + garageGate.slice(5) + ') %>', {
    lastUserMessage: message,
    getvar: key => key.endsWith('当前位置') ? place : zone,
  }) === 'true';
for (const [place, zone, message, previous, expected] of [
  ['高二八班教室', '校园', '课间聊起周末去万风看电影', '', false],
  ['年级组办公室', '校园', '我说起昨天去了万风健身房', '', false],
  ['教室', '', '<本轮用户输入>聊周末去万风看电影</本轮用户输入>旧记忆：在万风车库取车', '', false],
  ['家里', '家', '去小区地下车库取车', '昨天去万风', false],
  ['万风三楼餐厅', '城区', '吃完了，下楼取车', '', true],
  ['商场电梯', '城区', '到 b2，出去看看', '', true],
  ['', '', '我去地下停车场找一下', '', true],
  ['校长室', '校园', '场景切到万风，我下楼取车', '', true],
  ['教室', '校园', '坐电梯下到 B2', '两人吃完饭走向万风的电梯', true],
  ['B2车库', '城区', '沿着柱子继续走', '先往地库里走', true],
]) {
  assert.equal(allowsGarage(place, zone, message, previous), expected, '万风地库：' + message);
}
const garageBody = worldbookByName.get('[暨阳]万风地库').content.split('\n').slice(1).join('\n');
assert.match(ejs.render(garageBody, { getvar: (_k, opts) => opts?.defaults ?? '' }), /暗角车震[\s\S]*俞嘉豪/);
const garageCommitted = ejs.render(garageBody, {
  getvar: k => k.endsWith('关系阶段') ? '卸妆' : (k.endsWith('好感度') ? 85 : ''),
});
assert.match(garageCommitted, /地库日常/);
assert.doesNotMatch(garageCommitted, /暗角车震|呻吟|胸衣|内裤/);
const evalHkuNightEntry = (entryName, vars, message, previous = '') => {
  if (!matchesWorldbookKey(entryName, message, previous)) return { matched: false, allowed: false, body: '' };
  const lines = worldbookByName.get(entryName).content.split('\n');
  const gate = lines[0];
  assert.match(gate, /^@@if /);
  const getvar = (k, opts) => Object.hasOwn(vars, k) ? vars[k] : (opts?.defaults ?? '');
  const allowed = ejs.render('<%- !!(' + gate.slice(5) + ') %>', { lastUserMessage: message, getvar }) === 'true';
  const body = allowed ? ejs.render(lines.slice(1).join('\n'), { lastUserMessage: message, getvar }).trim() : '';
  return { matched: true, allowed, body };
};
{
  const hkuDayClass = { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '百周年校园讲堂', 'stat_data.世界.时间段': '上午' };
  assert.equal(evalHkuNightEntry('[港大]兰桂坊后巷与VIP暗角', hkuDayClass, '课间听同学聊起兰桂坊的酒价').allowed, false);
  assert.equal(evalHkuNightEntry('[港大]唐楼薄墙夜声与天台湿身', hkuDayClass, '上午路过坚尼地城唐楼底商买面包').allowed, false);
  assert.equal(evalHkuNightEntry('[港大]舍堂混宿层深夜暗流', hkuDayClass, '上午去洗衣房拿干衣服').allowed, false);
  assert.equal(evalHkuNightEntry('[港大]半山夜雨与禁果温室', hkuDayClass, '上午经过般咸道去上课').allowed, false);
  assert.equal(evalHkuNightEntry('[港大]兰桂坊后巷与VIP暗角', { 'stat_data.世界.当前校区': '暨阳中学', 'stat_data.世界.当前位置': '兰桂坊清吧', 'stat_data.世界.时间段': '深夜' }, '深夜去中环兰桂坊的酒吧后巷与VIP卡座暗角转转').allowed, false);

  const lkfLow = evalHkuNightEntry('[港大]兰桂坊后巷与VIP暗角', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '中环', 'stat_data.世界.时间段': '深夜', 'stat_data.顾以宁.好感度': 20, 'stat_data.梁芷澄.好感度': 60 }, '深夜去中环兰桂坊的酒吧后巷与VIP卡座暗角转转，看看微醺局里有什么动静。');
  assert.equal(lkfLow.allowed, true);
  assert.match(lkfLow.body, /不与<user>发生越界[\s\S]*试探期边缘擦火/);
  const lkfHigh = evalHkuNightEntry('[港大]兰桂坊后巷与VIP暗角', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '兰桂坊清吧', 'stat_data.世界.时间段': '深夜', 'stat_data.顾以宁.好感度': 45, 'stat_data.梁芷澄.好感度': 82 }, '推门去酒吧后巷透气');
  assert.equal(lkfHigh.allowed, true);
  assert.match(lkfHigh.body, /顾以宁（已入暧昧推拉，好感 45）[\s\S]*梁芷澄（已入动容，好感 82）/);

  const tanglouHit = evalHkuNightEntry('[港大]唐楼薄墙夜声与天台湿身', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '科士街唐楼', 'stat_data.世界.时间段': '深夜', 'stat_data.林清禾.好感度': 60, 'stat_data.顾以宁.好感度': 48 }, '深夜冒雨去坚尼地城科士街唐楼与天台红灯暗房避雨，听听薄墙隔壁的动静。');
  assert.equal(tanglouHit.allowed, true);
  assert.match(tanglouHit.body, /互相依赖期边缘张力[\s\S]*顾以宁擦火分支/);

  const hallHit = evalHkuNightEntry('[港大]舍堂混宿层深夜暗流', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '薄扶林舍堂', 'stat_data.世界.时间段': '深夜', 'stat_data.周嘉欣.好感度': 65 }, '凌晨去薄扶林舍堂混宿走廊、Pantry茶水间与深夜洗衣房转转。');
  assert.equal(hallHit.allowed, true);
  assert.match(hallHit.body, /消防梯与暗灯Pantry撞破[\s\S]*洗衣房躲人擦火/);

  const midLevelsHit = evalHkuNightEntry('[港大]半山夜雨与禁果温室', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '西半山', 'stat_data.世界.时间段': '夜晚', 'stat_data.沈砚秋.好感度': 58, 'stat_data.梁芷澄.好感度': 55 }, '傍晚夜雨时分去西半山般咸道旧洋楼避雨，或留意陆佑堂后台更衣室的动静。');
  assert.equal(midLevelsHit.allowed, true);
  assert.match(midLevelsHit.body, /禁果越界[\s\S]*裸背指尖擦火/);

  assert.equal(evalHkuNightEntry('[港大]坚尼地城海景公寓与落日微醺', hkuDayClass, '上午去百周年上课').allowed, false);
  const elizabethLow = evalHkuNightEntry('[港大]坚尼地城海景公寓与落日微醺', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '坚尼地城新海旁', 'stat_data.世界.时间段': '傍晚', 'stat_data.伊丽莎白.好感度': 25 }, '傍晚去坚尼地城新海旁看看落日');
  assert.equal(elizabethLow.allowed, true);
  assert.match(elizabethLow.body, /阳台夜话分支/);
  const elizabethHigh = evalHkuNightEntry('[港大]坚尼地城海景公寓与落日微醺', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '坚尼地城海景公寓', 'stat_data.世界.时间段': '夜晚', 'stat_data.伊丽莎白.好感度': 52 }, '在海景公寓喝点白葡萄酒听黑胶');
  assert.equal(elizabethHigh.allowed, true);
  assert.match(elizabethHigh.body, /伊丽莎白海景微醺分支/);

  assert.equal(evalHkuNightEntry('[港大]智华馆暗锁与西环私密契约', hkuDayClass, '上午去百周年上课').allowed, false);
  const wincyLow = evalHkuNightEntry('[港大]智华馆暗锁与西环私密契约', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '智华馆讨论室', 'stat_data.世界.时间段': '深夜', 'stat_data.叶咏诗.好感度': 30 }, '深夜去讨论室找叶咏诗');
  assert.equal(wincyLow.allowed, true);
  assert.match(wincyLow.body, /深夜裂痕分支/);
  const wincyHigh = evalHkuNightEntry('[港大]智华馆暗锁与西环私密契约', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '西环单身公寓', 'stat_data.世界.时间段': '夜晚', 'stat_data.叶咏诗.好感度': 58 }, '确认安全词与叶咏诗独处');
  assert.equal(wincyHigh.allowed, true);
  assert.match(wincyHigh.body, /叶咏诗私密契约分支/);

  assert.equal(evalHkuNightEntry('[港大]过关北上与西环孤岛夜', hkuDayClass, '上午去百周年上课').allowed, false);
  const shuranMid = evalHkuNightEntry('[港大]过关北上与西环孤岛夜', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '深圳南山', 'stat_data.世界.时间段': '傍晚', 'stat_data.陆舒然.好感度': 55 }, '周末过关北上深圳找陆舒然逛街');
  assert.equal(shuranMid.allowed, true);
  assert.match(shuranMid.body, /北上依恋分支/);
  const shuranHigh = evalHkuNightEntry('[港大]过关北上与西环孤岛夜', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '深圳南山', 'stat_data.世界.时间段': '夜晚', 'stat_data.陆舒然.好感度': 85 }, '在深圳酒店陪陆舒然休息');
  assert.equal(shuranHigh.allowed, true);
  assert.match(shuranHigh.body, /双城交付分支/);

  assert.equal(evalHkuNightEntry('[港大]富士发利霓虹与上岸暗夜', hkuDayClass, '上午去百周年上课').allowed, false);
  const kellyLow = evalHkuNightEntry('[港大]富士发利霓虹与上岸暗夜', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '尖沙咀发利大厦', 'stat_data.世界.时间段': '夜晚', 'stat_data.黎思琪.好感度': 10 }, '夜晚去尖沙咀发利大厦电梯口');
  assert.equal(kellyLow.allowed, true);
  assert.match(kellyLow.body, /撞破与惊恐/);
  const kellyHigh = evalHkuNightEntry('[港大]富士发利霓虹与上岸暗夜', { 'stat_data.世界.当前校区': '香港大学', 'stat_data.世界.当前位置': '铜锣湾富士大厦', 'stat_data.世界.时间段': '夜晚', 'stat_data.黎思琪.好感度': 82 }, '陪黎思琪告别富士大厦');
  assert.equal(kellyHigh.allowed, true);
  assert.match(kellyHigh.body, /剪卡上岸与日光重逢/);
}
assert.equal(matchesWorldbookKey('[暨阳]地点_城东万风新天地', '周末去万风吃饭'), true);
assert.equal(matchesWorldbookKey('[暨阳]地点_老鹰山', '周末去老鹰山步道跑步'), true);
for (const period of periods) {
  for (const activity of period.activities || []) {
    assert.ok(read(activity.source).length > 0);
    assert.ok(eventEntries.some(entry => entry.path === activity.source && entry.enabled === false && entry.strategy.scan_depth === 2));
  }
}
for (const [match, miss] of [['班级篮球对抗赛','路过篮球场'],['国庆返校','暑假返校'],['十佳歌手','在音乐教室上课']]) {
  const entries = input => eventEntries.filter(entry => entry.strategy?.keys?.some(key => input.includes(key)));
  assert.equal(entries(match).length,1);
  assert.equal(entries(miss).length,0);
}
async function renderRoutes(state) {
  const table = {};
  const activations = [];
  const text = await ejs.render(template.replace(/^@@generate_before\n@@always_enabled\n/, ''), {
    charLoreBook: '暨阳测试', world_info: {world: '暨阳测试'}, getvar: () => state,
    define: (key, value) => {table[key] = value;}, activewi: async (book, entry) => {activations.push(entry);},
  }, {async:true});
  return {table, text, activations};
}
const examples = {
  opening: ['2020-09-01','领课本','去教学楼'], national: ['2020-10-01','十一假期','去暨阳站'],
  sports: ['2020-10-18','班级篮球赛','路过篮球场'], midterm: ['2020-11-03','期中复习','借复习资料'],
  hike: ['2020-11-17','学校远足','周末我独自去老鹰山'], 'new-year': ['2021-01-01','新年联欢','写今天日期'],
  winter: ['2021-02-01','寒假去哪','去城区'], 'spring-festival': ['2021-02-11','除夕放假','今晚吃饭'],
  arts: ['2021-04-14','十佳歌手','在音乐教室上课'], 'study-trip': ['2021-05-14','去浙大参观','到紫金港办事'],
  'summer-practice': ['2021-07-03','去奶茶店打工','点一杯奶茶'],
  'coming-of-age': ['2021-10-24','首考动员','走过操场'], 'graduation-night': ['2022-06-09','毕业聚餐','在酒楼吃饭'],
};
async function runRoutes() {
  const stateFor = (date, year = 2020) => ({世界:{当前校区:'暨阳中学',日期:date,起始年份:String(year)},剧情:{学期:''}});
  for (const [date, id] of cases) {
    const result = await renderRoutes(stateFor(date));
    assert.match(result.text, new RegExp('当前生活阶段：' + id));
    assert.ok(!result.text.includes('本阶段唯一新增事件'));
  }
  const renderActivity = (entry, result, input, checkKeyword=true) => {
    if (checkKeyword && !entry.strategy.keys.some(key=> input.includes(key))) return '';
    const [gate, ...content] = read(entry.path).split('\n');
    assert.match(gate, /^@@if /);
    const allowed = vm.runInNewContext(gate.slice(5), result.table);
    return allowed ? ejs.render(content.join('\n'), {...result.table,lastUserMessage:input,getvar:()=>''}).trim() : '';
  };
  const hkuRoute = await renderRoutes({世界:{当前校区:'香港大学',日期:'2024-09-02',起始年份:'2024'},剧情:{学期:''}});
  assert.match(hkuRoute.text, /当前港大学年阶段：大一上/);
  assert.match(renderActivity(manifest.entryManifest.事件['[港大]Ocamp迎新与破冰局'], hkuRoute, 'Ocamp 迎新'), /现场素材/);
  const hkuTyphoonRoute = await renderRoutes({世界:{当前校区:'香港大学',日期:'2024-09-25',起始年份:'2024'},剧情:{学期:''}});
  assert.match(renderActivity(manifest.entryManifest.事件['[港大]八号风球困局'], hkuTyphoonRoute, '挂八号风球了'), /现场素材/);
  const hkuMootRoute = await renderRoutes({世界:{当前校区:'香港大学',日期:'2025-03-01',起始年份:'2024'},剧情:{学期:''}});
  assert.match(renderActivity(manifest.entryManifest.事件['[港大]模拟法庭公开赛与律政酒会'], hkuMootRoute, '去看Mooting决赛'), /现场素材/);
  for (const side of ['[港大]半山夜梯与大状家宴', '[港大]深水埗冰室危局', '[港大]西环黑中介与回南天惊魂', '[港大]天台暗房与废墟夜拍', '[港大]西半山红笔与评教风波', '[港大]兰桂坊暗流与北上周末']) {
    const rawSide = read(manifest.entryManifest.事件[side].path);
    assert.ok(ejs.render(rawSide, { getvar: k => k === 'stat_data.世界.当前校区' ? '香港大学' : '' }).trim().length > 40, `${side} 在港大模式应正常输出`);
    assert.equal(ejs.render(rawSide, { getvar: k => k === 'stat_data.世界.当前校区' ? '暨阳中学' : '' }).trim(), '', `${side} 在暨阳模式应静默`);
  }
  for (const activity of periods.flatMap(p => p.activities || [])) {
    const [date, hit, miss] = examples[activity.id];
    const entry = eventEntries.find(e => e.path === activity.source);
    const result = await renderRoutes(stateFor(date));
    assert.match(renderActivity(entry, result, hit), /现场素材/);
    assert.equal(renderActivity(entry, result, miss), '');
    assert.equal(renderActivity(entry, await renderRoutes(stateFor('2022-07-01')), hit), '');
    assert.equal(renderActivity(entry, await renderRoutes(stateFor('2021-02-30')), hit), '');
  }
  const open = await renderRoutes({世界:{当前校区:'暨阳中学'}});
  assert.match(renderActivity(manifest.entryManifest.事件['[暨阳]事件_开学周'], open, '领课本'), /现场素材/);
  const ceremonyName = '[暨阳]高三成人礼与首考誓师';
  for (const focus of ['高三成人礼与首考誓师', '十八岁成人礼与首考誓师', 'coming-of-age']) {
    const ceremony = stateFor('2021-10-24');
    ceremony.剧情.校园活动 = focus;
    assert.deepEqual((await renderRoutes(ceremony)).activations, [ceremonyName]);
  }
  const summer = manifest.entryManifest.事件['[暨阳]暑期工读与家教实践'];
  for (const year of [2020,2025]) {
    for (const day of ['07-01','08-15','08-31']) {
      const seed = stateFor((year+1)+'-'+day,year); seed.剧情.学期='高二下';
      const routed = await renderRoutes(seed);
      assert.match(routed.text,/当前生活阶段：暑假/);
      const content = renderActivity(summer,routed,'暑假找家教');
      if (day==='08-31') {
        assert.match(content,/收尾与重访/);
        assert.doesNotMatch(content,/现场素材|筹备:/);
      } else assert.match(content,/现场素材/);
    }
  }
  const sports = manifest.entryManifest.事件['[暨阳]体育周'];
  const preview = renderActivity(sports,await renderRoutes(stateFor('2020-10-02')),'篮球赛程');
  assert.match(preview,/尚未开始|筹备/);
  assert.doesNotMatch(preview,/现场素材/);
  const site = stateFor('2020-10-18'); site.世界.当前位置='操场';
  assert.deepEqual((await renderRoutes(site)).activations,[]);
  site.校园={日程:{sports:{状态:'已确认',开始:'2020-10-18',结束:'2020-10-19'}}};
  assert.deepEqual((await renderRoutes(site)).activations,['[暨阳]体育周']);
  site.校园.日程.sports.开始='2020-10-21';site.校园.日程.sports.结束='2020-10-21';
  assert.deepEqual((await renderRoutes(site)).activations,[]);
  site.校园.日程.sports.状态='已撤销';site.剧情.校园活动='体育周';
  const cancelled=await renderRoutes(site);
  assert.deepEqual(cancelled.activations,[]);
  assert.match(renderActivity(sports,cancelled,'体育周'),/正式通知已撤销/);
  assert.doesNotMatch(renderActivity(sports,cancelled,'体育周'),/现场素材|筹备:/);
  const hiking = stateFor('2020-11-18'); hiking.世界.当前位置='老鹰山';
  hiking.校园={日程:{hike:{状态:'已确认',开始:'2020-11-18',结束:'2020-11-18'}}};
  assert.deepEqual((await renderRoutes(hiking)).activations,[]);
  hiking.世界.当前位置='老鹰山远足集合点';
  assert.deepEqual((await renderRoutes(hiking)).activations,['[暨阳]远足']);
  const graduate = stateFor('2022-06-10'); graduate.剧情.学期='已毕业';
  const graduation = await renderRoutes(graduate);
  assert.match(graduation.text,/当前生活阶段：已毕业/);
  assert.match(renderActivity(manifest.entryManifest.事件['[暨阳]最后一课与毕业散伙狂欢夜'],graduation,'毕业聚餐'),/实际订位/);
  assert.equal(renderActivity(sports,graduation,'体育周'), '');
}

function checkRelationshipPace(update) {
 const people=['苏晚棠','温书语','沈若微','陈芷汀','慕佳芊','虞淑婉'];
 const start=()=>({世界:{日期:'2020-09-01'},剧情:{},...Object.fromEntries(people.map(name=>[name,{好感度:0,关系阶段:name==='沈若微'?'戒备':name==='慕佳芊'||name==='虞淑婉'?'师生':'初识'}]))});
 let state=start();
 state.沈若微.信任度=0;
 const updateState=fn=>{
   const prior=structuredClone(state);
   fn(state);
   update({stat_data:state},{stat_data:prior});
 };
 // Positive gains are capped per character and date (15/day). Penalties don't refund the budget.
 for(let i=0;i<10;i++) updateState(s=>{s.苏晚棠.好感度+=2;});
 assert.equal(state.苏晚棠.好感度,15);
 assert.equal(state.苏晚棠.关系阶段,'初识'); // 阶段解耦：不随好感度达标自动晋级（方案一）
 assert.equal(state.温书语.好感度,0);

 updateState(s=>{s.苏晚棠.好感度-=2;});
 updateState(s=>{s.世界.日期='2020/09/01'; s.苏晚棠.好感度+=5;});
 assert.equal(state.苏晚棠.好感度,13);

 // Trust stays independent. A new date restores only the new day's affection budget.
 updateState(s=>{s.沈若微.信任度+=35; s.沈若微.好感度+=30;});
 assert.equal(state.沈若微.信任度,35);
 assert.equal(state.沈若微.好感度,15);
 assert.equal(state.沈若微.关系阶段,'戒备'); // 阶段保持，直至剧情中明确突破
 updateState(s=>{s.世界.日期='2020-09-02';s.苏晚棠.好感度+=6;s.沈若微.好感度+=20;});
 updateState(s=>{s.世界.日期='';s.苏晚棠.好感度+=9;});
 assert.equal(state.苏晚棠.好感度,19);
 assert.equal(state.沈若微.好感度,19);
 assert.equal(schemaBox.schema.parse(state).剧情.当日好感增量.已用.苏晚棠,15);
 const currentSnapshot = ejs.render(read('世界书/变量/变量列表.txt'),{getvar:()=>state});
 assert.doesNotMatch(currentSnapshot,/当日好感增量/);

 state=start();
 state.世界.日期='';
 updateState(s=>{s.许念安={好感度:8};});
 const branchPoint=structuredClone(state);
 updateState(s=>{s.世界.日期='2020-09-01';s.许念安.好感度+=9;});
 assert.equal(state.许念安.好感度,15);
 state=structuredClone(branchPoint);
 updateState(s=>{s.许念安.好感度+=1;});
 assert.equal(state.许念安.好感度,9);
 assert.equal(branchPoint.剧情.当日好感增量.已用.许念安,8);

 // Old saves at terminal stage keep existing scores. Only the points that fit before 100 are counted.
 state=start();
 state.苏晚棠.好感度=98;
 state.苏晚棠.关系阶段='亲密恋人'; // 旧存档别名自动兼容迁移为「交付」
 updateState(s=>{s.苏晚棠.好感度=150; s.沈若微.信任度=-20;});
 assert.equal(state.苏晚棠.好感度,100);
 assert.equal(state.苏晚棠.关系阶段,'交付');
 assert.equal(state.剧情.当日好感增量.已用.苏晚棠,2);
 assert.equal(state.沈若微.信任度,0);

 // 4. 旧版双轨制遗留字段在运行时被静默清理
 state.剧情.当日关系增量 = {日期: '2020-09-01', 已用: {'苏晚棠.好感度': 3}};
 state.剧情.重大情感申请 = [{事件: '测试', 角色: '苏晚棠', 指标: '好感度'}];
 state.剧情.已结算重大情感事件 = [{事件: '测试', 角色: '苏晚棠', 指标: '好感度'}];
 state.剧情.推进节奏 = '日常铺垫';
 state.剧情.事件冷却 = 1;
 state.剧情.上次焦点角色 = '温书语';
 updateState(()=>{});
 assert.equal(state.剧情.当日关系增量, undefined);
 assert.equal(state.剧情.重大情感申请, undefined);
 assert.equal(state.剧情.已结算重大情感事件, undefined);
 assert.equal(state.剧情.推进节奏, undefined);
 assert.equal(state.剧情.事件冷却, undefined);
 assert.equal(state.剧情.上次焦点角色, undefined);

 state.陈芷汀={好感度:92,关系阶段:'交付'};
 updateState(()=>{});
 assert.equal(state.陈芷汀.好感度,92);
 assert.equal(state.陈芷汀.关系阶段,'交付');

 for(const person of people){
   const source=read(`世界书/角色/${person}/性格调色盘.yaml`);
   assert.doesNotThrow(()=>ejs.compile(source));
   if(person==='沈若微') {
     const render=score=>ejs.render(source,{getvar:key=>key.endsWith('关系阶段')?'戒备':key.endsWith('好感度')||key.endsWith('信任度')?score:false});
     assert.equal(render(100),render(0));
     continue;
   }
   const start=source.indexOf('<%_ {');
   const end=source.indexOf('_%>',start)+3;
   const scoreFor=stage=>Number(ejs.render(source.slice(start,end)+'<%= relationshipScore %><%_ } _%>',{
     getvar: key=>key.endsWith('关系阶段')?stage:95,
   }));
   assert.ok(scoreFor('')<40);
   const nextStageCaps={苏晚棠:['熟悉',49],温书语:['熟悉',49],陈芷汀:['松动',59],慕佳芊:['熟悉',49],虞淑婉:['留意',54]};
   const [stage,cap]=nextStageCaps[person];
   assert.equal(scoreFor(stage),cap); // 高分也只加载已确认阶段的表现。
   if(person==='苏晚棠') { assert.equal(scoreFor('交付'),95); assert.equal(scoreFor('亲密恋人'),95); }
 }
 for(const h of ['苏晚棠','温书语','沈若微','许念安','慕佳芊','陈芷汀','虞淑婉']) {
   const pal=read(`世界书/角色/${h}/性格调色盘.yaml`);
   assert.doesNotThrow(()=>ejs.compile(pal));
   const off=ejs.render(pal,{getvar:k=>k.endsWith('关系阶段')?'':(k.endsWith('是否在场')?false:95)}).trim();
   const on=ejs.render(pal,{getvar:k=>k.endsWith('关系阶段')?'':(k.endsWith('是否在场')?true:95)}).trim();
   assert.match(off,/^\[不在场｜当前阶段：/);
   assert.ok(on.includes('底色：'));
   const nsfw=read(`世界书/角色/${h}/NSFW指导.yaml`);
   assert.doesNotThrow(()=>ejs.compile(nsfw));
   assert.equal(ejs.render(nsfw,{getvar:k=>k.endsWith('是否在场')?false:(k.endsWith('好感度')?95:true)}).trim(),'');
   assert.ok(ejs.render(nsfw,{getvar:k=>k.endsWith('好感度')?95:true}).trim().length>50);
 }
 {
   const yuPal=read('世界书/角色/虞淑婉/性格调色盘.yaml');
   const yuNsfw=read('世界书/角色/虞淑婉/NSFW指导.yaml');
   const renderYu=(tpl,score,stage,{nsfw=false,active=false,present=true}={})=>ejs.render(tpl,{
     getvar:k=>k.endsWith('关系阶段')?stage:k.endsWith('好感度')?score:k.endsWith('是否在场')?present:k.endsWith('当前nsfw')?active:k.endsWith('.NSFW')?nsfw:false,
   });
   assert.doesNotMatch(renderYu(yuPal,45,'师生'),/炮友入口|母性的唤醒/);
   assert.doesNotMatch(renderYu(yuPal,39,'留意'),/炮友入口|母性的唤醒/);
   assert.match(renderYu(yuPal,39,'留意'),/未达好感度 40 门槛不写性/);
   assert.match(renderYu(yuPal,40,'留意'),/炮友入口[\s\S]*各取所需的协议[\s\S]*母性的唤醒/);
   assert.doesNotMatch(renderYu(yuPal,40,'留意',{nsfw:true,active:true}),/感情后期的性是交付/);
   assert.match(renderYu(yuPal,40,'留意',{nsfw:true,active:true}),/NSFW调色盘[\s\S]*炮友初期的性是释放/);
   assert.match(renderYu(yuPal,60,'动摇'),/炮友入口[\s\S]*母性的唤醒/);
   assert.match(renderYu(yuPal,85,'越界',{nsfw:true,active:true}),/NSFW调色盘[\s\S]*感情后期的性是交付/);
   assert.equal(renderYu(yuNsfw,39,'留意',{nsfw:true,active:true}).trim(),'');
   assert.match(renderYu(yuNsfw,40,'留意',{nsfw:true,active:true}),/NSFW实战指导：虞淑婉[\s\S]*炮友线（释放型）/);
   const rulesTpl = read('世界书/扮演准则/扮演准则.yaml');
   const rulesJiyang = ejs.render(rulesTpl, { getvar: k => k === 'stat_data.世界.当前校区' ? '暨阳中学' : '' });
   const rulesHku = ejs.render(rulesTpl, { getvar: k => k === 'stat_data.世界.当前校区' ? '香港大学' : '' });
   const rulesHkuFallback = ejs.render(rulesTpl, { getvar: k => k === 'stat_data.梁芷澄' ? { 好感度: 10 } : '' });
   assert.match(rulesJiyang, /信息隔离与反全知/);
   assert.match(rulesHku, /信息隔离与反全知/);
   assert.match(rulesHku, /语言契约：各角色的对白、WhatsApp\/IG 私信[\s\S]*面对听不懂粤语的内地人时视性格与场合改用普通话或中英混搭（当句切普通话时，对白气泡须用标准普通话词汇书写，勿夹带唔\/喺\/嘅\/咗\/啲\/咩等粤语字）[\s\S]*伊丽莎白一律用自然英文/);
   assert.doesNotMatch(rulesHku, /勿机械全篇纯粤语/);
   assert.doesNotMatch(rulesJiyang, /伊丽莎白|繁体/);
   assert.match(rulesJiyang, /虞淑婉=好感≥40/);
   assert.doesNotMatch(rulesJiyang, /顾以宁=|沈砚秋=/);
   assert.match(rulesHku, /梁芷澄\/周嘉欣\/林清禾\/陆舒然=好感≥80[\s\S]*顾以宁\/伊丽莎白\/叶咏诗=好感≥50[\s\S]*沈砚秋\/傅清岚=好感≥55[\s\S]*黎思琪=无门槛/);
   assert.doesNotMatch(rulesHku, /虞淑婉=|苏晚棠/);
   assert.match(rulesHkuFallback, /维港海雾[\s\S]*梁芷澄/);
   const fmtTpl = read('世界书/扮演准则/正文对白格式.txt');
   const fmtHku = ejs.render(fmtTpl, { getvar: k => k === 'stat_data.世界.当前校区' ? '香港大学' : '' });
   const fmtJiyang = ejs.render(fmtTpl, { getvar: k => k === 'stat_data.世界.当前校区' ? '暨阳中学' : '' });
   assert.match(fmtHku, /\{梁芷澄\}[\s\S]*\{周嘉欣\}|\{周嘉欣\}[\s\S]*\{梁芷澄\}/);
   assert.doesNotMatch(fmtHku, /苏晚棠|温书语/);
   assert.match(fmtJiyang, /\{苏晚棠\}[\s\S]*\{温书语\}/);
   for (const hkuHeroine of ['梁芷澄', '周嘉欣', '林清禾', '顾以宁', '沈砚秋', '伊丽莎白', '叶咏诗', '陆舒然', '黎思琪', '傅清岚']) {
     const base = read(`世界书/港大/角色/${hkuHeroine}/基础信息.yaml`);
     const pal = read(`世界书/港大/角色/${hkuHeroine}/性格调色盘.yaml`);
     const nsfw = read(`世界书/港大/角色/${hkuHeroine}/NSFW指导.yaml`);
     assert.ok(base.length >= 2000, `${hkuHeroine} 基础信息应达到暨阳标杆精细度(>=2000字，当前${base.length})`);
     assert.match(base, /性格基调:[\s\S]*语言风格与口癖:/);
     assert.doesNotMatch(base, /关系设定:|与<user>关系:/, `${hkuHeroine} 不应包含关系设定块`);
     assert.ok(pal.length >= 3600, `${hkuHeroine} 性格调色盘应达到暨阳标杆精细度(>=3600字，当前${pal.length})`);
     assert.match(ejs.render(pal, { getvar: k => k.endsWith('是否在场') ? false : '' }), /不在场/);
     assert.match(ejs.render(pal, { getvar: k => k.endsWith('是否在场') ? true : k.endsWith('当前nsfw') || k.endsWith('.NSFW') ? true : k.endsWith('关系阶段') ? '交付' : k.endsWith('好感度') ? 95 : '' }), /NSFW调色盘/);
     assert.ok(nsfw.length >= 1800, `${hkuHeroine} NSFW指导应达到暨阳标杆精细度(>=1800字，当前${nsfw.length})`);
     assert.equal(ejs.render(nsfw, { getvar: () => false }).trim(), '');
   }
   assert.doesNotMatch(read('世界书/港大/角色/梁芷澄/基础信息.yaml'), /普通法判例|下周交 Tutorial/, '梁芷澄基础信息不应预设主角为法律系');
   assert.doesNotMatch(read('世界书/港大/角色/梁芷澄/性格调色盘.yaml'), /普通法判例|下周交 Tutorial|模拟法庭或跨院小组里撞见<user>/, '梁芷澄性格调色盘不应预设主角为法律系');
   assert.doesNotMatch(read('世界书/港大/角色/周嘉欣/性格调色盘.yaml'), /男朋友/, '周嘉欣性格调色盘不应写死主角性别');
   assert.doesNotMatch(read('世界书/港大/角色/伊丽莎白/基础信息.yaml') + read('世界书/港大/角色/伊丽莎白/性格调色盘.yaml') + read('开场白/96-伊丽莎白-坚尼地城公寓.txt'), /男朋友|女朋友/, '伊丽莎白设定与开场白不应写死主角性别');
   assert.doesNotMatch(read('世界书/港大/角色/叶咏诗/基础信息.yaml') + read('世界书/港大/角色/叶咏诗/性格调色盘.yaml') + read('开场白/97-叶咏诗-智华馆讨论室.txt'), /男朋友|女朋友|主人哥哥/, '叶咏诗设定与开场白不应写死主角性别');
   assert.doesNotMatch(read('世界书/港大/角色/陆舒然/基础信息.yaml') + read('世界书/港大/角色/陆舒然/性格调色盘.yaml') + read('开场白/98-陆舒然-西环与深圳周末.txt'), /男朋友|女朋友/, '陆舒然设定与开场白不应写死主角性别');
   assert.doesNotMatch(read('世界书/港大/角色/黎思琪/基础信息.yaml') + read('世界书/港大/角色/黎思琪/性格调色盘.yaml') + read('开场白/99-黎思琪-发利大厦霓虹夜.txt'), /男朋友|女朋友/, '黎思琪设定与开场白不应写死主角性别');
   assert.doesNotMatch(read('世界书/港大/角色/傅清岚/基础信息.yaml') + read('世界书/港大/角色/傅清岚/性格调色盘.yaml') + read('开场白/991-傅清岚-半山茶叙夜.txt'), /男朋友|女朋友/, '傅清岚设定与开场白不应写死主角性别');
   for (const hkuNpc of ['许浩然', '陈子轩', '张家俊', '冯耀祖', '郑芷晴']) {
     const npcText = read(`世界书/港大/NPC/${hkuNpc}/基础信息.yaml`);
     assert.ok(npcText.length >= 1000, `${hkuNpc} NPC档案应达到精细标准(>=1000字，当前${npcText.length})`);
     assert.doesNotMatch(npcText, /关系设定:|人际关系网|与<user>关系:/, `${hkuNpc} 不应包含关系设定块`);
   }
   assert.match(read('脚本/开局设定按钮绑定脚本.js'), /var CORE_RULE_ENTRIES = \[/);
   assert.match(read('脚本/多功能悬浮球.js'), /const CORE_RULE_ENTRIES = \[/);
   assert.match(read('世界书/变量/变量更新规则.yaml'),/虞=好感≥40/);
   assert.match(read('世界书/变量/变量更新规则.yaml'),/顾\/伊\/叶=好感≥50/);
   assert.match(read('世界书/变量/变量更新规则.yaml'),/沈\/傅=好感≥55；黎=无门槛/);
   const lisiqiNsfw = ejs.render(read('世界书/港大/角色/黎思琪/NSFW指导.yaml'), {
     getvar: (k, opts) => ({
       'stat_data.剧情.当前nsfw': true,
       'stat_data.黎思琪.NSFW': true,
       'stat_data.黎思琪.是否在场': true,
       'stat_data.黎思琪.好感度': 0,
     }[k] ?? opts?.defaults),
   }).trim();
   assert.match(lisiqiNsfw, /NSFW实战指导：黎思琪/);
 }
 const tri=read('世界书/角色/沈若微/三面性.yaml');
 assert.doesNotThrow(()=>ejs.compile(tri));
 assert.equal(ejs.render(tri,{getvar:k=>k.endsWith('是否在场')?false:''}).trim(),'');
 assert.ok(ejs.render(tri,{getvar:k=>k.endsWith('是否在场')?true:'校园'}).trim().includes('第一面'));
 const triRender=vars=>ejs.render(tri,{getvar:(k,opts)=>Object.hasOwn(vars,k)?vars[k]:opts?.defaults}).trim();
 const triMilkTea=triRender({'stat_data.沈若微.是否在场':true,'stat_data.沈若微.触发家庭话题':false,'stat_data.世界.所在区域':'周边','stat_data.世界.当前位置':'遇见奶茶店','stat_data.沈若微.关系阶段':'松动'});
 assert.match(triMilkTea,/校外日常/);
 assert.doesNotMatch(triMilkTea,/逃生模式|我不回家/);
 assert.match(triRender({'stat_data.沈若微.是否在场':true,'stat_data.沈若微.触发家庭话题':true,'stat_data.世界.所在区域':'周边','stat_data.世界.当前位置':'遇见奶茶店'}),/第二面：涉及家庭——"逃生模式"/);
 assert.match(triRender({'stat_data.沈若微.是否在场':true,'stat_data.沈若微.触发家庭话题':false,'stat_data.世界.所在区域':'城区','stat_data.世界.当前位置':'老城窄巷'}),/第二面：涉及家庭——"逃生模式"/);
 assert.match(triRender({'stat_data.沈若微.是否在场':true,'stat_data.沈若微.触发家庭话题':false,'stat_data.世界.所在区域':'周边','stat_data.世界.当前位置':'奶茶店休息间','stat_data.沈若微.关系阶段':'依赖'}),/第三面：<user>面前——"停下来的地方"/);

 // Keep the story dates and selected participants fixed when simulating the old
 // routine bonuses and the new policy. No model output is assumed by this fixture.
 const legacy=start(); state=start();
 const rows=[];
 for(let floor=1;floor<=300;floor++) {
   const day=Math.floor((floor-1)/5);
   const beat=(floor-1)%5;
   const date=new Date(Date.UTC(2020,8,1+day)).toISOString().slice(0,10);
   const group=[people[day%people.length],people[(day+2)%people.length]];
   const focus=group[0];
   const event=day%7===0&&beat===2?'协作完成一项任务':day%5===0&&beat===1?'首次承担分工':'例行交流';
   legacy.世界.日期=date;
   for(const name of group) legacy[name].好感度=Math.min(100,legacy[name].好感度+2);
   updateState(s=>{
     s.世界.日期=date;
     if(event==='协作完成一项任务') s[focus].好感度+=3;
     else if(event==='首次承担分工') s[focus].好感度+=1;
   });
   if(floor%100===0) rows.push({floor,date,legacy:people.map(name=>legacy[name].好感度),current:people.map(name=>state[name].好感度),stages:people.map(name=>state[name].关系阶段)});
 }
 assert.equal(rows.length,3);
 assert.ok(rows.at(-1).legacy.filter(score=>score>=80).length>=5);
 assert.ok(rows.at(-1).current.every(score=>score<50));
 assert.ok(rows.at(-1).stages.every(stage=>['初识','戒备','师生','交易'].includes(stage)));
 console.log('PASS: 关系节奏模拟（角色顺序 '+people.join('、')+'）',JSON.stringify(rows));

 state=start();
 for(let day=0;day<20;day++) updateState(s=>{
   s.世界.日期=new Date(Date.UTC(2020,8,1+day)).toISOString().slice(0,10);
   s.苏晚棠.好感度+=3;
   if(day===8) s.苏晚棠.关系阶段='熟悉'; // A stage change supplied by the story.
 });
 assert.equal(state.苏晚棠.好感度,49);
 assert.equal(state.苏晚棠.关系阶段,'熟悉');
 for(const other of people.slice(1)) assert.equal(state[other].好感度,0);
 // 方案 B 终阶锁回归：严禁跳阶；第4阶（80）自然推进不死锁；仅终阶（90）须写 剧情.关系确立；每日涨幅上限 15；旧阶段别名自动迁移；EJS 分阶段规则按好感动态注入。
 state={世界:{日期:'2024/09/10'},剧情:{},伊丽莎白:{好感度:35,关系阶段:'熟稔'},黎思琪:{好感度:76,关系阶段:'动心'}};
 updateState(s=>{s.伊丽莎白.好感度=85;s.伊丽莎白.关系阶段='炽烈';});
 assert.equal(state.伊丽莎白.关系阶段,'熟稔','熟稔禁止跳过暧昧直达炽烈');
 assert.equal(state.伊丽莎白.好感度,49,'每日涨幅受限于 15，且未晋级暧昧封顶 49');
 updateState(s=>{s.世界.日期='2024/09/11';s.伊丽莎白.好感度=55;s.伊丽莎白.关系阶段='暧昧';});
 assert.equal(state.伊丽莎白.关系阶段,'暧昧');
 assert.equal(state.伊丽莎白.好感度,55);
 updateState(s=>{s.世界.日期='2024/09/12';s.伊丽莎白.好感度=68;});
 updateState(s=>{s.世界.日期='2024/09/13';s.伊丽莎白.好感度=78;});
 updateState(s=>{s.世界.日期='2024/09/14';s.伊丽莎白.好感度=85;s.伊丽莎白.关系阶段='炽烈';});
 assert.equal(state.伊丽莎白.关系阶段,'炽烈','第4阶无需关系确立即可自然推进，不再在 79 死锁');
 assert.equal(state.伊丽莎白.好感度,85);
 updateState(s=>{s.世界.日期='2024/09/15';s.伊丽莎白.好感度=92;s.伊丽莎白.关系阶段='交付';});
 assert.equal(state.伊丽莎白.关系阶段,'炽烈','终阶90未写入 剧情.关系确立 时硬锁于第4阶');
 assert.equal(state.伊丽莎白.好感度,89,'终阶未突破前硬封顶于 89');
 updateState(s=>{s.世界.日期='2024/09/16';s.伊丽莎白.好感度=92;s.伊丽莎白.关系阶段='交付';s.剧情.关系确立=['伊丽莎白'];});
 assert.equal(state.伊丽莎白.关系阶段,'交付','完成专属交付事件并写关系确立后解锁终阶');
 assert.equal(state.伊丽莎白.好感度,92);
 assert.equal(state.剧情.关系确立,undefined,'结算后瞬时字段须清理');
 updateState(s=>{s.世界.日期='2024/09/15';s.黎思琪.好感度=82;s.黎思琪.关系阶段='重生';});
 assert.equal(state.黎思琪.关系阶段,'重生','黎思琪第4阶重生自然推进不卡79');
 assert.equal(state.黎思琪.好感度,82);
 updateState(s=>{s.世界.日期='2024/09/16';s.黎思琪.好感度=92;s.黎思琪.关系阶段='归岸';});
 assert.equal(state.黎思琪.关系阶段,'重生','黎思琪终阶归岸未写关系确立前硬锁89');
 assert.equal(state.黎思琪.好感度,89);
 updateState(s=>{s.世界.日期='2024/09/17';s.黎思琪.好感度=92;s.黎思琪.关系阶段='归岸';s.剧情.关系确立=['黎思琪'];});
 assert.equal(state.黎思琪.关系阶段,'归岸');
 assert.equal(state.黎思琪.好感度,92);
}
const neutral = html.replace(/^```\w*\s*|\s*```$/g,'').replaceAll('{{format_message_variable::stat_data.世界.日期}}','2021/07/03').replaceAll('{{format_message_variable::stat_data.世界.起始年份}}','2020').replaceAll('{{format_message_variable::stat_data.世界.当前位置}}','我找到的小巷').replaceAll('{{format_message_variable::stat_data.主角.出生日期}}','2000/07/03').replaceAll('{{format_message_variable::stat_data.主角.班级}}','返乡实习生').replaceAll('{{format_message_variable::stat_data.许念安.是否在场}}','true').replaceAll('{{format_message_variable::stat_data.许念安.当前上装}}','蓝白色校服外套和柔软的浅色针织衫');
(async () => {
 await checkOpeningMappings();
 await checkOpeningArchives();
 await runRoutes();
 const errors=[]; const vc = new VirtualConsole(); vc.on('jsdomError',e=>errors.push(e.message));
 const reads=[];
 const stored={stat_data:{探索:{记录:[{日期:'2021/07/02',类别:'线索',内容:'<img src=x onerror="attack()">只是口述',来源:'周伯告知',状态:'待核实'}]}}};
 stored.stat_data.校园={消息:[
   {标识:'sports-1',日期:'2020-10-15',渠道:'公告',标题:'原赛程',摘要:'旧安排',状态:'有效'},
   {标识:'sports-1',日期:'2020-10-16',渠道:'公告',标题:'更新赛程',摘要:'<img src=x>只是文本',状态:'已更正',活动标识:'sports',确认开始:'2020-10-20',确认结束:'2020-10-20'},
   {标识:'letter-1',日期:'2020-10-17',渠道:'来信',标题:'借书归还',摘要:'可稍后归还',状态:'有效'},
   {标识:'campus-1',日期:'2020-10-18',渠道:'八卦',来源:'操场闲聊',标题:'有人说比赛改期',摘要:'消息待核实',状态:'有效',活动标识:'sports',确认开始:'2020-11-20',确认结束:'2020-11-20'}
 ]};
 stored.stat_data.校园.消息.unshift(...Array.from({length:11},(_,i)=>({
   标识:'old-'+i, 日期:'2020-10-10', 渠道:'趣事', 标题:'旧帖'+i, 摘要:'课间随记', 状态:'有效'
 })));
 const summerNotice={标识:'summer-1',渠道:'班群',来源:'老师',标题:'夏季值班',摘要:'<img src=x>只是一条通知',活动标识:'summer-practice',确认开始:'2021-07-01',确认结束:'2021-08-15',状态:'有效'};
 stored.stat_data.校园.消息.push(summerNotice);
 const activityIds=periods.flatMap(p=>(p.activities || []).map(a=>a.id));
 const callbackBox={z,_,registerMvuSchema:()=>{},waitGlobalInitialized:async()=>{},getChatMessages:()=>[{role:'assistant',message:callbackBox.pace?.message||''}],Mvu:{events:{BEFORE_MESSAGE_UPDATE:'before',VARIABLE_UPDATE_ENDED:'ended',VARIABLE_UPDATE_STARTED:'started'}},eventOn(name,callback){if(name==='before')callbackBox.write=callback;else if(name==='ended')callbackBox.pace=callback;else if(name==='started')callbackBox.start=callback;},$:(fn)=>fn()};
 vm.createContext(callbackBox);
 await vm.runInContext(read('脚本/Zod.txt').replace(/^import .*$/m,'').replace('export const Schema','const Schema'),callbackBox);
 checkRetiredCharacter(callbackBox.write);
 checkRelationshipPace(callbackBox.pace);
 const palette=read('世界书/角色/许念安/性格调色盘.yaml');
 const header=palette.slice(0,palette.indexOf('_%>')+3);
 for(const [stage,affection,control,mode] of [['表面',99,90,'表面'],['观察',20,0,'观察'],['观察',0,40,'观察'],['依恋',99,90,'依恋'],['紧绷',50,70,'紧绷'],['共生',80,85,'共生'],['松绑',90,20,'松绑'],['松绑',95,90,'紧绷']]){
   const values={关系阶段:stage,好感度:affection,控制欲:control};
   assert.equal(ejs.render(header+'<%= mode %><%_ } _%>',{getvar:key=>values[key.split('.').at(-1)]}).trim().split('\n').at(-1),mode);
 }
 const legacy={剧情:{},世界:{日期:'2020/09/02'},苏晚棠:{好感度:10}};
 const migrated=structuredClone(legacy);
 callbackBox.start({stat_data:migrated});
 assert.equal(migrated.许念安.控制欲,0);
 const hkuBlank={剧情:{},世界:{当前校区:'香港大学',日期:'2024/09/02'}};
 callbackBox.start({stat_data:hkuBlank});
 callbackBox.write({variables:{stat_data:hkuBlank}});
 assert.equal(hkuBlank.许念安,undefined,'香港大学存档不应自动注入许念安');
 migrated.许念安.好感度=40;
 migrated.许念安.控制欲=160;
 callbackBox.pace({stat_data:migrated},{stat_data:legacy});
 callbackBox.write({variables:{stat_data:migrated}});
 assert.equal(migrated.许念安.好感度,15);
 assert.equal(migrated.许念安.控制欲,100);
 assert.equal(legacy.许念安,undefined);
 const state={世界:{当前校区:'暨阳中学',日期:'2021/07/03'},校园:structuredClone(stored.stat_data.校园)};
 const update=()=>callbackBox.write({variables:{stat_data:state}});
 update();
 assert.equal(state.校园.消息,undefined);
 assert.equal(state.校园.有效公告.length,1);
 assert.equal(state.校园.日程.sports.开始,'2020-10-20');
 assert.equal(state.校园.日程.sports.状态,'已结束');
 const schoolNotice=(id,start)=>({...summerNotice,标识:id,活动标识:id,确认开始:start,确认结束:start});
 state.校园.有效公告.push(schoolNotice('arts','2021-07-08'),schoolNotice('midterm','2021-07-09'),schoolNotice('national','2022-01-01'));
 update();
 assert.equal(state.校园.有效公告.length,3);
 for(let i=0;i<24;i++) {
   state.校园.动态流.push({...summerNotice,标识:'post-'+i,渠道:'八卦'});
   update();
 }
 assert.equal(JSON.stringify(state.校园.有效公告.map(post=>post.标识)),JSON.stringify(['summer-1','arts','midterm']));
 assert.equal(state.校园.动态流.length,5);
 assert.equal(state.校园.动态流[0].标识,'post-19');
 assert.equal(state.校园.动态流[0].确认开始,undefined);
 assert.equal(schemaBox.schema.parse({校园:{动态流:[{标识:'old-yb',日期:'2024-09-01',渠道:'余波',标题:'旧余波',摘要:'兼容迁移'},{标识:'old-lx',日期:'2024-09-01',渠道:'来信',标题:'旧来信',摘要:'兼容迁移'}]}}).校园.动态流.map(p=>p.渠道).join(','),'八卦,班群');
 assert.equal(state.校园.日程.national.开始,'2022-01-01');
 state.校园.有效公告.push({...schoolNotice('sports','2021-07-10'),渠道:'班群',来源:'同学闲聊'});
 update();
 assert.equal(state.校园.日程.sports.开始,'2020-10-20');
 assert.ok(!state.校园.有效公告.some(post=>post.活动标识==='sports'));
 state.校园.有效公告.push({...summerNotice,标识:'summer-2',确认开始:'2021-07-05',点赞:['甲','甲','乙'],互动:[{用户:'甲',内容:'收到'}]});
 update();
 assert.equal(state.校园.有效公告.filter(post=>post.活动标识==='summer-practice').length,1);
 assert.equal(state.校园.日程['summer-practice'].开始,'2021-07-05');
 const edited=state.校园.有效公告.find(post=>post.标识==='summer-2');
 assert.equal(edited.点赞.length,2);
 assert.equal(edited.互动.length,1);
 state.校园.有效公告.push({...edited,状态:'已撤销',确认开始:'',确认结束:''});
 update();
 assert.equal(state.校园.日程['summer-practice'].状态,'已撤销');
 assert.ok(!state.校园.有效公告.some(post=>post.活动标识==='summer-practice'));
 state.世界.日期='2021/07/09';
 update();
 assert.equal(state.校园.日程.arts.状态,'已结束');
 assert.deepEqual(Array.from(state.校园.有效公告, post=>post.标识),['midterm']);
 const pupil={世界:{起始年份:'2030',日期:'2031/02/20'},剧情:{学期:'高二下'},主角:{年龄:'21岁',班级:'暨阳中学高二重点班学生'},苏晚棠:{好感度:96}};
 const pupilTurn=(date,period)=>{
   pupil.世界.日期=date;
   callbackBox.write({variables:{stat_data:pupil}});
   assert.equal(pupil.剧情.学期,period);
   assert.equal(pupil.苏晚棠.好感度,96);
 };
 pupilTurn('2031/02/20','高二上');
 pupilTurn('2031/02/21','高二下');
 pupilTurn('2031/08/31','暑假');
 assert.equal(pupil.主角.年龄,'21岁');
 pupilTurn('2031/09/01','高三上');
 assert.equal(pupil.主角.班级,'暨阳中学高三重点班学生');
 pupil.主角.出生日期='2010-11-02';
 pupilTurn('2031/11/01','高三上');
 assert.equal(pupil.主角.年龄,'20岁');
 pupilTurn('2031/11/02','高三上');
 assert.equal(pupil.主角.年龄,'21岁');
 pupilTurn('2032/02/21','高三下');
 pupilTurn('2032/07/01','已毕业');
 assert.equal(pupil.主角.班级,'暨阳中学毕业生');
 pupil.主角.班级='返乡实习生';
 pupilTurn('2032/07/05','已毕业');
 assert.equal(pupil.主角.班级,'返乡实习生');
 const snapshot=JSON.stringify(stored);
 const dom=new JSDOM('<textarea id="send_textarea">尚未发送的草稿</textarea>'+neutral,{runScripts:'dangerously',url:'http://localhost:18967',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.HTMLElement.prototype.scrollIntoView=function(){};w.scrollTo=()=>{};w.getCurrentMessageId=()=>7;w.getVariables=opts=>{reads.push(opts);return stored;};}});
 const w=dom.window,d=w.document;
 const engineCode=read('脚本/状态栏渲染引擎.js');
 w.eval(engineCode);
 await new Promise(r=>w.setTimeout(r,220));
 const themeButton=d.querySelector('[data-action="toggle-theme"]');
 const status=d.querySelector('.jy-status');
 const intimateNote=status.querySelector('.jy-intimate-note');
 const unlocked=status.querySelector('.jy-person[data-tone="perfect"]');
 const heart=unlocked.querySelector('.jy-unlock-heart');
 const unconfirmedHeart=status.querySelector('.jy-person[data-tone="quiet"] .jy-unlock-heart');
 assert.match(status.dataset.intimateScene,/stat_data\.剧情\.当前nsfw/);
 assert.match(unlocked.dataset.intimacyUnlocked,/stat_data\.许念安\.NSFW/);
 assert.equal(w.getComputedStyle(intimateNote).display,'none');
 assert.equal(w.getComputedStyle(heart).display,'none');
 status.dataset.intimateScene='true';
 unlocked.dataset.intimacyUnlocked='true';
 assert.equal(w.getComputedStyle(intimateNote).display,'inline-flex');
 assert.equal(w.getComputedStyle(heart).display,'inline-grid');
 assert.equal(w.getComputedStyle(unconfirmedHeart).display,'none');
 assert.equal(w.getComputedStyle(status).getPropertyValue('--scene-paper').trim(),'#fff5f8');
 assert.equal(themeButton.getAttribute('aria-label'),'夜间模式');
 assert.equal(themeButton.querySelectorAll('svg').length,2);
 assert.equal(themeButton.getAttribute('aria-pressed'),'false');
 themeButton.click();
 assert.equal(d.querySelector('.jy-status').dataset.theme,'dark');
 assert.equal(w.getComputedStyle(status).getPropertyValue('--scene-paper').trim(),'#281c27');
 assert.equal(w.getComputedStyle(intimateNote).display,'inline-flex');
 assert.equal(w.getComputedStyle(heart).display,'inline-grid');
 assert.equal(themeButton.getAttribute('aria-pressed'),'true');
 assert.equal(themeButton.title,'切换日间模式');
 assert.equal(themeButton.querySelectorAll('svg').length,2);
 assert.equal(w.localStorage.getItem('jy-status-theme'),'dark');
 themeButton.click();
 assert.equal(d.querySelector('.jy-status').dataset.theme,'light');
 status.dataset.intimateScene='false';
 assert.equal(w.getComputedStyle(intimateNote).display,'none');
 assert.equal(w.getComputedStyle(heart).display,'inline-grid');
 unlocked.dataset.intimacyUnlocked='false';
 assert.equal(w.getComputedStyle(heart).display,'none');
 assert.equal(themeButton.title,'切换夜间模式');
 assert.equal(themeButton.querySelectorAll('svg').length,2);
 assert.equal(d.querySelector('[data-period-select]').value,'暑假');
 assert.equal(d.querySelector('[data-player-age]').textContent,'21岁');
 assert.equal(d.querySelector('[data-player-class]').textContent,'返乡实习生');
 const select=d.querySelector('[data-period-select]'); select.value='高三下';select.dispatchEvent(new w.Event('change'));
 assert.ok(d.querySelector('[data-calendar-events]').textContent.includes('最后一课与毕业散伙狂欢夜'));
 select.value='高二上';select.dispatchEvent(new w.Event('change'));
 assert.equal(d.querySelectorAll('[data-calendar-events] li').length,8);
 assert.doesNotMatch(d.querySelector('[data-calendar-events]').textContent,/艺术周/);
 select.value='高二下';select.dispatchEvent(new w.Event('change'));
 assert.ok([...d.querySelectorAll('.jy-calendar-entry')].some(row => row.querySelector('strong').textContent === '艺术周' && row.querySelector('.jy-event-window').textContent === '4月'));
 select.value='高二上';select.dispatchEvent(new w.Event('change'));
 assert.ok([...d.querySelectorAll('.jy-calendar-entry')].some(row => row.querySelector('strong').textContent === '体育周' && row.querySelector('.jy-event-window').textContent === '2020-10-20（正式通知）'));
 assert.ok([...d.querySelectorAll('.jy-calendar-entry')].some(row => row.querySelector('strong').textContent === '春节' && row.querySelector('.jy-event-state').textContent === '日期待确认'));
 const campus=d.querySelector('[data-campus-messages]');
 const feed=campus.querySelector('[data-campus-list]');
 const announcements=campus.querySelector('[data-campus-announcements]');
 assert.equal(campus.open,false);
 assert.equal(feed.querySelectorAll('li').length,5);
 assert.match(feed.querySelector('li').textContent,/有人说比赛改期/);
 assert.doesNotMatch(campus.textContent,/旧帖0(?!\d)|旧帖1(?!\d)|旧帖2(?!\d)/);
 assert.equal([...campus.querySelectorAll('select option')].some(o=>o.value==='余波'||o.value==='来信'),false);
 assert.equal(announcements.querySelectorAll('li').length,1);
 assert.match(announcements.textContent,/夏季值班/);

 campus.open=true;
 const channel=campus.querySelector('select');
 channel.value='公告';channel.dispatchEvent(new w.Event('change'));
 assert.equal(feed.querySelectorAll('li').length,0);
 assert.match(announcements.textContent,/夏季值班/);
 assert.equal(campus.querySelector('img'),null);
 channel.value='八卦';channel.dispatchEvent(new w.Event('change'));
 assert.equal(feed.querySelectorAll('li').length,1);
 assert.match(feed.textContent,/有人说比赛改期/);
 campus.open=false;
 assert.equal(d.querySelector('[data-map-location]').textContent,'当前位置：我找到的小巷');
 d.querySelector('[data-action="open-map"]').click();
 const atlases=d.querySelector('.jy-map-picture');
 const atlasImage=atlases.querySelector('.jy-map-image');
 assert.equal(atlasImage.hasAttribute('src'),false);
 atlases.open=true;
 atlases.dispatchEvent(new w.Event('toggle'));
 assert.match(atlasImage.src,/\/statusbar\/maps\/v1\/jiyang-before\.webp$/);
 assert.equal(d.querySelectorAll('.jy-place-group[data-dlc-only="true"]:not([hidden])').length,0);
 const search=d.querySelector('#jy-place-search');search.value='听风亭';search.dispatchEvent(new w.Event('input'));
 assert.equal([...d.querySelectorAll('.jy-place')].filter(p=>!p.hidden).length,1);
 assert.equal(d.querySelector('.jy-place:not([hidden])').dataset.place,'老鹰山');
 atlasImage.dispatchEvent(new w.Event('error'));
 assert.match(atlasImage.src,/^https:\/\/cdn\.jsdelivr\.net\//);
 atlasImage.dispatchEvent(new w.Event('error'));
 assert.match(atlasImage.src,/^https:\/\/raw\.githubusercontent\.com\//);
 for (const key of ['mountain','sports','arts','copyshop']) {
   const place=d.querySelector(`[data-scene="${key}"]`);
   const photo=place.querySelector('img');
   assert.equal(photo.hasAttribute('src'),false);
   place.open=true;
   place.dispatchEvent(new w.Event('toggle'));
   assert.match(photo.getAttribute('src'),/^https:\/\/(?:testingcf|cdn)\.jsdelivr\.net\/gh\/YangChen-cn\/jiyang-school-assets@/);
   assert.ok(photo.alt.trim());
 }
 d.querySelector('[data-action="close-map"]').click();
 assert.equal(d.querySelector('.jy-map-modal').dataset.open,'false');
 const nianan=d.querySelector('.jy-person[data-tone="perfect"]');
 const outfit=nianan.querySelector('.jy-detail span');
 assert.equal(outfit.textContent,'蓝白色校服外套和柔软的浅色针织衫');
 assert.equal(w.getComputedStyle(outfit).whiteSpace,'normal');
 assert.equal(w.getComputedStyle(outfit).overflowWrap,'anywhere');
 nianan.querySelector('[data-action="open-album"]').click();
 const album=d.querySelector('.jy-album-modal');
 assert.equal(album.dataset.open,'true');
 const pictures=[...album.querySelectorAll('.jy-album-photo')];
 assert.equal(pictures.length,4);
 assert.ok(pictures.every(photo=>w.getComputedStyle(photo).objectFit==='contain'));
 const home=pictures.find(photo=>photo.alt==='午后居家');
 home.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
 assert.equal(d.querySelector('.jy-photo-viewer').dataset.open,'true');
 assert.equal(d.querySelector('.jy-photo-viewer-image').src,home.src);
 d.querySelector('[data-action="close-photo-viewer"]').click();
 home.closest('.jy-album-item').querySelector('[data-action="set-album-avatar"]').click();
 assert.equal(w.localStorage.getItem('jy-avatar:许念安'),home.src);
 assert.equal(nianan.querySelector('.jy-avatar').src,home.src);
 d.querySelector('[data-action="close-album"]').click();
 assert.equal(album.dataset.open,'false');
 assert.equal(d.querySelector('[data-memory-list]'),null);
 assert.ok(reads.length);assert.ok(reads.every(v=>v.message_id===7&&v.type==='message'));
 assert.equal(JSON.stringify(stored),snapshot);
 assert.equal(d.querySelector('#send_textarea').value,'尚未发送的草稿');
 assert.equal(d.querySelectorAll('[data-period-select] option').length,periods.length);

 // Bento tabs, view toggle & singleton overlay
 assert.equal(d.querySelectorAll('#jy-status-overlay-root').length,1);
 assert.equal(d.querySelector('#jy-status-overlay-root').parentElement,d.body);
 d.querySelector('[data-tab-target="idcard"]').click();
 assert.equal(d.querySelector('[data-tab-panel="idcard"]').dataset.active,'true');
 assert.equal(d.querySelector('[data-tab-panel="people"]').dataset.active,'false');
 d.querySelector('[data-tab-target="forum"]').click();
 assert.equal(d.querySelector('[data-campus-messages]').open,true);
 d.querySelector('[data-tab-target="people"]').click();
 d.querySelector('[data-people-filter="all"]').click();
 assert.equal(d.querySelector('.jy-people').dataset.view,'all');
 d.querySelector('[data-people-filter="present"]').click();
 assert.equal(d.querySelector('.jy-people').dataset.view,'present');

 assert.deepEqual(errors,[]);
 dom.window.close();

 // Verify dual-axis status alerts (沈若微 trust lock <= 30, 许念安 control >= 85) & singleton overlay across mounts
 const axisHtml=neutral
   .replaceAll('{{format_message_variable::stat_data.沈若微.是否在场}}','true')
   .replaceAll('{{format_message_variable::stat_data.沈若微.信任度}}','25')
   .replaceAll('{{format_message_variable::stat_data.许念安.控制欲}}','86');
 const axisDom=new JSDOM(axisHtml+axisHtml,{runScripts:'dangerously',url:'http://localhost:18969',pretendToBeVisual:true});
 const aw=axisDom.window,ad=aw.document;
 aw.eval(engineCode);
 await new Promise(r=>aw.setTimeout(r,80));
 assert.equal(ad.querySelectorAll('#jy-status-overlay-root').length,1);
 assert.equal(ad.querySelector('[data-trust-lock]').hidden,false);
 const ctrlWarn=ad.querySelector('[data-control-warn]');
 assert.equal(ctrlWarn.hidden,false);
 assert.equal(ctrlWarn.textContent,'高压共生');
 aw.close();

 const hkuStatus=new JSDOM(neutral.replaceAll('{{format_message_variable::stat_data.世界.当前校区}}','香港大学')
   .replaceAll('我找到的小巷','智华馆'),{runScripts:'dangerously',url:'http://localhost:18971',pretendToBeVisual:true});
 const hw=hkuStatus.window, hd=hw.document;
 hw.eval(engineCode);
 assert.match(hd.querySelector('[data-avatar-key="梁芷澄"]').src,/\/albums\/v1\/hku\/liangzhicheng\.webp$/);
 hd.querySelector('[data-album-key="梁芷澄"]').click();
 assert.match(hd.querySelector('.jy-album-photo').src,/\/hku\/liangzhicheng\.webp$/);
 hd.querySelector('[data-action="close-album"]').click();
 hd.querySelector('[data-action="open-map"]').click();
 const hkuPlace=hd.querySelector('[data-place="百周年校园与智华馆"]');
 assert.equal(hkuPlace.hidden,false);
 assert.equal(hkuPlace.querySelector('.jy-place-current').hidden,false);
 hkuPlace.open=true;
 hkuPlace.dispatchEvent(new hw.Event('toggle'));
 assert.match(hkuPlace.querySelector('img').src,/\/statusbar\/scenes\/hku\/chi-wah\.webp$/);
 hw.__jyStatusEngineV1.destroy();
 hw.close();

 const dialogue=new JSDOM('<div id="chat"><div class="mes" is_user="false" mesid="1"><div class="mes_text"><p>{苏晚棠}「今天真热闹。」</p><p>{杨辰}「走吧。」</p><p>{清晏}「那就走吧。」</p><p>{昭宁}「财报模型拿给我。」</p></div></div></div><textarea id="send_textarea">未发送</textarea>',{runScripts:'dangerously',url:'http://localhost:18968',pretendToBeVisual:true});
 const dw=dialogue.window;
 dw.getVariables=()=>({stat_data:{主角:{姓名:'杨辰'}}});
 dw.localStorage.setItem('jy-avatar:苏晚棠','data:image/png;base64,YWJj');
 dw.eval(read('脚本/正文对白.js'));
 const rows=dw.document.querySelectorAll('[data-jy-dialogue-row]');
 assert.equal(rows.length,4);
 assert.equal(rows[0].dataset.speakerCanon,'苏晚棠');
 assert.equal(rows[1].dataset.player,'true');
 assert.equal(rows[3].dataset.speakerCanon,'谢昭宁');
 const avatar=rows[0].querySelector('[data-jy-dialogue-avatar]');
 assert.equal(dw.getComputedStyle(avatar).width,'88px');
 assert.equal(dw.getComputedStyle(avatar).borderRadius,'10px');
 assert.equal(dw.getComputedStyle(avatar).height,'auto');
 assert.equal(dw.getComputedStyle(avatar.querySelector('img')).height,'auto');
 assert.equal(dw.getComputedStyle(avatar.querySelector('img')).width,'100%');
 assert.equal(avatar.querySelector('[data-jy-dialogue-fallback]').textContent,'苏');
 assert.equal(dw.getComputedStyle(avatar.querySelector('[data-jy-dialogue-fallback]')).display,'none');
 const playerAvatar=rows[1].querySelector('[data-jy-dialogue-avatar]');
 assert.equal(playerAvatar.querySelector('img'),null);
 assert.notEqual(dw.getComputedStyle(playerAvatar.querySelector('[data-jy-dialogue-fallback]')).display,'none');
 assert.equal(avatar.querySelector('img').getAttribute('src'),'data:image/png;base64,YWJj');
 assert.equal(rows[2].dataset.speakerCanon,'云清晏');
 const yunAvatar=rows[2].querySelector('[data-jy-dialogue-avatar] img');
 const yunAvatarSrc=yunAvatar.src;
 assert.match(yunAvatarSrc,/\/albums\/v1\/yunqingyan\/campus\.webp$/);
 yunAvatar.dispatchEvent(new dw.Event('error'));
 assert.match(yunAvatar.src,/^https:\/\/cdn\.jsdelivr\.net\//);
 const yunSelectedSrc=yunAvatarSrc.replace(/campus\.webp$/,'teahouse.webp');
 dw.localStorage.setItem('jy-avatar:云清晏',yunSelectedSrc);
 dw.dispatchEvent(new dw.CustomEvent('jy-avatar-changed'));
 await new Promise(resolve=>dw.setTimeout(resolve,100));
 assert.equal(rows[2].querySelector('[data-jy-dialogue-avatar] img').src,yunSelectedSrc);
 const mockDialogueState=dw.getVariables;
 dw.getVariables=({message_id})=>{
   if (message_id===1) return mockDialogueState();
   if (message_id>=4) return {stat_data:{世界:{
     当前校区:message_id===4 ? '香港大学' : '暨阳中学',
     当前位置:'建筑 Studio',
   }}};
   return {stat_data:{世界:{当前位置:'镇江古眼'},剧情:{灵气复苏:{已开启:message_id===3}}}};
 };
 dw.document.querySelector('#chat').insertAdjacentHTML('beforeend',
   '<div class="mes" is_user="false" mesid="2"><div class="mes_text"><p>江潮已起。</p></div></div>'+
   '<div class="mes" is_user="false" mesid="3"><div class="mes_text"><p>{昭宁}「江潮已起。」</p></div></div>'+
   '<div class="mes" is_user="false" mesid="4"><div class="mes_text"><p>{以宁}「模型放桌上。」</p></div></div>'+
   '<div class="mes" is_user="false" mesid="5"><div class="mes_text"><p>走廊安静。</p></div></div>');
 await new Promise(resolve=>dw.setTimeout(resolve,110));
 assert.equal(dw.document.querySelector('[mesid="2"] [data-jy-scene]'),null);
 assert.equal(dw.document.querySelector('[mesid="3"] [data-jy-scene]').dataset.jyScene,'qtxie');
 assert.match(dw.document.querySelector('[mesid="3"] [data-jy-dialogue-avatar] img').src,/\/xiezhaoning\/campus\.webp$/);
 assert.equal(dw.document.querySelector('[mesid="4"] [data-jy-scene]').dataset.jyScene,'hku-architecture-studio');
 assert.ok(['dawn','dusk','night','rain','day'].includes(dw.document.querySelector('[mesid="4"] [data-jy-scene]').dataset.jyMood));
 assert.match(dw.document.querySelector('[mesid="4"] [data-jy-dialogue-avatar] img').src,/\/albums\/v1\/hku\/guyining(?:-new)?\.webp$/);
 dw.localStorage.setItem('jy-status-theme','dark');
 dw.dispatchEvent(new dw.CustomEvent('jy-status-theme-changed'));
 assert.equal(dw.document.documentElement.dataset.jyTheme,'dark');
 assert.match(dw.document.querySelector('style[data-jy-dialogue-style]').textContent,/html\[data-jy-theme="dark"\] \[data-jy-dialogue-bubble\]/);
 let clickedAlbumName='';
 dw.addEventListener('jy-open-character-album',e=>{clickedAlbumName=e.detail?.name||'';});
 dw.document.querySelector('[mesid="4"] [data-jy-dialogue-avatar]').click();
 assert.equal(clickedAlbumName,'顾以宁');
 assert.equal(dw.document.querySelector('[mesid="5"] [data-jy-scene]'),null);
 assert.equal(dw.document.querySelector('#send_textarea').value,'未发送');
 dw.__jyDialogue.destroy();
 assert.equal(dw.document.querySelector('[data-jy-dialogue-row]'),null);
 assert.match(dw.document.querySelector('.mes_text').textContent,/\{苏晚棠\}「今天真热闹。」/);
 dw.close();

 // Verify the restored master entry, per-chat gating, and the one-time classroom introduction.
 const dlcNames=[
   '[DLC]灵气复苏总纲与异象日程',
   '[DLC]老鹰山灵脉与古宗秘藏',
   '云清晏_基础信息',
   '云清晏_性格调色盘',
   '云清晏_NSFW指导',
   '[DLC]境界描述',
   '[DLC]破境判定',
   '[DLC]华夏修行界与三教总览',
   '[DLC]世家_钱塘谢氏剑庐',
   '[DLC]世家_西溪葛氏丹霞',
   '[DLC]世家_魔都苏氏水府',
   '[DLC]世家_申城天星钟氏',
   '[DLC]仙宗_南屏法华禅院',
   '[DLC]仙宗_天台赤城洞天',
   '[DLC]仙宗_四明赤水剑宗',
   '[DLC]仙宗_天目灵虚宫',
   '[DLC]仙宗_茅山上清宗',
   '[DLC]仙宗_龙虎山天师府',
   '[DLC]仙宗_终南山楼观台',
   '[DLC]仙宗_青城山丈人洞天',
   '[DLC]仙宗_武当山紫霄宫',
   '[DLC]仙宗_东海蓬莱与崇明归墟',
   '[DLC]仙宗_西域昆仑祖脉',
   '谢昭宁_基础信息',
   '谢昭宁_性格调色盘',
   '谢昭宁_NSFW指导',
 ];
 const retiredDlcNames=['[DLC]修行阶梯与仙凡抉择','[DLC]灵潮异象与隐秘特调','[DLC]华夏修行界与隐世宗门世家'];
 assert.ok(!cardEntries.some(entry=>retiredDlcNames.includes(entry.comment)));
 const dlcEntries=new Map(dlcNames.map(name=>[name,cardEntries.find(entry=>entry.comment===name)]));
 const render=(template,vars={},floors=[])=>ejs.render(template,{
   lastMessageId:floors.length-1,
   getvar:(key,options)=> {
     if (options?.scope==='message') return floors[options.withMsg.id]?.[key]??options.defaults;
     return vars[key]??options?.defaults;
   },
 });
 const enabled={'stat_data.剧情.灵气复苏.已开启':true};
 const sharedScene = ['苏晚棠', '温书语'].map(name => worldbookByName.get(`[暨阳]${name}_基础信息`).content).join('\n');
 const dormantScene = render(sharedScene);
 assert.equal((dormantScene.match(/开局身份:/g) || []).length, 2);
 const awakenedScene = render(sharedScene,{...enabled,'stat_data.苏晚棠.当前境界':'炼气一层'});
 assert.match(awakenedScene, /苏晚棠（炼气一层）[\s\S]*<character_basic character="温书语">[\s\S]*开局身份:/);
 assert.equal((awakenedScene.match(/当前身份:/g) || []).length, 1);
 const catalog=worldbookByName.get('[暨阳]角色速览');
 assert.equal(catalog.constant,true);
 assert.doesNotMatch(render(catalog.content, {'stat_data.世界.当前校区':'暨阳中学'}),/云清晏/);
 assert.doesNotMatch(render(catalog.content,{'stat_data.世界.当前校区':'暨阳中学','stat_data.剧情.灵气复苏.已开启':false}),/云清晏/);
 const catalogOn=render(catalog.content,{...enabled,'stat_data.世界.当前校区':'暨阳中学'});
 assert.equal(render(catalog.content,{'stat_data.世界.当前校区':'香港大学'}).trim(), '');
 assert.match(catalogOn,/姓名: 云清晏[\s\S]*校内身份: 外省借读生/);
 assert.match(catalogOn,/姓名: 谢昭宁[\s\S]*浙江大学工商管理专业学生[\s\S]*钱塘谢氏剑庐」嫡系小公主/);
 assert.equal((catalogOn.match(/姓名: 云清晏/g)??[]).length,1);
 for (const [name,entry] of dlcEntries) {
   assert.ok(entry, '卡内缺 DLC 条目 ' + name);
   assert.equal(render(entry.content,{...enabled,'stat_data.世界.当前校区':'香港大学'}).trim(),'',name+' 港大串线');
   assert.equal(entry.enabled,false);
   assert.equal(render(entry.content).trim(),'',name + ' 在无 DLC 的聊天应为空');
   assert.equal(render(entry.content,{'stat_data.剧情.灵气复苏.已开启':false}).trim(),'',name + ' 在封缄的聊天应为空');
 }
 for (const [name,key] of [
   [dlcNames[1],'镇风铎'],
   ['[DLC]境界描述','体修'],
   ['[DLC]破境判定','冲关'],
   ['[DLC]世家_钱塘谢氏剑庐','谢氏剑庐'],
   ['[DLC]世家_西溪葛氏丹霞','葛氏丹霞'],
   ['[DLC]世家_魔都苏氏水府','魔都苏氏'],
   ['[DLC]世家_申城天星钟氏','静安古钟阁'],
   ['[DLC]仙宗_南屏法华禅院','法华禅院'],
   ['[DLC]仙宗_天台赤城洞天','赤城洞天'],
   ['[DLC]仙宗_四明赤水剑宗','赤水剑宗'],
   ['[DLC]仙宗_天目灵虚宫','灵虚宫'],
   ['[DLC]仙宗_茅山上清宗','茅山'],
   ['[DLC]仙宗_龙虎山天师府','天师府'],
   ['[DLC]仙宗_终南山楼观台','终南山'],
   ['[DLC]仙宗_青城山丈人洞天','青城山'],
   ['[DLC]仙宗_武当山紫霄宫','武当山'],
   ['[DLC]仙宗_东海蓬莱与崇明归墟','蓬莱'],
   ['[DLC]仙宗_西域昆仑祖脉','昆仑'],
 ]) {
   const entry=dlcEntries.get(name);
   assert.equal(entry.constant,false);
   assert.ok(entry.keys.includes(key), name + ' 缺少触发词 ' + key);
   assert.equal(entry.extensions.scan_depth,4);
   assert.equal(entry.extensions.exclude_recursion,true);
   assert.equal(entry.extensions.prevent_recursion,true);
   assert.ok(render(entry.content,enabled).trim());
 }
 {
   const overviewEntry=dlcEntries.get('[DLC]华夏修行界与三教总览');
   assert.equal(overviewEntry.constant,true);
   assert.equal(overviewEntry.enabled,false);
   assert.equal(matchesWorldbookKey('[DLC]仙宗_天台赤城洞天','周末去名山旅游'),false);
   assert.equal(matchesWorldbookKey('[DLC]世家_魔都苏氏水府','去魔都逛街看外滩'),false);
   assert.equal(matchesWorldbookKey('[DLC]世家_西溪葛氏丹霞','去杭城西溪湿地散步'),false);
   assert.equal(cardEntries.some(e=>e.comment==='时间线_校园作息'),false);
   assert.equal(worldbookByName.get('[暨阳]许念安_基础信息').extensions.scan_depth,4);
   assert.equal(worldbookByName.get('[暨阳]虞淑婉_NSFW指导').extensions.scan_depth,6);
   assert.equal(worldbookByName.get('[暨阳]万风地库').extensions.scan_depth,2);
   const xieNsfwEntry=dlcEntries.get('谢昭宁_NSFW指导');
   assert.equal(xieNsfwEntry.constant,false);
   assert.ok(xieNsfwEntry.keys.includes('剑庐小公主'));
   assert.equal(xieNsfwEntry.extensions.scan_depth,6);
 }
 assert.ok(!cardEntries.some(e=>e.comment.includes('古武与隐秘异闻') || e.comment==='[mvu_update]修仙变量契约' || e.comment==='[DLC]红尘灵根与渡凡引途'));
 const initRaw=read('世界书/变量/initvar.yaml');
 assert.match(initRaw,/当前校区:/);
 assert.doesNotMatch(initRaw,/苏晚棠|温书语|沈若微|慕佳芊|陈芷汀|虞淑婉|许念安|云清晏|谢昭宁|灵气复苏|修行/);

 const updateRulesTpl=read('世界书/变量/变量更新规则.yaml');
 const rulesOff=render(updateRulesTpl,{'stat_data.世界.当前校区':'暨阳中学'});
 const rulesHku=render(updateRulesTpl,{'stat_data.世界.当前校区':'香港大学'});
 assert.doesNotMatch(rulesHku,/苏晚棠\.好感度|许念安\.控制欲/);
 assert.match(rulesHku,/港生自然用繁体粤英混搭，伊丽莎白\(Liz\.hk\)用英文/);
 assert.match(rulesHku,/港生可自然带繁体粤英/);
 const researchFlag={'stat_data.世界.当前校区':'香港大学','stat_data.主角.科研.已开启':true};
 assert.doesNotMatch(rulesHku,/主角.科研/);
 assert.match(render(updateRulesTpl,researchFlag),/博士进度/);
 const researchEntries=cardEntries.filter(e=>e.comment.startsWith('[港大]科研_'));
 assert.equal(researchEntries.length,10);
 assert.equal(researchEntries.filter(e=>e.constant).length,1);
 for(const e of researchEntries){
   assert.match(render(e.content,researchFlag),/港大科研/);
   assert.equal(render(e.content,{'stat_data.世界.当前校区':'香港大学'}).trim(),'');
   assert.equal(render(e.content,{...researchFlag,'stat_data.世界.当前校区':'暨阳中学'}).trim(),'');
 }
 const acadLifeTpl=read('世界书/港大/科研/学术生活.yaml');
 const acadLifeLow=render(acadLifeTpl,{'stat_data.世界.当前校区':'香港大学','stat_data.主角.科研.已开启':true,'stat_data.主角.科研':{已开启:true,科研能力:0}});
 assert.match(acadLifeLow,/第 I 境 · 无名之辈/);
 assert.doesNotMatch(acadLifeLow,/万世师表|一方学阀/);
 const maxSci=Array.from({length:10},(_,i)=>`Nature 202${i%6}｜Paper S${i}`).join('\n');
 const maxConf=Array.from({length:8},(_,i)=>`CVPR 202${i%6}｜Paper C${i}`).join('\n');
 const acadLifeHigh=render(acadLifeTpl,{'stat_data.世界.当前校区':'香港大学','stat_data.主角.科研.已开启':true,'stat_data.主角.科研':{已开启:true,科研能力:99,博士进度:100,SCI:maxSci,顶会:maxConf,其他论文:2}});
 assert.match(acadLifeHigh,/第 IX 境 · 万世师表/);
 assert.match(acadLifeHigh,/已登绝巅/);
 assert.doesNotMatch(acadLifeHigh,/无名之辈|学术新人/);
 const investFlag={'stat_data.主角.投资.已开启':true};
 assert.doesNotMatch(rulesHku,/主角.投资/);
 const hkuInvestRules=render(updateRulesTpl,{...investFlag,'stat_data.世界.当前校区':'香港大学','stat_data.主角.钱包':{港币:100}});
 assert.match(hkuInvestRules,/主角\/投资\/指令[\s\S]*省略「价格」/);
 assert.doesNotMatch(hkuInvestRules,/"操作":"支付"/);
 assert.match(hkuInvestRules,/日常消费（含信用卡，立即扣现金）、入账、退款与兑换直接按已设币种 replace 结余[\s\S]*股票买卖由投资指令自动扣款入账，勿重复改钱包/);
 assert.doesNotMatch(render(updateRulesTpl,{...investFlag,'stat_data.世界.当前校区':'暨阳中学'}),/主角.投资/);
 const rulesOn=render(updateRulesTpl,{...enabled,'stat_data.世界.当前校区':'暨阳中学'});
 assert.doesNotMatch(rulesOff,/云清晏|谢昭宁|灵气复苏|主角\.修行|观澜|道侣|观风|执剑/);
 assert.match(rulesOn,/云清晏\.好感度[\s\S]*观澜[\s\S]*问道[\s\S]*动念[\s\S]*同参[\s\S]*道侣/);
 assert.match(rulesOn,/谢昭宁\.好感度[\s\S]*观风[\s\S]*试锋[\s\S]*折腰[\s\S]*同袍[\s\S]*执剑/);
 assert.match(rulesOn,/\$\{云清晏\|谢昭宁\}\.是否在场:\s+type: boolean\s+check:\s+- 初始 false；凡本轮实际出场互动/);
 assert.match(read('世界书/变量/变量更新规则.yaml'), /通话\/视频、微信\/短信收发.*翻 true/);
 assert.match(read('世界书/变量/变量更新规则.yaml'), /通话\/视频、WhatsApp\/微信\/短信收发.*翻 true/);
 assert.match(read('世界书/扮演准则/手机即时通讯.yaml'), /是否在场=true.*更新其好感度/);
 assert.doesNotMatch(rulesOn,/已入班/);
 assert.doesNotMatch(rulesOff,/修士风闻|学术新闻/);
 assert.doesNotMatch(rulesHku,/学术新闻/);
 assert.match(render(updateRulesTpl,researchFlag),/渠道也可用「学术新闻」/);
 assert.match(rulesOn,/渠道也可用「修士风闻」/);
 const rumor={标识:'rumor-1',日期:'2021-07-03',渠道:'修士风闻',来源:'城郊夜跑群',标题:'山顶青光',摘要:'传闻：步道上看到短暂青光。'};
 const acadNews={标识:'acad-1',日期:'2024-09-12',渠道:'学术新闻',来源:'港大工学院简报',标题:'CVPR 研讨会预告',摘要:'周四下午在百周年校园举行多模态视觉分享会。'};
 const ordinaryPost={标识:'campus-1',日期:'2021-07-03',渠道:'趣事',来源:'校园树洞',标题:'暑假自习',摘要:'阅览室调整开放时间。'};
 for(const rules of [rulesOff,rulesHku,rulesOn]){
   assert.match(rules,/来源、点赞、互动\[\]\.用户优先用自拟的普通同学网名/);
 }
 const studentPost={...ordinaryPost,渠道:'八卦',来源:'早八等车中',点赞:['西环走路王','hall_404'],互动:[{用户:'hall_404',内容:'阅览室周六也开吗？'}]};
 const [parsedPost]=schemaBox.schema.parse({校园:{动态流:[studentPost]}}).校园.动态流;
 for(const field of ['来源','点赞','互动']) assert.deepEqual(JSON.parse(JSON.stringify(parsedPost[field])),studentPost[field]);
 const forumCampus={有效公告:[],动态流:[ordinaryPost,rumor]};
 assert.equal(schemaBox.schema.parse({校园:forumCampus}).校园.动态流[1].渠道,'修士风闻');
 const hkuForumCampus={有效公告:[],动态流:[ordinaryPost,acadNews]};
 assert.equal(schemaBox.schema.parse({校园:hkuForumCampus}).校园.动态流[1].渠道,'学术新闻');
 const snapshotTpl=read('世界书/变量/变量列表.txt');
 const forumSnapshot=(active)=>render(snapshotTpl,{stat_data:{校园:forumCampus,剧情:{灵气复苏:{已开启:active}}}});
 assert.doesNotMatch(render(snapshotTpl,{stat_data:{世界:{当前校区:'香港大学'},校园:hkuForumCampus,主角:{科研:{已开启:false}}}}),/学术新闻|CVPR 研讨会预告/);
 assert.match(render(snapshotTpl,{stat_data:{世界:{当前校区:'香港大学'},校园:hkuForumCampus,主角:{科研:{已开启:true}}}}),/学术新闻[\s\S]*CVPR 研讨会预告/);
 const portfolio={已开启:true,持仓:{AAPL:{股数:2,成本:458}},盈亏线:[0,10]};
 const investmentSnapshot=(campus,on)=>render(snapshotTpl,{stat_data:{世界:{当前校区:campus},主角:{投资:{...portfolio,已开启:on}}}});
 assert.match(investmentSnapshot('香港大学',true),/AAPL/);
 assert.doesNotMatch(investmentSnapshot('香港大学',true),/盈亏线/);
 assert.doesNotMatch(investmentSnapshot('香港大学',false),/AAPL|投资/);
 assert.doesNotMatch(investmentSnapshot('暨阳中学',true),/AAPL|投资/);
 const staleHku={世界:{当前校区:'香港大学'},剧情:{灵气复苏:{已开启:true}},主角:{修行:{境界:'筑基'}},云清晏:{是否在场:true},校园:forumCampus};
 assert.doesNotMatch(render(snapshotTpl,{stat_data:staleHku}),/修行|灵气复苏|山顶青光|云清晏/);
 assert.equal(staleHku.主角.修行.境界,'筑基');
 const isolationState={世界:{当前校区:'香港大学'},梁芷澄:{是否在场:false,好感度:14,关系阶段:'初识',所在位置:'郑裕彤楼',动作:'端着热燕麦拿铁离开',心情:'微暖',内心独白:'居然装点错单'},林清禾:{是否在场:true,好感度:9,关系阶段:'初识',所在位置:'坚尼地城',动作:'递出八达通',心情:'感激',内心独白:'一定要请他喝柠茶'}};
 const isoSnap=render(snapshotTpl,{stat_data:isolationState});
 assert.match(isoSnap,/信息隔离|严格隔离视野/);
 assert.match(isoSnap,/遇听不懂粤语的内地人视性格切普通话或中英，切普通话时气泡用标准普通话词汇勿夹带唔\/喺\/嘅\/咗等粤语字；伊丽莎白一律用自然英文/);
 assert.doesNotMatch(investmentSnapshot('暨阳中学',false),/勿一律默认简体普通话/);
 assert.match(isoSnap,/一定要请他喝柠茶/);
 assert.doesNotMatch(isoSnap,/端着热燕麦拿铁离开|居然装点错单/);
 assert.match(isoSnap,/郑裕彤楼/);
 assert.equal(isolationState.梁芷澄.内心独白,'居然装点错单');
 assert.equal(render(updateRulesTpl,{...enabled,'stat_data.世界.当前校区':'香港大学'}),rulesHku);
 assert.match(forumSnapshot(true),/山顶青光/);
 assert.doesNotMatch(forumSnapshot(false),/山顶青光/);
 assert.match(forumSnapshot(false),/暑假自习/);
 assert.equal(forumCampus.动态流.length,2);

 const plainParsed=schemaBox.schema.parse({世界:{日期:'2020-09-01'},苏晚棠:{好感度:5}});
 assert.equal(plainParsed.云清晏,undefined);
 assert.equal(plainParsed.谢昭宁,undefined);
 assert.equal(plainParsed.主角.修行,undefined);
 assert.equal(plainParsed.剧情.灵气复苏,undefined);
 assert.equal(plainParsed.苏晚棠.当前境界,undefined);
 assert.equal(plainParsed.苏晚棠.灵根,undefined);
 const dlcSave={世界:{日期:'2020-10-18'},剧情:{灵气复苏:{已开启:true,开启日期:'2020-09-03',阶段:'旧值'}},主角:{修行:{境界:'筑基初期',灵气感应:35,功法与秘术:['太微引气篇']}},苏晚棠:{好感度:35,关系阶段:'熟悉',当前境界:'炼气二层',灵根:'先天沧溟水脉'},云清晏:{已入班:true,是否在场:true,好感度:22,关系阶段:'问道',当前境界:'炼气大圆满（轮回重修）'},谢昭宁:{是否在场:true,好感度:18,关系阶段:'试锋',当前境界:'筑基中期'}};
 const sealedSave=structuredClone(dlcSave);
 sealedSave.剧情.灵气复苏.已开启=false;
 const leaked=structuredClone(dlcSave);
 leaked.苏晚棠.好感度++;
 leaked.苏晚棠.当前境界='金丹';
 leaked.主角.修行.境界='金丹';
 leaked.云清晏.好感度=99;
 callbackBox.pace({stat_data:leaked},{stat_data:sealedSave});
 assert.equal(leaked.剧情.灵气复苏.已开启,false);
 assert.equal(leaked.主角.修行.境界,'筑基初期');
 assert.equal(leaked.云清晏.是否在场,false);
 assert.equal(leaked.云清晏.好感度,22);
 assert.equal(leaked.苏晚棠.当前境界,'炼气二层');
 assert.equal(leaked.苏晚棠.好感度,36);
 assert.equal(sealedSave.云清晏.是否在场,true);
 sealedSave.剧情.灵气复苏.已开启='false';
 assert.equal(schemaBox.schema.parse(sealedSave).剧情.灵气复苏.已开启,false);
 const dlcParsed=schemaBox.schema.parse(dlcSave);
 assert.equal(dlcParsed.云清晏.好感度,22);
 assert.equal(dlcParsed.谢昭宁.好感度,18);
 assert.equal(dlcParsed.苏晚棠.当前境界,'炼气二层');
 assert.equal(dlcParsed.苏晚棠.灵根,'先天沧溟水脉');
 assert.equal(dlcParsed.云清晏.已入班,undefined);
 assert.equal(dlcParsed.主角.修行.境界,'筑基初期');
 assert.equal(dlcParsed.主角.修行.灵根资质,'未测');
 assert.equal(dlcParsed.主角.修行.体质,'未明');
 assert.deepEqual(dlcParsed.主角.修行.法器与灵物,[]);
 assert.equal(dlcParsed.主角.修行.修行状态,'平顺');
 await callbackBox.write({variables:{stat_data:dlcSave}});
 assert.equal(dlcSave.剧情.灵气复苏.阶段,'灵潮初涌期');
 assert.equal(dlcSave.云清晏.已入班,undefined,'旧版字段从新楼层清理');
 const dlcPrior=structuredClone(dlcSave);
 dlcSave.云清晏.好感度+=30;
 dlcSave.谢昭宁.好感度+=30;
 callbackBox.pace({stat_data:dlcSave},{stat_data:dlcPrior});
 assert.equal(dlcSave.云清晏.好感度,37);
 assert.equal(dlcSave.谢昭宁.好感度,33);
 const lateDlcSave={世界:{日期:'2021-10-08'},剧情:{灵气复苏:{已开启:true,开启日期:'2020-09-03',阶段:'旧值'}}};
 await callbackBox.write({variables:{stat_data:lateDlcSave}});
 assert.equal(lateDlcSave.剧情.灵气复苏.阶段,'百宗出山期');
 for (const [originDate,curDate,expectedStage] of [
   ['2021-09-01','2021-10-01','微兆潜龙期'],
   ['2021-09-01','2021-10-02','灵潮初涌期'],
   ['2021-09-01','2022-06-05','潜龙秘序期'],
   ['2021-09-01','2022-06-06','百宗出山期'],
   ['2022-03-01','2022-03-14','微兆潜龙期'],
   ['2022-03-01','2022-06-28','潜龙秘序期'],
   ['2022-03-01','2022-06-29','百宗出山期'],
   ['2022-06-30','2022-06-30','微兆潜龙期'],
   ['2022-06-30','2022-07-01','微兆潜龙期'],
   ['2022-06-30','2022-10-27','潜龙秘序期'],
   ['2022-06-30','2022-10-28','百宗出山期'],
   ['2022-07-05','2022-07-14','微兆潜龙期'],
   ['2022-07-05','2022-07-15','灵潮初涌期'],
   ['2022-07-05','2022-10-02','潜龙秘序期'],
   ['2022-07-05','2022-10-03','百宗出山期'],
 ]) {
   const adaptiveSave={世界:{起始年份:'2020',日期:curDate},剧情:{灵气复苏:{已开启:true,开启日期:originDate,阶段:'旧值'}}};
   await callbackBox.write({variables:{stat_data:adaptiveSave}});
   assert.equal(adaptiveSave.剧情.灵气复苏.阶段,expectedStage,`${originDate} -> ${curDate}`);
 }
 for (const [pace,originDate,curDate,expectedStage] of [
   ['紧凑','2020-09-01','2020-09-12','灵潮初涌期'],
   ['紧凑','2020-09-01','2020-12-09','潜龙秘序期'],
   ['紧凑','2020-09-01','2020-12-10','百宗出山期'],
   ['极速','2022-07-05','2022-07-15','潜龙秘序期'],
   ['极速','2022-07-05','2022-07-16','百宗出山期'],
 ]) {
   const pacedSave={世界:{起始年份:'2020',日期:curDate},剧情:{灵气复苏:{已开启:true,开启日期:originDate,阶段:'旧值',节奏:pace}}};
   await callbackBox.write({variables:{stat_data:pacedSave}});
   assert.equal(pacedSave.剧情.灵气复苏.阶段,expectedStage,`${pace} ${originDate} -> ${curDate}`);
 }
 const shurabaTpl=read('世界书/扮演准则/修罗场冲突.yaml');
 assert.doesNotMatch(render(shurabaTpl,{}),/苏晚棠|云清晏|谢昭宁/);
 assert.doesNotMatch(render(shurabaTpl,{'stat_data.世界.当前校区':'香港大学'}),/苏晚棠|云清晏|谢昭宁/);
 assert.match(render(shurabaTpl,{...enabled,'stat_data.世界.当前校区':'暨阳中学'}),/云清晏:[\s\S]*谢昭宁:/);

 const dlcMaster=dlcEntries.get(dlcNames[0]).content;
 const origin={'stat_data.剧情.灵气复苏.开启日期':'2020-09-03'};
 const timeline=(date)=>render(dlcMaster,{...enabled,...origin,'stat_data.世界.日期':date});
 for (const [date,day,stage] of [
   ['2020-09-03',1,'微兆潜龙期'], ['2020/10/17',45,'微兆潜龙期'],
   ['2020-10-18',46,'灵潮初涌期'], ['2020-12-31',120,'灵潮初涌期'],
   ['2021-01-01',121,'龙眼破禁期'], ['2021-04-30',240,'龙眼破禁期'],
   ['2021-05-01',241,'潜龙秘序期'], ['2021-10-07',400,'潜龙秘序期'],
   ['2021-10-08',401,'百宗出山期'],
 ]) {
   assert.ok(timeline(date).includes('第 '+day+' 日（'+stage+'）'), date+' -> '+day+' '+stage);
 }
 assert.equal(dlcEntries.get(dlcNames[0]).constant,true);
 assert.match(timeline('2020-09-04'),/潜龙归元窍[\s\S]*古镇山大阵敛藏地脉不外泄[\s\S]*阵内避世与老怪出山铁律[\s\S]*灵根稀缺与仙凡两隔[\s\S]*现世双轨与校园锚点[\s\S]*绝密防全知降级[\s\S]*四层空间秩序[\s\S]*奇遇独立性[\s\S]*旧调频收音机/);
 assert.doesNotMatch(timeline('2020-09-04'),/云清晏|谢昭宁|极尽升华|学宫聚灵核心|正压在整座归元眼|百倍|秘密仙班|实验尖子班/);
 assert.doesNotMatch(timeline('2020-09-04'),/温书语|沈若微|许念安|陈芷汀|慕佳芊|虞淑婉/);
 assert.match(timeline('2021-10-08'),/第五阶段·百宗出山期[\s\S]*出阵不损道基[\s\S]*陆续突破瓶口或解封出山/);
 assert.match(timeline('2020-10-18'),/脱敏归档[\s\S]*大众媒体与普通学校只字不提/);
 assert.match(timeline('2021-01-01'),/特种气象与非典型样本调查组/);
 assert.match(timeline('2021-05-01'),/学业与毕业去向随校历及剧情推进[\s\S]*特调单线暗控/);
 assert.doesNotMatch(timeline('2020-09-03'),/今日尚在途中|第2天起|初次入班/);
 const suTpl=worldbookByName.get('[暨阳]苏晚棠_基础信息').content;
 for (const offState of [{},{'stat_data.剧情.灵气复苏.已开启':false},{'stat_data.剧情.灵气复苏.已开启':false,'stat_data.苏晚棠.当前境界':'炼气一层'}]) {
   const offOut=render(suTpl,offState);
   assert.match(offOut,/开局身份:[\s\S]*继承压力:/);
   assert.doesNotMatch(offOut,/隐藏血脉|双重压力与修行破局|魔都「苏氏沧溟水府」/);
 }
 for (const dormantState of [enabled,{...enabled,'stat_data.苏晚棠.当前境界':'凡人'},{...enabled,'stat_data.苏晚棠.当前境界':'未引气'}]) {
   const dormantOut=render(suTpl,dormantState);
   assert.match(dormantOut,/开局身份:[\s\S]*继承压力:[\s\S]*隐藏血脉[\s\S]*与修行、法宝或丹药毫无关联/);
   assert.doesNotMatch(dormantOut,/双重压力与修行破局/);
 }
 for (const out of [
   render(suTpl,{...enabled,'stat_data.苏晚棠.当前境界':'炼气一层'}),
   render(suTpl,{...enabled,'stat_data.苏晚棠.灵根':'水灵根'}),
 ]) {
   assert.match(out,/当前身份:[\s\S]*双重压力与修行破局[\s\S]*与修真界无任何绑定/);
   assert.doesNotMatch(out,/开局身份:|隐藏血脉/);
 }
 for (const [name,cultivatedRe] of [
   ['温书语',/当前身份:[\s\S]*踏入修行后设定/],
   ['沈若微',/当前身份:[\s\S]*经济与修行生计变化:[\s\S]*踏入修行后设定/],
   ['许念安',/当前身份:[\s\S]*踏入修行后设定/],
   ['陈芷汀',/当前身份:[\s\S]*资财与生计重塑:/],
   ['慕佳芊',/当前身份:[\s\S]*衍生三_大人防线下的暗护/],
   ['虞淑婉',/当前身份:[\s\S]*处境与蜕变:[\s\S]*修行后的权衡与护校之责/],
 ]) {
   const tpl=worldbookByName.get(`[暨阳]${name}_基础信息`).content;
   const baseline=render(tpl,{});
   assert.match(baseline,/开局身份:/);
   assert.doesNotMatch(baseline,/踏入修行后设定|资财与生计重塑|修行后的权衡与护校之责|衍生三_大人防线下的暗护|秘密仙班/);
   assert.equal(render(tpl,{'stat_data.剧情.灵气复苏.已开启':false,'stat_data.主角.境界':'炼气一层'}),baseline);
   assert.equal(render(tpl,{'stat_data.剧情.灵气复苏.已开启':false,[`stat_data.${name}.当前境界`]:'炼气一层'}),baseline);
   for (const dormantState of [enabled,{...enabled,[`stat_data.${name}.当前境界`]:'凡人'},{...enabled,[`stat_data.${name}.当前境界`]:'未引气'}]) {
     assert.equal(render(tpl,dormantState),baseline,`${name} 未入道前哪怕开启DLC也应保持100%原版档案`);
   }
   for (const out of [
     render(tpl,{...enabled,[`stat_data.${name}.当前境界`]:'炼气一层'}),
     render(tpl,{...enabled,[`stat_data.${name}.灵根`]:'测试灵根'}),
   ]) {
     assert.match(out,cultivatedRe,`${name} 入道后应切换修仙EJS段`);
     assert.doesNotMatch(out,/开局身份:|秘密仙班|清北强基|实验尖子班/,`${name} 入道后应替换开局身份且不含秘密仙班`);
   }
 }
 const plot=cardEntries.find(entry=>entry.comment==='[mvu_plot]剧情推动器').content;
 assert.doesNotMatch(render(plot),/修仙暗线/);
 assert.match(render(plot,enabled),/修仙暗线[\s\S]*搁置后沿原事推进[\s\S]*实物、证人或旧约/);
 const mountain = dlcEntries.get('[DLC]老鹰山灵脉与古宗秘藏').content;
 const mountainAt = phase=>render(mountain,{...enabled,'stat_data.剧情.灵气复苏.阶段':phase});
 assert.match(mountainAt('微兆潜龙期'),/七只刻井名/);
 assert.doesNotMatch(mountainAt('微兆潜龙期'),/葛氏药师/);
 assert.match(mountainAt('龙眼破禁期'),/葛氏药师/);
 assert.doesNotMatch(mountainAt('龙眼破禁期'),/七只刻井名/);
 for (const name of ['苏晚棠','温书语','沈若微','陈芷汀','慕佳芊','虞淑婉','许念安']) {
   const tpl=worldbookByName.get(`[暨阳]${name}_基础信息`).content;
   for (const root of ['未测','无灵根','未觉醒']) {
     assert.equal(render(tpl,{...enabled,[`stat_data.${name}.当前境界`]:'未引气（凡躯）',[`stat_data.${name}.灵根`]:root}),render(tpl,enabled));
   }
 }
 for (const pace of ['慢热','适中','紧凑','极速']) {
   const vars={...enabled,'stat_data.世界.日期':'2024-03-01','stat_data.剧情.灵气复苏.节奏':pace};
   const expected=dlcBox.progress(undefined,'2024-03-01',undefined,pace);
   assert.ok(render(dlcMaster,vars).includes('第 1 日（'+expected.stage+'）｜本档前四期共 '+expected.totalDays+' 日'));
 }
 const realm=dlcEntries.get('[DLC]境界描述');
 assert.ok(realm.keys.includes('神识') && realm.keys.includes('灵压'));
 const realmText=render(realm.content,enabled);
 assert.match(realmText,/炼气[\s\S]*筑基[\s\S]*金丹[\s\S]*元婴[\s\S]*化神[\s\S]*体修[\s\S]*灵根资质与体质差异[\s\S]*五行杂灵根[\s\S]*无灵根[\s\S]*先天道体[\s\S]*神识探查边界[\s\S]*灵压压制阶梯[\s\S]*识海·神魂·精血/);
 assert.doesNotMatch(realmText,/古武|明劲|暗劲|化劲|先天通玄/);
 assert.doesNotMatch(realmText,/云清晏|跌境|极尽升华|炼气大圆满/);
 const breakthrough=dlcEntries.get('[DLC]破境判定');
 const breakthroughText=render(breakthrough.content,enabled);
 assert.match(breakthroughText,/实际冲关[\s\S]*资质与体质联动[\s\S]*暂稳[\s\S]*失败保留原境/);
 assert.doesNotMatch(breakthroughText,/云清晏|玉女轮回经|极尽升华|跌落/);
 const overview=render(dlcEntries.get('[DLC]华夏修行界与三教总览').content,enabled);
 assert.match(overview,/道、佛、儒[\s\S]*钱塘谢氏剑庐[\s\S]*魔都苏氏水府[\s\S]*天台赤城洞天/);
 assert.doesNotMatch(overview,/云清晏/);
 const suClan=render(dlcEntries.get('[DLC]世家_魔都苏氏水府').content,enabled);
 assert.match(suClan,/沧溟水府[\s\S]*金丹巅峰[\s\S]*元婴期[\s\S]*暨阳苏家同源之秘[\s\S]*保有先天仙缘[\s\S]*先天太阴水脉仙缘/);
 const xieClan=render(dlcEntries.get('[DLC]世家_钱塘谢氏剑庐').content,enabled);
 assert.match(xieClan,/金丹中期[\s\S]*青莲截江剑[\s\S]*钱塘潮汐秘市/);
 const geClan=render(dlcEntries.get('[DLC]世家_西溪葛氏丹霞').content,enabled);
 assert.match(geClan,/葛洪[\s\S]*赤蛟焚天残炉[\s\S]*筑基丹/);
 const tiantai=render(dlcEntries.get('[DLC]仙宗_天台赤城洞天').content,enabled);
 assert.match(tiantai,/第六洞天[\s\S]*元婴期真君[\s\S]*云清晏/);
 const kunlun=render(dlcEntries.get('[DLC]仙宗_西域昆仑祖脉').content,enabled);
 assert.match(kunlun,/越中潜龙·归元眼[\s\S]*化神通玄/);
 const siming=render(dlcEntries.get('[DLC]仙宗_四明赤水剑宗').content,enabled);
 assert.match(siming,/极道剑锋[\s\S]*星阵玄印[\s\S]*松风道碑/);
 assert.doesNotMatch(tiantai,/观剑/);
 assert.doesNotMatch(render(dlcEntries.get('[DLC]老鹰山灵脉与古宗秘藏').content,enabled),/剑气|剑碑/);
 assert.doesNotMatch(timeline('2020-09-04'),/主峰剑阵/);
 for (const fName of dlcNames.slice(7)) {
   assert.doesNotMatch(render(dlcEntries.get(fName).content,enabled),/万风/);
 }
 assert.match(render(dlcMaster,{...enabled,...origin,'stat_data.世界.日期':'2020-09-04'}),/暨阳苏家实与魔都「苏氏沧溟水府」百年前同源分家[\s\S]*苏晚棠[\s\S]*「澹珠记」纯系凡俗珍珠生意，与修行毫无关联/);

 const [yunBase,yunPalette,yunNsfw]=dlcNames.slice(2,5).map(name=>dlcEntries.get(name).content);
 const scene={...enabled,...origin,'stat_data.世界.日期':'2020-09-04','stat_data.世界.当前位置':'高二重点班教室','stat_data.世界.时间段':'上午','stat_data.剧情.学期':'高二上','stat_data.主角.班级':'高二(8)班'};
 const yun=(tpl,overrides={},floors=[])=>render(tpl,{...scene,...overrides},floors).trim();
 const launchDay={'stat_data.世界.日期':'2020-09-03'};
 const intro=yun(yunBase,launchDay);
 assert.match(intro,/初次入班[\s\S]*自然衔接班级日常[\s\S]*高二\(8\)班[\s\S]*云清晏\.是否在场=true/);
 assert.doesNotMatch(intro,/角色档案：云清晏/);
 assert.equal(yun(yunBase,{'stat_data.世界.当前位置':'行政楼一楼校长室','stat_data.世界.时间段':'午休'}),intro);
 assert.match(render(yunBase,enabled),/初次入班/,'缺少日期和场景的旧存档也注入入班提醒');
 const present={'stat_data.云清晏.是否在场':true};
 const absent={'stat_data.云清晏.是否在场':false};
 assert.equal(yun(yunBase,absent,[{},present,absent,{}]),'','离场后仍用过往在场记录关闭入班');
 assert.match(yun(yunBase,absent,[{},absent,{}]),/初次入班/);
 const firstAppearance={...launchDay,...present};
 const yunFirstText=yun(yunBase,firstAppearance);
 assert.match(yunFirstText,/《太微玉女轮回经》[\s\S]*金丹巅峰[\s\S]*元婴大劫[\s\S]*炼气大圆满（轮回重修）[\s\S]*太微轮回印诀[\s\S]*独修亦可重登巅峰[\s\S]*极尽升华[\s\S]*结丹大圆满[\s\S]*宁愿孤身苦修百年[\s\S]*仙凡两隔/);
 assert.doesNotMatch(yunFirstText,/剑意|剑修|剑法|飞剑/);
 assert.doesNotMatch(yun(yunBase,firstAppearance),/初次入班/);
 const seniorIntro=yun(yunBase,{'stat_data.剧情.学期':'高三上','stat_data.世界.日期':'2021-09-04','stat_data.主角.班级':''});
 assert.match(seniorIntro,/高三重点班[\s\S]*引荐外省借读生云清晏/);
 const gradIntro=yun(yunBase,{'stat_data.剧情.学期':'已毕业','stat_data.世界.日期':'2022-08-10','stat_data.世界.当前位置':'浙江大学紫金港校区'});
 assert.match(gradIntro,/初遇入口[\s\S]*浙江大学紫金港校区[\s\S]*不再以高中借读生入班[\s\S]*云清晏\.是否在场=true/);
 assert.doesNotMatch(gradIntro,/初次入班|班主任向/);
 const gradPresentText=yun(yunBase,{'stat_data.剧情.学期':'已毕业','stat_data.世界.日期':'2022-08-10',...present});
 assert.match(gradPresentText,/独行访客或旅人掩护/);
 assert.doesNotMatch(gradPresentText,/体弱外省借读生为公开身份|校服洗得规整平挺/);
 assert.match(render(catalog.content,{...enabled,'stat_data.世界.当前校区':'暨阳中学','stat_data.剧情.学期':'已毕业','stat_data.世界.日期':'2022-08-10'}),/姓名: 云清晏[\s\S]*表面身份:/);
 assert.match(render(dlcMaster,{...enabled,'stat_data.世界.起始年份':'2020','stat_data.剧情.灵气复苏.开启日期':'2021-09-01','stat_data.世界.日期':'2022-06-06'}),/高三自适应 278 日线[\s\S]*第五阶段·百宗出山期（第279天起）/);
 const lateSeniorTimeline = date => render(dlcMaster,{...enabled,'stat_data.世界.起始年份':'2020','stat_data.剧情.灵气复苏.开启日期':'2022-06-30','stat_data.世界.日期':date});
 assert.match(lateSeniorTimeline('2022-07-01'),/第 2 日（微兆潜龙期）[\s\S]*本档前四期共 120 日/);
 assert.match(lateSeniorTimeline('2022-10-28'),/第 121 日（百宗出山期）[\s\S]*第五阶段·百宗出山期（第121天起）/);
 assert.match(render(dlcMaster,{...enabled,'stat_data.世界.起始年份':'2020','stat_data.剧情.灵气复苏.开启日期':'2022-07-05','stat_data.世界.日期':'2022-10-03'}),/本档前四期共 90 日[\s\S]*毕业后 90 日紧凑线[\s\S]*第五阶段·百宗出山期（第91天起）/);
 assert.equal(yun(yunPalette),'');
 assert.match(yun(yunPalette,{...firstAppearance,'stat_data.云清晏.好感度':45,'stat_data.云清晏.关系阶段':'观澜'}),/观澜·尘外冷眸/);
 assert.match(yun(yunPalette,{...present,'stat_data.云清晏.好感度':45,'stat_data.云清晏.关系阶段':'问道'}),/《太微玉女轮回经》独修重登极慢极苦/);
 assert.match(yun(yunPalette,{...present,'stat_data.云清晏.好感度':70,'stat_data.云清晏.关系阶段':'动念'}),/极尽升华/);
 assert.match(yun(yunPalette,{...present,'stat_data.云清晏.好感度':95,'stat_data.云清晏.关系阶段':'道侣'}),/仙凡重量/);
 assert.equal(yun(yunNsfw,{...present,'stat_data.剧情.当前nsfw':true}),'');
 const yunNsfwText=yun(yunNsfw,{...present,'stat_data.云清晏.NSFW':true,'stat_data.剧情.当前nsfw':true});
 assert.match(yunNsfwText,/NSFW实战指导：云清晏[\s\S]*《太微玉女轮回经》/);

 const [xieBase,xiePalette,xieNsfw]=['谢昭宁_基础信息','谢昭宁_性格调色盘','谢昭宁_NSFW指导'].map(name=>dlcEntries.get(name).content);
 assert.equal(dlcEntries.get('谢昭宁_基础信息').constant,false);
 assert.equal(matchesWorldbookKey('谢昭宁_基础信息','在暨阳高二八班教室自习'),false);
 assert.equal(matchesWorldbookKey('谢昭宁_基础信息','周末坐高铁去杭州紫金港'),true);
 const xie=(tpl,overrides={},floors=[])=>render(tpl,{...scene,...overrides},floors).trim();
 assert.match(xie(xieBase),/相逢入口[\s\S]*浙江大学管理学院工商管理专业[\s\S]*谢昭宁\.是否在场=true/);
 assert.doesNotMatch(xie(xieBase),/角色档案：谢昭宁/);
 const xiePresent={'stat_data.谢昭宁.是否在场':true};
 const xieAbsent={'stat_data.谢昭宁.是否在场':false};
 assert.equal(xie(xieBase,xieAbsent,[{},xiePresent,xieAbsent,{}]),'');
 const xieRendered=xie(xieBase,xiePresent);
 assert.match(xieRendered,/角色档案：谢昭宁[\s\S]*浙江大学管理学院·工商管理专业学生[\s\S]*钱塘谢氏剑庐/);
 assert.doesNotMatch(xieRendered,/20岁/);
 assert.equal(xie(xiePalette),'');
 assert.match(xie(xiePalette,{...xiePresent,'stat_data.谢昭宁.好感度':12,'stat_data.谢昭宁.关系阶段':'观风'}),/观风·紫金港清影与剑庐明珠/);
 assert.match(xie(xiePalette,{...xiePresent,'stat_data.谢昭宁.好感度':95,'stat_data.谢昭宁.关系阶段':'执剑'}),/执剑·一诺共生死/);
 assert.equal(xie(xieNsfw,{...xiePresent,'stat_data.剧情.当前nsfw':true}),'');
 assert.match(xie(xieNsfw,{...xiePresent,'stat_data.谢昭宁.NSFW':true,'stat_data.剧情.当前nsfw':true}),/NSFW实战指导：谢昭宁/);

 // JSDOM End-to-End: Multi-function floating console + worldbook injection + antique seal overlay + Status Bar 7->8 transition
 const musicDom=new JSDOM('<!doctype html><body><div id="mount"></div></body>',{runScripts:'dangerously',url:'http://localhost:18970',pretendToBeVisual:true});
 const mw=musicDom.window,md=mw.document;
 try {
 let mockBook=[{name:'世界设定',enabled:true,content:'base'},{name:dlcNames[0],uid:100,enabled:false,content:'旧版总纲'}];
 const mockChats={
   A:{stat_data:{世界:{日期:'2021/07/03',起始年份:'2020'},剧情:{},主角:{姓名:'测试生'},校园:forumCampus}},
   B:{stat_data:{世界:{日期:'2021/08/09',起始年份:'2020'},剧情:{},主角:{姓名:'测试生'}}},
 };
 const oldFloor={stat_data:{世界:{日期:'2021/07/02'},剧情:{},主角:{},校园:forumCampus}};
 const chatPreferences={A:{unrelated:'preserved'},B:{}};
 let chatId='A';
 let onChatChanged;
 let bookWrites=0;
 const parser={commands:{},addCommandObject(cmd){this.commands[cmd.name]=cmd;}};
 mw.SillyTavern={getContext:()=>({getCurrentChatId:()=>chatId,SlashCommandParser:parser,SlashCommand:{fromProps:opts=>opts}})};
 let closeTick;
 const nativeInterval=mw.setInterval.bind(mw);
 mw.setInterval=(cb,ms,...args)=>ms===60000?(closeTick=cb,0):nativeInterval(cb,ms,...args);
 let beforeGeneration;
 mw.tavern_events={CHAT_CHANGED:'chat_changed',GENERATION_STARTED:'generation_started'};
 mw.eventOn=(name,fn)=>{if(name==='chat_changed') onChatChanged=fn;if(name==='generation_started') beforeGeneration=fn;return {stop(){}};};
 mw.getLastMessageId=()=>4;
 mw.getCurrentMessageId=()=>3;
 mw.getCharWorldbookNames=()=>({primary:'暨阳测试书'});
 mw.getWorldbookNames=()=>['暨阳测试书'];
 mw.getWorldbook=async()=>mockBook;
 mw.updateWorldbookWith=async(name,fn)=>{assert.equal(name,'暨阳测试书');mockBook=fn(mockBook);bookWrites++;return mockBook;};
 mw.getVariables=({type,message_id}={})=>structuredClone(type==='chat' ? chatPreferences[chatId] : message_id===3 ? mockChats[chatId] : message_id===2 ? oldFloor : {});
 mw.updateVariablesWith=(fn,options)=>{
   if (options.type==='chat') return chatPreferences[chatId]=fn(structuredClone(chatPreferences[chatId]));
   assert.equal(options.type,'message');
   assert.equal(options.message_id,3,'最新用户楼层无 MVU 时应写最近有状态的楼层');
   mockChats[chatId]=fn(structuredClone(mockChats[chatId]));
   return mockChats[chatId];
 };
 const statusWrap=md.getElementById('mount');
 statusWrap.innerHTML=neutral;
 const history=md.createElement('iframe');
 md.body.append(history);
 history.contentDocument.body.innerHTML=neutral;
 history.contentWindow.getCurrentMessageId=()=>2;
 history.contentWindow.getVariables=mw.getVariables;
 history.contentDocument.querySelector('.jy-date').textContent='2021/07/02';
 mw.eval(engineCode);
 mw.eval(read('脚本/多功能悬浮球.js'));
 const settle=()=>new Promise(r=>mw.setTimeout(r,60));
 const dismissSeal=()=>md.getElementById('jy-aura-seal-overlay')?.click();
 await settle();

 const mp=md.getElementById('jy-floating-music-player');
 assert.ok(mp);
 assert.equal(mp.dataset.theme,'light');
 mw.localStorage.setItem('jy-status-theme','dark');
 mw.dispatchEvent(new mw.CustomEvent('jy-status-theme-changed'));
 assert.equal(mp.dataset.theme,'dark');
 const savedMusic=JSON.parse(mw.localStorage.getItem('jy-music-player:暨阳中学:v2'));
 assert.equal(savedMusic.defaultTracksVersion,5);
 assert.match(savedMusic.playlist[0].sources[0],/^https:\/\/testingcf\.jsdelivr\.net\//);
 assert.equal(bookWrites,0);
 const forumChannel=md.querySelector('[data-campus-channel]');
 const rumorOption=forumChannel.querySelector('[data-cultivation-channel]');
 const forumFeed=md.querySelector('[data-campus-list]');
 assert.equal(rumorOption.hidden,true);
 assert.equal(rumorOption.disabled,true);
 assert.doesNotMatch(forumFeed.textContent,/山顶青光/);
 assert.match(forumFeed.textContent,/暑假自习/);
 assert.equal(md.querySelector('[data-aura-badge]').hidden,true);
 assert.equal(md.querySelector('[data-dlc-heroine="云清晏"]').hidden,true);
 assert.equal(md.querySelector('[data-dlc-heroine="谢昭宁"]').hidden,true);

 mp.querySelector('[data-console-tab="relationship"]').click();
 const affectionForm=mp.querySelector('[data-panel="relationship"]');
 const affectionToggle=affectionForm.querySelector('[data-role="affection-enabled"]');
 const affectionLimit=affectionForm.querySelector('[data-role="affection-limit"]');
 const saveAffection=()=>affectionForm.querySelector('button[type="submit"]').click();
 assert.equal(affectionForm.hidden,false);
 assert.equal(affectionToggle.checked,true);
 assert.equal(affectionLimit.value,'15');
 affectionLimit.value='101';
 saveAffection();
 assert.equal(chatPreferences.A.jy_daily_affection_cap,undefined);
 affectionLimit.value='6';
 saveAffection();
 assert.deepEqual(structuredClone(chatPreferences.A.jy_daily_affection_cap),{enabled:true,limit:6});
 assert.equal(chatPreferences.A.unrelated,'preserved');

 callbackBox.getVariables = option=>mw.getVariables(option);
 let rapport={世界:{日期:'2020/09/01'},剧情:{当日好感增量:{日期:'2020-09-01',已用:{苏晚棠:4}}},苏晚棠:{好感度:4,关系阶段:'熟悉'},温书语:{好感度:0}};
 const addRapport=(name, points)=>{
   const prior=structuredClone(rapport);
   rapport[name].好感度+=points;
   callbackBox.pace({stat_data:rapport},{stat_data:prior});
 };
 addRapport('苏晚棠',10); addRapport('温书语',10);
 assert.equal(rapport.苏晚棠.好感度,6);
 assert.equal(rapport.温书语.好感度,6);
 affectionLimit.value='3';
 saveAffection();
 addRapport('苏晚棠',5);
 assert.equal(rapport.苏晚棠.好感度,6);
 affectionToggle.checked=false;
 saveAffection();
 addRapport('苏晚棠',20);
 assert.equal(rapport.苏晚棠.好感度,26);
 assert.equal(schemaBox.schema.parse(rapport).剧情.当日好感增量.已用.苏晚棠,26);

 chatId='B';
 onChatChanged();
 assert.equal(affectionToggle.checked,true);
 assert.equal(affectionLimit.value,'15');
 chatId='A';
 onChatChanged();
 assert.equal(affectionToggle.checked,false);
 assert.equal(affectionLimit.value,'3');
 affectionToggle.checked=true;
 affectionLimit.value='30';
 saveAffection();
 addRapport('苏晚棠',10);
 assert.equal(rapport.苏晚棠.好感度,30);
 delete callbackBox.getVariables;

 mp.querySelector('[data-console-tab="codex"]').click();
 assert.equal(mp.querySelector('[data-panel="codex"]').hidden,false);
 assert.match(mp.querySelector('[data-panel="codex"]').textContent,/越中潜龙 · 暨阳隐秘龙脉[\s\S]*灵潮暗涌 · 秘而不宣与仙凡两隔[\s\S]*三教隐世巨室[\s\S]*谢昭宁[\s\S]*苏氏沧溟水府[\s\S]*与自家「澹珠记」珍珠生意毫无干系[\s\S]*阵内避世 · 自适应周期出山[\s\S]*高三开启至少一百二十日，可跨毕业继续推进[\s\S]*九十日紧凑进程/);
 assert.doesNotMatch(mp.querySelector('[data-panel="codex"]').textContent,/秘密仙班|实验尖子班|清北强基|正压「暨阳中学」|百倍/);
 mp.querySelector('[data-console-tab="dlc"]').click();
 const toggle=()=>mp.querySelector('[data-action="dlc-toggle"]').click();
 toggle();
 await settle();
 assert.equal(mp.dataset.dlcActive,'true');
 assert.equal(mockBook.length,dlcNames.length+1);
 assert.equal(mockBook.find(entry=>entry.name===dlcNames[0]).uid,100);
 assert.equal(mockChats.A.stat_data.剧情.灵气复苏.开启日期,'2021-07-03');
 assert.equal(mockChats.A.stat_data.云清晏.是否在场,false);
 assert.equal(mockChats.A.stat_data.云清晏.当前境界,'炼气大圆满（轮回重修）');
 assert.equal(mockChats.A.stat_data.谢昭宁.是否在场,false);
 assert.equal(mockChats.A.stat_data.谢昭宁.关系阶段,'观风');
 assert.equal(mockChats.A.stat_data.云清晏.已入班,undefined);
 assert.match(md.getElementById('jy-aura-seal-overlay').textContent,/太虚启封[\s\S]*2021-07-03/);
 dismissSeal();
 assert.equal(md.querySelector('[data-aura-badge]').hidden,false);
 assert.match(md.querySelector('[data-aura-badge-text]').textContent,/第1日 · 微兆潜龙期/);
 assert.equal(history.contentDocument.querySelector('[data-aura-badge]').hidden,true,'历史楼层不接受当前启封');
 md.querySelector('[data-action="open-map"]').click();
 const atlasesDlc=md.querySelector('.jy-map-picture');
 atlasesDlc.open=true;
 atlasesDlc.dispatchEvent(new mw.Event('toggle'));
 assert.match(atlasesDlc.querySelector('.jy-map-image').src,/\/huaxia-after\.webp$/);
 const newPlaces=[...md.querySelectorAll('.jy-place-group[data-dlc-only="true"] .jy-place')];
 assert.equal(newPlaces.length,17);
 for (const place of newPlaces) {
   place.open=true;
   place.dispatchEvent(new mw.Event('toggle'));
 }
 const photos=newPlaces.map(place=>place.querySelector('img').src);
 assert.equal(new Set(photos).size,17);
 assert.ok(photos.every(src=>src.includes('/statusbar/scenes/cultivation/')));
 const dlcSearch=md.querySelector('#jy-place-search');
 dlcSearch.value='钱塘秘市';
 dlcSearch.dispatchEvent(new mw.Event('input'));
 assert.equal(md.querySelector('.jy-place:not([hidden])').dataset.place,'钱塘谢氏剑庐');
 md.querySelector('[data-action="close-map"]').click();
 history.contentDocument.querySelector('[data-action="open-map"]').click();
 assert.match(atlasesDlc.querySelector('.jy-map-image').src,/\/jiyang-before\.webp$/);
 assert.ok(newPlaces.every(place=>place.hidden));
 md.querySelector('[data-action="close-map"]').click();
 assert.equal(md.querySelector('[data-people-all-btn]').textContent,'全部角色 (9)');
 assert.equal(md.querySelector('[data-dlc-heroine="谢昭宁"]').hidden,false);
 assert.equal(md.querySelector('[data-cultivation-panel]').hidden,false);
 assert.equal(rumorOption.hidden,false);
 assert.equal(rumorOption.disabled,false);
 assert.match(forumFeed.textContent,/山顶青光/);
 forumChannel.value='修士风闻';
 forumChannel.dispatchEvent(new mw.Event('change'));
 assert.match(forumFeed.textContent,/山顶青光/);
 assert.doesNotMatch(forumFeed.textContent,/暑假自习/);
 assert.equal(history.contentDocument.querySelector('[data-cultivation-channel]').hidden,true);
 assert.doesNotMatch(history.contentDocument.querySelector('[data-campus-list]').textContent,/山顶青光/);
 const yunStatus=md.querySelector('[data-dlc-heroine="云清晏"]');
 assert.match(yunStatus.textContent,/炼气大圆满（轮回重修）/);
 const yunStatusAvatar=yunStatus.querySelector('.jy-avatar');
 assert.equal(yunStatusAvatar.src,yunAvatarSrc);
 yunStatus.querySelector('[data-action="open-album"]').click();
 const yunPhotos=[...md.querySelectorAll('.jy-album-photo')];
 assert.deepEqual(yunPhotos.map(photo=>photo.src.split('/').at(-1)),['campus.webp','teahouse.webp','mountain.webp']);
 assert.ok(yunPhotos.every(photo=>photo.src.includes('/albums/v1/yunqingyan/')));
 assert.equal(yunPhotos[0].src,yunAvatarSrc);
 yunPhotos[1].closest('.jy-album-item').querySelector('[data-action="set-album-avatar"]').click();
 assert.equal(mw.localStorage.getItem('jy-avatar:云清晏'),yunSelectedSrc);
 assert.equal(yunStatusAvatar.src,yunSelectedSrc);
 md.querySelector('[data-action="close-album"]').click();
 const xieStatus=md.querySelector('[data-dlc-heroine="谢昭宁"]');
 const xieStatusAvatar=xieStatus.querySelector('.jy-avatar');
 xieStatus.querySelector('[data-action="open-album"]').click();
 const xiePhotos=[...md.querySelectorAll('.jy-album-photo')];
 assert.deepEqual(xiePhotos.map(photo=>photo.src.split('/').at(-1)),['campus.webp','sword.webp','market.webp','spring.webp','city.webp']);
 assert.equal(xieStatusAvatar.src,xiePhotos[0].src);
 xiePhotos[1].closest('.jy-album-item').querySelector('[data-action="set-album-avatar"]').click();
 assert.equal(xieStatusAvatar.src,xiePhotos[1].src);
 assert.equal(mw.localStorage.getItem('jy-avatar:谢昭宁'),xiePhotos[1].src);
 md.querySelector('[data-action="close-album"]').click();

 chatId='B';
 await onChatChanged();
 assert.equal(mp.dataset.dlcActive,'false');
 assert.equal(mockChats.B.stat_data.剧情.灵气复苏,undefined);
 assert.equal(mockBook.filter(e=>dlcNames.includes(e.name)).every(e=>e.enabled),true);
 for (const entry of mockBook.filter(e=>dlcNames.includes(e.name))) assert.equal(render(entry.content).trim(),'');
 toggle();
 await settle();
 dismissSeal();
 assert.equal(mockChats.B.stat_data.剧情.灵气复苏.开启日期,'2021-08-09');
 assert.equal(bookWrites,1,'第二个聊天复用已同步的条目');
 assert.equal(mockChats.A.stat_data.剧情.灵气复苏.开启日期,'2021-07-03');

 chatId='A';
 await onChatChanged();
 mockChats.A.stat_data.主角.修行.境界='筑基';
 toggle();
 await settle();
 dismissSeal();
 assert.equal(mockChats.A.stat_data.剧情.灵气复苏.已开启,false);
 assert.equal(mockChats.B.stat_data.剧情.灵气复苏.已开启,true);
 assert.equal(bookWrites,1,'封缄只写当前聊天 MVU');
 assert.equal(rumorOption.hidden,true);
 assert.equal(forumChannel.value,'全部');
 assert.doesNotMatch(forumFeed.textContent,/山顶青光/);
 assert.match(forumFeed.textContent,/暑假自习/);
 assert.equal(md.querySelector('[data-people-all-btn]').textContent,'全部角色 (7)');
 mockChats.A.stat_data.世界.日期='2021/07/22';
 toggle();
 await settle();
 dismissSeal();
 assert.equal(mockChats.A.stat_data.剧情.灵气复苏.开启日期,'2021-07-03');
 assert.equal(mockChats.A.stat_data.主角.修行.境界,'筑基');
 assert.match(md.querySelector('[data-aura-badge-text]').textContent,/第20日 · 微兆潜龙期 · 筑基/);
 assert.equal(md.querySelector('[data-cultivation-root]').textContent,'未测');
 assert.equal(md.querySelector('[data-cultivation-physique]').textContent,'未明');
 assert.equal(md.querySelector('[data-cultivation-state]').textContent,'平顺');
 assert.equal(md.querySelector('[data-cultivation-artifacts]').textContent,'暂无');
 const statusRoot=md.querySelector('.jy-status');
 assert.equal(statusRoot.dataset.dlcActive,'true');
 const frameCss=md.getElementById('jy-status-shared-style')?.textContent || '';
 assert.match(frameCss,/\.jy-status\[data-dlc-active="true"\]/);
 assert.match(frameCss,/\.jy-status\[data-dlc-active="true"\]\[data-theme="dark"\]/);
 assert.match(frameCss,/\.jy-status\[data-dlc-active="true"\]\[data-intimate-scene="true"/);
 assert.match(frameCss,/\.jy-status\[data-dlc-active="true"\]\[data-theme="dark"\]\[data-intimate-scene="true"/);
 const suCard=[...md.querySelectorAll('.jy-person')].find(c=>c.querySelector('.jy-name')?.textContent.trim()==='苏晚棠');
 assert.equal(suCard.querySelector('[data-heroine-realm]').hidden,true);
 mockChats.A.stat_data.苏晚棠={是否在场:true,好感度:35,关系阶段:'熟悉',NSFW:false,当前境界:'炼气二层',灵根:'先天沧溟水脉'};
 mockChats.A.stat_data.主角.修行={境界:'筑基初期',灵气感应:68,灵根资质:'水木双灵根',体质:'寒潭灵体',功法与秘术:['太微引气篇','松溪吐风桩'],法器与灵物:['镇风铎残片'],修行状态:'神魂微损'};
 mockChats.A.stat_data.剧情.当前nsfw=true;
 statusRoot.dataset.intimateScene='true';
 mw.dispatchEvent(new mw.CustomEvent('jy-aura-dlc-changed',{detail:{chatId:'A',messageId:3}}));
 await settle();
 assert.equal(suCard.querySelector('[data-heroine-realm]').hidden,false);
 assert.equal(suCard.querySelector('[data-heroine-realm]').textContent,'炼气二层');
 assert.equal(suCard.querySelector('[data-heroine-realm]').title,'灵根：先天沧溟水脉');
 assert.equal(md.querySelector('[data-cultivation-root]').textContent,'水木双灵根');
 assert.equal(md.querySelector('[data-cultivation-physique]').textContent,'寒潭灵体');
 assert.equal(md.querySelector('[data-cultivation-arts]').textContent,'太微引气篇、松溪吐风桩');
 assert.equal(md.querySelector('[data-cultivation-artifacts]').textContent,'镇风铎残片');
 assert.equal(md.querySelector('[data-cultivation-state]').dataset.stateAlert,'true');
 assert.equal(md.querySelector('[data-cultivation-qi-fill]').style.getPropertyValue('--qi'),'68');
 md.querySelector('[data-action="open-map"]').click();
 const ovRoot=md.getElementById('jy-status-overlay-root');
 assert.equal(ovRoot.dataset.dlcActive,'true');
 assert.equal(ovRoot.dataset.intimateScene,'true');
 mw.dispatchEvent(new mw.CustomEvent('jy-aura-dlc-changed',{detail:{chatId:'A',messageId:2}}));
 await settle();
 assert.equal(ovRoot.dataset.dlcActive,'true','旧楼层刷新不覆盖当前弹窗的皮肤');
 assert.equal(ovRoot.dataset.intimateScene,'true');
 md.querySelector('[data-action="close-map"]').click();
 statusRoot.dataset.intimateScene='false';
 mockChats.A.stat_data.剧情.当前nsfw=false;
 assert.equal(rumorOption.hidden,false);
 assert.match(forumFeed.textContent,/山顶青光/);
 assert.equal(history.contentDocument.querySelector('[data-aura-badge]').hidden,true);

 // An already-enabled worldbook from the previous build must be gated even when the open chat is off.
 mockBook.find(entry=>entry.name===dlcNames[0]).content='旧版未门控正文';
 mockBook.push(...retiredDlcNames.map(name=>({name,enabled:true,content:'上一版拆出的条目'})));
 mockChats.B.stat_data.剧情.灵气复苏.已开启=false;
 chatId='B';
 await onChatChanged();
 assert.equal(bookWrites,2);
 assert.ok(mockBook.every(entry=>!retiredDlcNames.includes(entry.name)));
 assert.equal(render(mockBook.find(entry=>entry.name===dlcNames[0]).content).trim(),'');
 assert.equal(mockChats.A.stat_data.剧情.灵气复苏.已开启,true);
 assert.equal(mockChats.B.stat_data.剧情.灵气复苏.已开启,false);

 delete mockChats.B.stat_data.剧情.灵气复苏;
 mockChats.B.stat_data.世界.日期='2021/09/01';
 await onChatChanged();
 const seniorSteps=[...mp.querySelectorAll('[data-dlc-step]')].map(el=>el.textContent);
 assert.deepEqual(seniorSteps,['微兆 31d','初涌 83d','破禁 167d','秘序 278d','出山 279d+']);
 mockChats.B.stat_data.世界.日期='2022/07/05';
 delete mockChats.B.stat_data.云清晏;
 await onChatChanged();
 toggle();
 await settle();
 dismissSeal();
 const postGradSteps=[...mp.querySelectorAll('[data-dlc-step]')].map(el=>el.textContent);
 assert.deepEqual(postGradSteps,['微兆 10d','初涌 27d','破禁 54d','秘序 90d','出山 91d+']);
 const paceSel=mp.querySelector('[data-role="dlc-pace"]');
 assert.equal(paceSel.value,'慢热');
 paceSel.value='极速';
 paceSel.dispatchEvent(new mw.Event('change',{bubbles:true}));
 await settle();
 assert.equal(mockChats.B.stat_data.剧情.灵气复苏.节奏,'极速');
 assert.deepEqual([...mp.querySelectorAll('[data-dlc-step]')].map(el=>el.textContent),['微兆 1d','初涌 3d','破禁 7d','秘序 11d','出山 12d+']);
 assert.equal(mockChats.B.stat_data.剧情.灵气复苏.开启日期,'2022-07-05');
 assert.equal(mockChats.B.stat_data.云清晏.所在位置,'待剧情安排相遇');
 assert.match(mockChats.B.stat_data.云清晏.当前上装,/长衫/);

 assert.equal(mp.querySelector('[data-codex-list=immortal] details').open,false);
 toggle(); await settle(); dismissSeal();
 mockChats.B.stat_data.世界.日期='2022/07/15';
 await onChatChanged();
 paceSel.value='紧凑';
 paceSel.dispatchEvent(new mw.Event('change',{bubbles:true}));
 await settle();
 toggle(); await settle(); dismissSeal();
 assert.equal(mockChats.B.stat_data.剧情.灵气复苏.节奏,'紧凑');
 assert.equal(mockChats.B.stat_data.剧情.灵气复苏.开启日期,'2022-07-05');
 assert.equal(mockChats.B.stat_data.剧情.灵气复苏.阶段,'龙眼破禁期');
 mockChats.B.stat_data.世界.当前校区='香港大学';
 await onChatChanged();
 assert.equal(mp.querySelector('[data-action=dlc-toggle]').disabled,true);
 assert.equal(paceSel.disabled,true);
 assert.equal(mp.dataset.dlcActive,'false');
 // 港美股面板与正文共用楼层钱包，禁用网络时也能从已知收盘价启动。
 {
   const tape=vm.createContext({});
   vm.runInContext(read('脚本/港股.js')+'\n'+read('脚本/历史行情.js'),tape);
   const afternoon={日期:'2024/09/03',时间段:'午后'};
   const night={...afternoon,时间段:'夜晚'};
   assert.equal(tape.hkCutoff(afternoon,false),'2024-09-02');
   assert.equal(tape.hkCutoff({...night,日期:'2024/9/3'},false),'2024-09-03');
   assert.equal(tape.hkCutoff(night,false),'2024-09-03');
   assert.equal(tape.hkCutoff(night,true),'2024-09-02');
   const cache=new Map();
   const host={AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},
     fetch:async()=>({ok:true,json:()=>({data:{hk00700:{day:[['2024-09-02','380','377.80'],['2024-09-03','375','371']]}}})})};
   assert.equal((await tape.hkHistory(host,'00700','2024-09-03')).rows.at(-1)[1],371);
   host.fetch=async()=>{throw Error('offline')};
   const cached=await tape.hkHistory(host,'00700','2024-09-02');
   assert.equal(cached.online,true);
   assert.equal(cached.source,'本地缓存');
   assert.equal(cached.rows.at(-1)[1],377.8);
   const forcedOffline=await tape.hkHistory(host,'00700','2024-09-02',null,'auto',undefined,true);
   assert.equal(forcedOffline.online,false);
   assert.equal(forcedOffline.rows.at(-1)[1],377.8);
   assert.equal((await tape.hkHistory(host,'00700','2024-08-01')).rows.length,0);
   const div=vm.createContext({});
   vm.runInContext(['三币折算','港股','股息'].map(k=>read('脚本/'+k+'.js')).join('\n'),div);
   const investor={钱包:{美元:5000,人民币:0,港币:0},投资:div.hkAccount()};
   const trade=(操作,股数,date)=>div.hkSettle(investor,[{操作,代码:'SCHD',股数,价格:10}],date);
   trade('买入',100,'2024-09-24');
   trade('买入',50,'2024-09-25');
   const closed=structuredClone(investor);
   div.hkSettle(closed,[{操作:'卖出',代码:'SCHD',股数:150,价格:10}],'2024-09-26');
   host.fetch=async url=>({ok:true,json:()=>url.includes('dolthub')?
     {rows:[{act_symbol:'SCHD',ex_date:'2024-09-25',amount:'0.75450'}]}:
     {data:{history:[{dt:'2024-09-25',amt:'$0.2515',pay:'2024-09-30'}]}}});
   const beforePay=await div.dividendPlan(host,investor.投资,'2024-09-25');
   assert.equal(beforePay.due.length,0);
   assert.equal(beforePay.waiting[0].qty,100);
   host.fetch=async()=>{throw Error('offline')};
   const plan=await div.dividendPlan(host,closed.投资,'2024-09-30');
   assert.equal(plan.due.length,1);
   assert.equal(plan.due[0].amount,0.7545);
   const prices=new Map([['SCHD',['2024-09-27',10]]]);
   for(const p of [investor,closed]){
     p.投资.股息.再投=true;
     p.投资.股息.税率={美元:10};
     assert.equal(div.applyDividends(p,plan,'2024-09-30',prices),1);
     assert.equal(div.applyDividends(p,plan,'2024-09-30',prices),0);
     assert.equal(p.投资.总盈亏,529.62);
     assert.equal((await div.dividendPlan(host,p.投资,'2024-10-01')).due.length,0);
   }
   assert.equal(closed.钱包.美元,5067.90);
   assert.equal(closed.投资.持仓.SCHD,undefined);
   assert.equal(investor.投资.持仓.SCHD.股数,156);
   assert.equal(investor.钱包.美元,3507.90);
   assert.equal(investor.投资.股息.到账['SCHD@2024-09-25'].再投,6);
   const schd={钱包:{美元:2000,港币:0,人民币:0},投资:div.hkAccount()};
   div.hkSettle(schd,[{操作:'买入',代码:'SCHD',股数:20,价格:83.50}],'2024-09-05');
   div.hkSettle(schd,[],'2024-10-11');
   assert.equal(schd.投资.持仓.SCHD.股数,20);
   schd.投资.持仓.SCHD.报价日='2024-10-11';
   schd.投资.持仓.SCHD.现价=28.54;
   for(let i=0;i<2;i++) div.hkSettle(schd,[],'2024-10-14');
   assert.equal(schd.投资.持仓.SCHD.股数,60);
   assert.equal(schd.投资.持仓.SCHD.平均买入价,1670/60);
   assert.equal(schd.投资.浮盈,330.72);
   assert.equal(schd.钱包.美元,330);
   assert.equal(schd.投资.股息.持股.SCHD['2024-09-05'],20);
   assert.equal(schd.投资.股息.持股.SCHD['2024-10-11'],60);
   host.fetch=async()=>({ok:true,json:()=>({data:[{t:'2024-10-10',c:28.30},{t:'2024-10-11',c:28.54}]})});
   const cross=await tape.hkHistory(host,'SCHD','2024-10-11',null,'analysis');
   assert.equal(cross.rows.at(-2)[1],84.9);
   assert.equal(cross.rows.at(-1)[1],28.54);
   const oldSplit=structuredClone(schd.投资);
   oldSplit.股息.SCHD拆股=true;
   delete oldSplit.股息.拆并;
   assert.equal(div.applySplits(oldSplit,'2024-10-15'),false);
   const splitStore=new Map();
   const splitHost={...host,localStorage:{getItem:k=>splitStore.get(k),setItem:(k,v)=>splitStore.set(k,v)},
     fetch:async()=>({ok:true,json:()=>({query_execution_status:'Success',rows:[
       {act_symbol:'NVDA',ex_date:'2024-06-10',to_factor:'10',for_factor:'1'},
       {act_symbol:'NVDA',ex_date:'2021-07-20',to_factor:'4',for_factor:'1'},
       {act_symbol:'SQQQ',ex_date:'2024-11-07',to_factor:'1',for_factor:'5'}]})})};
   await tape.loadSplitCalendar(splitHost,['NVDA','SQQQ']);
   const multi={钱包:{港币:0,人民币:0,美元:10000},投资:div.hkAccount()};
   div.hkSettle(multi,[{操作:'买入',代码:'NVDA',股数:2,价格:400},{操作:'买入',代码:'SQQQ',股数:7,价格:10}],'2021-01-01');
   assert.equal(div.applySplits(multi.投资,'2024-11-07',splitHost),true);
   assert.equal(multi.投资.持仓.NVDA.股数,80);
   assert.equal(multi.投资.持仓.NVDA.平均买入价,10);
   assert.equal(multi.投资.持仓.SQQQ.股数,7);
   assert.equal(div.applySplits(multi.投资,'2024-11-08',splitHost),true);
   assert.equal(div.applySplits(multi.投资,'2024-11-08',splitHost),false);
   assert.equal(multi.投资.持仓.SQQQ.股数,1.4);
   assert.equal(multi.投资.持仓.SQQQ.平均买入价,50);
   div.hkSettle(multi,[{操作:'卖出',代码:'SQQQ',股数:1.4,价格:50}],'2024-11-08');
   assert.equal(multi.钱包.美元,9200);
   assert.equal(multi.投资.已实现,0);
   const manual={钱包:{港币:1000,人民币:0,美元:0},投资:div.hkAccount()};
   div.hkSettle(manual,[{操作:'买入',代码:'00700',股数:3,价格:100}],'2024-01-01');
   const action={k:'00700',row:['2024-02-02',1,2]};
   assert.equal(div.applySplits(manual.投资,'2024-02-02',splitHost,action),true);
   assert.equal(div.applySplits(manual.投资,'2024-02-02',splitHost,action),false);
   assert.equal(manual.投资.持仓['00700'].股数,1.5);
   assert.equal(manual.投资.持仓['00700'].平均买入价,200);
   const previous={报价日:'2024-09-04',现价:83.5};
   host.fetch=async url=>url.includes('stockanalysis.com')?
     {ok:true,json:()=>({data:[{t:'2024-09-12',c:90},{t:'2024-09-11',c:27.517},{t:'2024-09-04',c:27.833}]})}:
     {ok:false,status:501};
   const fallback=await tape.hkHistory(host,'SCHD','2024-09-11',previous);
   assert.equal(fallback.online,true);
   assert.equal(fallback.source,'Stock Analysis');
   assert.match(fallback.errors[0],/501/);
   const routes=[];
   host.fetch=async url=>{
     routes.push(url);
     return url.includes('dolthub.com')?{ok:true,json:()=>({query_execution_status:'Success',rows:[
       {act_symbol:'QQQ',date:'2024-09-11',close:'468.62'},{act_symbol:'SPY',date:'2024-09-11',close:'554.42'}]})}:{ok:false,status:503};
   };
   const switched=await tape.hkHistory(host,'QQQ','2024-09-11');
   assert.equal(switched.source,'DoltHub');
   assert.equal(switched.rows.at(-1)[1],468.62);
   assert.equal(routes.length,5);
   assert.ok(routes.some(u=>u.includes('dolthub.com')));
   routes.length=0;
   const fixed=await tape.hkHistory(host,'QQQ','2024-09-11',null,'tencent');
   assert.equal(routes.length,3);
   assert.ok(routes.every(u=>u.includes('gtimg.cn')));
   assert.match(fixed.errors[0],/503/);
   assert.equal(fixed.source,'本地记录');
   assert.equal(fallback.rows.at(-1)[0],'2024-09-11');
   assert.equal(fallback.rows.at(-1)[1],82.55);
   host.fetch=async()=>{throw Error('offline')};
   assert.equal((await tape.hkHistory(host,'SCHD','2024-09-11')).tradable,true);
   assert.equal((await tape.hkHistory(host,'SCHD','2024-09-18')).tradable,false);
   const original=structuredClone(mockChats.B);
   const state=mockChats.B.stat_data;
   state.世界.日期='2024-09-03';
   state.世界.时间段='午后';
   state.主角.钱包={港币:78,人民币:0,美元:220};
   const researchButton=mp.querySelector('[data-research-open]');
   assert.equal(researchButton.hidden,false);
   researchButton.click();
   let lab=md.querySelector('#jy-research>div').shadowRoot;
   const press=async selector=>{lab.querySelector(selector).click();await settle()};
   await press('[data-run=enable]');
   assert.equal(lab.querySelectorAll('[data-id]').length,12);
   await press('[data-id="11"]');
   assert.match(lab.querySelector('textarea').value,/Xiaojuan Qi/);
   const dept=lab.querySelector('select');
   dept.value='1';dept.dispatchEvent(new mw.Event('change'));
   assert.equal(lab.querySelectorAll('[data-id]').length,26);
   const search=lab.querySelector('[type=search]');
   search.value='时间序列';search.dispatchEvent(new mw.Event('input'));
   assert.equal(lab.querySelectorAll('[data-id]').length,1);
   const compose=md.createElement('textarea');
   compose.id='send_textarea';compose.value='保留原文';md.body.prepend(compose);
   await press('[data-fill]');
   assert.match(compose.value,/^保留原文[\s\S]*Guodong Li[\s\S]*本科研究/);
   compose.remove();
   researchButton.click();
   lab=md.querySelector('#jy-research>div').shadowRoot;
   const dept2=lab.querySelector('select');
   dept2.value='2';dept2.dispatchEvent(new mw.Event('change'));
   assert.equal(lab.querySelectorAll('[data-id]').length,4);
   await press('[data-page=realms]');
   assert.equal(lab.querySelectorAll('.jy-rd-realm-item').length,9);
   assert.equal(lab.querySelector('.jy-rd-realm-item[data-state="current"] b').textContent,'无名之辈');
   await press('[data-page=progress]');
   assert.match(lab.textContent,/本科自由探索阶段/);
   lab.querySelector('[name=科研能力]').value='40';
   lab.querySelector('[name=引用数]').value='18';
   lab.querySelector('[name=研究方向]').value='计算成像';
   lab.querySelector('[name=当前课题]').value='雨夜弱光重建';
   const journal='IEEE Transactions on Image Processing 2025｜Reconstructing Rain';
   const conference='CVPR 2026｜Light in Motion';
   lab.querySelector('[name=SCI]').value=journal+'\n'+journal;
   await press('[type=submit]');
   assert.equal(mockChats.B.stat_data.主角.科研.SCI,journal);
   assert.equal(mockChats.B.stat_data.主角.科研.引用数,18);
   assert.equal(mockChats.B.stat_data.主角.科研.研究方向,'计算成像');
   assert.equal(mockChats.B.stat_data.主角.科研.当前课题,'雨夜弱光重建');
   assert.equal(lab.querySelector('.jy-acad-card').dataset.acadTier,'2');
   assert.equal(lab.querySelector('.jy-cite cite').textContent,'IEEE Transactions on Image Processing 2025');
   assert.match(lab.textContent,/已满足申请条件/);
   const paper=structuredClone(mockChats.B.stat_data);
   Object.assign(paper.主角.科研,{顶会:conference,SCI:"Optica 2026｜New Paper",博士进度:20,引用数:5,研究方向:'',当前课题:'',导师:'测试导师'});
   callbackBox.pace({stat_data:paper},mockChats.B);
   assert.equal(paper.主角.科研.引用数,18);
   assert.equal(paper.主角.科研.研究方向,'计算成像');
   assert.equal(paper.主角.科研.当前课题,'雨夜弱光重建');
   const legacyLab=structuredClone(paper);
   legacyLab.主角.科研={已开启:true,项目:{P1:{阶段:'已发表'},P2:{阶段:'已录用'}},指令:[]};
   const migrated=schemaBox.schema.parse(legacyLab).主角.科研;
   assert.equal(migrated.其他论文,1);
   assert.equal(migrated.项目,undefined);
   assert.equal(migrated.博士进度,0);
   assert.equal(migrated.引用数,0);
   assert.equal(migrated.研究方向,'');
   const record=schemaBox.schema.parse(paper).主角.科研;
   assert.equal(record.SCI,journal+'\nOptica 2026｜New Paper');
   assert.equal(record.顶会,conference);
   assert.equal(record.引用数,18);
   assert.equal(record.研究方向,'计算成像');
   legacyLab.主角.科研={已开启:true,SCI:3,顶会:0};
   const migratedCount=schemaBox.schema.parse(legacyLab).主角.科研;
   assert.equal(migratedCount.SCI,'旧档待补录 × 3');
   assert.equal(migratedCount.顶会,'');
   assert.equal(record.博士进度,20);
   assert.equal(record.导师,undefined);
   const snap=render(snapshotTpl,{stat_data:paper});
   assert.match(snap,/当前境界/);
   assert.match(snap,/博士进度/);
   assert.match(snap,/计算成像/);
   assert.match(snap,/Reconstructing Rain/);
   assert.match(snap,/Light in Motion/);
   assert.doesNotMatch(snap,/测试导师|Guodong Li/);
   // Issue #19 科研能力硬约束回归：禁止直改刷满、同日与滚动30日上限、来源封顶、成果去重、跨月RP一致性、旧档兼容。
   {
     const mk=(date,ability,records)=>({世界:{当前校区:'香港大学',日期:date},主角:{科研:{已开启:true,科研能力:ability,...(records?{能力记录:records}:{})}}});
     // 1. 直接把能力从 0 写成 100 且无有效事件 → 保持 0，并初始化空能力记录。
     const old0=mk('2025/07/01',0);
     const cheat=structuredClone(old0);
     cheat.主角.科研.科研能力=100;
     callbackBox.pace({stat_data:cheat},{stat_data:old0});
     assert.equal(cheat.主角.科研.科研能力,0);
     assert.deepEqual(JSON.parse(JSON.stringify(cheat.主角.科研.能力记录)),[]);
     // 2. 同日多轮做实验不超当日上限，且同一成果改写标点/跨月重复汇报不加分。
     const day1a=structuredClone(cheat);
     day1a.主角.科研.能力事件=[{标识:'PyTorch/入门练习',类型:'基础训练',摘要:'跑通线性回归',建议增量:6}];
     callbackBox.pace({stat_data:day1a},{stat_data:cheat});
     assert.equal(day1a.主角.科研.科研能力,3);
     assert.equal(day1a.主角.科研.能力事件,undefined);
     const day1b=structuredClone(day1a);
     day1b.主角.科研.能力事件=[{标识:'NumPy/矩阵练习',类型:'基础训练',建议增量:3}];
     callbackBox.pace({stat_data:day1b},{stat_data:day1a});
     assert.equal(day1b.主角.科研.科研能力,3);
     const nextMonthDup=structuredClone(day1b);
     nextMonthDup.世界.日期='2025/08/15';
     nextMonthDup.主角.科研.能力事件=[{标识:'PyTorch 入门练习！',类型:'基础训练',建议增量:3}];
     callbackBox.pace({stat_data:nextMonthDup},{stat_data:day1b});
     assert.equal(nextMonthDup.主角.科研.科研能力,3);
     // 3. 能力 30 且过去 29 天已加 3 点，当日完成消融实验即使建议 +6 也只能加 1 点；次日跨月仍受 30 日滚动额度限制。
     const rollBase=mk('2025/07/31',30,[
       {标识:'旧成果A',日期:'2025-07-05',类型:'独立复现',增量:2},
       {标识:'旧成果B',日期:'2025-07-20',类型:'实验消融',增量:1},
     ]);
     const rollTry=structuredClone(rollBase);
     rollTry.主角.科研.能力事件=[{标识:'新消融实验1',类型:'实验消融',摘要:'补做关键消融',建议增量:6}];
     callbackBox.pace({stat_data:rollTry},{stat_data:rollBase});
     assert.equal(rollTry.主角.科研.科研能力,31);
     const rollNextMonth=structuredClone(rollTry);
     rollNextMonth.世界.日期='2025/08/01';
     rollNextMonth.主角.科研.能力事件=[{标识:'新消融实验2',类型:'实验消融',建议增量:2}];
     callbackBox.pace({stat_data:rollNextMonth},{stat_data:rollTry});
     assert.equal(rollNextMonth.主角.科研.科研能力,31);
     // 4. 来源封顶：能力 27 独立复现最多 +1 到 28；能力 90 基础训练 +0。
     const cap27Base=mk('2025/09/01',27,[]);
     const cap27Next=structuredClone(cap27Base);
     cap27Next.主角.科研.能力事件=[{标识:'复现顶会代码',类型:'独立复现',建议增量:3}];
     callbackBox.pace({stat_data:cap27Next},{stat_data:cap27Base});
     assert.equal(cap27Next.主角.科研.科研能力,28);
     const cap90Base=mk('2025/09/01',90,[]);
     const cap90Next=structuredClone(cap90Base);
     cap90Next.主角.科研.能力事件=[{标识:'重学PyTorch',类型:'基础训练',建议增量:3}];
     callbackBox.pace({stat_data:cap90Next},{stat_data:cap90Base});
     assert.equal(cap90Next.主角.科研.科研能力,90);
     // 5. 跨月 RP 一致性：3 项带日期成果「逐日 3 轮」与「一次跳过暑假」结果完全一致；纯跳时间不加点。
     const summerEvents=[
       {标识:'暑研/复现基线A',类型:'独立复现',日期:'2025-07-05',建议增量:3},
       {标识:'暑研/复现基线B',类型:'独立复现',日期:'2025-08-10',建议增量:3},
       {标识:'暑研/提出新方法',类型:'方法创新',日期:'2025-09-02',建议增量:4},
     ];
     let stepState=mk('2025/07/01',20,[]);
     for(const ev of summerEvents){
       const nextStep=structuredClone(stepState);
       nextStep.世界.日期=ev.日期.replaceAll('-','/');
       nextStep.主角.科研.能力事件=[ev];
       callbackBox.pace({stat_data:nextStep},{stat_data:stepState});
       stepState=nextStep;
     }
     const skipBase=mk('2025/07/01',20,[]);
     const skipNext=structuredClone(skipBase);
     skipNext.世界.日期='2025/09/02';
     skipNext.主角.科研.能力事件=summerEvents;
     callbackBox.pace({stat_data:skipNext},{stat_data:skipBase});
     assert.equal(skipNext.主角.科研.科研能力,stepState.主角.科研.科研能力);
     assert.deepEqual(JSON.parse(JSON.stringify(skipNext.主角.科研.能力记录)),JSON.parse(JSON.stringify(stepState.主角.科研.能力记录)));
     const pureJump=structuredClone(skipBase);
     pureJump.世界.日期='2025/09/02';
     callbackBox.pace({stat_data:pureJump},{stat_data:skipBase});
     assert.equal(pureJump.主角.科研.科研能力,20);
     // 6. 旧档无能力记录保留原能力，且快照仅暴露精简最近结算、不暴露能力事件。
     const snapWithRec=render(snapshotTpl,{stat_data:stepState});
     assert.match(snapWithRec,/最近结算/);
     assert.match(snapWithRec,/暑研\/提出新方法/);
     assert.doesNotMatch(snapWithRec,/能力事件|能力记录/);
   }
   await press('[data-run=pause]');
   assert.equal(mockChats.B.stat_data.主角.科研.已开启,false);
   assert.doesNotMatch(render(snapshotTpl,mockChats.B),/博士进度/);
   await press('[data-close]');
   const launch=mp.querySelector('[data-stock-open]');
   assert.equal(launch.hidden,false);
   mw.fetch=async()=>{throw Error('offline')};
   launch.click();
   const desk=md.querySelector('#jy-invest>div').shadowRoot;
   const tap=async selector=>{desk.querySelector(selector).click();await settle()};
   await tap('[data-do=enable]');
   assert.match(desk.querySelector('.results').textContent,/连接失败/);
   const chooseFeed=(currency,value)=>{
     const select=desk.querySelector('[data-feed="'+currency+'"]');
     select.value=value;
     select.dispatchEvent(new mw.Event('change',{bubbles:true}));
   };
   chooseFeed('港币','analysis');
   const hits=[];
   mw.fetch=async url=>{hits.push(url);return {ok:false,status:503}};
   await tap('[data-do=single]');
   assert.equal(hits.length,1);
   assert.match(hits[0],/HKG-0700/);
   assert.match(desk.querySelector('.results').textContent,/Stock Analysis · HTTP 503/);
   chooseFeed('港币','auto');
   mw.fetch=async url=>url.includes('stockanalysis.com')?
     {ok:true,json:()=>({data:[{t:'2024-09-02',c:377.80}]})}:{ok:false,status:503};
   await tap('[data-do=single]');
   assert.match(desk.querySelector('.results').textContent,/Stock Analysis/);
   assert.doesNotMatch(desk.querySelector('.results').textContent,/503|腾讯|东方财富/);
   assert.equal(desk.querySelector('.results').closest('details').open,false);
   assert.match(desk.querySelector('.results').closest('details').textContent,/全部正常/);
   desk.querySelector('[data-tax="美元"]').value='15';
   desk.querySelector('[data-drip]').checked=true;
   await tap('[data-do=income]');
   assert.equal(mockChats.B.stat_data.主角.投资.股息.税率.美元,15);
   assert.equal(mockChats.B.stat_data.主角.投资.股息.再投,true);
   const watchBefore=JSON.stringify(mockChats.B.stat_data.主角);
   await tap('[data-edit="00700"]');
   desk.querySelector('[data-alias]').value='测试自选';
   await tap('[data-watch] button[type=submit]');
   assert.match(desk.querySelector('.watch [data-stock="00700"]').textContent,/测试自选/);
   await tap('[data-edit="00700"]');
   desk.querySelector('[data-code]').value='09988';
   await tap('[data-watch] button[type=submit]');
   assert.match(desk.querySelector('[data-watch] [role=alert]').textContent,/已在/);
   desk.querySelector('[data-code]').value='01234';
   await tap('[data-watch] button[type=submit]');
   assert.equal(desk.querySelector('[data-edit="00700"]'),null);
   await tap('[data-remove="01234"]');
   await tap('[data-add]');
   desk.querySelector('[data-code]').value='700';
   await tap('[data-watch] button[type=submit]');
   assert.ok(desk.querySelector('[data-remove="00700"]'));
   assert.equal(JSON.stringify(mockChats.B.stat_data.主角),watchBefore);
   const initialInvestment=JSON.stringify(mockChats.B.stat_data.主角.投资);
   assert.doesNotMatch(initialInvestment,/行情|AAPL|00700/);
   mw.fetch=async url=>({ok:true,json:()=>({data:url.includes('usSPY.AM,')?{'usSPY.AM':{day:[['2024-08-30','10','11']],qt:{'usSPY.AM':['','标普 ETF']}}}:{}})});
   desk.querySelector('[data-lookup] input').value='spy';
   await tap('[data-lookup] button');
   assert.equal(JSON.stringify(mockChats.B.stat_data.主角.投资),initialInvestment);
   await tap('[data-do=buy]');
   assert.equal(mockChats.B.stat_data.主角.投资.持仓.SPY.名称,'标普 ETF');
   assert.match(desk.querySelector('.hero').textContent,/0.00%/);
   assert.match(desk.textContent,/浮动 .*0.00%/);
   await tap('[data-do=sell]');
   assert.equal(mockChats.B.stat_data.主角.投资.持仓.SPY,undefined);
   await tap('[data-stock=AAPL]');
   await tap('[data-do=buy]');
   const beforeRemove=JSON.stringify(mockChats.B.stat_data.主角);
   await tap('[data-remove="AAPL"]');
   assert.equal(desk.querySelector('[data-edit="AAPL"]'),null);
   assert.ok(desk.querySelector('[data-stock="AAPL"]'));
   assert.equal(JSON.stringify(mockChats.B.stat_data.主角),beforeRemove);
   const prev=mockChats.B.stat_data;
   assert.equal(prev.主角.钱包.美元,0);
   assert.equal(prev.主角.钱包.港币,7.8);
   assert.equal(prev.主角.总资产,'7.80 HKD, 229.00 USD, 0.00 CNY');
   assert.equal(prev.主角.投资.持仓.AAPL.平均买入价,229);
   assert.ok(!('成本' in prev.主角.投资.持仓.AAPL));
   const oldBasis=structuredClone(prev);
   oldBasis.主角.投资.持仓.AAPL={股数:3,成本:100,平均买入价:33.3333};
   const migratedPosition=schemaBox.schema.parse(oldBasis).主角.投资.持仓.AAPL;
   assert.equal(migratedPosition.平均买入价,100/3);
   assert.ok(!('成本' in migratedPosition));
   assert.equal(prev.主角.投资.市值,1786.2);
   assert.equal(schemaBox.schema.parse(prev).主角.投资.最近成交[0].代码,'AAPL');
   await tap('[data-do=buy]');
   assert.match(desk.querySelector('output').textContent,/不足/);
   assert.equal(mockChats.B.stat_data.主角.投资.最近成交.length,3);
   await tap('[data-do=close]');
   const after=structuredClone(prev);
   after.主角.投资.指令=[{操作:'报价',代码:'AAPL',价格:240}];
   after.主角.总资产='999999 HKD';
   after.主角.资产={现金:999999,投资:999999,总资产:999999};
   callbackBox.pace({stat_data:after},{stat_data:prev});
   assert.equal(after.主角.投资.浮盈,85.8);
   assert.equal(after.主角.投资.指令.length,0);
   assert.equal(after.主角.资产,undefined);
   assert.equal(after.主角.总资产,'7.80 HKD, 240.00 USD, 0.00 CNY');
   const sold=structuredClone(after);
   sold.主角.投资.指令=[{操作:'卖出',代码:'AAPL',股数:1,价格:240},{操作:'支付',币种:'港币',金额:15.6}];
   callbackBox.pace({stat_data:sold},{stat_data:after});
   assert.equal(sold.主角.投资.已实现,85.8);
   const perf=vm.createContext({});
   vm.runInContext(read('脚本/三币折算.js'),perf);
   assert.equal(perf.returnRate(85.8,perf.performanceBasis(sold.主角.投资).total),'+4.58%');
   assert.equal(sold.主角.投资.卖出汇总.AAPL.本金,229);
   assert.equal(sold.主角.投资.卖出汇总.SPY.本金,11);
   assert.equal(schemaBox.schema.parse(sold).主角.投资.卖出汇总.AAPL.盈亏,11);
   assert.equal(perf.returnRate(-10,100),'-10.00%');
   assert.equal(perf.returnRate(0,0),'—');
   assert.equal(perf.performanceBasis({持仓:{},已实现:10,最近成交:[]}).total,null);
   assert.equal(sold.主角.投资.市值,0);
   assert.equal(sold.主角.钱包.美元,239);
   assert.equal(sold.主角.钱包.港币,0);
   const partial=structuredClone(sold);
   partial.主角.投资.指令=[{操作:'买入',代码:'00700',股数:3,价格:380},{操作:'卖出',代码:'00700',股数:1,价格:385}];
   callbackBox.pace({stat_data:partial},{stat_data:sold});
   assert.equal(partial.主角.投资.持仓['00700'].平均买入价,380);
   assert.ok(!('成本' in partial.主角.投资.持仓['00700']));
   assert.equal(partial.主角.投资.总盈亏,100.8);
   const costs=perf.performanceBasis(partial.主角.投资);
   assert.equal(costs.open,760);
   assert.equal(costs.closed,2252);
   assert.equal(perf.returnRate(100.8,costs.total),'+3.35%');
   assert.equal(costs.book['00700'].盈亏,5);
   const rejected=structuredClone(partial);
   rejected.主角.投资.指令=[{操作:'支付',币种:'美元',金额:1},{操作:'卖出',代码:'00700',股数:3,价格:385}];
   callbackBox.pace({stat_data:rejected},{stat_data:partial});
   assert.equal(rejected.主角.钱包.美元,partial.主角.钱包.美元);
   assert.equal(rejected.主角.投资.最近成交.length,5);
   const dynamic=structuredClone(sold);
   dynamic.主角.投资.指令=[{操作:'买入',代码:'2800.HK',名称:'盈富基金',股数:2,价格:20},{操作:'买入',代码:'ko',名称:'可口可乐',股数:1,价格:65}];
   callbackBox.pace({stat_data:dynamic},{stat_data:sold});
   assert.equal(dynamic.主角.投资.持仓['02800'].名称,'盈富基金');
   assert.equal(dynamic.主角.投资.持仓.KO.名称,'可口可乐');
   const legacyStock=tape.normalizePortfolio({持仓:{AAPL:{股数:1,成本:222}},行情:{AAPL:230,MSFT:416},报价日:{AAPL:'2024-08-30'}});
   assert.equal(legacyStock.持仓.AAPL.现价,230);
   assert.equal(legacyStock.持仓.AAPL.平均买入价,222);
   assert.ok(!('成本' in legacyStock.持仓.AAPL));
   const added=structuredClone(dynamic);
   added.主角.投资.指令=[{操作:'买入',代码:'02800',价格:23,股数:1}];
   callbackBox.pace({stat_data:added},{stat_data:dynamic});
   assert.equal(added.主角.投资.持仓['02800'].平均买入价,21);
   const balances=JSON.stringify(added.主角.钱包);
   added.世界.日期='2024-09-05';
   added.世界.时间段='傍晚';
   mockChats.B.stat_data=added;
   const requests=[];
   mw.fetch=async url=>{
     const symbol=url.split('param=')[1].split(',')[0];
     requests.push(symbol);
     const rows=symbol==='hk02800'?[['2024-09-05','21','22']]:symbol==='usKO.N'?[['2024-09-04','65','66'],['2024-09-05','66','90']]:[];
     return {ok:true,json:()=>({data:{[symbol]:{day:rows}}})};
   };
   mw.getLastMessageId=()=>3;
   assert.match(await closeTick(),/更新 2 只/);
   const settled=mockChats.B.stat_data.主角;
   assert.equal(settled.投资.持仓.KO.现价,66);
   assert.equal(settled.投资.持仓.KO.报价日,'2024-09-04');
   assert.equal(settled.投资.持仓['02800'].平均买入价,21);
   assert.equal(settled.投资.持仓['02800'].现价,22);
   assert.equal(settled.投资.浮盈,10.8);
   assert.equal(JSON.stringify(settled.钱包),balances);
   assert.ok(requests.every(k=>k==='hk02800'||k.startsWith('usKO.')));
   const requestCount=requests.length;
   await closeTick();
   assert.equal(requests.length,requestCount);
   assert.match(await parser.commands['jy-close'].callback(),/更新 0 只/);
   const quoteFetch=mw.fetch;
   mw.fetch=async url=>url.includes('HKG-2800/dividend')?
     {ok:true,json:()=>({data:{history:[{dt:'2024-09-04',pay:'2024-09-05',amt:'0.500 HKD'}]}})}:quoteFetch(url);
   assert.match(await parser.commands['jy-close'].callback(),/股息到账 1 笔/);
   const paid=mockChats.B.stat_data.主角;
   assert.equal(paid.投资.股息.到账['02800@2024-09-04'].净额,1.5);
   assert.equal(paid.投资.总盈亏,98.1);
   const paidBalance=JSON.stringify(paid.钱包);
   await parser.commands['jy-close'].callback();
   assert.equal(JSON.stringify(mockChats.B.stat_data.主角.钱包),paidBalance);
   mw.fetch=quoteFetch;
   const pendingClose=parser.commands['jy-close'].callback();
   mockChats.B.stat_data.世界.日期='2024-09-06';
   assert.match(await pendingClose,/取消更新/);
   mw.getLastMessageId=()=>4;
   assert.doesNotMatch(JSON.stringify(legacyStock),/MSFT|行情/);
   assert.match(rejected.主角.投资.提示,/未结算/);
   // 正文无价买入新股与混合指令：先入队待结算，由收市更新自动拉取剧情日收盘价扣款建仓。
   const unpricedBase=structuredClone(sold);
   unpricedBase.世界.日期='2024-09-05';
   unpricedBase.世界.时间段='傍晚';
   unpricedBase.主角.钱包={港币:200,人民币:0,美元:200};
   const unpricedMixed=structuredClone(unpricedBase);
   unpricedMixed.主角.投资.指令=[{操作:'支付',币种:'港币',金额:10},{操作:'买入',代码:'nvda',名称:'英伟达',股数:2}];
   callbackBox.pace({stat_data:unpricedMixed},{stat_data:unpricedBase});
   assert.equal(unpricedMixed.主角.钱包.港币,190);
   assert.equal(unpricedMixed.主角.钱包.美元,200);
   assert.equal(unpricedMixed.主角.投资.待结算.length,1);
   assert.equal(unpricedMixed.主角.投资.待结算[0].代码,'NVDA');
   assert.match(unpricedMixed.主角.投资.提示,/待自动拉取行情结算/);
   mockChats.B.stat_data=unpricedMixed;
   mw.getLastMessageId=()=>3;
   mw.fetch=async url=>{
     const symbol=url.split('param=')[1].split(',')[0];
     return {ok:true,json:()=>({data:symbol==='usNVDA.OQ'?{'usNVDA.OQ':{day:[['2024-09-04','108','106.21']],qt:{'usNVDA.OQ':['','英伟达']}}}:{}})};
   };
   assert.match(await closeTick(),/已自动结算 1 笔交易/);
   assert.equal(mockChats.B.stat_data.主角.投资.待结算,undefined);
   assert.equal(mockChats.B.stat_data.主角.投资.持仓.NVDA.股数,2);
   assert.equal(mockChats.B.stat_data.主角.投资.持仓.NVDA.平均买入价,106.21);
   assert.equal(mockChats.B.stat_data.主角.投资.持仓.NVDA.现价,106.21);
   assert.equal(mockChats.B.stat_data.主角.投资.持仓.NVDA.报价日,'2024-09-04');
   assert.equal(mockChats.B.stat_data.主角.钱包.美元,0);
   assert.ok(mockChats.B.stat_data.主角.钱包.港币 < 190);
   assert.equal(mockChats.B.stat_data.主角.总资产,mockChats.B.stat_data.主角.钱包.港币.toFixed(2)+' HKD, 212.42 USD, 0.00 CNY');
   assert.match(mockChats.B.stat_data.主角.投资.提示,/已按行情自动结算.*英伟达/);
   const jiyangWalletState={世界:{当前校区:'暨阳中学'},主角:{钱包:{人民币:500}}};
   callbackBox.pace({stat_data:jiyangWalletState},{stat_data:structuredClone(jiyangWalletState)});
   assert.equal(jiyangWalletState.主角.总资产,'500.00 CNY');
   // 同轮直接扣钱包（日常消费）+ 投资指令无价买股，互不覆盖。
   const dailyAndStockBase=structuredClone(unpricedBase);
   dailyAndStockBase.主角.钱包={港币:200,人民币:0,美元:200};
   const dailyAndStock=structuredClone(dailyAndStockBase);
   dailyAndStock.主角.钱包.港币=151;
   dailyAndStock.主角.投资.指令=[{操作:'买入',代码:'NVDA',名称:'英伟达',股数:1}];
   callbackBox.pace({stat_data:dailyAndStock},{stat_data:dailyAndStockBase});
   assert.equal(dailyAndStock.主角.钱包.港币,151);
   assert.equal(dailyAndStock.主角.投资.待结算.length,1);
   assert.equal(dailyAndStock.主角.投资.待结算[0].代码,'NVDA');
   // 离线且无缓存的未知代码：保留待结算，不丢单；联网后若现金不足则清空待结算并提示原因。
   const offlineBase=structuredClone(mockChats.B.stat_data);
   offlineBase.主角.钱包={港币:500,人民币:0,美元:200};
   const offlineBuy=structuredClone(offlineBase);
   offlineBuy.主角.投资.指令=[{操作:'买入',代码:'QQQ',名称:'纳指100ETF',股数:1}];
   callbackBox.pace({stat_data:offlineBuy},{stat_data:offlineBase});
   assert.equal(offlineBuy.主角.投资.待结算.length,1);
   mockChats.B.stat_data=offlineBuy;
   mw.localStorage.setItem('jy:prices:v2:QQQ',JSON.stringify([['2024-08-26',450]]));
   mw.fetch=async()=>{throw Error('offline')};
   assert.match(await closeTick(),/待获取行情结算：QQQ/);
   assert.equal(mockChats.B.stat_data.主角.投资.待结算.length,1);
   mw.fetch=async url=>{
     const symbol=url.split('param=')[1].split(',')[0];
     return {ok:true,json:()=>({data:symbol==='usQQQ.OQ'?{'usQQQ.OQ':{day:[['2024-09-04','460','462.50']],qt:{'usQQQ.OQ':['','纳指100ETF']}}}:{}})};
   };
   assert.match(await parser.commands['jy-close'].callback(),/待结算未成交：三币现金不足/);
   assert.equal(mockChats.B.stat_data.主角.投资.待结算,undefined);
   assert.doesNotMatch(read('脚本/港股页面.js'),/h\.成本/);
   // 缓存快返：已核实目标交易日的行情在自动模式零网络直返，force=true 才重新联网；备用源并行竞速命中可用源。
   let fastHits=0;
   mw.fetch=async url=>{
     fastHits++;
     return url.includes('stockanalysis.com')?{ok:true,json:()=>({data:[{t:'2024-09-04',c:462.5}]})}:{ok:false,status:503};
   };
   const cachedRes=await tape.hkHistory(mw,'QQQ','2024-09-04',null,'auto',undefined,false);
   assert.equal(fastHits,0);
   assert.equal(cachedRes.source,'本地缓存');
   assert.equal(cachedRes.online,true);
   const forcedRes=await tape.hkHistory(mw,'QQQ','2024-09-04',null,'auto',undefined,true);
   assert.ok(fastHits>0);
   assert.equal(forcedRes.source,'Stock Analysis');
   assert.equal(forcedRes.online,true);
   mw.getLastMessageId=()=>4;
   mockChats.B=original;
 }
 // 已有港大聊天重新导入书，两校开关全部重置，且未触发聊天切换。
 const campusRows=cardEntries.filter(e=>/^\[(港大|暨阳)\]/.test(e.comment)).map(e=>({name:e.comment,enabled:false}));
 mockBook.push(...campusRows);
 const oldWrites=bookWrites;
 await beforeGeneration('normal',{},true);
 assert.equal(bookWrites,oldWrites);
 await beforeGeneration('normal',{},false);
 const activeRows=prefix=>mockBook.filter(e=>e.name.startsWith(prefix)&&e.enabled).length;
 assert.equal(activeRows('[港大]'),81);
 assert.equal(activeRows('[暨阳]'),0);
 assert.match(mp.querySelector('[data-role=campus-module-hint]').textContent,/81\/81/);
 await beforeGeneration('normal',{},false);
 assert.equal(bookWrites,oldWrites+1);
 for (const e of mockBook) if (e.name.startsWith('[港大]')) e.enabled=false;
 mp.querySelector('[data-console-tab="dlc"]').click();
 await settle();
 assert.equal(activeRows('[港大]'),81);
 mockChats.B.stat_data.世界.当前校区='暨阳中学';
 await onChatChanged();
 assert.equal(activeRows('[港大]'),0);
 assert.equal(activeRows('[暨阳]'),71);
 delete mockChats.B.stat_data.世界.当前校区;
 await onChatChanged();
 // 悬浮窗关系设置：支持直接关闭与重新开启主世界书「修罗场冲突」条目，且校区同步不覆盖其开关。
 mockBook.push({name:'修罗场冲突',uid:31,enabled:true,content:'香港大学'});
 mp.querySelector('[data-console-tab="relationship"]').click();
 await settle();
 const shurabaToggle=mp.querySelector('[data-role="shuraba-enabled"]');
 assert.equal(shurabaToggle.disabled,false);
 assert.equal(shurabaToggle.checked,true);
 shurabaToggle.checked=false;
 shurabaToggle.dispatchEvent(new mw.Event('change',{bubbles:true}));
 await settle();
 assert.equal(mockBook.find(e=>e.name==='修罗场冲突').enabled,false);
 assert.match(mp.querySelector('[data-role="shuraba-status"]').textContent,/已关闭/);
 await beforeGeneration('normal',{},false);
 assert.equal(mockBook.find(e=>e.name==='修罗场冲突').enabled,false,'生成前校区同步不得重开已关闭的修罗场冲突条目');
 shurabaToggle.checked=true;
 shurabaToggle.dispatchEvent(new mw.Event('change',{bubbles:true}));
 await settle();
 assert.equal(mockBook.find(e=>e.name==='修罗场冲突').enabled,true);
 assert.match(mp.querySelector('[data-role="shuraba-status"]').textContent,/已开启/);
 const launcher=mp.querySelector('[data-role="drag-handle"]');
 Object.defineProperties(mp,{
   offsetWidth:{get:()=>mp.dataset.dock ? 26 : mp.dataset.collapsed==='true' ? 64 : 364},
   offsetHeight:{get:()=>mp.dataset.collapsed==='true' ? 64 : 220},
 });
 mp.getBoundingClientRect=()=>({
   left:parseFloat(mp.style.left) || (mp.style.left==='0px' ? 0 : mw.innerWidth-mp.offsetWidth-parseFloat(mp.style.right)),
   top:parseFloat(mp.style.top) || (mw.innerHeight-mp.offsetHeight-parseFloat(mp.style.bottom)),
 });
 const pointer=(type,x,y)=>{
   const event=new mw.MouseEvent(type,{clientX:x,clientY:y,bubbles:true});
   Object.defineProperty(event,'pointerId',{value:1});
   launcher.dispatchEvent(event);
 };

 pointer('pointerdown',680,560);
 pointer('pointermove',2,580);
 pointer('pointerup',2,580);
 assert.equal(mp.dataset.dock,'left');
 assert.equal(mp.style.left,'0px');
 assert.equal(launcher.getAttribute('aria-expanded'),'false');
 launcher.dispatchEvent(new mw.MouseEvent('click',{bubbles:true,detail:1}));
 assert.equal(mp.dataset.dock,'left','拖动后产生的点击不能再次展开');

 pointer('pointerdown',12,570);
 pointer('pointerup',12,570);
 assert.equal(mp.dataset.dock,undefined);
 assert.equal(mp.style.left,'8px');
 assert.equal(launcher.getAttribute('aria-expanded'),'true');
 launcher.click();
 assert.equal(mp.dataset.dock,'left','键盘激活后恢复上次吸附边');

 pointer('pointerdown',12,570);
 pointer('pointermove',350,650);
 pointer('pointercancel',350,650);
 assert.equal(mp.dataset.dock,'left','取消拖动恢复原位置');
 pointer('pointerdown',12,570);
 pointer('pointermove',mw.innerWidth-2,735);
 pointer('pointerup',mw.innerWidth-2,735);
 assert.equal(mp.dataset.dock,'right');
 assert.equal(mp.style.right,'0px');

 Object.defineProperty(mw,'innerHeight',{value:280,configurable:true});
 mw.dispatchEvent(new mw.Event('resize'));
 assert.equal(mp.style.top,'208px','缩小视口后入口仍在屏幕内');
 mw.eval(read('脚本/多功能悬浮球.js'));
 const restoredPlayer=md.getElementById('jy-floating-music-player');
 assert.equal(restoredPlayer.dataset.dock,'right','重载后恢复收纳和原侧');
 assert.equal(restoredPlayer.style.right,'0px');
 restoredPlayer.querySelector('[data-role="drag-handle"]').click();
 assert.equal(restoredPlayer.dataset.collapsed,'false');
 assert.equal(restoredPlayer.style.right,'8px');

 restorer_check: {
  const hkuDom=new JSDOM('<!doctype html><body><textarea id="send_textarea">原有草稿</textarea><div id="hku-mount"></div></body>',{runScripts:'dangerously',url:'http://localhost:18971'});
  const hw=hkuDom.window,hd=hw.document;
  try {
    hd.getElementById('hku-mount').innerHTML=html;
    hd.querySelector('[data-campus-source]').textContent='香港大学';
    hd.querySelector('[data-start-year]').textContent='2024';
    hd.querySelector('[data-dlc-source]').textContent='{"已开启":false}';
    hw.eval(engineCode);
    assert.match(hd.getElementById('jy-status-shared-style').textContent,/\.jy-status\[data-campus="香港大学"\]/);
    assert.match(hd.querySelector('[data-campus-badge]').innerHTML,/港.*大/);
    assert.equal(hd.querySelector('[data-campus-kicker]').textContent,'香港大学 HKU '+JSON.parse(read('tavern-cards-state.json')).version+' · 当前坐标');
    assert.match(hd.querySelector('[data-idcard-cn]').textContent,/香港大學/);
    assert.equal(hd.querySelector('[data-idcard-uid]').textContent,'3036240142');
    assert.equal(hd.querySelector('[data-idcard-class-label]').textContent,'院系');
    assert.equal(hd.querySelector('[data-idcard-stamp]').textContent,'注册有效');
    assert.equal(hd.querySelectorAll('.jy-person:not([hidden])').length,10,'香港大学模式下应仅展示 10 位港大人物卡');
    assert.equal(hd.querySelector('[data-people-all-btn]').textContent,'全部角色 (10)');
    assert.equal(hd.querySelector('[data-quest-count]').textContent,'16');
    hd.querySelector('[data-tab-target="quests"]').click();
    assert.equal(hd.querySelectorAll('[data-quest-list] .jy-quest-card').length,16);
    assert.equal(hd.querySelectorAll('[data-quest-list] .jy-quest-card[data-quest-kind="night"]').length,8);
    hd.querySelector('[data-quest-filter="night"]').click();
    assert.equal(hd.querySelector('[data-quest-list]').dataset.questView,'night');
    assert.equal(hd.querySelector('[data-quest-filter="night"]').getAttribute('aria-pressed'),'true');
    hd.querySelector('[data-quest-filter="all"]').click();
    assert.equal(hd.getElementById('send_textarea').value,'原有草稿','浏览页签不应改动草稿');
    hd.querySelector('[data-quest-list] [data-action="stage-prompt"]').click();
    assert.match(hd.getElementById('send_textarea').value,/^原有草稿\n夜里沿中环至半山自动扶梯/);
    assert.equal(hd.querySelector('[data-draft-toast]').hidden,false);
    hd.querySelector('[data-action="open-map"]').click();
    assert.equal(hd.querySelectorAll('[data-hku-pin]').length,8,'港大模式应渲染 8 个可交互维港地标针');
    hd.querySelector('[data-hku-pin="钮鲁诗楼建筑Studio"]').click();
    assert.equal(hd.querySelector('[data-place="钮鲁诗楼建筑Studio"]').open,true);
    hd.querySelector('[data-place="钮鲁诗楼建筑Studio"] [data-action="stage-place-go"]').click();
    assert.equal(hd.querySelector('.jy-map-modal').dataset.open,'false');
    assert.match(hd.getElementById('send_textarea').value,/动身前往「钮鲁诗楼建筑Studio」。$/);

    // F2/F4/F6: 关系星盘、纪事时间轴、随身手机与奇遇签 + 通知书/变量条暗色规则
    assert.match(read('正则/开局设定界面.html'),/\.jy-opening-scene-thumb img[\s\S]*object-position:\s*center top[\s\S]*\/albums\/v1\/hku\/[\s\S]*scale\(1\.75\)/);
    assert.match(read('正则/开局档案通知书.html'),/data-opening-scene="\$11"[\s\S]*html\[data-jy-theme="dark"\]/);
    assert.match(read('正则/变量更新美化.html'),/html\[data-jy-theme="dark"\] \.thinking-description/);
    assert.match(read('正则/变量更新中美化.html'),/html\[data-jy-theme="dark"\] \.loading-details/);
    hd.querySelector('[data-action="open-constellation"]').click();
    assert.equal(hd.querySelector('.jy-constellation-modal').dataset.open,'true');
    assert.equal(hd.querySelectorAll('[data-star-node]').length,10,'港大星盘应包含 10 位女主节点');
    hd.querySelector('[data-star-node="梁芷澄"]').dispatchEvent(new hw.MouseEvent('click',{bubbles:true}));
    assert.match(hd.querySelector('[data-constellation-detail]').textContent,/梁芷澄/);
    hd.querySelector('[data-action="close-constellation"]').click();
    hd.querySelector('[data-action="open-timeline"]').click();
    assert.equal(hd.querySelector('.jy-timeline-modal').dataset.open,'true');
    assert.ok(hd.querySelectorAll('.jy-timeline-item').length>=1);
    hd.querySelector('[data-action="close-timeline"]').click();
    hd.querySelector('[data-action="open-phone"]').click();
    assert.equal(hd.querySelector('.jy-phone-modal').dataset.open,'true');
    assert.match(hd.querySelector('[data-phone-app]').textContent,/WhatsApp \/ IG/);
    hd.querySelector('[data-phone-tab="oracle"]').click();
    hd.querySelector('[data-action="roll-oracle"]').click();
    assert.equal(hd.querySelector('[data-action="stage-oracle"]').hidden,false);
    const beforeOracle = hd.getElementById('send_textarea').value;
    hd.querySelector('[data-action="stage-oracle"]').click();
    assert.equal(hd.querySelector('.jy-phone-modal').dataset.open,'false');
    assert.ok(hd.getElementById('send_textarea').value.length > beforeOracle.length);
  } finally {
    hw.__jyStatusEngineV1?.destroy?.();
    hw.close();
  }
 }

 // F3/F5: 暨阳矢量水墨SVG地图针 + 悬浮球零外链氛围音
 md.querySelector('[data-action="open-map"]').click();
 assert.ok(md.querySelector('.jy-jiyang-svg-atlas'),'暨阳地图应渲染矢量水墨SVG底图');
 assert.ok(md.querySelectorAll('[data-map-pin]').length>=5,'暨阳地图应提供可点击地标针');
 md.querySelector('[data-map-pin="老鹰山归元眼"]').click();
 assert.equal(md.querySelector('[data-place="老鹰山归元眼"]').open,true);
 md.querySelector('[data-action="close-map"]').click();
 assert.equal(mp.querySelectorAll('[data-ambient]').length,4,'悬浮球应提供4枚零外链氛围音胶囊');
 mp.querySelector('[data-ambient="harbour"]').click();
 assert.equal(mp.querySelector('[data-ambient="harbour"]').getAttribute('aria-pressed'),'true');
 mp.querySelector('[data-ambient="harbour"]').click();
 assert.equal(mp.querySelector('[data-ambient="harbour"]').getAttribute('aria-pressed'),'false');

 mw.__jiyangFloatingMusicPlayerV2.destroy();
 assert.equal(parser.commands['jy-close'],undefined);
 mw.__jyStatusEngineV1.destroy();
 assert.equal(md.getElementById('jy-floating-music-player'),null);
 } finally {
   mw.__jiyangFloatingMusicPlayerV2?.destroy?.();
   mw.__jyStatusEngineV1?.destroy?.();
   mw.close();
 }

 console.log('PASS: 学期边界/自定义年份、EJS分期输出、旧存档缺字段、别名配置、只读DOM交互、Bento面板、多功能灵枢控制台/古风特效/世界书注入与云清晏DLC联动全部通过。');
})().catch(e=>{console.error(e);process.exitCode=1;});

{
 const box = {};
 vm.runInNewContext(read('脚本/个人成长.js'), box);
 const prior = {技能:{摄影:'初步',粤语:'熟练'},钱包:{人民币:10,港币:100}};
 const next = {技能:{摄影:'大师',粤语:'大成',绘画:'初步'},钱包:{人民币:-5,港币:90.567}};
 box.settlePlayerGrowth(next,prior);
 box.settlePlayerGrowth(next,prior);
 assert.deepEqual(JSON.parse(JSON.stringify(next)),{技能:{摄影:'初步',粤语:'大成',绘画:'初步'},钱包:{人民币:10,港币:90.57}});
 assert.equal(prior.钱包.港币,100);
 box.settlePlayerGrowth(next,{});
 assert.deepEqual(next,{});
}

// v3.3 全链路回归测试：第一/二/三梯队（思考标签兼容、正则自愈/折叠/裁剪、正文媒介渲染、0-Token导演、桌面小游戏、世界书无order冲突）
(async () => {
 const v33Card = JSON.parse(read('青春校园物语.json'));
 const v33RegexByName = Object.fromEntries(v33Card.data.extensions.regex_scripts.map(r => [r.scriptName, r]));
 const compileRe = r => {
   const s = r.findRegex;
   if (s.startsWith('/') && s.lastIndexOf('/') > 0) {
     return new RegExp(s.slice(1, s.lastIndexOf('/')), s.slice(s.lastIndexOf('/') + 1));
   }
   return new RegExp(s, 'g');
 };

 // 1. 第一梯队：剥离围栏、未闭合补全、旧开局裁剪与思考标签兼容补丁
 const fenced = '正文。\n```xml\n<UpdateVariable>\n<JSONPatch>\n[{"op":"replace","path":"/世界/天气","value":"雨"}]\n</JSONPatch>\n</UpdateVariable>\n```';
 const unfenced = fenced.replace(compileRe(v33RegexByName['剥离变量块代码围栏']), v33RegexByName['剥离变量块代码围栏'].replaceString);
 assert.doesNotMatch(unfenced, /```xml/);
 assert.match(unfenced, /<UpdateVariable>/);

 const truncated = '正文。\n<UpdateVariable>\n<JSONPatch>\n[{"op":"replace","path":"/世界/天气","value":"雨"}]';
 const healed = truncated.replace(compileRe(v33RegexByName['补全未闭合变量更新块']), v33RegexByName['补全未闭合变量更新块'].replaceString);
 assert.match(healed, /<\/JSONPatch>\s*<\/UpdateVariable>$/);

 assert.equal(v33RegexByName['对AI裁剪旧开局设定'].minDepth, 2);
 assert.equal(v33RegexByName['对AI裁剪旧开局设定'].promptOnly, true);

 const tpBox = { globalThis: {} };
 vm.runInNewContext(read('脚本/MVU思考标签兼容.js'), tpBox);
 assert.equal(typeof tpBox.globalThis.__jyMvuThinkPatch.repair, 'function');
 const thinkMsg = '<think>如果这里引用 `<think>` 假例子 <JSONPatch>[{"op":"replace","path":"/世界/天气","value":"雪"}]</JSONPatch></think>\n正文内容。\n<UpdateVariable><JSONPatch>[{"op":"replace","path":"/世界/天气","value":"晴"}]</JSONPatch></UpdateVariable>';
 assert.equal(tpBox.globalThis.__jyMvuThinkPatch.findUpdateMarkupBlocks(thinkMsg, 'patch').length, 0, '未修复前嵌套思考标签会吞掉真实补丁');
 const rescuedCommands = [];
 tpBox.globalThis.__jyMvuThinkPatch.repair({}, rescuedCommands, thinkMsg);
 assert.equal(rescuedCommands.length, 1, '思考标签兼容补丁必须忽略反引号引用并抢救出真实 JSONPatch');
 assert.equal(rescuedCommands[0].args[1], '"晴"');

 // 2. 第二梯队：正文媒介渲染（微信/WhatsApp、校园墙、平行视角）+ 旧楼折叠 + AI裁剪深度
 assert.equal(v33RegexByName['正文手机通讯渲染'].maxDepth, 3);
 assert.equal(v33RegexByName['旧楼层通讯折叠'].minDepth, 4);
 assert.equal(v33RegexByName['对AI裁剪旧通讯与社媒'].minDepth, 4);
 assert.equal(v33RegexByName['对AI裁剪旧平行视角'].minDepth, 2);
 assert.equal(v33RegexByName['对AI裁剪旧平行视角'].promptOnly, true);

 const sampleChat = '<chat app="WhatsApp" title="梁芷澄" draft="算了还是明天说">\n@time 22:15\n梁芷澄：你返咗宿未？\n梁芷澄：[语音 4"：记紧带伞]\n我：刚出港铁站\n梁芷澄：[红包：宵夜补贴]\n@领红包 我\n@输入中\n</chat>';
 const sampleFeed = '<feed board="HKU Secrets" title="智华馆三楼今晚发生咩事" meta="3分钟前 · 薄扶林" hot="128赞 · 34评">\n1L 匿名港大生 [楼主 | 56赞]：刚才见到 Law Soc 两个大佬擦肩而过 [附图：智华馆玻璃走廊]\n17L 西环夜猫 [23赞]：回复 1L：瓜田在哪\n</feed>';
 const samplePar = '<parallel>\n@scene 傅清岚 | 22:00-22:15 | 罗便臣道主卧 | 克制微凉\n她把半杯红酒搁在窗台，看着山脚港岛灯火。\n</parallel>';

 const chatHtml = sampleChat.replace(compileRe(v33RegexByName['正文手机通讯渲染']), v33RegexByName['正文手机通讯渲染'].replaceString);
 const feedHtml = sampleFeed.replace(compileRe(v33RegexByName['正文社媒校园墙渲染']), v33RegexByName['正文社媒校园墙渲染'].replaceString);
 const parHtml = samplePar.replace(compileRe(v33RegexByName['正文平行视角渲染']), v33RegexByName['正文平行视角渲染'].replaceString);
 const foldChat = sampleChat.replace(compileRe(v33RegexByName['旧楼层通讯折叠']), v33RegexByName['旧楼层通讯折叠'].replaceString);
 assert.match(foldChat, /^<details class="jy-media-fold">/);
 assert.equal(samplePar.replace(compileRe(v33RegexByName['对AI裁剪旧平行视角']), ''), '');

 const mediaDom = new JSDOM(`<div id="chat">${chatHtml}${feedHtml}${parHtml}</div>`, { url: 'http://localhost', runScripts: 'dangerously' });
 mediaDom.window.eval(read('脚本/正文媒介渲染.js'));
 assert.ok(mediaDom.window.document.querySelector('.jy-mc-wa'), 'WhatsApp 聊天应渲染为 WA 主题外壳');
 assert.ok(mediaDom.window.document.querySelector('.jy-mc-voice'), '应渲染可展开语音气泡');
 assert.ok(mediaDom.window.document.querySelector('.jy-mc-money.is-red'), '应渲染红包卡片');
 assert.ok(mediaDom.window.document.querySelector('.jy-mc-draft'), '应渲染未发送草稿栏');
 assert.ok(mediaDom.window.document.querySelector('.jy-mf-shell.is-hku'), 'HKU 论坛应渲染为港大配色');
 assert.ok(mediaDom.window.document.querySelector('.jy-mf-reply-tag'), '应渲染回复楼层徽章');
 assert.ok(mediaDom.window.document.querySelector('.jy-mp-scene'), '应渲染平行视角暗线切片');
 // 酒馆 1.19 会为消息类名加前缀，并用 q 包住属性值。
 const mediaRoot = mediaDom.window.document.getElementById('chat');
 const wxHtml = chatHtml.replace('WhatsApp', '微信');
 mediaRoot.innerHTML = (wxHtml + chatHtml + feedHtml + parHtml + foldChat)
   .replaceAll('jy-media-', 'custom-jy-media-').replace('title="梁芷澄"', 'title=<q>"梁芷澄"</q>');
 mediaDom.window.__jyMediaRendererV1.scan();
 mediaDom.window.__jyMediaRendererV1.scan();
 assert.equal(mediaRoot.querySelectorAll('.jy-mc-shell').length, 2);
 assert.equal(mediaRoot.querySelector('.jy-mc-wx .jy-mc-title').textContent, '梁芷澄');
 assert.ok(mediaRoot.querySelector('.jy-mc-wa .jy-mc-sys-time'));
 assert.ok(mediaRoot.querySelector('.jy-mf-shell.is-hku'));
 assert.ok(mediaRoot.querySelector('.jy-mp-scene'));
 assert.ok(mediaRoot.querySelector('.jy-media-fold .jy-media-fold-body'));
 assert.equal(mediaRoot.querySelectorAll('.custom-jy-media-raw').length, 0);
 mediaDom.window.__jyMediaRendererV1.destroy();
 mediaDom.window.close();

 // 2b. 流式实时渲染与零闪烁防重绘回归（对话气泡 + 手机聊天/校园墙/平行视角同楼流式并发）
 const chatRe = compileRe(v33RegexByName['正文手机通讯渲染']);
 const feedRe = compileRe(v33RegexByName['正文社媒校园墙渲染']);
 const parRe = compileRe(v33RegexByName['正文平行视角渲染']);
 const renderMediaRegex = raw => raw
   .replace(chatRe, v33RegexByName['正文手机通讯渲染'].replaceString)
   .replace(feedRe, v33RegexByName['正文社媒校园墙渲染'].replaceString)
   .replace(parRe, v33RegexByName['正文平行视角渲染'].replaceString)
   .replaceAll('jy-media-', 'custom-jy-media-');

 // 未闭合媒介块不得吞掉后续 UpdateVariable 块
 const unclosedWithVar = '<chat app="WhatsApp" title="梁芷澄">\n梁芷澄：你在哪\n<UpdateVariable><JSONPatch>[]</JSONPatch></UpdateVariable>';
 const unclosedOut = unclosedWithVar.replace(chatRe, v33RegexByName['正文手机通讯渲染'].replaceString);
 assert.match(unclosedOut, /<\/section>\s*<UpdateVariable>/, '未闭合 chat 块必须在 UpdateVariable 前止步');

 const streamDom = new JSDOM(
   '<div id="chat"><div class="mes" is_user="false" mesid="10"><div class="mes_text"></div></div></div>',
   { url: 'http://localhost', runScripts: 'dangerously', pretendToBeVisual: true }
 );
 const sw = streamDom.window, sd = sw.document;
 const streamState = { messageId: 10, isFinished: false, isStopped: false };
 const streamEvents = {};
 sw.eventOn = (ev, fn) => { (streamEvents[ev] ||= []).push(fn); return { stop() {} }; };
 sw.getVariables = () => ({ stat_data: { 世界: { 当前校区: '香港大学', 当前位置: '陆佑堂' }, 主角: { 姓名: '林默' } } });
 sw.SillyTavern = { getContext: () => ({ streamingProcessor: streamState, chat: { 10: { mes: '<bbs_start>2024/9/3 22:10</bbs_start>正文<bbs_end>2024/9/3 22:18</bbs_end>' } } }) };
 sw.eval(read('脚本/正文对白.js'));
 sw.eval(read('脚本/正文媒介渲染.js'));
 const streamMesText = sd.querySelector('[mesid="10"] .mes_text');
 const flushMicrotasks = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); };

 // Chunk 1：流式中同时出现未闭合对话气泡 + 未闭合 WhatsApp 聊天卡片
 streamMesText.innerHTML = '<p>{梁芷澄}「你今</p>' + renderMediaRegex('<chat app="WhatsApp" title="梁芷澄">\n@time 22:15\n梁芷澄：快点');
 await flushMicrotasks();
 const dRow1 = streamMesText.querySelector('[data-jy-dialogue-row]');
 assert.ok(dRow1, '流式未闭合对白应实时渲染为对话气泡');
 assert.equal(dRow1.dataset.jyStreaming, 'true');
 assert.equal(dRow1.querySelector('[data-jy-dialogue-body]').textContent, '「你今');
 const dAvaImg1 = dRow1.querySelector('[data-jy-dialogue-avatar] img');
 assert.ok(dAvaImg1, '流式对话气泡应立即携带头像节点');

 const cShell1 = streamMesText.querySelector('.jy-mc-wa');
 assert.ok(cShell1, '流式未闭合 chat 应实时渲染为 WhatsApp 卡片');
 const cRow0 = cShell1.querySelector('.jy-mc-row');
 const cAvaImg0 = cRow0.querySelector('.jy-mc-ava img');
 assert.equal(cRow0.querySelector('.jy-mc-bubble').textContent, '快点');
 assert.equal(streamMesText.querySelector('[data-jy-scene]'), null, '流式过程中不提前插入场景横幅避免跳动');

 // Chunk 2：酒馆整块替换 mes_text.innerHTML（第一句闭合、第二句流式起句、聊天续字+新行+半截 </ch）
 streamMesText.innerHTML =
   '<p>{梁芷澄}「你今晚有空吗？」</p><p>{周嘉欣}「哇，居然</p>' +
   renderMediaRegex('<chat app="WhatsApp" title="梁芷澄">\n@time 22:15\n梁芷澄：快点下来\n我：马上到\n</ch');
 await flushMicrotasks();
 const dRows2 = streamMesText.querySelectorAll('[data-jy-dialogue-row]');
 assert.equal(dRows2.length, 2);
 assert.strictEqual(dRows2[0], dRow1, '整块替换 mes_text 后已渲染对话气泡必须复用原 DOM 节点（零闪烁）');
 assert.strictEqual(dRows2[0].querySelector('[data-jy-dialogue-avatar] img'), dAvaImg1, '对话头像 img 必须复用原节点不重载');
 assert.equal(dRows2[0].dataset.jyStreaming, 'false');
 assert.equal(dRows2[0].querySelector('[data-jy-dialogue-body]').textContent, '「你今晚有空吗？」');
 const dRow2 = dRows2[1];
 assert.equal(dRow2.dataset.jyStreaming, 'true');
 assert.equal(dRow2.querySelector('[data-jy-dialogue-body]').textContent, '「哇，居然');

 const cShell2 = streamMesText.querySelector('.jy-mc-wa');
 assert.strictEqual(cShell2, cShell1, '整块替换 mes_text 后聊天卡片外壳必须复用原 DOM 节点（零闪烁）');
 const cRows2 = cShell2.querySelectorAll('.jy-mc-row');
 assert.equal(cRows2.length, 2);
 assert.strictEqual(cRows2[0], cRow0, '续写中的聊天行必须原地更新而不重建节点');
 assert.strictEqual(cRows2[0].querySelector('.jy-mc-ava img'), cAvaImg0, '聊天头像 img 必须复用原节点');
 assert.equal(cRows2[0].querySelector('.jy-mc-bubble').textContent, '快点下来');
 assert.doesNotMatch(cShell2.textContent, /<\/ch/, '流式半截闭合标签不得闪入聊天正文');

 // Chunk 3：chat 闭合后继续流式输出后续正文与未闭合 feed/parallel，前面所有卡片与气泡保持节点同一性
 streamMesText.innerHTML =
   '<p>{梁芷澄}「你今晚有空吗？」</p><p>{周嘉欣}「哇，居然主动约人！」</p>' +
   renderMediaRegex(
     '<chat app="WhatsApp" title="梁芷澄">\n@time 22:15\n梁芷澄：快点下来\n我：马上到\n</chat>\n' +
     '<feed board="HKU Secrets" title="智华馆">\n1L 匿名生 [楼主]：有人看到' +
     '\n<parallel>\n@scene 傅清岚 | 22:15 | 罗便臣道 | 微凉\n她放下茶杯'
   );
 await flushMicrotasks();
 assert.strictEqual(streamMesText.querySelectorAll('[data-jy-dialogue-row]')[0], dRow1);
 assert.strictEqual(streamMesText.querySelectorAll('[data-jy-dialogue-row]')[1], dRow2);
 assert.strictEqual(streamMesText.querySelector('.jy-mc-wa'), cShell1);
 const fFloor1 = streamMesText.querySelector('.jy-mf-floor');
 const pScene1 = streamMesText.querySelector('.jy-mp-scene');
 assert.ok(fFloor1 && pScene1, '未闭合 feed 与 parallel 均应实时渲染');

 // Chunk 4：feed 与 parallel 继续续字，验证楼层/切片节点原地复用
 streamMesText.innerHTML =
   '<p>{梁芷澄}「你今晚有空吗？」</p><p>{周嘉欣}「哇，居然主动约人！」</p>' +
   renderMediaRegex(
     '<chat app="WhatsApp" title="梁芷澄">\n@time 22:15\n梁芷澄：快点下来\n我：马上到\n</chat>\n' +
     '<feed board="HKU Secrets" title="智华馆">\n1L 匿名生 [楼主]：有人看到他们走了</feed>\n' +
     '<parallel>\n@scene 傅清岚 | 22:15 | 罗便臣道 | 微凉\n她放下茶杯，望向窗外。</parallel>'
   );
 await flushMicrotasks();
 assert.strictEqual(streamMesText.querySelector('.jy-mf-floor'), fFloor1, 'feed 楼层流式续字应原地复用节点');
 assert.equal(fFloor1.querySelector('.jy-mf-fbody').textContent, '有人看到他们走了');
 assert.strictEqual(streamMesText.querySelector('.jy-mp-scene'), pScene1, 'parallel 切片流式续字应原地复用节点');
 assert.equal(pScene1.querySelector('.jy-mp-text').textContent, '她放下茶杯，望向窗外。');

 // 流式结束后补齐场景横幅与时间线，并验证未换行内联对白（含叙事+气泡、同段多气泡、流式未闭合内联气泡与安全销毁）
 streamState.isFinished = false;
 streamMesText.innerHTML =
   '<p>梁芷澄板着脸，<em>一本正经</em>地转移话题：{梁芷澄}「我头先系俾你吓亲咋！」说完转身抱紧判例集。</p>' +
   '<p>{周嘉欣}「走啦！」{林清禾}「等等我</p>';
 await flushMicrotasks();
 const inlineRows = streamMesText.querySelectorAll('[data-jy-dialogue-row]');
 assert.equal(inlineRows.length, 3, '未换行的内联对白、同段多对白与流式末尾未闭合对白均应渲染为气泡');
 assert.equal(inlineRows[0].dataset.speakerCanon, '梁芷澄');
 assert.equal(inlineRows[0].querySelector('[data-jy-dialogue-body]').textContent, '「我头先系俾你吓亲咋！」');
 assert.equal(inlineRows[1].dataset.speakerCanon, '周嘉欣');
 assert.equal(inlineRows[2].dataset.speakerCanon, '林清禾');
 assert.equal(inlineRows[2].dataset.jyStreaming, 'true');
 assert.equal(inlineRows[2].querySelector('[data-jy-dialogue-body]').textContent, '「等等我');
 const inlinePlains = [...streamMesText.querySelectorAll('[data-jy-dialogue-plain]')];
 assert.equal(inlinePlains.length, 2, '气泡前后的同段叙事应完整保留');
 assert.equal(inlinePlains[0].querySelector('em')?.textContent, '一本正经', '前缀叙事中的内联格式应保留');
 assert.match(inlinePlains[1].textContent, /说完转身抱紧判例集/);

 streamState.isFinished = true;
 (streamEvents.generation_ended || []).forEach(fn => fn());
 await new Promise(r => sw.setTimeout(r, 60));
 assert.ok(streamMesText.querySelector('[data-jy-scene]'), '流式结束后应补齐场景横幅');
 assert.equal(streamMesText.querySelector('[data-jy-clock] time').textContent, '22:10 – 22:18');
 sw.__jyDialogue.destroy();
 sw.__jyMediaRendererV1.destroy();
 assert.match(streamMesText.textContent, /\{梁芷澄\}「我头先系俾你吓亲咋！」/);
 streamDom.window.close();

 // 3. 第三梯队：0-Token 动态剧情导演 & 桌面小游戏 DLC & 全局 order 零重复
 const dirTpl = read('世界书/扮演准则/动态剧情导演.yaml');
 const dirRun = sd => ejs.render(dirTpl, { getvar: () => sd }).trim();
 assert.equal(dirRun({ 世界:{当前校区:'香港大学',天气:'晴',时间段:'下午',日期:'2024/09/03'}, 剧情:{当前nsfw:false}, 梁芷澄:{是否在场:true,好感度:10} }), '');
 assert.match(dirRun({ 世界:{当前校区:'香港大学'}, 剧情:{当前nsfw:false}, 梁芷澄:{是否在场:true}, 傅清岚:{是否在场:true} }), /母女暗涌/);
 assert.match(dirRun({ 世界:{当前校区:'香港大学'}, 剧情:{当前nsfw:false}, 主角:{投资:{已开启:true,总盈亏:-45000}}, 梁芷澄:{是否在场:false} }), /浮亏较重/);

 const pgDom = new JSDOM('<textarea id="send_textarea"></textarea>', { url: 'http://localhost', runScripts: 'dangerously' });
 const pgWin = pgDom.window;
 pgWin.SillyTavern = { getContext: () => ({ chat: [{ mes: '0' }] }) };
 pgWin.getVariables = () => ({ stat_data: { 世界:{当前校区:'香港大学',当前位置:'兰桂坊卡座'}, 主角:{姓名:'林默'}, 梁芷澄:{是否在场:true,当前上装:'白衬衫',当前下装:'西装裙'}, 周嘉欣:{是否在场:true,当前上装:'牛仔外套',当前下装:'短裤'} } });
 pgWin.eval(read('脚本/桌面小游戏.js'));
 const royal = pgWin.__jyPartyGame.evalBest7([
   {suit:'♠',rank:'A'},{suit:'♠',rank:'K'},{suit:'♠',rank:'Q'},{suit:'♠',rank:'J'},{suit:'♠',rank:'10'},{suit:'♥',rank:'2'},{suit:'♣',rank:'3'}
 ]);
 assert.equal(royal.label, '皇家同花顺');
 pgWin.__jyPartyGame.open();
 const pgModal = pgWin.document.getElementById('jy-party-game-modal');
 assert.equal(pgModal.hidden, false);
 assert.equal(pgModal.dataset.campus, '香港大学');
 // 选德州扑克开局并弃牌快速走完结算流程，确认战报正确填入输入框
 [...pgModal.querySelectorAll('[data-pick-game] button')].find(b => b.textContent.includes('德州')).click();
 pgModal.querySelector('[data-pg-foot-actions] .primary').click();
 [...pgModal.querySelectorAll('button')].find(b => b.textContent.includes('弃牌认输')).click();
 [...pgModal.querySelectorAll('button')].find(b => b.textContent.includes('填入聊天输入框')).click();
 assert.match(pgWin.document.getElementById('send_textarea').value, /\[聚会小游戏战报\] 游戏：快局德州扑克/);
 assert.equal(pgModal.hidden, true);
 pgWin.__jyPartyGame.destroy();
 pgDom.window.close();

 // 全局 order 去重守卫：同一挂载区（before_char/after_char/at_depth）内禁止重复 order
 const seenOrder = new Map();
 for (const [group, items] of Object.entries(manifest.entryManifest)) {
   for (const [name, leaf] of Object.entries(items)) {
     const pos = leaf.position || {};
     const key = `${pos.type}:${pos.depth ?? ''}:${pos.order}`;
     assert.ok(!seenOrder.has(key), `世界书 order 冲突: ${name} 与 ${seenOrder.get(key)} 同占 ${key}`);
     seenOrder.set(key, `${group}/${name}`);
   }
 }
 console.log('PASS: v3.3 全部新增能力（MVU容错、正文媒介/平行视角、0-Token导演、桌面小游戏与全局order零冲突）校验通过。');
})().catch(e => { console.error(e); process.exit(1); });
