// 暨阳正文媒介渲染器 v3.3：原生 DOM 零 iframe 渲染 <chat>/<wechat>、<feed>/<forum> 与 <parallel>，
// 支持流式实时增量更新（微任务同步 + 节点复用，防重复渲染闪烁），同步浅/深色主题与角色立绘头像，支持安全销毁。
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
    '徐苡晴': 'albums/v1/hku/xuyiqing.webp',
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
    '思琪': '黎思琪', 'Kelly': '黎思琪', '清岚': '傅清岚', '梁太': '傅清岚', 'Catherine': '傅清岚', 'Mrs. Leung': '傅清岚', '苡晴': '徐苡晴', 'Mina': '徐苡晴', 'Mina Hsu': '徐苡晴', '小晴': '徐苡晴',
    '阿浩': '许浩然', '子轩': '陈子轩', 'Marcus': '陈子轩',
  };

  const canonical = name => Object.hasOwn(DEFAULTS, name) ? name : (ALIASES[name] || name);

  function avatarFor(rawName) {
    const name = canonical(String(rawName || '').trim());
    try {
      const custom = host.localStorage?.getItem('jy-avatar:' + name);
      if (custom && /^(https?:\/\/|data:image\/)/.test(custom.trim())) return custom.trim();
    } catch (_) {}
    try {
      const mem = host.__jyAvatarCache && host.__jyAvatarCache[name];
      if (mem && /^(https?:\/\/|data:image\/)/.test(String(mem).trim())) return String(mem).trim();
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

  // 流式未闭合时裁掉末尾半截闭合标签（如 "</ch"），避免闪出半截标签文本。
  function cleanStreamingRaw(raw) {
    return String(raw || '').replace(/\s*<\/(?:c(?:h(?:a(?:t)?)?)?|w(?:e(?:c(?:h(?:a(?:t)?)?)?)?)?|f(?:e(?:e(?:d)?)?|o(?:r(?:u(?:m)?)?)?)?|p(?:a(?:r(?:a(?:l(?:l(?:e(?:l)?)?)?)?)?)?)?)?$/i, '');
  }

  function el(tag, cls, text) {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function paintAvatarNode(wrap, name) {
    const url = avatarFor(name);
    if (wrap.dataset.jyAvaName === name && wrap.dataset.jyAvaSrc === url) return;
    wrap.dataset.jyAvaName = name;
    wrap.dataset.jyAvaSrc = url;
    wrap.replaceChildren();
    if (url) {
      const img = doc.createElement('img');
      img.src = url;
      img.alt = name;
      img.decoding = 'async';
      img.onerror = () => { img.remove(); wrap.textContent = (name || '?').slice(0, 1); };
      wrap.append(img);
    } else {
      wrap.textContent = (name || '?').slice(0, 1);
    }
  }

  function makeAvatarNode(name, cls) {
    const wrap = el('div', cls || 'jy-mc-ava');
    paintAvatarNode(wrap, name);
    return wrap;
  }

  // ---- Chat 卡片增量渲染 ----
  function parseChatLine(line) {
    if (/^@time\s+(.+)$/i.test(line)) {
      return { kind: 'time', text: line.replace(/^@time\s+/i, '').trim() };
    }
    if (/^@系统\s+(.+)$/.test(line)) {
      return { kind: 'sys', text: line.replace(/^@系统\s+/, '').trim() };
    }
    const recallM = line.match(/^@撤回\s+(.+)$/);
    if (recallM) {
      return { kind: 'recall', who: recallM[1].trim() };
    }
    const claimM = line.match(/^@(领红包|收款)\s+(.+)$/);
    if (claimM) {
      return { kind: 'claim', action: claimM[1], who: claimM[2].trim() };
    }
    const msgM = line.match(/^([^：:]{1,24})[：:]\s*([\s\S]+)$/);
    if (!msgM) {
      return { kind: 'plain', text: line };
    }
    const sender = msgM[1].trim();
    let content = msgM[2].trim();
    let quote = null;
    const quoteM = content.match(/^\[引用\s*([^：\]]+)[：:]\s*([^\]]+)\]\s*([\s\S]*)$/);
    if (quoteM) {
      quote = { who: quoteM[1].trim(), text: quoteM[2].trim() };
      content = quoteM[3].trim();
    }
    const voiceM = content.match(/^\[语音\s*([^：\]]*)[：:]\s*([\s\S]+)\]$/);
    const imgM = content.match(/^\[(?:图片|表情包|贴纸|照片)[：:]\s*([\s\S]+)\]$/);
    const fileM = content.match(/^\[文件[：:]\s*([^\]]+)\]$/);
    const redM = content.match(/^\[红包[：:]\s*([\s\S]+)\]$/);
    const payM = content.match(/^\[转账\s*([^：\]]*)[：:]\s*([\s\S]+)\]$/);
    let subKind = 'text';
    if (voiceM) subKind = 'voice';
    else if (redM) subKind = 'red';
    else if (payM) subKind = 'pay';
    else if (imgM) subKind = 'img';
    else if (fileM) subKind = 'file';
    return {
      kind: 'msg',
      subKind,
      sender,
      isMe: sender === '我' || sender === '你' || sender === '主角',
      quote,
      content,
      voiceM, imgM, fileM, redM, payM,
    };
  }

  function buildChatItem(raw, parsed, historyBySender) {
    if (parsed.kind === 'time') {
      return { raw, kind: 'time', node: el('div', 'jy-mc-sys-time', parsed.text) };
    }
    if (parsed.kind === 'sys' || parsed.kind === 'plain') {
      return { raw, kind: parsed.kind, node: el('div', 'jy-mc-sys-note', parsed.text) };
    }
    if (parsed.kind === 'recall') {
      const prev = historyBySender.get(parsed.who);
      if (prev && !prev.recalled) {
        prev.recalled = true;
        prev.node.classList.add('jy-mc-recalled');
        const b = prev.node.querySelector('.jy-mc-bubble');
        if (b) b.textContent = '（消息已撤回）';
      }
      const label = `${parsed.who === '我' ? '你' : parsed.who}撤回了一条消息`;
      return { raw, kind: 'recall', who: parsed.who, node: el('div', 'jy-mc-sys-note', label) };
    }
    if (parsed.kind === 'claim') {
      const kind = parsed.action === '领红包' ? '领取了红包' : '已确认收款';
      return { raw, kind: 'claim', node: el('div', 'jy-mc-sys-note', `${parsed.who === '我' ? '你' : parsed.who}${kind}`) };
    }

    const row = el('div', 'jy-mc-row ' + (parsed.isMe ? 'is-me' : 'is-other'));
    if (!parsed.isMe) row.append(makeAvatarNode(parsed.sender, 'jy-mc-ava'));
    const col = el('div', 'jy-mc-col');
    if (!parsed.isMe) col.append(el('div', 'jy-mc-sender', parsed.sender));

    let bubble;
    if (parsed.subKind === 'voice') {
      bubble = el('button', 'jy-mc-bubble jy-mc-voice');
      bubble.type = 'button';
      const bar = el('span', 'jy-mc-voice-bar', `▶ 语音 ${parsed.voiceM[1].trim() || '5"'}`);
      const txt = el('span', 'jy-mc-voice-txt', parsed.voiceM[2].trim());
      bubble.append(bar, txt);
      bubble.addEventListener('click', () => bubble.classList.toggle('is-open'));
    } else if (parsed.subKind === 'red' || parsed.subKind === 'pay') {
      const isRed = parsed.subKind === 'red';
      bubble = el('div', 'jy-mc-bubble jy-mc-money ' + (isRed ? 'is-red' : 'is-pay'));
      bubble.append(
        el('div', 'jy-mc-money-main', isRed ? `🧧 ${parsed.redM[1].trim()}` : `💸 ${parsed.payM[1].trim() || '转账'}`),
        el('div', 'jy-mc-money-sub', isRed ? '微信红包 · 点击查看' : parsed.payM[2].trim())
      );
    } else if (parsed.subKind === 'img') {
      bubble = el('div', 'jy-mc-bubble jy-mc-imgcard');
      bubble.append(el('span', 'jy-mc-img-tag', '🖼 图片 / 表情'), el('p', 'jy-mc-img-desc', parsed.imgM[1].trim()));
    } else if (parsed.subKind === 'file') {
      bubble = el('div', 'jy-mc-bubble jy-mc-file');
      bubble.append(el('span', 'jy-mc-file-ico', '📄'), el('span', 'jy-mc-file-name', parsed.fileM[1].trim()));
    } else {
      bubble = el('div', 'jy-mc-bubble', parsed.content);
    }

    if (parsed.quote) {
      const quoteNode = el('div', 'jy-mc-quote', `${parsed.quote.who}：${parsed.quote.text}`);
      const stack = el('div', 'jy-mc-stack');
      stack.append(bubble, quoteNode);
      col.append(stack);
    } else {
      col.append(bubble);
    }
    row.append(col);
    const item = {
      raw,
      kind: 'msg',
      subKind: parsed.subKind,
      sender: parsed.sender,
      quoteSig: parsed.quote ? `${parsed.quote.who}|${parsed.quote.text}` : '',
      node: row,
      bubbleEl: bubble,
      recalled: false,
    };
    historyBySender.set(parsed.sender, item);
    return item;
  }

  function createChatState() {
    const shell = el('div', 'jy-mc-shell jy-mc-wx');
    shell.dataset.jyRendered = '1';
    const head = el('div', 'jy-mc-head');
    const badge = el('span', 'jy-mc-app-badge', '微信');
    const title = el('strong', 'jy-mc-title', '手机消息');
    head.append(badge, title);
    const list = el('div', 'jy-mc-body');
    shell.append(head, list);
    return {
      kind: 'chat',
      shell,
      badge,
      title,
      list,
      typingEl: null,
      draftEl: null,
      draftTxtEl: null,
      items: [],
      attrsSig: '',
      rawBody: null,
    };
  }

  function patchChatState(state, attrs, rawBody) {
    const appRaw = (attrs.app || '').trim();
    const isWa = /whatsapp|wa/i.test(appRaw) || /whatsapp/i.test(attrs.title || '');
    const isQq = /^qq/i.test(appRaw);
    const appLabel = appRaw || (isWa ? 'WhatsApp' : '微信');
    const themeKind = isWa ? 'wa' : isQq ? 'qq' : 'wx';
    const titleText = attrs.title || '手机消息';
    const draftText = attrs.draft || '';
    const attrsSig = `${themeKind}|${appLabel}|${titleText}|${draftText}`;

    if (state.attrsSig !== attrsSig) {
      state.shell.className = 'jy-mc-shell jy-mc-' + themeKind;
      if (state.badge.textContent !== appLabel) state.badge.textContent = appLabel;
      if (state.title.textContent !== titleText) state.title.textContent = titleText;
      if (draftText) {
        if (!state.draftEl) {
          const foot = el('div', 'jy-mc-draft');
          const txt = el('span', 'jy-mc-draft-txt', draftText);
          foot.append(el('span', 'jy-mc-draft-tag', '草稿'), txt);
          state.draftEl = foot;
          state.draftTxtEl = txt;
          state.shell.append(foot);
        } else if (state.draftTxtEl.textContent !== draftText) {
          state.draftTxtEl.textContent = draftText;
        }
      } else if (state.draftEl) {
        state.draftEl.remove();
        state.draftEl = null;
        state.draftTxtEl = null;
      }
      state.attrsSig = attrsSig;
    }

    if (state.rawBody === rawBody) return;
    state.rawBody = rawBody;

    const rawLines = String(rawBody || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const visibleLines = [];
    let hasTyping = false;
    for (const line of rawLines) {
      if (/^@输入中\b/.test(line) || /^@typing\b/i.test(line)) hasTyping = true;
      else visibleLines.push(line);
    }

    const historyBySender = new Map();
    const nextItems = [];
    let forceRebuildAfter = false;

    for (let i = 0; i < visibleLines.length; i++) {
      const line = visibleLines[i];
      const existing = !forceRebuildAfter ? state.items[i] : null;

      if (existing && existing.raw === line) {
        if (existing.kind === 'msg') {
          historyBySender.set(existing.sender, existing);
        } else if (existing.kind === 'recall') {
          const prev = historyBySender.get(existing.who);
          if (prev && !prev.recalled) {
            prev.recalled = true;
            prev.node.classList.add('jy-mc-recalled');
            const b = prev.node.querySelector('.jy-mc-bubble');
            if (b) b.textContent = '（消息已撤回）';
          }
        }
        nextItems.push(existing);
        continue;
      }

      const parsed = parseChatLine(line);
      const quoteSig = parsed.quote ? `${parsed.quote.who}|${parsed.quote.text}` : '';
      // 同发信人纯文本流式续写：原地只改 bubble.textContent，保留整行与头像 DOM 节点不闪烁。
      if (
        existing &&
        !existing.recalled &&
        existing.kind === 'msg' &&
        parsed.kind === 'msg' &&
        existing.subKind === 'text' &&
        parsed.subKind === 'text' &&
        existing.sender === parsed.sender &&
        existing.quoteSig === quoteSig
      ) {
        if (existing.bubbleEl.textContent !== parsed.content) {
          existing.bubbleEl.textContent = parsed.content;
        }
        existing.raw = line;
        historyBySender.set(existing.sender, existing);
        nextItems.push(existing);
        continue;
      }

      // 纯文本/时间/系统提示流式续写：原地更新 textContent。
      if (
        existing &&
        (existing.kind === 'plain' || existing.kind === 'time' || existing.kind === 'sys') &&
        existing.kind === parsed.kind
      ) {
        if (existing.node.textContent !== parsed.text) existing.node.textContent = parsed.text;
        existing.raw = line;
        nextItems.push(existing);
        continue;
      }

      // 若中途已撤回逻辑发生变化，后续条目需重建以保证撤回状态一致。
      if (existing && existing.kind === 'recall') forceRebuildAfter = true;

      const built = buildChatItem(line, parsed, historyBySender);
      if (state.items[i] && state.items[i].node.parentNode === state.list) {
        state.items[i].node.replaceWith(built.node);
      } else if (state.typingEl && state.typingEl.parentNode === state.list) {
        state.list.insertBefore(built.node, state.typingEl);
      } else {
        state.list.append(built.node);
      }
      nextItems.push(built);
    }

    for (let i = visibleLines.length; i < state.items.length; i++) {
      state.items[i].node.remove();
    }
    state.items = nextItems;

    if (hasTyping) {
      if (!state.typingEl) {
        const tip = el('div', 'jy-mc-typing');
        tip.append(el('span', '', '对方正在输入'), el('i', 'jy-mc-dots', '…'));
        state.typingEl = tip;
        state.list.append(tip);
      } else if (state.typingEl.parentNode !== state.list) {
        state.list.append(state.typingEl);
      }
    } else if (state.typingEl) {
      state.typingEl.remove();
      state.typingEl = null;
    }
  }

  // ---- Feed 卡片增量渲染 ----
  function parseFeedLine(line) {
    const m = line.match(/^(\d+L)\s+([^\[\]：:]+?)(?:\s*\[([^\]]+)\])?\s*[：:]\s*([\s\S]+)$/);
    if (!m) return { kind: 'plain', text: line };
    const [, floorNo, nickRaw, tagsRaw = '', bodyRaw] = m;
    const mediaMatches = [];
    const text = bodyRaw.trim().replace(/\[(附图|视频)[：:]\s*([^\]]+)\]/g, (_, kind, desc) => {
      mediaMatches.push({ kind, desc: desc.trim() });
      return '';
    }).trim();
    const replyM = text ? text.match(/^(回复\s*\d+L)[：:]\s*([\s\S]+)$/) : null;
    return {
      kind: 'floor',
      floorNo,
      nick: nickRaw.trim(),
      tagsRaw,
      isOp: floorNo === '1L' || /楼主|作者|OP/i.test(tagsRaw),
      text,
      replyTag: replyM ? replyM[1] : '',
      replyBody: replyM ? replyM[2] : '',
      mediaMatches,
      mediaSig: mediaMatches.map(x => `${x.kind}:${x.desc}`).join('|'),
    };
  }

  function buildFeedItem(raw, parsed) {
    if (parsed.kind === 'plain') {
      return { raw, kind: 'plain', node: el('div', 'jy-mf-plain', parsed.text) };
    }
    const card = el('div', 'jy-mf-floor' + (parsed.isOp ? ' is-op' : ''));
    const fhead = el('div', 'jy-mf-fhead');
    fhead.append(el('span', 'jy-mf-fno', parsed.floorNo), el('strong', 'jy-mf-nick', parsed.nick));
    if (parsed.tagsRaw) {
      parsed.tagsRaw.split('|').map(t => t.trim()).filter(Boolean).forEach(tag => {
        const isRole = /楼主|作者|OP/i.test(tag);
        fhead.append(el('span', 'jy-mf-tag' + (isRole ? ' is-role' : ''), tag));
      });
    }
    card.append(fhead);

    let bodyEl = null;
    if (parsed.text) {
      bodyEl = el('div', 'jy-mf-fbody');
      if (parsed.replyTag) {
        bodyEl.append(el('span', 'jy-mf-reply-tag', parsed.replyTag), doc.createTextNode(' ' + parsed.replyBody));
      } else {
        bodyEl.textContent = parsed.text;
      }
      card.append(bodyEl);
    }
    for (const item of parsed.mediaMatches) {
      const mbox = el('div', 'jy-mf-media');
      mbox.append(el('span', 'jy-mf-media-ico', item.kind === '视频' ? '🎬 视频画面' : '🖼 附图'), el('span', '', item.desc));
      card.append(mbox);
    }
    return {
      raw,
      kind: 'floor',
      headSig: `${parsed.floorNo}|${parsed.nick}|${parsed.tagsRaw}`,
      mediaSig: parsed.mediaSig,
      replyTag: parsed.replyTag,
      node: card,
      bodyEl,
    };
  }

  function createFeedState() {
    const shell = el('div', 'jy-mf-shell');
    shell.dataset.jyRendered = '1';
    const head = el('div', 'jy-mf-head');
    const boardEl = el('span', 'jy-mf-board', '校园社区');
    const hotEl = el('span', 'jy-mf-hot', '');
    head.append(boardEl, hotEl);
    const floors = el('div', 'jy-mf-floors');
    shell.append(head, floors);
    return {
      kind: 'feed',
      shell,
      head,
      boardEl,
      hotEl,
      titleEl: null,
      metaEl: null,
      floors,
      items: [],
      attrsSig: '',
      rawBody: null,
    };
  }

  function patchFeedState(state, attrs, rawBody) {
    const board = attrs.board || '校园社区';
    const hot = attrs.hot || '';
    const title = attrs.title || '';
    const meta = attrs.meta || '';
    const isHku = /hku|lihkg|ig|港大|西环|中环|铜锣湾/i.test(board + ' ' + meta);
    const attrsSig = `${isHku}|${board}|${hot}|${title}|${meta}`;

    if (state.attrsSig !== attrsSig) {
      state.shell.className = 'jy-mf-shell' + (isHku ? ' is-hku' : '');
      if (state.boardEl.textContent !== board) state.boardEl.textContent = board;
      if (state.hotEl.textContent !== hot) state.hotEl.textContent = hot;
      if (title) {
        if (!state.titleEl) {
          state.titleEl = el('div', 'jy-mf-title', title);
          state.head.after(state.titleEl);
        } else if (state.titleEl.textContent !== title) {
          state.titleEl.textContent = title;
        }
      } else if (state.titleEl) {
        state.titleEl.remove();
        state.titleEl = null;
      }
      if (meta) {
        if (!state.metaEl) {
          state.metaEl = el('div', 'jy-mf-meta', meta);
          (state.titleEl || state.head).after(state.metaEl);
        } else if (state.metaEl.textContent !== meta) {
          state.metaEl.textContent = meta;
        }
      } else if (state.metaEl) {
        state.metaEl.remove();
        state.metaEl = null;
      }
      state.attrsSig = attrsSig;
    }

    if (state.rawBody === rawBody) return;
    state.rawBody = rawBody;

    const lines = String(rawBody || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const nextItems = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const existing = state.items[i];
      if (existing && existing.raw === line) {
        nextItems.push(existing);
        continue;
      }
      const parsed = parseFeedLine(line);
      if (
        existing &&
        existing.kind === 'plain' &&
        parsed.kind === 'plain'
      ) {
        if (existing.node.textContent !== parsed.text) existing.node.textContent = parsed.text;
        existing.raw = line;
        nextItems.push(existing);
        continue;
      }
      const headSig = parsed.kind === 'floor' ? `${parsed.floorNo}|${parsed.nick}|${parsed.tagsRaw}` : '';
      if (
        existing &&
        existing.kind === 'floor' &&
        parsed.kind === 'floor' &&
        existing.headSig === headSig &&
        existing.mediaSig === parsed.mediaSig &&
        existing.replyTag === parsed.replyTag &&
        existing.bodyEl &&
        parsed.text
      ) {
        if (parsed.replyTag) {
          const textNode = existing.bodyEl.lastChild;
          const nextTxt = ' ' + parsed.replyBody;
          if (textNode && textNode.nodeType === 3) {
            if (textNode.textContent !== nextTxt) textNode.textContent = nextTxt;
          } else {
            existing.bodyEl.replaceChildren(el('span', 'jy-mf-reply-tag', parsed.replyTag), doc.createTextNode(nextTxt));
          }
        } else if (existing.bodyEl.textContent !== parsed.text) {
          existing.bodyEl.textContent = parsed.text;
        }
        existing.raw = line;
        nextItems.push(existing);
        continue;
      }
      const built = buildFeedItem(line, parsed);
      if (existing && existing.node.parentNode === state.floors) {
        existing.node.replaceWith(built.node);
      } else {
        state.floors.append(built.node);
      }
      nextItems.push(built);
    }

    for (let i = lines.length; i < state.items.length; i++) {
      state.items[i].node.remove();
    }
    state.items = nextItems;
  }

  // ---- Parallel 平行视角增量渲染 ----
  function createParallelState() {
    const shell = el('div', 'jy-mp-shell');
    shell.dataset.jyRendered = '1';
    const head = el('div', 'jy-mp-head');
    head.append(
      el('span', 'jy-mp-kicker', 'PARALLEL CUT · 平行视角'),
      el('span', 'jy-mp-lock', '仅玩家可见 · 正文角色不知情')
    );
    const list = el('div', 'jy-mp-list');
    shell.append(head, list);
    return {
      kind: 'parallel',
      shell,
      list,
      items: [],
      attrsSig: '',
      rawBody: null,
    };
  }

  function buildParallelScene(seg) {
    const item = el('article', 'jy-mp-scene');
    const shead = el('div', 'jy-mp-shead');
    const ava = makeAvatarNode(seg.who, 'jy-mp-ava');
    shead.append(ava);
    const meta = el('div', 'jy-mp-smeta');
    const top = el('div', 'jy-mp-stop');
    const whoEl = el('strong', 'jy-mp-who', seg.who);
    top.append(whoEl);
    const timeEl = seg.time ? el('span', 'jy-mp-time', seg.time) : null;
    const placeEl = seg.place ? el('span', 'jy-mp-place', seg.place) : null;
    if (timeEl) top.append(timeEl);
    if (placeEl) top.append(placeEl);
    meta.append(top);
    const moodEl = seg.mood ? el('div', 'jy-mp-mood', seg.mood) : null;
    if (moodEl) meta.append(moodEl);
    shead.append(meta);
    const textEl = el('p', 'jy-mp-text', seg.text);
    item.append(shead, textEl);
    return {
      who: seg.who,
      headSig: `${seg.who}|${seg.time}|${seg.place}|${seg.mood}`,
      text: seg.text,
      node: item,
      ava,
      meta,
      top,
      timeEl,
      placeEl,
      moodEl,
      textEl,
    };
  }

  function patchParallelState(state, _attrs, rawBody) {
    if (state.rawBody === rawBody) return;
    state.rawBody = rawBody;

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

    const nextItems = [];
    for (let i = 0; i < blocks.length; i++) {
      const seg = blocks[i];
      seg.text = seg.lines.join('\n');
      const headSig = `${seg.who}|${seg.time}|${seg.place}|${seg.mood}`;
      const existing = state.items[i];

      if (existing && existing.headSig === headSig && existing.text === seg.text) {
        nextItems.push(existing);
        continue;
      }

      if (existing && existing.who === seg.who) {
        if (existing.headSig !== headSig) {
          if (seg.time) {
            if (!existing.timeEl) {
              existing.timeEl = el('span', 'jy-mp-time', seg.time);
              existing.top.append(existing.timeEl);
            } else if (existing.timeEl.textContent !== seg.time) {
              existing.timeEl.textContent = seg.time;
            }
          } else if (existing.timeEl) {
            existing.timeEl.remove();
            existing.timeEl = null;
          }
          if (seg.place) {
            if (!existing.placeEl) {
              existing.placeEl = el('span', 'jy-mp-place', seg.place);
              existing.top.append(existing.placeEl);
            } else if (existing.placeEl.textContent !== seg.place) {
              existing.placeEl.textContent = seg.place;
            }
          } else if (existing.placeEl) {
            existing.placeEl.remove();
            existing.placeEl = null;
          }
          if (seg.mood) {
            if (!existing.moodEl) {
              existing.moodEl = el('div', 'jy-mp-mood', seg.mood);
              existing.meta.append(existing.moodEl);
            } else if (existing.moodEl.textContent !== seg.mood) {
              existing.moodEl.textContent = seg.mood;
            }
          } else if (existing.moodEl) {
            existing.moodEl.remove();
            existing.moodEl = null;
          }
          existing.headSig = headSig;
        }
        if (existing.textEl.textContent !== seg.text) {
          existing.textEl.textContent = seg.text;
        }
        existing.text = seg.text;
        nextItems.push(existing);
        continue;
      }

      const built = buildParallelScene(seg);
      if (existing && existing.node.parentNode === state.list) {
        existing.node.replaceWith(built.node);
      } else {
        state.list.append(built.node);
      }
      nextItems.push(built);
    }

    for (let i = blocks.length; i < state.items.length; i++) {
      state.items[i].node.remove();
    }
    state.items = nextItems;
  }

  // ---- 卡片缓存与微任务同步 ----
  const cardCache = new Map();
  let syncing = false;
  let observer = null;
  const subscriptions = [];

  function boxKind(box) {
    if (box.classList.contains('jy-media-chat')) return 'chat';
    if (box.classList.contains('jy-media-feed')) return 'feed';
    if (box.classList.contains('jy-media-parallel')) return 'parallel';
    return '';
  }

  function normalizeCustomClasses(root) {
    if (!root || !root.querySelectorAll) return;
    const targets = [];
    if (root.matches?.('.custom-jy-media-box:not(.jy-media-box), .custom-jy-media-fold:not(.jy-media-fold)')) {
      targets.push(root);
    }
    root.querySelectorAll('.custom-jy-media-box:not(.jy-media-box), .custom-jy-media-fold:not(.jy-media-fold)').forEach(n => targets.push(n));
    for (const elRoot of targets) {
      for (const node of [elRoot, ...elRoot.children]) {
        for (const cls of node.classList) {
          if (cls.startsWith('custom-jy-media-')) node.classList.add(cls.slice('custom-'.length));
        }
      }
    }
  }

  function scanScope(root, theme) {
    if (!root || !root.isConnected) return;
    normalizeCustomClasses(root);
    const counters = new Map();
    const boxes = root.matches?.('.jy-media-box') ? [root] : [...root.querySelectorAll('.jy-media-box')];
    for (const box of boxes) {
      const kind = boxKind(box);
      if (!kind) continue;
      const mes = box.closest('.mes');
      const scopeKey = mes ? 'mes:' + (mes.getAttribute('mesid') || 'x') : '__root__';
      const counterKey = scopeKey + '|' + kind;
      const idx = counters.get(counterKey) || 0;
      counters.set(counterKey, idx + 1);
      const cacheKey = `${counterKey}|${idx}`;

      const rawNode = box.querySelector('.jy-media-raw');
      if (!rawNode) {
        box.dataset.jyTheme = theme;
        continue;
      }
      const metaNode = box.querySelector('.jy-media-meta');
      const attrs = parseAttrs(metaNode ? metaNode.textContent : '');
      const rawBody = cleanStreamingRaw(rawNode.textContent || '');

      let state = cardCache.get(cacheKey);
      if (!state || state.kind !== kind) {
        state = kind === 'chat' ? createChatState() : kind === 'feed' ? createFeedState() : createParallelState();
        cardCache.set(cacheKey, state);
      }

      if (kind === 'chat') patchChatState(state, attrs, rawBody);
      else if (kind === 'feed') patchFeedState(state, attrs, rawBody);
      else patchParallelState(state, attrs, rawBody);

      box.dataset.jyMediaDone = '1';
      box.dataset.jyTheme = theme;
      if (box.firstChild !== state.shell || box.childNodes.length !== 1) {
        box.replaceChildren(state.shell);
      }
    }

    const folds = root.matches?.('.jy-media-fold') ? [root] : [...root.querySelectorAll('.jy-media-fold')];
    for (const f of folds) f.dataset.jyTheme = theme;
  }

  function pruneCache() {
    const liveMesIds = new Set();
    doc.querySelectorAll('#chat .mes[mesid]').forEach(m => liveMesIds.add('mes:' + m.getAttribute('mesid')));
    for (const [key, state] of cardCache) {
      if (key.startsWith('mes:')) {
        const prefix = key.slice(0, key.indexOf('|'));
        if (!liveMesIds.has(prefix)) cardCache.delete(key);
      } else if (!state.shell.isConnected) {
        cardCache.delete(key);
      }
    }
  }

  function runGuarded(fn) {
    if (syncing) return;
    syncing = true;
    try {
      fn();
    } finally {
      observer?.takeRecords?.();
      syncing = false;
    }
  }

  function scan() {
    runGuarded(() => {
      const chatRoot = doc.getElementById('chat') || doc.body;
      scanScope(chatRoot, currentTheme());
      pruneCache();
    });
  }

  function onMutations(records) {
    if (syncing) return;
    const scopes = new Set();
    for (const rec of records) {
      const target = rec.target;
      if (!target || target.nodeType !== 1) continue;
      // 忽略正文对白与已渲染媒介外壳内部的变动，避免与正文对白脚本互相触发。
      if (target.closest?.('[data-jy-dialogue-render],[data-jy-dialogue-source],[data-jy-scene],[data-jy-clock],.jy-mc-shell,.jy-mf-shell,.jy-mp-shell')) {
        continue;
      }
      const mesText = target.closest?.('.mes_text');
      if (mesText) {
        scopes.add(mesText);
        continue;
      }
      const chatRoot = doc.getElementById('chat') || doc.body;
      if (target === chatRoot || chatRoot.contains(target)) {
        scopes.add(target);
      }
    }
    if (!scopes.size) return;
    const theme = currentTheme();
    runGuarded(() => {
      for (const scope of scopes) scanScope(scope, theme);
    });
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

  const chatRoot = doc.getElementById('chat') || doc.body;
  observer = typeof host.MutationObserver === 'function'
    ? new host.MutationObserver(onMutations)
    : null;
  observer?.observe(chatRoot, { childList: true, subtree: true });

  scan();

  const onTheme = () => scan();
  const onAvatar = () => {
    runGuarded(() => {
      for (const state of cardCache.values()) {
        state.shell.querySelectorAll('[data-jy-ava-name]').forEach(wrap => {
          paintAvatarNode(wrap, wrap.dataset.jyAvaName);
        });
      }
      doc.querySelectorAll('.jy-media-box [data-jy-ava-name]').forEach(wrap => {
        paintAvatarNode(wrap, wrap.dataset.jyAvaName);
      });
    });
  };
  const onChatReset = () => {
    cardCache.clear();
    scan();
  };
  if (typeof eventOn === 'function') {
    subscriptions.push(eventOn('chat_id_changed', onChatReset));
    subscriptions.push(eventOn('generation_ended', scan));
    subscriptions.push(eventOn('message_swiped', scan));
  }
  host.addEventListener(THEME_EVENT, onTheme);
  host.addEventListener(AVATAR_EVENT, onAvatar);

  function destroy() {
    observer?.disconnect();
    observer = null;
    cardCache.clear();
    for (const sub of subscriptions) sub?.stop?.();
    subscriptions.length = 0;
    host.removeEventListener(THEME_EVENT, onTheme);
    host.removeEventListener(AVATAR_EVENT, onAvatar);
    doc.getElementById(STYLE_ID)?.remove();
    delete host[KEY];
  }

  host[KEY] = { scan, destroy };
  host.addEventListener('pagehide', destroy, { once: true });
})();
