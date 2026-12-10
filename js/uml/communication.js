/* Wombat — UML communication diagrams (UML 2.5, as uml-diagrams.org draws them): the objects and the links between
   them, laid out by the layered engine, and the messages, numbered, as small arrows along the links with their
   texts beside them. */
(function (W) {
  'use strict';
  const T = W.text;
  const { isId, readOptions, lookOf, readStyle, readHint, checkHints } = W.lang;
  const { guillemets, stereos, an } = W.uml.util;
  const LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const OPS = { '->': 'sync', '->>': 'async' };
  const SEQ = /^(\d+[a-z]?)(\.\d+[a-z]?)*$/; // 1, 2.1, 2a, 1.2b
  const MSG = 12, ARROW = 20;

  const typeAfter = (st, ctx) => W.uml.typeAfter(st, ctx);

  function build(statements, ctx) {
    const m = ctx.model, err = ctx.error;
    m.uml = 'communication';
    const byId = new Map(), msgs = [], links = [];
    const isMsg = (st) => st.toks.some((t) => t.t === 'word' && OPS[t.v]) || (st.toks[0] && st.toks[0].t === 'word' && /^\d/.test(st.toks[0].v));
    for (const st of statements) {
      const t0 = st.toks[0];
      if (!t0) { err(st.line, st.col, 'a line cannot start with " : ". Write the message first: 1 a -> b : call()'); continue; }
      const w = t0.t === 'word' ? t0.v : null;
      if (st.block || st.inline) err(st.line, st.col, 'a communication diagram has no blocks.');
      if ((w === 'object' || w === 'actor') && !isMsg(st)) readObject(st, w);
      else if (w === 'style') readStyle(st, ctx);
      else if (w === 'rank' || w === 'place' || w === 'align') readHint(st, ctx);
      else if (w === 'note') readNote(st);
      else if (isMsg(st)) msgs.push(st);
      else if (st.toks.some((t) => t.t === 'word' && t.v === '--')) links.push(st);
      else {
        const near = W.closest(w || '', ['object', 'actor', 'note', 'style', 'rank', 'place', 'align']);
        err(st.line, st.col, `"${t0.v || t0.t}" does not start a statement.${near ? ` Did you mean ${near}?` : ''} In a communication diagram, write: object, actor, a link (a -- b), a message (1 a -> b : call()), note or style.`);
      }
    }

    function readObject(st, kind) {
      const toks = guillemets(st.toks.slice(1));
      const after = typeAfter(st, ctx); // the type after " : ", and what follows it (<<keywords>>, options)
      let i = 0, name = null, type = after.type, text = null;
      if (toks[0] && toks[0].t === 'word') { if (toks[0].v.startsWith(':')) type = toks[0].v.slice(1); else name = toks[0].v; i = 1; }
      if (toks[i] && toks[i].t === 'string') { text = toks[i].v; i++; }
      const stereo = [];
      const rest = toks.slice(i).concat(after.toks);
      for (const x of rest) {
        if (x.t === 'stereo') stereo.push(...stereos(x.v));
        else if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: ${kind} web : WebShop`);
      }
      const o = readOptions(st, rest, LOOK, ctx, an(kind));
      if (!name && !type) { err(st.line, st.col, `${an(kind)} needs a name, a type or both: ${kind} web : WebShop`); return; }
      if (name && !isId(name)) { err(st.line, toks[0].col, `"${name}" is not a name. A name starts with a letter and has letters, digits, _ . or -.`); return; }
      const id = name || `:${type}`;
      if (byId.has(id)) { err(st.line, st.col, `"${id}" is already declared (line ${byId.get(id).line}). Use another name.`); return; }
      const shown = text !== null ? text : name ? (type ? `${name} : ${type}` : name) : `:${type}`;
      const n = { id, label: shown, shape: kind === 'actor' ? 'actor' : 'classifier', look: lookOf(o, ctx), parent: null, line: st.line, col: st.col, declared: true, decl: m.nodes.length, umlKind: kind, uml: { kind, kws: stereo, name: shown, comps: [], bold: false } };
      m.nodes.push(n); byId.set(id, n);
    }

    function readNote(st) {
      const t = st.toks;
      if (!t[1] || t[1].t !== 'string' || !t[2] || t[2].v !== 'on' || !t[3] || t[3].t !== 'word' || t.length > 4) { err(st.line, st.col, 'write: note "Text." on name'); return; }
      const n = { id: `note${m.nodes.length + 1}`, label: t[1].v, shape: 'note', look: {}, parent: null, line: st.line, col: st.col, declared: true, decl: m.nodes.length, umlKind: 'note' };
      m.nodes.push(n); byId.set(n.id, n);
      links.push({ note: n, target: t[3], st });
    }

    const get = (tok, st) => {
      if (byId.has(tok.v)) return byId.get(tok.v);
      const near = W.closest(tok.v, [...byId.keys()]);
      err(st.line, tok.col, `"${tok.v}" is not declared.${near ? ` Did you mean ${near}?` : ''} Declare it first: object ${tok.v} : Type`);
      return null;
    };
    const linkOf = new Map(); // "a|b" -> the link
    for (const L of links) {
      if (L.note) {
        const t = get(L.target, L.st);
        if (t) m.edges.push({ id: `e${m.edges.length + 1}`, src: L.note.id, dst: t.id, left: null, right: null, dashed: true, op: '..', label: '', srcLabel: '', dstLabel: '', look: {}, weight: 1, kind: 'anchor', rel: 'anchor', line: L.st.line, col: L.target.col });
        continue;
      }
      const st = L, toks = st.toks;
      if (toks.length < 3 || toks[1].v !== '--' || toks[0].t !== 'word' || toks[2].t !== 'word') { err(st.line, st.col, 'a link joins two objects: a -- b'); continue; }
      for (const x of toks.slice(3)) if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. A link is: a -- b`);
      if (st.label) { err(st.line, st.label.col, 'a link has no text here: the messages go on lines of their own, 1 a -> b : call()'); continue; }
      const o = readOptions(st, toks.slice(3), { style: 'style', stroke: 'color', line: 'width', weight: 'number' }, ctx, 'a link');
      const a = get(toks[0], st), b = get(toks[2], st);
      if (!a || !b) continue;
      if (a === b) { err(st.line, toks[1].col, 'a link joins two different objects (a link of an object to itself is not drawn yet).'); continue; }
      const key = [a.id, b.id].sort().join('|');
      if (linkOf.has(key)) { err(st.line, toks[1].col, `${a.id} and ${b.id} are already linked (line ${linkOf.get(key).line}).`); continue; }
      const e = { id: `e${m.edges.length + 1}`, src: a.id, dst: b.id, left: null, right: null, dashed: false, op: '--', label: '', srcLabel: '', dstLabel: '', look: lookOf(o, ctx), weight: o.weight === undefined ? 1 : o.weight, kind: 'line', rel: 'link', line: st.line, col: toks[1].col, msgs: [] };
      m.edges.push(e); linkOf.set(key, e);
    }
    // 1 a -> b : text      2 [guard] a -> b : text      1.2*[i=1..n] a -> b : text
    const seen = new Map();
    for (const st of msgs) {
      const toks = st.toks;
      let k = 0, seq = null, extra = [];
      if (toks[0] && toks[0].t === 'word' && /^\d/.test(toks[0].v)) { seq = toks[0]; k = 1; }
      while (toks[k] && toks[k].t === 'word' && /^\*?\[/.test(toks[k].v)) {
        let g = toks[k].v; k++;
        while (!g.endsWith(']') && toks[k] && toks[k].t === 'word') { g += ' ' + toks[k].v; k++; }
        extra.push(g);
      }
      if (!seq) { err(st.line, st.col, `a message has its number first: 1 ${toks.map((t) => t.v).join(' ')}`); continue; }
      let num = seq.v, rec = '';
      if (num.endsWith('*')) { rec = '*'; num = num.slice(0, -1); }
      if (!SEQ.test(num)) { err(st.line, seq.col, `"${seq.v}" is not a number of a message. Write 1, 2, 2.1, 2a or 2b (2a and 2b run at the same time).`); continue; }
      if (seen.has(num)) { err(st.line, seq.col, `the number ${num} is already used (line ${seen.get(num)}). Each message has its own number.`); continue; }
      seen.set(num, st.line);
      const [a, op, b] = toks.slice(k);
      if (!a || !op || !b || !OPS[op.v] || toks.length > k + 3) { err(st.line, (toks[k] || seq).col, `write the message as: ${num} a -> b : text (or ->> for a message that does not wait)`); continue; }
      const A = get(a, st), B = get(b, st);
      if (!A || !B) continue;
      const link = linkOf.get([A.id, B.id].sort().join('|'));
      if (!link) { err(st.line, op.col, `a message runs along a link, and ${A.id} and ${B.id} have none. Add the link: ${A.id} -- ${B.id}`); continue; }
      const guard = extra.filter((g) => g.startsWith('[')), reps = extra.filter((g) => g.startsWith('*'));
      const head = `${num}${rec}${reps.length ? ' ' + reps.join(' ') : ''}${guard.length ? ' ' + guard.join(' ') : ''}`;
      link.msgs.push({ text: `${head}: ${st.label ? st.label.v : ''}`.replace(/: $/, ''), forward: A.id === link.src, kind: OPS[op.v], line: st.line, num });
    }
    // the texts of a link: the messages that go one way, then the others; room for the arrows beside them
    for (const e of m.edges) {
      if (!e.msgs || !e.msgs.length) continue;
      const byNum = (p, q) => p.line - q.line;
      e.groups = [e.msgs.filter((x) => x.forward).sort(byNum), e.msgs.filter((x) => !x.forward).sort(byNum)].filter((g) => g.length);
      e.label = e.groups.map((g) => g.map((x) => x.text).join('\n')).join('\n');
      e.labelExtra = ARROW;
      e.ownLabel = true;
    }
    checkHints(ctx, (id) => byId.has(id), () => [...byId.keys()]);
    m.styles = ctx.styles;
  }

  // after the layout: an arrow beside each group of messages, along the link, and the texts
  function placeComm(model, opt) {
    const R = W.place(model, Object.assign({}, opt, { plain: true }));
    const D = W.draw, { f1, text, COLORS } = D;
    R.marks = R.marks || [];
    const lh = T.lineHeight(MSG);
    for (const e of model.edges) {
      const r = R.edges[e.id];
      if (!e.groups || !r || !r.label) continue;
      const L = r.label, pts = r.points;
      // the piece of the link next to the texts, and its way (from the first object of the link to the other)
      let best = 0, bd = Infinity;
      const cx = L.x + L.w / 2, cy = L.y + L.h / 2;
      for (let i = 0; i + 1 < pts.length; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2, d = (mx - cx) ** 2 + (my - cy) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      const [P, Q] = [pts[best], pts[best + 1]];
      const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 1, ux = (Q[0] - P[0]) / len, uy = (Q[1] - P[1]) / len;
      const vertical = Math.abs(uy) > Math.abs(ux);
      const lineLeft = vertical && P[0] < L.x; // the texts right of a line that goes down
      let y = L.y + 1;
      for (const g of e.groups) {
        const s = g[0].forward ? 1 : -1, dx = ux * s, dy = uy * s;
        const filled = g.every((x) => x.kind === 'sync');
        // the arrow: 14 pixels along the link, at the first text of its group
        const ax = vertical ? (lineLeft ? L.x + 7 : L.x + L.w - 7) : L.x + 7, ay = y + lh / 2;
        const half = 7, x0 = ax - dx * half, y0 = ay - dy * half, x1 = ax + dx * half, y1 = ay + dy * half;
        const nx = -dy, ny = dx;
        R.marks.push(`<path d="M${f1(x0)},${f1(y0)} L${f1(x1)},${f1(y1)}" fill="none" stroke="${COLORS.ink}" stroke-width="1.3"/>`);
        const tip = `${f1(x1)},${f1(y1)}`, b1 = `${f1(x1 - dx * 7 + nx * 4)},${f1(y1 - dy * 7 + ny * 4)}`, b2 = `${f1(x1 - dx * 7 - nx * 4)},${f1(y1 - dy * 7 - ny * 4)}`;
        R.marks.push(filled ? `<polygon points="${tip} ${b1} ${b2}" fill="${COLORS.ink}"/>` : `<polyline points="${b1} ${tip} ${b2}" fill="none" stroke="${COLORS.ink}" stroke-width="1.3"/>`);
        for (const x of g) {
          const tx = vertical && !lineLeft ? L.x + L.w - ARROW : L.x + ARROW;
          R.marks.push(`<g data-id="${D.esc(e.id)}" data-line="${x.line}">${text(tx, y + lh / 2 + MSG * 0.35, x.text, { size: MSG, anchor: vertical && !lineLeft ? 'end' : undefined, fill: COLORS.text })}</g>`);
          y += lh;
        }
      }
    }
    return R;
  }

  W.languages['uml communication'] = { build, place: placeComm, hashWords: true, diagramOptions: { frame: ['on', 'off'] }, frameName: 'sd' };
})(globalThis.Wombat = globalThis.Wombat || {});
