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
    // a group on a layer: the first box inside it is
    const groups = new Map(model.groups.map((g) => [g.id, g]));
    const boxOf = (id) => { if (!groups.has(id)) return id; const n = model.nodes.find((x) => { let p = x.parent; while (p) { if (p === id) return true; p = (groups.get(p) || {}).parent; } return false; }); return n ? n.id : id; };
    for (const h of model.hints) {
      if (h.kind === 'rank') H.same.push(h.ids.map((r) => boxOf(r.id)));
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

  // the room a group keeps around what is inside it, and for its name (a sub-language may draw its own groups:
  // W.groupKinds[kind] = { pad(g), minW(g), draw(g, b) })
  const kindOf = (g) => W.groupKinds && W.groupKinds[g.kind];
  function groupPad(g) {
    if (kindOf(g) && kindOf(g).pad) return kindOf(g).pad(g);
    if (g.pad) return g.pad;
    return { top: 30, bottom: 12, left: 12, right: 12 };
  }

  function place(model, opt = {}) {
    // a sub-language may place its diagrams itself (UML's sequence diagram), or add to this layout (opt.plain: this one)
    const lang = W.languages[model.lang];
    if (lang && lang.place && !opt.plain) return lang.place(model, opt);
    const dir = model.dir || 'down';
    const flipY = dir === 'up', flipX = dir === 'left';
    const byId = new Map(model.nodes.map((n) => [n.id, n]));
    const groupIds = new Set(model.groups.map((g) => g.id));
    const gById = new Map(model.groups.map((g) => [g.id, g]));
    // boxes (a box on a line, as UML's association class, is placed after the layout, in the room of the line's label)
    for (const n of model.nodes) { n.layoutDir = dir; n.box = D.sizeOf(n); }
    // a sub-language may make some boxes larger before the layout (BPMN: a task wide enough for its boundary events)
    if (lang && lang.grow) lang.grow(model);
    // a class with qualifiers (UML) is wide enough for them side by side (tall enough, across)
    for (const n of model.nodes) {
      const qs = [];
      for (const e of model.edges) { if (e.src === e.dst) continue; if (e.srcQual && e.src === n.id) qs.push(e.srcQual); if (e.dstQual && e.dst === n.id) qs.push(e.dstQual); }
      if (!qs.length) continue;
      if (dir === 'down' || dir === 'up') n.box.w = Math.max(n.box.w, qs.reduce((s, q) => s + Math.ceil(T.width(q.text, { size: END_SIZE })) + 12, 0) + 16 * (qs.length - 1));
      else n.box.h = Math.max(n.box.h, qs.length * 20 + 16 * (qs.length - 1));
    }
    for (const g of model.groups) g.layoutDir = dir;
    const nodes = model.nodes.filter((n) => !n.onEdge).map((n) => ({ id: n.id, w: n.box.w, h: n.box.h, parent: n.parent || null, onePort: !!(n.onePort || (W.shapes[n.shape] && W.shapes[n.shape].onePort)), portW: n.portW || 0, edge: n.border || null }));
    const clusters = model.groups.map((g) => {
      const lw = Math.ceil(T.width(g.label, { size: 12, bold: true }));
      g.tw = lw;
      const p = groupPad(g);
      const minW = kindOf(g) && kindOf(g).minW ? kindOf(g).minW(g) : g.minW || lw + 24;
      return { id: g.id, parent: g.parent || null, pad: flipY ? { top: p.bottom, bottom: p.top, left: p.left, right: p.right } : p, minW };
    });
    // a line to a group (a UML package or node with contents) is laid out to the first box inside the group, and
    // cut where it meets the group's border
    const inside = (n, gid) => { let p = n.parent; while (p) { if (p === gid) return true; p = (gById.get(p) || {}).parent; } return false; };
    const repOf = (id) => (groupIds.has(id) ? (model.nodes.find((n) => !n.onEdge && inside(n, id)) || {}).id : id);
    // lines
    const G0 = { dir: dir === 'right' || dir === 'left' ? 'right' : 'down' };
    const edges = model.edges.map((e) => {
      const L = labelOf(e);
      e.text = L.text; e.readDir = L.readDir;
      const up = upEnd(e);
      e.flipped = up === 'dst';
      const head = up === 'dst' ? e.right : e.left;
      const lines = L.text ? L.text.split('\n') : [];
      const size = (e.look && e.look.size) || LABEL_SIZE;
      let lab = lines.length ? { w: Math.ceil(Math.max(...lines.map((l) => T.width(l, { size, bold: e.look && e.look.bold, italic: e.look && e.look.italic })))) + 4 + (L.readDir ? 12 : 0), h: lines.length * T.lineHeight(size) - 2 } : null;
      if (lab && e.labelExtra) lab = { w: lab.w + e.labelExtra, h: lab.h }; // room for what a sub-language draws beside the text
      if (e.assocClass && lab) { // a box on the line and a text: the text near the line, the box farther
        const b = byId.get(e.assocClass).box;
        e.textRoom = lab;
        lab = G0.dir === 'down' ? { w: Math.max(b.w + 24, lab.w), h: lab.h + 6 + b.h } : { w: lab.w + 8 + b.w, h: Math.max(lab.h, b.h + 24) };
      } else if (e.assocClass) { const b = byId.get(e.assocClass).box; lab = G0.dir === 'down' ? { w: b.w + 24, h: b.h } : { w: b.w, h: b.h + 24 }; } // the class beside the line (below it, across), 24 pixels away
      const w = e.weight === undefined ? 1 : e.weight;
      const u = e.srcRep || repOf(e.src), v = e.dstRep || repOf(e.dst); // a sub-language may pick the box inside a group
      return {
        id: e.id, u: e.flipped ? v : u, v: e.flipped ? u : v, kind: e.kind,
        weight: w * (HEAD_WEIGHT[head] || 1), label: lab, bus: head === 'triangle', portAt: e.portAt || null,
      };
    });
    // a qualifier (UML) is a box of its own in the layout, between its class and the line, so it gets its room;
    // after the layout it moves onto the border of the class (qualify, below)
    const qualOf = [];
    for (const e of model.edges) for (const [q, side] of [[e.srcQual, 'src'], [e.dstQual, 'dst']]) {
      if (!q || e.src === e.dst) continue;
      const E = edges.find((x) => x.id === e.id), cls = side === 'src' ? E.u === (e.srcRep || repOf(e.src)) && !e.flipped ? 'u' : e.flipped ? 'v' : 'u' : e.flipped ? 'u' : 'v';
      const c = E[cls], id = `${e.id}:q${side}`;
      const w = Math.ceil(T.width(q.text, { size: END_SIZE })) + 12, h = 20;
      nodes.push({ id, w, h, parent: byId.get(c) ? byId.get(c).parent || null : null, onePort: true, portW: 0 });
      E[cls] = id;
      edges.push(cls === 'u' ? { id: `${id}:link`, u: c, v: id, kind: 'line', weight: 8, label: null, bus: false, portAt: null } : { id: `${id}:link`, u: id, v: c, kind: 'line', weight: 8, label: null, bus: false, portAt: null });
      qualOf.push({ e, q, side, id, c, cls, w, h });
    }
    const G = { dir: G0.dir, nodes, clusters, edges, hints: hintsOf(model), lanes: model.lanes || [] };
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
    qualify(qualOf, R, G0.dir === 'right');
    onBorder(model, R, G0.dir === 'right');
    // the points in the order of the code, cut at the outline of the two boxes (or at the border of a group)
    for (const e of model.edges) {
      const r = R.edges[e.id]; if (!r) continue;
      let pts = r.points.map((p) => p.slice());
      if (e.flipped && !r.loop) pts.reverse();
      if (pts.length >= 2) {
        if (groupIds.has(e.src)) pts = cutAt(pts, R.clusters[e.src], true);
        else if (r.qualAt && r.qualAt.src) { /* the line starts at the outer side of the qualifier */ } else pts[0] = D.clip(byId.get(e.src), R.nodes[e.src], pts[0], pts[1]);
        const n = pts.length;
        if (groupIds.has(e.dst)) pts = cutAt(pts, R.clusters[e.dst], false);
        else if (r.qualAt && r.qualAt.dst) { /* the same at the other end */ } else pts[n - 1] = D.clip(byId.get(e.dst), R.nodes[e.dst], pts[n - 1], pts[n - 2]);
      }
      r.points = pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
    }
    assocClasses(model, R);
    R.ports = [];
    for (const Q of qualOf) if (R.quals && R.quals[Q.id]) R.ports.push(R.quals[Q.id]);
    delete R.quals;
    const named = ports(model, R, byId);
    sockets(model, R, byId);
    R.ends = named.concat(endLabels(model, R, named, opt.textOnText));
    setTexts(model, R);
    groupTexts(model, R);
    groupNames(model, R);
    flowMarks(model, R);
    R.bounds = bounds(R);
    return R;
  }

  // a line laid out to a box inside the group b: the part inside the group goes away (atStart: the group is at the
  // first point)
  function cutAt(pts, b, atStart) {
    const P = atStart ? pts : pts.slice().reverse();
    const In = (p) => p[0] > b.x + 0.01 && p[0] < b.x + b.w - 0.01 && p[1] > b.y + 0.01 && p[1] < b.y + b.h - 0.01;
    let k = 0;
    while (k + 1 < P.length && In(P[k + 1])) k++;
    if (k + 1 >= P.length) return pts; // all inside: nothing to cut
    const [a, c] = [P[k], P[k + 1]];
    let t = 1;
    for (const [v0, v1, edge] of [[a[0], c[0], b.x], [a[0], c[0], b.x + b.w], [a[1], c[1], b.y], [a[1], c[1], b.y + b.h]]) {
      if (v0 === v1) continue;
      const s = (edge - v0) / (v1 - v0);
      if (s >= 0 && s < t) {
        const X = [a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s];
        if (X[0] >= b.x - 0.01 && X[0] <= b.x + b.w + 0.01 && X[1] >= b.y - 0.01 && X[1] <= b.y + b.h + 0.01) t = s;
      }
    }
    const out = [[a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]].concat(P.slice(k + 1));
    return atStart ? out : out.reverse();
  }

  // the nearest point of a line to (x, y)
  function nearest(pts, x, y) {
    let best = null, bd = Infinity;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
      const p = [ax + t * dx, ay + t * dy], d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  // UML's association class: in the room the layout kept for the line's label, on the side away from the line,
  // joined to the line by a dashed line
  function assocClasses(m, R) {
    for (const n of m.nodes) {
      if (!n.onEdge) continue;
      const r = R.edges[n.onEdge], L = r && r.label;
      if (!L) continue;
      const { w, h } = n.box;
      const vertical = m.dir === 'down' || m.dir === 'up';
      const tr = (m.edges.find((e) => e.id === n.onEdge) || {}).textRoom; // a text too: the box at the far end
      const cands = tr
        ? (vertical ? [{ x: L.x + L.w - w, y: L.y + L.h - h }, { x: L.x, y: L.y + L.h - h }] : [{ x: L.x + L.w - w, y: L.y + L.h - h }, { x: L.x + L.w - w, y: L.y }])
        : vertical
          ? [{ x: L.x + L.w - w, y: L.y + (L.h - h) / 2 }, { x: L.x, y: L.y + (L.h - h) / 2 }]
          : [{ x: L.x + (L.w - w) / 2, y: L.y + L.h - h }, { x: L.x + (L.w - w) / 2, y: L.y }];
      let best = cands[0], bd = -1;
      for (const c of cands) { const p = nearest(r.points, c.x + w / 2, c.y + h / 2); const d = (p[0] - c.x - w / 2) ** 2 + (p[1] - c.y - h / 2) ** 2; if (d > bd) { bd = d; best = c; } }
      const b = { x: Math.round(best.x), y: Math.round(best.y), w, h };
      R.nodes[n.id] = b;
      const cx = b.x + w / 2, cy = b.y + h / 2, from = nearest(r.points, cx, cy);
      // to the side of the class that faces the line
      const to = Math.abs(from[0] - cx) * h > Math.abs(from[1] - cy) * w ? [from[0] < cx ? b.x : b.x + w, from[1]] : [from[0], from[1] < cy ? b.y : b.y + h];
      if (vertical) to[1] = from[1] = Math.round(Math.max(b.y + 6, Math.min(b.y + h - 6, from[1])));
      else to[0] = from[0] = Math.round(Math.max(b.x + 6, Math.min(b.x + w - 6, from[0])));
      r.assoc = { from, to };
      r.label = null;
      if (tr) { // the text on the side of the line
        const atRight = best.x > L.x + 0.5, atBottom = best.y > L.y + 0.5;
        r.label = vertical
          ? { x: atRight ? L.x : L.x + L.w - tr.w, y: L.y, w: tr.w, h: tr.h }
          : { x: L.x, y: atBottom ? L.y : L.y + L.h - tr.h, w: tr.w, h: tr.h };
      }
    }
  }

  // UML's ports: a small square on the border where a line names one (Web.http), and the name beside it; the ports
  // no line names go down the left side of their box
  function ports(m, R, byId) {
    const named = [];
    const used = new Set();
    const sq = (x, y, node, name, line) => R.ports.push({ x: x - 5, y: y - 5, w: 10, h: 10, node, name, line });
    for (const e of m.edges) {
      const r = R.edges[e.id]; if (!r) continue;
      const pts = r.points;
      for (const [port, i, j, id0] of [[e.srcPort, 0, 1, e.src], [e.dstPort, pts.length - 1, pts.length - 2, e.dst]]) {
        if (!port) continue;
        // a port on the border, shared by a line from outside and its delegation inside: one square, one name
        const id = (byId.get(id0) && byId.get(id0).portOf) || id0;
        const again = used.has(`${id}.${port.name}`) && byId.get(id0) && byId.get(id0).portOf;
        used.add(`${id}.${port.name}`);
        const P = pts[i], Q = pts[j];
        let dx = Math.sign(Math.round(Q[0] - P[0])), dy = Math.sign(Math.round(Q[1] - P[1])); // out of the box
        pts[i] = [P[0] + dx * 5, P[1] + dy * 5];
        if (again) continue;
        sq(P[0], P[1], id, port.name, port.line);
        const txt = port.label, tw = Math.ceil(T.width(txt, { size: END_SIZE })) + 2;
        // a port that delegates: its name inside the group, out of the way of what is outside
        const pn = byId.get(id0);
        if (pn && pn.portOf && dx) dx = pn.border === 'first' ? 1 : -1;
        const b = dx === 0 ? { x: P[0] + 8, y: P[1] + dy * 13 - 7, w: tw, h: 14 } : { x: dx > 0 ? P[0] + 8 : P[0] - 8 - tw, y: P[1] - 21, w: tw, h: 14 };
        named.push(Object.assign({ edge: e.id, txt, port: true, line: port.line, px: P[0], vert: dx === 0 }, b));
      }
    }
    // two names of pins side by side on one border (in=order,card): the left one goes to the left of its pin
    for (const a of named) for (const c of named) {
      if (a === c || !a.vert || !c.vert || Math.abs(a.y - c.y) > 1 || a.px >= c.px) continue;
      if (a.x < c.x + c.w && c.x < a.x + a.w) a.x = a.px - 8 - a.w;
    }
    for (const x of named) { delete x.px; delete x.vert; }
    for (const el of m.nodes.concat(m.groups)) {
      const list = (el.uml && el.uml.ports || []).filter((p) => !used.has(`${el.id}.${p.name}`));
      const b = R.nodes[el.id] || R.clusters[el.id];
      if (!b || !list.length) continue;
      // the side where the fewest lines end (left, right, bottom, top: the first of the least used)
      const count = { left: 0, right: 0, bottom: 0, top: 0 };
      for (const e of m.edges) {
        const pts = R.edges[e.id] && R.edges[e.id].points; if (!pts || !pts.length) continue;
        for (const [id, P] of [[e.src, pts[0]], [e.dst, pts[pts.length - 1]]]) {
          if (id !== el.id) continue;
          const d = [['left', Math.abs(P[0] - b.x)], ['right', Math.abs(P[0] - b.x - b.w)], ['top', Math.abs(P[1] - b.y)], ['bottom', Math.abs(P[1] - b.y - b.h)]].sort((a, c) => a[1] - c[1])[0][0];
          count[d]++;
        }
      }
      const side = ['left', 'right', 'bottom', 'top'].reduce((a, c) => (count[c] < count[a] ? c : a));
      list.forEach((p, k) => {
        const tw = Math.ceil(T.width(p.label, { size: END_SIZE })) + 2;
        if (side === 'left' || side === 'right') {
          const x = side === 'left' ? b.x : b.x + b.w, y = el.isGroup ? b.y + 30 + k * 20 : Math.round(b.y + b.h / 2 + (k - (list.length - 1) / 2) * 20);
          sq(x, y, el.id, p.name, p.line);
          named.push({ edge: null, txt: p.label, port: true, line: p.line, x: side === 'left' ? x - 8 - tw : x + 8, y: y - 7, w: tw, h: 14 });
        } else {
          const x = b.x + 16 + k * Math.max(24, tw + 12), y = side === 'top' ? b.y : b.y + b.h;
          sq(x, y, el.id, p.name, p.line);
          named.push({ edge: null, txt: p.label, port: true, line: p.line, x: x - 5, y: side === 'top' ? y - 22 : y + 8, w: tw, h: 14 });
        }
      });
    }
    return named;
  }

  // a point on the border of a group (n.border: 'first' or 'last'): laid out in the first or last layer of its group,
  // it moves onto the border of the group there (the nearer of the two borders across the layers), and the ends of
  // its lines move with it. An entry point of a state, the port of a delegation, the end of a line to the group
  function onBorder(m, R, across) {
    for (const n of m.nodes) {
      if (!n.border || !R.nodes[n.id] || !R.clusters[n.parent]) continue;
      const b = R.nodes[n.id], C = R.clusters[n.parent];
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      let nx = cx, ny = cy;
      if (across) nx = Math.abs(cx - C.x) <= Math.abs(C.x + C.w - cx) ? C.x : C.x + C.w;
      else ny = Math.abs(cy - C.y) <= Math.abs(C.y + C.h - cy) ? C.y : C.y + C.h;
      R.nodes[n.id] = { x: nx - b.w / 2, y: ny - b.h / 2, w: b.w, h: b.h };
      if (!across && ny === C.y) C.avoid = (C.avoid || []).concat(nx); // a line through the top border: the name of the group moves aside
      for (const e of m.edges) {
        if (e.src !== n.id && e.dst !== n.id) continue;
        const r = R.edges[e.id]; if (!r || r.points.length < 2) continue;
        const p = r.points, last = p.length - 1;
        const d0 = Math.hypot(p[0][0] - cx, p[0][1] - cy), d1 = Math.hypot(p[last][0] - cx, p[last][1] - cy);
        const i = e.src === e.dst ? -1 : d0 <= d1 ? 0 : last;
        if (i < 0) continue;
        // the end slides along the line to the border (the line runs across the layers there)
        p[i] = across ? [nx, p[i][1]] : [p[i][0], ny];
        const j = i === 0 ? 1 : last - 1;
        if (across ? Math.abs(p[j][1] - p[i][1]) < 0.05 : Math.abs(p[j][0] - p[i][0]) < 0.05) continue;
        // not straight: a bend, so the line still leaves the border straight
        const mid = across ? [p[j][0], p[i][1]] : [p[i][0], p[j][1]];
        if (i === 0) p.splice(1, 0, mid); else p.splice(last, 0, mid);
      }
    }
  }

  // UML's qualifier: a small box on the border of a class, where its association leaves (Bank [account] -- Person).
  // Laid out as a box of its own next to the class; here it moves onto the border of the class, on the side that
  // faces it, and the line starts at its outer side (the multiplicity goes beyond it)
  function qualify(list, R, across) {
    R.quals = {};
    const near = (a, b) => Math.abs(a - b) < 0.05;
    for (const Q of list) {
      const qb = R.nodes[Q.id], cb = R.nodes[Q.c], r = R.edges[Q.e.id];
      delete R.nodes[Q.id]; delete R.edges[`${Q.id}:link`];
      if (!qb || !cb || !r) continue;
      const qx = qb.x + qb.w / 2, qy = qb.y + qb.h / 2, { w, h } = Q;
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      let b, E, out;
      const below = !across && qy >= cb.y + cb.h / 2, above = !across && !below, right = across && qx >= cb.x + cb.w / 2;
      if (below) { const x = clamp(qx, cb.x + w / 2, cb.x + cb.w - w / 2); b = { x: x - w / 2, y: cb.y + cb.h }; E = [x, b.y + h]; out = [0, 1]; }
      else if (above) { const x = clamp(qx, cb.x + w / 2, cb.x + cb.w - w / 2); b = { x: x - w / 2, y: cb.y - h }; E = [x, b.y]; out = [0, -1]; }
      else if (right) { const y = clamp(qy, cb.y + h / 2, cb.y + cb.h - h / 2); b = { x: cb.x + cb.w, y: y - h / 2 }; E = [b.x + w, y]; out = [1, 0]; }
      else { const y = clamp(qy, cb.y + h / 2, cb.y + cb.h - h / 2); b = { x: cb.x - w, y: y - h / 2 }; E = [b.x, y]; out = [-1, 0]; }
      // the line: from E, as it went from the old box; a bend when the box moved across the line
      const atU = Q.cls === 'u';
      const pts = atU ? r.points.slice() : r.points.slice().reverse();
      const rest = pts.slice(1), r1 = rest[0] || pts[0];
      const path = [E];
      if (out[0] === 0 ? !near(E[0], r1[0]) : !near(E[1], r1[1])) {
        const m = out[0] === 0 ? E[1] + out[1] * 10 : E[0] + out[0] * 10;
        if (out[0] === 0) path.push([E[0], m], [r1[0], m]); else path.push([m, E[1]], [m, r1[1]]);
      }
      const all = path.concat(rest);
      const clean = [];
      for (const p of all) { const l = clean[clean.length - 1]; if (!l || !near(l[0], p[0]) || !near(l[1], p[1])) clean.push(p); }
      for (let k = clean.length - 2; k > 0; k--) { const a = clean[k - 1], c = clean[k + 1], p = clean[k]; if ((near(a[0], p[0]) && near(c[0], p[0])) || (near(a[1], p[1]) && near(c[1], p[1]))) clean.splice(k, 1); }
      r.points = atU ? clean : clean.reverse();
      // which end of the line, in the order of the code, starts at a qualifier (not cut at the class)
      r.qualAt = Object.assign(r.qualAt || {}, { [Q.side]: true });
      R.quals[Q.id] = { x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, w, h, node: Q.c, name: '', line: Q.q.line, qual: Q.q.text };
    }
  }

  // how far a text is from its line
  function away(pts, L) {
    let d = Infinity;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const dx = Math.max(0, Math.min(a[0], b[0]) - (L.x + L.w), L.x - Math.max(a[0], b[0])), dy = Math.max(0, Math.min(a[1], b[1]) - (L.y + L.h), L.y - Math.max(a[1], b[1]));
      d = Math.min(d, Math.sqrt(dx * dx + dy * dy));
    }
    return d;
  }

  // a line to a group is laid out to a box inside it, and cut at the border: when its text was on the part that went
  // away, it goes beside the part that is seen, where it touches nothing, as near the middle as it can
  const AWAY = 20;
  function groupTexts(m, R) {
    const groups = new Set(m.groups.map((g) => g.id)), byId = new Map(m.nodes.map((n) => [n.id, n]));
    // the group at an end of a line: the end itself, or the group whose border the end is a point of
    const groupAt = (id) => (groups.has(id) ? id : byId.has(id) && byId.get(id).border ? byId.get(id).parent : null);
    // the text is in the group, and the line is not (both ends in the group: the line is in it too)
    const shut = (r, b) => b && r.label.x >= b.x && r.label.x + r.label.w <= b.x + b.w && r.label.y >= b.y && r.label.y + r.label.h <= b.y + b.h
      && r.points.every(([x, y]) => x <= b.x + 0.1 || x >= b.x + b.w - 0.1 || y <= b.y + 0.1 || y >= b.y + b.h - 0.1);
    const lost = m.edges.filter((e) => {
      const r = R.edges[e.id], ends = [groupAt(e.src), groupAt(e.dst)].filter(Boolean);
      return r && r.label && !e.assocClass && ends.length && r.points.length > 1 && (away(r.points, r.label) > AWAY || ends.some((g) => shut(r, R.clusters[g])));
    });
    if (!lost.length) return;
    const boxes = Object.keys(R.nodes).flatMap((id) => (byId.has(id) ? D.solid(byId.get(id), R.nodes[id]) : []));
    const walls = []; // the borders of the groups, and the strip with their names
    for (const g of m.groups) {
      const b = R.clusters[g.id]; if (!b) continue;
      const top = groupPad(g).top;
      walls.push({ x: b.x, y: b.y, w: b.w, h: top - 4 }, { x: b.x, y: b.y + b.h, w: b.w, h: 0 }, { x: b.x, y: b.y, w: 0, h: b.h }, { x: b.x + b.w, y: b.y, w: 0, h: b.h });
    }
    const on = (a, b) => a.x < b.x + b.w + 2 && b.x < a.x + a.w + 2 && a.y < b.y + b.h + 2 && b.y < a.y + a.h + 2;
    const todo = new Set(lost.map((e) => e.id));
    for (const e of lost) {
      const r = R.edges[e.id], { w, h } = r.label, P = r.points;
      const cost = (b) => {
        let k = 0;
        for (const x of boxes) if (on(b, x)) k += 5;
        for (const x of walls) if (on(b, x)) k += 3;
        for (const x of R.ends) if (on(b, x)) k += 4;
        for (const o of m.edges) {
          const q = R.edges[o.id]; if (!q) continue;
          if (q.label && !todo.has(o.id) && on(b, q.label)) k += 4;
          for (let i = 0; i + 1 < q.points.length; i++) { const [s, t] = [q.points[i], q.points[i + 1]]; if (on(b, { x: Math.min(s[0], t[0]), y: Math.min(s[1], t[1]), w: Math.abs(t[0] - s[0]), h: Math.abs(t[1] - s[1]) })) k += 3; }
        }
        return k;
      };
      const len = []; let total = 0;
      for (let i = 0; i + 1 < P.length; i++) { len.push(Math.abs(P[i + 1][0] - P[i][0]) + Math.abs(P[i + 1][1] - P[i][1])); total += len[i]; }
      let best = null, bk = Infinity, bd = Infinity, at = 0;
      for (let i = 0; i + 1 < P.length; i++) {
        const [a, b] = [P[i], P[i + 1]], up = Math.abs(a[0] - b[0]) < 0.05;
        for (let t = 0; t <= len[i]; t += 6) {
          const x = a[0] + Math.sign(b[0] - a[0]) * t, y = a[1] + Math.sign(b[1] - a[1]) * t;
          const far = Math.abs(at + t - total / 2);
          for (const c of up ? [{ x: x + 6, y: y - h / 2 }, { x: x - 6 - w, y: y - h / 2 }] : [{ x: x - w / 2, y: y + 4 }, { x: x - w / 2, y: y - 4 - h }]) {
            const k = cost(Object.assign(c, { w, h })) + (len[i] < (up ? h : w) ? 1 : 0); // better on a piece as long as the text
            if (k < bk || (k === bk && far < bd)) { bk = k; bd = far; best = c; }
          }
        }
        at += len[i];
      }
      r.label = { x: Math.round(best.x * 10) / 10, y: Math.round(best.y * 10) / 10, w, h };
      todo.delete(e.id);
    }
  }

  // the constraints of a generalization set (UML), {disjoint, complete}: beside the triangle its lines share
  function setTexts(m, R) {
    for (const e of m.edges) {
      const r = R.edges[e.id];
      if (!e.genSet || !r || r.points.length < 2) continue;
      const P = r.points[r.points.length - 1], Q = r.points[r.points.length - 2];
      const dx = Math.sign(Math.round(Q[0] - P[0])), dy = Math.sign(Math.round(Q[1] - P[1]));
      const w = Math.ceil(T.width(e.genSet, { size: END_SIZE })) + 2, h = 14;
      // beside the triangle: the first place that touches no box, line or text (right, left, then farther out)
      const near = dx === 0
        ? [[P[0] + 12, dy > 0 ? P[1] + 1 : P[1] - 15], [P[0] - 12 - w, dy > 0 ? P[1] + 1 : P[1] - 15], [P[0] + 12, dy > 0 ? P[1] + 18 : P[1] - 32], [P[0] - 12 - w, dy > 0 ? P[1] + 18 : P[1] - 32]]
        : [[dx > 0 ? P[0] + 2 : P[0] - 2 - w, P[1] + 10], [dx > 0 ? P[0] + 2 : P[0] - 2 - w, P[1] - 24]];
      const hits = (x, y) => {
        const box = { x, y, w, h };
        const on = (o) => box.x < o.x + o.w && o.x < box.x + box.w && box.y < o.y + o.h && o.y < box.y + box.h;
        if (Object.values(R.nodes).some(on) || R.ends.some(on)) return true;
        for (const q of Object.values(R.edges)) {
          if (q.label && on(q.label)) return true;
          for (let i = 0; i + 1 < q.points.length; i++) {
            const [a, c] = [q.points[i], q.points[i + 1]];
            if (on({ x: Math.min(a[0], c[0]) - 1, y: Math.min(a[1], c[1]) - 1, w: Math.abs(c[0] - a[0]) + 2, h: Math.abs(c[1] - a[1]) + 2 })) return true;
          }
        }
        return false;
      };
      const pick = near.find(([x, y]) => !hits(x, y)) || near[0];
      const b = { x: pick[0], y: pick[1] };
      R.ends.push({ edge: e.id, txt: e.genSet, line: e.line, x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, w, h });
    }
  }

  // UML's information flow (<<flow>>): a small black triangle in the middle of the line, pointing where it goes
  function flowMarks(m, R) {
    for (const e of m.edges) {
      const r = R.edges[e.id];
      if (!e.flowMark || !r || r.points.length < 2) continue;
      const pts = e.right ? r.points : r.points.slice().reverse(); // toward the arrowhead
      let total = 0;
      for (let i = 0; i + 1 < pts.length; i++) total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      let left = total / 2;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (left > l && i + 2 < pts.length) { left -= l; continue; }
        const ux = (b[0] - a[0]) / (l || 1), uy = (b[1] - a[1]) / (l || 1), cx = a[0] + ux * Math.min(left, l), cy = a[1] + uy * Math.min(left, l);
        const f1 = D.f1, tip = [cx + ux * 6, cy + uy * 6], b1 = [cx - ux * 6 - uy * 6, cy - uy * 6 + ux * 6], b2 = [cx - ux * 6 + uy * 6, cy - uy * 6 - ux * 6];
        R.marks = R.marks || [];
        R.marks.push(`<polygon points="${f1(tip[0])},${f1(tip[1])} ${f1(b1[0])},${f1(b1[1])} ${f1(b2[0])},${f1(b2[1])}" fill="${D.COLORS.ink}"/>`);
        break;
      }
    }
  }

  // the cup of a required interface (UML) opens away from the box that requires it: which way it faces
  function sockets(m, R, byId) {
    for (const e of m.edges) {
      const r = R.edges[e.id]; if (!r || r.points.length < 2) continue;
      for (const [id, i, j] of [[e.src, 0, 1], [e.dst, r.points.length - 1, r.points.length - 2]]) {
        const n = byId.get(id);
        if (!n || (n.shape !== 'socket' && n.shape !== 'assembly')) continue;
        const P = r.points[i], Q = r.points[j], b = R.nodes[id];
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        if (n.requirer === e.id) b.face = [Math.sign(Math.round(Q[0] - P[0])), Math.sign(Math.round(Q[1] - P[1]))];
        else if (n.shape === 'assembly') { // the ball's side: the line reaches the small ball, inside the cup
          const d = Math.sqrt((cx - P[0]) ** 2 + (cy - P[1]) ** 2) || 1;
          r.points[i] = [Math.round((P[0] + (cx - P[0]) / d * 4) * 10) / 10, Math.round((P[1] + (cy - P[1]) / d * 4) * 10) / 10];
        }
      }
    }
  }

  // the texts at the two ends of a line (multiplicity, role): beside the last piece, away from the box, where
  // they hit the fewest lines, boxes and other texts. With two texts at one end (UML: the multiplicity and the
  // role), they go on the two sides of the line.
  function endLabels(m, R, seed = [], textOnText = 3) {
    const out = seed.slice();
    const segs = [];
    for (const e of m.edges) { const p = R.edges[e.id] && R.edges[e.id].points; if (p) for (let i = 0; i + 1 < p.length; i++) segs.push([p[i], p[i + 1]]); }
    const nById = new Map(m.nodes.map((n) => [n.id, n]));
    const boxes = Object.keys(R.nodes).flatMap((id) => D.solid(nById.get(id), R.nodes[id]));
    const hits = (b) => {
      let k = 0;
      for (const [p, q] of segs) {
        const x1 = Math.min(p[0], q[0]), x2 = Math.max(p[0], q[0]), y1 = Math.min(p[1], q[1]), y2 = Math.max(p[1], q[1]);
        if (x1 < b.x + b.w && b.x < x2 + 0.5 && y1 < b.y + b.h && b.y < y2 + 0.5) k += 2;
      }
      for (const n of boxes) if (n.x < b.x + b.w && b.x < n.x + n.w && n.y < b.y + b.h && b.y < n.y + n.h) k += 3;
      for (const o of out) if (o.x < b.x + b.w && b.x < o.x + o.w && o.y < b.y + b.h && b.y < o.y + o.h) k += textOnText;
      return k;
    };
    for (const e of m.edges) {
      const pts = R.edges[e.id] && R.edges[e.id].points; if (!pts || pts.length < 2) continue;
      for (const [txt, txt2, P, Q, head] of [[e.srcLabel, e.srcLabel2, pts[0], pts[1], e.left], [e.dstLabel, e.dstLabel2, pts[pts.length - 1], pts[pts.length - 2], e.right]]) {
        const texts = [txt, txt2].filter(Boolean);
        if (!texts.length) continue;
        const dx = Math.sign(Math.round(P[0] - Q[0])), dy = Math.sign(Math.round(P[1] - Q[1])); // into the box
        const side = head === 'diamond' || head === 'diamondFilled' || head === 'triangle' || head === 'plus' ? 10 : 5; // beside the head, not on it
        // along: how far from the box, along the last piece; out: how far from the line, beside it
        const boxesOf = (t, along = 0, out = 0) => {
          const w = Math.ceil(T.width(t, { size: END_SIZE })) + 2, h = 14;
          const c = dx === 0
            ? [[P[0] + side + out + w / 2, P[1] - dy * (h / 2 + 3 + along)], [P[0] - side - out - w / 2, P[1] - dy * (h / 2 + 3 + along)]]
            : [[P[0] - dx * (w / 2 + 5 + along), P[1] - (h / 2 + 3 + out)], [P[0] - dx * (w / 2 + 5 + along), P[1] + (h / 2 + 3 + out)]];
          return c.map(([cx, cy]) => ({ x: cx - w / 2, y: cy - h / 2, w, h }));
        };
        let first = boxesOf(texts[0]), along = 0, outBy = 0;
        let bi = 0, bk = Infinity;
        first.forEach((b, i) => { const k = hits(b); if (k < bk) { bk = k; bi = i; } });
        // both places hit something: a little further along the last piece (not past its other end), or further out
        if (bk > 0) {
          const room = Math.abs(Q[0] - P[0]) + Math.abs(Q[1] - P[1]) - (dx === 0 ? 14 + 6 : Math.ceil(T.width(texts[0], { size: END_SIZE })) + 2 + 10);
          const tries = [];
          for (let a = 4; a <= room && a <= 40; a += 4) tries.push([a, 0]);
          for (let o = 4; o <= 12; o += 4) for (let a = 0; a <= Math.min(room, 40); a += 4) tries.push([a, o]);
          for (const [ta, to] of tries) {
            const c = boxesOf(texts[0], ta, to);
            let ci = 0, ck = Infinity;
            c.forEach((b, i) => { const k = hits(b) + (texts[1] ? hits(boxesOf(texts[1], ta, to)[1 - i]) : 0); if (k < ck) { ck = k; ci = i; } });
            const was = bk + (texts[1] ? hits(boxesOf(texts[1], along, outBy)[1 - bi]) : 0);
            if (ck < was) { first = c; bi = ci; bk = hits(c[ci]); along = ta; outBy = to; if (!ck) break; }
          }
        }
        out.push(Object.assign({ edge: e.id, txt: texts[0] }, first[bi]));
        if (texts[1]) out.push(Object.assign({ edge: e.id, txt: texts[1] }, boxesOf(texts[1], along, outBy)[1 - bi]));
      }
    }
    return out.slice(seed.length);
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
    for (const p of R.ports || []) add(p.x, p.y, p.w, p.h);
    if (x1 === Infinity) return { x: 0, y: 0, w: 0, h: 0 };
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }

  W.place = place;
  W.place.bounds = bounds;
  W.place.away = away;
  W.place.LABEL_SIZE = LABEL_SIZE;
  W.place.END_SIZE = END_SIZE;
})(globalThis.Wombat = globalThis.Wombat || {});
