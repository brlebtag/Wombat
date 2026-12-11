/* Wombat — how the UML behavior elements are drawn (UML 2.5, as uml-diagrams.org draws them): the actor (a stick
   figure), the use case (an ellipse, with its extension points), the action, the object node, the decision and
   merge (a diamond), the fork and join (a thick bar), the send and accept signals, the time event (an hourglass),
   the initial and final nodes, the state (a rounded box with its internal activities) and the other pseudostates;
   and, as groups, the subject of the use cases, the partitions of an activity, a composite state and its regions. */
(function (W) {
  'use strict';
  const T = W.text, Dr = W.draw;
  const { f1, text, COLORS, paint } = Dr;
  const ACT = 12, KW = 12;

  const lookOf = (el) => paint(el.look || {});
  const st = (p) => `fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.line}"`;
  const ink = (p) => `fill="${p.stroke}" stroke="${p.stroke}" stroke-width="${p.line}"`;
  const across = (n) => n.layoutDir === 'right' || n.layoutDir === 'left';
  const kwLine = (u) => (u && u.kws && u.kws.length ? `«${u.kws.join(', ')}»` : '');
  // the lines of text of an element: its «keywords», then its name
  function linesOf(n, p) {
    const out = [];
    const kw = kwLine(n.uml);
    if (kw) out.push({ t: kw, size: KW });
    for (const l of String(n.label || '').split('\n')) if (l) out.push({ t: l, size: p.size, bold: p.bold, italic: p.italic });
    let w = 0, h = 0;
    for (const l of out) { l.h = T.lineHeight(l.size); w = Math.max(w, T.width(l.t, l)); h += l.h; }
    return { lines: out, w: Math.ceil(w), h };
  }
  function drawLines(L, cx, y, p) {
    let s = '';
    for (const l of L.lines) { s += text(cx, y + l.h / 2 + l.size * 0.35, l.t, { anchor: 'middle', size: l.size, bold: l.bold, italic: l.italic, fill: p.text }); y += l.h; }
    return s;
  }
  // a name beside a small symbol (to the right; above it, when the lines go across)
  function nameBox(n, d) {
    const p = lookOf(n), L = linesOf(n, p);
    if (!L.lines.length) return { w: d, h: d, lines: [], L };
    return across(n) ? { w: Math.max(d, L.w + 4), h: d + 2 * (L.h + 4), lines: [], L } : { w: d + 2 * (L.w + 6), h: Math.max(d, L.h), lines: [], L };
  }
  function nameBeside(n, b, p, r) {
    const L = n.box.L;
    if (!L || !L.lines.length) return '';
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (across(n)) return drawLines(L, cx, cy - r - 4 - L.h, p);
    let s = '', y = cy - L.h / 2;
    for (const l of L.lines) { s += text(cx + r + 6, y + l.h / 2 + l.size * 0.35, l.t, { size: l.size, bold: l.bold, italic: l.italic, fill: p.text }); y += l.h; }
    return s;
  }
  const inCircle = (r) => (b, x, y) => (x - b.x - b.w / 2) ** 2 + (y - b.y - b.h / 2) ** 2 <= r * r;
  const circle = (cx, cy, r, p, filled) => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${r}" ${filled ? ink(p) : `fill="${COLORS.fill}" stroke="${p.stroke}" stroke-width="${p.line}"`}/>`;

  // ---- the actor: a stick figure, its name below ----
  function actorBox(n) {
    const p = lookOf(n), L = linesOf(n, p);
    return { w: Math.max(44, L.w + 8), h: 50 + L.h, lines: [], L };
  }
  function actorDraw(n, b, p) {
    const hx = b.x + b.w / 2, y = b.y;
    return `<circle cx="${f1(hx)}" cy="${f1(y + 8)}" r="7" ${st(p)}/>` +
      `<path d="M${f1(hx)},${f1(y + 15)} V${f1(y + 31)} M${f1(hx - 13)},${f1(y + 21)} H${f1(hx + 13)} M${f1(hx - 11)},${f1(y + 44)} L${f1(hx)},${f1(y + 31)} L${f1(hx + 11)},${f1(y + 44)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>` +
      drawLines(n.box.L, hx, y + 48, p);
  }

  // ---- the use case: an ellipse around its name (and its extension points, under a line) ----
  function useCaseBox(n) {
    const p = lookOf(n), L = linesOf(n, p);
    const pts = (n.uml.points || []).map((q) => q.text);
    const lh = T.lineHeight(ACT);
    const pw = pts.length ? Math.max(T.width('extension points', { size: ACT, bold: true }), ...pts.map((t) => T.width(t, { size: ACT }))) : 0;
    const tw = Math.max(L.w, pw), th = L.h + (pts.length ? 8 + (pts.length + 1) * lh : 0);
    return { w: Math.max(96, Math.round(tw * 1.42 + 20)), h: Math.max(40, Math.round(th * 1.42 + 14)), lines: [], L, pts, th };
  }
  function useCaseDraw(n, b, p) {
    const B = n.box, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    let s = `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(b.w / 2)}" ry="${f1(b.h / 2)}" ${st(p)}/>`;
    let y = cy - B.th / 2;
    s += drawLines(B.L, cx, y, p);
    if (!B.pts.length) return s;
    y += B.L.h + 4;
    const dy = y - cy, half = (b.w / 2) * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((b.h / 2) * (b.h / 2))));
    s += `<path d="M${f1(cx - half)},${f1(y)} H${f1(cx + half)}" fill="none" stroke="${p.stroke}" stroke-width="1"/>`;
    const lh = T.lineHeight(ACT);
    y += 4;
    s += text(cx, y + lh / 2 + ACT * 0.35, 'extension points', { anchor: 'middle', size: ACT, bold: true, fill: p.text });
    for (const t of B.pts) { y += lh; s += text(cx, y + lh / 2 + ACT * 0.35, t, { anchor: 'middle', size: ACT, fill: p.text }); }
    return s;
  }
  const inEllipse = (b, x, y) => ((x - b.x - b.w / 2) / (b.w / 2)) ** 2 + ((y - b.y - b.h / 2) / (b.h / 2)) ** 2 <= 1;

  // ---- the action: a rounded box (a call has the rake at the bottom right) ----
  function actionBox(n) {
    const p = lookOf(n), L = linesOf(n, p);
    return { w: Math.max(64, L.w + 28 + (n.uml.call ? 18 : 0)), h: Math.max(36, L.h + 20), lines: [], L };
  }
  function rake(x, y, p) { // a small fork, pointing down
    return `<path d="M${f1(x + 6)},${f1(y)} V${f1(y + 12)} M${f1(x)},${f1(y + 12)} V${f1(y + 6)} H${f1(x + 12)} V${f1(y + 12)}" fill="none" stroke="${p.stroke}" stroke-width="1.2"/>`;
  }
  function actionDraw(n, b, p) {
    const B = n.box;
    let s = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="10" ${st(p)}/>`;
    s += drawLines(B.L, b.x + b.w / 2 - (n.uml.call ? 9 : 0), b.y + (b.h - B.L.h) / 2, p);
    if (n.uml.call) s += rake(b.x + b.w - 20, b.y + b.h - 18, p);
    return s;
  }
  const inRounded = (r) => (b, x, y) => {
    const dx = Math.max(0, Math.abs(x - b.x - b.w / 2) - (b.w / 2 - r)), dy = Math.max(0, Math.abs(y - b.y - b.h / 2) - (b.h / 2 - r));
    return Math.abs(x - b.x - b.w / 2) <= b.w / 2 && Math.abs(y - b.y - b.h / 2) <= b.h / 2 && dx * dx + dy * dy <= r * r;
  };

  // ---- the send signal (a pentagon that points out) and the accept event (a notch that takes in) ----
  function signalBox(n) {
    const p = lookOf(n), L = linesOf(n, p);
    return { w: Math.max(70, L.w + 40), h: Math.max(36, L.h + 20), lines: [], L };
  }
  const sendDraw = (n, b, p) => {
    const { x, y, w, h } = b, k = h / 2;
    return `<polygon points="${f1(x)},${f1(y)} ${f1(x + w - k)},${f1(y)} ${f1(x + w)},${f1(y + h / 2)} ${f1(x + w - k)},${f1(y + h)} ${f1(x)},${f1(y + h)}" ${st(p)}/>` + drawLines(n.box.L, x + (w - k) / 2 + 4, y + (h - n.box.L.h) / 2, p);
  };
  const acceptDraw = (n, b, p) => {
    const { x, y, w, h } = b, k = h / 2;
    return `<polygon points="${f1(x)},${f1(y)} ${f1(x + w)},${f1(y)} ${f1(x + w)},${f1(y + h)} ${f1(x)},${f1(y + h)} ${f1(x + k)},${f1(y + h / 2)}" ${st(p)}/>` + drawLines(n.box.L, x + (w + k) / 2, y + (h - n.box.L.h) / 2, p);
  };

  // ---- the time event: an hourglass, its text below ----
  function waitBox(n) {
    const p = lookOf(n), L = linesOf(n, p);
    return { w: Math.max(24, L.w + 4), h: 26 + L.h, lines: [], L };
  }
  const waitDraw = (n, b, p) => {
    const cx = b.x + b.w / 2, y = b.y;
    return `<polygon points="${f1(cx - 9)},${f1(y)} ${f1(cx + 9)},${f1(y)} ${f1(cx - 9)},${f1(y + 22)} ${f1(cx + 9)},${f1(y + 22)}" ${st(p)}/>` + drawLines(n.box.L, cx, y + 25, p);
  };

  // ---- the object node: a rectangle, the state in brackets on a line of its own ----
  function objectBox(n) {
    const p = lookOf(n), L = linesOf(n, p);
    return { w: Math.max(64, L.w + 24), h: Math.max(34, L.h + 18), lines: [], L };
  }
  const objectDraw = (n, b, p) => `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" ${st(p)}/>` + drawLines(n.box.L, b.x + b.w / 2, b.y + (b.h - n.box.L.h) / 2, p);

  // ---- the decision and the merge (the choice of a state machine): a diamond ----
  function diamondDraw(n, b, p) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    return `<polygon points="${f1(cx)},${f1(cy - 13)} ${f1(cx + 15)},${f1(cy)} ${f1(cx)},${f1(cy + 13)} ${f1(cx - 15)},${f1(cy)}" ${st(p)}/>` + nameBeside(n, b, p, 15);
  }
  const inDiamond = (b, x, y) => Math.abs(x - b.x - b.w / 2) / 15 + Math.abs(y - b.y - b.h / 2) / 13 <= 1;

  // ---- the fork and the join: a thick bar across the lines ----
  function barBox(n) {
    const len = Math.max(60, 44 * (n.uml.branches || 2));
    return across(n) ? { w: 6, h: len, lines: [] } : { w: len, h: 6, lines: [] };
  }
  const barDraw = (n, b, p) => `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" ${ink(p)}/>`;

  // ---- the state: a rounded box, its name, and its internal activities under a line ----
  function stateBox(n) {
    const p = lookOf(n), L = linesOf(n, p);
    const acts = n.uml.acts || [];
    const aw = acts.length ? Math.max(...acts.map((a) => T.width(a.text, { size: ACT }))) : 0;
    const ah = acts.length ? 8 + acts.length * T.lineHeight(ACT) : 0;
    const w = Math.max(72, L.w + 28, aw + 20) + (n.uml.sub ? 24 : 0);
    return { w: Math.round(w), h: Math.round(Math.max(36, L.h + 20) + ah), lines: [], L, nameH: Math.max(36, L.h + 20), acts };
  }
  function actsDraw(acts, x, y, w, p) {
    if (!acts.length) return '';
    const lh = T.lineHeight(ACT);
    let s = `<path d="M${f1(x)},${f1(y)} H${f1(x + w)}" fill="none" stroke="${p.stroke}" stroke-width="1"/>`;
    let yy = y + 4;
    for (const a of acts) { s += text(x + 10, yy + lh / 2 + ACT * 0.35, a.text, { size: ACT, fill: p.text }); yy += lh; }
    return s;
  }
  function submachine(x, y, p) { // two small rounded boxes joined: the state is a submachine
    return `<rect x="${f1(x)}" y="${f1(y)}" width="7" height="5" rx="2" fill="none" stroke="${p.stroke}" stroke-width="1"/><rect x="${f1(x + 11)}" y="${f1(y)}" width="7" height="5" rx="2" fill="none" stroke="${p.stroke}" stroke-width="1"/><path d="M${f1(x + 7)},${f1(y + 2.5)} H${f1(x + 11)}" fill="none" stroke="${p.stroke}" stroke-width="1"/>`;
  }
  function stateDraw(n, b, p) {
    const B = n.box;
    let s = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="10" ${st(p)}/>`;
    s += drawLines(B.L, b.x + b.w / 2 - (n.uml.sub ? 12 : 0), b.y + (B.nameH - B.L.h) / 2, p);
    s += actsDraw(B.acts, b.x, b.y + B.nameH, b.w, p);
    if (n.uml.sub) s += submachine(b.x + b.w - 26, b.y + b.h - 12, p);
    return s;
  }

  // ---- the pseudostates and the ends of an activity ----
  const small = (d, render, r, more) => Object.assign({ onePort: true, box: (n) => nameBox(n, d), render, inside: inCircle(r) }, more || {});
  const initialDraw = (n, b, p) => circle(b.x + b.w / 2, b.y + b.h / 2, 8, p, true) + nameBeside(n, b, p, 8);
  const finalDraw = (n, b, p) => circle(b.x + b.w / 2, b.y + b.h / 2, 10, p) + circle(b.x + b.w / 2, b.y + b.h / 2, 6, p, true) + nameBeside(n, b, p, 10);
  const cross = (cx, cy, r, p, w) => `<path d="M${f1(cx - r)},${f1(cy - r)} L${f1(cx + r)},${f1(cy + r)} M${f1(cx + r)},${f1(cy - r)} L${f1(cx - r)},${f1(cy + r)}" fill="none" stroke="${p.stroke}" stroke-width="${w || p.line}"/>`;
  const flowFinalDraw = (n, b, p) => circle(b.x + b.w / 2, b.y + b.h / 2, 10, p) + cross(b.x + b.w / 2, b.y + b.h / 2, 7, p) + nameBeside(n, b, p, 10);
  const terminateDraw = (n, b, p) => cross(b.x + b.w / 2, b.y + b.h / 2, 9, p, 1.8) + nameBeside(n, b, p, 9);
  const junctionDraw = (n, b, p) => circle(b.x + b.w / 2, b.y + b.h / 2, 5, p, true) + nameBeside(n, b, p, 5);
  const historyDraw = (n, b, p) => {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    return circle(cx, cy, 11, p) + text(cx, cy + 4.5, n.uml.deep ? 'H*' : 'H', { anchor: 'middle', size: 12, bold: true, fill: p.text }) + nameBeside(n, b, p, 11);
  };
  const pointDraw = (n, b, p) => circle(b.x + b.w / 2, b.y + b.h / 2, 7, p) + (n.uml.exit ? cross(b.x + b.w / 2, b.y + b.h / 2, 5, p, 1.2) : '') + nameBeside(n, b, p, 7);

  Object.assign(W.shapes, {
    actor: { box: actorBox, render: actorDraw, inside: (b, x, y) => y > b.y + 46 || (y <= b.y + 44 && Math.abs(x - b.x - b.w / 2) <= 13) }, // below: the name
    usecase: { box: useCaseBox, render: useCaseDraw, inside: inEllipse, solid: (n, b) => W.draw.oval(b) },
    action: { box: actionBox, render: actionDraw, inside: inRounded(10) },
    objectnode: { box: objectBox, render: objectDraw },
    send: { box: signalBox, render: sendDraw, inside: (b, x, y) => x - b.x <= b.w - b.h / 2 + (b.h / 2 - Math.abs(y - b.y - b.h / 2)) },
    accept: { box: signalBox, render: acceptDraw, inside: (b, x, y) => x - b.x >= b.h / 2 - Math.abs(y - b.y - b.h / 2) },
    wait: { box: waitBox, render: waitDraw, inside: (b, x, y) => y <= b.y + 22 && Math.abs(x - b.x - b.w / 2) <= 9 },
    decision: { box: (n) => nameBox(n, 30), render: diamondDraw, inside: inDiamond },
    bar: { box: barBox, render: barDraw },
    state: { box: stateBox, render: stateDraw, inside: inRounded(10) },
    initial: small(16, initialDraw, 8),
    final: small(22, finalDraw, 10),
    flowfinal: small(22, flowFinalDraw, 10),
    terminate: small(20, terminateDraw, 9),
    junction: small(12, junctionDraw, 5),
    history: small(24, historyDraw, 11),
    point: small(16, pointDraw, 7),
    // an interaction use: a frame with the tab "ref" and the name of the interaction in the middle
    interactionRef: {
      box: (n) => { const w = T.width(String(n.label), { size: 13 }); return { w: Math.max(110, Math.ceil(w + 48)), h: 58, lines: [] }; },
      render(n, b, p0) {
        const p = lookOf(n), tw = T.width('ref', { size: 12, bold: true }) + 12;
        return `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" ${st(p)}/>` +
          `<path d="M${f1(b.x)},${f1(b.y + 18)} H${f1(b.x + tw)} L${f1(b.x + tw + 6)},${f1(b.y + 12)} V${f1(b.y)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>` +
          text(b.x + 6, b.y + 13, 'ref', { size: 12, bold: true, fill: p.text }) + text(b.x + b.w / 2, b.y + b.h / 2 + 12, String(n.label), { size: 13, anchor: 'middle', fill: p.text });
      },
    },
    // a small sequence diagram written in place: its picture (js/uml/behavior.js draws it), moved to this box; the
    // lines stop at its frame, 8 pixels inside the box
    interaction: {
      box: (n) => ({ w: n.inner.w, h: n.inner.h, lines: [] }),
      render: (n, b) => `<g transform="translate(${f1(b.x)},${f1(b.y)})">${n.inner.body}</g>`,
      inside: (b, x, y) => x >= b.x + 8 && x <= b.x + b.w - 8 && y >= b.y + 8 && y <= b.y + b.h - 8,
      solid: (n, b) => [{ x: b.x + 8, y: b.y + 8, w: b.w - 16, h: b.h - 16 }],
    },
  });

  // ---- the groups ----
  W.groupKinds = W.groupKinds || {};
  // the subject of the use cases: a rectangle, its name at the top
  W.groupKinds['uml-subject'] = {
    pad(g) { g.L = linesOf(g, Object.assign(lookOf(g), { bold: true })); return { top: g.L.h + 20, bottom: 14, left: 16, right: 16 }; },
    minW: (g) => g.L.w + 32,
    draw(g, b) { const p = lookOf(g); return `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" ${st(p)}/>` + drawLines(g.L, b.x + b.w / 2, b.y + 8, p); },
  };
  // a partition of an activity: a lane, its name in a header (at the top; at the left, when the flow goes across)
  W.groupKinds['uml-partition'] = {
    pad(g) {
      g.L = linesOf(g, lookOf(g));
      // the size of a row of headers: the largest name on that row; a header spans its rows (nested lanes)
      const sizeAt = (lv) => {
        const row = g.uml.all ? g.uml.all.filter((x) => x.uml.level === lv) : g.uml.lanes || [g];
        const all = row.map((x) => linesOf(x, lookOf(x)));
        return across(g) ? Math.max(...all.map((L) => L.w)) + 20 : Math.max(...all.map((L) => L.h)) + 14;
      };
      const lv = g.uml.level || 0;
      g.head = 0;
      for (let k = 0; k < (g.uml.rows || 1); k++) g.head += sizeAt(lv + k);
      if (g.uml.kids) return across(g) ? { top: 0, bottom: 0, left: g.head, right: 0 } : { top: g.head, bottom: 0, left: 0, right: 0 }; // its partitions fill it
      return across(g) ? { top: 14, bottom: 14, left: g.head + 14, right: 14 } : { top: g.head + 14, bottom: 14, left: 14, right: 14 };
    },
    minW: (g) => (across(g) ? g.head + 40 : g.L.w + 28),
    draw(g, b) {
      const p = lookOf(g);
      let s = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" ${st(p)}/>`;
      if (across(g)) s += `<path d="M${f1(b.x + g.head)},${f1(b.y)} V${f1(b.y + b.h)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>` + drawLines(g.L, b.x + g.head / 2, b.y + b.h / 2 - g.L.h / 2, p);
      else s += `<path d="M${f1(b.x)},${f1(b.y + g.head)} H${f1(b.x + b.w)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>` + drawLines(g.L, b.x + b.w / 2, b.y + 7, p);
      return s;
    },
  };
  // a composite state: a rounded box, its name and internal activities at the top, its states inside; dashed lines
  // between its regions
  W.groupKinds['uml-state'] = {
    pad(g) {
      const p = lookOf(g);
      g.L = linesOf(g, p);
      const acts = g.uml.acts || [];
      g.nameH = g.L.h + 14;
      g.actsH = acts.length ? 8 + acts.length * T.lineHeight(ACT) : 0;
      g.actsW = acts.length ? Math.max(...acts.map((a) => T.width(a.text, { size: ACT }))) : 0;
      return { top: g.nameH + g.actsH + 14, bottom: 14, left: 14, right: 14 };
    },
    minW: (g) => Math.max(g.L.w + 28, g.actsW + 20) + (g.uml.sub ? 24 : 0),
    draw(g, b, boxes) {
      const p = lookOf(g);
      let s = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="10" ${st(p)}/>`;
      s += drawLines(g.L, b.x + b.w / 2, b.y + 7, p);
      s += `<path d="M${f1(b.x)},${f1(b.y + g.nameH)} H${f1(b.x + b.w)}" fill="none" stroke="${p.stroke}" stroke-width="1"/>`;
      if (g.actsH) s += actsDraw(g.uml.acts, b.x, b.y + g.nameH, b.w, p).replace(/^<path[^>]*\/>/, '');
      const top = b.y + g.nameH + g.actsH;
      const rs = (g.uml.regions || []).map((r) => boxes && boxes[r.id]).filter(Boolean);
      const side = rs.length > 1 && rs.every((r, i) => !i || r.x >= rs[i - 1].x + rs[i - 1].w - 1);
      const list = rs.slice().sort((a, c) => (side ? a.x - c.x : a.y - c.y));
      for (let i = 1; i < list.length; i++) {
        const a = list[i - 1], c = list[i];
        s += side
          ? `<path d="M${f1((a.x + a.w + c.x) / 2)},${f1(top)} V${f1(b.y + b.h)}" fill="none" stroke="${p.stroke}" stroke-width="1" stroke-dasharray="6 4"/>`
          : `<path d="M${f1(b.x)},${f1((a.y + a.h + c.y) / 2)} H${f1(b.x + b.w)}" fill="none" stroke="${p.stroke}" stroke-width="1" stroke-dasharray="6 4"/>`;
      }
      return s;
    },
  };
  // a region: nothing of its own but its name, small, at its top left
  W.groupKinds['uml-region'] = {
    pad(g) { return { top: g.label ? 24 : 10, bottom: 10, left: 10, right: 10 }; },
    minW: (g) => (g.label ? T.width(g.label, { size: ACT }) + 20 : 20),
    draw(g, b) { return g.label ? text(b.x + 8, b.y + 15, g.label, { size: ACT, fill: lookOf(g).text }) : ''; },
  };
})(globalThis.Wombat = globalThis.Wombat || {});
