/* Wombat — the numbers of a layout (crossings, bends, length, overlaps…) and the warnings about the text. The
   numbers only point where to look: the picture decides. */
(function (W) {
  'use strict';
  const segsOf = (pts) => { const s = []; for (let i = 0; i + 1 < pts.length; i++) s.push([pts[i], pts[i + 1]]); return s; };
  const shrink = (b, k) => ({ x: b.x + k, y: b.y + k, w: b.w - 2 * k, h: b.h - 2 * k });
  const boxesHit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  function cross(a, b) { // two pieces that cross (not only touch)
    const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    const [p1, p2] = a, [p3, p4] = b;
    return o(p3, p4, p1) * o(p3, p4, p2) < 0 && o(p1, p2, p3) * o(p1, p2, p4) < 0;
  }
  function overlapLen(a, b) { // two horizontal (or vertical) pieces on the same line
    const [p1, p2] = a, [p3, p4] = b;
    if (Math.abs(p1[1] - p2[1]) < 0.5 && Math.abs(p3[1] - p4[1]) < 0.5 && Math.abs(p1[1] - p3[1]) < 0.5)
      return Math.max(0, Math.min(Math.max(p1[0], p2[0]), Math.max(p3[0], p4[0])) - Math.max(Math.min(p1[0], p2[0]), Math.min(p3[0], p4[0])));
    if (Math.abs(p1[0] - p2[0]) < 0.5 && Math.abs(p3[0] - p4[0]) < 0.5 && Math.abs(p1[0] - p3[0]) < 0.5)
      return Math.max(0, Math.min(Math.max(p1[1], p2[1]), Math.max(p3[1], p4[1])) - Math.max(Math.min(p1[1], p2[1]), Math.min(p3[1], p4[1])));
    return 0;
  }
  function segHitsBox(s, b) { // Liang-Barsky
    const [p, q] = s;
    let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
    for (const [P, Q] of [[-dx, p[0] - b.x], [dx, b.x + b.w - p[0]], [-dy, p[1] - b.y], [dy, b.y + b.h - p[1]]]) {
      if (P === 0) { if (Q < 0) return false; continue; }
      const t = Q / P;
      if (P < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t1 - t0 > 1e-6;
  }

  // the numbers of the layout R of model m
  function measure(m, R) {
    const E = m.edges.map((e) => ({ e, r: R.edges[e.id] })).filter((x) => x.r).map(({ e, r }) => ({ e, pts: r.points, loop: r.loop }));
    let crossings = 0, lineOverlap = 0, bends = 0, length = 0, throughBox = 0, overlaps = 0, labelHits = 0;
    for (const { pts, loop } of E) {
      if (!loop) bends += Math.max(0, pts.length - 2);
      for (const [a, b] of segsOf(pts)) length += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
      const A = E[i], B = E[j];
      const share = [A.e.src, A.e.dst].some((x) => x === B.e.src || x === B.e.dst);
      for (const s of segsOf(A.pts)) for (const t of segsOf(B.pts)) {
        if (cross(s, t)) crossings++;
        else if (!share && overlapLen(s, t) > 2) lineOverlap++;
      }
    }
    const N = m.nodes.map((n) => ({ n, b: R.nodes[n.id] })).filter((x) => x.b);
    for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) if (boxesHit(shrink(N[i].b, 1), shrink(N[j].b, 1))) overlaps++;
    for (const { pts, e } of E) for (const { n, b } of N) {
      if (n.id === e.src || n.id === e.dst) continue;
      if (segsOf(pts).some((s) => segHitsBox(s, shrink(b, 2)))) throughBox++;
    }
    // a box inside a group it does not belong to, or two groups that cross
    const gById = new Map(m.groups.map((g) => [g.id, g]));
    const ancestors = (gid) => { const a = []; while (gid) { a.push(gid); gid = (gById.get(gid) || {}).parent; } return a; };
    for (const { n, b } of N) for (const g of m.groups) {
      const gb = R.clusters[g.id]; if (!gb) continue;
      if (!ancestors(n.parent).includes(g.id) && boxesHit(shrink(b, 1), gb)) overlaps++;
    }
    for (let i = 0; i < m.groups.length; i++) for (let j = i + 1; j < m.groups.length; j++) {
      const a = m.groups[i], c = m.groups[j];
      const ba = R.clusters[a.id], bc = R.clusters[c.id]; if (!ba || !bc) continue;
      if (ancestors(a.id).includes(c.id) || ancestors(c.id).includes(a.id)) continue;
      if (boxesHit(shrink(ba, 1), shrink(bc, 1))) overlaps++;
    }
    // texts on boxes, on other texts, on other lines
    const labels = [];
    for (const e of m.edges) { const L = R.edges[e.id] && R.edges[e.id].label; if (L && e.text) labels.push({ b: L, edge: e.id }); }
    for (const l of R.ends) labels.push({ b: l, edge: l.edge });
    for (const l of labels) {
      for (const { b } of N) if (boxesHit(shrink(l.b, 1), b)) labelHits++;
      for (const { e, pts } of E) if (e.id !== l.edge && segsOf(pts).some((s) => segHitsBox(s, shrink(l.b, 1)))) labelHits++;
    }
    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) if (boxesHit(shrink(labels[i].b, 1), shrink(labels[j].b, 1))) labelHits++;
    const B = R.bounds;
    return { boxes: N.length, lines: E.length, groups: m.groups.length, crossings, bends, length: Math.round(length), overlaps, throughBox, lineOverlap, labelHits, width: Math.round(B.w), height: Math.round(B.h) };
  }

  // letters the font inside Wombat does not have: they would be drawn as "?"
  function textWarnings(m) {
    const out = [];
    const look = (s, line, col, what) => {
      const miss = W.text.missing(s || '');
      if (miss.length) out.push(W.diag('warning', m.file, line, col, `${what} has letters that the font inside Wombat does not have: ${miss.join(' ')}. They are drawn as "?". Use other letters, or write them another way.`));
    };
    if (m.title) look(m.title, 1, 1, 'the title');
    for (const n of m.nodes) look(n.label, n.line, n.col, `"${n.id}"`);
    for (const g of m.groups) look(g.label, g.line, g.col, `the group "${g.id}"`);
    for (const e of m.edges) { look(e.label, e.line, e.col, 'the label of this line'); look(e.srcLabel + e.dstLabel, e.line, e.col, 'the text at the end of this line'); }
    return out;
  }

  W.measure = measure;
  W.textWarnings = textWarnings;
})(globalThis.Wombat = globalThis.Wombat || {});
