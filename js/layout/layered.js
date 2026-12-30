/* Wombat — the layered layout (the Sugiyama method), with real groups. The steps: break the cycles, put each box
   in a layer (network simplex), order each layer to cut crossings, give the x (network simplex again, as Graphviz
   dot does), and route the lines with horizontal and vertical pieces only. Ties follow the order of the code.

   Input  G = { dir: 'down'|'right', nodes: [{ id, w, h, parent, onePort, portW, edge }], clusters: [{ id, parent, pad: {top,bottom,left,right}, minW }],
                edges: [{ id, u, v, weight, label: {w,h}|null, bus, kind, endU, endV, portAt }],   (u is meant above v)
                (portAt: { nodeId: offset }, a fixed place for the line's end on that box's side, from the middle of the
                side; portW: the part of its side a box spreads its other lines on, and the box does not grow for them;
                edge: 'first' or 'last', a box in the first or last layer of its group: a point on its border)
                hints: { same: [[id…]], below: [[a, b, hint]], order: [[left, right, hint]], align: [[a, b]] },   (below, order: a box or a group)
                lanes: [cid…] }   (lanes: top-level groups that run the whole height, in this order: UML's partitions)
   Output { nodes: {id: {x,y,w,h}}, clusters: {id: {x,y,w,h}}, edges: {id: {points, label: {x,y,w,h}|null, loop}},
            warnings: [{ hint, msg }], stats }   (boxes by their top-left corner; points from u to v) */
(function (W) {
'use strict';
const { networkSimplex } = W;

function layered(G, opt = {}) {
  const O = Object.assign({ nodeSep: 30, rankSep: 40, edgeSep: 14, clusterSep: 24, labelGap: 6, trackSep: 8, sweeps: 32, groupPull: 2, stack: true, straighten: true, sift: true, portGap: 14, short: true }, opt);
  const LR = G.dir === 'right';
  const H = G.hints || {};
  const laneIdx = new Map((G.lanes || []).map((c, i) => [c, i]));
  const warnings = [];
  const T = (w, h) => (LR ? [h, w] : [w, h]); // final size -> layout size

  // ---- the working graph (layout space: ranks go down) ----
  const nodes = new Map();
  G.nodes.forEach((n, i) => { const [w, h] = T(n.w, n.h); nodes.set(n.id, { id: n.id, w, h, parent: n.parent || null, decl: i, loops: [], onePort: !!n.onePort, portW: n.portW || 0, edge: n.edge || null }); });
  const clusters = new Map();
  for (const c of G.clusters) {
    const p = c.pad;
    const pad = LR ? { top: p.left, bottom: p.right, left: p.top, right: p.bottom } : { ...p };
    clusters.set(c.id, { id: c.id, parent: c.parent || null, pad, minW: LR ? 0 : (c.minW || 0), kids: [], nodes: [] });
  }
  for (const c of clusters.values()) if (c.parent) clusters.get(c.parent).kids.push(c.id);
  for (const n of nodes.values()) if (n.parent) clusters.get(n.parent).nodes.push(n.id);
  const cAnc = (cid) => { const a = []; while (cid) { a.push(cid); cid = clusters.get(cid).parent; } return a; }; // self first
  const lca = (a, b) => { const A = cAnc(a); for (const x of cAnc(b)) if (A.includes(x)) return x; return null; };
  const inside = (cid, anc) => cid !== null && cAnc(cid).includes(anc); // cid is anc or below it

  const edges = [];
  for (const e of G.edges) {
    if (e.u === e.v) { nodes.get(e.u).loops.push(e); continue; }
    const lab = e.label ? T(e.label.w, e.label.h) : null;
    edges.push({ id: e.id, u: e.u, v: e.v, kind: e.kind, weight: e.weight === undefined ? 1 : e.weight, label: lab ? { w: lab[0], h: lab[1] } : null, bus: !!e.bus, rev: false, endU: e.endU || 0, endV: e.endV || 0, portAt: e.portAt || null });
  }

  // ---- 1. break cycles: first between groups (so each group can stay compact), then between boxes ----
  {
    // the representative of a node under a group: the child of that group that contains it (a group or the node)
    const repOf = (nid, under) => { let c = nodes.get(nid).parent, prev = 'n:' + nid; while (c !== under) { if (!laneIdx.has(c)) prev = 'c:' + c; c = clusters.get(c).parent; } return prev; }; // (a lane runs the whole height: its boxes count as boxes)
    const byLevel = new Map(); // lca -> { order: [], out: Map(rep -> [{to, e}]) }
    for (const e of edges) {
      const l = lca(nodes.get(e.u).parent, nodes.get(e.v).parent);
      const a = repOf(e.u, l), b = repOf(e.v, l);
      if (a === b || (a.startsWith('n:') && b.startsWith('n:'))) continue;
      if (!byLevel.has(l)) byLevel.set(l, { out: new Map() });
      const L = byLevel.get(l);
      if (!L.out.has(a)) L.out.set(a, []);
      if (!L.out.has(b)) L.out.set(b, []);
      L.out.get(a).push({ to: b, e });
    }
    for (const L of byLevel.values()) {
      const state = new Map();
      for (const start of L.out.keys()) {
        if (state.get(start)) continue;
        const st = [[start, 0]]; state.set(start, 1);
        while (st.length) {
          const top = st[st.length - 1];
          const list = L.out.get(top[0]);
          if (top[1] < list.length) {
            const { to, e } = list[top[1]++];
            const k = state.get(to);
            if (k === 1) e.rev = true;
            else if (!k) { state.set(to, 1); st.push([to, 0]); }
          } else { state.set(top[0], 2); st.pop(); }
        }
      }
    }
    for (const e of edges) if (e.rev) { const t = e.u; e.u = e.v; e.v = t; }
  }
  // ---- rank same (and place left of / right of): boxes that share a layer; a line between two of them runs
  // along the layer ("flat") ----
  const uf = new Map([...nodes.keys()].map(k => [k, k]));
  const find = (k) => { while (uf.get(k) !== k) k = uf.get(k); return k; };
  const unite = (a, b) => { const x = find(a), y = find(b); if (x === y) return; if (nodes.get(x).decl < nodes.get(y).decl) uf.set(y, x); else uf.set(x, y); };
  for (const ids of H.same || []) for (let i = 1; i < ids.length; i++) if (nodes.has(ids[0]) && nodes.has(ids[i])) unite(ids[0], ids[i]);
  // a group in a hint: below it is below all its boxes; beside it is on the layer of its first box
  const boxesOf = (id) => (nodes.has(id) ? [id] : clusters.has(id) ? [...nodes.keys()].filter(k => cAnc(nodes.get(k).parent).includes(id)) : []);
  for (const [a, b] of H.order || []) { const x = boxesOf(a)[0], y = boxesOf(b)[0]; if (x && y) unite(x, y); }
  for (const e of edges) e.flat = find(e.u) === find(e.v);
  // place a below b: kept unless it contradicts the lines or another hint
  const below = [];
  for (const [a, b, hint] of H.below || []) {
    const A = boxesOf(a), B = boxesOf(b);
    if (A.some(x => B.some(y => find(x) === find(y)))) { warnings.push({ hint, msg: 'these two are also on the same layer (rank same), so one cannot be below the other. Remove one of the hints.' }); continue; }
    for (const x of A) for (const y of B) below.push({ a: find(x), b: find(y), hint });
  }
  const leftOut = new Set(); // the hints that could not be kept
  for (let again = true; again;) {
    again = false;
    // cycles between boxes (a group of rank same counts as one): the hints first, never turned; a line that
    // closes a cycle is turned around; a hint that closes one is dropped
    const out = new Map(); for (const k of nodes.keys()) out.set(find(k), []);
    for (const h of below) out.get(h.b).push({ h, to: h.a });
    for (const e of edges) if (!e.flat) out.get(find(e.u)).push({ e, to: find(e.v) });
    const state = new Map();
    for (const start of out.keys()) {
      if (state.get(start)) continue;
      const st = [[start, 0]]; state.set(start, 1);
      while (st.length) {
        const top = st[st.length - 1];
        const list = out.get(top[0]);
        if (top[1] < list.length) {
          const x = list[top[1]++];
          const s = state.get(x.to);
          if (s === 1) { if (x.e) x.e.rev2 = true; else { x.h.dropped = true; leftOut.add(x.h.hint); warnings.push({ hint: x.h.hint, msg: 'this hint contradicts the lines (or another hint) and was left out. The lines decide which box goes above.' }); if (below.some(h => h !== x.h && h.hint === x.h.hint)) again = true; } }
          else if (!s) { state.set(x.to, 1); st.push([x.to, 0]); }
        } else { state.set(top[0], 2); st.pop(); }
        if (again) break;
      }
      if (again) break;
    }
    // a hint with a group makes many pairs: when one cannot be kept, all go, and the search starts over without them
    if (again) { for (const e of edges) e.rev2 = false; for (let i = below.length - 1; i >= 0; i--) if (leftOut.has(below[i].hint)) below.splice(i, 1); continue; }
    for (const e of edges) if (e.rev2) { const t = e.u; e.u = e.v; e.v = t; e.rev = !e.rev; }
  }

  // ---- 2. ranks (network simplex; a line with a label spans two layers, so the label gets a layer of its own) ----
  const ids = [...nodes.keys()];
  const reps = [...new Set(ids.map(find))];
  const idxRep = new Map(reps.map((k, i) => [k, i + 1]));
  const idx = { get: (k) => idxRep.get(find(k)) };
  {
    const nsE = [];
    for (const k of reps) nsE.push({ v: 0, w: idxRep.get(k), minlen: 0, weight: 0 });
    for (const e of edges) if (!e.flat) nsE.push({ v: idx.get(e.u), w: idx.get(e.v), minlen: O.short && !e.label ? 1 : 2, weight: e.weight });
    for (const h of below) if (!h.dropped) nsE.push({ v: idx.get(h.b), w: idx.get(h.a), minlen: 1, weight: 0 });
    let nn = reps.length + 1;
    const top = new Map(), bot = new Map();
    for (const c of clusters.values()) { top.set(c.id, nn++); bot.set(c.id, nn++); }
    for (const c of clusters.values()) {
      const t = top.get(c.id), b = bot.get(c.id), pull = laneIdx.has(c.id) ? 0 : O.groupPull; // a lane is not kept short
      nsE.push({ v: 0, w: t, minlen: 0, weight: 0 }, { v: t, w: b, minlen: 0, weight: 0 });
      for (const k of c.nodes) nsE.push({ v: t, w: idx.get(k), minlen: 0, weight: pull }, { v: idx.get(k), w: b, minlen: 0, weight: pull });
      for (const k of c.kids) nsE.push({ v: t, w: top.get(k), minlen: 0, weight: pull }, { v: bot.get(k), w: b, minlen: 0, weight: pull });
      // a box in the first (or last) layer of its group: a point on the border, nothing between it and the border
      for (const k of c.nodes) {
        const x = nodes.get(k).edge;
        if (!x) continue;
        for (const o of c.nodes) if (o !== k && !nodes.get(o).edge && idx.get(o) !== idx.get(k)) nsE.push(x === 'first' ? { v: idx.get(k), w: idx.get(o), minlen: 0, weight: 0 } : { v: idx.get(o), w: idx.get(k), minlen: 0, weight: 0 });
        for (const kid of c.kids) nsE.push(x === 'first' ? { v: idx.get(k), w: top.get(kid), minlen: 0, weight: 0 } : { v: bot.get(kid), w: idx.get(k), minlen: 0, weight: 0 });
      }
    }
    // stacking: when the lines between two parts of the same group (a group or a box) all go one way,
    // the second part starts below the end of the first one, so layers of a design read as layers
    if (O.stack) {
      const repOf = (nid, under) => { let c = nodes.get(nid).parent, prev = 'n:' + nid; while (c !== under) { if (!laneIdx.has(c)) prev = 'c:' + c; c = clusters.get(c).parent; } return prev; }; // (a lane runs the whole height: its boxes count as boxes)
      const startOf = (r) => r.startsWith('c:') ? top.get(r.slice(2)) : idx.get(r.slice(2));
      const endOf = (r) => r.startsWith('c:') ? bot.get(r.slice(2)) : idx.get(r.slice(2));
      const pairs = new Map();
      for (const e of edges) {
        if (e.kind === 'anchor' || e.flat) continue; // a note stays beside what it talks about
        const l = lca(nodes.get(e.u).parent, nodes.get(e.v).parent);
        const a = repOf(e.u, l), b = repOf(e.v, l);
        if (a === b || (a.startsWith('n:') && b.startsWith('n:'))) continue;
        pairs.set(a + '|' + b, [a, b]);
      }
      // only when it leaves no cycle (with the hints, a group may have to wrap around another)
      const add = [...pairs.values()].map(([a, b]) => ({ v: endOf(a), w: startOf(b), minlen: 1, weight: 0 }));
      if (acyclic(nn, nsE.concat(add))) nsE.push(...add);
    }
    if (!acyclic(nn, nsE)) throw new Error('layered: the layer constraints have a cycle');
    const r = networkSimplex(nn, nsE);
    const min = Math.min(...ids.map(k => r[idx.get(k)]));
    for (const k of ids) nodes.get(k).rank = r[idx.get(k)] - min;
  }
  let maxRank = Math.max(0, ...[...nodes.values()].map(n => n.rank));

  // ---- 3. items: nodes, dummies of long edges, cluster borders ----
  const items = [];
  const layers = Array.from({ length: maxRank + 1 }, () => []);
  const mk = (it) => { it.up = []; it.down = []; items.push(it); layers[it.rank].push(it); return it; };
  // cluster spans (from their nodes, recursively), and a left and right border item in each rank
  const span = new Map(), rawSpan = new Map();
  const raw = (cid) => { // the layers of what is inside
    if (rawSpan.has(cid)) return rawSpan.get(cid);
    const c = clusters.get(cid);
    let lo = Infinity, hi = -Infinity;
    for (const k of c.nodes) { lo = Math.min(lo, nodes.get(k).rank); hi = Math.max(hi, nodes.get(k).rank); }
    for (const k of c.kids) { const s = raw(k); if (s) { lo = Math.min(lo, s[0]); hi = Math.max(hi, s[1]); } }
    const s = lo === Infinity ? null : [lo, hi];
    rawSpan.set(cid, s); return s;
  };
  const spanOf = (cid) => { // a lane fills the layers of its parent (of the whole picture, at the top)
    if (span.has(cid)) return span.get(cid);
    const c = clusters.get(cid);
    const s = laneIdx.has(cid) ? (c.parent ? spanOf(c.parent) : [0, maxRank]) : raw(cid);
    span.set(cid, s); return s;
  };
  for (const n of nodes.values()) n.item = mk({ kind: 'node', id: n.id, w: n.w, h: n.h, rank: n.rank, cluster: n.parent, node: n });
  for (const e of edges) {
    const a = nodes.get(e.u), b = nodes.get(e.v);
    const cl = lca(a.parent, b.parent);
    const sideA = cAnc(a.parent).filter(c => !cAnc(cl).includes(c)); // groups of u below the common one, deepest first
    const sideB = cAnc(b.parent).filter(c => !cAnc(cl).includes(c));
    const lanes2 = laneIdx.has(sideA[sideA.length - 1]) && laneIdx.has(sideB[sideB.length - 1]);
    const clusterAt = (r) => {
      if (lanes2 && r > a.rank + (b.rank - a.rank) / 2) for (const c of sideB) { const sp = spanOf(c); if (sp && r >= sp[0] && r <= sp[1]) return c; }
      for (const c of sideA) { const sp = spanOf(c); if (sp && r >= sp[0] && r <= sp[1]) return c; }
      for (const c of sideB) { const sp = spanOf(c); if (sp && r >= sp[0] && r <= sp[1]) return c; }
      return cl;
    };
    const chain = [a.item];
    const mid = a.rank + Math.floor((b.rank - a.rank) / 2);
    for (let r = a.rank + 1; r < b.rank; r++) {
      const isLab = e.label && r === mid;
      chain.push(mk({ kind: 'dummy', id: `${e.id}#${r}`, w: isLab ? e.label.w + O.labelGap : 0, h: isLab ? e.label.h : 0, rank: r, cluster: clusterAt(r), edge: e, isLabel: isLab }));
    }
    chain.push(b.item);
    e.chain = chain;
    if (e.flat) continue; // a line along a layer takes no part in the order
    for (let i = 0; i + 1 < chain.length; i++) {
      chain[i].down.push({ it: chain[i + 1], e, w: e.weight });
      chain[i + 1].up.push({ it: chain[i], e, w: e.weight });
    }
  }
  for (const cid of clusters.keys()) {
    const s = spanOf(cid); if (!s) continue;
    for (let r = s[0]; r <= s[1]; r++) {
      mk({ kind: 'border', side: 'L', id: `L:${cid}#${r}`, w: 0, h: 0, rank: r, cluster: cid, of: cid });
      mk({ kind: 'border', side: 'R', id: `R:${cid}#${r}`, w: 0, h: 0, rank: r, cluster: cid, of: cid });
    }
  }

  // ---- 4. order inside each rank (barycenters, groups kept together) ----
  const setPos = (L) => L.forEach((it, i) => { it.pos = i; });
  const startOrder = (variant) => {
    for (const L of layers) L.length = 0;
    const seen = new Set();
    const visit = (it) => {
      if (seen.has(it)) return; seen.add(it); layers[it.rank].push(it);
      const ds = variant === 1 ? it.down.slice().reverse() : it.down;
      for (const d of ds) visit(d.it);
    };
    let ns = [...nodes.values()].sort((a, b) => a.rank - b.rank || a.decl - b.decl);
    if (variant === 1) ns = ns.sort((a, b) => a.rank - b.rank || b.decl - a.decl);
    if (variant === 2) { // by rank, then declaration: no DFS
      ns.forEach(n => { seen.add(n.item); layers[n.rank].push(n.item); });
      for (const e of edges) for (const it of e.chain) if (!seen.has(it)) { seen.add(it); layers[it.rank].push(it); }
    }
    if (variant === 3) { // DFS from the sinks, going up
      const visitUp = (it) => { if (seen.has(it)) return; seen.add(it); layers[it.rank].push(it); for (const d of it.up) visitUp(d.it); };
      [...nodes.values()].sort((a, b) => b.rank - a.rank || a.decl - b.decl).forEach(n => visitUp(n.item));
    }
    ns.forEach(n => visit(n.item));
    for (const it of items) if (!seen.has(it)) { seen.add(it); layers[it.rank].push(it); }
    layers.forEach(setPos);
  };
  startOrder(0);

  // put a layer in group order: each group is a block, its borders at its ends, blocks sorted by key
  const childOf = (cid, parentCid) => { // the child cluster of parentCid that contains cid (or null)
    let c = cid, prev = null;
    while (c !== parentCid) { prev = c; c = clusters.get(c).parent; if (c === undefined) return null; }
    return prev;
  };
  const arrange = (L, key) => {
    const build = (cid, list) => {
      const entries = []; const groups = new Map(); let lb = null, rb = null;
      for (const it of list) {
        if (it.kind === 'border' && it.of === cid) { if (it.side === 'L') lb = it; else rb = it; continue; }
        if (it.cluster === cid) { entries.push({ k: key(it), items: [it] }); continue; }
        const ch = childOf(it.cluster, cid);
        if (!groups.has(ch)) { const g = { k: 0, n: 0, list: [], cid: ch }; groups.set(ch, g); entries.push(g); }
        groups.get(ch).list.push(it);
      }
      for (const g of groups.values()) {
        const real = g.list.filter(it => it.kind !== 'border');
        const src = real.length ? real : g.list;
        g.k = src.reduce((s, it) => s + key(it), 0) / src.length;
        g.items = build(g.cid, g.list);
      }
      entries.sort((a, b) => a.k - b.k);
      const out = [];
      if (lb) out.push(lb);
      for (const en of entries) out.push(...en.items);
      if (rb) out.push(rb);
      return out;
    };
    const res = build(null, L);
    L.length = 0; L.push(...res); setPos(L);
  };
  // the same left-to-right order of sibling groups in every rank (or their boxes would overlap)
  const enforceGroups = () => {
    const gpos = new Map(); // cid -> [sum, count]
    for (const L of layers) for (const it of L) {
      if (it.kind === 'border' || !it.cluster) continue;
      for (const c of cAnc(it.cluster)) { const g = gpos.get(c) || [0, 0]; g[0] += it.pos / Math.max(1, L.length - 1); g[1]++; gpos.set(c, g); }
    }
    const gkey = (cid) => { if (laneIdx.has(cid)) return laneIdx.get(cid); const g = gpos.get(cid); return g ? g[0] / g[1] : 0; };
    for (const L of layers) {
      const fix = (cid, list) => {
        const entries = []; const groups = new Map(); let lb = null, rb = null;
        for (const it of list) {
          if (it.kind === 'border' && it.of === cid) { if (it.side === 'L') lb = it; else rb = it; continue; }
          if (it.cluster === cid) { entries.push({ items: [it] }); continue; }
          const ch = childOf(it.cluster, cid);
          if (!groups.has(ch)) { const g = { list: [], cid: ch, isG: true }; groups.set(ch, g); entries.push(g); }
          groups.get(ch).list.push(it);
        }
        const slots = []; const gs = [];
        entries.forEach((en, i) => { if (en.isG) { slots.push(i); gs.push(en); en.items = fix(en.cid, en.list); } });
        gs.sort((a, b) => gkey(a.cid) - gkey(b.cid) || (a.cid < b.cid ? -1 : a.cid > b.cid ? 1 : 0));
        slots.forEach((s, i) => { entries[s] = gs[i]; });
        const out = [];
        if (lb) out.push(lb);
        for (const en of entries) out.push(...en.items);
        if (rb) out.push(rb);
        return out;
      };
      const res = fix(null, L); L.length = 0; L.push(...res); setPos(L);
    }
  };
  // a line's end at a fixed place on its box (the row of a table) counts there: a little left or right of the box
  const fr = (it, e) => (it.kind === 'node' && e.portAt && e.portAt[it.id] !== undefined ? 0.9 * e.portAt[it.id] / Math.max(1, it.w) : 0);
  const P = (n) => n.it.pos + fr(n.it, n.e);
  const crossings = () => {
    let total = 0;
    for (let r = 0; r + 1 < layers.length; r++) {
      const segs = [];
      for (const it of layers[r]) for (const d of it.down) segs.push([it.pos + fr(it, d.e), P(d), d.w]);
      for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
        const a = segs[i], b = segs[j];
        if ((a[0] - b[0]) * (a[1] - b[1]) < 0) total += a[2] * b[2];
      }
    }
    return total;
  };
  const bary = (it, dir) => {
    const ns = dir === 'down' ? it.up : it.down;
    if (!ns.length) return null;
    let s = 0, w = 0;
    for (const n of ns) { s += (P(n) - fr(it, n.e)) * n.w; w += n.w; }
    return s / w;
  };
  const transpose = () => {
    const pairCross = (a, b) => { // crossings if a is left of b
      let c = 0;
      for (const side of ['up', 'down']) for (const x of a[side]) for (const y of b[side]) if (P(x) > P(y)) c += x.w * y.w;
      return c;
    };
    let improved = true, rounds = 0;
    while (improved && rounds++ < 6) {
      improved = false;
      for (const L of layers) for (let i = 0; i + 1 < L.length; i++) {
        const a = L[i], b = L[i + 1];
        if (a.kind === 'border' || b.kind === 'border' || a.cluster !== b.cluster) continue;
        if (pairCross(b, a) < pairCross(a, b)) { L[i] = b; L[i + 1] = a; a.pos = i + 1; b.pos = i; improved = true; }
      }
    }
  };
  const median = (it, dir) => {
    const ns = (dir === 'down' ? it.up : it.down).map(n => P(n) - fr(it, n.e)).sort((a, b) => a - b);
    if (!ns.length) return null;
    const m = Math.floor(ns.length / 2);
    return ns.length % 2 ? ns[m] : (ns[m - 1] + ns[m]) / 2;
  };
  let best = null, bestC = Infinity;
  for (let variant = 0; variant < 4 && bestC > 0; variant++) {
    startOrder(variant);
    layers.forEach(L => arrange(L, it => it.pos));
    enforceGroups(); transpose();
    let c0 = crossings();
    if (c0 < bestC) { bestC = c0; best = layers.map(L => L.slice()); }
    let stale = 0;
    for (let s = 0; s < O.sweeps && bestC > 0 && stale < 6; s++) {
      const down = s % 2 === 0;
      const useMedian = (s >> 1) % 2 === 1;
      const rs = down ? [...layers.keys()].slice(1) : [...layers.keys()].reverse().slice(1);
      for (const r of rs) {
        const L = layers[r];
        const nb = layers[down ? r - 1 : r + 1].length;
        const scale = nb / Math.max(1, L.length);
        arrange(L, it => { const b = (useMedian ? median : bary)(it, down ? 'down' : 'up'); return b === null ? it.pos * scale : b; });
      }
      enforceGroups();
      transpose();
      const c = crossings();
      if (c < bestC) { bestC = c; best = layers.map(L => L.slice()); stale = 0; } else stale++;
    }
  }
  layers.forEach((L, r) => { layers[r] = best[r]; setPos(layers[r]); });
  // sifting: each item tries every place inside its own group in its rank and keeps the one with the fewest crossings
  if (O.sift && bestC > 0) {
    const between = (r) => { // weighted crossings between rank r and r+1
      if (r < 0 || r + 1 >= layers.length) return 0;
      const segs = [];
      for (const it of layers[r]) for (const d of it.down) segs.push([it.pos + fr(it, d.e), P(d), d.w]);
      let t = 0;
      for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
        const a = segs[i], b = segs[j];
        if ((a[0] - b[0]) * (a[1] - b[1]) < 0) t += a[2] * b[2];
      }
      return t;
    };
    const nested = (L) => { // every item sits inside its own group
      const st = [null];
      for (const it of L) {
        if (it.kind === 'border') {
          if (it.side === 'L') { if (clusters.get(it.of).parent !== st[st.length - 1]) return false; st.push(it.of); }
          else { if (st[st.length - 1] !== it.of) return false; st.pop(); }
        } else if (it.cluster !== st[st.length - 1]) return false;
      }
      return true;
    };
    for (let round = 0; round < 3; round++) {
      let gained = false;
      for (let r = 0; r < layers.length; r++) {
        const L = layers[r];
        for (const it of L.slice()) {
          if (it.kind === 'border') continue;
          const local = () => between(r - 1) + between(r);
          let from = L.indexOf(it);
          let bestJ = from, bestV = local();
          L.splice(from, 1);
          for (let j = 0; j <= L.length; j++) {
            if (j === from) continue;
            L.splice(j, 0, it);
            if (nested(L)) { setPos(L); const v = local(); if (v < bestV) { bestV = v; bestJ = j; } }
            L.splice(j, 1);
          }
          L.splice(bestJ, 0, it); setPos(L);
          if (bestJ !== from) gained = true;
        }
      }
      if (!gained) break;
    }
    bestC = crossings();
  }
  // ties follow the code: two boxes side by side swap back to declaration order when that adds no crossing
  {
    const pairCross = (a, b) => { let c = 0; for (const side of ['up', 'down']) for (const x of a[side]) for (const y of b[side]) if (P(x) > P(y)) c += x.w * y.w; return c; };
    let moved = true, rounds = 0;
    while (moved && rounds++ < 20) {
      moved = false;
      for (const L of layers) for (let i = 0; i + 1 < L.length; i++) {
        const a = L[i], b = L[i + 1];
        if (a.kind !== 'node' || b.kind !== 'node' || a.cluster !== b.cluster || b.node.decl > a.node.decl) continue;
        if (pairCross(b, a) <= pairCross(a, b)) { L[i] = b; L[i + 1] = a; a.pos = i + 1; b.pos = i; moved = true; }
      }
    }
  }
  // the order hints (place a left of b), and a line along a layer brought next to its two boxes when that costs
  // no crossing
  {
    const nestedOK = (L) => {
      const st = [null];
      for (const it of L) {
        if (it.kind === 'border') {
          if (it.side === 'L') { if (clusters.get(it.of).parent !== st[st.length - 1]) return false; st.push(it.of); }
          else { if (st[st.length - 1] !== it.of) return false; st.pop(); }
        } else if (it.cluster !== st[st.length - 1]) return false;
      }
      return true;
    };
    const tryMove = (L, it, to, keep) => {
      const from = L.indexOf(it);
      L.splice(from, 1); L.splice(to > from ? to - 1 : to, 0, it); setPos(L);
      if (nestedOK(L) && keep()) return true;
      L.splice(L.indexOf(it), 1); L.splice(from, 0, it); setPos(L);
      return false;
    };
    // a group moves whole, in all the layers it shares with the other; the order of all the layers must still agree
    const agree = () => {
      const num = new Map(), list = [], key = (it) => { const k = it.kind === 'border' ? it.side + ':' + it.of : 'n:' + it.id; if (!num.has(k)) num.set(k, num.size); return num.get(k); };
      for (const L of layers) for (let i = 0; i + 1 < L.length; i++) list.push({ v: key(L[i]), w: key(L[i + 1]) });
      return acyclic(num.size, list) && layers.every(nestedOK);
    };
    const block = (L, id) => {
      if (nodes.has(id)) { const i = L.indexOf(nodes.get(id).item); return i < 0 ? null : [i, i]; }
      const i = L.findIndex(it => it.kind === 'border' && it.side === 'L' && it.of === id);
      return i < 0 ? null : [i, L.findIndex(it => it.kind === 'border' && it.side === 'R' && it.of === id)];
    };
    const moveBlocks = (a, b, last) => { // a before b (last: b goes after a)
      const old = layers.map(L => L.slice());
      for (const L of layers) {
        const p = block(L, a), q = block(L, b);
        if (!p || !q || p[0] < q[0]) continue;
        if (last) { const part = L.splice(q[0], q[1] - q[0] + 1); L.splice(p[1] - part.length + 1, 0, ...part); } else { const part = L.splice(p[0], p[1] - p[0] + 1); L.splice(q[0], 0, ...part); }
        setPos(L);
      }
      if (agree()) return true;
      layers.forEach((L, i) => { L.splice(0, L.length, ...old[i]); setPos(L); });
      return false;
    };
    for (const [a, b, hint] of H.order || []) {
      if (clusters.has(a) || clusters.has(b)) {
        if (!moveBlocks(a, b, false) && !moveBlocks(a, b, true)) warnings.push({ hint, msg: 'the lines or the groups around these two leave no room for this order, so it was left out.' });
        continue;
      }
      const A = nodes.get(a), B = nodes.get(b);
      if (!A || !B || A.rank !== B.rank || A.item.pos < B.item.pos) continue;
      if (!tryMove(layers[A.rank], A.item, B.item.pos, () => true)) warnings.push({ hint, msg: 'the two boxes are in different groups, so this order could not be kept.' });
    }
    const kept = () => (H.order || []).filter(([a, b]) => layers.every(L => { const p = block(L, a), q = block(L, b); return !p || !q || p[0] < q[0]; })).length;
    const hintsKept = kept();
    for (const e of edges) {
      if (!e.flat) continue;
      const a = e.chain[0], b = e.chain[1], L = layers[a.rank];
      const [l, r] = a.pos < b.pos ? [a, b] : [b, a];
      if (L.slice(l.pos + 1, r.pos).every(it => it.kind === 'border')) continue;
      const before = crossings();
      tryMove(L, r, l.pos + 1, () => crossings() <= before && kept() >= hintsKept);
    }
    for (const e of edges) {
      if (!e.flat) continue;
      const a = e.chain[0], b = e.chain[1];
      const [l, r] = a.pos < b.pos ? [a, b] : [b, a];
      e.straight = layers[a.rank].slice(l.pos + 1, r.pos).every(it => it.kind === 'border');
      e.left = l; e.right = r;
    }
  }

  // ---- 5. ports: where each edge leaves and enters a node, spread along the side ----
  const portOut = new Map(), portIn = new Map(); // `${edgeId}` -> offset from the node center (layout x)
  // a line along a layer that cannot be straight leaves from the bottom of both boxes and turns below them
  const flatDown = new Map(); // node item -> [{ e, it: the other item, key }]
  for (const e of edges) {
    if (!e.flat || e.straight) continue;
    const [a, b] = e.chain;
    if (!flatDown.has(a)) flatDown.set(a, []);
    if (!flatDown.has(b)) flatDown.set(b, []);
    flatDown.get(a).push({ e, it: b, key: `${e.id}|u` });
    flatDown.get(b).push({ e, it: a, key: `${e.id}|v` });
  }
  for (const n of nodes.values()) {
    const it = n.item;
    const downs = it.down.concat(flatDown.get(it) || []);
    // a small symbol (a UML diamond, a ball) takes all its lines at the middle of its side
    if (n.onePort) { for (const d of downs) portOut.set(d.key || d.e.id, 0); for (const d of it.up) portIn.set(d.e.id, 0); continue; }
    // a small box with many lines grows, so its ports (and arrowheads) keep apart
    const sides = [downs.filter(d => !d.e.bus || d.key).length + (it.down.some(d => d.e.bus) ? 1 : 0), it.up.length];
    const need = (Math.max(...sides) - 1) * O.portGap + 20;
    if (!n.portW && n.w < need) { n.w = need; it.w = need; }
    for (const [list, map, nextOf] of [[downs, portOut, d => d.it], [it.up, portIn, d => d.it]]) {
      const groups = [];
      const busG = { bus: true, list: [] };
      const fixed = (d) => d.e.portAt && d.e.portAt[n.id] !== undefined;
      for (const d of list) if (fixed(d)) map.set(d.key || d.e.id, d.e.portAt[n.id]);
      for (const d of list) { if (fixed(d)) continue; if (d.e.bus && !d.key && map === portOut) busG.list.push(d); else groups.push({ list: [d] }); }
      if (busG.list.length) groups.push(busG);
      // a line along the layer turns outermost, on the side of the other box, so it crosses none of this box's lines
      for (const g of groups) g.k = g.list[0].key ? (g.list[0].it.pos < it.pos ? -1e9 + g.list[0].it.pos : 1e9 + g.list[0].it.pos) : g.list.reduce((s, d) => s + nextOf(d).pos, 0) / g.list.length;
      groups.sort((a, b) => a.k - b.k);
      const k = groups.length;
      const step = k > 1 ? Math.min(28, ((n.portW || n.w) - 20) / (k - 1)) : 0;
      groups.forEach((g, i) => { const off = Math.round((i - (k - 1) / 2) * step); for (const d of g.list) map.set(d.key || d.e.id, off); });
    }
  }
  const anchor = (it, e, which) => {
    if (it.kind === 'dummy') return it.isLabel ? -Math.round(it.w / 2) : 0;
    return (which === 'out' ? portOut : portIn).get(e.id) || 0;
  };
  // the room a straight line along a layer needs between its two boxes (its label above it, its arrowheads)
  const flatGap = new Map();
  for (const e of edges) if (e.flat && e.straight) flatGap.set(`${e.left.id}|${e.right.id}`, Math.max(O.nodeSep, e.label ? Math.ceil(e.label.w) + 16 : 0));

  // ---- 6. x coordinates: network simplex on the auxiliary graph (straight edges, no overlaps) ----
  const varOf = new Map(); let nv = 1; // 0 is the root
  const vid = (it) => {
    const k = it.kind === 'border' ? `${it.side}:${it.of}` : it.id;
    if (!varOf.has(k)) varOf.set(k, nv++);
    return varOf.get(k);
  };
  items.forEach(vid);
  const aux = [];
  const loopRoom = (n) => n.loops.length ? 18 + 10 * n.loops.length + Math.max(0, ...n.loops.map(e => e.label ? (LR ? e.label.h : e.label.w) + 6 : 0)) + 4 : 0;
  const halfR = (it) => it.w / 2 + (it.kind === 'node' ? loopRoom(it.node) : 0);
  const halfL = (it) => it.w / 2;
  const gap = (a, b) => {
    if (a.kind === 'border' && a.side === 'L' && b.kind === 'border' && b.side === 'R' && a.of === b.of) {
      const c = clusters.get(a.of); return c.pad.left + c.pad.right;
    }
    if (a.kind === 'border' && a.side === 'R' && b.kind === 'border' && b.side === 'L' && laneIdx.has(a.of) && laneIdx.has(b.of)) return 0; // two lanes touch
    if (a.kind === 'border' && a.side === 'L') return clusters.get(a.of).pad.left;   // the first thing inside the group
    if (b.kind === 'border' && b.side === 'R') return clusters.get(b.of).pad.right;  // the last thing inside the group
    if (a.kind === 'border' || b.kind === 'border') return O.clusterSep;
    if (a.kind === 'dummy' || b.kind === 'dummy') return O.edgeSep;
    return flatGap.get(`${a.id}|${b.id}`) || O.nodeSep;
  };
  for (const L of layers) {
    if (L.length) aux.push({ v: 0, w: vid(L[0]), minlen: 0, weight: 0 });
    for (let i = 0; i + 1 < L.length; i++) {
      const a = L[i], b = L[i + 1];
      aux.push({ v: vid(a), w: vid(b), minlen: Math.ceil(halfR(a) + gap(a, b) + halfL(b)), weight: 0 });
    }
  }
  for (const c of clusters.values()) if (span.get(c.id)) aux.push({ v: varOf.get(`L:${c.id}`), w: varOf.get(`R:${c.id}`), minlen: Math.ceil(c.minW), weight: 1 });
  // align a b: their centers on one line across the layers (a strong pull, not a rule)
  for (const ids of H.align || []) {
    for (let i = 1; i < ids.length; i++) {
      const a = nodes.get(ids[i - 1]), b = nodes.get(ids[i]);
      if (!a || !b) continue;
      const n = nv++;
      aux.push({ v: n, w: vid(a.item), minlen: 0, weight: 200 }, { v: n, w: vid(b.item), minlen: 0, weight: 200 });
    }
  }
  for (const e of edges) {
    if (e.flat) continue;
    for (let i = 0; i + 1 < e.chain.length; i++) {
      const a = e.chain[i], b = e.chain[i + 1];
      const dum = (a.kind === 'dummy') + (b.kind === 'dummy');
      const w = e.weight * [1, 2, 8][dum] * 4;
      const n = nv++;
      aux.push({ v: n, w: vid(a), minlen: Math.round(-anchor(a, e, 'out')), weight: w });
      aux.push({ v: n, w: vid(b), minlen: Math.round(-anchor(b, e, 'in')), weight: w });
    }
  }
  const xs = networkSimplex(nv, aux);
  for (const it of items) it.x = xs[vid(it)];

  // ---- 6b. straighten long edges: the network simplex leaves a lone dummy anywhere between the two ends
  // (both pulls weigh the same), which adds a step to the line. Line the dummies up with one end, or with
  // the source for a while and then the target (one step), when they fit between their neighbors.
  if (O.straighten) {
    const fits = (it, nx) => {
      const L = layers[it.rank], i = L.indexOf(it);
      const a = L[i - 1], b = L[i + 1];
      if (a && nx - a.x < Math.ceil(halfR(a) + gap(a, it) + halfL(it)) - 0.01) return false;
      if (b && b.x - nx < Math.ceil(halfR(it) + gap(it, b) + halfL(b)) - 0.01) return false;
      return true;
    };
    const order = edges.slice().sort((p, q) => q.weight - p.weight);
    for (const e of order) {
      if (e.flat) continue;
      const ds = e.chain.slice(1, -1);
      if (!ds.length) continue;
      const a = e.chain[0], b = e.chain[e.chain.length - 1];
      const xa = a.x + anchor(a, e, 'out'), xb = b.x + anchor(b, e, 'in');
      const lineX = (d) => d.x + anchor(d, e, 'in');
      const steps = () => { let k = 0, px = xa; for (const d of ds) { if (Math.abs(lineX(d) - px) > 0.5) k++; px = lineX(d); } if (Math.abs(xb - px) > 0.5) k++; return k; };
      const now = steps();
      if (now <= (Math.abs(xa - xb) > 0.5 ? 1 : 0)) continue;
      // k dummies follow the source, the rest follow the target; try the splits from "all source" to "all target"
      let done = false;
      // a generalization joins the others right under the general class (the shared trunk): follow the target first
      const ks = [...Array(ds.length + 1).keys()];
      if (!e.bus) ks.reverse();
      for (const k of ks) {
        if (done) break;
        const want = ds.map((d, i) => (i < k ? xa : xb) - anchor(d, e, 'in'));
        const old = ds.map(d => d.x);
        let ok = true;
        for (let i = 0; i < ds.length && ok; i++) { if (!fits(ds[i], want[i])) ok = false; else ds[i].x = want[i]; }
        if (ok) done = true; else ds.forEach((d, i) => { d.x = old[i]; });
      }
    }
  }

  // ---- 7. jogs (horizontal pieces) in the channel between two ranks, each on its own track ----
  const channels = Array.from({ length: maxRank + 1 }, () => []); // channel r: between rank r and r+1
  for (const e of edges) {
    e.jogs = [];
    if (e.flat) {
      if (e.straight) continue;
      const [a, b] = e.chain;
      const j = { x1: a.x + portOut.get(`${e.id}|u`), x2: b.x + portOut.get(`${e.id}|v`), busKey: null, e, r: a.rank, flat: true };
      e.jogs.push(j); channels[a.rank].push(j);
      continue;
    }
    for (let i = 0; i + 1 < e.chain.length; i++) {
      const a = e.chain[i], b = e.chain[i + 1];
      const x1 = a.x + anchor(a, e, 'out'), x2 = b.x + anchor(b, e, 'in');
      if (Math.abs(x1 - x2) < 0.5) { e.jogs.push(null); continue; }
      const busKey = e.bus && i === 0 ? `bus:${a.id}` : null;
      const j = { x1, x2, busKey, e, r: a.rank, a, b };
      e.jogs.push(j); channels[a.rank].push(j);
    }
  }
  const tracks = channels.map(list => {
    const groups = []; const byBus = new Map();
    for (const j of list) {
      if (j.busKey) { if (!byBus.has(j.busKey)) { const g = { jogs: [], bus: true }; byBus.set(j.busKey, g); groups.push(g); } byBus.get(j.busKey).jogs.push(j); }
      else groups.push({ jogs: [j] });
    }
    for (const g of groups) {
      g.lo = Math.min(...g.jogs.map(j => Math.min(j.x1, j.x2))); g.hi = Math.max(...g.jogs.map(j => Math.max(j.x1, j.x2)));
      g.right = g.jogs[0].x2 > g.jogs[0].x1; g.start = g.jogs[0].x1;
    }
    for (const g of groups) { g.tops = [...new Set(g.jogs.map(j => j.x1))].concat(g.jogs.filter(j => j.flat).map(j => j.x2)); g.bots = g.jogs.filter(j => !j.flat).map(j => j.x2); }
    const inside = (x, g) => x > g.lo + 0.5 && x < g.hi - 0.5;
    // A above B: B's top pieces cross A's jog, A's bottom pieces cross B's jog; and when A arrives below at the
    // same x where B leaves from above, the two vertical pieces lie on each other (the worst: they read as one line)
    const same = (xs, ys) => xs.filter(x => ys.some(y => Math.abs(x - y) < 1)).length;
    const costAbove = (A, B) => B.tops.filter(x => inside(x, A)).length + A.bots.filter(x => inside(x, B)).length + 100 * same(A.bots, B.tops);
    groups.sort((a, b) => (a.bus === b.bus ? 0 : a.bus ? -1 : 1) || (a.right === b.right ? (a.right ? b.start - a.start : a.start - b.start) : a.right ? -1 : 1));
    for (let pass = 0; pass < groups.length; pass++) { // bubble by pairwise cost
      let moved = false;
      for (let i = 0; i + 1 < groups.length; i++) {
        const A = groups[i], B = groups[i + 1];
        if (costAbove(B, A) < costAbove(A, B)) { groups[i] = B; groups[i + 1] = A; moved = true; }
      }
      if (!moved) break;
    }
    // still two lines on each other: swapping neighbors was not enough, so one of the two jumps over what is between
    const total = (L) => { let c = 0; for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) c += costAbove(L[i], L[k]); return c; };
    for (let pass = 0; pass < groups.length; pass++) {
      let hit = null;
      for (let i = 0; i < groups.length && !hit; i++) for (let k = i + 1; k < groups.length && !hit; k++) if (same(groups[i].bots, groups[k].tops)) {
        let least = total(groups);
        for (const from of [k, i]) for (let to = 0; to < groups.length; to++) {
          const L = groups.slice(); L.splice(to, 0, L.splice(from, 1)[0]);
          const c = total(L);
          if (c < least) { least = c; hit = L; }
        }
      }
      if (!hit) break;
      groups.splice(0, groups.length, ...hit);
    }
    // and when no order solves it (each line arrives where the other one leaves), an end moves 6 pixels on its box
    const strangers = (j, k) => ![k.e.u, k.e.v].some(x => x === j.e.u || x === j.e.v);
    for (let i = 0; i < groups.length; i++) for (let k = i + 1; k < groups.length; k++) {
      const A = groups[i], B = groups[k], [p, q] = [A.jogs[0], B.jogs[0]];
      if (A.jogs.length > 1 || B.jogs.length > 1 || p.flat || q.flat || !strangers(p, q) || Math.abs(p.x2 - q.x1) >= 1) continue;
      const move = (g, j, it, map, end) => {
        const n = it.node;
        if (!n || n.onePort || g.bus || (j.e.portAt && j.e.portAt[n.id] !== undefined)) return false;
        const away = Math.sign(j[end] - j[end === 'x1' ? 'x2' : 'x1']);
        for (const d of [6 * away, -6 * away]) {
          const x = j[end] + d, list = end === 'x1' ? it.down : it.up;
          if (Math.abs(x - it.x) > (n.portW || n.w) / 2 - 6) continue;
          if (list.some(o => o.e !== j.e && Math.abs(it.x + (map.get(o.e.id) || 0) - x) < 5)) continue;
          if (groups.some(o => o !== g && (end === 'x1' ? o.bots : o.tops).some(y => Math.abs(y - x) < 1))) continue;
          map.set(j.e.id, map.get(j.e.id) + d); j[end] = x;
          g.lo = Math.min(j.x1, j.x2); g.hi = Math.max(j.x1, j.x2); g.tops = [j.x1]; g.bots = [j.x2];
          return true;
        }
        return false;
      };
      if (!move(A, p, p.b, portIn, 'x2')) move(B, q, q.a, portOut, 'x1');
    }
    let n = 0;
    groups.forEach((g, i) => {
      let t = 0;
      for (let k = 0; k < i; k++) { const h = groups[k]; if (h.lo < g.hi + O.edgeSep / 2 && g.lo < h.hi + O.edgeSep / 2) t = Math.max(t, h.t + 1); }
      g.t = t; n = Math.max(n, t + 1);
      for (const j of g.jogs) j.t = t;
    });
    return n;
  });

  // ---- 8. y coordinates: rank heights, channels wide enough for the tracks and the group borders ----
  const rankH = layers.map(L => Math.max(0, ...L.map(it => it.h)));
  const levels = (cid, r, which) => { // how many group borders stack at rank r (self and the chain of children)
    const s = span.get(cid); if (!s || s[which === 'top' ? 0 : 1] !== r) return 0;
    const c = clusters.get(cid);
    let k = 0; for (const ch of c.kids) k = Math.max(k, levels(ch, r, which));
    return k + (which === 'top' ? c.pad.top : c.pad.bottom);
  };
  const topSpace = layers.map((_, r) => Math.max(0, ...[...clusters.keys()].map(c => levels(c, r, 'top'))));
  const botSpace = layers.map((_, r) => Math.max(0, ...[...clusters.keys()].map(c => levels(c, r, 'bottom'))));
  const ry = [];
  const chanTop = [], chanH = [];
  let y = 0;
  for (let r = 0; r <= maxRank; r++) {
    if (r === 0) y = topSpace[0] + rankH[0] / 2;
    else {
      const pure = (L) => L.length > 0 && L.every(it => it.kind !== 'node');
      const minGap = O.short && !pure(layers[r - 1]) && !pure(layers[r]) ? O.rankSep : O.rankSep / 2;
      const free = Math.max(minGap, (tracks[r - 1] + 1) * O.trackSep);
      chanTop[r - 1] = ry[r - 1] + rankH[r - 1] / 2 + botSpace[r - 1];
      chanH[r - 1] = free;
      y = chanTop[r - 1] + free + topSpace[r] + rankH[r] / 2;
    }
    ry[r] = y;
  }
  // the lines along the last layer turn in a channel below it
  const flatLab = channels.map(list => Math.max(0, ...list.filter(j => j.flat && j.e.label).map(j => j.e.label.h + 4)));
  if (tracks[maxRank]) {
    chanTop[maxRank] = ry[maxRank] + rankH[maxRank] / 2 + botSpace[maxRank];
    chanH[maxRank] = Math.max(O.rankSep / 2, (tracks[maxRank] + 1) * O.trackSep);
  }
  for (let r = 0; r <= maxRank; r++) if (flatLab[r] && chanH[r] !== undefined) { // room for the label under the turn
    for (let k = r + 1; k <= maxRank; k++) { ry[k] += flatLab[r]; if (chanTop[k] !== undefined) chanTop[k] += flatLab[r]; }
  }
  for (const it of items) it.y = ry[it.rank];
  const trackY = (j) => chanTop[j.r] + (j.t + 1) * chanH[j.r] / (tracks[j.r] + 1);

  // ---- 9. routes ----
  const out = { nodes: {}, clusters: {}, edges: {} };
  const F = (x, y) => (LR ? [y, x] : [x, y]); // layout point -> final point
  const finalLabel = (label) => { const [cx, cy] = F(label.cx, label.cy); const [w, h] = LR ? [label.h, label.w] : [label.w, label.h]; return { x: cx - w / 2, y: cy - h / 2, w, h }; };
  for (const e of edges) {
    if (e.flat) { // along a layer: straight from side to side, or down, along the channel below, and up
      const [a, b] = e.chain;
      let P, label = null;
      if (e.straight) {
        const s = a.x < b.x ? 1 : -1, y0 = a.y;
        P = [[a.x + s * a.w / 2, y0], [b.x - s * b.w / 2, y0]];
        if (e.label) label = { cx: Math.round((P[0][0] + P[1][0]) / 2), cy: y0 - e.label.h / 2 - 3, w: e.label.w, h: e.label.h };
      } else {
        const j = e.jogs[0], ty = trackY(j);
        P = [[j.x1, a.y + a.h / 2], [j.x1, ty], [j.x2, ty], [j.x2, b.y + b.h / 2]];
        if (e.label) label = { cx: Math.round((j.x1 + j.x2) / 2), cy: ty + 3 + e.label.h / 2, w: e.label.w, h: e.label.h };
      }
      if (e.rev) P = P.reverse();
      out.edges[e.id] = { points: P.map(p => F(p[0], p[1])), label: label ? finalLabel(label) : null, flat: true };
      continue;
    }
    const pts = [];
    const a0 = e.chain[0];
    pts.push([a0.x + anchor(a0, e, 'out'), a0.y + a0.h / 2]);
    let label = null;
    for (let i = 1; i < e.chain.length; i++) {
      const b = e.chain[i];
      const j = e.jogs[i - 1];
      const bx = b.x + anchor(b, e, 'in');
      if (j) { const ty = trackY(j); pts.push([pts[pts.length - 1][0], ty], [bx, ty]); }
      if (b.kind === 'dummy') {
        if (b.isLabel) label = { cx: b.x - Math.round(b.w / 2) + O.labelGap + e.label.w / 2, cy: b.y, w: e.label.w, h: e.label.h };
      } else pts.push([bx, b.y - b.h / 2]);
    }
    let P = simplify(pts);
    if (e.rev) P = P.reverse();
    out.edges[e.id] = { points: P.map(p => F(p[0], p[1])), label: label ? finalLabel(label) : null };
  }
  for (const n of nodes.values()) {
    const it = n.item;
    const [cx, cy] = F(it.x, it.y);
    const [w, h] = LR ? [n.h, n.w] : [n.w, n.h];
    out.nodes[n.id] = { x: cx - w / 2, y: cy - h / 2, w, h };
    // a line from a box to itself: a loop on its right side (below, from left to right), the label beside it
    const L = n.loops.length;
    n.loops.forEach((e, k) => {
      const d = Math.min(10 + 6 * k, n.h / 2 - 3);
      const lx = it.x + n.w / 2 + 18 + 10 * k;
      const lp = [[it.x + n.w / 2, it.y - d], [lx, it.y - d], [lx, it.y + d], [it.x + n.w / 2, it.y + d]];
      let label = null;
      if (e.label) {
        const [lw, lh] = T(e.label.w, e.label.h);
        label = finalLabel({ cx: it.x + n.w / 2 + 8 + 10 * L + 6 + lw / 2, cy: it.y + (k - (L - 1) / 2) * (lh + 2), w: lw, h: lh });
      }
      out.edges[e.id] = { points: lp.map(p => F(p[0], p[1])), label, loop: true };
    });
  }
  for (const c of clusters.values()) {
    const s = span.get(c.id); if (!s) continue;
    const x1 = xs[varOf.get(`L:${c.id}`)], x2 = xs[varOf.get(`R:${c.id}`)];
    const y1 = ry[s[0]] - rankH[s[0]] / 2 - levels(c.id, s[0], 'top');
    const y2 = ry[s[1]] + rankH[s[1]] / 2 + levels(c.id, s[1], 'bottom');
    const [ax, ay] = F(x1, y1), [bx, by] = F(x2, y2);
    out.clusters[c.id] = { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) };
  }
  out.stats = { ranks: maxRank + 1, items: items.length, crossingsInOrder: bestC };
  out.warnings = warnings;
  return out;
}

function simplify(P) {
  const out = [];
  for (const p of P) {
    const q = out[out.length - 1];
    if (q && Math.abs(q[0] - p[0]) < 0.01 && Math.abs(q[1] - p[1]) < 0.01) continue;
    out.push(p);
    while (out.length >= 3) {
      const [a, b, c] = out.slice(-3);
      const col = (Math.abs(a[0] - b[0]) < 0.01 && Math.abs(b[0] - c[0]) < 0.01) || (Math.abs(a[1] - b[1]) < 0.01 && Math.abs(b[1] - c[1]) < 0.01);
      if (col) out.splice(out.length - 2, 1); else break;
    }
  }
  return out;
}

// no cycle in a list of {v, w} edges over n nodes (Kahn)
function acyclic(n, list) {
  const indeg = new Array(n).fill(0), out = Array.from({ length: n }, () => []);
  for (const e of list) { indeg[e.w]++; out[e.v].push(e.w); }
  const q = []; for (let i = 0; i < n; i++) if (!indeg[i]) q.push(i);
  let seen = 0;
  for (let i = 0; i < q.length; i++) { seen++; for (const w of out[q[i]]) if (--indeg[w] === 0) q.push(w); }
  return seen === n;
}

W.layered = layered;
})(globalThis.Wombat = globalThis.Wombat || {});
