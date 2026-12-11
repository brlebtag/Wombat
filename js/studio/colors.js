/* Wombat — the colors of the code in the studio. The text area is clear and a copy of the text with colors lies
   under it, line for line. Each line is read alone: comments (# after a space), texts in quotes, <<keywords>>,
   [guards], options (name=value), numbers, lines (->, --, ..>) and the word that starts a statement. */
(function (W) {
  'use strict';
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const span = (c, s) => `<span class="t-${c}">${esc(s)}</span>`;
  // a line: the characters of a head and a body, with at least one dash, dot or angle (so a name like "ox" is not one)
  const ARROW = /^(?=[-.<>|*ox+=]*[-.<>])[-.<>|*ox+=]{2,}$/;
  const SMALL = new Set(['on', 'of', 'below', 'above', 'left', 'right', 'same', 'over', 'else', 'and', 'until']);

  // the tokens of one line: [{ c: class or '', s: text }]
  function tokens(line) {
    const out = [];
    let i = 0;
    const n = line.length;
    while (i < n) {
      const ch = line[i], rest = line.slice(i);
      let m;
      if (/\s/.test(ch)) { m = /^\s+/.exec(rest)[0]; out.push({ c: '', s: m }); i += m.length; continue; }
      if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) { out.push({ c: 'com', s: rest }); break; }
      if (ch === '"') { m = /^"(?:[^"\\]|\\.)*"?/.exec(rest)[0]; out.push({ c: 'str', s: m }); i += m.length; continue; }
      if ((m = /^(<<[^>]*>>|«[^»]*»)/.exec(rest))) { out.push({ c: 'key', s: m[0] }); i += m[0].length; continue; }
      if ((m = /^\*?\[[^\]]*\]?/.exec(rest)) && (ch === '[' || rest[1] === '[')) { out.push({ c: 'guard', s: m[0] }); i += m[0].length; continue; }
      if ((m = /^([A-Za-z_][\w-]*)(=)/.exec(rest))) {
        out.push({ c: 'attr', s: m[1] }, { c: 'op', s: '=' });
        i += m[0].length;
        const v = /^("(?:[^"\\]|\\.)*"?|[^\s{}]+)/.exec(line.slice(i));
        if (v) { out.push({ c: v[0][0] === '"' ? 'str' : 'val', s: v[0] }); i += v[0].length; }
        continue;
      }
      if ((m = /^[^\s"{}:,]+/.exec(rest)) && ARROW.test(m[0]) && (i + m[0].length >= n || /[\s"]/.test(line[i + m[0].length]))) {
        out.push({ c: 'arrow', s: m[0] }); i += m[0].length; continue;
      }
      if ((m = /^\d+(?:\.\.\d+|\*|(?:\.\d+[a-z]?)+|[a-z])?(?![\w])/.exec(rest))) { out.push({ c: 'num', s: m[0] }); i += m[0].length; continue; }
      if ((m = /^:?[A-Za-z_][\w:.-]*(\([^)]*\))?/.exec(rest))) { out.push({ c: 'word', s: m[0] }); i += m[0].length; continue; }
      out.push({ c: 'op', s: ch });
      i++;
    }
    // the word that starts the statement (after a "}"), when the line has no line before its ":" (or it is "create")
    const colon = out.findIndex((t) => t.c === 'op' && t.s === ':');
    const before = colon < 0 ? out : out.slice(0, colon);
    const first = out.find((t) => t.c && t.s !== '}');
    if (first && first.c === 'word' && (first.s === 'create' || !before.some((t) => t.c === 'arrow'))) {
      first.c = 'kw';
      if (first.s === 'diagram') for (const t of before) { if (t.c === 'word') t.c = 'kw'; else if (t.c && t.c !== 'kw') break; }
    }
    for (const t of out) if (t.c === 'word' && SMALL.has(t.s)) t.c = 'small';
    // "lock" at the end, before the label or a "{": the user approved the line (as js/core/read.js reads it)
    const tail = before.filter((t) => t.c && t.c !== 'com' && t.s !== '{');
    const lk = tail[tail.length - 1];
    if (lk && tail.length > 2 && lk.c === 'word' && lk.s === 'lock' && tail[tail.length - 2].c !== 'arrow') lk.c = 'key';
    return out;
  }

  // the whole text, with colors, as HTML; bad: line → 'bad' or 'warn'
  function paint(text, bad) {
    const lines = text.split('\n');
    return lines.map((l, k) => {
      const h = tokens(l).map((t) => (t.c && t.c !== 'word' ? span(t.c, t.s) : esc(t.s))).join('');
      const b = bad && bad.get(k + 1);
      return b ? `<span class="l-${b}">${h || ' '}</span>` : h;
    }).join('\n') + '\n ';
  }

  W.codeColors = { tokens, paint };
})(globalThis.Wombat || (globalThis.Wombat = {}));
