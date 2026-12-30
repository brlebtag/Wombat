/* Wombat — Machinations diagrams (diagram machinations): the economy of a game, as in Joris Dormans' framework and the
   tool machinations.io. Sources make resources, pools keep them, sinks take them out, gates share them out, converters
   turn them into others, traders swap them, delays and queues hold them, registers work out a value, an end stops the game. A solid line moves resources (mine -> gold : 3), a dashed one changes or
   allows something (carts ..> dig : +1), and it may end on another line, by its name (mine -> gold id=dig : 1).
   For the layout, the rate of a line is a small box on it (a pill), so a dashed line to a line is a line to a box; after
   the layout the two halves of the line are joined again. Wombat draws the diagram, it does not play it.
   The symbols: js/machinations/draw-machinations.js. */
(function (W) {
  'use strict';
  const { parseOp, isId, isColor, notName, readOptions, lookOf, readStyle, readHint, checkHints } = W.lang;
  const closest = (w, list) => W.closest(w, list);

  const KINDS = ['source', 'sink', 'pool', 'gate', 'converter', 'trader', 'delay', 'queue', 'register', 'end'];
  const HOLDS = ['delay', 'queue'];
  const WHEN = ['auto', 'click', 'enable'];
  // the words after the name, for each kind
  const MARKS = { source: WHEN, sink: WHEN.concat('all'), pool: WHEN.concat('push', 'all'), gate: WHEN.concat('random', 'all'), converter: WHEN.concat('multiple'), trader: WHEN.concat('multiple'), delay: WHEN, queue: WHEN, register: ['auto', 'click'], end: [] };
  const LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const NO_OF = ['trader', 'register', 'end']; // they have no resource of their own
  const START = ['pool', 'register'];
  const EDGE_OPTS = { id: 'text', of: 'text', style: 'style', stroke: 'color', text: 'color', line: 'width', bold: 'bool', italic: 'bool', weight: 'number' };
  const OTHER = ['resource', 'group', 'note', 'style', 'rank', 'place', 'align'];
  const an = (w) => (/^[aeiou]/.test(w) ? `an ${w}` : `a ${w}`);

  // ---- the texts of the lines ----
  const NUM = '\\d+(?:\\.\\d+)?', DICE = '\\d*[dD]\\d+(?:\\s*[+-]\\s*\\d+)?';
  const RATE = new RegExp(`^(?:all|${DICE}|${NUM}%?)(?:\\s+every\\s+(?:${DICE}|${NUM}))?$`);
  const CHANGE = new RegExp(`^[+-](?:\\d+/\\d+|${DICE}|${NUM}%?)$`);
  const PACE = new RegExp(`^[+-]${NUM}i$`);
  const NAME = /^[A-Za-z_]\w*$/; // the name of a value, in the formula of a register
  const WHILE = new RegExp(`^(?:(?:>=|<=|==|!=|>|<)\\s*-?${NUM}%?|-?${NUM}\\.\\.-?${NUM})$`);
  const RATES = '3, D6, 25%, all, or 5 every 60';
  const STATES = '+1 or -2 (changes it), >=6, ==0 or 1..5 (allows it), = (the same value)';

  // the text after the " : ", and a caption in quotes at its end: 3 "Dig" -> { value: '3', caption: 'Dig' }
  function textOf(st) {
    if (!st.label) return { value: '', caption: '' };
    if (st.raw.slice(st.label.at + 1).trim()[0] === '"') return { value: '', caption: st.label.v }; // all in quotes
    const m = /^(.*?)\s*"([^"]*)"$/.exec(st.label.v);
    return m ? { value: m[1].trim(), caption: m[2] } : { value: st.label.v.trim(), caption: '' };
  }

  function build(statements, ctx) {
    const m = ctx.model, err = ctx.error, warn = ctx.warn;
    if (!m.dirGiven) m.dir = 'right';
    const byId = new Map(), lineById = new Map();
    const lines = [], notes = [], resources = new Map(), ofs = [];
    let noteN = 0;
    const isLine = (st) => st.toks.some((t) => t.t === 'word' && parseOp(t.v));
    const taken = (id, st, tok, what) => {
      const old = byId.get(id) || lineById.get(id);
      if (old) err(st.line, tok.col, `"${id}" is already used (line ${old.line}). Use another name${what ? ` for ${what}` : ''}.`);
      return !!old;
    };

    function readBlock(list, parent) {
      for (const st of list) {
        const t0 = st.toks[0], w = t0 && t0.t === 'word' ? t0.v : null;
        if (st.elseOf && !t0) continue;
        if (isLine(st)) readLine(st);
        else if (KINDS.includes(w)) readNode(st, parent);
        else if (w === 'group') readGroup(st, parent);
        else if (w === 'note') readNote(st, parent);
        else if (w === 'style') { if (parent) err(st.line, st.col, 'declare styles at the top level, outside the groups.'); else readStyle(st, ctx); }
        else if (w === 'resource') { if (parent) err(st.line, st.col, 'declare resources at the top level, outside the groups.'); else readResource(st); }
        else if (w === 'rank' || w === 'place' || w === 'align') readHint(st, ctx);
        else if (w === 'diagram') err(st.line, st.col, 'only the first line says "diagram". Remove this line, or start a new file.');
        else if (w === 'drain') err(st.line, st.col, `a drain is called a sink: sink ${st.toks[1] ? st.toks[1].v : 'spend'}`);
        else {
          const near = w ? closest(w, KINDS.concat(OTHER)) : null;
          err(st.line, st.col, `"${t0 ? t0.v || t0.t : ':'}" does not start a statement.${near ? ` Did you mean ${near}?` : ''} In a Machinations diagram, write a node (${KINDS.join(', ')}) with its name, a line such as a -> b : 3 or a ..> b : +1, or group, note, style.`);
        }
        if ((st.block || st.inline) && w !== 'group') err(st.line, st.col, 'only a group has a { } block here.');
      }
    }

    // resource gold "Gold" color=#b7791f: a kind of resource, with its color (or the next one of Wombat's)
    function readResource(st) {
      const [, idt, ...rest] = st.toks, ex = 'resource gold "Gold" color=#b7791f';
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, (idt || st).col, idt && idt.t === 'word' ? notName(idt.v) : `a resource needs a name: ${ex}`); return; }
      const r = { id: idt.v, label: idt.v, color: null, line: st.line, col: idt.col };
      rest.forEach((t, i) => { if (t.t === 'string' && i === 0) r.label = t.v; else if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: ${ex}`); });
      if (st.label) err(st.line, st.label.col - 2, `a resource has no " : ". Write: ${ex}`);
      const o = readOptions(st, rest, { color: 'text' }, ctx, 'a resource');
      if (o.color !== undefined) {
        if (isColor(o.color)) r.color = o.color.toLowerCase();
        else err(st.line, rest.find((t) => t.t === 'option' && t.k === 'color').col, `"${o.color}" is not a color. Write #rgb, #rrggbb or a name such as red, blue, gray.`);
      }
      if (resources.has(r.id)) { err(st.line, idt.col, `the resource "${r.id}" is already declared (line ${resources.get(r.id).line}).`); return; }
      if (!r.color) { const { PALETTE } = W.machDraw; r.color = PALETTE[resources.size % PALETTE.length]; }
      resources.set(r.id, r);
    }
    // of=gold, on a node or a line: checked when all the resources are read
    const keepOf = (o, st, what) => { if (o.of !== undefined) { what.of = o.of; ofs.push({ what, st, tok: st.toks.find((t) => t.t === 'option' && t.k === 'of') }); } };

    // source mine "Mine" auto; pool gold "Gold" start=10 push
    function readNode(st, parent) {
      const [kt, idt, ...rest] = st.toks, kind = kt.v, ex = `${kind} ${kind === 'end' ? 'win' : 'gold'} "Text"`;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, (idt || kt).col, idt && idt.t === 'word' ? notName(idt.v) : `${an(kind)} needs a name, for the lines to use: ${ex}`); return; }
      const n = { id: idt.v, label: idt.v, shape: W.machDraw.shapeOf(kind), mach: kind, parent, line: st.line, col: idt.col, declared: true, decl: m.nodes.length, onePort: kind === 'gate', portW: 44 };
      rest.forEach((t, i) => {
        if (t.t === 'option') return;
        if (t.t === 'string' && i === 0) { n.label = t.v; return; }
        if (t.t === 'word' && MARKS[kind].includes(t.v)) {
          if (WHEN.includes(t.v)) { if (n.when && n.when !== t.v) err(st.line, t.col, `a node acts in one way: ${n.when} or ${t.v}, not both.`); n.when = t.v; }
          else n[t.v] = true;
          return;
        }
        const near = t.t === 'word' ? closest(t.v, MARKS[kind]) : null;
        const all = [...new Set([].concat(...Object.values(MARKS)))];
        if (t.t === 'word' && all.includes(t.v)) err(st.line, t.col, `"${t.v}" is not for ${an(kind)}: only for ${Object.keys(MARKS).filter((k) => MARKS[k].includes(t.v)).join(', ')}.`);
        else err(st.line, t.col, `"${t.v || t.t}" is not expected here.${near ? ` Did you mean ${near}?` : ''} Write: ${ex}${MARKS[kind].length ? `, then one or more of: ${MARKS[kind].join(', ')}` : ''}`);
      });
      if (st.label) err(st.line, st.label.col - 2, `a node has no " : ". Put its text in quotes: ${kind} ${idt.v} "${st.label.v}"`);
      const o = readOptions(st, rest, Object.assign(START.includes(kind) ? { start: 'number' } : {}, kind === 'register' ? { formula: 'text' } : {}, NO_OF.includes(kind) ? {} : { of: 'text' }, LOOK), ctx, an(kind));
      if (taken(idt.v, st, idt)) return;
      n.look = lookOf(o, ctx);
      if (o.start !== undefined) n.start = o.start;
      if (kind === 'register' && n.start !== undefined && n.when !== 'click') err(st.line, rest.find((t) => t.t === 'option' && t.k === 'start').col, `start= is for a register the player sets: register ${n.id} "${n.label}" click start=${n.start}. The others work their value out.`);
      if (kind === 'register' && o.formula !== undefined && n.when === 'click') err(st.line, rest.find((t) => t.t === 'option' && t.k === 'formula').col, 'the player sets a click register, so it has no formula. Take out click, or formula=.');
      else if (o.formula) { n.formula = o.formula; n.label += `\n= ${o.formula}`; }
      keepOf(o, st, n);
      m.nodes.push(n); byId.set(n.id, n);
    }

    function readGroup(st, parent) {
      const [, idt, ...rest] = st.toks;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, st.col, 'a group needs a name: group army "The army" { … }'); return; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: group ${idt.v} "Label" { … }`);
      const o = readOptions(st, rest.slice(k), LOOK, ctx, 'a group');
      if (taken(idt.v, st, idt, 'the group')) return;
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent, line: st.line, col: idt.col, isGroup: true, kind: 'group' };
      m.groups.push(g); byId.set(g.id, g);
      if (!st.block) { err(st.line, st.col, `a group needs a block, on the lines below "{": group ${idt.v} "${label}" { … }`); return; }
      readBlock(st.block, g.id);
    }

    // note "text" on a: an open bracket, joined to its node by a dashed line
    function readNote(st, parent) {
      const t = st.toks;
      let k = 1, id = null, target = null;
      if (t[k] && t[k].t === 'word' && t[k + 1] && t[k + 1].t === 'string') { id = t[k].v; k++; }
      if (!t[k] || t[k].t !== 'string') { err(st.line, st.col, 'a note needs its text in quotes: note "The player starts here." on gold'); return; }
      const label = t[k].v; k++;
      if (t[k] && t[k].t === 'word' && t[k].v === 'on') {
        target = t[k + 1];
        if (!target || target.t !== 'word') { err(st.line, t[k].col, 'after "on", name a node: note "text" on gold'); return; }
        k += 2;
      }
      for (const x of t.slice(k)) if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: note "text" on name`);
      const o = readOptions(st, t.slice(k), LOOK, ctx, 'a note');
      if (id && taken(id, st, t[1], 'the note')) return;
      const n = { id: id || `note${++noteN}`, label, shape: 'bracket', look: lookOf(o, ctx), parent, line: st.line, col: st.col, declared: true, decl: m.nodes.length };
      m.nodes.push(n); byId.set(n.id, n);
      if (target) notes.push({ n, target, st });
    }

    // a -> b -> c [id=name] [options] [: rate], a ..> b [options] [: change or condition]
    function readLine(st) {
      const toks = st.toks, names = [], ops = [];
      let i = 0;
      for (; i < toks.length && toks[i].t !== 'option'; i++) {
        const t = toks[i], op = t.t === 'word' ? parseOp(t.v) : null;
        if (op) {
          if (names.length === ops.length) { err(st.line, t.col, `"${t.v}" needs a node on each side: a -> b`); return; }
          if (t.v !== '->' && t.v !== '..>') { err(st.line, t.col, `"${t.v}" is not a line of a Machinations diagram. Write -> to move resources, or ..> to change or allow something.`); return; }
          ops.push(t); continue;
        }
        if (t.t !== 'word') { err(st.line, t.col, t.t === 'string' ? `"${t.v}": the text of a line goes after " : ", at the end: a -> b : 3 "${t.v}"` : `"${t.v || t.t}" is not expected in a line. Write: a -> b`); return; }
        if (names.length > ops.length) { err(st.line, t.col, `two nodes with no arrow between them. Write: ${names[names.length - 1].v} -> ${t.v}`); return; }
        names.push(t);
      }
      if (names.length < 2 || names.length === ops.length) { err(st.line, (ops[ops.length - 1] || st).col, 'a line needs a node at each end: a -> b'); return; }
      for (const t of toks.slice(i)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected after the options. Put the rate after " : ".`);
      const o = readOptions(st, toks.slice(i), EDGE_OPTS, ctx, 'a line');
      const L = { st, names, ops, text: textOf(st), of: undefined, look: lookOf(o, ctx), weight: o.weight, id: null, line: st.line };
      keepOf(o, st, L);
      if (o.id !== undefined) {
        const t = toks.find((x) => x.t === 'option' && x.k === 'id');
        if (!isId(o.id)) err(st.line, t.col, notName(o.id));
        else if (ops.length > 1 || ops[0].v !== '->') err(st.line, t.col, 'only one solid arrow takes id=: it names the line whose rate a dashed line changes. Write: mine -> gold id=dig : 1');
        else if (!taken(o.id, st, t, 'the line')) { L.id = o.id; lineById.set(o.id, L); }
      }
      lines.push(L);
    }

    readBlock(statements, null);

    for (const { what, st, tok } of ofs) if (!resources.has(what.of)) {
      const near = closest(what.of, [...resources.keys()]);
      err(st.line, tok.col, `there is no resource "${what.of}".${near ? ` Did you mean ${near}?` : ''} Declare it: resource ${what.of} "Text"`);
      what.of = undefined;
    }

    // ---- the lines ----
    const nodeNames = () => m.nodes.filter((n) => n.mach).map((n) => n.id);
    const said = new Set();
    const ref = (t, st, dashed, last) => {
      const n = byId.get(t.v);
      if (n && n.mach) return n;
      if (lineById.has(t.v) && dashed && last) return lineById.get(t.v);
      if (said.has(t)) return null;
      said.add(t);
      if (lineById.has(t.v)) err(st.line, t.col, dashed ? `"${t.v}" is a line: a dashed line ends on it, but does not start from it.` : `"${t.v}" is a line: only a dashed line goes to a line (a ..> ${t.v} : +1).`);
      else if (n) err(st.line, t.col, `"${t.v}" is ${n.isGroup ? 'a group' : 'a note'}: a line joins two nodes.`);
      else { const near = closest(t.v, nodeNames().concat(dashed && last ? [...lineById.keys()] : [])); err(st.line, t.col, `"${t.v}" is not declared.${near ? ` Did you mean ${near}?` : ` Declare it first, with its kind: pool ${t.v} "Text"`}`); }
      return null;
    };
    for (const L of lines) {
      const { st, text } = L, v = text.value, vcol = st.label ? st.label.col : st.col;
      const ns = L.names.map((t, i) => ref(t, st, L.ops[Math.max(0, i - 1)].v === '..>', i === L.names.length - 1));
      L.ops.forEach((op, k) => {
        const a = ns[k], b = ns[k + 1], last = k === L.ops.length - 1;
        if (!a || !b) return;
        const dashed = op.v === '..>', toLine = !b.mach, A = L.names[k].v, B = L.names[k + 1].v;
        const say = (msg, col) => err(st.line, col || op.col, msg);
        if (a.mach === 'end') { say(`nothing leaves an end: ${A} stops the game.`); return; }
        if (dashed) {
          const val = last ? v : '';
          if (val && !CHANGE.test(val) && !PACE.test(val) && !WHILE.test(val) && val !== '=' && val !== 'failed' && !(b.mach === 'register' && NAME.test(val))) {
            if (NAME.test(val)) { say(`"${val}": only a line into a register gives a name to a value. Write ${STATES}, failed, or nothing (makes it act).`, vcol); return; }
            const fix = /^=\s*-?[\d.]+$/.test(val) ? ` To ask if it is equal, write ==${val.slice(1).trim()}.` : new RegExp(`^${NUM}$`).test(val) ? ` To add ${val}, write +${val}; to ask if it is equal, ==${val}.` : '';
            say(`"${val}" is not what a dashed line can say.${fix} Write ${STATES}, failed, or nothing (makes it act). A caption goes in quotes: "${val}"`, vcol); return;
          }
          if (toLine && last && (!val || val === 'failed')) { say(`a dashed line to a line says what it does to it: ${A} ..> ${B} : +1 (changes the rate), or : >=6 (allows it).`); return; }
          if (!toLine && PACE.test(val)) { say(`${val} changes how often a line moves ("every"): point it to a line with a name (id=).`, vcol); return; }
          if (b.mach === 'end' && (CHANGE.test(val) || val === '=')) { say(`an end has no value to change. Say when the game stops: ${A} ..> ${B} : >=10`, vcol); return; }
        } else {
          if (a === b) { say(`the line leaves ${A} and comes back to it: the resources go nowhere.`); return; }
          if (a.mach === 'sink') { say(`no resource leaves a sink: ${A} takes them out of the game. Use a pool to keep them.`); return; }
          if (b.mach === 'source') { say(`no resource goes into a source: ${B} makes them. Use a pool to keep them.`); return; }
          if (b.mach === 'end') { say(`resources do not go into an end. A dashed line says when the game stops: ${A} ..> ${B} : >=10`); return; }
          if (a.mach === 'register' || b.mach === 'register') { say(`a register keeps no resources, only a value. Use a dashed line: ${A} ..> ${B}${b.mach === 'register' ? ' : a' : ' : +1'}`); return; }
          if (last && HOLDS.includes(a.mach) && /all|%|every/.test(v)) { say(`after ${an(a.mach)}, the text says for how many steps it holds each resource: ${A} -> ${B} : 5`, vcol); return; }
          if (last && v && !RATE.test(v)) { say(`"${v}" is not a rate. Write how many go in each step: ${RATES}. A caption goes in quotes: "${v}"`, vcol); return; }
        }
        const e = { id: `e${m.edges.length + 1}`, src: a.id, dst: toLine ? B : b.id, left: null, right: 'arrowFilled', dashed, op: op.v, label: '', srcLabel: '', dstLabel: '',
          look: L.look, weight: L.weight === undefined ? (dashed ? 1 : 8) : L.weight, kind: dashed ? 'state' : 'flow', line: st.line, col: op.col };
        if (last) e.label = dashed ? [v, text.caption].filter(Boolean).join(' ') : [text.caption, v].filter(Boolean).join(' ');
        if (last) e.value = v;
        if (toLine) e.toLine = B;
        if (L.id) e.name = L.id;
        // the kind of resource on a line: its own, or that of the node it leaves, or of the one it goes to
        const kindOf = L.of || (!dashed && (a.of || (!['converter', 'trader'].includes(b.mach) && b.of)));
        if (kindOf) { e.of = kindOf; e.look = Object.assign({ stroke: resources.get(kindOf).color }, L.look); }
        m.edges.push(e);
      });
    }
    // a rate that a dashed line points to is always written (1 when the line says nothing)
    for (const e of m.edges) if (e.toLine) { const t = m.edges.find((x) => x.name === e.toLine); if (t) { t.hit = true; if (!t.value) t.label = [t.label, '1'].filter(Boolean).join(' '); t.value = t.value || '1'; } }
    for (const { n, target, st } of notes) {
      const el = byId.get(target.v);
      if (!el || !el.mach) {
        const near = el ? null : closest(target.v, nodeNames());
        err(st.line, target.col, el || lineById.has(target.v) ? `"${target.v}" is ${!el ? 'a line' : el.isGroup ? 'a group' : 'a note'}. Put the note on a node.` : `there is nothing named "${target.v}".${near ? ` Did you mean ${near}?` : ''}`);
        continue;
      }
      m.edges.push({ id: `e${m.edges.length + 1}`, src: n.id, dst: el.id, left: null, right: null, dashed: true, op: '..', label: '', srcLabel: '', dstLabel: '', look: {}, weight: 1, kind: 'anchor', line: st.line, col: target.col });
    }
    checkHints(ctx, (id) => byId.has(id) && !byId.get(id).isGroup, () => [...byId.keys()].filter((x) => !byId.get(x).isGroup));
    for (const n of m.nodes) if (n.of) { const c = resources.get(n.of).color; n.look = Object.assign({ fill: W.machDraw.tint(c), stroke: c }, n.look); }
    const used = new Set(m.nodes.concat(m.edges).map((x) => x.of).filter(Boolean));
    m.resources = [...resources.values()].filter((r) => used.has(r.id));
    m.styles = ctx.styles;
    if (m.errors.length) return;

    // ---- the rules of the economy ----
    for (const r of resources.values()) if (!used.has(r.id)) warn(r.line, r.col, `nothing is made of the resource "${r.id}". Put of=${r.id} on a node or a line.`);
    const flows = m.edges.filter((e) => e.kind === 'flow'), states = m.edges.filter((e) => e.kind === 'state');
    const pools = new Set(m.nodes.filter((n) => n.mach === 'pool' && !(n.push && (n.when || states.some((e) => e.dst === n.id)))).map((n) => n.id));
    for (const n of m.nodes) {
      const outs = flows.filter((e) => e.src === n.id), ins = flows.filter((e) => e.dst === n.id), told = states.filter((e) => e.dst === n.id);
      if (n.mach === 'converter' && (!ins.length || !outs.length)) warn(n.line, n.col, `the converter "${n.id}" turns resources into others, and nothing ${!ins.length ? 'goes into it' : 'comes out of it'}: draw ${!ins.length ? `a line into it (gold -> ${n.id} : 10)` : `a line out of it (${n.id} -> carts : 1)`}.`);
      if (n.mach === 'trader' && (ins.length < 2 || outs.length < 2)) warn(n.line, n.col, `the trader "${n.id}" swaps two resources, so it needs two lines in and two lines out, and it has ${ins.length} in and ${outs.length} out. To turn one into another, use a converter.`);
      if (HOLDS.includes(n.mach) && (!ins.length || !outs.length)) warn(n.line, n.col, `the ${n.mach} "${n.id}" holds resources on their way, and nothing ${!ins.length ? 'goes into it' : 'comes out of it'}: draw ${!ins.length ? `a line into it (gold -> ${n.id})` : `a line out of it, with how many steps it holds them (${n.id} -> army : 5)`}.`);
      if (n.mach === 'register') {
        if (n.when !== 'click' && !told.length) warn(n.line, n.col, `the register "${n.id}" has no value to work with. Draw a line into it (gold ..> ${n.id} : a), or add click, if the player sets it.`);
        for (const e of n.formula ? told : []) if (NAME.test(e.value) && e.value !== 'failed' && !new RegExp(`\\b${e.value}\\b`).test(n.formula)) warn(e.line, e.col, `the formula of "${n.id}" does not use "${e.value}": ${n.formula}`);
      }
      if (n.mach === 'source' && !n.when && !told.length) warn(n.line, n.col, `nothing makes the source "${n.id}" act. Add auto (every step), click (the player) or enable (once), or a dashed line into it.`);
      // a passive node waits for what is pushed into it, and a pool pushes only when it says so
      if (['sink', 'converter', 'gate', 'trader', 'delay', 'queue'].includes(n.mach) && !n.when && !told.length && ins.length && ins.every((e) => pools.has(e.src))) warn(n.line, n.col, `nothing makes the ${n.mach} "${n.id}" act, and the pool ${ins[0].src} does not push by itself. Add auto (every step), click (the player) or enable (once) to ${n.id}, or push auto to ${ins[0].src}.`);
      if (n.mach === 'end' && !told.length) warn(n.line, n.col, `nothing reaches the end "${n.id}", so the game never stops there. Say when: gold ..> ${n.id} : >=100`);
      if (n.mach === 'gate') {
        const parts = outs.map((e) => (e.value || '').split(/\s+every\s+/)[0]), pct = parts.filter((p) => p.endsWith('%'));
        if (pct.length && pct.length < parts.length) warn(n.line, n.col, `the ways out of the gate "${n.id}" mix chances (${pct[0]}) and other rates: use one kind for all of them.`);
        else if (n.random && pct.length) {
          const sum = Math.round(pct.reduce((s, p) => s + Number(p.slice(0, -1)), 0) * 1000) / 1000;
          if (sum < 100) warn(n.line, n.col, `the chances out of the gate "${n.id}" add up to ${sum}%: the other ${Math.round((100 - sum) * 1000) / 1000}% of the resources are lost. Make them 100%, or add a line to a sink.`);
        }
      }
    }
  }

  // ---- the layout ----
  // Each line with a rate becomes two lines with the pill between them, and a dashed line to that rate goes to the pill.
  // The dashed line runs beside the pill (OFF pixels from its middle, NEXT more for each other one on that side) and then
  // turns into it: from above or below, or from the left or right when the flow goes down.
  const OFF = 26, NEXT = 12;
  const TRY = 600; // (lines to rates) x (all lines): above this, trying each side takes too long, and the place of the source says it
  function place(model, opt) {
    const { PILL, pillW, drawPill } = W.machDraw;
    const nodes = model.nodes.slice(), edges = [], pills = new Map(), into = [];
    const gById = new Map(model.groups.map((g) => [g.id, g])), byId = new Map(model.nodes.map((n) => [n.id, n]));
    const up = (id) => { const a = []; let p = byId.get(id).parent; while (p) { a.push(p); p = gById.get(p).parent; } return a; };
    const flat = model.dir !== 'down' && model.dir !== 'up';
    // the resources go forward: the solid lines first, in the order of the code, then the dashed ones; a line that would
    // close a circle is laid out the other way
    const next = new Map();
    const leads = (a, b) => { const seen = new Set([a]), todo = [a]; while (todo.length) { const x = todo.pop(); if (x === b) return true; for (const y of next.get(x) || []) if (!seen.has(y)) { seen.add(y); todo.push(y); } } return false; };
    const direct = (e) => {
      const back = leads(e.dst, e.src), [u, v] = back ? [e.dst, e.src] : [e.src, e.dst];
      e.up = back ? 'dst' : 'src';
      if (!next.has(u)) next.set(u, []);
      next.get(u).push(v);
    };
    const outs = new Map();
    for (const e of model.edges) if (e.kind === 'flow') outs.set(e.src, (outs.get(e.src) || 0) + 1);
    for (const e of model.edges) {
      if (e.kind !== 'flow') continue;
      if (!e.label) { const x = Object.assign({}, e, { of: e }); direct(x); edges.push(x); continue; }
      const id = `${e.id}:rate`, A = up(e.src), group = up(e.dst).find((g) => A.includes(g)) || null;
      const n = { id, label: e.label, shape: 'machPill', parent: group, line: e.line, col: e.col, hit: !!e.hit, room: 0, decl: nodes.length };
      nodes.push(n); pills.set(e.id, n);
      // many lines out of one node: each rate stands in line with where it goes, not with where it comes from
      const a = Object.assign({}, e, { of: e, half: 1, id: `${e.id}:a`, dst: id, right: null, label: '', portAt: { [id]: 0 }, weight: outs.get(e.src) > 2 ? Math.min(1, e.weight) : e.weight });
      const b = Object.assign({}, e, { of: e, half: 2, id: `${e.id}:b`, src: id, label: '', portAt: { [id]: 0 } });
      // the two halves go the same way
      const back = leads(e.dst, e.src);
      if (back) { for (const [u, v] of [[e.dst, id], [id, e.src]]) next.set(u, (next.get(u) || []).concat(v)); a.up = b.up = 'dst'; } else { direct(a); direct(b); }
      edges.push(a, b);
    }
    for (const e of model.edges) {
      if (e.kind === 'flow') continue;
      const x = Object.assign({}, e, { of: e });
      if (e.toLine) { x.pill = pills.get(model.edges.find((q) => q.name === e.toLine).id); x.dst = x.pill.id; x.side = -1; into.push(x); }
      if (e.kind === 'state') direct(x);
      edges.push(x);
    }
    const tmp = Object.assign({}, model, { nodes, edges });

    let last = null;
    const pos = (e) => { const b = last && last.nodes[e.src]; return b ? (flat ? b.y + b.h / 2 : b.x + b.w / 2) : 0; };
    function run() {
      for (const n of pills.values()) if (n.hit) n.room = 0;
      for (const e of into) {
        // the lines on one side of a pill: the one that comes from farther out runs farther out
        const mates = into.filter((x) => x.pill === e.pill && x.side === e.side).sort((a, b) => (pos(b) - pos(a)) * -e.side || into.indexOf(a) - into.indexOf(b));
        e.k = mates.indexOf(e); e.mates = mates.length;
        const off = OFF + NEXT * e.k;
        e.pill.room = Math.max(e.pill.room, OFF - PILL / 2 + 4 + NEXT * (mates.length - 1));
        e.portAt = { [e.pill.id]: e.side * (flat ? off : off - PILL / 2 + pillW(e.pill.label) / 2) };
      }
      tmp.warnings = [];
      const R = W.place(tmp, Object.assign({ rankSep: 30 }, opt, { plain: true }));
      for (const e of into) {
        const b = R.nodes[e.pill.id], pts = R.edges[e.id].points, n = pts.length;
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2, P = pts[n - 1];
        if (flat) {
          // from the left: the farther out, the farther to the right it comes down, so the two do not cross
          const from = pts[n - 2][0] < P[0] ? 1 : -1, x = cx + from * (e.k - (e.mates - 1) / 2) * Math.min(NEXT, (pillW(e.pill.label) - 12) / Math.max(1, e.mates - 1));
          pts.splice(n - 1, 1, [x, P[1]], [x, cy + e.side * PILL / 2]);
        } else pts.splice(n - 1, 1, [P[0], cy], [cx + e.side * pillW(e.pill.label) / 2, cy]);
      }
      return (last = R);
    }
    const cost = (R) => {
      const s = W.measure(tmp, R);
      let c = 20 * s.crossings + 30 * (s.throughBox + s.lineOverlap + s.overlaps) + 10 * s.labelHits + 2 * s.bends + s.length / 100;
      for (const a of into) for (const b of into) if (a !== b && a.pill === b.pill && a.side === b.side) c += 4;
      return c;
    };
    // each dashed line from one side or the other: the side with the better numbers, one line at a time
    let R = run();
    if (into.length) {
      if (into.length * edges.length <= TRY) {
        let best = cost(R = run());
        for (const e of into) { e.side = 1; const c = cost(run()); if (c < best) best = c; else e.side = -1; }
        run();
      } else for (const e of into) { const b = R.nodes[e.pill.id]; e.side = pos(e) > (flat ? b.y + b.h / 2 : b.x + b.w / 2) ? 1 : -1; }
      R = run(); // twice: the order of the lines on one side follows where their nodes are
    }
    model.warnings.push(...tmp.warnings);

    // the two halves become one line again, with its pill
    const E = {};
    R.marks = R.marks || [];
    for (const x of edges) {
      const e = x.of, r = R.edges[x.id];
      if (!x.half) { E[e.id] = r; e.text = x.text; e.readDir = x.readDir; continue; }
      if (x.half === 1) { E[e.id] = { points: r.points, label: null }; continue; }
      const n = pills.get(e.id), b = R.nodes[n.id], w = pillW(n.label);
      const L = { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - PILL / 2, w, h: PILL };
      const pts = E[e.id].points.concat(r.points).filter((p, i, a) => { // the points in the middle of a straight piece go
        if (!i || i === a.length - 1) return true;
        const [q, s] = [a[i - 1], a[i + 1]];
        return !((Math.abs(q[0] - p[0]) < 0.05 && Math.abs(p[0] - s[0]) < 0.05) || (Math.abs(q[1] - p[1]) < 0.05 && Math.abs(p[1] - s[1]) < 0.05));
      });
      Object.assign(E[e.id], { points: pts, label: L });
      e.text = n.label; e.ownLabel = true;
      delete R.nodes[n.id];
      R.marks.push(drawPill(e, L));
    }
    R.edges = E;
    if (model.resources && model.resources.length) { // what each color is, under the picture
      const B = R.bounds, G = W.machDraw.legend(model.resources, B.x, B.y + B.h + 16, Math.max(B.w, 160));
      R.marks.push(G.marks);
      R.bounds = { x: B.x, y: B.y, w: Math.max(B.w, G.w), h: B.h + 16 + G.h };
    }
    return R;
  }

  W.languages.machinations = { build, place, words: KINDS.concat(OTHER) };
})(globalThis.Wombat = globalThis.Wombat || {});
