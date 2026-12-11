/* Wombat — UML, the behavior diagrams that are graphs: use case, activity and state machine (UML 2.5, as
   uml-diagrams.org draws them). Each kind has its own elements; they share the way lines, notes, styles and the
   layout hints are written. Every name is declared (the lines are read after all the elements), except "initial"
   and "final" in a state machine, which are the initial and final states of the block they are used in. */
(function (W) {
  'use strict';
  const { parseOp, isId, readOptions, lookOf, readStyle, readHint, checkHints } = W.lang;
  const { split, noComment, guillemets, stereos, an, multProblem } = W.uml.util;
  const LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const LINE_LOOK = { style: 'style', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };

  // the elements of each kind: { shape, block (what its block holds), pseudo (a small symbol with no text inside) }
  const KINDS = {
    usecase: {
      actor: { shape: 'actor' }, usecase: { shape: 'usecase', block: 'points' }, subject: { group: 'uml-subject', block: 'elements' },
    },
    activity: {
      partition: { group: 'uml-partition', block: 'elements' },
      initial: { shape: 'initial', pseudo: true }, final: { shape: 'final', pseudo: true }, flowfinal: { shape: 'flowfinal', pseudo: true },
      action: { shape: 'action' }, call: { shape: 'action', call: true }, object: { shape: 'objectnode' },
      decision: { shape: 'decision', pseudo: true }, merge: { shape: 'decision', pseudo: true },
      fork: { shape: 'bar', pseudo: true }, join: { shape: 'bar', pseudo: true },
      send: { shape: 'send' }, accept: { shape: 'accept' }, wait: { shape: 'wait' },
    },
    state: {
      state: { shape: 'state', group: 'uml-state', block: 'state' }, region: { group: 'uml-region', block: 'elements' },
      initial: { shape: 'initial', pseudo: true }, final: { shape: 'final', pseudo: true }, terminate: { shape: 'terminate', pseudo: true },
      choice: { shape: 'decision', pseudo: true }, junction: { shape: 'junction', pseudo: true },
      fork: { shape: 'bar', pseudo: true }, join: { shape: 'bar', pseudo: true },
      history: { shape: 'history', pseudo: true }, deephistory: { shape: 'history', pseudo: true, deep: true },
      entrypoint: { shape: 'point', pseudo: true }, exitpoint: { shape: 'point', pseudo: true, exit: true },
    },
    // the interaction overview: the flow of an activity whose steps are interactions, a reference (ref) or a small
    // sequence diagram written in place
    overview: {
      ref: { shape: 'interactionRef' }, interaction: { shape: 'interaction', block: 'sequence' },
      initial: { shape: 'initial', pseudo: true }, final: { shape: 'final', pseudo: true }, flowfinal: { shape: 'flowfinal', pseudo: true },
      decision: { shape: 'decision', pseudo: true }, merge: { shape: 'decision', pseudo: true },
      fork: { shape: 'bar', pseudo: true }, join: { shape: 'bar', pseudo: true },
    },
  };
  const WORDS = { usecase: 'use case', flowfinal: 'flow final node', deephistory: 'deep history', entrypoint: 'entry point', exitpoint: 'exit point', objectnode: 'object node' };
  const say = (k) => an(WORDS[k] || k).replace(/^an (use|uni)/, 'a $1'); // "a use case", "an actor"
  const plural = (k) => (WORDS[k] || k) + 's';
  const BLOCK_WORDS = ['initial', 'final', 'terminate', 'history', 'deephistory'];
  const FRAME = { usecase: 'uc', activity: 'act', state: 'stm', overview: 'sd' };
  const EXAMPLE = { usecase: 'usecase', activity: 'action', state: 'state', overview: 'interaction' };

  function build(dk, statements, ctx) {
    const m = ctx.model, K = KINDS[dk];
    const flowish = dk === 'activity' || dk === 'overview'; // the flow of an activity, and its rules
    const err = ctx.error, warn = ctx.warn;
    const byId = new Map();
    const lines = [], notes = [];
    let noteN = 0, auto = 0;
    m.uml = dk;
    if (dk === 'usecase' && !m.dirGiven) m.dir = 'right'; // the actors on the sides
    const lanes = [];

    const isLine = (st) => st.toks.some((t) => t.t === 'word' && parseOp(t.v));
    const words = Object.keys(K).concat(['note', 'style', 'rank', 'place', 'align']);
    const add = (el) => { (el.isGroup ? m.groups : m.nodes).push(el); byId.set(el.id, el); return el; };
    const scope = (parent) => (parent ? `${parent}.` : '');

    function readBlock(list, parent, owner) {
      for (const st of list) {
        const t0 = st.toks[0];
        if (st.elseOf) err(st.line, st.col, '"} …" continues a block only after "if"; put "}" on its own line.');
        if (!t0) { err(st.line, st.col, `a line cannot start with " : ". Write the line first: A -> B : ${st.label ? st.label.v : 'label'}`); continue; }
        const w = t0.t === 'word' ? t0.v : null;
        const line = isLine(st);
        // inside a state: entry / do / exit, and the internal transitions (event [guard] / effect)
        if (owner && owner.umlKind === 'state' && isActs(st)) { owner.uml.acts.push({ text: noComment(st.raw).trim(), line: st.line }); continue; }
        if (w && K[w] && !line) readElement(st, parent, owner, w);
        else if (w === 'note' && !line) readNote(st, parent);
        else if (w === 'style') { if (parent) err(st.line, st.col, 'declare styles at the top level, outside the blocks.'); else readStyle(st, ctx); }
        else if (w === 'rank' || w === 'place' || w === 'align') readHint(st, ctx);
        else if (line) readLine(st, parent);
        else if (w === 'diagram') err(st.line, st.col, 'only the first line says "diagram". Remove this line, or start a new file.');
        else if (dk === 'state' && ['entry', 'exit', 'do'].includes(w)) err(st.line, st.col, `"${w}" goes inside a state, with "/": state Open { ${w} / doSomething() }`);
        else {
          const near = W.closest(w || '', words);
          err(st.line, st.col, `"${t0.v || t0.t}" does not start a statement.${near ? ` Did you mean ${near}?` : ''} In ${an(dk === 'usecase' ? 'use case' : dk === 'state' ? 'state machine' : dk === 'overview' ? 'interaction overview' : 'activity')} diagram, write: ${Object.keys(K).slice(0, 5).join(', ')}…, note, style, or a line such as A ${dk === 'usecase' ? '--' : '->'} B.`);
        }
        if ((st.block || st.inline) && (line || !(w && K[w] && K[w].block))) err(st.line, st.col, `only ${dk === 'state' ? 'a state, a region' : dk === 'usecase' ? 'a subject or a use case' : 'a partition'} has a { } block.`);
      }
    }

    function readElement(st, parent, owner, kind) {
      const E = K[kind];
      const toks = guillemets(st.toks.slice(1));
      let i = 0, name = null, label = null, type = null;
      if (toks[0] && toks[0].t === 'word') {
        name = toks[0].v; i = 1;
        if (!isId(name)) { err(st.line, toks[0].col, W.lang.notName(name)); return; }
        if (K[name] || name === 'note') { err(st.line, toks[0].col, `"${name}" is a word of the language. Use another name.`); return; }
      }
      if (toks[i] && toks[i].t === 'string') { label = toks[i].v; i++; }
      const rest = toks.slice(i), stereo = [];
      for (const x of rest) {
        if (x.t === 'stereo') stereo.push(...stereos(x.v));
        else if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: ${kind} name "Text"`);
      }
      const accepts = kind === 'actor' ? Object.assign({ icon: ['on', 'off'] }, LOOK) : kind === 'action' || kind === 'call' ? Object.assign({ in: 'text', out: 'text' }, LOOK) : LOOK;
      const o = readOptions(st, rest, accepts, ctx, say(kind));
      if (st.label) {
        if (kind === 'state') type = st.label.v; // a submachine: state Pay : PaymentMachine
        else { err(st.line, st.label.col - 2, `${say(kind)} has no " : ". Put its text in quotes: ${kind} ${name || 'a'} "${st.label.v}"`); return; }
      }
      // without a name: in a state machine, initial, final, terminate and the histories are the ones of their block
      // (a line names them by that word); in an activity, there is one initial and one final node without a name
      let id = name;
      if (!id) {
        if (BLOCK_WORDS.includes(kind) && dk === 'state') id = `${scope(parent)}${kind}`;
        else if (kind === 'initial' || kind === 'final') {
          id = kind;
          if (byId.has(id)) { err(st.line, st.col, `there is already an unnamed ${kind} node (line ${byId.get(id).line}). Give this one a name: ${kind} ${kind === 'initial' ? 'start2' : 'done2'}`); return; }
        }
        else if (kind === 'region') id = `${scope(parent)}${kind}${++auto}`;
        else { err(st.line, st.col, `${say(kind)} needs a name, for the lines to use: ${kind} ${{ actor: 'Customer', usecase: 'checkout "Check out"', state: 'Open', subject: 'Shop', partition: 'Customer' }[kind] || (E.pseudo ? 'c1' : 'pay "Pay"')}`); return; }
      }
      if (byId.has(id)) { err(st.line, st.col, `"${id}" is already declared (line ${byId.get(id).line}). Use another name.`); return; }
      // where each element may be
      if (dk === 'usecase' && kind === 'actor' && owner) { err(st.line, st.col, `an actor is outside the subject: it uses the system, it is not part of it. Declare ${id} before or after the block of ${owner.id}.`); return; }
      if (dk === 'activity' && kind === 'partition' && owner && owner.umlKind !== 'partition') { err(st.line, st.col, `a partition is at the top level, or inside another partition, not inside ${an(owner.umlKind)}.`); return; }
      if (kind === 'region' && !(owner && owner.umlKind === 'state')) { err(st.line, st.col, 'a region goes inside a state: state Active { region a { … } region b { … } }'); return; }
      const shown = type ? `${label || name} : ${type}` : label !== null ? label : E.pseudo || kind === 'region' ? '' : name;
      const u = { kind, kws: stereo, name: shown, bold: kind === 'subject' || o.icon === 'off', comps: [], acts: [], points: [], call: !!E.call, deep: !!E.deep, exit: !!E.exit, sub: !!type };
      if (o.in !== undefined || o.out !== undefined) {
        u.ports = [];
        for (const k of ['in', 'out']) {
          if (o[k] === undefined) continue;
          // several pins on one side: in=order,card
          for (const pn of String(o[k]).split(',').map((x) => x.trim())) {
            if (!isId(pn)) { err(st.line, st.col, `${k}=${o[k]}: a pin has a name, for example ${k}=order (several: ${k}=order,card)`); continue; }
            if (u.ports.some((q) => q.name === pn)) { err(st.line, st.col, `${k}=${o[k]}: the pin "${pn}" is named twice. Give each pin its own name.`); continue; }
            u.ports.push({ name: pn, label: pn, line: st.line, dir: k });
          }
        }
      }
      if (kind === 'actor' && o.icon === 'off') u.kws = ['actor'].concat(stereo);
      const look = lookOf(o, ctx);
      const hasInner = !!st.block && st.block.some((s) => !isActs(s));
      const group = !!E.group && (kind !== 'state' || hasInner);
      const el = group
        ? { id, label: shown, look, parent, line: st.line, col: st.col, isGroup: true, kind: E.group, umlKind: kind, uml: u }
        : { id, label: shown, shape: kind === 'actor' && o.icon === 'off' ? 'classifier' : E.shape, look, parent, line: st.line, col: st.col, declared: true, decl: m.nodes.length, umlKind: kind, uml: u };
      // an entry point on the border of its state, where the flow comes in (the first layer); an exit point where it leaves
      if ((kind === 'entrypoint' || kind === 'exitpoint') && owner && owner.umlKind === 'state') el.border = kind === 'entrypoint' ? 'first' : 'last';
      add(el);
      if (kind === 'partition') lanes.push(id);
      if (st.inline && kind === 'state') { // the activities of a state on one line: state Packing { do / pack() }
        for (const part of st.inline.text.split(';').map((x) => x.trim()).filter(Boolean)) {
          if (!part.includes('/')) { err(st.line, st.inline.col, `"${part}": inside the { } of a state on one line, write its activities: state ${id} { entry / start(); do / work() }`); continue; }
          u.acts.push({ text: part, line: st.line });
        }
        return;
      }
      if (st.inline) { err(st.line, st.inline.col, `write the inside of ${say(kind)} on the lines below "{", one per line.`); return; }
      if (!st.block) { if ((E.group && kind !== 'state') || E.block === 'sequence') err(st.line, st.col, E.block === 'sequence' ? `an interaction lists its messages in a block, as a sequence diagram: interaction ${id} "${shown}" { user -> shop : login() }` : `${say(kind)} needs a block: ${kind} ${id} { … }`); if (E.block === 'sequence') el.inner = { body: '', w: 120, h: 60 }; return; }
      if (E.block === 'sequence') { inPlace(el, st, shown); return; }
      if (E.block === 'points') {
        for (const s of st.block) {
          const t = s.toks;
          if (!t[0] || t[0].v !== 'point' || !t[1] || t[1].t !== 'word') { err(s.line, s.col, 'the block of a use case lists its extension points: point payment "after the cart is confirmed"'); continue; }
          u.points.push({ name: t[1].v, text: t[2] && t[2].t === 'string' ? t[2].v : t[1].v, line: s.line });
        }
        u.comps = u.points.length ? [u.points.map((p) => ({ text: p.text }))] : [];
        return;
      }
      readBlock(st.block, group ? id : parent, el);
      if (kind === 'state' && group) {
        const regions = m.groups.filter((g) => g.parent === id && g.umlKind === 'region');
        if (regions.length && m.nodes.concat(m.groups).some((x) => x.parent === id && x.umlKind !== 'region' && x.umlKind !== 'note')) err(st.line, st.col, `${id} has regions: put each of its states inside a region.`);
        u.regions = regions;
      }
    }
    // an interaction written in place: its block is read again as a sequence diagram of its own (at the same lines,
    // so its messages point at this file), drawn, and the picture becomes the box of this step
    function inPlace(el, st, shown) {
      const src = (m.source || '').split('\n');
      const end = st.endLine || st.line;
      const lines = src.slice(0, end - 1).map((l, i) => (i < st.line - 1 ? '' : i === st.line - 1 ? `diagram uml sequence "${String(shown).replace(/"/g, "'")}" frame=on` : l));
      const r = W.run(lines.join('\n'), m.file);
      m.errors.push(...r.errors.filter((d) => d.line > st.line));
      m.warnings.push(...r.warnings.filter((d) => d.line > st.line));
      if (!r.svg) { el.inner = { body: '', w: 120, h: 60 }; return; }
      const body = r.svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<style>[\s\S]*?<\/style>/, '').replace(/<rect width="[\d.]+" height="[\d.]+" fill="[^"]*"\/>/, '');
      el.inner = { body, w: r.width, h: r.height };
    }

    // the lines of a state's block that are its internal activities (entry / x, do / y, event / z)
    function isActs(s) {
      const w = s.toks[0] && s.toks[0].v;
      return !isLine(s) && !s.block && !s.inline && noComment(s.raw).includes('/') && !K[w] && w !== 'note';
    }

    function readNote(st, parent) {
      const t = st.toks;
      let k = 1, id = null;
      if (t[k] && t[k].t === 'word' && t[k + 1] && t[k + 1].t === 'string') { id = t[k].v; k++; }
      if (!t[k] || t[k].t !== 'string') { err(st.line, st.col, 'a note needs its text in quotes: note "Text." on Name'); return; }
      const text = t[k].v; k++;
      let target = null;
      if (t[k] && t[k].t === 'word' && t[k].v === 'on') {
        if (!t[k + 1] || t[k + 1].t !== 'word') { err(st.line, t[k].col, 'say what the note is on: note "…" on Name'); return; }
        target = t[k + 1]; k += 2;
      }
      for (const x of t.slice(k)) if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: note "text" on Name`);
      const o = readOptions(st, t.slice(k), LOOK, ctx, 'a note');
      if (id && byId.has(id)) { err(st.line, t[1].col, `"${id}" is already used. Use another name for the note.`); return; }
      const n = add({ id: id || `note${++noteN}`, label: text, shape: 'note', look: lookOf(o, ctx), parent, line: st.line, col: st.col, declared: true, decl: m.nodes.length, umlKind: 'note' });
      if (target) notes.push({ n, target, st });
    }

    // a -> b [guard] -> c   options   <<stereo>>   : label
    function readLine(st, parent) {
      const toks = guillemets(st.toks);
      const items = [], stereo = [];
      let i = 0, pend = null;
      while (i < toks.length && toks[i].t !== 'option') {
        const t = toks[i];
        if (t.t === 'stereo') { stereo.push(...stereos(t.v)); i++; continue; }
        if (t.t === 'word' && parseOp(t.v)) {
          if (!items.length || items[items.length - 1].op) { err(st.line, t.col, `"${t.v}" needs something on each side: A ${t.v} B`); return; }
          items.push({ op: parseOp(t.v), tok: t, before: pend }); pend = null; i++; continue;
        }
        // a guard after a target: [in stock]
        if (t.t === 'word' && t.v.startsWith('[')) {
          let j = i, g = t.v;
          while (!g.endsWith(']') && toks[j + 1] && toks[j + 1].t === 'word') { j++; g += ' ' + toks[j].v; }
          if (!g.endsWith(']')) { err(st.line, t.col, `the guard "${g}" has no "]". Write: A -> B [condition]`); return; }
          const prev = items[items.length - 1];
          if (!prev || prev.op || items.length < 3) { err(st.line, t.col, 'a guard goes after the target of its line: decision -> ship [in stock]'); return; }
          items[items.length - 2].guard = { v: g, col: t.col };
          i = j + 1; continue;
        }
        const prev = items[items.length - 1];
        if (t.t === 'string') {
          if (dk !== 'usecase') { err(st.line, t.col, `"${t.v}": texts at the ends of a line are for use case diagrams. Put the text after " : ".`); return; }
          if (prev && !prev.op && toks[i + 1] && toks[i + 1].t === 'word' && parseOp(toks[i + 1].v)) { pend = { v: t.v, col: t.col }; i++; continue; }
          if (prev && prev.op) { prev.after = { v: t.v, col: t.col }; i++; continue; }
          err(st.line, t.col, `"${t.v}": a text in quotes goes at an end of a line: A "1" -- "0..*" B`); return;
        }
        if (t.t !== 'word') { err(st.line, t.col, `"${t.v || t.t}" is not expected in a line. Write: A -> B : label`); return; }
        if (prev && !prev.op) { err(st.line, t.col, `two names with no line between them. Write: ${prev.tok.v} -> ${t.v}`); return; }
        items.push({ tok: t }); i++;
      }
      if (items.length < 3 || items[items.length - 1].op) { err(st.line, st.col, 'a line needs something at each end: A -> B'); return; }
      for (const t of toks.slice(i)) {
        if (t.t === 'stereo') stereo.push(...stereos(t.v));
        else if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected after the options. Put the options at the end, and the label after " : ".`);
      }
      const accepts = dk === 'usecase' ? Object.assign({ at: 'text', if: 'text' }, LINE_LOOK) : flowish ? Object.assign({ weight: 'text' }, LINE_LOOK) : LINE_LOOK;
      const o = readOptions(st, toks.slice(i).filter((t) => t.t === 'option'), accepts, ctx, 'a line');
      lines.push({ st, items, stereo, o, parent });
    }

    const pinOf = new Map(); // a name of a line that names a pin (pay.card) -> the pin
    // a name in a line ("initial" and "final" in a state machine: the ones of this block)
    function resolve(tok, st, parent) {
      const v = tok.v;
      if (dk === 'state' && BLOCK_WORDS.includes(v)) {
        const id = `${scope(parent)}${v}`;
        if (!byId.has(id) && (v === 'initial' || v === 'final')) add({ id, label: '', shape: v, look: {}, parent, line: st.line, col: tok.col, declared: true, decl: m.nodes.length, umlKind: v, uml: { kind: v, kws: [], name: '', comps: [], acts: [] } });
        if (!byId.has(id)) { err(st.line, tok.col, `there is no ${v} in ${parent ? `the block of ${parent}` : 'the machine'}. Declare it there first, on a line of its own: ${v}`); return null; }
        return byId.get(id);
      }
      if (byId.has(v)) return byId.get(v);
      // a pin of an action: pay.card
      const dot = v.lastIndexOf('.');
      if (flowish && dot > 0 && byId.has(v.slice(0, dot))) {
        const owner = byId.get(v.slice(0, dot)), pn = v.slice(dot + 1);
        const p = owner.uml && owner.uml.ports && owner.uml.ports.find((q) => q.name === pn);
        if (p) { pinOf.set(tok, p); return owner; }
        const near = W.closest(pn, ((owner.uml && owner.uml.ports) || []).map((q) => q.name));
        err(st.line, tok.col, `${owner.id} has no pin "${pn}".${near ? ` Did you mean ${owner.id}.${near}?` : ` Declare it: action ${owner.id} "…" in=${pn}`}`);
        return null;
      }
      const near = W.closest(v, [...byId.keys()]);
      err(st.line, tok.col, `"${v}" is not declared.${near ? ` Did you mean ${near}?` : ''} Declare it first, for example: ${EXAMPLE[dk]} ${v}`);
      return null;
    }
    const ancestors = (el) => { const out = []; let p = el.parent; while (p) { out.push(p); p = byId.get(p) && byId.get(p).parent; } return out; };
    const kindOf = (el) => el.umlKind;

    function makeEdges(L) {
      const { st, items, stereo, o, parent } = L;
      const refs = items.filter((x) => !x.op).map((x) => resolve(x.tok, st, parent));
      if (refs.some((r) => !r)) return;
      const ops = items.filter((x) => x.op);
      ops.forEach((x, k) => {
        const a = refs[k], b = refs[k + 1], op = x.op, col = x.tok.col;
        const last = k === ops.length - 1;
        const note = kindOf(a) === 'note' || kindOf(b) === 'note';
        if (note) {
          if (!op.dashed || op.left || op.right) { err(st.line, col, `a note is joined with "..": ${a.id} .. ${b.id}`); return; }
          m.edges.push(edgeOf(a, b, op, st, col, { kind: 'anchor', rel: 'anchor' }));
          return;
        }
        if (a.isGroup || b.isGroup) {
          const g = a.isGroup ? a : b;
          if (dk !== 'state' || g.umlKind !== 'state') { err(st.line, col, `${g.id} is ${say(kindOf(g))}: a line joins two ${dk === 'usecase' ? 'actors or use cases' : 'nodes'}, not a group.`); return; }
          // a transition from the border of a composite state to a state inside it, or from inside to its border
        }
        let label = last && st.label ? st.label.v : '';
        if (dk === 'usecase') return useCaseLine(a, b, op, st, col, x, stereo, o, label);
        if (!(op.right === 'arrow' && !op.left && !op.dashed)) { err(st.line, col, `"${op.text}": ${flowish ? 'a flow' : 'a transition'} is an arrow, ->`); return; }
        if (stereo.length) { err(st.line, col, `<<${stereo[0]}>> is not used on ${flowish ? 'flows' : 'transitions'}. Write the text after " : ".`); return; }
        const guard = x.guard ? x.guard.v : '';
        if (flowish) {
          if (guard && label) { err(st.line, col, `write the guard once: ${a.id} -> ${b.id} [${guard.slice(1, -1)}]`); return; }
          label = guard || label;
          if (o.weight !== undefined) {
            if (!/^(\d+|\*)$/.test(o.weight)) { err(st.line, col, `weight=${o.weight}: the weight of a flow is a number of tokens (weight=3) or *.`); return; }
            label = [label, `{weight=${o.weight}}`].filter(Boolean).join(' ');
          }
        } else {
          if (guard) label = [label, guard].filter(Boolean).join(' ');
          if (!transitionOK(a, b, label, st, col)) return;
        }
        const e = edgeOf(a, b, op, st, col, { label, look: lookOf(o, ctx), guard: !!guard || /\[.*\]/.test(label), rel: flowish ? 'flow' : 'transition' });
        if (ancestors(b).includes(a.id)) e.src = borderPoint(a, 'first', st).id;
        else if (ancestors(a).includes(b.id)) e.dst = borderPoint(b, 'last', st).id;
        const pin = (el, dirn) => el.uml && el.uml.ports && el.uml.ports.find((q) => q.dir === dirn);
        const named = (t, dirn) => { const p = pinOf.get(t); if (p && p.dir !== dirn) { err(st.line, t.col, `"${t.v}" is an ${p.dir === 'in' ? 'input' : 'output'} pin: a flow ${dirn === 'in' ? 'comes into an input pin' : 'leaves from an output pin'}.`); return null; } return p; };
        const ta = items.filter((y) => !y.op)[k].tok, tb = items.filter((y) => !y.op)[k + 1].tok;
        const pa = named(ta, 'out'), pb = named(tb, 'in');
        if (pinOf.has(ta) && !pa) return;
        if (pinOf.has(tb) && !pb) return;
        if (pa || pin(a, 'out')) e.srcPort = pa || pin(a, 'out');
        if (pb || pin(b, 'in')) e.dstPort = pb || pin(b, 'in');
        m.edges.push(e);
      });
    }

    // the end of a line on the border of a group (js/layout/place.js moves it there): nothing is drawn
    let borderN = 0;
    function borderPoint(g, at, st) {
      const n = { id: `${g.id}:border${++borderN}`, label: '', shape: 'borderPoint', look: {}, parent: g.id, line: st.line, col: st.col, declared: true, decl: m.nodes.length, border: at, umlKind: 'border', uml: { kind: 'border', kws: [], name: '', comps: [], acts: [] } };
      add(n);
      return n;
    }

    function edgeOf(a, b, op, st, col, more) {
      return Object.assign({
        id: `e${m.edges.length + 1}`, src: a.id, dst: b.id, left: op.left, right: op.right, dashed: op.dashed, op: op.text,
        label: '', srcLabel: '', dstLabel: '', srcLabel2: '', dstLabel2: '', stereo: '', look: {}, weight: 1, kind: 'line', rel: 'line', line: st.line, col,
      }, more);
    }

    // a transition: trigger [guard] / effect
    function transitionOK(a, b, label, st, col) {
      const ka = kindOf(a), kb = kindOf(b);
      const trig = label.replace(/\[.*?\]/g, '').split('/')[0].trim(), hasGuard = /\[.*\]/.test(label);
      if (ka === 'final' || ka === 'terminate') { err(st.line, col, `nothing leaves ${ka === 'final' ? 'a final state' : 'a terminate'}: the region (or the machine) is over.`); return false; }
      if (kb === 'initial') { err(st.line, col, 'nothing comes into an initial state: it is where the region starts.'); return false; }
      if (ka === 'initial' && (trig || hasGuard)) { err(st.line, col, `the line out of an initial state has no trigger and no guard (only an effect: / doThis()). Remove "${label.split('/')[0].trim()}".`); return false; }
      if ((ka === 'fork' || kb === 'join') && (trig || hasGuard)) { err(st.line, col, `the lines out of a fork and into a join have no trigger and no guard. Remove "${label.split('/')[0].trim()}".`); return false; }
      if (label && (label.match(/\[/g) || []).length !== (label.match(/\]/g) || []).length) { err(st.line, col, `"${label}": a guard is closed with "]": trigger [guard] / effect`); return false; }
      return true;
    }

    function useCaseLine(a, b, op, st, col, x, stereo, o, label) {
      const ka = kindOf(a), kb = kindOf(b);
      const heads = [op.left, op.right].filter(Boolean);
      const ext = stereo.includes('extend'), inc = stereo.includes('include');
      if (ext || inc) {
        const k = ext ? 'extend' : 'include';
        if (!op.dashed || heads.length !== 1 || heads[0] !== 'arrow') { err(st.line, col, `«${k}» is a dashed arrow: ${a.id} ..> ${b.id} <<${k}>>`); return; }
        if (ka !== 'usecase' || kb !== 'usecase') { err(st.line, col, `«${k}» joins two use cases, and ${ka !== 'usecase' ? a.id : b.id} is ${say(ka !== 'usecase' ? ka : kb)}.`); return; }
        const [from, to] = op.right === 'arrow' ? [a, b] : [b, a];
        let cond = null;
        if (ext) {
          if (o.at !== undefined && !to.uml.points.some((p) => p.name === o.at)) {
            const near = W.closest(o.at, to.uml.points.map((p) => p.name));
            err(st.line, col, `at=${o.at}: ${to.id} has no extension point "${o.at}".${near ? ` Did you mean at=${near}?` : ''} Declare it: usecase ${to.id} { point ${o.at} "…" }`); return;
          }
          if (o.if !== undefined) cond = `Condition: {${o.if}}${o.at ? `\nextension point: ${to.uml.points.find((p) => p.name === o.at).text}` : ''}`;
        } else if (o.at !== undefined || o.if !== undefined) { err(st.line, col, `at= and if= are for «extend», not «include».`); return; }
        const e = edgeOf(a, b, op, st, col, { label, stereo: stereo.join(', '), look: lookOf(o, ctx), rel: k });
        m.edges.push(e);
        if (cond) { // the condition goes in a note on the line
          const n = add({ id: `${e.id}.condition`, label: cond, shape: 'note', look: {}, parent: a.parent === b.parent ? a.parent : null, line: st.line, col, declared: true, decl: m.nodes.length, umlKind: 'note', onEdge: e.id });
          e.assocClass = n.id;
        }
        return;
      }
      if (o.at !== undefined || o.if !== undefined) { err(st.line, col, 'at= and if= are for «extend» lines.'); return; }
      if (heads.includes('triangle')) {
        if (op.dashed || heads.length > 1) { err(st.line, col, `a generalization is a solid line with one triangle: ${a.id} --|> ${b.id}`); return; }
        if (ka !== kb) { err(st.line, col, `a generalization joins two actors or two use cases, and ${a.id} is ${say(ka)} while ${b.id} is ${say(kb)}.`); return; }
        const e = edgeOf(a, b, op, st, col, { label, look: lookOf(o, ctx), rel: 'generalization' });
        m.edges.push(e);
        if (ka === 'actor') m.hints.push({ kind: 'rank', ids: [{ id: a.id, line: st.line, col }, { id: b.id, line: st.line, col }], line: st.line, col, auto: true }); // actors stay on their side
        return;
      }
      if (op.dashed) {
        if (stereo.length) { m.edges.push(edgeOf(a, b, op, st, col, { label, stereo: stereo.join(', '), look: lookOf(o, ctx), rel: 'dependency' })); return; }
        err(st.line, col, 'a dashed line between use cases is «include» or «extend»: A ..> B <<include>>'); return;
      }
      if (heads.some((h) => h !== 'arrow')) { err(st.line, col, `"${op.text}": an association in a use case diagram is a line (--), or an arrow to show the direction (-->).`); return; }
      if (!((ka === 'actor' && kb === 'usecase') || (ka === 'usecase' && kb === 'actor'))) { err(st.line, col, `an association joins an actor and a use case, and here both are ${ka === kb ? plural(ka) : `${say(ka)} and ${say(kb)}`}. Between use cases use <<include>> or <<extend>>; between actors, --|>.`); return; }
      const ends = [x.before, x.after].map((t) => {
        if (!t) return '';
        const p = multProblem(t.v);
        if (p) { err(st.line, t.col, p); return ''; }
        return t.v;
      });
      m.edges.push(edgeOf(a, b, op, st, col, { label, srcLabel: ends[0], dstLabel: ends[1], stereo: stereo.join(', '), look: lookOf(o, ctx), rel: 'association' }));
    }

    readBlock(statements, null, null);
    for (const L of lines) makeEdges(L);
    for (const { n, target, st } of notes) {
      const t = resolve(target, st, n.parent);
      if (!t) continue;
      if (t.isGroup) { err(st.line, target.col, `a note goes on an element, and "${target.v}" is a group. Pick one inside it.`); continue; }
      m.edges.push({ id: `e${m.edges.length + 1}`, src: n.id, dst: t.id, left: null, right: null, dashed: true, op: '..', label: '', srcLabel: '', dstLabel: '', look: {}, weight: 1, kind: 'anchor', rel: 'anchor', line: st.line, col: target.col });
    }
    // a transition to a composite state is laid out to its initial state, one from it from a state at its end
    const nodesIn = (gid) => m.nodes.filter((n) => n.umlKind !== 'note' && ancestors(n).includes(gid));
    for (const e of m.edges) {
      for (const [end, key] of [[e.dst, 'dstRep'], [e.src, 'srcRep']]) {
        const g = byId.get(end);
        if (!g || !g.isGroup) continue;
        const inner = nodesIn(g.id);
        if (!inner.length) continue;
        if (key === 'dstRep') { e.dstRep = (inner.find((n) => n.umlKind === 'initial') || inner[0]).id; continue; }
        // from: its final state, or the last state that leads nowhere inside, or its last state
        const ids = new Set(inner.map((n) => n.id));
        const states = inner.filter((n) => n.umlKind === 'state');
        const ends = states.filter((n) => !m.edges.some((x) => x.src === n.id && ids.has(x.dst)));
        e.srcRep = (inner.find((n) => n.umlKind === 'final') || ends[ends.length - 1] || states[states.length - 1] || inner[inner.length - 1]).id;
      }
    }
    // the checks that need every line
    const ins = new Map(), outs = new Map();
    for (const e of m.edges) {
      if (e.kind === 'anchor') continue;
      if (!outs.has(e.src)) outs.set(e.src, []); outs.get(e.src).push(e);
      if (!ins.has(e.dst)) ins.set(e.dst, []); ins.get(e.dst).push(e);
    }
    const nIn = (id) => (ins.get(id) || []).length, nOut = (id) => (outs.get(id) || []).length;
    for (const n of m.nodes) {
      const k = n.umlKind, at = (msg) => err(n.line, n.col, msg);
      if (flowish) {
        if (k === 'initial' && nIn(n.id)) at(`the initial node ${n.id} has a line in: it is where the activity starts. Start the line from it instead.`);
        if ((k === 'final' || k === 'flowfinal') && nOut(n.id)) at(`the ${k === 'final' ? 'final' : 'flow final'} node ${n.id} has a line out: it is where ${k === 'final' ? 'the activity ends' : 'a flow ends'}.`);
        if (k === 'decision') {
          if (nIn(n.id) > 1) at(`the decision ${n.id} has ${nIn(n.id)} lines in: a decision has one (to join flows first, use a merge).`);
          const out = outs.get(n.id) || [];
          if (out.some((e) => !/\[.*\]/.test(e.label))) at(`every line out of the decision ${n.id} has a guard: ${n.id} -> target [condition] (or [else]).`);
          if (out.filter((e) => /\[\s*else\s*\]/.test(e.label)).length > 1) at(`the decision ${n.id} has more than one [else].`);
        }
        if (k === 'merge' && nOut(n.id) > 1) at(`the merge ${n.id} has ${nOut(n.id)} lines out: a merge has one (to split, use a decision or a fork).`);
        if (k === 'fork' && nIn(n.id) !== 1) at(`the fork ${n.id} has ${nIn(n.id)} lines in: a fork has one${nIn(n.id) ? ' (to wait for several flows, use a join)' : ''}.`);
        if (k === 'join' && nOut(n.id) !== 1) at(`the join ${n.id} has ${nOut(n.id)} lines out: a join has one${nOut(n.id) ? ' (to split, use a fork)' : ''}.`);
        if (lanes.length && !n.parent && k !== 'note') at(`${n.id} is outside the partitions: put it inside one of them (${lanes.join(', ')}).`);
      }
      if (dk === 'state') {
        if (k === 'fork' && nIn(n.id) !== 1) at(`the fork ${n.id} has ${nIn(n.id)} lines in: a fork has one.`);
        if (k === 'join' && nOut(n.id) !== 1) at(`the join ${n.id} has ${nOut(n.id)} lines out: a join has one.`);
        if (k === 'initial' && nOut(n.id) > 1) at(`the initial state has ${nOut(n.id)} lines out: it has one.`);
      }
    }
    if (dk === 'state') {
      // one initial state, and one history of each kind, in each region
      const per = new Map();
      for (const n of m.nodes) {
        if (!['initial', 'history', 'deephistory'].includes(n.umlKind)) continue;
        const key = `${n.parent || ''}|${n.umlKind}`;
        if (per.has(key)) err(n.line, n.col, `${n.parent ? `${n.parent} already has` : 'the machine already has'} ${an(n.umlKind === 'deephistory' ? 'deep history' : n.umlKind === 'history' ? 'history' : 'initial state')} (line ${per.get(key)}): one per region.`);
        else per.set(key, n.line);
      }
    }
    for (const n of m.nodes) if (n.shape === 'bar') n.uml.branches = Math.max(nIn(n.id), nOut(n.id));
    // a history with no line in is at the top of its block, beside the initial state
    for (const n of m.nodes) {
      if (n.umlKind !== 'history' && n.umlKind !== 'deephistory') continue;
      const start = byId.get(`${scope(n.parent)}initial`);
      if (start && !nIn(n.id) && !nOut(n.id)) m.hints.push({ kind: 'rank', ids: [{ id: start.id, line: n.line, col: n.col }, { id: n.id, line: n.line, col: n.col }], line: n.line, col: n.col, auto: true });
    }
    // the regions of a state are lanes too, and their initial states start on one layer
    for (const g of m.groups) {
      if (g.umlKind !== 'state' || !(g.uml.regions || []).length) continue;
      const starts = g.uml.regions.map((r) => byId.get(`${r.id}.initial`)).filter(Boolean);
      if (starts.length > 1) m.hints.push({ kind: 'rank', ids: starts.map((n) => ({ id: n.id, line: g.line, col: g.col })), line: g.line, col: g.col, auto: true });
      lanes.push(...g.uml.regions.map((r) => r.id));
    }
    const parts = m.groups.filter((g) => g.umlKind === 'partition');
    for (const g of parts) {
      g.uml.lanes = parts.filter((x) => x.parent === g.parent); // the partitions side by side share one size of header
      g.uml.kids = parts.filter((x) => x.parent === g.id).length; // partitions inside: the header runs over them
    }
    {
      // the rows of headers: a partition with none inside spans the rows its neighbors take with theirs
      const level = (g) => { let l = 0, p = g.parent; while (p && parts.some((x) => x.id === p)) { l++; p = parts.find((x) => x.id === p).parent; } return l; };
      const D = Math.max(0, ...parts.map(level)) + 1;
      for (const g of parts) Object.assign(g.uml, { level: level(g), rows: g.uml.kids ? 1 : D - level(g), all: parts });
    }
    // a partition with partitions inside holds its nodes in them
    for (const n of m.nodes) { const p = n.parent && byId.get(n.parent); if (p && p.umlKind === 'partition' && p.uml.kids && n.umlKind !== 'note') err(n.line, n.col, `${n.id} is in ${p.id}, which has partitions inside: put it in one of them (${parts.filter((x) => x.parent === p.id).map((x) => x.id).join(', ')}).`); }
    m.lanes = lanes;
    checkHints(ctx, (id) => byId.has(id) && !byId.get(id).isGroup, () => m.nodes.map((n) => n.id));
    m.styles = ctx.styles;
  }

  for (const k of Object.keys(KINDS)) {
    W.languages[`uml ${k}`] = { build: (st, ctx) => build(k, st, ctx), hashWords: true, diagramOptions: { frame: ['on', 'off'] }, frameName: FRAME[k], words: Object.keys(KINDS[k]).concat(['note', 'style', 'rank', 'place', 'align']) };
  }
})(globalThis.Wombat = globalThis.Wombat || {});
