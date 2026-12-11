/* Wombat — business processes in BPMN 2.0 (diagram bpmn): events (start, event, end, with their sign), tasks and
   their kinds, sub-processes and call activities, gateways, data objects and stores, pools and lanes, groups and
   annotations. The lines: a -> b (a sequence flow, with a name after " : ", a condition [in brackets] or the word
   default), a ..> b (a message between pools, or data that goes in or out). It goes right by default. The checks
   are BPMN's: no sequence flow between pools, messages only between pools, nothing into a start or out of an end,
   a boundary event on an activity, what follows an event-based gateway. The shapes: js/bpmn/draw-bpmn.js. */
(function (W) {
  'use strict';
  const { parseOp, isId, notName, readOptions, lookOf, readStyle, readHint, checkHints } = W.lang;
  const closest = (w, list) => W.closest(w, list);

  const LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const EDGE_OPTS = { style: 'style', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool', weight: 'number' };
  const START_SIGNS = ['message', 'timer', 'signal', 'conditional'];
  const EVENT_SIGNS = ['message', 'timer', 'signal', 'conditional', 'error', 'escalation', 'compensation', 'link'];
  const END_SIGNS = ['message', 'error', 'terminate', 'signal', 'escalation', 'compensation'];
  const TASK_KINDS = ['user', 'service', 'manual', 'script', 'send', 'receive', 'rule'];
  const GATEWAYS = ['exclusive', 'parallel', 'inclusive', 'event-based', 'complex'];
  const ELEMENTS = ['start', 'event', 'end', 'task', 'subprocess', 'call', 'gateway', 'data', 'store'];
  const OTHER = ['pool', 'lane', 'group', 'note', 'style', 'rank', 'place', 'align'];
  const FLOW = ['start', 'event', 'end', 'task', 'subprocess', 'call', 'gateway']; // the elements a sequence flow joins
  const ACTIVITY = ['task', 'subprocess', 'call'];

  function build(statements, ctx) {
    const m = ctx.model, err = ctx.error, warn = ctx.warn;
    if (!m.dirGiven) m.dir = 'right';
    const byId = new Map();
    const pools = [], lines = [], notes = [], boundary = [];
    let noteN = 0;
    const isLine = (st) => st.toks.some((t) => t.t === 'word' && parseOp(t.v));
    const an = (w) => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;

    function readBlock(list, parent, where) {
      for (const st of list) {
        const t0 = st.toks[0], w = t0 && t0.t === 'word' ? t0.v : null;
        if (!t0) { err(st.line, st.col, `a line cannot start with " : ". Write the line first: a -> b : ${st.label ? st.label.v : 'name'}`); continue; }
        if (isLine(st)) readLine(st, parent);
        else if (w === 'subprocess' && (st.block || st.inline)) readOpen(st, parent, where);
        else if (ELEMENTS.includes(w)) readElement(st, parent, where);
        else if (w === 'pool') readPool(st, parent);
        else if (w === 'lane') readLane(st, parent, where);
        else if (w === 'group') readGroup(st, parent, where);
        else if (w === 'note') readNote(st, parent);
        else if (w === 'style') { if (parent) err(st.line, st.col, 'declare styles at the top level, outside the pools.'); else readStyle(st, ctx); }
        else if (w === 'rank' || w === 'place' || w === 'align') readHint(st, ctx);
        else if (w === 'diagram') err(st.line, st.col, 'only the first line says "diagram". Remove this line, or start a new file.');
        else {
          const near = w ? closest(w, ELEMENTS.concat(OTHER)) : null;
          err(st.line, st.col, `"${t0.v || t0.t}" does not start a statement.${near ? ` Did you mean ${near}?` : ''} In BPMN, write: start, event, end, task, subprocess, call, gateway, data, store, pool, lane, group, note, style, or a line such as a -> b.`);
        }
        if ((st.block || st.inline) && !['pool', 'lane', 'group', 'subprocess'].includes(w)) err(st.line, st.col, 'only a pool, a lane, a group and a sub-process have a { } block here.');
      }
    }

    // start [name] ["Text"] [sign], task check "Check stock" user loop, gateway g "In stock?" parallel …
    function readElement(st, parent, where) {
      const word = st.toks[0].v;
      const ex = { start: 'start received "Order received" message', event: 'event late "48 hours" timer', end: 'end done "Done"', task: 'task check "Check stock" user', subprocess: 'subprocess pay "Payment"', call: 'call bill "Billing"', gateway: 'gateway ok "In stock?"', data: 'data order "Order"', store: 'store stock "Stock"' }[word];
      let k = 1, idt = st.toks[1], label = null;
      if (idt && idt.t === 'word' && isId(idt.v) && !isSign(word, idt.v)) k = 2;
      else if (word === 'start' || word === 'end') idt = null;
      else { err(st.line, (idt || st.toks[0]).col, idt && idt.t === 'word' && !isSign(word, idt.v) ? notName(idt.v) : `${an(word)} needs a name, for the lines to use: ${ex}`); return; }
      if (st.toks[k] && st.toks[k].t === 'string') { label = st.toks[k].v; k++; }
      const words = [], opts = [];
      for (const t of st.toks.slice(k)) {
        if (t.t === 'word') words.push(t);
        else if (t.t === 'option') opts.push(t);
        else err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: ${ex}`);
      }
      if (st.label) err(st.line, st.label.col - 2, `${an(word)} has no " : ". Put its text in quotes: ${ex}`);
      const on = word === 'event' ? opts.find((t) => t.k === 'on') : null;
      const intr = word === 'event' ? opts.find((t) => t.k === 'interrupting') : null;
      const o = readOptions(st, opts.filter((t) => t !== on && t !== intr), LOOK, ctx, an(word));
      const B = { kind: word, marks: [] };
      const bad = (t, list) => { const near = closest(t.v, list); err(st.line, t.col, `"${t.v}" is not a kind of ${word}.${near ? ` Did you mean ${near}?` : ''} ${word === 'task' ? 'A task is' : 'Use'} one of: ${list.join(', ')}.`); };
      if (word === 'start' || word === 'event' || word === 'end') {
        B.position = word === 'event' ? (on ? 'boundary' : 'intermediate') : word;
        const signs = word === 'start' ? START_SIGNS : word === 'end' ? END_SIGNS : EVENT_SIGNS;
        for (const t of words) {
          if (word === 'event' && t.v === 'throw') B.throw = true;
          else if (signs.includes(t.v) && !B.sign) B.sign = t.v;
          else bad(t, word === 'event' ? signs.concat('throw') : signs);
        }
        if (on) { B.on = { v: on.v, col: on.col }; if (B.throw) err(st.line, on.col, 'a boundary event waits on the border of its task: it does not throw. Remove throw.'); }
        if (intr) { if (!on) err(st.line, intr.col, `interrupting= is for a boundary event: event ${idt ? idt.v : 'e'} "…" timer on=task interrupting=no`); else if (!['yes', 'no'].includes(intr.v)) err(st.line, intr.col, 'interrupting= is yes or no.'); else B.interrupting = intr.v === 'yes'; }
        if (on && B.interrupting === undefined) B.interrupting = true;
        if (B.throw && (B.sign === 'timer' || B.sign === 'conditional')) err(st.line, st.col, `a ${B.sign} event waits; it cannot be thrown. Remove throw.`);
      } else if (word === 'task') {
        for (let j = 0; j < words.length; j++) {
          const t = words[j];
          if (TASK_KINDS.includes(t.v) && !B.type) B.type = t.v;
          else if (t.v === 'loop') B.marks.push('loop');
          else if (t.v === 'multi') { if (words[j + 1] && words[j + 1].v === 'sequential') { B.marks.push('sequential'); j++; } else B.marks.push('multi'); }
          else bad(t, TASK_KINDS.concat('loop', 'multi', 'multi sequential'));
        }
      } else if (word === 'subprocess' || word === 'call') {
        for (let j = 0; j < words.length; j++) {
          const t = words[j];
          if (t.v === 'loop') B.marks.push('loop');
          else if (t.v === 'multi') { if (words[j + 1] && words[j + 1].v === 'sequential') { B.marks.push('sequential'); j++; } else B.marks.push('multi'); }
          else if (word === 'subprocess' && (t.v === 'event' || t.v === 'transaction')) { err(st.line, t.col, `${an(t.v === 'event' ? 'event sub-process' : 'transaction')} is drawn open, with its steps inside: subprocess ${idt.v} "${label || idt.v}" ${t.v} { … }`); return; }
          else bad(t, ['loop', 'multi', 'multi sequential']);
        }
        if (word === 'subprocess') B.marks.push('subprocess');
        if (word === 'call') B.call = true;
      } else if (word === 'gateway') {
        B.kind = 'gateway'; B.gateway = 'exclusive';
        for (const t of words) { if (GATEWAYS.includes(t.v)) B.gateway = t.v; else bad(t, GATEWAYS); }
      } else if (word === 'data') {
        for (const t of words) { if (t.v === 'collection') B.collection = true; else if (t.v === 'input' || t.v === 'output') B.io = t.v; else bad(t, ['collection', 'input', 'output']); }
      } else for (const t of words) bad(t, []);
      // start and end with no name, inside a sub-process drawn open: its own (pay.start), as the lines of its block say
      const open = !idt && parent ? scopeOf(parent) : null;
      const id = idt ? idt.v : open ? `${open}.${word}` : word;
      if (byId.has(id)) { err(st.line, (idt || st.toks[0]).col, `"${id}" is already declared (line ${byId.get(id).line}). ${idt ? 'Use another name.' : `Give each ${word} its own name: ${word} ${word}2 "${word === 'end' ? 'Done' : 'Begin'}"`}`); return; }
      const shape = { start: 'bpmnEvent', event: 'bpmnEvent', end: 'bpmnEvent', task: 'bpmnTask', subprocess: 'bpmnTask', call: 'bpmnTask', gateway: 'bpmnGateway', data: 'bpmnData', store: 'bpmnStore' }[word];
      if (B.kind === 'gateway') B.kind = B.gateway; // the shape draws the mark of its kind
      const n = { id, label: label !== null ? label : ACTIVITY.includes(word) ? id : '', shape, look: lookOf(o, ctx), parent, line: st.line, col: (idt || st.toks[0]).col, declared: true, decl: m.nodes.length, bpmn: Object.assign(B, { word, type: B.type }), pool: where ? where.pool : null };
      if (word === 'event' || word === 'start' || word === 'end') { n.bpmn.kind = word; }
      if (word === 'gateway') n.bpmn.word = 'gateway';
      m.nodes.push(n); byId.set(id, n);
      if (B.on) boundary.push({ n, st });
    }
    // a sub-process drawn open: subprocess pay "Payment" [event|transaction] [loop…] { start … end }. A group of the
    // layout; the lines from outside end on its border (js/layout/place.js, onBorder), the flow inside starts at its start
    const subs = [];
    function readOpen(st, parent, where) {
      const [, idt, ...rest] = st.toks;
      const ex = 'subprocess pay "Payment" { … }';
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, (idt || st.toks[0]).col, `a sub-process needs a name, for the lines to use: ${ex}`); return; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      const B = { word: 'subprocess', kind: 'subprocess', marks: [], lanes: [], open: true };
      const opts = [];
      const words = rest.slice(k).filter((t) => { if (t.t === 'option') { opts.push(t); return false; } return true; });
      for (let j = 0; j < words.length; j++) {
        const t = words[j];
        if (t.t !== 'word') { err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: ${ex}`); continue; }
        if ((t.v === 'event' || t.v === 'transaction') && !B.open2) B.open2 = t.v;
        else if (t.v === 'loop') B.marks.push('loop');
        else if (t.v === 'multi') { if (words[j + 1] && words[j + 1].v === 'sequential') { B.marks.push('sequential'); j++; } else B.marks.push('multi'); }
        else { const list = ['event', 'transaction', 'loop', 'multi', 'multi sequential'], near = closest(t.v, list); err(st.line, t.col, `"${t.v}" is not a kind of sub-process.${near ? ` Did you mean ${near}?` : ''} Use one of: ${list.join(', ')}.`); }
      }
      if (B.open2 === 'event') B.event = true;
      if (B.open2 === 'transaction') B.transaction = true;
      const o = readOptions(st, opts, LOOK, ctx, 'a sub-process');
      if (byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already declared (line ${byId.get(idt.v).line}). Use another name.`); return; }
      if (st.inline) { err(st.line, st.inline.col, `write the steps of a sub-process on the lines below "{", one statement per line.`); return; }
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent, line: st.line, col: idt.col, isGroup: true, kind: 'bpmn-sub', bpmn: B, pool: where ? where.pool : null };
      m.groups.push(g); byId.set(g.id, g); subs.push(g);
      readBlock(st.block, g.id, where ? { pool: where.pool, band: where.band } : null);
    }
    const scopeOf = (p) => { while (p) { const g = byId.get(p); if (!g) return null; if (g.kind === 'bpmn-sub') return g.id; p = g.parent; } return null; };
    const isSign = (word, v) => ({ start: START_SIGNS, end: END_SIGNS }[word] || []).includes(v);

    function band(st, parent, kind, where) {
      const [, idt, ...rest] = st.toks;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, st.col, `${an(kind)} needs a name: ${kind} ${kind === 'pool' ? 'Shop' : 'Sales'} { … }`); return null; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: ${kind} ${idt.v} "Label" { … }`);
      const o = readOptions(st, rest.slice(k), LOOK, ctx, an(kind));
      if (byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already used (line ${byId.get(idt.v).line}). Use another name for the ${kind}.`); return null; }
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent, line: st.line, col: idt.col, isGroup: true, kind: `bpmn-${kind}`, bpmnKind: kind, bpmn: { lanes: [] }, pool: where ? where.pool : idt.v };
      m.groups.push(g); byId.set(g.id, g);
      if (st.inline) err(st.line, st.inline.col, `write the inside of ${an(kind)} on the lines below "{", one statement per line.`);
      return g;
    }
    function readPool(st, parent) {
      if (parent) { err(st.line, st.col, 'a pool is at the top level: it is a participant of the process, not a part of another one.'); return; }
      const g = band(st, null, 'pool', null);
      if (!g) return;
      pools.push(g);
      if (st.block) readBlock(st.block, g.id, { pool: g.id, band: g });
    }
    function readLane(st, parent, where) {
      if (!where || !where.band) { err(st.line, st.col, 'a lane is inside a pool: pool Shop { lane Sales { … } }'); return; }
      const g = band(st, parent, 'lane', where);
      if (!g) return;
      where.band.bpmn.lanes.push(g);
      if (!st.block) { err(st.line, st.col, `a lane needs a block: lane ${g.id} { … }`); return; }
      readBlock(st.block, g.id, { pool: where.pool, band: g });
    }
    function readGroup(st, parent, where) {
      const [, idt, ...rest] = st.toks;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, st.col, 'a group needs a name: group checks "Checks" { … }'); return; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: group ${idt.v} "Label" { … }`);
      const o = readOptions(st, rest.slice(k), LOOK, ctx, 'a group');
      if (byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already used (line ${byId.get(idt.v).line}). Use another name for the group.`); return; }
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent, line: st.line, col: idt.col, isGroup: true, kind: 'bpmn-group', pool: where ? where.pool : null };
      m.groups.push(g); byId.set(g.id, g);
      if (!st.block) { err(st.line, st.col, `a group needs a block: group ${idt.v} "${label}" { … }`); return; }
      readBlock(st.block, g.id, where ? { pool: where.pool, band: null } : null);
    }
    // a text annotation: an open bracket, joined by a dotted line
    function readNote(st, parent) {
      const t = st.toks;
      let k = 1, id = null;
      if (t[k] && t[k].t === 'word' && t[k + 1] && t[k + 1].t === 'string') { id = t[k].v; k++; }
      if (!t[k] || t[k].t !== 'string') { err(st.line, st.col, 'a note needs its text in quotes: note "Within 48 hours." on ship'); return; }
      const text = t[k].v; k++;
      let target = null;
      if (t[k] && t[k].t === 'word' && t[k].v === 'on') {
        if (!t[k + 1] || t[k + 1].t !== 'word') { err(st.line, t[k].col, 'say what the note is on: note "…" on ship'); return; }
        target = t[k + 1]; k += 2;
      }
      for (const x of t.slice(k)) if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: note "text" on name`);
      const o = readOptions(st, t.slice(k), LOOK, ctx, 'a note');
      if (id && byId.has(id)) { err(st.line, t[1].col, `"${id}" is already used. Use another name for the note.`); return; }
      const n = { id: id || `note${++noteN}`, label: text, shape: 'bracket', look: lookOf(o, ctx), parent, line: st.line, col: st.col, declared: true, decl: m.nodes.length };
      m.nodes.push(n); byId.set(n.id, n);
      if (target) notes.push({ n, target, st });
    }

    // a -> b -> c [condition] default [options] [: name]   or   a ..> b [: text]
    function readLine(st, parent) {
      const toks = st.toks, names = [], ops = [];
      let i = 0, cond = null, dflt = false;
      for (; i < toks.length && toks[i].t !== 'option'; i++) {
        const t = toks[i], op = t.t === 'word' ? parseOp(t.v) : null;
        if (t.t === 'word' && t.v.startsWith('[')) {
          const raw = st.raw, from = raw.indexOf('[', t.at), to = raw.indexOf(']', from);
          if (to < 0) { err(st.line, t.col, 'the condition has no "]": a -> b [amount > 100]'); return; }
          cond = raw.slice(from + 1, to).trim();
          while (i < toks.length && toks[i].end <= to + 1) i++;
          i--; continue;
        }
        if (t.t === 'word' && t.v === 'default' && names.length === ops.length + 1 && ops.length) { dflt = true; continue; }
        if (op) {
          if (names.length === ops.length) { err(st.line, t.col, `"${t.v}" needs an element on each side: a -> b`); return; }
          if (t.v !== '->' && t.v !== '..>') { err(st.line, t.col, `a line of BPMN is a sequence flow, a -> b, or a message or data, a ..> b. (For a note: note "text" on a)`); return; }
          ops.push(t); continue;
        }
        if (t.t !== 'word') { err(st.line, t.col, t.t === 'string' ? `"${t.v}": the name of a line goes after " : ", at the end: a -> b : yes` : `"${t.v || t.t}" is not expected in a line. Write: a -> b`); return; }
        if (names.length > ops.length) { err(st.line, t.col, `two elements with no line between them. Write: ${names[names.length - 1].v} -> ${t.v}`); return; }
        names.push(t);
      }
      if (names.length < 2 || names.length === ops.length) { err(st.line, (ops[ops.length - 1] || st).col, 'a line needs an element at each end: a -> b'); return; }
      if (new Set(ops.map((x) => x.v)).size > 1) { err(st.line, ops[1].col, 'one line, one kind: write the sequence flows (->) and the messages (..>) on lines of their own.'); return; }
      if ((cond !== null || dflt) && ops[0].v === '..>') { err(st.line, st.col, 'a condition or default is for a sequence flow: a -> b [amount > 100]'); return; }
      if (cond !== null && dflt) { err(st.line, st.col, 'the default way has no condition: it is taken when no other one holds. Keep one.'); return; }
      for (const t of toks.slice(i)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected after the options. Put the name after " : ".`);
      const o = readOptions(st, toks.slice(i), EDGE_OPTS, ctx, 'a line');
      lines.push({ st, parent, names, ops, label: st.label ? st.label.v : '', cond, dflt, look: lookOf(o, ctx), weight: o.weight });
    }

    readBlock(statements, null, null);

    // ---- the lines ----
    const elements = () => m.nodes.filter((n) => n.bpmn).map((n) => n.id);
    const said = new Set();
    const ref = (t, st, message, parent) => {
      const sc = (t.v === 'start' || t.v === 'end') && parent ? scopeOf(parent) : null;
      const n = (sc && byId.get(`${sc}.${t.v}`)) || byId.get(t.v);
      if (n && (n.bpmn || (message && n.bpmnKind === 'pool'))) return n; // (a sub-process drawn open has bpmn too)
      if (said.has(t)) return null;
      said.add(t);
      if (n) err(st.line, t.col, `"${t.v}" is ${n.isGroup ? (n.bpmnKind ? `${an(n.bpmnKind)}` : 'a group') : 'a note'}: ${n.bpmnKind === 'pool' ? 'only a message (..>) goes to a pool' : 'a line joins two elements'}.`);
      else { const near = closest(t.v, elements().concat(pools.map((g) => g.id))); err(st.line, t.col, `"${t.v}" is not declared.${near ? ` Did you mean ${near}?` : ` Declare it first: task ${t.v} "Text"`}`); }
      return null;
    };
    const ancestors = (n) => { const out = []; let p = n.parent; while (p) { out.push(p); p = byId.get(p) ? byId.get(p).parent : null; } return out; };
    const subOf = (n) => ancestors(n).find((id) => byId.get(id) && byId.get(id).kind === 'bpmn-sub') || null;
    const poolOf = (n) => (n.bpmnKind === 'pool' ? n.id : n.pool);
    const isData = (n) => n.bpmn && (n.bpmn.word === 'data' || n.bpmn.word === 'store');
    for (const L of lines) {
      const message = L.ops[0].v === '..>';
      const ns = L.names.map((t) => ref(t, L.st, message, L.parent));
      L.ops.forEach((op, k) => {
        const a = ns[k], b = ns[k + 1];
        if (!a || !b) return;
        const last = k === L.ops.length - 1;
        const e = { id: `e${m.edges.length + 1}`, src: a.id, dst: b.id, srcLabel: '', dstLabel: '', look: L.look, weight: L.weight === undefined ? 1 : L.weight, line: L.st.line, col: op.col, op: op.v };
        if (!message) {
          if (isData(a) || isData(b)) { err(L.st.line, op.col, `data does not follow the sequence: join it with ..> (data into a task: ${isData(a) ? `${a.id} ..> ${b.id}` : `${a.id} ..> ${b.id}`}).`); return; }
          // a sequence flow does not cross the border of a sub-process
          if (subOf(a) !== subOf(b)) {
            const inner = subOf(a) && !ancestors(b).includes(subOf(a)) ? a : b, s = subOf(inner);
            err(L.st.line, op.col, `a sequence flow does not cross the border of the sub-process ${s}: draw it to ${s} itself (${a === inner ? `${s} -> ${b.id}` : `${a.id} -> ${s}`}), and inside, start from its start event.`); return;
          }
          if ((a.bpmn.event && a.bpmn.open) || (b.bpmn.event && b.bpmn.open)) { const s = a.bpmn.event && a.bpmn.open ? a : b; err(L.st.line, op.col, `nothing goes into or out of the event sub-process ${s.id}: its start event starts it, when it happens.`); return; }
          if (a.pool && b.pool && a.pool !== b.pool) { err(L.st.line, op.col, `a sequence flow stays in its pool, and ${a.id} (${a.pool}) and ${b.id} (${b.pool}) are in two pools. Between pools, send a message: ${a.id} ..> ${b.id}`); return; }
          const name = last ? L.label : '';
          Object.assign(e, { kind: 'sequence', left: last && L.cond !== null && ACTIVITY.includes(a.bpmn.word) ? 'diamond' : last && L.dflt ? 'slash' : null, right: 'arrowFilled', label: [name, last && L.cond !== null ? `[${L.cond}]` : ''].filter(Boolean).join(' '), cond: last ? L.cond : null, dflt: last && L.dflt });
        } else if (isData(a) || isData(b)) {
          if (isData(a) && isData(b)) { err(L.st.line, op.col, `${a.id} and ${b.id} are both data: a data association joins data with a task or an event.`); return; }
          const other = isData(a) ? b : a;
          if (other.bpmnKind || !(ACTIVITY.includes(other.bpmn.word) || ['start', 'event', 'end'].includes(other.bpmn.word))) { err(L.st.line, op.col, `data goes in or out of a task or an event, and ${other.id} is ${other.bpmnKind ? 'a pool' : `${an(other.bpmn.word)}`}.`); return; }
          Object.assign(e, { kind: 'data', left: null, right: 'arrow', dashed: true, label: last ? L.label : '' });
        } else {
          const pa = poolOf(a), pb = poolOf(b);
          if (!pa || !pb) { err(L.st.line, op.col, `a message goes from one pool to another, and ${!pa ? a.id : b.id} is in no pool. Put the elements in pools: pool Shop { … }`); return; }
          if (pa === pb) { err(L.st.line, op.col, `${a.id} and ${b.id} are both in the pool ${pa}: inside a pool, the flow is a sequence flow, ${a.id} -> ${b.id}. A message (..>) goes to another pool.`); return; }
          Object.assign(e, { kind: 'message', left: 'ringStart', right: 'triangle', dashed: true, label: last ? L.label : '' });
        }
        m.edges.push(e);
      });
    }
    for (const { n, target, st } of notes) {
      const el = byId.get(target.v);
      if (!el) { const near = closest(target.v, [...byId.keys()]); err(st.line, target.col, `there is nothing named "${target.v}".${near ? ` Did you mean ${near}?` : ''}`); continue; }
      m.edges.push({ id: `e${m.edges.length + 1}`, src: n.id, dst: el.id, left: null, right: null, dashed: true, label: '', srcLabel: '', dstLabel: '', look: {}, weight: 1, kind: 'anchor', line: st.line, col: target.col });
    }

    // ---- the rules of BPMN ----
    const seq = m.edges.filter((e) => e.kind === 'sequence');
    const outOf = (id) => seq.filter((e) => e.src === id), into = (id) => seq.filter((e) => e.dst === id);
    const flowNodes = m.nodes.filter((n) => n.bpmn && FLOW.includes(n.bpmn.word));
    for (const { n, st } of boundary) {
      const t = byId.get(n.bpmn.on.v);
      if (!t) { const near = closest(n.bpmn.on.v, elements()); err(st.line, n.bpmn.on.col, `on=${n.bpmn.on.v}: there is no element "${n.bpmn.on.v}".${near ? ` Did you mean ${near}?` : ''}`); continue; }
      if (!t.bpmn || !ACTIVITY.includes(t.bpmn.word)) { err(st.line, n.bpmn.on.col, `a boundary event sits on the border of a task, a sub-process or a call, and ${t.id} is ${t.bpmn ? an(t.bpmn.word) : 'not one'}.`); continue; }
      n.pool = t.pool;
      if (t.isGroup) { n.parent = t.id; n.border = 'last'; n.bpmn.openTask = t.id; continue; } // on the border of a sub-process drawn open
      if (t.parent !== n.parent) n.parent = t.parent; // on the border of its task: in the same lane
      n.bpmn.task = t.id;
      n.onBorderOf = t.id;
    }
    for (const n of flowNodes) {
      const w = n.bpmn.word, pos = n.bpmn.position;
      if (w === 'start') for (const e of into(n.id)) err(e.line, e.col, `nothing goes into a start event: ${n.id} is where the process begins. Point the line to the step after it.`);
      if (pos === 'boundary') {
        for (const e of into(n.id)) err(e.line, e.col, `nothing goes into a boundary event: ${n.id} waits on the border of ${n.bpmn.on.v}. Its way out starts from it.`);
        if ((n.bpmn.task || n.bpmn.openTask) && !outOf(n.id).length) err(n.line, n.col, `the boundary event ${n.id} needs a way out, the path taken when it happens: ${n.id} -> next`);
      }
      if (w === 'end') for (const e of outOf(n.id)) err(e.line, e.col, `nothing leaves an end event: ${n.id} is where the path stops. Start the line from the step before it.`);
      if (w === 'gateway') {
        const outs = outOf(n.id), ins = into(n.id);
        if (n.bpmn.kind === 'event-based') for (const e of outs) {
          const b = byId.get(e.dst);
          const ok = (b.bpmn.word === 'event' && b.bpmn.position === 'intermediate' && !b.bpmn.throw) || (b.bpmn.word === 'task' && b.bpmn.type === 'receive');
          if (!ok) err(e.line, e.col, `after an event-based gateway come the events it waits for (event e "…" message, or timer…) or receive tasks, and ${b.id} is ${b.bpmn.throw ? 'a thrown event' : an(b.bpmn.word)}.`);
        }
        if (outs.length === 1 && ins.length === 1) warn(n.line, n.col, `the gateway ${n.id} has one way in and one way out: it does nothing. Remove it, or add the other ways.`);
        if ((n.bpmn.kind === 'exclusive' || n.bpmn.kind === 'inclusive') && outs.length > 1) for (const e of outs) if (!e.label && !e.dflt) warn(e.line, e.col, `a way out of the ${n.bpmn.kind} gateway ${n.id} says when it is taken: a name (${e.src} -> ${e.dst} : yes), a condition ([amount > 100]) or default.`);
      }
      {
        const d = outOf(n.id).filter((e) => e.dflt);
        if (d.length > 1) err(d[1].line, d[1].col, `${n.id} has two default ways: one is enough.`);
      }
    }
    // the reach from the starts (and the boundary events of what they reach); messages do not count
    const inEventSub = (n) => ancestors(n).some((id) => byId.get(id).bpmn && byId.get(id).bpmn.event);
    // inside a sub-process: one start, with no sign (the flow into the sub-process starts it); an event sub-process
    // starts by its event
    for (const g of subs) {
      const mine = flowNodes.filter((n) => n.parent === g.id || subOf(n) === g.id);
      const st0 = mine.filter((n) => n.bpmn.word === 'start' && subOf(n) === g.id);
      if (!st0.length) err(g.line, g.col, `the sub-process ${g.id} needs a start event inside, where its flow begins: start`);
      for (const s of st0) {
        if (g.bpmn.event && !s.bpmn.sign) err(s.line, s.col, `the start of the event sub-process ${g.id} says what starts it: start ${s.id.includes('.') ? '' : s.id + ' '}"…" message (or timer, signal, error…)`);
        if (!g.bpmn.event && s.bpmn.sign) err(s.line, s.col, `the start inside the sub-process ${g.id} has no sign: the flow into ${g.id} starts it. Remove "${s.bpmn.sign}".`);
      }
      if (!mine.some((n) => n.bpmn.word === 'end' && subOf(n) === g.id)) warn(g.line, g.col, `the sub-process ${g.id} has no end event inside: say where it stops (end done "Done").`);
    }
    const starts = flowNodes.filter((n) => n.bpmn.word === 'start');
    if (starts.length) {
      const seen = new Set(starts.map((n) => n.id)), todo = starts.map((n) => n.id);
      while (todo.length) {
        const id = todo.pop();
        const next = outOf(id).map((e) => e.dst).concat(flowNodes.filter((b) => b.bpmn.task === id || b.bpmn.openTask === id).map((b) => b.id));
        for (const x of next) if (!seen.has(x)) { seen.add(x); todo.push(x); }
      }
      for (const n of flowNodes) if (!seen.has(n.id) && n.bpmn.position !== 'boundary' && !inEventSub(n)) warn(n.line, n.col, `no start event reaches ${n.id}: draw a sequence flow into it.`);
    }
    // pools: the elements of a process are inside its pool; a pool with a process ends somewhere
    if (pools.length) {
      for (const n of m.nodes) if (n.bpmn && !n.pool && FLOW.includes(n.bpmn.word)) err(n.line, n.col, `${n.id} is outside the pools: put it inside one of them (${pools.map((g) => g.id).join(', ')}).`);
      for (const g of pools) {
        const mine = flowNodes.filter((n) => n.pool === g.id);
        if (mine.length && !mine.some((n) => n.bpmn.word === 'end')) warn(g.line, g.col, `the pool ${g.id} has a process and no end event: say where it stops (end done "Done").`);
      }
    }
    // the lines to and from a sub-process drawn open end on its border: a point there, in its first or last layer
    let bn = 0;
    for (const e of m.edges) {
      for (const [end, at] of [['src', 'last'], ['dst', 'first']]) {
        const g = byId.get(e[end]);
        if (!g || g.kind !== 'bpmn-sub') continue;
        const n = { id: `${g.id}:border${++bn}`, label: '', shape: 'borderPoint', look: {}, parent: g.id, line: e.line, col: e.col, declared: true, decl: m.nodes.length, border: at, pool: g.pool };
        m.nodes.push(n); e[end] = n.id;
      }
    }
    // the bands of the layout: the pools and their lanes, top to bottom, in the order of the code; an empty band
    // (a pool drawn closed) keeps its room with an empty box
    const bands = [];
    const walk = (g, siblings) => {
      g.bpmn.siblings = siblings;
      g.bpmn.hasLanes = g.bpmn.lanes.length > 0;
      bands.push(g.id);
      for (const l of g.bpmn.lanes) walk(l, g.bpmn.lanes);
      const empty = !g.bpmn.lanes.length && !m.nodes.some((n) => { let p = n.parent; while (p) { if (p === g.id) return true; p = byId.get(p).parent; } return false; });
      if (empty) { const n = { id: `${g.id}:box`, label: '', shape: 'bpmnBlank', look: {}, parent: g.id, line: g.line, col: g.col, declared: true, decl: m.nodes.length }; m.nodes.push(n); }
    };
    for (const g of pools) walk(g, pools);
    if (bands.length) m.lanes = bands;
    // a boundary event goes on its task: in the layout, under it (then js/bpmn/bpmn.js moves it onto the border)
    for (const { n } of boundary) if (n.bpmn.task && !n.bpmn.openTask) m.hints.push({ kind: 'place', rel: m.dir === 'down' || m.dir === 'up' ? 'right' : 'below', a: { id: n.id, line: n.line, col: n.col }, b: { id: n.bpmn.task, line: n.line, col: n.col } });
    checkHints(ctx, (id) => byId.has(id) && !byId.get(id).isGroup, () => [...byId.keys()].filter((x) => !byId.get(x).isGroup));
    m.styles = ctx.styles;
    if (m.options.colors === 'bizagi') colorsOf(m, BIZAGI);
  }

  // a palette: the colors of each kind of element, read from the SVG pictures of Bizagi's guide to BPMN
  // (docs/plans/bpmn-colors.md). The look written on an element, or its style, wins over the palette.
  const GREY = '#8b8b8b', LABEL = '#595959';
  const BIZAGI = {
    start: { fill: '#effccc', stroke: '#62a516', line: 2, text: LABEL },
    event: { fill: '#fdfdfa', stroke: '#c4c09b', line: 1.6, text: LABEL },
    end: { fill: '#f8dadb', stroke: '#9b1302', text: LABEL },
    task: { fill: '#fafaff', stroke: '#217ba3', line: 2 },
    gateway: { fill: '#fffde2', stroke: '#a8a51a', line: 2, text: LABEL },
    data: { fill: '#fafaff', stroke: GREY, text: LABEL },
    note: { stroke: GREY },
    pool: { stroke: GREY, line: 1.5, strip: '#f1f1f1' },
    lane: { stroke: GREY, strip: '#f6f6f6' },
    group: { stroke: GREY },
    flow: { stroke: GREY, line: 1.5 },
  };
  function colorsOf(m, P) {
    const put = (el, c) => { if (!c) return; const { strip, ...look } = c; el.look = Object.assign({}, look, el.look); if (strip) el.strip = strip; };
    for (const n of m.nodes) {
      if (n.shape === 'bpmnEvent') put(n, P[n.bpmn.position === 'start' || n.bpmn.position === 'end' ? n.bpmn.position : 'event']);
      else if (n.shape === 'bpmnTask') put(n, P.task);
      else if (n.shape === 'bpmnGateway') put(n, P.gateway);
      else if (n.shape === 'bpmnData' || n.shape === 'bpmnStore') put(n, P.data);
      else if (n.shape === 'bracket') put(n, P.note);
    }
    for (const g of m.groups) put(g, g.kind === 'bpmn-sub' ? P.task : g.kind === 'bpmn-group' ? P.group : P[g.bpmnKind]);
    for (const e of m.edges) put(e, P.flow);
  }

  // how far a boundary event is from the one before it on the border of their task
  function boundaryStep(prev, b, n, LR) {
    const r = W.bpmnDraw.R;
    if (LR) return Math.max(2 * r + 6, prev.w / 2 + b.w / 2 + 10);
    return Math.max(2 * r + 6, prev.h / 2 + b.h / 2 + (n.box && n.box.lines ? n.box.lines.length * 15 : 0) + 4);
  }
  // a task with two boundary events or more grows to hold them side by side (with 22 at each end, as the first one has)
  function growBpmn(model) {
    const LR = model.dir !== 'down' && model.dir !== 'up';
    const byId = new Map(model.nodes.map((n) => [n.id, n]));
    const on = new Map();
    for (const n of model.nodes) if (n.bpmn && n.bpmn.task && byId.has(n.bpmn.task)) { if (!on.has(n.bpmn.task)) on.set(n.bpmn.task, []); on.get(n.bpmn.task).push(n); }
    for (const [tid, list] of on) {
      if (list.length < 2) continue;
      let off = 0;
      for (let k = 1; k < list.length; k++) off += boundaryStep(list[k - 1].box, list[k].box, list[k], LR);
      const last = list[list.length - 1];
      const need = 44 + off + (LR ? 0 : (last.box.lines ? last.box.lines.length * 15 : 0));
      const t = byId.get(tid).box;
      if (LR) t.w = Math.max(t.w, Math.ceil(need)); else t.h = Math.max(t.h, Math.ceil(need));
    }
  }

  // ---- the layout: the engine, then each boundary event moved onto the bottom border of its task ----
  function placeBpmn(model, opt) {
    const R = W.place(model, Object.assign({}, opt, { plain: true }));
    const on = new Map();
    for (const n of model.nodes) if (n.bpmn && n.bpmn.task && R.nodes[n.id] && R.nodes[n.bpmn.task]) { if (!on.has(n.bpmn.task)) on.set(n.bpmn.task, []); on.get(n.bpmn.task).push(n); }
    const r = W.bpmnDraw.R;
    for (const [tid, list] of on) {
      const t = R.nodes[tid];
      // side by side, in the order of the code: each one far enough from the one before that its text (at its right,
      // or above it when the flow goes down) stays clear of the circle and the text next to it
      let off = 0, prev = null;
      list.forEach((n) => {
        const b = R.nodes[n.id];
        // across: on the bottom border, from the right; down: on the right border, from the bottom
        const LR = model.dir !== 'down' && model.dir !== 'up';
        if (prev) off += boundaryStep(prev, b, n, LR);
        prev = b;
        const cx = LR ? t.x + t.w - 22 - off : t.x + t.w, cy = LR ? t.y + t.h : t.y + t.h - 22 - off;
        b.x = cx - b.w / 2; b.y = cy - b.h / 2;
        // its ways out: out of the circle (down, or right) to where the line left the old place, then as before
        for (const e of model.edges) {
          const E = R.edges[e.id];
          if (!E || e.src !== n.id) continue;
          const p = E.points, p0 = p[0];
          const pts = LR ? [[cx, cy + r], [cx, p0[1]], ...p] : [[cx + r, cy], [p0[0], cy], ...p];
          const clean = [];
          for (const q of pts) { const last = clean[clean.length - 1]; if (!last || Math.abs(last[0] - q[0]) > 0.05 || Math.abs(last[1] - q[1]) > 0.05) clean.push(q); }
          for (let j = clean.length - 2; j > 0; j--) { const a = clean[j - 1], c = clean[j + 1], q = clean[j]; if ((Math.abs(a[0] - q[0]) < 0.05 && Math.abs(c[0] - q[0]) < 0.05) || (Math.abs(a[1] - q[1]) < 0.05 && Math.abs(c[1] - q[1]) < 0.05)) clean.splice(j, 1); }
          E.points = clean;
        }
      });
    }
    // the pools run the whole width (the whole height when the flow goes down), and their lanes to the end
    const LR = model.dir !== 'down' && model.dir !== 'up';
    const pools = model.groups.filter((g) => g.bpmnKind === 'pool' && R.clusters[g.id]);
    if (pools.length) {
      const C = (g) => R.clusters[g.id];
      const lo = Math.min(...pools.map((g) => (LR ? C(g).x : C(g).y))), hi = Math.max(...pools.map((g) => (LR ? C(g).x + C(g).w : C(g).y + C(g).h)));
      const stretch = (g, from) => { const b = C(g); if (!b) return; if (LR) { b.x = from; b.w = hi - from; } else { b.y = from; b.h = hi - from; } };
      const lanes = (g) => {
        const list = g.bpmn.lanes.filter((l) => C(l));
        if (!list.length) return;
        const start = Math.min(...list.map((l) => (LR ? C(l).x : C(l).y)));
        for (const l of list) { stretch(l, start); lanes(l); }
      };
      for (const g of pools) { stretch(g, lo); lanes(g); }
    }
    R.bounds = W.place.bounds(R);
    return R;
  }

  W.languages.bpmn = { build, place: placeBpmn, grow: growBpmn, diagramOptions: { colors: ['none', 'bizagi'] }, words: ['start', 'event', 'end', 'task', 'subprocess', 'call', 'gateway', 'data', 'store', 'pool', 'lane', 'group', 'note', 'style', 'rank', 'place', 'align'] };
})(globalThis.Wombat = globalThis.Wombat || {});
