// 青春校园物语 · 在场人物派对桌面小游戏 DLC v3.3
// 支持：吹牛摇骰子 / 抽鬼牌 / 快局德州扑克（2~4人，前端本地结算 + 战报一键填入输入框）
(() => {
  'use strict';
  let host = window;
  try { if (window.top.document) host = window.top; } catch (_) {}
  const doc = host.document;
  const KEY = '__jyPartyGame';
  const STYLE_ID = 'jy-party-game-style';
  const MODAL_ID = 'jy-party-game-modal';
  const THEME_KEY = 'jy-status-theme';

  host[KEY]?.destroy?.();

  const HKU_CHARS = ['梁芷澄', '周嘉欣', '林清禾', '顾以宁', '沈砚秋', '伊丽莎白', '叶咏诗', '陆舒然', '黎思琪', '傅清岚'];
  const JY_CHARS = ['苏晚棠', '温书语', '沈若微', '许念安', '陈芷汀', '慕佳芊', '虞淑婉', '云清晏', '谢昭宁'];

  function api(name) {
    try { if (typeof host[name] === 'function') return host[name]; } catch (_) {}
    try { if (typeof globalThis[name] === 'function') return globalThis[name]; } catch (_) {}
    return null;
  }

  function readLiveStat() {
    const read = api('getVariables');
    let floorId = -1;
    try {
      const chat = host.SillyTavern?.getContext?.()?.chat;
      if (Array.isArray(chat) && chat.length > 0) floorId = chat.length - 1;
    } catch (_) {}
    if (read && floorId >= 0) {
      for (let i = floorId; i >= 0; i--) {
        try {
          const stat = read({ type: 'message', message_id: i })?.stat_data;
          if (stat && typeof stat === 'object') return { stat, floorId: i };
        } catch (_) {}
      }
    }
    return { stat: null, floorId: -1 };
  }

  function detectContext() {
    const { stat, floorId } = readLiveStat();
    const rawCampus = String(stat?.世界?.当前校区 || '').trim();
    const isHku = rawCampus === '香港大学' || (Boolean(stat?.梁芷澄) && !stat?.苏晚棠);
    const pool = isHku ? HKU_CHARS : JY_CHARS;
    const present = [];
    const roster = [];
    for (const name of pool) {
      const ch = stat?.[name];
      if (!ch && stat && Object.keys(stat).length > 3) continue;
      const item = {
        name,
        present: ch?.是否在场 === true,
        affection: Number(ch?.好感度 || 0),
        stage: String(ch?.关系阶段 || ''),
        top: String(ch?.当前上装 || ''),
        bottom: String(ch?.当前下装 || ''),
      };
      roster.push(item);
      if (item.present) present.push(item);
    }
    const fallbackRoster = roster.length ? roster : pool.slice(0, 6).map(name => ({ name, present: false, affection: 0, stage: '', top: '', bottom: '' }));
    return {
      stat, floorId,
      campus: isHku ? '香港大学' : '暨阳中学',
      currency: isHku ? 'HKD' : 'CNY',
      playerName: String(stat?.主角?.姓名 || '').trim() || '主角',
      location: String(stat?.世界?.当前位置 || '').trim() || (isHku ? '兰桂坊 / 舍堂' : '聚会桌面'),
      present,
      roster: fallbackRoster,
    };
  }

  function isDark() {
    try {
      const saved = host.localStorage?.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return doc.documentElement.dataset.jyTheme === 'dark';
    } catch (_) { return false; }
  }

  function appendToComposer(text) {
    const input = doc.querySelector('#send_textarea') || doc.querySelector('textarea[placeholder*="输入"]');
    if (!input) return false;
    const prev = String(input.value || '').trim();
    const next = prev ? `${prev}\n${text}` : text;
    const setter = Object.getOwnPropertyDescriptor(host.HTMLTextAreaElement?.prototype || {}, 'value')?.set;
    if (setter) setter.call(input, next);
    else input.value = next;
    input.dispatchEvent(new host.Event('input', { bubbles: true }));
    input.dispatchEvent(new host.Event('change', { bubbles: true }));
    input.focus();
    return true;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const SUITS = ['♠', '♥', '♣', '♦'];
  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const DIE_FACES = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

  function rankVal(r) { return RANKS.indexOf(r) + 2; }
  function fmtCard(c) { return c.joker ? '🃏 JOKER' : `${c.suit}${c.rank}`; }
  function isRedCard(c) { return !c.joker && (c.suit === '♥' || c.suit === '♦'); }

  // 7张牌评估最佳5张德州扑克牌型（返回 [level, ...tiebreakers, label]）
  function eval5(cards) {
    const vals = cards.map(c => rankVal(c.rank)).sort((a, b) => b - a);
    const flush = cards.every(c => c.suit === cards[0].suit);
    const uniq = [...new Set(vals)];
    let straightHigh = 0;
    if (uniq.length === 5) {
      if (uniq[0] - uniq[4] === 4) straightHigh = uniq[0];
      else if (uniq[0] === 14 && uniq[1] === 5 && uniq[4] === 2) straightHigh = 5;
    }
    const counts = new Map();
    for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
    const groups = [...counts.entries()].sort((a, b) => (b[1] - a[1]) || (b[0] - a[0]));
    if (flush && straightHigh === 14) return { score: [9, 14], label: '皇家同花顺' };
    if (flush && straightHigh) return { score: [8, straightHigh], label: '同花顺' };
    if (groups[0][1] === 4) return { score: [7, groups[0][0], groups[1][0]], label: '四条' };
    if (groups[0][1] === 3 && groups[1][1] === 2) return { score: [6, groups[0][0], groups[1][0]], label: '葫芦' };
    if (flush) return { score: [5, ...vals], label: '同花' };
    if (straightHigh) return { score: [4, straightHigh], label: '顺子' };
    if (groups[0][1] === 3) return { score: [3, groups[0][0], groups[1][0], groups[2][0]], label: '三条' };
    if (groups[0][1] === 2 && groups[1][1] === 2) return { score: [2, groups[0][0], groups[1][0], groups[2][0]], label: '两对' };
    if (groups[0][1] === 2) return { score: [1, groups[0][0], groups[1][0], groups[2][0], groups[3][0]], label: '一对' };
    return { score: [0, ...vals], label: '高牌' };
  }

  function cmpScore(a, b) {
    const n = Math.max(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const diff = (a[i] || 0) - (b[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  function evalBest7(cards) {
    let best = null;
    const n = cards.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        for (let k = j + 1; k < n; k++) {
          for (let l = k + 1; l < n; l++) {
            for (let m = l + 1; m < n; m++) {
              const cur = eval5([cards[i], cards[j], cards[k], cards[l], cards[m]]);
              if (!best || cmpScore(cur.score, best.score) > 0) best = cur;
            }
          }
        }
      }
    }
    return best || { score: [0], label: '高牌' };
  }

  function injectStyle() {
    const st = doc.getElementById(STYLE_ID) || doc.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      #${MODAL_ID}{position:fixed;inset:0;z-index:2147483200;display:grid;place-items:center;padding:14px;background:rgba(12,18,16,.66);backdrop-filter:blur(4px);font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif}
      #${MODAL_ID}[hidden]{display:none}
      #${MODAL_ID} *{box-sizing:border-box}
      #${MODAL_ID} .jy-pg-card{--bg:#faf7f0;--panel:#ffffff;--wash:#f1ece1;--line:rgba(30,86,76,.22);--ink:#1d2825;--muted:#5c6e67;--pri:#1e564c;--acc:#c97b36;width:min(640px,100%);max-height:min(88vh,740px);display:grid;grid-template-rows:auto minmax(0,1fr) auto;border-radius:16px;border:1px solid var(--line);background:var(--bg);color:var(--ink);box-shadow:0 24px 60px rgba(0,0,0,.38);overflow:hidden}
      #${MODAL_ID}[data-campus="香港大学"] .jy-pg-card{--bg:#f8f6fc;--wash:#efeaf8;--line:rgba(95,52,140,.24);--pri:#5b2e7a;--acc:#c86a38}
      #${MODAL_ID}[data-theme="dark"] .jy-pg-card{--bg:#131a18;--panel:#1a2420;--wash:#1f2c27;--line:rgba(143,190,167,.24);--ink:#e9efe9;--muted:#9fb4aa;--pri:#4eb39c;--acc:#e4a45a}
      #${MODAL_ID}[data-campus="香港大学"][data-theme="dark"] .jy-pg-card{--bg:#141526;--panel:#1c1e36;--wash:#242747;--line:rgba(180,146,255,.26);--pri:#c4a6ff;--acc:#f5b461}
      #${MODAL_ID} .jy-pg-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;background:var(--pri);color:#fff}
      #${MODAL_ID}[data-campus="香港大学"] .jy-pg-head{background:linear-gradient(125deg,#732349,#3c2c7a)}
      #${MODAL_ID} .jy-pg-head h3{margin:0;font-size:15px;font-weight:850}
      #${MODAL_ID} .jy-pg-close{width:30px;height:30px;border:1px solid rgba(255,255,255,.35);border-radius:8px;background:rgba(255,255,255,.14);color:#fff;font-size:16px;cursor:pointer}
      #${MODAL_ID} .jy-pg-body{padding:14px 16px;overflow:auto;display:grid;gap:12px;align-content:start}
      #${MODAL_ID} .jy-pg-box{padding:11px 12px;border-radius:12px;border:1px solid var(--line);background:var(--panel);display:grid;gap:8px}
      #${MODAL_ID} .jy-pg-label{font-size:12px;font-weight:800;color:var(--pri)}
      #${MODAL_ID} .jy-pg-chips{display:flex;flex-wrap:wrap;gap:6px}
      #${MODAL_ID} .jy-pg-chip{padding:6px 11px;border-radius:999px;border:1px solid var(--line);background:var(--wash);color:var(--ink);font:inherit;font-size:12px;font-weight:700;cursor:pointer}
      #${MODAL_ID} .jy-pg-chip[aria-pressed="true"]{border-color:var(--pri);background:var(--pri);color:#fff}
      #${MODAL_ID} .jy-pg-btn{padding:8px 14px;border-radius:9px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}
      #${MODAL_ID} .jy-pg-btn.primary{background:var(--pri);border-color:var(--pri);color:#fff}
      #${MODAL_ID} .jy-pg-btn.accent{background:var(--acc);border-color:var(--acc);color:#fff}
      #${MODAL_ID} .jy-pg-btn:disabled{opacity:.48;cursor:not-allowed}
      #${MODAL_ID} .jy-pg-log{max-height:132px;overflow:auto;padding:8px 10px;border-radius:9px;background:var(--wash);font-size:12px;line-height:1.6;display:grid;gap:3px}
      #${MODAL_ID} .jy-pg-table{display:grid;gap:8px}
      #${MODAL_ID} .jy-pg-seat{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--wash);font-size:12.5px}
      #${MODAL_ID} .jy-pg-dice{display:flex;gap:6px;font-size:24px;line-height:1}
      #${MODAL_ID} .jy-pg-cards{display:flex;flex-wrap:wrap;gap:6px}
      #${MODAL_ID} .jy-pg-card-tile{padding:6px 9px;border-radius:8px;border:1px solid var(--line);background:var(--panel);font-weight:850;font-size:13px;min-width:44px;text-align:center}
      #${MODAL_ID} .jy-pg-card-tile.is-red{color:#c93c3c}
      #${MODAL_ID} .jy-pg-card-tile.is-back{background:linear-gradient(135deg,var(--pri),var(--acc));color:#fff;cursor:pointer}
      #${MODAL_ID} .jy-pg-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
      #${MODAL_ID} .jy-pg-row input,#${MODAL_ID} .jy-pg-row select{padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font:inherit;font-size:12.5px}
      #${MODAL_ID} .jy-pg-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 16px;border-top:1px solid var(--line);background:var(--wash)}
      #${MODAL_ID} .jy-pg-note{font-size:11.5px;color:var(--muted)}
    `;
    if (!st.isConnected) doc.head.append(st);
  }

  let modal = null;
  let session = null;

  function ensureModal() {
    injectStyle();
    if (modal && modal.isConnected) return modal;
    doc.getElementById(MODAL_ID)?.remove();
    modal = doc.createElement('div');
    modal.id = MODAL_ID;
    modal.hidden = true;
    modal.innerHTML = `
      <div class="jy-pg-card" role="dialog" aria-modal="true" aria-label="聚会桌面小游戏">
        <div class="jy-pg-head">
          <h3 data-pg-title>聚会桌面小游戏 · 骰子 / 抽鬼牌 / 德州</h3>
          <button type="button" class="jy-pg-close" data-pg-close aria-label="关闭">×</button>
        </div>
        <div class="jy-pg-body" data-pg-body></div>
        <div class="jy-pg-foot">
          <span class="jy-pg-note" data-pg-note>前端即时结算，结束后一键把战报填入输入框交由正文演绎。</span>
          <div class="jy-pg-row" data-pg-foot-actions></div>
        </div>
      </div>`;
    modal.addEventListener('click', e => {
      if (e.target === modal || e.target.closest('[data-pg-close]')) close();
    });
    doc.body.append(modal);
    return modal;
  }

  function close() {
    if (modal) modal.hidden = true;
  }

  function buildReport(result) {
    const ctx = session.ctx;
    const loserObj = ctx.roster.find(r => r.name === result.loser);
    const outfit = loserObj && (loserObj.top || loserObj.bottom)
      ? [loserObj.top, loserObj.bottom].filter(Boolean).join(' + ')
      : '见当前状态栏';
    const stakeMap = {
      treat: `输家请客（约 ${session.amount} ${ctx.currency}，待正文付款结算）`,
      truth: '真心话 / 大冒险（由赢家出题）',
      favor: '答应赢家一个不过线的条件',
      strip: `私密脱衣赌约（输家当前穿戴：${outfit}；是否履约按性格与边界由正文演绎）`,
    };
    const participants = [ctx.playerName, ...session.opponents].join('、');
    return [
      `[聚会小游戏战报] 游戏：${result.gameName}｜地点：${ctx.location}`,
      `参与者：${participants}｜胜者：${result.winner}｜输家：${result.loser}`,
      `彩头：${stakeMap[session.stake] || stakeMap.truth}`,
      `关键一幕：${result.highlight}`,
      `请承接这局结果自然演绎现场反应与赌约兑现，不要替我替补决定。`,
    ].join('\n');
  }

  function renderLobby() {
    const body = modal.querySelector('[data-pg-body]');
    const foot = modal.querySelector('[data-pg-foot-actions]');
    const ctx = session.ctx;
    body.innerHTML = '';
    foot.innerHTML = '';

    const gameBox = doc.createElement('div');
    gameBox.className = 'jy-pg-box';
    gameBox.innerHTML = `<div class="jy-pg-label">1. 选择桌面游戏</div><div class="jy-pg-chips" data-pick-game></div>`;
    const games = [
      ['dice', '🎲 吹牛摇骰子'],
      ['oldmaid', '🃏 抽鬼牌'],
      ['holdem', '♠ 快局德州扑克'],
    ];
    for (const [id, label] of games) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'jy-pg-chip';
      b.textContent = label;
      b.setAttribute('aria-pressed', String(session.game === id));
      b.onclick = () => { session.game = id; renderLobby(); };
      gameBox.querySelector('[data-pick-game]').append(b);
    }
    body.append(gameBox);

    const oppBox = doc.createElement('div');
    oppBox.className = 'jy-pg-box';
    const presentNames = ctx.present.map(r => r.name);
    oppBox.innerHTML = `<div class="jy-pg-label">2. 选择同桌对手（1~3人；${presentNames.length ? '已自动勾选在场角色' : '当前无在场记录，可自由点选'}）</div><div class="jy-pg-chips" data-pick-opp></div>`;
    for (const r of ctx.roster) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'jy-pg-chip';
      b.textContent = r.name + (r.present ? ' · 在场' : '');
      const on = session.opponents.includes(r.name);
      b.setAttribute('aria-pressed', String(on));
      b.onclick = () => {
        if (on) {
          if (session.opponents.length > 1) session.opponents = session.opponents.filter(n => n !== r.name);
        } else if (session.opponents.length < 3) {
          session.opponents = session.opponents.concat([r.name]);
        }
        renderLobby();
      };
      oppBox.querySelector('[data-pick-opp]').append(b);
    }
    body.append(oppBox);

    const stakeBox = doc.createElement('div');
    stakeBox.className = 'jy-pg-box';
    stakeBox.innerHTML = `<div class="jy-pg-label">3. 彩头约定</div><div class="jy-pg-chips" data-pick-stake></div>`;
    const stakes = [
      ['truth', '真心话 / 大冒险'],
      ['treat', `请客（${session.amount} ${ctx.currency}）`],
      ['favor', '答应一个条件'],
      ['strip', '私密脱衣赌约'],
    ];
    for (const [id, label] of stakes) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'jy-pg-chip';
      b.textContent = label;
      b.setAttribute('aria-pressed', String(session.stake === id));
      b.onclick = () => { session.stake = id; renderLobby(); };
      stakeBox.querySelector('[data-pick-stake]').append(b);
    }
    if (session.stake === 'treat') {
      const amtRow = doc.createElement('div');
      amtRow.className = 'jy-pg-row';
      amtRow.innerHTML = `<span class="jy-pg-note">预算金额（${ctx.currency}）：</span><input type="number" min="10" max="10000" step="10" value="${session.amount}" style="width:96px">`;
      amtRow.querySelector('input').oninput = e => {
        const v = Number(e.target.value);
        if (Number.isFinite(v) && v >= 10) session.amount = Math.round(v);
      };
      stakeBox.append(amtRow);
    }
    body.append(stakeBox);

    const startBtn = doc.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'jy-pg-btn primary';
    startBtn.textContent = '发牌 / 开盅开局';
    startBtn.disabled = !session.opponents.length;
    startBtn.onclick = () => startGame();
    foot.append(startBtn);
  }

  function renderFinished(result) {
    const body = modal.querySelector('[data-pg-body]');
    const foot = modal.querySelector('[data-pg-foot-actions]');
    const report = buildReport(result);
    const box = doc.createElement('div');
    box.className = 'jy-pg-box';
    box.innerHTML = `
      <div class="jy-pg-label">本局结算 · ${result.gameName}</div>
      <div><strong>胜者：</strong>${result.winner}　｜　<strong>输家：</strong>${result.loser}</div>
      <div class="jy-pg-note">${result.highlight}</div>
      <textarea rows="5" style="width:100%;padding:8px;border-radius:8px;border:1px solid var(--line);background:var(--wash);color:var(--ink);font:12px/1.5 inherit"></textarea>`;
    box.querySelector('textarea').value = report;
    body.append(box);

    foot.innerHTML = '';
    const replay = doc.createElement('button');
    replay.type = 'button';
    replay.className = 'jy-pg-btn';
    replay.textContent = '再来一局';
    replay.onclick = () => renderLobby();

    const sendBtn = doc.createElement('button');
    sendBtn.type = 'button';
    sendBtn.className = 'jy-pg-btn primary';
    sendBtn.textContent = '填入聊天输入框并回到正文';
    sendBtn.onclick = () => {
      const txt = box.querySelector('textarea').value.trim();
      const ok = appendToComposer(txt);
      modal.querySelector('[data-pg-note]').textContent = ok
        ? '战报已填入聊天输入框，直接发送即可由正文演绎！'
        : '未找到酒馆输入框，请手动复制上方战报。';
      if (ok) close();
    };
    foot.append(replay, sendBtn);
  }

  // ---- 游戏 1：吹牛摇骰子 ----
  function startDice() {
    const players = [session.ctx.playerName, ...session.opponents].map((name, i) => ({
      name, isMe: i === 0,
      dice: Array.from({ length: 5 }, () => 1 + Math.floor(Math.random() * 6)),
    }));
    const state = {
      players,
      turn: 0,
      bid: null, // { qty, face, by }
      zhai: false,
      log: ['全桌摇盅落定，每人 5 颗骰子（1 点未喊斋时为万能点）。'],
      finished: null,
    };

    function countFace(face, zhai) {
      let total = 0;
      for (const p of state.players) {
        for (const d of p.dice) {
          if (d === face || (!zhai && face !== 1 && d === 1)) total++;
        }
      }
      return total;
    }

    function challenge(challengerIdx) {
      const challenger = state.players[challengerIdx];
      const bidder = state.players[state.bid.by];
      const actual = countFace(state.bid.face, state.zhai);
      const bidderWins = actual >= state.bid.qty;
      const winner = bidderWins ? bidder.name : challenger.name;
      const loser = bidderWins ? challenger.name : bidder.name;
      const detail = `${challenger.name} 开盅质疑 ${bidder.name} 的「${state.bid.qty} 个 ${state.bid.face} 点${state.zhai ? '（斋）' : ''}」，全桌实有 ${actual} 个，${bidderWins ? bidder.name + ' 叫点成立' : bidder.name + ' 吹牛被抓'}！`;
      state.log.push(detail);
      state.finished = { gameName: '吹牛摇骰子', winner, loser, highlight: detail };
      renderDice();
    }

    function npcStep() {
      if (state.finished) return;
      const idx = state.turn;
      const p = state.players[idx];
      if (p.isMe) return;
      const totalDice = state.players.length * 5;
      if (!state.bid) {
        const myCounts = [0, 0, 0, 0, 0, 0, 0];
        p.dice.forEach(d => myCounts[d]++);
        let bestFace = 2;
        for (let f = 2; f <= 6; f++) if (myCounts[f] >= myCounts[bestFace]) bestFace = f;
        const qty = Math.max(state.players.length, myCounts[bestFace] + myCounts[1] + Math.floor(Math.random() * 2));
        state.bid = { qty, face: bestFace, by: idx };
        state.log.push(`${p.name} 率先叫点：${qty} 个 ${bestFace} 点。`);
      } else {
        const myMatch = p.dice.filter(d => d === state.bid.face || (!state.zhai && state.bid.face !== 1 && d === 1)).length;
        const expected = myMatch + ((totalDice - 5) * (state.zhai || state.bid.face === 1 ? 1 / 6 : 1 / 3));
        if (state.bid.qty > expected + 1.15 || state.bid.qty >= totalDice - 1) {
          challenge(idx);
          return;
        }
        let nextQty = state.bid.qty;
        let nextFace = state.bid.face + 1;
        if (nextFace > 6) { nextQty += 1; nextFace = 2; }
        state.bid = { qty: nextQty, face: nextFace, by: idx };
        state.log.push(`${p.name} 加码：${nextQty} 个 ${nextFace} 点。`);
      }
      state.turn = (state.turn + 1) % state.players.length;
      if (!state.players[state.turn].isMe) npcStep();
      else renderDice();
    }

    function renderDice() {
      const body = modal.querySelector('[data-pg-body]');
      const foot = modal.querySelector('[data-pg-foot-actions]');
      body.innerHTML = '';
      foot.innerHTML = '';

      const table = doc.createElement('div');
      table.className = 'jy-pg-box';
      table.innerHTML = `<div class="jy-pg-label">吹牛摇骰子 · ${state.bid ? `当前叫点：${state.players[state.bid.by].name} 喊 ${state.bid.qty} 个 ${state.bid.face} 点${state.zhai ? '（斋）' : ''}` : '等待开叫'}</div><div class="jy-pg-table"></div>`;
      const list = table.querySelector('.jy-pg-table');
      for (const p of state.players) {
        const seat = doc.createElement('div');
        seat.className = 'jy-pg-seat';
        const showDice = p.isMe || Boolean(state.finished);
        seat.innerHTML = `<strong>${p.name}</strong><div class="jy-pg-dice">${showDice ? p.dice.map(d => DIE_FACES[d]).join(' ') : '🎲 🎲 🎲 🎲 🎲'}</div>`;
        list.append(seat);
      }
      body.append(table);

      const logBox = doc.createElement('div');
      logBox.className = 'jy-pg-log';
      state.log.forEach(l => { const d = doc.createElement('div'); d.textContent = '· ' + l; logBox.append(d); });
      body.append(logBox);

      if (state.finished) {
        renderFinished(state.finished);
        return;
      }

      const minQty = state.bid ? state.bid.qty : state.players.length;
      const ctrl = doc.createElement('div');
      ctrl.className = 'jy-pg-box';
      ctrl.innerHTML = `
        <div class="jy-pg-label">轮到你操作</div>
        <div class="jy-pg-row">
          <label>数量 <input type="number" data-d-qty min="${minQty}" max="${state.players.length * 5}" value="${state.bid ? (state.bid.face >= 6 ? state.bid.qty + 1 : state.bid.qty) : minQty}" style="width:68px"></label>
          <label>点数 <select data-d-face>${[2,3,4,5,6,1].map(f => `<option value="${f}" ${state.bid && ((state.bid.face < 6 && f === state.bid.face + 1) || (state.bid.face >= 6 && f === 2)) ? 'selected' : ''}>${f} 点${f === 1 ? '（喊斋）' : ''}</option>`).join('')}</select></label>
          <button type="button" class="jy-pg-btn primary" data-d-bid>叫点</button>
          <button type="button" class="jy-pg-btn accent" data-d-open ${state.bid ? '' : 'disabled'}>开盅抓吹牛</button>
        </div>`;
      ctrl.querySelector('[data-d-bid]').onclick = () => {
        const qty = Number(ctrl.querySelector('[data-d-qty]').value);
        const face = Number(ctrl.querySelector('[data-d-face]').value);
        if (state.bid && (qty < state.bid.qty || (qty === state.bid.qty && face <= state.bid.face && face !== 1))) {
          modal.querySelector('[data-pg-note]').textContent = '叫点必须大于上家（增加数量或提高点数）。';
          return;
        }
        if (face === 1) state.zhai = true;
        state.bid = { qty, face, by: 0 };
        state.log.push(`${state.players[0].name} 叫点：${qty} 个 ${face} 点${face === 1 ? '（斋）' : ''}。`);
        state.turn = 1;
        npcStep();
      };
      ctrl.querySelector('[data-d-open]').onclick = () => challenge(0);
      body.append(ctrl);

      const backBtn = doc.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'jy-pg-btn';
      backBtn.textContent = '返回换游戏';
      backBtn.onclick = () => renderLobby();
      foot.append(backBtn);
    }

    renderDice();
  }

  // ---- 游戏 2：抽鬼牌 ----
  function startOldMaid() {
    // 精简 10 对牌（A~10各两张不同花色）+ 1张鬼牌，节奏快不拖沓
    const deck = [{ joker: true, rank: 'JOKER', suit: '' }];
    for (const r of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10']) {
      deck.push({ suit: '♠', rank: r }, { suit: '♥', rank: r });
    }
    const dealt = shuffle(deck);
    const players = [session.ctx.playerName, ...session.opponents].map((name, i) => ({ name, isMe: i === 0, hand: [] }));
    dealt.forEach((c, i) => players[i % players.length].hand.push(c));

    function discardPairs(p) {
      const map = new Map();
      const kept = [];
      let pairs = 0;
      for (const c of p.hand) {
        if (c.joker) { kept.push(c); continue; }
        if (map.has(c.rank)) { map.delete(c.rank); pairs++; }
        else map.set(c.rank, c);
      }
      p.hand = [...kept, ...map.values()];
      return pairs;
    }

    const log = ['发牌完毕，所有人先亮出起手对子弃牌。'];
    players.forEach(p => {
      const n = discardPairs(p);
      if (n) log.push(`${p.name} 亮出并丢弃了 ${n} 对，剩余 ${p.hand.length} 张。`);
    });

    const state = { players, turn: 0, log, winners: [], finished: null };

    function activeIndices() { return state.players.map((p, i) => p.hand.length > 0 ? i : -1).filter(i => i >= 0); }
    function prevActive(idx) {
      const act = activeIndices();
      const pos = act.indexOf(idx);
      return act[(pos - 1 + act.length) % act.length];
    }
    function nextActive(idx) {
      const act = activeIndices();
      const pos = act.indexOf(idx);
      return act[(pos + 1) % act.length];
    }

    function checkEnd() {
      state.players.forEach(p => { if (p.hand.length === 0 && !state.winners.includes(p.name)) state.winners.push(p.name); });
      const act = activeIndices();
      if (act.length <= 1) {
        const loser = state.players[act[0]]?.name || state.players[0].name;
        const winner = state.winners[0] || state.players.find(p => p.name !== loser)?.name || state.players[0].name;
        const highlight = `终盘决胜，${loser} 手中留下最后一张 🃏 鬼牌落败，${winner} 率先安全脱身！`;
        state.log.push(highlight);
        state.finished = { gameName: '抽鬼牌', winner, loser, highlight };
        return true;
      }
      return false;
    }

    function drawFrom(drawerIdx, targetIdx, cardIndex) {
      const drawer = state.players[drawerIdx];
      const target = state.players[targetIdx];
      const [card] = target.hand.splice(cardIndex, 1);
      drawer.hand.push(card);
      const paired = discardPairs(drawer);
      state.log.push(`${drawer.name} 从 ${target.name} 手里抽走 1 张${card.joker && drawer.isMe ? '（糟了，是鬼牌！）' : ''}${paired ? '，凑成对子弃出' : ''}。`);
      if (checkEnd()) { renderOldMaid(); return; }
      let nxt = nextActive(drawerIdx);
      if (nxt === drawerIdx) nxt = activeIndices()[0];
      state.turn = nxt;
      if (!state.players[state.turn].isMe) npcTurn();
      else renderOldMaid();
    }

    function npcTurn() {
      let guard = 0;
      while (!state.finished && !state.players[state.turn].isMe && guard++ < 40) {
        const idx = state.turn;
        const targetIdx = prevActive(idx);
        const target = state.players[targetIdx];
        const pick = Math.floor(Math.random() * target.hand.length);
        const [card] = target.hand.splice(pick, 1);
        const drawer = state.players[idx];
        drawer.hand.push(card);
        const paired = discardPairs(drawer);
        state.log.push(`${drawer.name} 从 ${target.name} 手里抽了 1 张${paired ? '，顺手丢出一对' : ''}。`);
        if (checkEnd()) break;
        const act = activeIndices();
        const pos = act.indexOf(idx);
        state.turn = pos >= 0 ? act[(pos + 1) % act.length] : act[0];
      }
      renderOldMaid();
    }

    function renderOldMaid() {
      const body = modal.querySelector('[data-pg-body]');
      const foot = modal.querySelector('[data-pg-foot-actions]');
      body.innerHTML = '';
      foot.innerHTML = '';

      const table = doc.createElement('div');
      table.className = 'jy-pg-box';
      table.innerHTML = `<div class="jy-pg-label">抽鬼牌 · 牌桌状态</div><div class="jy-pg-table"></div>`;
      const list = table.querySelector('.jy-pg-table');
      const targetIdx = !state.finished && state.players[state.turn]?.isMe ? prevActive(state.turn) : -1;

      state.players.forEach((p, idx) => {
        const seat = doc.createElement('div');
        seat.className = 'jy-pg-seat';
        const left = doc.createElement('div');
        left.innerHTML = `<strong>${p.name}</strong> <span class="jy-pg-note">${p.hand.length ? `剩 ${p.hand.length} 张` : '已脱身 ✓'}</span>`;
        const cardsEl = doc.createElement('div');
        cardsEl.className = 'jy-pg-cards';
        if (p.isMe || state.finished) {
          p.hand.forEach(c => {
            const t = doc.createElement('span');
            t.className = 'jy-pg-card-tile' + (isRedCard(c) ? ' is-red' : '');
            t.textContent = fmtCard(c);
            cardsEl.append(t);
          });
        } else if (idx === targetIdx) {
          p.hand.forEach((_, ci) => {
            const b = doc.createElement('button');
            b.type = 'button';
            b.className = 'jy-pg-card-tile is-back';
            b.textContent = `抽 #${ci + 1}`;
            b.onclick = () => drawFrom(state.turn, idx, ci);
            cardsEl.append(b);
          });
        } else {
          cardsEl.textContent = '🂠 '.repeat(p.hand.length).trim() || '—';
        }
        seat.append(left, cardsEl);
        list.append(seat);
      });
      body.append(table);

      const logBox = doc.createElement('div');
      logBox.className = 'jy-pg-log';
      state.log.slice(-8).forEach(l => { const d = doc.createElement('div'); d.textContent = '· ' + l; logBox.append(d); });
      body.append(logBox);

      if (state.finished) {
        renderFinished(state.finished);
        return;
      }

      const backBtn = doc.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'jy-pg-btn';
      backBtn.textContent = '返回换游戏';
      backBtn.onclick = () => renderLobby();
      foot.append(backBtn);
    }

    if (!checkEnd()) {
      if (!state.players[state.turn].isMe) npcTurn();
      else renderOldMaid();
    } else {
      renderOldMaid();
    }
  }

  // ---- 游戏 3：快局德州扑克 ----
  function startHoldem() {
    const deck = shuffle(SUITS.flatMap(suit => RANKS.map(rank => ({ suit, rank }))));
    const players = [session.ctx.playerName, ...session.opponents].map((name, i) => ({
      name, isMe: i === 0, hole: [deck.pop(), deck.pop()], folded: false, bet: 10,
    }));
    const board = [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()];
    const state = {
      players, board, revealed: 3, pot: players.length * 10,
      log: ['快局德州发牌完成，底池已投入基础盲注，先翻出前 3 张公共牌（Flop）。'],
      finished: null,
    };

    function showdown(meFolded) {
      state.revealed = 5;
      const alive = state.players.filter(p => !p.folded);
      const ranked = alive.map(p => ({ p, best: evalBest7([...p.hole, ...state.board]) }))
        .sort((a, b) => cmpScore(b.best.score, a.best.score));
      const winner = ranked[0].p.name;
      const loser = meFolded ? state.players[0].name : ranked[ranked.length - 1].p.name;
      const highlight = meFolded
        ? `${state.players[0].name} 中途弃牌认输，${winner} 以「${ranked[0].best.label}」收走底池！`
        : `河牌亮出，${winner} 凭「${ranked[0].best.label}」力压群雄夺胜，${loser} 仅持「${ranked[ranked.length - 1].best.label}」垫底落败！`;
      state.log.push(highlight);
      state.finished = { gameName: '快局德州扑克', winner, loser, highlight };
      renderHoldem();
    }

    function advance(action) {
      if (action === 'fold') {
        state.players[0].folded = true;
        state.log.push(`${state.players[0].name} 选择弃牌。`);
        showdown(true);
        return;
      }
      const add = action === 'raise' ? 30 : 10;
      state.players[0].bet += add;
      state.pot += add;
      state.log.push(`${state.players[0].name} ${action === 'raise' ? '加注 +30' : '跟注 +10'}。`);
      for (const p of state.players.slice(1)) {
        if (p.folded) continue;
        const strength = evalBest7([...p.hole, ...state.board.slice(0, state.revealed)]).score[0];
        if (action === 'raise' && strength === 0 && Math.random() < 0.35 && state.players.filter(x => !x.folded).length > 2) {
          p.folded = true;
          state.log.push(`${p.name} 看了眼底牌选择弃牌。`);
        } else {
          p.bet += add;
          state.pot += add;
          state.log.push(`${p.name} 跟注迎战。`);
        }
      }
      if (state.revealed < 5) {
        state.revealed = 5;
        state.log.push('转牌与河牌（Turn & River）全部翻开，进入终局摊牌前最后一轮！');
        renderHoldem();
      } else {
        showdown(false);
      }
    }

    function renderHoldem() {
      const body = modal.querySelector('[data-pg-body]');
      const foot = modal.querySelector('[data-pg-foot-actions]');
      body.innerHTML = '';
      foot.innerHTML = '';

      const bBox = doc.createElement('div');
      bBox.className = 'jy-pg-box';
      bBox.innerHTML = `<div class="jy-pg-label">公共牌（底池筹码 ${state.pot}）</div><div class="jy-pg-cards"></div>`;
      for (let i = 0; i < 5; i++) {
        const t = doc.createElement('span');
        if (i < state.revealed) {
          t.className = 'jy-pg-card-tile' + (isRedCard(state.board[i]) ? ' is-red' : '');
          t.textContent = fmtCard(state.board[i]);
        } else {
          t.className = 'jy-pg-card-tile is-back';
          t.textContent = '?';
        }
        bBox.querySelector('.jy-pg-cards').append(t);
      }
      body.append(bBox);

      const pBox = doc.createElement('div');
      pBox.className = 'jy-pg-box';
      pBox.innerHTML = `<div class="jy-pg-label">牌桌座位</div><div class="jy-pg-table"></div>`;
      for (const p of state.players) {
        const seat = doc.createElement('div');
        seat.className = 'jy-pg-seat';
        const show = p.isMe || Boolean(state.finished);
        const evalTxt = show && !p.folded ? ` · ${evalBest7([...p.hole, ...state.board.slice(0, state.revealed)]).label}` : '';
        seat.innerHTML = `<div><strong>${p.name}</strong> <span class="jy-pg-note">${p.folded ? '已弃牌' : `已投 ${p.bet}${evalTxt}`}</span></div><div class="jy-pg-cards"></div>`;
        p.hole.forEach(c => {
          const t = doc.createElement('span');
          t.className = 'jy-pg-card-tile' + (show ? (isRedCard(c) ? ' is-red' : '') : ' is-back');
          t.textContent = show ? fmtCard(c) : '🂠';
          seat.querySelector('.jy-pg-cards').append(t);
        });
        pBox.querySelector('.jy-pg-table').append(seat);
      }
      body.append(pBox);

      const logBox = doc.createElement('div');
      logBox.className = 'jy-pg-log';
      state.log.forEach(l => { const d = doc.createElement('div'); d.textContent = '· ' + l; logBox.append(d); });
      body.append(logBox);

      if (state.finished) {
        renderFinished(state.finished);
        return;
      }

      const actBox = doc.createElement('div');
      actBox.className = 'jy-pg-row';
      const callBtn = doc.createElement('button');
      callBtn.type = 'button'; callBtn.className = 'jy-pg-btn primary';
      callBtn.textContent = state.revealed < 5 ? '跟注看河牌' : '跟注摊牌';
      callBtn.onclick = () => advance('call');
      const raiseBtn = doc.createElement('button');
      raiseBtn.type = 'button'; raiseBtn.className = 'jy-pg-btn accent';
      raiseBtn.textContent = '加注施压';
      raiseBtn.onclick = () => advance('raise');
      const foldBtn = doc.createElement('button');
      foldBtn.type = 'button'; foldBtn.className = 'jy-pg-btn';
      foldBtn.textContent = '弃牌认输';
      foldBtn.onclick = () => advance('fold');
      actBox.append(callBtn, raiseBtn, foldBtn);
      body.append(actBox);

      const backBtn = doc.createElement('button');
      backBtn.type = 'button'; backBtn.className = 'jy-pg-btn';
      backBtn.textContent = '返回换游戏';
      backBtn.onclick = () => renderLobby();
      foot.append(backBtn);
    }

    renderHoldem();
  }

  function startGame() {
    if (session.game === 'dice') startDice();
    else if (session.game === 'oldmaid') startOldMaid();
    else startHoldem();
  }

  function open() {
    const ctx = detectContext();
    const defaultOpp = ctx.present.length
      ? ctx.present.slice(0, 3).map(r => r.name)
      : ctx.roster.slice(0, 2).map(r => r.name);
    session = {
      ctx,
      game: 'dice',
      opponents: defaultOpp,
      stake: 'truth',
      amount: ctx.campus === '香港大学' ? 100 : 50,
    };
    const m = ensureModal();
    m.dataset.campus = ctx.campus;
    m.dataset.theme = isDark() ? 'dark' : 'light';
    m.hidden = false;
    renderLobby();
  }

  function destroy() {
    modal?.remove();
    modal = null;
    doc.getElementById(STYLE_ID)?.remove();
    delete host[KEY];
  }

  host[KEY] = { open, close, destroy, evalBest7 };
  host.addEventListener('pagehide', destroy, { once: true });
})();
