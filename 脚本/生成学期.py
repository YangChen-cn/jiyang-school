#!/usr/bin/env python3
"""同步暨阳与香港大学双舞台学期数据、世界书与只读校历。"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
periods = json.loads((ROOT / '数据/学期.json').read_text())
hku_periods = json.loads((ROOT / '数据/港大学期.json').read_text())
assert len({p['id'] for p in periods}) == len(periods)
assert len({p['id'] for p in hku_periods}) == len(hku_periods)

manifest = json.loads((ROOT / 'tavern-cards-state.json').read_text())['entryManifest']['事件']
entry_for = {
    entry['path']: name for name, entry in manifest.items()
    if entry.get('path') and entry.get('strategy', {}).get('type') == 'selective'
}

for pset in (periods, hku_periods):
    acts = [event for period in pset for event in period.get('activities', [])]
    assert len({event['id'] for event in acts}) == len(acts)
    for event in acts:
        event['entry'] = entry_for[event['source']]


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def js_source(*files):
    return '\n\n'.join((ROOT / '脚本' / name).read_text().rstrip() for name in files)


def period_data(pset, exclude):
    return [
        dict(period, activities=[
            {k: v for k, v in event.items() if k not in exclude}
            for event in period.get('activities', [])
        ]) for period in pset
    ]


timeline = js_source('校园时间.js', '校园消息.js')
routes = js_source('活动路由.js')
jy_prompt_periods = compact(period_data(periods, {'source', 'window', 'places'}))
hku_prompt_periods = compact(period_data(hku_periods, {'source', 'window', 'places'}))
jy_ui_data = compact(period_data(periods, {'entry', 'routePlaces', 'aliases'}))
hku_ui_data = compact(period_data(hku_periods, {'entry', 'routePlaces', 'aliases'}))

jy_calendar = '''<%_ if ((String(getvar('stat_data.世界.当前校区', { defaults: '' }) || '').trim() || (getvar('stat_data.苏晚棠', { defaults: null }) ? '暨阳中学' : '')) === '暨阳中学') { _%>
<%_ const _Y = Number(getvar('stat_data.世界.起始年份', { defaults: '2020' })) || 2020; _%>
校历:
  依据: 校园.日程中正式确认、撤销与结束的记录优先；以下为预计窗口，不据此自动参与、转场、跳时或赴约。
  假期与毕业: 寒假暂按1月下旬至2月20日前后、春季开学暂按2月21日起；正式通知可调整。春节按当年农历正月初一，不固定公历月日。起始年8月为报到前；毕业日以正式通知为准，未明确时7月起进入已毕业。
  活动边界: 高二活动不因同月到来在高三自动重演。错过活动仅保留公开结果和实际参与的经历；考试成绩、未来去向和玩家承诺不能按日期自动生成。
'''
for period in periods:
    for event in period.get('activities', []):
        start, end = event['start'], event['end']
        window = event['window']
        if start and end:
            window = f"<%= _Y + {start[0]} %>/{start[1]} 至 <%= _Y + {end[0]} %>/{end[1]}（{window}）"
        jy_calendar += f"  {event['name']}（{event['id']}）: {period['id']}，{window}；{event['places']}。\n"
jy_calendar += '<%_ } _%>\n'
(ROOT / '世界书/时间线/校历.yaml').write_text(jy_calendar)

hku_calendar = '''<%_ if ((String(getvar('stat_data.世界.当前校区', { defaults: '' }) || '').trim()) === '香港大学') { _%>
<%_ const _YH = Number(getvar('stat_data.世界.起始年份', { defaults: '2024' })) || 2024; _%>
港大校历:
  依据: 校园.日程与大学电邮正式通知优先；以下为常规学年窗口，不据此强行跨时或推进剧情。
  学年节点: 第一学期（Sem 1）约 9 月初至 12 月中旬，第二学期（Sem 2）约 1 月下旬至 5 月中旬，暑假与实习季 6 月至 8 月；四年制本科默认第 4 年 7 月起为已毕业。
'''
for period in hku_periods:
    for event in period.get('activities', []):
        start, end = event['start'], event['end']
        window = event['window']
        if start and end:
            window = f"<%= _YH + {start[0]} %>/{start[1]} 至 <%= _YH + {end[0]} %>/{end[1]}（{window}）"
        hku_calendar += f"  {event['name']}（{event['id']}）: {period['id']}，{window}；{event['places']}。\n"
hku_calendar += '<%_ } _%>\n'
hku_cal_path = ROOT / '世界书/港大/时间线/港大校历.yaml'
hku_cal_path.parent.mkdir(parents=True, exist_ok=True)
hku_cal_path.write_text(hku_calendar)

text = '''@@generate_before
@@always_enabled
<%_
if (typeof charLoreBook === 'string' && charLoreBook === world_info.world) {
'''+timeline+'\n\n'+routes+'''

const jyPeriods = '''+jy_prompt_periods+''';
const hkuPeriods = '''+hku_prompt_periods+''';
const jyState = getvar('stat_data', { defaults: {} }) || {};
const jyCampus = String(jyState.世界?.当前校区 || '').trim() || (jyState.苏晚棠 ? '暨阳中学' : '');
const jyRoute = jyCampus === '暨阳中学' ? campusRoutes(jyPeriods, jyState) : { phases: {}, activate: '', period: null };
const hkuRoute = jyCampus === '香港大学' ? campusRoutes(hkuPeriods, jyState) : { phases: {}, activate: '', period: null };
define('jyCampusEvents', jyRoute.phases);
define('hkuCampusEvents', hkuRoute.phases);
if (jyRoute.activate) await activewi(charLoreBook, jyRoute.activate, true);
if (hkuRoute.activate) await activewi(charLoreBook, hkuRoute.activate, true);
if (jyCampus === '暨阳中学' && jyRoute.period) {
_%>
当前生活阶段：<%= jyRoute.period.id %>。<%= jyRoute.period.notice %>
人物档案中的年龄、年级和教职是开局资料。后续称谓按实际年级、升学、教职变动和毕业经历；生日未知时沿用已确认年龄或使用阶段称呼。亲友到场和年龄均不能从成年仪式本身推定。
个人邀约、家长是否到场、信件、陪同与去向，以各自实际安排、已发生的事和双方选择为准。校园动态涉及既有剧情时，只引用已经公开的事实；角色可通过朋友圈、班群或传闻自然了解公开动态与校园八卦，私密独处未公开的经历严禁无端知晓。
<%_ } else if (jyCampus === '香港大学' && hkuRoute.period) { _%>
当前港大学年阶段：<%= hkuRoute.period.id %>。<%= hkuRoute.period.notice %>
个人邀约、同组分工、舍堂续宿结果与实习去向均以剧情实际发生与双方选择为准。校园论坛/IG 传闻只引用已公开事态，未公开私下往来或独处严禁角色无端知晓。
<%_ } } _%>
'''
(ROOT / '世界书/时间线/学期生活.txt').write_text(text)

p = ROOT / '脚本/状态栏渲染引擎.js'


def replace_block(text, key, body):
    content = '\n'.join('  ' + line if line else '' for line in body.splitlines())
    text, count = re.subn(
        f'// JY_{key}_BEGIN.*?// JY_{key}_END',
        lambda _: f'// JY_{key}_BEGIN\n{content}\n  // JY_{key}_END',
        text, flags=re.S,
    )
    assert count == 1, f'JY_{key} 标记必须恰好出现一次'
    return text


html = replace_block(
    p.read_text(),
    'PERIODS',
    'const JY_PERIODS = ' + jy_ui_data + ';\nconst HKU_PERIODS = ' + hku_ui_data + ';',
)
html = replace_block(html, 'CAMPUS', timeline)
p.write_text(html)

p = ROOT / '脚本/开局设定按钮绑定脚本.js'
jy_bounds = [{key: period[key] for key in ('id', 'start', 'end')} for period in periods]
hku_bounds = [{key: period[key] for key in ('id', 'start', 'end')} for period in hku_periods]
script = replace_block(
    p.read_text(),
    'OPENING_CALENDAR',
    'const openingPeriods = ' + compact(jy_bounds) + ';\nconst hkuOpeningPeriods = ' + compact(hku_bounds) + ';\n' + js_source('校园时间.js'),
)
p.write_text(script)
