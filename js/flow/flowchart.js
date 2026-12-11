/* Wombat — flowcharts (diagram flowchart), with the symbols of ISO 5807: start and end, process, decision, data,
   documents, manual input and operation, display, predefined process, preparation, delay, the stores of data, the
   limits of a loop, connectors, merge, the junctions and parallel mode. Each box is declared with the word of its
   symbol (process add "sum = sum + i"); the lines are arrows (a -> b -> c), and the answer of a decision goes
   after " : " (more -> add : yes). Lanes (lane Customer { … }) are drawn as the partitions of an activity. It goes
   down by default. The checks are a flowchart's: nothing into a start or out of an end, an answer on each exit
   of a decision, every box reached from the start and able to reach an end. The shapes: js/flow/draw-flow.js.
   A flowchart can also be written like code (if, else if, else, while, repeat … until, for): the steps follow in
   order, with no names, and the reader makes the same boxes and lines as the long form (test/flowcode/). */
(function (W) {
  'use strict';
  const { parseOp, isId, notName, readOptions, lookOf, readStyle, readHint, checkHints } = W.lang;
  const closest = (w, list) => W.closest(w, list);

  // the word (or two) of each symbol, and its shape
  const KINDS = {
    start: 'pill', end: 'pill', process: 'box', decision: 'diamond', data: 'parallelogram', document: 'document', documents: 'documents',
    'manual input': 'slanted', 'manual operation': 'trapezoid', display: 'display', predefined: 'subroutine', preparation: 'hexagon',
    delay: 'delay', database: 'cylinder', 'stored data': 'stored', 'internal storage': 'internal', 'direct access': 'drum',
    'loop start': 'loopstart', 'loop end': 'loopend', connector: 'circle', page: 'offpage', merge: 'triangle', or: 'orjunction', junction: 'sumjunction', parallel: 'parallel',
  };
  const TWO = ['manual', 'stored', 'internal', 'direct', 'loop'];
  const WORDS = Object.keys(KINDS);
  const LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const EDGE_OPTS = { style: 'style', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool', weight: 'number' };
  const OTHER = ['lane', 'group', 'note', 'style', 'rank', 'place', 'align', 'if', 'while', 'repeat', 'for'];
  // the boxes that may have several ways out: a decision, parallel mode, the junctions (and a connector, which
  // only passes the flow on)
  const SPLITS = ['decision', 'parallel', 'or', 'junction', 'connector'];
  // the stores of data hold data, they are not steps: the flow need not reach them
  const STORES = ['database', 'stored data', 'internal storage', 'direct access'];
  // the words of a flowchart written like code
  const CODE = ['if', 'while', 'repeat', 'for'];

  function build(statements, ctx) {
    const m = ctx.model, err = ctx.error, warn = ctx.warn;
    if (!m.dirGiven) m.dir = 'down';
    const byId = new Map();
    const lanes = [], lines = [], notes = [];
    let noteN = 0;
    const isLine = (st) => st.toks.some((t) => t.t === 'word' && parseOp(t.v));

    // ---- written like code: if, else, while, repeat … until, for (the steps follow in the order of the code) ----
    // A file with one of these words anywhere is "written like code": each step gets an arrow from the steps before
    // it (pend: the ways still open, { id, label, weight }), names are optional, and an end closes its way. It only
    // makes the boxes and lines the long form would, in the same order, so the picture is the same.
    const hasCode = (list) => list.some((st) => { const t = st.toks[0]; return (t && t.t === 'word' && CODE.includes(t.v) && !st.elseOf) || (st.block && hasCode(st.block)); });
    const code = hasCode(statements);
    let autoN = 0;
    const autoId = (base) => { let id = base; if (base === 'step') id = `step${++autoN}`; for (let k = 2; byId.has(id); k++) id = base === 'step' ? `step${++autoN}` : `${base}${k}`; return id; };
    function join(pend, n, st) {
      for (const p of pend) lines.push({ st: { line: st.line, col: st.col }, names: [{ v: p.id, col: st.col }, { v: n.id, col: st.col }], ops: [{ col: st.col }], label: p.label || '', look: {}, weight: p.weight, auto: true });
    }
    const steps0 = () => m.nodes.length;
    // lanes written like code: lane Customer (no block) declares it; lane=Customer on a step puts it there, and the
    // steps after it stay in that lane until another lane= (curLane). In a group, the step takes the group's lane.
    let curLane = null;
    const LANE = code ? { lane: 'text' } : {};
    function laneOf(parent, o, st) {
      if (!code) return parent;
      if (parent) { if (o.lane !== undefined) err(st.line, st.col, `a step in a group stays in the lane of its group (the lane of the step before the group). Take lane= off this step, or move it out of the group.`); return parent; }
      if (o.lane !== undefined) {
        const g = byId.get(o.lane);
        if (!g || !lanes.includes(g)) { const near = closest(o.lane, lanes.map((x) => x.id)); err(st.line, st.col, lanes.length ? `there is no lane "${o.lane}".${near ? ` Did you mean lane=${near}?` : ` The lanes are: ${lanes.map((x) => x.id).join(', ')}.`}` : `declare the lane first, before the steps: lane ${o.lane}`); return curLane; }
        curLane = g.id;
      }
      return curLane;
    }
    const firstStep = (from) => m.nodes.slice(from).find((n) => n.flow && !STORES.includes(n.flow));
    const wordOf = (st) => (st && st.toks[0] && st.toks[0].t === 'word' ? st.toks[0].v : null);

    // if [name] "Question?" [yes="…"] [no="…"]: a decision. toks start after the word(s) if / else if
    function readQuestion(st, toks, what, parent) {
      let k = 0, idt = null;
      if (toks[0] && toks[0].t === 'word' && isId(toks[0].v) && toks[1] && toks[1].t === 'string') { idt = toks[0]; k = 1; }
      if (!toks[k] || toks[k].t !== 'string') { err(st.line, (toks[k] || st.toks[st.toks.length - 1] || st).col, `${what} needs its question in quotes: ${what} "i <= n?" { … }`); return null; }
      const text = toks[k].v; k++;
      for (const t of toks.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: ${what} "Question?" { … }`);
      const o = readOptions(st, toks.slice(k), Object.assign({ yes: 'text', no: 'text' }, LANE, LOOK), ctx, what);
      parent = laneOf(parent, o, st);
      if (idt && byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already declared (line ${byId.get(idt.v).line}). Use another name.`); return null; }
      const id = idt ? idt.v : autoId('step');
      const n = { id, label: text, shape: KINDS.decision, look: lookOf(o, ctx), parent, line: st.line, col: (idt || toks[k - 1]).col, declared: true, decl: m.nodes.length, flow: 'decision' };
      m.nodes.push(n); byId.set(id, n);
      return { n, yes: o.yes !== undefined ? o.yes : 'yes', no: o.no !== undefined ? o.no : 'no' };
    }
    const needBlock = (st, ex) => { if (st.block) return true; err(st.line, st.col, st.inline ? `write the steps of the block on the lines below "{": ${ex}` : `a block, on the lines below "{", holds its steps: ${ex}`); return false; };

    // if … { } else if … { } else { }: returns [the index of the last statement read, the ways out]
    function readIf(list, j, parent, inLane, pend) {
      const st = list[j], skip = () => { let e = st; while (list[j + 1] && list[j + 1].elseOf === e && wordOf(list[j + 1]) === 'else') e = list[++j]; return [j, pend]; };
      if (!needBlock(st, 'if "x > 0?" { … }')) return skip();
      const q = readQuestion(st, st.toks.slice(1), 'if', parent);
      if (!q) return skip();
      join(pend, q.n, st);
      let out = readBlock(st.block, parent, inLane, [{ id: q.n.id, label: q.yes, weight: 3 }]);
      let no = [{ id: q.n.id, label: q.no }], prev = st;
      while (list[j + 1] && list[j + 1].elseOf === prev && wordOf(list[j + 1]) === 'else') {
        const e = list[++j];
        if (!no.length) { err(e.line, e.col, 'an else comes once, after the last else if.'); continue; }
        if (e.toks[1] && e.toks[1].t === 'word' && e.toks[1].v === 'if') {
          const q2 = readQuestion(e, e.toks.slice(2), 'else if', parent);
          if (!q2) break;
          join(no, q2.n, e);
          if (needBlock(e, '} else if "x < 0?" { … }')) out = out.concat(readBlock(e.block, parent, inLane, [{ id: q2.n.id, label: q2.yes, weight: 3 }]));
          no = [{ id: q2.n.id, label: q2.no }];
        } else {
          for (const t of e.toks.slice(1)) err(e.line, t.col, `"${t.v || t.t}" is not expected after else. Write: } else { (or } else if "Question?" {)`);
          if (needBlock(e, '} else { … }')) out = out.concat(readBlock(e.block, parent, inLane, no));
          no = [];
        }
        prev = e;
      }
      return [j, out.concat(no)];
    }

    // while "Question?" { }: the question first, the block back to it, the no way out
    function readWhile(st, parent, inLane, pend) {
      if (!needBlock(st, 'while "i <= n?" { … }')) return pend;
      const q = readQuestion(st, st.toks.slice(1), 'while', parent);
      if (!q) return pend;
      join(pend, q.n, st);
      join(readBlock(st.block, parent, inLane, [{ id: q.n.id, label: q.yes, weight: 3 }]), q.n, st);
      return [{ id: q.n.id, label: q.no }];
    }

    // repeat { } until "Question?": the block first, then the question; no goes back to the start of the block
    function readRepeat(list, j, parent, inLane, pend) {
      const st = list[j], u = list[j + 1];
      for (const t of st.toks.slice(1)) err(st.line, t.col, `"${t.v || t.t}" is not expected after repeat. Write: repeat { … } and, after the block, } until "Done?"`);
      if (!needBlock(st, 'repeat { … } until "Done?"')) return [j, pend];
      const from = steps0();
      const body = readBlock(st.block, parent, inLane, pend);
      const first = firstStep(from);
      if (!u || u.elseOf !== st || wordOf(u) !== 'until') { err(st.endLine || st.line, 1, 'a repeat ends with its question, on the line of the "}": } until "Done?"'); return [j, body]; }
      const q = readQuestion(u, u.toks.slice(1), 'until', parent);
      if (!q) return [j + 1, body];
      if (u.block || u.inline) err(u.line, u.col, 'until ends the repeat: it has no block of its own.');
      join(body, q.n, u);
      if (first) join([{ id: q.n.id, label: q.no, weight: 1 }], first, u);
      else err(st.line, st.col, 'a repeat needs a step in its block.');
      return [j + 1, [{ id: q.n.id, label: q.yes, weight: 3 }]];
    }

    // for "i from 1 to n" { }: the limits of a loop, loop start above the block and loop end below it
    function readFor(st, parent, inLane, pend) {
      const t = st.toks;
      if (!needBlock(st, 'for "i from 1 to n" { … }')) return pend;
      let k = 1, idt = null;
      if (t[1] && t[1].t === 'word' && isId(t[1].v) && t[2] && t[2].t === 'string') { idt = t[1]; k = 2; }
      if (!t[k] || t[k].t !== 'string') { err(st.line, (t[k] || t[0]).col, 'for needs what it counts, in quotes: for "i from 1 to n" { … }'); return pend; }
      const text = t[k].v; k++;
      for (const x of t.slice(k)) if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: for "i from 1 to n" { … }`);
      const o = readOptions(st, t.slice(k), Object.assign({ end: 'text' }, LANE, LOOK), ctx, 'a for');
      parent = laneOf(parent, o, st);
      if (idt && byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already declared (line ${byId.get(idt.v).line}). Use another name.`); return pend; }
      const look = lookOf(o, ctx);
      const a = { id: idt ? idt.v : autoId('step'), label: text, shape: KINDS['loop start'], look, parent, line: st.line, col: (idt || t[k - 1]).col, declared: true, decl: m.nodes.length, flow: 'loop start' };
      m.nodes.push(a); byId.set(a.id, a);
      join(pend, a, st);
      const body = readBlock(st.block, parent, inLane, [{ id: a.id, label: '' }]);
      const b = { id: autoId(`${a.id}_end`), label: o.end !== undefined ? o.end : text, shape: KINDS['loop end'], look, parent, line: st.endLine || st.line, col: 1, declared: true, decl: m.nodes.length, flow: 'loop end' };
      m.nodes.push(b); byId.set(b.id, b);
      join(body, b, st);
      return [{ id: b.id, label: '' }];
    }

    function readBlock(list, parent, inLane, pend = []) {
      for (let j = 0; j < list.length; j++) {
        const st = list[j];
        const t0 = st.toks[0], w = t0 && t0.t === 'word' ? t0.v : null;
        if (!t0) { err(st.line, st.col, `a line cannot start with " : ". Write the line first: a -> b : ${st.label ? st.label.v : 'yes'}`); continue; }
        if (code && (w === 'else' || w === 'until') && !isLine(st)) { err(st.line, st.col, w === 'else' ? 'else goes right after the "}" of an if, on the same line: } else {' : 'until goes right after the "}" of a repeat, on the same line: } until "Done?"'); continue; }
        if (code && CODE.includes(w) && !isLine(st)) {
          if (w === 'if') [j, pend] = readIf(list, j, parent, inLane, pend);
          else if (w === 'while') pend = readWhile(st, parent, inLane, pend);
          else if (w === 'repeat') [j, pend] = readRepeat(list, j, parent, inLane, pend);
          else pend = readFor(st, parent, inLane, pend);
          continue;
        }
        if (isLine(st)) readLine(st);
        else if (w && (KINDS[w] || TWO.includes(w))) {
          const n = readBox(st, parent);
          if (code && n && !STORES.includes(n.flow)) { join(pend, n, st); pend = n.flow === 'end' ? [] : [{ id: n.id, label: '' }]; }
        }
        else if (w === 'lane') readLane(st, parent, inLane);
        else if (w === 'group') pend = readGroup(st, parent || (code ? curLane : null), inLane, pend);
        else if (w === 'note') readNote(st, parent);
        else if (w === 'style') { if (parent) err(st.line, st.col, 'declare styles at the top level, outside the lanes and groups.'); else readStyle(st, ctx); }
        else if (w === 'rank' || w === 'place' || w === 'align') readHint(st, ctx);
        else if (w === 'diagram') err(st.line, st.col, 'only the first line says "diagram". Remove this line, or start a new file.');
        else {
          const near = w ? closest(w, WORDS.filter((x) => !x.includes(' ')).concat(OTHER)) : null;
          err(st.line, st.col, `"${t0.v || t0.t}" does not start a statement.${near ? ` Did you mean ${near}?` : ''} In a flowchart, write a symbol (start, process, decision, data, document, display, end…) with its name, a line such as a -> b, or lane, group, note, style.`);
        }
        if ((st.block || st.inline) && !['lane', 'group'].includes(w)) err(st.line, st.col, code ? 'only a lane, a group, if, else, while, repeat and for have a { } block here.' : 'only a lane and a group have a { } block here.');
      }
      return pend;
    }

    // start [name] ["Text"], process add "sum = sum + i", manual input readN "Read n" …
    function readBox(st, parent) {
      let k = 1, word = st.toks[0].v;
      if (TWO.includes(word)) {
        const t1 = st.toks[1], two = t1 && t1.t === 'word' ? `${word} ${t1.v}` : '';
        if (!KINDS[two]) {
          const opts = WORDS.filter((x) => x.startsWith(word + ' '));
          err(st.line, (t1 || st.toks[0]).col, `"${word}" starts a symbol of two words: ${opts.join(', ')}. For example: ${opts[0]} x "Text"`);
          return;
        }
        word = two; k = 2;
      }
      const ex = `${word} ${word === 'start' || word === 'end' ? word : 'step'} "Text"`;
      let idt = st.toks[k], text = null;
      if (idt && idt.t === 'word' && isId(idt.v)) k++;
      else if (word === 'start' || word === 'end' || code) idt = null; // start alone, or start "Begin": the name is the word
      else { err(st.line, (idt || st.toks[k - 1]).col, idt && idt.t === 'word' ? notName(idt.v) : `${word === 'end' ? 'an' : 'a'} ${word} needs a name, for the lines to use: ${ex}`); return; }
      if (st.toks[k] && st.toks[k].t === 'string') { text = st.toks[k].v; k++; }
      for (const t of st.toks.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: ${ex}`);
      if (st.label) err(st.line, st.label.col - 2, `a box has no " : ". Put its text in quotes: ${word} ${idt ? idt.v : word} "${st.label.v}"`);
      const o = readOptions(st, st.toks.slice(k), Object.assign({}, LANE, LOOK), ctx, `a ${word}`);
      parent = laneOf(parent, o, st);
      const id = idt ? idt.v : !code ? word : word === 'start' || word === 'end' ? autoId(word) : autoId('step');
      if (byId.has(id)) { err(st.line, (idt || st.toks[0]).col, `"${id}" is already declared (line ${byId.get(id).line}). ${idt ? 'Use another name.' : `Give each ${word} its own name: ${word} ${word}2 "${word === 'end' ? 'End' : 'Start'}"`}`); return; }
      const label = text !== null ? text : word === 'start' ? 'Start' : word === 'end' ? 'End' : ['or', 'junction', 'parallel', 'merge'].includes(word) ? '' : id;
      const n = { id, label, shape: KINDS[word], look: lookOf(o, ctx), parent, line: st.line, col: (idt || st.toks[0]).col, declared: true, decl: m.nodes.length, flow: word };
      m.nodes.push(n); byId.set(id, n);
      return n;
    }

    function readLane(st, parent, inLane) {
      const [, idt, ...rest] = st.toks;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, st.col, 'a lane needs a name: lane Customer { … }'); return; }
      // a lane is at the top level, or inside a lane (a lane of its own, under the name of the outer one)
      if (parent && (!inLane || !byId.get(parent) || byId.get(parent).kind !== 'uml-partition')) { err(st.line, st.col, inLane ? 'a lane inside a lane goes right in its block, not inside a group.' : 'declare the lanes at the top level, or inside another lane, outside the groups.'); return; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: lane ${idt.v} "Label" { … }`);
      const o = readOptions(st, rest.slice(k), LOOK, ctx, 'a lane');
      if (byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already used (line ${byId.get(idt.v).line}). Use another name for the lane.`); return; }
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent: parent || null, line: st.line, col: idt.col, isGroup: true, kind: 'uml-partition', umlKind: 'partition', uml: {} };
      m.groups.push(g); byId.set(g.id, g); lanes.push(g);
      if (!st.block && code) return; // written like code: the steps say lane=Name
      if (!st.block) { err(st.line, st.col, `a lane needs a block, on the lines below "{": lane ${idt.v} { … }`); return; }
      const other = code && st.block.find((x) => wordOf(x) !== 'lane');
      if (other) { err(other.line, other.col, `in a flowchart written like code, a lane holds no steps: declare it alone (lane ${idt.v}), and write lane=${idt.v} on the first step of the lane. Its block may only hold the lanes inside it.`); return; }
      readBlock(st.block, g.id, true);
    }

    function readGroup(st, parent, inLane, pend) {
      const [, idt, ...rest] = st.toks;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, st.col, 'a group needs a name: group input "Input" { … }'); return pend; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: group ${idt.v} "Label" { … }`);
      const o = readOptions(st, rest.slice(k), LOOK, ctx, 'a group');
      if (byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already used (line ${byId.get(idt.v).line}). Use another name for the group.`); return pend; }
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent, line: st.line, col: idt.col, isGroup: true, kind: 'group' };
      m.groups.push(g); byId.set(g.id, g);
      if (!st.block) { err(st.line, st.col, `a group needs a block, on the lines below "{": group ${idt.v} "${label}" { … }`); return pend; }
      return readBlock(st.block, g.id, inLane, pend);
    }

    // a comment: an open bracket, joined to its box by a dashed line
    function readNote(st, parent) {
      const t = st.toks;
      let k = 1, id = null;
      if (t[k] && t[k].t === 'word' && t[k + 1] && t[k + 1].t === 'string') { id = t[k].v; k++; }
      if (!t[k] || t[k].t !== 'string') { err(st.line, st.col, 'a note needs its text in quotes: note "i counts the turns." on add'); return; }
      const text = t[k].v; k++;
      let target = null;
      if (t[k] && t[k].t === 'word' && t[k].v === 'on') {
        if (!t[k + 1] || t[k + 1].t !== 'word') { err(st.line, t[k].col, 'say what the note is on: note "…" on add'); return; }
        target = t[k + 1]; k += 2;
      }
      for (const x of t.slice(k)) if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: note "text" on name`);
      const o = readOptions(st, t.slice(k), LOOK, ctx, 'a note');
      if (id && byId.has(id)) { err(st.line, t[1].col, `"${id}" is already used. Use another name for the note.`); return; }
      const n = { id: id || `note${++noteN}`, label: text, shape: 'bracket', look: lookOf(o, ctx), parent, line: st.line, col: st.col, declared: true, decl: m.nodes.length };
      m.nodes.push(n); byId.set(n.id, n);
      if (target) notes.push({ n, target, st });
    }

    // a -> b -> c [options] [: answer]
    function readLine(st) {
      const toks = st.toks, names = [], ops = [];
      let i = 0;
      for (; i < toks.length && toks[i].t !== 'option'; i++) {
        const t = toks[i], op = t.t === 'word' ? parseOp(t.v) : null;
        if (op) {
          if (names.length === ops.length) { err(st.line, t.col, `"${t.v}" needs a box on each side: a -> b`); return; }
          if (t.v !== '->') { err(st.line, t.col, `a line of a flowchart is an arrow: a -> b. (For a comment, write: note "text" on a)`); return; }
          ops.push(t); continue;
        }
        if (t.t !== 'word') { err(st.line, t.col, t.t === 'string' ? `"${t.v}": the answer of a decision goes after " : ", at the end: more -> add : yes` : `"${t.v || t.t}" is not expected in a line. Write: a -> b`); return; }
        if (names.length > ops.length) { err(st.line, t.col, `two boxes with no arrow between them. Write: ${names[names.length - 1].v} -> ${t.v}`); return; }
        names.push(t);
      }
      if (names.length < 2 || names.length === ops.length) { err(st.line, (ops[ops.length - 1] || st).col, 'a line needs a box at each end: a -> b'); return; }
      for (const t of toks.slice(i)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected after the options. Put the answer after " : ".`);
      const o = readOptions(st, toks.slice(i), EDGE_OPTS, ctx, 'a line');
      lines.push({ st, names, ops, label: st.label ? st.label.v : '', look: lookOf(o, ctx), weight: o.weight });
    }

    readBlock(statements, null, false);

    // ---- the lines ----
    const boxes = () => m.nodes.filter((n) => n.flow).map((n) => n.id);
    const said = new Set();
    const ref = (t, st) => {
      const n = byId.get(t.v);
      if (n && n.flow) return n;
      if (said.has(t)) return null;
      said.add(t);
      if (n) err(st.line, t.col, `"${t.v}" is ${n.isGroup ? 'a lane or a group' : 'a note'}: a line joins two boxes.`);
      else { const near = closest(t.v, boxes()); err(st.line, t.col, `"${t.v}" is not declared.${near ? ` Did you mean ${near}?` : ` Declare it first, with its symbol: process ${t.v} "Text"`}`); }
      return null;
    };
    const lineOf = new Map(); // edge -> the line it came from
    for (const L of lines) {
      const ns = L.names.map((t) => ref(t, L.st));
      L.ops.forEach((op, k) => {
        const a = ns[k], b = ns[k + 1];
        if (!a || !b) return;
        const e = { id: `e${m.edges.length + 1}`, src: a.id, dst: b.id, left: null, right: 'arrow', op: '->', label: k === L.ops.length - 1 ? L.label : '', srcLabel: '', dstLabel: '',
          look: L.look, weight: L.weight === undefined ? 1 : L.weight, kind: 'flow', line: L.st.line, col: op.col };
        m.edges.push(e); lineOf.set(e, L);
      });
    }
    for (const { n, target, st } of notes) {
      const el = byId.get(target.v);
      if (!el) { const near = closest(target.v, [...byId.keys()]); err(st.line, target.col, `there is nothing named "${target.v}".${near ? ` Did you mean ${near}?` : ''}`); continue; }
      if (el.isGroup) { err(st.line, target.col, `"${target.v}" is a lane or a group. Put the note on a box.`); continue; }
      m.edges.push({ id: `e${m.edges.length + 1}`, src: n.id, dst: el.id, left: null, right: null, dashed: true, op: '..', label: '', srcLabel: '', dstLabel: '', look: {}, weight: 1, kind: 'anchor', line: st.line, col: target.col });
    }

    // ---- the rules of a flowchart ----
    const flows = m.edges.filter((e) => e.kind === 'flow');
    const outOf = (id) => flows.filter((e) => e.src === id), into = (id) => flows.filter((e) => e.dst === id);
    const boxList = m.nodes.filter((n) => n.flow);
    const steps = boxList.filter((n) => !STORES.includes(n.flow));
    // the main path stays straight: the first way out of a decision weighs more (unless the line says weight=)
    for (const n of boxList) if (n.flow === 'decision') { const e = outOf(n.id)[0]; const L = e && lineOf.get(e); if (e && L && L.weight === undefined) e.weight = 3; }
    for (const n of boxList) {
      if (n.flow === 'start') for (const e of into(n.id)) err(e.line, e.col, `nothing goes into a start: ${n.id} is where the flowchart begins. Point the line to the step after it.`);
      if (n.flow === 'end') for (const e of outOf(n.id)) err(e.line, e.col, `nothing leaves an end: ${n.id} is where the flowchart stops. Start the line from the step before it.`);
      const outs = outOf(n.id);
      if (n.flow === 'decision') {
        if (outs.length < 2) err(n.line, n.col, `the decision "${n.id}" needs two ways out or more, one for each answer: ${n.id} -> a : yes, then ${n.id} -> b : no`);
        const seen = new Map();
        for (const e of outs) {
          if (!e.label) { err(e.line, e.col, `each way out of the decision "${n.id}" says its answer, after " : ": ${e.src} -> ${e.dst} : yes`); continue; }
          if (seen.has(e.label)) err(e.line, e.col, `two ways out of "${n.id}" have the answer "${e.label}" (line ${seen.get(e.label)}): each answer leads one way.`);
          else seen.set(e.label, e.line);
        }
      } else if (outs.length > 1 && !SPLITS.includes(n.flow) && !STORES.includes(n.flow)) warn(outs[1].line, outs[1].col, `"${n.id}" has ${outs.length} ways out, and it is not a decision: put a decision after it, to say which way to go (decision d "Question?").`);
    }
    // connectors: the flow goes out of one and comes in at another with the same text
    const cons = boxList.filter((n) => n.flow === 'connector');
    for (const n of cons) if (cons.filter((c) => c.label === n.label).length < 2) warn(n.line, n.col, `the connector "${n.id}" (${n.label}) has no partner: another connector with the text "${n.label}" continues the flow.`);
    const starts = boxList.filter((n) => n.flow === 'start'), ends = boxList.filter((n) => n.flow === 'end');
    if (starts.length > 1) warn(starts[1].line, starts[1].col, `a flowchart begins in one place, and this one has ${starts.length} starts (${starts.map((n) => n.id).join(', ')}).`);
    const next = (id, back) => {
      const n = byId.get(id), out = (back ? into(id).map((e) => e.src) : outOf(id).map((e) => e.dst));
      if (n.flow === 'connector') for (const c of cons) if (c !== n && c.label === n.label) out.push(c.id);
      return out;
    };
    const reach = (from, back) => { const seen = new Set(from); const todo = [...from]; while (todo.length) for (const x of next(todo.pop(), back)) if (!seen.has(x)) { seen.add(x); todo.push(x); } return seen; };
    if (starts.length) {
      const got = reach(starts.map((n) => n.id), false);
      for (const n of steps) if (!got.has(n.id)) warn(n.line, n.col, `the start never reaches "${n.id}": draw a line into it.`);
    }
    if (ends.length) {
      const got = reach(ends.map((n) => n.id), true);
      for (const n of steps) if (!got.has(n.id) && (!starts.length || reach(starts.map((s) => s.id), false).has(n.id))) warn(n.line, n.col, `from "${n.id}", no way leads to an end: a loop with no way out, or a line missing.`);
    }
    if (lanes.length) {
      for (const g of lanes) {
        g.uml.lanes = lanes.filter((x) => x.parent === g.parent); // the lanes side by side share one size of header
        g.uml.kids = lanes.filter((x) => x.parent === g.id).length; // lanes inside: its name runs over them
      }
      {
      // the rows of headers: a partition with none inside spans the rows its neighbors take with theirs
      const level = (g) => { let l = 0, p = g.parent; while (p && lanes.some((x) => x.id === p)) { l++; p = lanes.find((x) => x.id === p).parent; } return l; };
      const D = Math.max(0, ...lanes.map(level)) + 1;
      for (const g of lanes) Object.assign(g.uml, { level: level(g), rows: g.uml.kids ? 1 : D - level(g), all: lanes });
      }
      for (const n of m.nodes) { const p = n.parent && byId.get(n.parent); if (p && p.uml && p.uml.kids && n.flow) err(n.line, n.col, `${n.id} is in the lane ${p.id}, which has lanes inside: put it in one of them (${lanes.filter((x) => x.parent === p.id).map((x) => x.id).join(', ')}).`); }
      for (const n of m.nodes) if (!n.parent && n.flow) err(n.line, n.col, `${n.id} is outside the lanes: put it inside one of them (${lanes.map((g) => g.id).join(', ')}).`);
      m.lanes = lanes.map((g) => g.id);
    }
    checkHints(ctx, (id) => byId.has(id) && !byId.get(id).isGroup, () => [...byId.keys()].filter((x) => !byId.get(x).isGroup));
    // written like code with lanes: the boxes are declared lane by lane, as the long form writes them (the order breaks
    // the ties of the layout), and in the order of the code inside a lane
    if (code && lanes.length) {
      const laneAt = (n) => { let p = n.parent; while (p && !lanes.some((g) => g.id === p)) { const x = byId.get(p); p = x && x.parent; } return p ? lanes.findIndex((g) => g.id === p) : -1; };
      const order = m.nodes.map((n, i) => [laneAt(n), i, n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
      order.forEach((n, i) => { n.decl = i; });
      m.nodes.splice(0, m.nodes.length, ...order);
    }
    m.styles = ctx.styles;
  }

  W.languages.flowchart = { build, words: Object.keys(KINDS).concat(['lane', 'group', 'note', 'style', 'rank', 'place', 'align'], CODE) };
})(globalThis.Wombat = globalThis.Wombat || {});
