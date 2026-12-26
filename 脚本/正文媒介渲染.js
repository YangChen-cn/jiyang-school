// 暨阳正文媒介渲染器 v3.3：原生 DOM 零 iframe 渲染 <chat>/<wechat>、<feed>/<forum> 与 <parallel>，
// 同步浅/深色主题与角色立绘头像，自动折叠兼容，无外部依赖、支持安全销毁。
(() => {
  'use strict';
  let host = window;
  try { if (window.top.document) host = window.top; } catch (_) {}
  const doc = host.document;
  const KEY = '__jyMediaRendererV1';
  const STYLE_ID = 'jy-media-renderer-style';
  const THEME_KEY = 'jy-status-theme';
  const THEME_EVENT = 'jy-status-theme-changed';
  const AVATAR_EVENT = 'jy-avatar-changed';
  const CDN = 'https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/';

  host[KEY]?.destroy?.();

  const DEFAULTS = {
    '苏晚棠': 'statusbar/v2/avatars/xiaoqiang.png',
    '温书语': 'statusbar/v2/avatars/shuyu.png',
    '沈若微': 'statusbar/v2/avatars/youchu.png',
    '许念安': 'statusbar/v2/avatars/nianan.png',
    '慕佳芊': 'statusbar/v2/avatars/jiaqian.png',
    '陈芷汀': 'statusbar/v2/avatars/zhiting.png',
    '虞淑婉': 'statusbar/v1/avatars/shuwan.png',
    '云清晏': 'albums/v1/yunqingyan/campus.webp',
    '谢昭宁': 'albums/v1/xiezhaoning/campus.webp',
    '吴臻臻': 'statusbar/v2/avatars/wuzhenzhen.webp',
    '俞嘉豪': 'statusbar/v2/avatars/yujiahao.webp',
    '梁芷澄': 'albums/v1/hku/liangzhicheng.webp',
    '周嘉欣': 'albums/v1/hku/zhoujiaxin.webp',
    '林清禾': 'albums/v1/hku/linqinghe-new.webp',
    '顾以宁': 'albums/v1/hku/guyining-new.webp',
    '沈砚秋': 'albums/v1/hku/shenyanqiu.webp',
    '伊丽莎白': 'albums/v1/hku/elizabeth.webp',
    '叶咏诗': 'albums/v1/hku/yeyongshi.webp',
    '陆舒然': 'albums/v1/hku/lushuran.webp',
    '黎思琪': 'albums/v1/hku/laisiqi.webp',
    '傅清岚': 'albums/v1/hku/fuqinglan.webp',
    '许浩然': 'albums/v1/hku/xuhaoran.webp',
    '陈子轩': 'albums/v1/hku/chenzixuan.webp',
    '张家俊': 'albums/v1/hku/zhangjiajun.webp',
    '冯耀祖': 'albums/v1/hku/fengyaozu.webp',
    '郑芷晴': 'albums/v1/hku/zhengzhiqing.webp',
  };

  const ALIASES = {
    '小天女': '苏晚棠', '书语': '温书语', '若微': '沈若微', '念安': '许念安',
    '佳芊': '慕佳芊', '芷汀': '陈芷汀', '淑婉': '虞淑婉', '清晏': '云清晏', '昭宁': '谢昭宁',
    '芷澄': '梁芷澄', 'Ashley': '梁芷澄', '嘉欣': '周嘉欣', 'Kayan': '周嘉欣',
    '清禾': '林清禾', 'Qinghe': '林清禾', '以宁': '顾以宁', 'Vesper': '顾以宁',
    '砚秋': '沈砚秋', 'Dr. Shum': '沈砚秋', 'Elizabeth': '伊丽莎白', 'Liz': '伊丽莎白', 'Lizzie': '伊丽莎白',
    '咏诗': '叶咏诗', 'Wincy': '叶咏诗', '舒然': '陆舒然', 'Amber': '陆舒然',
    '思琪': '黎思琪', 'Kelly': '黎思琪', '清岚': '傅清岚', '梁太': '傅清岚', 'Catherine': '傅清岚', 'Mrs. Leung': '傅清岚',
    '阿浩': '许浩然', '子轩': '陈子轩', 'Marcus': '陈子轩',
  };

  const canonical = name => Object.hasOwn(DEFAULTS, name) ? name : (ALIASES[name] || name);

  function avatarFor(rawName) {
    const name = canonical(String(rawName || '').trim());
    try {
      const custom = host.localStorage?.getItem('jy-avatar:' + name);
      if (custom && /^(https?:\/\/|data:image\/)/.test(custom.trim())) return custom.trim();
    } catch (_) {}
    const rel = DEFAULTS[name];
    return rel ? CDN + rel : '';
  }

  function currentTheme() {
    try {
      const saved = host.localStorage?.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (_) {}
    try {
      if (doc.documentElement.dataset.jyTheme === 'dark') return 'dark';
    } catch (_) {}
    return 'light';
  }

  function parseAttrs(raw) {
    const out = {};
    const text = String(raw || '');
    const re = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|“([^”]*)”|([^\s"'>]+))/g;
    let m;
    while ((m = re.exec(text))) {
      out[m[1].toLowerCase()] = (m[2] ?? m[3] ?? m[4] ?? m[5] ?? '').trim();
    }
    return out;
  }

  function el(tag, cls, text) {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeAvatarNode(name, cls) {
    const wrap = el('div', cls || 'jy-mc-ava');
    const url = avatarFor(name);
    if (url) {
      const img = doc.createElement('img');
      img.src = url;
      img.alt = name;
      img.loading = 'lazy';
      img.onerror = () => { img.remove(); wrap.textContent = (name || '?').slice(0, 1); };
      wrap.append(img);
    } else {
      wrap.textContent = (name || '?').slice(0, 1);
    }
    return wrap;
  }

  function renderChatCard(box, attrs, rawBody) {
    const appRaw = (attrs.app || '').trim();
    const isWa = /whatsapp|wa/i.test(appRaw) || /whatsapp/i.test(attrs.title || '');
    const isQq = /^qq/i.test(appRaw);
    const appLabel = appRaw || (isWa ? 'WhatsApp' : '微信');
    const themeKind = isWa ? 'wa' : isQq ? 'qq' : 'wx';
    const wrap = el('div', 'jy-mc-shell jy-mc-' + themeKind);
    wrap.dataset.jyRendered = '1';

    const head = el('div', 'jy-mc-head');
    const badge = el('span', 'jy-mc-app-badge', appLabel);
    const title = el('strong', 'jy-mc-title', attrs.title || '手机消息');
    head.append(badge, title);
    wrap.append(head);

    const list = el('div', 'jy-mc-body');
    const lines = String(rawBody || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const historyBySender = new Map();
    let hasTyping = false;

    for (const line of lines) {
      if (/^@time\s+(.+)$/i.test(line)) {
        list.append(el('div', 'jy-mc-sys-time', line.replace(/^@time\s+/i, '').trim()));
        continue;
      }
      if (/^@输入中\b/.test(line) || /^@typing\b/i.test(line)) {
        hasTyping = true;
        continue;
      }
      if (/^@系统\s+(.+)$/.test(line)) {
        list.append(el('div', 'jy-mc-sys-note', line.replace(/^@系统\s+/, '').trim()));
        continue;
      }
      const recallM = line.match(/^@撤回\s+(.+)$/);
      if (recallM) {
        const who = recallM[1].trim();
        const prev = historyBySender.get(who);
        if (prev) {
          prev.classList.add('jy-mc-recalled');
          const b = prev.querySelector('.jy-mc-bubble');
          if (b) b.textContent = '（消息已撤回）';
        }
        list.append(el('div', 'jy-mc-sys-note', `${who === '我' ? '你' : who}撤回了一条消息`));
        continue;
      }
      const claimM = line.match(/^@(领红包|收款)\s+(.+)$/);
      if (claimM) {
        const kind = claimM[1] === '领红包' ? '领取了红包' : '已确认收款';
        const who = claimM[2].trim();
        list.append(el('div', 'jy-mc-sys-note', `${who === '我' ? '你' : who}${kind}`));
        continue;
      }

      const msgM = line.match(/^([^：:]{1,24})[：:]\s*([\s\S]+)$/);
      if (!msgM) {
        list.append(el('div', 'jy-mc-sys-note', line));
        continue;
      }
      const sender = msgM[1].trim();
      let content = msgM[2].trim();
      const isMe = sender === '我' || sender === '你' || sender === '主角';

      const row = el('div', 'jy-mc-row ' + (isMe ? 'is-me' : 'is-other'));
      if (!isMe) row.append(makeAvatarNode(sender, 'jy-mc-ava'));
      const col = el('div', 'jy-mc-col');
      if (!isMe) col.append(el('div', 'jy-mc-sender', sender));

      let quoteNode = null;
      const quoteM = content.match(/^\[引用\s*([^：\]]+)[：:]\s*([^\]]+)\]\s*([\s\S]*)$/);
      if (quoteM) {
        quoteNode = el('div', 'jy-mc-quote', `${quoteM[1].trim()}：${quoteM[2].trim()}`);
        content = quoteM[3].trim();
      }

      const voiceM = content.match(/^\[语音\s*([^：\]]*)[：:]\s*([\s\S]+)\]$/);
      const imgM = content.match(/^\[(?:图片|表情包|贴纸|照片)[：:]\s*([\s\S]+)\]$/);
      const fileM = content.match(/^\[文件[：:]\s*([^\]]+)\]$/);
      const redM = content.match(/^\[红包[：:]\s*([\s\S]+)\]$/);
      const payM = content.match(/^\[转账\s*([^：\]]*)[：:]\s*([\s\S]+)\]$/);

      let bubble;
      if (voiceM) {
        bubble = el('button', 'jy-mc-bubble jy-mc-voice');
        bubble.type = 'button';
        const bar = el('span', 'jy-mc-voice-bar', `▶ 语音 ${voiceM[1].trim() || '5"'}`);
        const txt = el('span', 'jy-mc-voice-txt', voiceM[2].trim());
        bubble.append(bar, txt);
        bubble.addEventListener('click', () => bubble.classList.toggle('is-open'));
      } else if (redM || payM) {
        bubble = el('div', 'jy-mc-bubble jy-mc-money ' + (redM ? 'is-red' : 'is-pay'));
        bubble.append(
          el('div', 'jy-mc-money-main', redM ? `🧧 ${redM[1].trim()}` : `💸 ${payM[1].trim() || '转账'}`),
          el('div', 'jy-mc-money-sub', redM ? '微信红包 · 点击查看' : payM[2].trim())
        );
      } else if (imgM) {
        bubble = el('div', 'jy-mc-bubble jy-mc-imgcard');
        bubble.append(el('span', 'jy-mc-img-tag', '🖼 图片 / 表情'), el('p', 'jy-mc-img-desc', imgM[1].trim()));
      } else if (fileM) {
        bubble = el('div', 'jy-mc-bubble jy-mc-file');
        bubble.append(el('span', 'jy-mc-file-ico', '📄'), el('span', 'jy-mc-file-name', fileM[1].trim()));
      } else {
        bubble = el('div', 'jy-mc-bubble', content);
      }

      if (quoteNode) {
        const stack = el('div', 'jy-mc-stack');
        stack.append(bubble, quoteNode);
        col.append(stack);
      } else {
        col.append(bubble);
      }
      row.append(col);
      list.append(row);
      historyBySender.set(sender, row);
    }

    if (hasTyping) {
      const tip = el('div', 'jy-mc-typing');
      tip.append(el('span', '', '对方正在输入'), el('i', 'jy-mc-dots', '…'));
      list.append(tip);
    }
    wrap.append(list);

    if (attrs.draft) {
      const foot = el('div', 'jy-mc-draft');
      foot.append(el('span', 'jy-mc-draft-tag', '草稿'), el('span', 'jy-mc-draft-txt', attrs.draft));
      wrap.append(foot);
    }

    box.replaceChildren(wrap);
  }

  function renderFeedCard(box, attrs, rawBody) {
    const board = attrs.board || '校园社区';
    const isHku = /hku|lihkg|ig|港大|西环|中环|铜锣湾/i.test(board + ' ' + (attrs.meta || ''));
    const wrap = el('div', 'jy-mf-shell' + (isHku ? ' is-hku' : ''));
    wrap.dataset.jyRendered = '1';

    const head = el('div', 'jy-mf-head');
    head.append(
      el('span', 'jy-mf-board', board),
      attrs.hot ? el('span', 'jy-mf-hot', attrs.hot) : el('span', 'jy-mf-hot', '')
    );
    wrap.append(head);

    if (attrs.title) wrap.append(el('div', 'jy-mf-title', attrs.title));
    if (attrs.meta) wrap.append(el('div', 'jy-mf-meta', attrs.meta));

    const floors = el('div', 'jy-mf-floors');
    const lines = String(rawBody || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      const m = line.match(/^(\d+L)\s+([^\[\]：:]+?)(?:\s*\[([^\]]+)\])?\s*[：:]\s*([\s\S]+)$/);
      if (!m) {
        floors.append(el('div', 'jy-mf-plain', line));
        continue;
      }
      const [, floorNo, nick, tagsRaw, bodyRaw] = m;
      const isOp = floorNo === '1L' || /楼主|作者|OP/i.test(tagsRaw || '');
      const card = el('div', 'jy-mf-floor' + (isOp ? ' is-op' : ''));
      const fhead = el('div', 'jy-mf-fhead');
      fhead.append(el('span', 'jy-mf-fno', floorNo), el('strong', 'jy-mf-nick', nick.trim()));
      if (tagsRaw) {
        tagsRaw.split('|').map(t => t.trim()).filter(Boolean).forEach(tag => {
          const isRole = /楼主|作者|OP/i.test(tag);
          fhead.append(el('span', 'jy-mf-tag' + (isRole ? ' is-role' : ''), tag));
        });
      }
      card.append(fhead);

      let text = bodyRaw.trim();
      const mediaMatches = [];
      text = text.replace(/\[(附图|视频)[：:]\s*([^\]]+)\]/g, (_, kind, desc) => {
        mediaMatches.push({ kind, desc: desc.trim() });
        return '';
      }).trim();

      if (text) {
        const bodyEl = el('div', 'jy-mf-fbody');
        const replyM = text.match(/^(回复\s*\d+L)[：:]\s*([\s\S]+)$/);
        if (replyM) {
          bodyEl.append(el('span', 'jy-mf-reply-tag', replyM[1]), doc.createTextNode(' ' + replyM[2]));
        } else {
          bodyEl.textContent = text;
        }
        card.append(bodyEl);
      }
      for (const item of mediaMatches) {
        const mbox = el('div', 'jy-mf-media');
        mbox.append(el('span', 'jy-mf-media-ico', item.kind === '视频' ? '🎬 视频画面' : '🖼 附图'), el('span', '', item.desc));
        card.append(mbox);
      }
      floors.append(card);
    }
    wrap.append(floors);
    box.replaceChildren(wrap);
  }

  function renderParallelCard(box, _attrs, rawBody) {
    const wrap = el('div', 'jy-mp-shell');
    wrap.dataset.jyRendered = '1';

    const head = el('div', 'jy-mp-head');
    head.append(
      el('span', 'jy-mp-kicker', 'PARALLEL CUT · 平行视角'),
      el('span', 'jy-mp-lock', '仅玩家可见 · 正文角色不知情')
    );
    wrap.append(head);

    const list = el('div', 'jy-mp-list');
    const raw = String(rawBody || '').trim();
    const blocks = [];
    let current = null;
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      const sm = line.match(/^@scene\s+(.+)$/i);
      if (sm) {
        const parts = sm[1].split('|').map(s => s.trim());
        current = { who: parts[0] || '某处', time: parts[1] || '', place: parts[2] || '', mood: parts[3] || '', lines: [] };
        blocks.push(current);
      } else {
        if (!current) {
          current = { who: '别处切片', time: '', place: '', mood: '', lines: [] };
          blocks.push(current);
        }
        current.lines.push(line);
      }
    }

    for (const seg of blocks) {
      const item = el('article', 'jy-mp-scene');
      const shead = el('div', 'jy-mp-shead');
      shead.append(makeAvatarNode(seg.who, 'jy-mp-ava'));
      const meta = el('div', 'jy-mp-smeta');
      const top = el('div', 'jy-mp-stop');
      top.append(el('strong', 'jy-mp-who', seg.who));
      if (seg.time) top.append(el('span', 'jy-mp-time', seg.time));
      if (seg.place) top.append(el('span', 'jy-mp-place', seg.place));
      meta.append(top);
      if (seg.mood) meta.append(el('div', 'jy-mp-mood', seg.mood));
      shead.append(meta);
      item.append(shead);
      item.append(el('p', 'jy-mp-text', seg.lines.join('\n')));
      list.append(item);
    }

    wrap.append(list);
    box.replaceChildren(wrap);
  }

  function processBox(box) {
    if (!box || box.dataset.jyMediaDone === '1') return;
    const rawNode = box.querySelector('.jy-media-raw');
    if (!rawNode) return;
    const metaNode = box.querySelector('.jy-media-meta');
    const attrs = parseAttrs(metaNode ? metaNode.textContent : '');
    const rawBody = rawNode.textContent || '';
    box.dataset.jyMediaDone = '1';
    box.dataset.jyTheme = currentTheme();
    if (box.classList.contains('jy-media-chat')) renderChatCard(box, attrs, rawBody);
    else if (box.classList.contains('jy-media-feed')) renderFeedCard(box, attrs, rawBody);
    else if (box.classList.contains('jy-media-parallel')) renderParallelCard(box, attrs, rawBody);
  }

  function scan() {
    // 酒馆会给消息 HTML 中的类名加 custom-，仅为正则生成的媒介节点补回原类名。
    doc.querySelectorAll('#chat .custom-jy-media-box:not(.jy-media-box), #chat .custom-jy-media-fold:not(.jy-media-fold)').forEach(root => {
      for (const node of [root, ...root.children]) {
        for (const cls of node.classList) {
          if (cls.startsWith('custom-jy-media-')) node.classList.add(cls.slice('custom-'.length));
        }
      }
    });
    const theme = currentTheme();
    doc.querySelectorAll('.jy-media-box').forEach(box => {
      if (box.dataset.jyMediaDone !== '1') processBox(box);
      else box.dataset.jyTheme = theme;
    });
    doc.querySelectorAll('.jy-media-fold').forEach(f => { f.dataset.jyTheme = theme; });
  }

  function injectStyle() {
    const st = doc.getElementById(STYLE_ID) || doc.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      .jy-media-box{margin:12px auto;max-width:640px;font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif;line-height:1.5;color:#1f2a27}
      .jy-media-box[data-jy-theme="dark"]{color:#e6ece8}
      .jy-media-box *{box-sizing:border-box}
      .jy-media-meta{display:none}
      .jy-media-raw{white-space:pre-wrap;margin:0;padding:10px 12px;border-radius:10px;border:1px solid rgba(30,86,76,.22);background:#faf7f0;font:12.5px/1.6 inherit}
      /* Chat */
      .jy-mc-shell{border-radius:14px;overflow:hidden;border:1px solid rgba(30,86,76,.22);background:#f3f4f2;box-shadow:0 8px 22px rgba(18,32,28,.12)}
      .jy-media-box[data-jy-theme="dark"] .jy-mc-shell{background:#121a18;border-color:rgba(143,190,167,.22);box-shadow:0 10px 26px rgba(0,0,0,.4)}
      .jy-mc-head{display:flex;align-items:center;gap:8px;padding:9px 13px;background:#1f5e52;color:#f7fbf9;font-size:13px}
      .jy-mc-wa .jy-mc-head{background:#0b5d4c}
      .jy-mc-qq .jy-mc-head{background:#2366a8}
      .jy-mc-app-badge{padding:1px 7px;border-radius:999px;background:rgba(255,255,255,.18);font-size:10.5px;font-weight:700}
      .jy-mc-title{font-size:13.5px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .jy-mc-body{padding:12px 12px 10px;display:grid;gap:8px}
      .jy-mc-sys-time,.jy-mc-sys-note{justify-self:center;padding:2px 9px;border-radius:999px;background:rgba(0,0,0,.07);color:#5d6c67;font-size:11px}
      .jy-media-box[data-jy-theme="dark"] .jy-mc-sys-time,.jy-media-box[data-jy-theme="dark"] .jy-mc-sys-note{background:rgba(255,255,255,.08);color:#9eb0a9}
      .jy-mc-row{display:flex;gap:8px;align-items:flex-start}
      .jy-mc-row.is-me{justify-content:flex-end}
      .jy-mc-ava{width:34px;height:34px;flex:0 0 34px;border-radius:8px;overflow:hidden;background:#d6e3dd;color:#1d4e44;display:grid;place-items:center;font-weight:800;font-size:13px}
      .jy-mc-ava img{width:100%;height:100%;object-fit:cover;object-position:50% 18%}
      .jy-mc-col{max-width:min(82%,460px);display:grid;gap:3px}
      .jy-mc-row.is-me .jy-mc-col{justify-items:end}
      .jy-mc-sender{font-size:11px;color:#5e6f69;padding-left:2px}
      .jy-media-box[data-jy-theme="dark"] .jy-mc-sender{color:#9ab0a7}
      .jy-mc-bubble{padding:8px 11px;border-radius:11px;background:#ffffff;color:#1b2623;font-size:13px;line-height:1.5;word-break:break-word;box-shadow:0 1px 3px rgba(0,0,0,.06)}
      .jy-media-box[data-jy-theme="dark"] .jy-mc-bubble{background:#1f2b27;color:#eaf0ec}
      .jy-mc-row.is-me .jy-mc-bubble{background:#95ec69;color:#152414}
      .jy-mc-wa .jy-mc-row.is-me .jy-mc-bubble{background:#d9fdd3;color:#14281d}
      .jy-media-box[data-jy-theme="dark"] .jy-mc-row.is-me .jy-mc-bubble{background:#235b3d;color:#eefbf2}
      .jy-mc-recalled .jy-mc-bubble{opacity:.55;font-style:italic}
      .jy-mc-quote{padding:4px 8px;border-left:2.5px solid rgba(30,86,76,.45);border-radius:6px;background:rgba(0,0,0,.05);font-size:11.5px;color:#52635d}
      .jy-media-box[data-jy-theme="dark"] .jy-mc-quote{background:rgba(255,255,255,.06);color:#a9bab3}
      .jy-mc-stack{display:grid;gap:4px}
      .jy-mc-voice{display:grid;gap:4px;border:0;text-align:left;cursor:pointer;font:inherit}
      .jy-mc-voice-bar{font-weight:750;font-size:12px;color:#1b6254}
      .jy-media-box[data-jy-theme="dark"] .jy-mc-voice-bar{color:#7cd4bc}
      .jy-mc-voice-txt{font-size:12px;opacity:.88;border-top:1px dashed rgba(128,128,128,.3);padding-top:4px}
      .jy-mc-money{min-width:190px;color:#fff!important}
      .jy-mc-money.is-red{background:linear-gradient(135deg,#e2583e,#c93c28)!important}
      .jy-mc-money.is-pay{background:linear-gradient(135deg,#ee8b32,#d6711d)!important}
      .jy-mc-money-main{font-weight:800;font-size:13px}
      .jy-mc-money-sub{font-size:11px;opacity:.88;margin-top:2px}
      .jy-mc-imgcard{background:rgba(30,86,76,.07)!important;border:1px dashed rgba(30,86,76,.32)}
      .jy-mc-img-tag{font-size:11px;font-weight:800;color:#1e564c}
      .jy-media-box[data-jy-theme="dark"] .jy-mc-img-tag{color:#7cd4bc}
      .jy-mc-img-desc{margin:3px 0 0;font-size:12px}
      .jy-mc-file{display:flex;align-items:center;gap:7px;font-weight:650}
      .jy-mc-typing{font-size:11.5px;color:#5e6f69;padding-left:6px}
      .jy-mc-draft{display:flex;gap:7px;align-items:center;padding:7px 12px;border-top:1px solid rgba(128,128,128,.2);background:rgba(0,0,0,.03);font-size:12px;color:#62706b}
      .jy-mc-draft-tag{color:#c44545;font-weight:800}
      /* Feed */
      .jy-mf-shell{border-radius:14px;overflow:hidden;border:1px solid rgba(30,86,76,.22);background:#fbf9f3;box-shadow:0 8px 22px rgba(18,32,28,.1)}
      .jy-mf-shell.is-hku{border-color:rgba(104,64,154,.28);background:#faf8fd}
      .jy-media-box[data-jy-theme="dark"] .jy-mf-shell{background:#161e1b;border-color:rgba(143,190,167,.22)}
      .jy-media-box[data-jy-theme="dark"] .jy-mf-shell.is-hku{background:#181629;border-color:rgba(180,146,255,.26)}
      .jy-mf-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 13px;background:linear-gradient(120deg,#1e564c,#2c7568);color:#fff;font-size:12px}
      .jy-mf-shell.is-hku .jy-mf-head{background:linear-gradient(120deg,#6c2950,#3d2e7d)}
      .jy-mf-board{font-weight:800}
      .jy-mf-hot{font-size:11px;opacity:.92}
      .jy-mf-title{padding:10px 13px 2px;font-size:14.5px;font-weight:850}
      .jy-mf-meta{padding:0 13px 8px;font-size:11px;color:#64746e}
      .jy-media-box[data-jy-theme="dark"] .jy-mf-meta{color:#9caeb0}
      .jy-mf-floors{padding:0 11px 11px;display:grid;gap:7px}
      .jy-mf-floor{padding:8px 10px;border-radius:10px;background:#ffffff;border:1px solid rgba(128,128,128,.16)}
      .jy-mf-floor.is-op{border-left:3px solid #c97b36;background:#fffdf8}
      .jy-media-box[data-jy-theme="dark"] .jy-mf-floor{background:#1f2825;border-color:rgba(255,255,255,.08)}
      .jy-media-box[data-jy-theme="dark"] .jy-mf-floor.is-op{background:#232826}
      .jy-mf-fhead{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:4px;font-size:11.5px}
      .jy-mf-fno{font-weight:800;color:#c97b36}
      .jy-mf-nick{font-weight:750}
      .jy-mf-tag{padding:1px 6px;border-radius:999px;background:rgba(128,128,128,.14);font-size:10px;color:#556660}
      .jy-mf-tag.is-role{background:rgba(201,123,54,.18);color:#a65d1e;font-weight:800}
      .jy-media-box[data-jy-theme="dark"] .jy-mf-tag{color:#aebfb8}
      .jy-mf-fbody{font-size:13px;line-height:1.58;white-space:pre-wrap}
      .jy-mf-reply-tag{padding:1px 6px;border-radius:5px;background:rgba(30,86,76,.12);color:#1e564c;font-size:11px;font-weight:750}
      .jy-media-box[data-jy-theme="dark"] .jy-mf-reply-tag{background:rgba(124,212,188,.16);color:#8ce0c7}
      .jy-mf-media{margin-top:6px;padding:6px 9px;border-radius:8px;border:1px dashed rgba(128,128,128,.35);background:rgba(128,128,128,.07);display:flex;gap:7px;font-size:12px}
      .jy-mf-media-ico{font-weight:800;white-space:nowrap}
      .jy-mf-plain{font-size:12.5px;opacity:.88;padding:4px 6px}
      /* Parallel */
      .jy-mp-shell{border-radius:14px;overflow:hidden;border:1px solid rgba(196,162,101,.38);background:linear-gradient(155deg,#181c24,#12151c);color:#e9e4d8;box-shadow:0 10px 26px rgba(10,12,18,.32)}
      .jy-mp-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 13px;border-bottom:1px solid rgba(196,162,101,.24);background:rgba(196,162,101,.1)}
      .jy-mp-kicker{font-family:ui-serif,"Noto Serif SC","Songti SC",serif;font-size:11.5px;font-weight:800;letter-spacing:.08em;color:#e4c583}
      .jy-mp-lock{font-size:10.5px;color:#aeb6c4}
      .jy-mp-list{padding:10px 12px;display:grid;gap:10px}
      .jy-mp-scene{padding:9px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.04);display:grid;gap:7px}
      .jy-mp-shead{display:flex;gap:9px;align-items:center}
      .jy-mp-ava{width:36px;height:36px;flex:0 0 36px;border-radius:50%;overflow:hidden;border:1.5px solid rgba(228,197,131,.45);background:#2a3140;color:#e4c583;display:grid;place-items:center;font-weight:800}
      .jy-mp-ava img{width:100%;height:100%;object-fit:cover;object-position:50% 18%}
      .jy-mp-stop{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
      .jy-mp-who{font-size:13.5px;color:#f7eed9}
      .jy-mp-time,.jy-mp-place{padding:1px 7px;border-radius:999px;background:rgba(255,255,255,.09);font-size:10.5px;color:#cfd6e4}
      .jy-mp-mood{font-size:11px;color:#d6b97d;margin-top:2px}
      .jy-mp-text{margin:0;font-size:13px;line-height:1.7;color:#e3dfd4;white-space:pre-wrap}
      /* Fold */
      .jy-media-fold{margin:8px auto;max-width:640px;padding:6px 11px;border-radius:10px;border:1px solid rgba(128,128,128,.28);background:rgba(128,128,128,.06);font-size:12.5px}
      .jy-media-fold summary{cursor:pointer;font-weight:700;opacity:.85}
      .jy-media-fold-body{margin:8px 0 2px;white-space:pre-wrap;font:12px/1.6 "Noto Sans SC","PingFang SC",sans-serif;opacity:.9}
    `;
    if (!st.isConnected) doc.head.append(st);
  }

  injectStyle();
  scan();

  let raf = 0;
  const scheduleScan = () => {
    if (raf) return;
    raf = host.setTimeout(() => { raf = 0; scan(); }, 60);
  };
  const chatRoot = doc.getElementById('chat') || doc.body;
  const observer = typeof host.MutationObserver === 'function'
    ? new host.MutationObserver(scheduleScan)
    : null;
  observer?.observe(chatRoot, { childList: true, subtree: true });

  const onTheme = () => scan();
  const onAvatar = () => {
    doc.querySelectorAll('.jy-media-box').forEach(b => { b.dataset.jyMediaDone = ''; });
    scan();
  };
  host.addEventListener(THEME_EVENT, onTheme);
  host.addEventListener(AVATAR_EVENT, onAvatar);

  function destroy() {
    observer?.disconnect();
    if (raf) host.clearTimeout(raf);
    host.removeEventListener(THEME_EVENT, onTheme);
    host.removeEventListener(AVATAR_EVENT, onAvatar);
    doc.getElementById(STYLE_ID)?.remove();
    delete host[KEY];
  }

  host[KEY] = { scan, destroy };
  host.addEventListener('pagehide', destroy, { once: true });
})();
