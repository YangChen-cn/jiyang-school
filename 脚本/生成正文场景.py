#!/usr/bin/env python3
"""正文与地点册共享地点别名和图床地址。"""
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
engine = (root / '脚本/状态栏渲染引擎.js').read_text(encoding='utf-8')

scenes_match = re.search(
    r'// JY_MAP_SCENES_BEGIN\s*const MAP_SCENES = (\{.*?\});\s*// JY_MAP_SCENES_END',
    engine,
    flags=re.S,
)
if not scenes_match:
    raise ValueError('状态栏渲染引擎.js 中未找到 JY_MAP_SCENES_BEGIN/END')
photos = json.loads(scenes_match.group(1))

portraits_match = re.search(
    r'// JY_HKU_PORTRAITS_BEGIN\s*const HKU_PORTRAITS = (\{.*?\});\s*// JY_HKU_PORTRAITS_END',
    engine,
    flags=re.S,
)
if not portraits_match:
    raise ValueError('状态栏渲染引擎.js 中未找到港大立绘')
portraits = {
    name: f'albums/v1/{path}'
    for name, (path, _label) in json.loads(portraits_match.group(1)).items()
}
expected_portraits = {
    path.parent.name
    for group in ('角色', 'NPC')
    for path in (root / '世界书/港大' / group).glob('*/基础信息.yaml')
}
if portraits.keys() != expected_portraits:
    raise ValueError(f'港大人物立绘与世界书不一致：{sorted(portraits.keys() ^ expected_portraits)}')

places_match = re.search(
    r'// JY_MAP_PLACES_BEGIN\s*const MAP_PLACES = (\[.*?\]);\s*// JY_MAP_PLACES_END',
    engine,
    flags=re.S,
)
if not places_match:
    raise ValueError('状态栏渲染引擎.js 中未找到 JY_MAP_PLACES_BEGIN/END')
groups = json.loads(places_match.group(1))

places = []
covered_by_campus = {}
for group in groups:
    is_dlc = group.get('dlc', False)
    campus = group.get('campus', '暨阳中学')
    for item in group.get('items', []):
        name = item['place']
        aliases = item.get('aliases', [])
        key = item['scene']
        places.append([name, aliases, key, is_dlc, campus])
        if not is_dlc:
            covered_by_campus.setdefault(campus, set()).add(name)
        if key not in photos:
            raise ValueError(f'地点没有可用图片：{name}')

if len({place[0] for place in places}) != len(places):
    raise ValueError('地点名称重复')
for campus, directory in (('暨阳中学', '世界书/地理/地点'), ('香港大学', '世界书/港大/地理/地点')):
    expected = {path.stem for path in (root / directory).glob('*.yaml')}
    covered = covered_by_campus.get(campus, set())
    if expected != covered:
        raise ValueError(f'{campus}地点配图与世界书不一致：{sorted(expected ^ covered)}')

script = root / '脚本/正文对白.js'
data = json.dumps({'places': places, 'photos': photos, 'portraits': portraits}, ensure_ascii=False, separators=(',', ':'))
updated, count = re.subn(
    r'  // JY_SCENES_BEGIN\n.*?  // JY_SCENES_END',
    lambda _: f'  // JY_SCENES_BEGIN\n  const scenes = {data};\n  // JY_SCENES_END',
    script.read_text(encoding='utf-8'),
    flags=re.S,
)
if count != 1:
    raise ValueError('正文场景生成标记数量必须为一')
script.write_text(updated, encoding='utf-8')

# 手册静态模板只嵌入一次，楼层值由浏览器按节点填入。
book = (root / '正则/校园手册.html').read_text(encoding='utf8')
book = re.sub(r'\{\{format_message_variable::stat_data\.([^{}]+)\}\}', r'【MVU.\1】', book)
source = root / '脚本/状态栏渲染引擎.js'
start, end = '// HANDBOOK_BEGIN', '// HANDBOOK_END'
before, rest = source.read_text().split(start)
_, after = rest.split(end)
source.write_text(before + start + '\n  const handbookHTML = ' + json.dumps(book, ensure_ascii=False) + ';\n  ' + end + after)
