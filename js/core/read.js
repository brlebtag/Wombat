/* Wombat — the shared reader: the text of a .wombat file -> statements, with their words, blocks and positions.
   Every sub-language reads the same way: one statement per line, # comments, name=value options, "quoted text",
   <<stereotypes>>, a label after " : ", and { } blocks (on one line, or open at the end of a line and closed by a
   line that starts with "}"). What the words mean is up to each sub-language. */
(function (W) {
  'use strict';

  // a problem found in the code: file, line, column, and what to do
  function diag(level, file, line, col, msg) { return { level, file, line, col, msg }; }
  W.diag = diag;
  W.formatDiag = (d) => `${d.file}:${d.line}:${d.col} ${d.level}: ${d.msg}`;

  // a quoted text from position i (the opening quote); \" \\ and \n inside
  function readString(raw, i) {
    let v = '', j = i + 1;
    while (j < raw.length) {
      const c = raw[j];
      if (c === '\\' && j + 1 < raw.length) {
        const d = raw[j + 1];
        v += d === 'n' ? '\n' : d === 't' ? ' ' : d;
        j += 2; continue;
      }
      if (c === '"') return { v, end: j + 1 };
      v += c; j++;
    }
    return { v, end: raw.length, open: true };
  }

  const isSpace = (c) => c === ' ' || c === '\t' || c === '\r';

  // one line -> tokens: word, string, option (k=v), stereo (<<x>>), { and }; and the label after " : ". With
  // opt.hash (UML), "#name" is a word (a protected member) and only "#" before a space starts a comment.
  function lexLine(raw, line, file, out, opt = {}) {
    const toks = [];
    let label = null, i = 0;
    const n = raw.length;
    while (i < n) {
      const c = raw[i];
      if (isSpace(c)) { i++; continue; }
      const col = i + 1;
      if (c === '#' && !(opt.hash && /[\p{L}_]/u.test(raw[i + 1] || ''))) break;
      if (c === '"') {
        const r = readString(raw, i);
        if (r.open) out.push(diag('error', file, line, col, 'this text has no closing quote ("). Add one at the end of the text.'));
        toks.push({ t: 'string', v: r.v, col, at: i, end: r.end });
        i = r.end; continue;
      }
      if (c === ':' && (i + 1 === n || isSpace(raw[i + 1]))) {
        let rest = raw.slice(i + 1);
        const h = rest.search(/\s#/);
        if (h >= 0) rest = rest.slice(0, h);
        const lead = rest.length - rest.trimStart().length;
        let v = rest.trim(), opens = false;
        if (v === '{' || /\s\{$/.test(v)) { opens = true; v = v.slice(0, -1).trim(); }
        if (v.length >= 2 && v[0] === '"' && v[v.length - 1] === '"') v = readString(v, 0).v;
        label = { v, col: i + 2 + lead, at: i };
        if (opens) toks.push({ t: '{', col: raw.lastIndexOf('{') + 1, at: raw.lastIndexOf('{'), end: raw.lastIndexOf('{') + 1, fromLabel: true });
        break;
      }
      if (c === '<' && raw.startsWith('<<', i)) {
        const e = raw.indexOf('>>', i + 2);
        if (e > 0) { toks.push({ t: 'stereo', v: raw.slice(i + 2, e).trim(), col, at: i, end: e + 2 }); i = e + 2; continue; }
      }
      let j = i;
      while (j < n && !isSpace(raw[j]) && !(raw[j] === '"' && j > i && raw[j - 1] === '=')) j++;
      const w = raw.slice(i, j);
      if (j < n && raw[j] === '"' && w.endsWith('=')) {
        const r = readString(raw, j);
        if (r.open) out.push(diag('error', file, line, j + 1, 'this text has no closing quote ("). Add one at the end of the text.'));
        toks.push({ t: 'option', k: w.slice(0, -1), v: r.v, col, at: i, end: r.end, quoted: true });
        i = r.end; continue;
      }
      const eq = w.indexOf('=');
      if (w === '{' || w === '}') toks.push({ t: w, col, at: i, end: j });
      else if (eq > 0 && /^[A-Za-z][A-Za-z0-9_-]*$/.test(w.slice(0, eq))) toks.push({ t: 'option', k: w.slice(0, eq), v: w.slice(eq + 1), col, at: i, end: j });
      else toks.push({ t: 'word', v: w, col, at: i, end: j });
      i = j;
    }
    return { toks, label };
  }

  // "lock", the last word of a line before its label (a -> b lock : text) or before a "{" that opens a block: what the
  // user approved. Never inside the label ("acquire lock" is a text). Not when it is a name: after a line (a -> lock),
  // after a comma (a -> b, lock), in a line of two words (node lock) or in a UML member (+ static lock : Mutex).
  const ARROW = /^(?=[-.<>|*ox+=]*[-.<>])[-.<>|*ox+=]{2,}$/;
  const MEMBER = /^([-+~#]|static|abstract)$/;
  function lockOf(toks) {
    const end = toks.length && toks[toks.length - 1].t === '{' ? toks.length - 2 : toks.length - 1;
    const t = toks[end], before = toks[end - 1];
    if (!t || t.t !== 'word' || t.v !== 'lock' || end < 2) return null;
    if (before.t === 'word' && (ARROW.test(before.v) || before.v.endsWith(',') || MEMBER.test(before.v))) return null;
    return { col: t.col, tok: t };
  }

  // the whole text -> { statements, errors }. A statement: { line, col, raw, toks, label, block, inline, elseOf, lock }
  function read(text, file = 'diagram.wombat', opt = {}) {
    const errors = [];
    const root = { block: [] };
    const stack = [root];
    const lines = String(text).replace(/^﻿/, '').split(/\r?\n/);
    lines.forEach((raw, k) => {
      const line = k + 1;
      let { toks, label } = lexLine(raw, line, file, errors, opt);
      let closed = null;
      while (toks.length && toks[0].t === '}') {
        if (stack.length === 1) errors.push(diag('error', file, line, toks[0].col, 'this "}" closes nothing. Remove it, or look for a missing "{" above.'));
        else { closed = stack.pop(); closed.endLine = line; }
        toks = toks.slice(1);
      }
      if (!toks.length && !label) return;
      const lock = lockOf(toks);
      if (lock) toks = toks.filter((t) => t !== lock.tok);
      const st = { line, col: toks.length ? toks[0].col : label.col, raw, toks, label, block: null, inline: null, elseOf: closed, file };
      if (lock) st.lock = { col: lock.col };
      const open = toks.findIndex((t) => t.t === '{');
      if (open >= 0) {
        const lastClose = raw.lastIndexOf('}');
        const after = toks.slice(open + 1);
        if (!after.length && (!label || toks[open].fromLabel)) {
          // a block that goes on in the next lines
          st.toks = toks.slice(0, open);
          st.block = [];
          stack[stack.length - 1].block.push(st);
          stack.push(st);
          return;
        }
        if (lastClose > toks[open].at) {
          // a block on one line: { a, b, c }
          st.inline = { text: raw.slice(toks[open].at + 1, lastClose).trim(), col: toks[open].col + 1, at: toks[open].at + 1 };
          st.toks = toks.slice(0, open);
          st.label = null;
          const tail = raw.slice(lastClose + 1).trim();
          if (tail && !tail.startsWith('#')) errors.push(diag('error', file, line, lastClose + 2, `"${tail}" after the closing "}". Put it on its own line.`));
        } else {
          errors.push(diag('error', file, line, toks[open].col, 'a "{" must end the line (a block) or be closed on the same line. Move what follows to the next line.'));
          st.toks = toks.slice(0, open);
        }
      }
      const stray = st.toks.findIndex((t) => t.t === '}');
      if (stray >= 0) { errors.push(diag('error', file, line, st.toks[stray].col, 'a "}" must start its line. Move it to a line of its own.')); st.toks = st.toks.filter((t) => t.t !== '}'); }
      stack[stack.length - 1].block.push(st);
    });
    for (let i = stack.length - 1; i > 0; i--) {
      const st = stack[i];
      errors.push(diag('error', file, st.line, st.col, 'this block is never closed. Add a line with "}" after its last line.'));
    }
    return { statements: root.block, errors, lines };
  }

  // the closest word, for "did you mean …?"
  function closest(word, list) {
    let best = null, bd = Infinity;
    const lw = String(word).toLowerCase();
    for (const c of list) {
      const a = lw, b = String(c).toLowerCase();
      const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
      for (let j = 1; j <= b.length; j++) d[0][j] = j;
      for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        // two letters swapped count as one mistake (wran -> warn)
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
      const v = d[a.length][b.length];
      if (v < bd) { bd = v; best = c; }
    }
    return best !== null && bd <= Math.max(1, Math.floor(String(word).length / 3)) ? best : null;
  }

  W.read = read;
  read.lex = lexLine;
  W.closest = closest;
})(globalThis.Wombat = globalThis.Wombat || {});
