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
  function meet(a, b) { // where two pieces that cross meet
    const [[x1, y1], [x2, y2]] = a, [[x3, y3], [x4, y4]] = b;
    const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
    return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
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
    const problems = []; // what the warnings say: { kind, … }
    const crossList = []; // which lines cross, and where: { a, b, at: [x, y] }
    for (const { pts, loop } of E) {
      if (!loop) bends += Math.max(0, pts.length - 2);
      for (const [a, b] of segsOf(pts)) length += Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
    }
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
      const A = E[i], B = E[j];
      const share = [A.e.src, A.e.dst].some((x) => x === B.e.src || x === B.e.dst);
      let on = 0;
      for (const s of segsOf(A.pts)) for (const t of segsOf(B.pts)) {
        if (cross(s, t)) { crossings++; crossList.push({ a: A.e, b: B.e, at: meet(s, t) }); }
        else if (!share && overlapLen(s, t) > 2) { lineOverlap++; on += overlapLen(s, t); }
      }
      if (on) problems.push({ kind: 'lineOn', a: A.e, b: B.e, len: Math.round(on) });
    }
    const N = m.nodes.map((n) => ({ n, b: R.nodes[n.id] })).filter((x) => x.b);
    // a box drawn on the border of another on purpose (a boundary event of BPMN on its task) does not count
    const onPurpose = (a, b) => a.onBorderOf === b.id || b.onBorderOf === a.id;
    for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) if (!onPurpose(N[i].n, N[j].n) && boxesHit(shrink(N[i].b, 1), shrink(N[j].b, 1))) { overlaps++; problems.push({ kind: 'boxOn', a: N[i].n, b: N[j].n }); }
    for (const { pts, e } of E) for (const { n, b } of N) {
      if (n.id === e.src || n.id === e.dst || (n.onBorderOf && (n.onBorderOf === e.src || n.onBorderOf === e.dst))) continue;
      if (W.draw.solid(n, b).some((p) => segsOf(pts).some((s) => segHitsBox(s, shrink(p, 2))))) { throughBox++; problems.push({ kind: 'through', e, n }); }
    }
    // a box inside a group it does not belong to, or two groups that cross
    const gById = new Map(m.groups.map((g) => [g.id, g]));
    const ancestors = (gid) => { const a = []; while (gid) { a.push(gid); gid = (gById.get(gid) || {}).parent; } return a; };
    for (const { n, b } of N) for (const g of m.groups) {
      const gb = R.clusters[g.id]; if (!gb) continue;
      if (!ancestors(n.parent).includes(g.id) && boxesHit(shrink(b, 1), gb)) { overlaps++; problems.push({ kind: 'inGroup', n, g }); }
    }
    for (let i = 0; i < m.groups.length; i++) for (let j = i + 1; j < m.groups.length; j++) {
      const a = m.groups[i], c = m.groups[j];
      const ba = R.clusters[a.id], bc = R.clusters[c.id]; if (!ba || !bc) continue;
      if (ancestors(a.id).includes(c.id) || ancestors(c.id).includes(a.id)) continue;
      if (a.overlay || c.overlay) continue; // a frame drawn over others on purpose (UML's fragments)
      if (boxesHit(shrink(ba, 1), shrink(bc, 1))) { overlaps++; problems.push({ kind: 'groupOn', a, b: c }); }
    }
    // texts on boxes, on other texts, on other lines
    const labels = [];
    const eById = new Map(m.edges.map((e) => [e.id, e]));
    for (const e of m.edges) { const L = R.edges[e.id] && R.edges[e.id].label; if (L && e.text) labels.push({ b: L, edge: e.id, txt: e.text }); }
    // the text of a line, far from it: it seems to belong to nothing (a sub-language that draws its texts itself decides)
    for (const e of m.edges) { const r = R.edges[e.id]; if (r && r.label && e.text && !e.ownLabel && !e.assocClass && W.place.away(r.points, r.label) > 40) problems.push({ kind: 'labelAway', e, txt: e.text, d: Math.round(W.place.away(r.points, r.label)) }); }
    for (const l of R.ends) labels.push({ b: l, edge: l.edge, txt: l.txt, line: l.line });
    for (const l of labels) {
      const own = eById.get(l.edge) || { id: `port ${l.txt}`, line: l.line, col: 1, port: true };
      for (const { n, b } of N) if (W.draw.solid(n, b).some((p) => boxesHit(shrink(l.b, 1), p))) { labelHits++; problems.push({ kind: 'labelOnBox', e: own, txt: l.txt, n }); }
      // a message of a sequence diagram that takes time (delay=) crosses the rows it passes, as UML draws it
      for (const { e, pts } of E) if (e.id !== l.edge && !e.slanted && segsOf(pts).some((s) => segHitsBox(s, shrink(l.b, 1)))) { labelHits++; problems.push({ kind: 'labelOnLine', e: own, txt: l.txt, other: e }); }
    }
    const ownOf = (l) => eById.get(l.edge) || { id: `port ${l.txt}`, line: l.line, col: 1, port: true };
    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) if (boxesHit(shrink(labels[i].b, 1), shrink(labels[j].b, 1))) { labelHits++; problems.push({ kind: 'labelOnLabel', e: ownOf(labels[i]), txt: labels[i].txt, other: ownOf(labels[j]), txt2: labels[j].txt }); }
    const B = R.bounds;
    const stats = { boxes: N.length, lines: E.length, groups: m.groups.length, crossings, bends, length: Math.round(length), overlaps, throughBox, lineOverlap, labelHits, width: Math.round(B.w), height: Math.round(B.h) };
    Object.defineProperty(stats, 'problems', { value: problems, enumerable: false });
    Object.defineProperty(stats, 'crossList', { value: crossList, enumerable: false });
    return stats;
  }

  // the problems of the layout as warnings, at the line of the code that can fix them
  function layoutWarnings(m, stats) {
    const out = [];
    // a point on the border of a group is named after the group (or its port)
    const pt = new Map(m.nodes.filter((n) => n.shape === 'borderPoint').map((n) => [n.id, n.shown || n.parent]));
    const shown = (id) => pt.get(id) || id;
    const name = (e) => (e.port ? `the port` : `${shown(e.src)} ${e.op || '--'} ${shown(e.dst)}`);
    const warn = (line, col, msg) => out.push(W.diag('warning', m.file, line, col, msg));
    const seen = new Set();
    const once = (key) => { if (seen.has(key)) return false; seen.add(key); return true; };
    for (const p of stats.problems) {
      if (p.kind === 'boxOn') warn(p.b.line, p.b.col, `the boxes "${p.a.id}" and "${p.b.id}" are on each other. Try place ${p.b.id} below ${p.a.id}.`);
      else if (p.kind === 'inGroup') warn(p.n.line, p.n.col, `the box "${p.n.id}" is drawn inside the group "${p.g.id}", but it does not belong to it.`);
      else if (p.kind === 'groupOn') warn(p.b.line, p.b.col, `the groups "${p.a.id}" and "${p.b.id}" are on each other.`);
      else if (p.kind === 'through' && p.e.kind !== 'anchor' && once('t' + p.e.id + p.n.id)) warn(p.e.line, p.e.col, `the line ${name(p.e)} passes over the box "${p.n.id}". Try place, rank same, or direction=right.`);
      else if (p.kind === 'lineOn') warn(p.b.line, p.b.col, `the lines ${name(p.a)} (line ${p.a.line}) and ${name(p.b)} run on top of each other for ${p.len} pixels: they read as one.`);
      else if (p.kind === 'labelAway') warn(p.e.line, p.e.col, `the text "${p.txt}" of the line ${name(p.e)} is ${p.d} pixels away from its line: it seems to belong to nothing.`);
      else if (p.kind === 'labelOnBox' && once('lb' + p.e.id + p.n.id)) warn(p.e.line, p.e.col, `the text "${p.txt}" of ${p.e.port ? 'a port' : `the line ${name(p.e)}`} sits on the box "${p.n.id}".`);
      else if (p.kind === 'labelOnLine' && once('ll' + p.e.id + p.other.id)) warn(p.e.line, p.e.col, `the text "${p.txt}" of ${p.e.port ? 'a port' : `the line ${name(p.e)}`} sits on the line ${name(p.other)} (line ${p.other.line}).`);
      else if (p.kind === 'labelOnLabel' && once('lt' + p.e.id + p.other.id)) warn(p.other.line, p.other.col, `the texts "${p.txt}" and "${p.txt2}" are on each other (lines ${p.e.line} and ${p.other.line}).`);
    }
    const many = Math.max(4, Math.ceil(stats.lines / 3));
    if (stats.crossings >= many) warn(1, 1, `${stats.crossings} crossings. Try another direction (direction=${m.dir === 'right' ? 'down' : 'right'}), or rank same and place for the boxes that belong together.`);
    // text too small to read
    const small = (look) => look && look.size && look.size < 9;
    for (const n of m.nodes) if (small(n.look)) warn(n.line, n.col, `the text of "${n.id}" has size ${n.look.size}: too small to read. Use 9 or more.`);
    for (const e of m.edges) if (small(e.look)) warn(e.line, e.col, `the label of this line has size ${e.look.size}: too small to read. Use 9 or more.`);
    return out;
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
    for (const el of m.nodes.concat(m.groups)) for (const c of (el.uml && el.uml.comps) || []) for (const it of c) look(it.text, it.line || el.line, 1, `a member of "${el.id}"`);
    for (const g of m.groups) look(g.label, g.line, g.col, `the group "${g.id}"`);
    for (const e of m.edges) { look(e.label, e.line, e.col, 'the label of this line'); look([e.srcLabel, e.dstLabel, e.srcLabel2, e.dstLabel2].join(''), e.line, e.col, 'the text at the end of this line'); }
    return out;
  }

  W.measure = measure;
  W.layoutWarnings = layoutWarnings;
  W.textWarnings = textWarnings;
})(globalThis.Wombat = globalThis.Wombat || {});
