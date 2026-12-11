/* Wombat — the free sub-language (diagram free): any shape, any line. A name used in a line without being
   declared becomes a plain box. Statements: node, group { }, style, note, the lines (a -> b -> c : label) and the
   layout hints (rank same, place, align). */
(function (W) {
  'use strict';
  const { parseOp, isId, readOptions, lookOf, readStyle, readHint, checkHints } = W.lang;

  const SHAPES = ['box', 'rounded', 'pill', 'ellipse', 'circle', 'diamond', 'hexagon', 'cylinder', 'cloud', 'document', 'person', 'queue', 'folder', 'note',
    // the shapes of a flowchart (js/flow/draw-flow.js)
    'parallelogram', 'documents', 'slanted', 'trapezoid', 'display', 'subroutine', 'delay', 'stored', 'internal', 'drum', 'loopstart', 'loopend', 'offpage', 'triangle', 'orjunction', 'sumjunction', 'parallel', 'bracket'];
  const LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const NODE_OPTS = Object.assign({ shape: SHAPES }, LOOK);
  const GROUP_OPTS = Object.assign({}, LOOK);
  const EDGE_OPTS = { style: 'style', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool', weight: 'number' };

  function build(statements, ctx) {
    const m = ctx.model;
    const byId = new Map(); // nodes and groups
    let notes = 0;

    const addNode = (id, label, shape, look, parent, line, col, declared) => {
      const n = { id, label, shape, look, parent, line, col, declared, decl: m.nodes.length };
      m.nodes.push(n); byId.set(id, n);
      return n;
    };
    const ref = (tok, st, parent) => {
      // a name in a line: a declared box, or a new plain box
      const id = tok.v;
      if (tok.t === 'word' && !isId(id)) { ctx.error(st.line, tok.col, W.lang.notName(id)); return null; }
      const n = byId.get(id);
      if (n && n.isGroup) { ctx.error(st.line, tok.col, `"${id}" is a group. A line connects two boxes: pick a box inside the group.`); return null; }
      if (n) return n;
      return addNode(id, id, 'box', {}, parent, st.line, tok.col, false);
    };

    const readBlock = (list, parent) => {
      for (const st of list) {
        const t0 = st.toks[0];
        if (st.elseOf) ctx.error(st.line, st.col, '"} …" continues a block only in diagrams that have "else"; put "}" on its own line.');
        if (!t0) { ctx.error(st.line, st.col, `a line cannot start with " : ". Write the line first: a -> b : ${st.label ? st.label.v : 'label'}`); continue; }
        const w = t0.t === 'word' ? t0.v : null;
        if (w === 'node') readNode(st, parent);
        else if (w === 'group') readGroup(st, parent);
        else if (w === 'style') { if (parent) ctx.error(st.line, st.col, 'declare styles at the top level, outside groups.'); else readStyle(st, ctx); }
        else if (w === 'note') readNote(st, parent);
        else if (w === 'rank' || w === 'place' || w === 'align') readHint(st, ctx);
        else if (st.toks.some((t) => t.t === 'word' && parseOp(t.v))) readEdge(st, parent);
        else if (w === 'diagram') ctx.error(st.line, st.col, 'only the first line says "diagram". Remove this line, or start a new file.');
        else ctx.error(st.line, st.col, `"${t0.v || t0.t}" does not start a statement. In a free diagram, write: node, group, style, note, rank same, place, align, or a line such as a -> b.`);
        if ((st.block || st.inline) && w !== 'group') ctx.error(st.line, st.col, 'only a group has a { } block here.');
      }
    };

    function readNode(st, parent) {
      const [, idt, ...rest] = st.toks;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { ctx.error(st.line, st.col, 'a node needs a name: node api "Public API" shape=rounded'); return; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') ctx.error(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: node ${idt.v} "Label" shape=box`);
      if (st.label) ctx.error(st.line, st.label.col - 2, `a node has no " : ". Put its text in quotes: node ${idt.v} "${st.label.v}"`);
      const o = readOptions(st, rest.slice(k), NODE_OPTS, ctx, 'a node');
      const old = byId.get(idt.v);
      if (old) {
        if (old.isGroup || old.declared) { ctx.error(st.line, idt.col, `"${idt.v}" is already declared (line ${old.line}). Use another name.`); return; }
        // used in a line above, declared now: the declaration wins
        Object.assign(old, { label, shape: o.shape || 'box', look: lookOf(o, ctx), parent, line: st.line, col: idt.col, declared: true });
        return;
      }
      addNode(idt.v, label, o.shape || 'box', lookOf(o, ctx), parent, st.line, idt.col, true);
    }

    function readGroup(st, parent) {
      const [, idt, ...rest] = st.toks;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { ctx.error(st.line, st.col, 'a group needs a name: group ci "CI" { … }'); return; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') ctx.error(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: group ${idt.v} "Label" { … }`);
      const o = readOptions(st, rest.slice(k), GROUP_OPTS, ctx, 'a group');
      if (byId.has(idt.v)) { ctx.error(st.line, idt.col, `"${idt.v}" is already used (line ${byId.get(idt.v).line}). Use another name for the group.`); return; }
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent, line: st.line, col: idt.col, isGroup: true, kind: 'group' };
      m.groups.push(g); byId.set(g.id, g);
      if (st.inline) ctx.error(st.line, st.inline.col, 'write the inside of a group on the lines below "{", one statement per line.');
      if (!st.block) { ctx.error(st.line, st.col, `a group needs a block: group ${idt.v} "${label}" { … }`); return; }
      readBlock(st.block, g.id);
    }

    function readNote(st, parent) {
      // note "text" [on X]   or   note id "text" [on X]
      const t = st.toks;
      let k = 1, id = null;
      if (t[k] && t[k].t === 'word' && t[k + 1] && t[k + 1].t === 'string') { id = t[k].v; k++; }
      if (!t[k] || t[k].t !== 'string') { ctx.error(st.line, st.col, 'a note needs its text in quotes: note "Under one hour." on human'); return; }
      const text = t[k].v; k++;
      let target = null;
      if (t[k] && t[k].t === 'word' && t[k].v === 'on') {
        if (!t[k + 1] || (t[k + 1].t !== 'word' && t[k + 1].t !== 'string')) { ctx.error(st.line, t[k].col, 'say what the note is on: note "…" on Order'); return; }
        target = t[k + 1]; k += 2;
      }
      const o = readOptions(st, t.slice(k), LOOK, ctx, 'a note');
      for (const x of t.slice(k)) if (x.t !== 'option') ctx.error(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: note "text" on Name`);
      if (id && byId.has(id)) { ctx.error(st.line, t[1].col, `"${id}" is already used. Use another name for the note.`); return; }
      const n = addNode(id || `note${++notes}`, text, 'note', lookOf(o, ctx), parent, st.line, st.col, true);
      if (target) pendingNotes.push({ n, target, st });
    }
    const pendingNotes = [];

    function readEdge(st, parent) {
      // a ["end"] op ["end"] b [op b …] [options] [: label]
      const toks = st.toks;
      const items = []; // {node} | {op}
      let i = 0;
      const isRef = (t) => t && (t.t === 'word' && !parseOp(t.v) || t.t === 'string');
      const pend = { end: null };
      while (i < toks.length && toks[i].t !== 'option') {
        const t = toks[i];
        if (t.t === 'word' && parseOp(t.v)) {
          if (!items.length || items[items.length - 1].op) { ctx.error(st.line, t.col, `"${t.v}" needs a box on each side: a ${t.v} b`); return; }
          items.push({ op: parseOp(t.v), tok: t, before: pend.end }); pend.end = null;
          i++; continue;
        }
        if (t.t === 'stereo') { ctx.error(st.line, t.col, `<<${t.v}>> belongs to UML diagrams. In a free diagram, write it in the label: a -> b : «${t.v}»`); i++; continue; }
        if (!isRef(t)) { ctx.error(st.line, t.col, `"${t.v || t.t}" is not expected in a line. Write: a -> b : label`); return; }
        const prev = items[items.length - 1];
        // a string right before an operator, after a box, is the text at that end ("1", "0..*")
        if (t.t === 'string' && prev && !prev.op && toks[i + 1] && toks[i + 1].t === 'word' && parseOp(toks[i + 1].v)) { pend.end = t.v; i++; continue; }
        // a string right after an operator, followed by a box, is the text at the other end
        if (t.t === 'string' && prev && prev.op && isRef(toks[i + 1])) { prev.after = t.v; i++; continue; }
        if (prev && !prev.op) { ctx.error(st.line, t.col, `two boxes with no line between them. Write: ${prev.tok.v} -> ${t.v}`); return; }
        items.push({ tok: t });
        i++;
      }
      if (items.length < 3 || items[items.length - 1].op) { ctx.error(st.line, st.col, 'a line needs a box at each end: a -> b'); return; }
      for (const t of toks.slice(i)) if (t.t !== 'option') ctx.error(st.line, t.col, `"${t.v || t.t}" is not expected after the options. Put the options at the end, and the label after " : ".`);
      const o = readOptions(st, toks.slice(i), EDGE_OPTS, ctx, 'a line');
      const look = lookOf(o, ctx);
      const nodes = items.filter((x) => !x.op).map((x) => ref(x.tok, st, parent));
      if (nodes.some((n) => !n)) return;
      const ops = items.filter((x) => x.op);
      ops.forEach((x, k) => {
        m.edges.push({
          id: `e${m.edges.length + 1}`, src: nodes[k].id, dst: nodes[k + 1].id,
          left: x.op.left, right: x.op.right, dashed: x.op.dashed, op: x.op.text,
          label: k === ops.length - 1 && st.label ? st.label.v : '', srcLabel: x.before || '', dstLabel: x.after || '',
          look, weight: o.weight === undefined ? 1 : o.weight, kind: 'line', line: st.line, col: x.tok.col,
        });
      });
    }

    readBlock(statements, null);
    for (const { n, target, st } of pendingNotes) {
      const t = byId.get(target.v);
      if (!t) { const near = W.closest(target.v, [...byId.keys()]); ctx.error(st.line, target.col, `"${target.v}" is not an element of this diagram.${near ? ` Did you mean ${near}?` : ''}`); continue; }
      if (t.isGroup) { ctx.error(st.line, target.col, `a note goes on a box, and "${target.v}" is a group. Pick a box inside it.`); continue; }
      m.edges.push({ id: `e${m.edges.length + 1}`, src: n.id, dst: t.id, left: null, right: null, dashed: true, op: '..', label: '', srcLabel: '', dstLabel: '', look: {}, weight: 1, kind: 'anchor', line: st.line, col: target.col });
    }
    checkHints(ctx, (id) => byId.has(id) && !byId.get(id).isGroup, () => m.nodes.map((n) => n.id));
    m.styles = ctx.styles;
  }

  W.languages.free = { build, SHAPES, words: ['node', 'group', 'style', 'note', 'rank', 'place', 'align'] };
})(globalThis.Wombat = globalThis.Wombat || {});
