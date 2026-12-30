/* Wombat — the symbols of a Machinations diagram (diagram machinations, js/machinations/machinations.js): a source (a
   triangle up), a sink (a triangle down), a pool (a circle, its number inside), a gate (a diamond, with a die when it
   is random), a converter (a triangle along the flow, with a bar), a trader (two wedges, one each way, with a bar), a
   delay (a circle with an hourglass), a queue (the same, and a dot that waits), a register (a square with fx, or with
   two arrows when the player sets it) and an end (a square in a square). The text of a
   symbol is under it; when the flow goes down or up, at its right, out of the way of the lines. The marks: when it
   acts (a bolt, a pointer, a power sign) at the top right, how it moves (chevrons) at the bottom left. And the pill:
   the rate of a line, drawn on the line. The drawings are Wombat's own, made from what each symbol means. */
(function (W) {
  'use strict';
  const T = W.text, D = W.draw;
  const { f1, text, COLORS } = D;
  const S = 40, R = S / 2; // the size of a symbol, and half of it
  const SMALL = 12, GAP = 6; // the text of a symbol, and its distance
  const PILL = 20; // the height of a pill

  const vertical = (n) => n.layoutDir === 'down' || n.layoutDir === 'up';
  const P = (pts, x, y) => pts.map(([a, b]) => `${f1(x + a)},${f1(y + b)}`).join(' ');
  const face = (p, n) => `fill="${p.fill}" stroke="${p.stroke}" stroke-width="${(n.look && n.look.line) || 1.6}" stroke-linejoin="round"`;
  const pen = (p, w) => `fill="none" stroke="${p.stroke}" stroke-width="${w}"`;
  const dot = (x, y, r, fill) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${r}" ry="${r}" fill="${fill}"/>`;

  // the outline of each symbol around its middle (a pool is a circle)
  const UP = [[0, -R], [R, R - 2], [-R, R - 2]], DOWN = [[0, R], [-R, -R + 2], [R, -R + 2]];
  const RIGHT = [[R, 0], [-R + 2, R], [-R + 2, -R]], LEFT = [[-R, 0], [R - 2, -R], [R - 2, R]];
  // a trader: a wedge along the flow and one against it
  const turn = (pts, n) => (vertical(n) ? pts.map(([a, b]) => [b, a]) : pts);
  const WEDGES = [[[-15, -R + 1], [17, -10], [-15, 0]], [[15, R - 1], [-17, 10], [15, 0]]];
  const outline = (n) => {
    switch (n.mach) {
      case 'source': return UP;
      case 'sink': return DOWN;
      case 'converter': return { down: DOWN, up: UP, left: LEFT }[n.layoutDir] || RIGHT;
      case 'gate': return [[0, -R], [R, 0], [0, R], [-R, 0]];
      case 'trader': return turn([[-15, -R + 1], [17, -10], [15, R - 1], [-17, 10]], n);
      default: return [[-17, -17], [17, -17], [17, 17], [-17, 17]]; // end, register
    }
  };
  // (the corners may go around either way)
  const inPoly = (pts, x, y) => { const c = pts.map((a, i) => { const b = pts[(i + 1) % pts.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); }); return c.every((v) => v >= -0.01) || c.every((v) => v <= 0.01); };
  const ROUND = ['pool', 'delay', 'queue'];

  function symbol(n, x, y, p) {
    if (n.mach === 'pool') {
      let s = `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${R}" ry="${R}" ${face(p, n)}/>`;
      if (n.start) { // a long number gets smaller, to stay inside
        const t = String(n.start), size = Math.max(8, Math.min(13, Math.floor((13 * 32) / T.width(t, { size: 13 }))));
        s += text(x, y + size * 0.36, t, { size, anchor: 'middle', fill: p.text });
      }
      return s;
    }
    if (n.mach === 'delay' || n.mach === 'queue') {
      const q = n.mach === 'queue', c = x + (q ? 4 : 0); // the hourglass, and in a queue the one that waits before it
      return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${R}" ry="${R}" ${face(p, n)}/><path d="M${f1(c - 6)},${f1(y - 9)} H${f1(c + 6)} L${f1(c - 6)},${f1(y + 9)} H${f1(c + 6)} Z" ${pen(p, 1.5)} stroke-linejoin="round"/>` +
        `<polygon points="${P([[-4, 8], [0, 3], [4, 8]], c, y)}" fill="${p.stroke}"/>${q ? dot(x - 10, y, 2.5, p.stroke) : ''}`;
    }
    if (n.mach === 'trader') {
      return WEDGES.map((w) => `<polygon points="${P(turn(w, n), x, y)}" ${face(p, n)}/>`).join('') +
        (vertical(n) ? `<path d="M${f1(x - R)},${f1(y)} H${f1(x + R)}" ${pen(p, 1.6)}/>` : `<path d="M${f1(x)},${f1(y - R)} V${f1(y + R)}" ${pen(p, 1.6)}/>`);
    }
    let s = `<polygon points="${P(outline(n), x, y)}" ${face(p, n)}/>`;
    if (n.mach === 'register') {
      if (n.when !== 'click') return s + text(x, y + 5, 'fx', { size: 15, italic: true, anchor: 'middle', fill: p.text });
      // the player sets it: its value, and an arrow up and one down
      const a = n.start === undefined ? x : x + 10;
      if (n.start !== undefined) { const t = String(n.start), size = Math.max(7, Math.min(12, Math.floor((12 * 17) / T.width(t, { size: 12 })))); s += text(x - 6, y + size * 0.36, t, { size, anchor: 'middle', fill: p.text }); }
      return s + `<polygon points="${P([[0, -9], [5, -3], [-5, -3]], a, y)}" fill="${p.stroke}"/><polygon points="${P([[0, 9], [-5, 3], [5, 3]], a, y)}" fill="${p.stroke}"/>`;
    }
    if (n.mach === 'converter') s += vertical(n) ? `<path d="M${f1(x - R)},${f1(y)} H${f1(x + R)}" ${pen(p, 1.6)}/>` : `<path d="M${f1(x)},${f1(y - R)} V${f1(y + R)}" ${pen(p, 1.6)}/>`;
    if (n.mach === 'end') s += `<rect x="${f1(x - 10)}" y="${f1(y - 10)}" width="20" height="20" fill="${p.stroke}"/>`;
    if (n.random) {
      s += `<rect x="${f1(x - 8)}" y="${f1(y - 8)}" width="16" height="16" rx="3" ${pen(p, 1.3)}/>`;
      for (const [a, b] of [[-4, -4], [4, -4], [0, 0], [-4, 4], [4, 4]]) s += dot(x + a, y + b, 1.5, p.stroke);
    }
    return s;
  }

  // when it acts: auto (a bolt), click (a pointer), enable (a power sign)
  const WHEN = {
    auto: (x, y, p) => `<polygon points="${P([[2, -7], [-5, 1], [-1, 1], [-2, 7], [5, -1], [1, -1]], x, y)}" fill="${p.stroke}"/>`,
    click: (x, y, p) => `<polygon points="${P([[-4, -6], [5, 1], [1, 2], [3, 6], [0.5, 7], [-1.5, 3], [-4, 5]], x, y)}" fill="${COLORS.fill}" stroke="${p.stroke}" stroke-width="1.2" stroke-linejoin="round"/>`,
    enable: (x, y, p) => `<path d="M${f1(x)},${f1(y - 7)} V${f1(y - 1)} M${f1(x - 3)},${f1(y - 4.5)} C${f1(x - 8)},${f1(y - 1.5)} ${f1(x - 5)},${f1(y + 6)} ${f1(x)},${f1(y + 6)} C${f1(x + 5)},${f1(y + 6)} ${f1(x + 8)},${f1(y - 1.5)} ${f1(x + 3)},${f1(y - 4.5)}" ${pen(p, 1.4)}/>`,
  };
  // the corner of a symbol that reaches the top right pushes the mark farther out
  const signOf = (n) => (n.mach === 'register' && n.when === 'click' ? null : n.when); // its arrows say it
  const markAt = (n) => (outline(n).some(([a, b]) => a > R - 3 && b < -R + 5) ? R + 8 : R + 3);
  // how it moves: push (one chevron to the right), push all (two), pull all (two to the left); multiple (two to the right)
  function chevrons(n, x, y, p) {
    if (!n.push && !n.all && !n.multiple) return '';
    const k = n.push || n.multiple ? 1 : -1;
    const one = (dx) => `M${f1(x + dx - 2 * k)},${f1(y - 3.5)} L${f1(x + dx + 2 * k)},${f1(y)} L${f1(x + dx - 2 * k)},${f1(y + 3.5)}`;
    return `<path d="${n.all || n.multiple ? `${one(-3)} ${one(2)}` : one(0)}" ${pen(p, 1.5)}/>`;
  }

  const words = (n) => {
    const look = n.look || {}, o = { size: look.size || SMALL, bold: look.bold, italic: look.italic };
    const lines = n.label ? String(n.label).split('\n') : [];
    return { o, lines, w: lines.length ? Math.ceil(Math.max(...lines.map((l) => T.width(l, o)))) : 0, h: lines.length * T.lineHeight(o.size) };
  };
  const mid = (b) => [b.x + b.w / 2, b.y + b.h / 2];

  // the box keeps the symbol in its middle, so the lines meet the symbol; it holds the mark too, so no line passes on it
  const shape = {
    box(n) {
      const L = words(n);
      if (vertical(n)) return { w: S + 2 * (L.w ? L.w + GAP + 3 : 0), h: Math.max(S, L.h), lines: L.lines };
      return { w: Math.max(S, L.w, signOf(n) ? 2 * (markAt(n) + 8) : 0), h: S + 2 * (L.h ? L.h + GAP : 0), lines: L.lines };
    },
    render(n, b, p) {
      const [x, y] = mid(b), L = words(n), lh = T.lineHeight(L.o.size);
      let s = symbol(n, x, y, p) + (signOf(n) ? WHEN[n.when](x + markAt(n), y - R - 4, p) : '') + chevrons(n, x - R - (n.multiple && !vertical(n) ? 8 : 2), y + R - 1, p);
      L.lines.forEach((l, i) => {
        s += vertical(n)
          ? text(x + R + GAP + 3, y + L.o.size * 0.35 + (i - (L.lines.length - 1) / 2) * lh, l, Object.assign({ anchor: 'start', fill: p.text }, L.o))
          : text(x, y + R + GAP + L.o.size * 0.95 + i * lh, l, Object.assign({ anchor: 'middle', fill: p.text }, L.o));
      });
      return s;
    },
    inside(b, px, py, n) {
      const [x, y] = mid(b);
      return ROUND.includes(n.mach) ? (px - x) ** 2 + (py - y) ** 2 <= R * R : inPoly(outline(n), px - x, py - y);
    },
    solid(n, b) {
      const [x, y] = mid(b), L = words(n), out = [{ x: x - R, y: y - R, w: S, h: S }];
      if (L.h) out.push(vertical(n) ? { x: x + R + GAP + 3, y: y - L.h / 2, w: L.w, h: L.h } : { x: x - L.w / 2, y: y + R + GAP, w: L.w, h: L.h });
      if (signOf(n)) out.push({ x: x + markAt(n) - 5, y: y - R - 11, w: 10, h: 14 });
      return out;
    },
  };
  // (delay and queue are shapes of other kinds of diagram too, so here they have names of their own)
  const NAMES = { end: 'gameEnd', delay: 'gameDelay', queue: 'gameQueue' };
  const shapeOf = (kind) => NAMES[kind] || kind;
  for (const k of ['source', 'sink', 'pool', 'gate', 'converter', 'trader', 'delay', 'queue', 'register', 'end']) W.shapes[shapeOf(k)] = shape;

  // the pill of a rate. In the layout it is a small box (machPill), with the room beside it (n.room, on each side) where
  // the dashed lines that change the rate turn to it; it is drawn on its line afterwards
  const PO = { size: SMALL };
  const pillW = (t) => Math.max(28, Math.ceil(T.width(t, PO)) + 16);
  W.shapes.machPill = {
    box: (n) => { const w = pillW(n.label), k = 2 * (n.room || 0); return vertical(n) ? { w: w + k, h: PILL, lines: [n.label] } : { w, h: PILL + k, lines: [n.label] }; },
    render: () => '',
    solid: (n, b) => { const [x, y] = mid(b), w = pillW(n.label); return [{ x: x - w / 2, y: y - PILL / 2, w, h: PILL }]; },
  };
  function drawPill(e, b) {
    const look = e.look || {}, [x, y] = mid(b);
    return `<g data-id="${D.esc(e.id)}" data-line="${e.line}"><rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="${PILL / 2}" fill="${COLORS.soft}" stroke="${look.stroke || COLORS.ink}" stroke-width="1"/>` +
      text(x, y + 4.2, e.text, { size: SMALL, bold: look.bold, italic: look.italic, anchor: 'middle', fill: look.text || COLORS.text }) + '</g>';
  }

  // ---- the kinds of resource: a color each, and the legend under the picture ----
  const PALETTE = ['#b7791f', '#2f6fbd', '#2e8b57', '#c0392b', '#7b4fb5', '#0e8a8a', '#c2567f', '#6b5b4b'];
  const hex = (c) => { const v = c[0] === '#' ? c : W.colorNames[c.toLowerCase()]; return v.length === 4 ? '#' + [...v.slice(1)].map((x) => x + x).join('') : v; };
  const tint = (c) => '#' + [1, 3, 5].map((i) => { const v = parseInt(hex(c).slice(i, i + 2), 16); return Math.round(v + (255 - v) * 0.78).toString(16).padStart(2, '0'); }).join('');
  // the legend: { marks, w, h }, as wide as the picture, in more lines when it does not fit
  function legend(list, x0, y0, room) {
    let x = x0, y = y0 + 8, w = 0, s = '';
    for (const r of list) {
      const own = 16 + Math.ceil(T.width(r.label, { size: SMALL }));
      if (x > x0 && x + own > x0 + room) { x = x0; y += 20; }
      s += `<ellipse cx="${f1(x + 5)}" cy="${f1(y)}" rx="5" ry="5" fill="${tint(r.color)}" stroke="${r.color}" stroke-width="1.6"/>` + text(x + 16, y + 4.2, r.label, { size: SMALL, fill: COLORS.text });
      w = Math.max(w, x + own - x0);
      x += own + 18;
    }
    return { marks: s, w, h: y + 8 - y0 };
  }

  W.machDraw = { PILL, pillW, drawPill, shapeOf, PALETTE, tint, legend };
})(globalThis.Wombat = globalThis.Wombat || {});
