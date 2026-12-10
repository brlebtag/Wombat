/* Wombat — from the model to the picture's geometry: the size of each box, which end of each line goes above,
   the layout (js/layout/layered.js) in the four directions, the lines cut at the outline of their shapes, and
   the texts at the ends of the lines.
   W.place(model) -> { nodes: {id: {x,y,w,h}}, clusters, edges: {id: {points, label, loop, flat}}, ends: [{edge, txt, x,y,w,h}],
                      bounds: {x,y,w,h}, stats }   (the points of a line go from its first name to its second) */
(function (W) {
  'use strict';
  const T = W.text, D = W.draw;

  const UPHEADS = ['triangle', 'diamond', 'diamondFilled'];
  const HEAD_WEIGHT = { triangle: 3, diamond: 2, diamondFilled: 2 };
  const LABEL_SIZE = 12, END_SIZE = 11;

  // the text of a line's label: the "reading arrow" (" >" at the end, "< " at the start) becomes a small triangle
  function labelOf(e) {
    const raw = e.label || '';
    const readDir = /\s>$/.test(raw) ? 1 : /^<\s/.test(raw) ? -1 : 0;
    const t = raw.replace(/\s+>$/, '').replace(/^<\s+/, '');
    const text = [e.stereo ? `«${e.stereo}»` : '', t].filter(Boolean).join(' ');
    return { text, readDir };
  }

  // which end goes above: the general class and the whole (triangle, diamond) go up; an arrow points down
  function upEnd(e) {
    if (e.up) return e.up; // a sub-language may decide
    if (UPHEADS.includes(e.right)) return 'dst';
    if (UPHEADS.includes(e.left)) return 'src';
    if (e.right === 'arrow' || e.right === 'arrowFilled') return 'src';
    if (e.left === 'arrow' || e.left === 'arrowFilled') return 'dst';
    return 'src';
  }

  // the hints, from what is seen (below, right of) to the layout's terms (layers and order)
  function hintsOf(model) {
    const H = { same: [], below: [], order: [], align: [] };
    const dir = model.dir;
    const layerAxis = dir === 'down' || dir === 'up' ? 'y' : 'x';
    const layerSign = dir === 'up' || dir === 'left' ? -1 : 1;
    // a is after b on the axis (a has the bigger x or y)
    const after = (a, b, axis, hint) => {
      if (axis === layerAxis) H.below.push(layerSign > 0 ? [a, b, hint] : [b, a, hint]);
      else H.order.push([b, a, hint]);
    };
    for (const h of model.hints) {
      if (h.kind === 'rank') H.same.push(h.ids.map((r) => r.id));
      else if (h.kind === 'align') H.align.push(h.ids.map((r) => r.id));
      else if (h.kind === 'place') {
        const a = h.a.id, b = h.b.id;
        if (h.rel === 'below') after(a, b, 'y', h);
        else if (h.rel === 'above') after(b, a, 'y', h);
        else if (h.rel === 'right') after(a, b, 'x', h);
        else after(b, a, 'x', h);
      }
    }
    return H;
  }

  // the room a group keeps around what is inside it, and for its name
  function groupPad(g) {
    if (g.pad) return g.pad;
    return { top: 30, bottom: 12, left: 12, right: 12 };
  }

  function place(model, opt = {}) {
    const dir = model.dir || 'down';
    const flipY = dir === 'up', flipX = dir === 'left';
    const byId = new Map(model.nodes.map((n) => [n.id, n]));
    // boxes
    const nodes = model.nodes.map((n) => { n.box = D.sizeOf(n); return { id: n.id, w: n.box.w, h: n.box.h, parent: n.parent || null }; });
    const clusters = model.groups.map((g) => {
      const lw = Math.ceil(T.width(g.label, { size: 12, bold: true }));
      g.tw = lw;
      const p = groupPad(g);
      return { id: g.id, parent: g.parent || null, pad: flipY ? { top: p.bottom, bottom: p.top, left: p.left, right: p.right } : p, minW: g.minW || lw + 24 };
    });
    // lines
    const edges = model.edges.map((e) => {
      const L = labelOf(e);
      e.text = L.text; e.readDir = L.readDir;
      const up = upEnd(e);
      e.flipped = up === 'dst';
      const head = up === 'dst' ? e.right : e.left;
      const lines = L.text ? L.text.split('\n') : [];
      const size = (e.look && e.look.size) || LABEL_SIZE;
      const lab = lines.length ? { w: Math.ceil(Math.max(...lines.map((l) => T.width(l, { size, bold: e.look && e.look.bold, italic: e.look && e.look.italic })))) + 4 + (L.readDir ? 12 : 0), h: lines.length * T.lineHeight(size) - 2 } : null;
      const w = e.weight === undefined ? 1 : e.weight;
      return {
        id: e.id, u: e.flipped ? e.dst : e.src, v: e.flipped ? e.src : e.dst, kind: e.kind,
        weight: w * (HEAD_WEIGHT[head] || 1), label: lab, bus: head === 'triangle',
      };
    });
    const G = { dir: dir === 'right' || dir === 'left' ? 'right' : 'down', nodes, clusters, edges, hints: hintsOf(model) };
    const R = W.layered(G, opt);
    for (const w of R.warnings) {
      const h = w.hint;
      model.warnings.push(W.diag('warning', model.file, h.line, h.col, w.msg));
    }
    // the directions up and left: the picture is mirrored (the texts are not)
    if (flipY || flipX) {
      const m = (b) => ({ x: flipX ? -(b.x + b.w) : b.x, y: flipY ? -(b.y + b.h) : b.y, w: b.w, h: b.h });
      for (const k of Object.keys(R.nodes)) R.nodes[k] = m(R.nodes[k]);
      for (const k of Object.keys(R.clusters)) R.clusters[k] = m(R.clusters[k]);
      for (const r of Object.values(R.edges)) {
        r.points = r.points.map(([x, y]) => [flipX ? -x : x, flipY ? -y : y]);
        if (r.label) r.label = m(r.label);
      }
    }
    // the points in the order of the code, cut at the outline of the two boxes
    for (const e of model.edges) {
      const r = R.edges[e.id]; if (!r) continue;
      const pts = r.points.map((p) => p.slice());
      if (e.flipped && !r.loop) pts.reverse();
      const n = pts.length;
      if (n >= 2) {
        pts[0] = D.clip(byId.get(e.src), R.nodes[e.src], pts[0], pts[1]);
        pts[n - 1] = D.clip(byId.get(e.dst), R.nodes[e.dst], pts[n - 1], pts[n - 2]);
      }
      r.points = pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
    }
    R.ends = endLabels(model, R);
    groupNames(model, R);
    R.bounds = bounds(R);
    return R;
  }

  // the texts at the two ends of a line (multiplicity, role): beside the last piece, away from the box, where
  // they hit the fewest lines, boxes and other texts
  function endLabels(m, R) {
    const out = [];
    const segs = [];
    for (const e of m.edges) { const p = R.edges[e.id] && R.edges[e.id].points; if (p) for (let i = 0; i + 1 < p.length; i++) segs.push([p[i], p[i + 1]]); }
    const boxes = Object.values(R.nodes);
    const hits = (b) => {
      let k = 0;
      for (const [p, q] of segs) {
        const x1 = Math.min(p[0], q[0]), x2 = Math.max(p[0], q[0]), y1 = Math.min(p[1], q[1]), y2 = Math.max(p[1], q[1]);
        if (x1 < b.x + b.w && b.x < x2 + 0.5 && y1 < b.y + b.h && b.y < y2 + 0.5) k += 2;
      }
      for (const n of boxes) if (n.x < b.x + b.w && b.x < n.x + n.w && n.y < b.y + b.h && b.y < n.y + n.h) k += 3;
      for (const o of out) if (o.x < b.x + b.w && b.x < o.x + o.w && o.y < b.y + b.h && b.y < o.y + o.h) k += 3;
      return k;
    };
    for (const e of m.edges) {
      const pts = R.edges[e.id] && R.edges[e.id].points; if (!pts || pts.length < 2) continue;
      for (const [txt, P, Q, head] of [[e.srcLabel, pts[0], pts[1], e.left], [e.dstLabel, pts[pts.length - 1], pts[pts.length - 2], e.right]]) {
        if (!txt) continue;
        const w = Math.ceil(T.width(txt, { size: END_SIZE })) + 2, h = 14;
        const dx = Math.sign(Math.round(P[0] - Q[0])), dy = Math.sign(Math.round(P[1] - Q[1])); // into the box
        const side = head === 'diamond' || head === 'diamondFilled' || head === 'triangle' ? 10 : 5; // beside the head, not on it
        const cands = dx === 0
          ? [[P[0] + side + w / 2, P[1] - dy * (h / 2 + 3)], [P[0] - side - w / 2, P[1] - dy * (h / 2 + 3)]]
          : [[P[0] - dx * (w / 2 + 5), P[1] - (h / 2 + 3)], [P[0] - dx * (w / 2 + 5), P[1] + (h / 2 + 3)]];
        let best = null, bk = Infinity;
        for (const [cx, cy] of cands) { const b = { x: cx - w / 2, y: cy - h / 2, w, h }; const k = hits(b); if (k < bk) { bk = k; best = b; } }
        out.push(Object.assign({ edge: e.id, txt }, best));
      }
    }
    return out;
  }

  // the name of a group goes at its top left or, when a line passes there, at the first free place along the top
  function groupNames(m, R) {
    const segs = [];
    for (const r of Object.values(R.edges)) for (let i = 0; i + 1 < r.points.length; i++) segs.push([r.points[i], r.points[i + 1]]);
    const hits = (b) => segs.filter(([p, q]) => Math.min(p[0], q[0]) < b.x + b.w && b.x < Math.max(p[0], q[0]) && Math.min(p[1], q[1]) < b.y + b.h && b.y < Math.max(p[1], q[1])).length;
    for (const g of m.groups) {
      const b = R.clusters[g.id]; if (!b) continue;
      let best = 0, bh = Infinity;
      for (let dx = 0; 10 + dx + g.tw + 8 <= b.w; dx += 4) {
        const k = hits({ x: b.x + 2 + dx, y: b.y + 4, w: g.tw + 16, h: 20 }); // 8 pixels free on each side
        if (k < bh) { bh = k; best = dx; }
        if (!k) break;
      }
      b.nameX = 10 + best; // from the left side of the group
    }
  }

  function bounds(R) {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    const add = (x, y, w = 0, h = 0) => { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x + w); y2 = Math.max(y2, y + h); };
    for (const b of Object.values(R.nodes)) add(b.x, b.y, b.w, b.h);
    for (const b of Object.values(R.clusters)) add(b.x, b.y, b.w, b.h);
    for (const e of Object.values(R.edges)) { for (const p of e.points) add(p[0], p[1]); if (e.label) add(e.label.x, e.label.y, e.label.w, e.label.h); }
    for (const l of R.ends || []) add(l.x, l.y, l.w, l.h);
    if (x1 === Infinity) return { x: 0, y: 0, w: 0, h: 0 };
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }

  W.place = place;
  W.place.LABEL_SIZE = LABEL_SIZE;
  W.place.END_SIZE = END_SIZE;
})(globalThis.Wombat = globalThis.Wombat || {});
