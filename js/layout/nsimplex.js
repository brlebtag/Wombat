/* Wombat — network simplex (Gansner et al. 1993), as in Graphviz dot and dagre. Given a graph with no cycle and
   edges {v, w, minlen, weight}, finds whole numbers rank[] with rank[w] - rank[v] >= minlen that make
   sum(weight * (rank[w] - rank[v])) as small as possible. The graph must be connected (node 0 reaches all). */
(function (W) {
'use strict';

function networkSimplex(n, edgeList, maxIter = 10000) {
  // merge parallel edges: max minlen, summed weight
  const key = new Map();
  const E = [];
  for (const e of edgeList) {
    const k = e.v * 1e6 + e.w;
    const f = key.get(k);
    if (f) { f.minlen = Math.max(f.minlen, e.minlen); f.weight += e.weight; }
    else { const g = { v: e.v, w: e.w, minlen: e.minlen, weight: e.weight }; key.set(k, g); E.push(g); }
  }
  const inc = Array.from({ length: n }, () => []); // incident edges
  for (const e of E) { inc[e.v].push(e); inc[e.w].push(e); }

  // initial feasible ranks: longest path in topological order
  const rank = new Array(n).fill(0);
  {
    const indeg = new Array(n).fill(0);
    for (const e of E) indeg[e.w]++;
    const q = []; for (let i = 0; i < n; i++) if (!indeg[i]) q.push(i);
    const seen = new Array(n).fill(false);
    for (let qi = 0; qi < q.length; qi++) {
      const v = q[qi]; seen[v] = true;
      for (const e of inc[v]) if (e.v === v) {
        rank[e.w] = Math.max(rank[e.w], rank[v] + e.minlen);
        if (--indeg[e.w] === 0) q.push(e.w);
      }
    }
    if (q.length !== n) throw new Error('networkSimplex: the graph has a cycle');
    // pull sources down toward their successors (dagre's longest path from the bottom gives tighter trees)
    for (let qi = q.length - 1; qi >= 0; qi--) {
      const v = q[qi];
      let best = Infinity;
      for (const e of inc[v]) if (e.v === v) best = Math.min(best, rank[e.w] - e.minlen);
      let hasIn = false;
      for (const e of inc[v]) if (e.w === v) { hasIn = true; break; }
      if (!hasIn && best !== Infinity) rank[v] = best;
    }
  }
  const slack = (e) => rank[e.w] - rank[e.v] - e.minlen;

  // feasible tight spanning tree
  const inTree = new Array(n).fill(false);
  const treeEdge = new Set(); // edges in the tree
  const treeAdj = Array.from({ length: n }, () => []); // [{e, other}]
  const addTree = (e) => { treeEdge.add(e); treeAdj[e.v].push(e); treeAdj[e.w].push(e); };
  const growTight = () => {
    // DFS from tree nodes, adding tight edges
    const stack = [];
    for (let i = 0; i < n; i++) if (inTree[i]) stack.push(i);
    let count = stack.length;
    while (stack.length) {
      const v = stack.pop();
      for (const e of inc[v]) {
        const o = e.v === v ? e.w : e.v;
        if (!inTree[o] && slack(e) === 0) { inTree[o] = true; addTree(e); stack.push(o); count++; }
      }
    }
    return count;
  };
  inTree[0] = true;
  while (growTight() < n) {
    let best = null, bs = Infinity;
    for (const e of E) {
      if (inTree[e.v] === inTree[e.w]) continue;
      const s = slack(e);
      if (s < bs) { bs = s; best = e; }
    }
    if (!best) throw new Error('networkSimplex: the graph is not connected');
    const delta = inTree[best.v] ? bs : -bs;
    for (let i = 0; i < n; i++) if (inTree[i]) rank[i] += delta;
  }

  // low/lim numbering and cut values
  const low = new Array(n), lim = new Array(n), parent = new Array(n), parentEdge = new Array(n);
  const cut = new Map();
  const initLowLim = () => {
    let next = 1;
    const visited = new Array(n).fill(false);
    // iterative postorder from root 0
    const st = [[0, -1, null, 0, next]];
    visited[0] = true; parent[0] = -1; parentEdge[0] = null;
    const order = [];
    while (st.length) {
      const top = st[st.length - 1];
      const [v] = top;
      if (top[3] === 0) top[4] = next;
      if (top[3] < treeAdj[v].length) {
        const e = treeAdj[v][top[3]++];
        const o = e.v === v ? e.w : e.v;
        if (!visited[o]) { visited[o] = true; parent[o] = v; parentEdge[o] = e; st.push([o, v, e, 0, next]); }
      } else {
        low[v] = top[4]; lim[v] = next++; order.push(v); st.pop();
      }
    }
    return order; // postorder
  };
  const calcCut = (child) => {
    const p = parent[child];
    const ge = parentEdge[child];
    const childIsTail = ge.v === child;
    let cv = ge.weight;
    for (const e of inc[child]) {
      if (e === ge) continue;
      const isOut = e.v === child;
      const other = isOut ? e.w : e.v;
      if (other === p) continue;
      const pointsToHead = isOut === childIsTail;
      cv += pointsToHead ? e.weight : -e.weight;
      if (treeEdge.has(e)) {
        const ocv = cut.get(e);
        cv += pointsToHead ? -ocv : ocv;
      }
    }
    return cv;
  };
  const initCuts = () => {
    const post = initLowLim();
    for (const v of post) if (v !== 0) cut.set(parentEdge[v], calcCut(v));
  };
  const updateRanks = () => {
    // preorder from the root
    const st = [0];
    const visited = new Array(n).fill(false); visited[0] = true;
    while (st.length) {
      const v = st.pop();
      for (const e of treeAdj[v]) {
        const o = e.v === v ? e.w : e.v;
        if (visited[o]) continue;
        visited[o] = true;
        rank[o] = e.v === v ? rank[v] + e.minlen : rank[v] - e.minlen;
        st.push(o);
      }
    }
  };
  const isDesc = (v, root) => low[root] <= lim[v] && lim[v] <= lim[root];

  initCuts();
  for (let it = 0; it < maxIter; it++) {
    let leave = null;
    for (const e of treeEdge) if (cut.get(e) < 0) { leave = e; break; }
    if (!leave) break;
    // entering edge
    let v = leave.v, w = leave.w;
    let tailRoot = v, flip = false;
    if (lim[v] > lim[w]) { tailRoot = w; flip = true; }
    let enter = null, bs = Infinity;
    for (const e of E) {
      if (treeEdge.has(e)) continue;
      if (flip === isDesc(e.v, tailRoot) && flip !== isDesc(e.w, tailRoot)) {
        const s = slack(e);
        if (s < bs) { bs = s; enter = e; }
      }
    }
    if (!enter) break;
    // exchange
    treeEdge.delete(leave); cut.delete(leave);
    treeAdj[leave.v] = treeAdj[leave.v].filter(x => x !== leave);
    treeAdj[leave.w] = treeAdj[leave.w].filter(x => x !== leave);
    addTree(enter);
    initCuts();
    updateRanks();
  }
  return rank;
}

W.networkSimplex = networkSimplex;
})(globalThis.Wombat = globalThis.Wombat || {});
