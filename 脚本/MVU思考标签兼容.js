// MVU 思考标签兼容补丁 v1.1.0（适配自 MagicalAstrogy/MagVarUpdate #246, MIT）
// 防止带思维链模型（DeepSeek-R1 / Claude thinking / Gemini thought）在思考块中草拟或引用
// <JSONPatch> / <UpdateVariable> 时干扰 MVU 解析；并在无酒馆助手环境下静默跳过。
(() => {
  'use strict';
  /* Scanner adapted from MagicalAstrogy/MagVarUpdate d8c59bf2 (MIT).
   * https://github.com/MagicalAstrogy/MagVarUpdate/issues/246
   * Copyright (c) 2025 MagicalAstrogy & StageDog.
   * Licensed under the MIT License.
   */
  const INCOMPLETE_PATCH_MARKER = '<!-- mvu:discard-incomplete-json-patch -->';
  function scanUpdateMarkup(input, literals, trace) {
    const structural = input.split('');
    const visible = input.split('');
    const tokens = [];
    const ignored = [];
    let mode;
    let pendingData = true;
    let quote = '';
    let escaped = false;
    let blockComment = false;
    let scalarIndent;
    let lineStart = 0;
    let markupDepth = 0;
    const hasExplicitUpdate = /<(?:updatevariable|variableupdate|update)\b[^>]*>/i.test(input);
    const mask = (start, end, hide = false) => {
      for (let i = start; i < end; i++) {
        if (input[i] !== '\n' && input[i] !== '\r') {
          structural[i] = ' ';
          if (hide) visible[i] = ' ';
        }
      }
    };
    for (let i = 0; i < input.length; i++) {
      const char = input[i];
      if (i === lineStart && pendingData && !ignored.length) {
        const first = input.slice(i).trimStart();
        if (first.startsWith('[') || first.startsWith('{') || /^(?:\/\/|\/\*|_\.)/.test(first)) mode = 'json';
        else if (/^(?:-(?:\s|$)|#|[\w]+\s*:)/.test(first)) mode = 'yaml';
      }
      if (i === lineStart && mode === 'yaml' && !quote && !ignored.length) {
        const lineEnd = input.indexOf('\n', i) < 0 ? input.length : input.indexOf('\n', i);
        const line = input.slice(i, lineEnd).replace(/\r$/, '');
        const indent = line.match(/^\s*/)?.[0].length ?? 0;
        if (scalarIndent !== undefined) {
          if (!line.trim() || indent > scalarIndent) {
            mask(i, lineEnd);
            i = lineEnd;
            lineStart = lineEnd + 1;
            continue;
          }
          scalarIndent = undefined;
        }
        if (/^\s*(?:-\s+)?[^#\r\n]*:\s*[|>](?:[+-]?[1-9]?|[1-9][+-]?)\s*(?:#.*)?$/.test(line)) {
          scalarIndent = indent + (line.trimStart().startsWith('- ') ? 2 : 0);
          pendingData = false;
          mask(i, lineEnd);
          i = lineEnd;
          lineStart = lineEnd + 1;
          continue;
        }
      }
      if (char === '\n') lineStart = i + 1;
      if (ignored.length) {
        if (char === '<' && literals?.has(i)) {
          mask(i, i + 1, true);
          continue;
        }
        const tag = input.slice(i).match(/^<(\/?)\s*(think|thinking|reasoning|analysis|analyze)\b[^>]*>/i);
        if (tag) {
          const name = tag[2].toLowerCase();
          if (trace && !markupDepth) trace.push({ start: i, end: i + tag[0].length, name, closing: !!tag[1], depth: ignored.length });
          if (tag[1]) {
            const opening = ignored.lastIndexOf(name);
            if (opening >= 0) ignored.length = opening;
          } else {
            ignored.push(name);
          }
          mask(i, i + tag[0].length, true);
          i += tag[0].length - 1;
          if (!ignored.length) pendingData = true;
        } else {
          mask(i, i + 1, true);
        }
        continue;
      }
      if (quote) {
        mask(i, i + 1);
        if (escaped) escaped = false;
        else if (char === '\\' && (mode !== 'yaml' || quote === '"')) escaped = true;
        else if (char === quote) {
          if (mode === 'yaml' && quote === "'" && input[i + 1] === "'") {
            mask(i + 1, i + 2);
            i++;
          } else {
            quote = '';
          }
        }
        continue;
      }
      if (blockComment) {
        mask(i, i + 1);
        if (char === '*' && input[i + 1] === '/') {
          mask(i + 1, i + 2);
          i++;
          blockComment = false;
        }
        continue;
      }
      if (char === '<') {
        const tag = input.slice(i).match(/^<(\/?)\s*(updatevariable|variableupdate|update|json_?patch|think|thinking|reasoning|analysis|analyze)\b[^>]*>/i);
        if (tag) {
          const name = tag[2].toLowerCase();
          if (/^(think|thinking|reasoning|analysis|analyze)$/.test(name)) {
            if (trace && !markupDepth) trace.push({ start: i, end: i + tag[0].length, name, closing: !!tag[1], depth: 0 });
            if (!tag[1]) ignored.push(name);
            mask(i, i + tag[0].length, true);
          } else {
            markupDepth = Math.max(0, markupDepth + (tag[1] ? -1 : 1));
            tokens.push({
              name: /^json/.test(name) ? 'patch' : 'update',
              closing: !!tag[1],
              start: i,
              end: i + tag[0].length,
            });
            mode = undefined;
            scalarIndent = undefined;
            pendingData = !tag[1];
          }
          i += tag[0].length - 1;
          continue;
        }
      }
      if (pendingData && !/\s/.test(char)) {
        if (input.startsWith('```', i)) {
          const end = input.indexOf('\n', i);
          if (end >= 0) {
            i = end;
            lineStart = end + 1;
            continue;
          }
        }
        mode = char === '[' || char === '{' || input.startsWith('_.', i)
          ? 'json'
          : /^-(?:\s|$)/.test(input.slice(i, i + 2)) || /^[\w]+\s*:/.test(input.slice(i))
            ? 'yaml'
            : mode;
        pendingData = false;
      }
      const proseApostrophe = hasExplicitUpdate && markupDepth === 0 && char === "'" && /[\p{L}\p{N}]/u.test(input[i - 1] ?? '');
      if (mode && (char === '"' || char === "'") && !proseApostrophe) {
        quote = char;
        mask(i, i + 1);
      } else if (mode === 'json' && input.startsWith('/*', i)) {
        blockComment = true;
        mask(i, i + 2);
        i++;
      } else if ((mode === 'json' && input.startsWith('//', i)) || (mode === 'yaml' && char === '#' && (i === lineStart || /\s/.test(input[i - 1])))) {
        const end = input.indexOf('\n', i) < 0 ? input.length : input.indexOf('\n', i);
        mask(i, end);
        i = end - 1;
      } else if (mode === 'yaml' && char === ':' && /\s/.test(input[i + 1] ?? '')) {
        const rest = input.slice(i + 1).match(/^[ \t]+([^\s"'[{|>#\r\n][^\r\n]*)/);
        if (rest) {
          mask(i + 1, i + 1 + rest[0].length);
          i += rest[0].length;
        }
      }
    }
    return {
      structural: structural.join(''),
      visible: visible.join(''),
      tokens,
      tail: { quote, blockComment, reasoning: ignored },
    };
  }

  function findUpdateMarkupBlocks(input, kind, literals) {
    const stack = [];
    const blocks = [];
    for (const token of scanUpdateMarkup(input, literals).tokens) {
      if (token.name !== kind) continue;
      if (!token.closing) stack.push({ start: token.start, contentStart: token.end });
      else {
        const opening = stack.pop();
        if (opening) {
          blocks.push({
            ...opening,
            contentEnd: token.start,
            end: token.end,
            closed: true,
            ...(kind === 'patch' && input.startsWith(INCOMPLETE_PATCH_MARKER, token.end) ? { discarded: true } : {}),
          });
        }
      }
    }
    for (const opening of stack) blocks.push({ ...opening, contentEnd: input.length, end: input.length, closed: false });
    return blocks.sort((a, b) => a.start - b.start);
  }

  function* lines(s) {
    for (const m of s.matchAll(/[^\r\n]+/g)) yield [m[0], m.index];
  }

  const thoughtTag = /<\/?\s*(?:think|thinking|reasoning|analysis|analyze)\b[^>]*>/gi;
  function inlineOffsets(text) {
    const offsets = new Set();
    if (!text.includes('`') || !/<json_?patch\b/i.test(text)) return offsets;
    for (const [line, base] of lines(text)) {
      if (!line.includes('`') || !thoughtTag.test(line)) { thoughtTag.lastIndex = 0; continue; }
      thoughtTag.lastIndex = 0;
      const runs = Array.from(line.matchAll(/`+/g)), next = new Map(), pair = [];
      for (let i = runs.length - 1; i >= 0; --i) {
        const n = runs[i][0].length;
        pair[i] = next.get(n);
        next.set(n, i);
      }
      for (let i = 0; i < runs.length; i++) {
        const end = pair[i];
        if (end === undefined) continue;
        const start = runs[i].index;
        let escapes = 0;
        while (line[start - escapes - 1] === '\\') escapes++;
        if (escapes % 2) continue;
        const pos = start + runs[i][0].length;
        const span = line.slice(pos, runs[end].index);
        for (const m of span.matchAll(thoughtTag)) offsets.add(base + pos + m.index);
        i = end;
      }
    }
    return offsets;
  }

  function literalOffsets(s) {
    const offsets = inlineOffsets(s);
    const pairs = { '"': '"', "'": "'", '“': '”', '‘': '’', '「': '」', '『': '』', '《': '》', '【': '】' };
    function record(span, base) {
      for (const m of span.matchAll(thoughtTag)) offsets.add(base + m.index);
    }
    for (const m of s.matchAll(thoughtTag)) {
      const before = s[m.index - 1];
      if (Object.hasOwn(pairs, before) && pairs[before] === s[m.index + m[0].length]) offsets.add(m.index);
    }
    for (const m of s.matchAll(/<!--(?:(?!<!--|-->)[\s\S])*-->/g)) record(m[0], m.index);
    let fence;
    for (const [line, start] of lines(s)) {
      const match = /^[ \t]*(`{3,}|~{3,})(.*)$/.exec(line);
      if (!match) continue;
      if (!fence) fence = { mark: match[1], start };
      else if (match[1].startsWith(fence.mark) && !match[2].trim()) {
        record(s.slice(fence.start, start), fence.start);
        fence = null;
      }
    }
    return offsets;
  }

  const openingUpdate = /^<(?:updatevariable|variableupdate|update|json_?patch)\b/i;
  const markup = /<\/?\s*(?:think|thinking|reasoning|analysis|analyze|content|updatevariable|variableupdate|update|json_?patch)\b/i;
  function inlineMention(s, t) {
    const line = s.slice(s.lastIndexOf('\n', t.start - 1) + 1, t.start).trimEnd();
    return !!line && !line.endsWith('>') && !/^`{3,}$|^~{3,}$/.test(line);
  }

  function terminalBlocks(s, end) {
    const gap = /\s*/y;
    let at = end;
    function take(re) {
      gap.lastIndex = at; gap.exec(s); at = gap.lastIndex;
      re.lastIndex = at; const m = re.exec(s);
      if (m) at = re.lastIndex;
      return m;
    }
    const heading = take(/#{1,6}[ \t]*正文[ \t]*(?:\r?\n|$)/iy);
    const content = take(/<content\b[^>]*>/iy);
    if (content) {
      const close = /<\/content\s*>/ig;
      close.lastIndex = at;
      const m = close.exec(s);
      if (!m || !s.slice(at, m.index).trim() || markup.test(s.slice(at, m.index))) return;
      at = close.lastIndex;
    } else if (heading) {
      const next = s.indexOf('<', at);
      if (next < 0 || !s.slice(at, next).trim()) return;
      at = next;
    }
    take(/\s*/y);
    if (!openingUpdate.test(s.slice(at)) && !/^<StatusPlaceHolder(?:Impl)?\s*\/\s*>/i.test(s.slice(at)) && at !== s.length) return;
    const tail = s.slice(at);
    const updates = findUpdateMarkupBlocks(tail, 'update'), patches = findUpdateMarkupBlocks(tail, 'patch');
    if ([...updates, ...patches].some(b => !b.closed || b.discarded)) return;
    const selected = [];
    let cursor = 0, pi = 0, ui = 0;
    const empty = (a, b) => a <= b && !tail.slice(a, b).trim();
    while (ui < updates.length || pi < patches.length) {
      const u = updates[ui], p = patches[pi];
      if (p && (!u || p.start < u.start)) {
        if (!empty(cursor, p.start)) return;
        selected.push(p); cursor = p.end; pi++; continue;
      }
      if (!empty(cursor, u.start) || !p || p.start < u.contentStart || p.end > u.contentEnd) return;
      const intro = tail.slice(u.contentStart, p.start).trim();
      if (intro && !/^<analysis\b[^>]*>(?:(?!<\/?analysis\b|<\/?json_?patch\b|<\/?updatevariable\b)[\s\S])*<\/analysis\s*>$/i.test(intro)) return;
      let prev = p.start;
      while (pi < patches.length && patches[pi].start < u.contentEnd) {
        const block = patches[pi++];
        if (!empty(prev, block.start) || block.end > u.contentEnd) return;
        selected.push(block); prev = block.end;
      }
      if (!empty(prev, u.contentEnd)) return;
      cursor = u.end; ui++;
    }
    if (!/^\s*(?:<StatusPlaceHolder(?:Impl)?\s*\/\s*>\s*)?$/i.test(tail.slice(cursor))) return;
    return selected.map(b => ({ ...b, start: b.start + at, end: b.end + at, contentStart: b.contentStart + at, contentEnd: b.contentEnd + at }));
  }

  function bareRepair(s, offsets, blocks, inside = false) {
    const trace = [];
    const scan = scanUpdateMarkup(s, offsets, trace);
    if (!inside) {
      const wrapper = scan.tokens.find(t => t.name === 'update' && !t.closing);
      if (wrapper && /^\s*<(?:analysis|analyze)\b/i.test(s.slice(wrapper.end))) {
        const finish = /<\/(?:updatevariable|variableupdate|update)\s*>\s*(?:<StatusPlaceHolder(?:Impl)?\s*\/\s*>\s*)?$/i.exec(s);
        if (finish && finish.index > wrapper.end && !blocks.some(b => b.start < wrapper.start)) {
          const inner = s.slice(wrapper.end, finish.index);
          const innerOffsets = new Set([...offsets].filter(k => k >= wrapper.end && k < finish.index).map(k => k - wrapper.end));
          const result = bareRepair(inner, innerOffsets, [], true);
          if (result !== undefined) return result.map(b => ({ ...b, start: b.start + wrapper.end, end: b.end + wrapper.end, contentStart: b.contentStart + wrapper.end, contentEnd: b.contentEnd + wrapper.end }));
        }
      }
    }
    const first = trace.find(t => !t.closing);
    if (!first || blocks.some(b => b.start < first.start) || /<content\b/i.test(s.slice(0, first.start))) return;
    const group = trace.filter(t => t.name === first.name && t.start >= first.start);
    if (group.length < 3) return;
    let depth = 0, anchored = 0, begin = first.start;
    const candidates = [];
    for (const t of group) {
      if (!t.closing) {
        if (!depth && !t.depth && !inlineMention(s, t)) begin = t.start;
        depth++;
        if (!inlineMention(s, t)) anchored++;
      } else {
        depth--;
        if (anchored > 0) anchored--;
        if (depth !== 0 && anchored === 0 && (depth < 0 || t.depth > 1)) candidates.push({ ...t, begin, depthLeft: depth });
      }
    }
    for (const close of candidates.slice(-2).reverse()) {
      const recovered = terminalBlocks(s, close.end);
      const earlier = blocks.filter(b => b.end <= close.begin);
      if (recovered !== undefined) return earlier.concat(recovered);
    }
  }

  function segments(path) {
    if (typeof path !== 'string' || !path.startsWith('/')) throw Error('pointer');
    const keys = path.slice(1).split('/').map(k => k.replace(/~1/g, '/').replace(/~0/g, '~'));
    if (keys.some(k => !k || ['__proto__', 'prototype', 'constructor'].includes(k))) throw Error('key');
    return keys;
  }
  const encode = keys => keys.map(k => '[' + JSON.stringify(k) + ']').join('');
  function toCommand(op) {
    const keys = segments(op.path ?? op.to), path = encode(keys);
    const value = JSON.stringify(op.value);
    const make = (type, ...args) => ({ type, full_match: JSON.stringify(op), args, reason: 'json_patch' });
    if (op.op === 'remove') return make('delete', path);
    if (op.op === 'move') return make('move', encode(segments(op.from)), path);
    if (value === undefined) throw Error('value');
    if (op.op === 'replace') return make('set', path, value);
    if (op.op === 'delta' && Number.isFinite(op.value)) return make('add', path, value);
    if (op.op === 'insert' || op.op === 'add') {
      const k = keys.pop();
      return make('insert', encode(keys), /^\d+$/.test(k) ? k : JSON.stringify(k), value);
    }
    throw Error('op');
  }

  function commandsFor(s, blocks) {
    return blocks.flatMap(b => {
      if (!b.closed || b.discarded) throw Error('incomplete');
      let body = s.slice(b.contentStart, b.contentEnd).trim();
      const fenced = body.match(/^(`{3,}|~{3,})(?:json|jsonpatch)?[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*\1$/i);
      if (fenced) body = fenced[2];
      if (body.includes('{{')) throw Error('macro');
      const ops = JSON.parse(body, (k, v) => {
        if (['__proto__', 'prototype', 'constructor'].includes(k) || (typeof v === 'number' && !Number.isFinite(v))) throw Error('data');
        return v;
      });
      if (!Array.isArray(ops)) throw Error('patch');
      return ops.map(toCommand);
    });
  }

  function same(a, b) {
    return a.length === b.length && a.every((c, i) => c.type === b[i].type && c.reason === b[i].reason && c.full_match === b[i].full_match && JSON.stringify(c.args) === JSON.stringify(b[i].args));
  }

  function repair(_variables, commands, message) {
    if (typeof message !== 'string' || !Array.isArray(commands) || commands.some(c => c?.reason !== 'json_patch')) return;
    try {
      if (!/<json_?patch\b/i.test(message) || !/<(?:think|thinking|reasoning|analysis|analyze)\b/i.test(message)) return;
      const offsets = literalOffsets(message);
      const usable = blocks => blocks.filter(b => b.closed && !b.discarded);
      const original = usable(findUpdateMarkupBlocks(message, 'patch'));
      const quoted = offsets.size ? usable(findUpdateMarkupBlocks(message, 'patch', offsets)) : original;
      const fixed = bareRepair(message, offsets, quoted) ?? quoted;
      if (original.length === fixed.length && original.every((b, i) => b.start === fixed[i].start && b.end === fixed[i].end)) return;
      if (!same(commands, commandsFor(message, original))) return;
      const corrected = commandsFor(message, fixed);
      if (!same(commands, corrected)) commands.splice(0, commands.length, ...corrected);
    } catch (_) { /* 有歧义时保留原生结果 */ }
  }

  globalThis.__jyMvuThinkPatch = { repair, scanUpdateMarkup, findUpdateMarkupBlocks };
  if (typeof eventOn !== 'function' || typeof eventMakeFirst !== 'function') return;
  const parsed = 'mag_command_parsed', started = 'mag_variable_update_started';
  function arm() { eventMakeFirst(parsed, repair); }
  eventOn(started, arm);
  arm();
  if (typeof window !== 'undefined' && typeof eventRemoveListener === 'function') {
    window.addEventListener('pagehide', () => {
      eventRemoveListener(started, arm);
      eventRemoveListener(parsed, repair);
    }, { once: true });
  }
})();
