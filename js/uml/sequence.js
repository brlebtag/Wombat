/* Wombat — UML sequence diagrams (UML 2.5, as uml-diagrams.org draws them): lifelines in columns, in the order of
   the code, and messages in rows, time going down. It has its own layout: the layered engine does not apply. A call
   with a block { } gets an activation bar on the lifeline that is called, for the rows of the block, and "return"
   answers it. Fragments (alt, opt, loop, par…) are frames around the rows they hold. */
(function (W) {
  'use strict';
  const T = W.text;
  const { isId, readOptions, lookOf, readStyle } = W.lang;
  const { noComment, guillemets, stereos, an } = W.uml.util;
  const LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const LINE_LOOK = { style: 'style', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const MSG_OPTS = Object.assign({ delay: 'number' }, LINE_LOOK);
  const ROW = 36; // the height of a row, for a message that takes time (delay=)
  const OPS = { '->': 'sync', '->>': 'async' };
  const FRAGS = ['alt', 'opt', 'loop', 'par', 'break', 'critical', 'neg', 'assert', 'strict', 'seq', 'ignore', 'consider'];
  const GUARDED = ['alt', 'opt', 'loop', 'break', 'critical'];
  const MSG = 12, KW = 12;

  // the text after " : " of a lifeline or an object: its type, then <<keywords>> and options, read as words
  function typeAfter(st, ctx) {
    if (!st.label) return { type: null, toks: [] };
    const { toks } = W.read.lex(st.label.v, st.line, ctx.file, [], { hash: true });
    for (const t of toks) t.col += st.label.col - 1;
    const first = toks[0] && toks[0].t === 'word' ? toks[0].v : '';
    return { type: first, toks: guillemets(toks.slice(first ? 1 : 0)) };
  }
  W.uml.typeAfter = typeAfter;

  // ---- the reader ----
  function build(statements, ctx) {
    const m = ctx.model, err = ctx.error;
    m.uml = 'sequence';
    if (m.dirGiven) err(1, 1, 'a sequence diagram always goes down, in the order of the code: remove direction=.');
    if (m.options.frame !== 'off') m.frame = 'sd'; // UML draws a sequence diagram in its frame
    const parts = new Map();
    let fragN = 0, noteN = 0;
    const isPart = (st) => st.toks[0] && st.toks[0].t === 'word' && (st.toks[0].v === 'actor' || st.toks[0].v === 'lifeline');

    // the lifelines first (they are columns, in the order of the code)
    for (const st of statements) if (isPart(st)) readPart(st, st.toks[0].v);

    function readPart(st, kind) {
      const toks = guillemets(st.toks.slice(1));
      const after = typeAfter(st, ctx); // the type after " : ", and what follows it (<<keywords>>, options)
      let i = 0, name = null, type = after.type, text = null, selector = null, ref = null;
      if (toks[0] && toks[0].t === 'word') {
        if (toks[0].v.startsWith(':')) type = toks[0].v.slice(1);
        else {
          name = toks[0].v;
          // a part chosen among many: engine[2] : Engine (the selector in brackets)
          const sel = /^([^[\]]+)\[([^\]]*)\]$/.exec(name);
          if (sel) { name = sel[1]; selector = sel[2]; if (!selector) { err(st.line, toks[0].col, `write the selector inside the brackets: ${name}[1] : Type`); return; } }
        }
        i = 1;
      }
      if (toks[i] && toks[i].t === 'string') { text = toks[i].v; i++; }
      const stereo = [];
      const rest = toks.slice(i).concat(after.toks);
      for (let j = 0; j < rest.length; j++) {
        const x = rest[j];
        // its inside, drawn in another diagram: lifeline engine : Engine ref EngineStart
        if (x.t === 'word' && x.v === 'ref' && kind === 'lifeline') {
          const nx = rest[j + 1];
          if (!nx || nx.t !== 'word') { err(st.line, x.col, `write the name of the interaction after ref: lifeline ${name || 'x'} : ${type || 'Type'} ref Inside`); return; }
          ref = nx.v; j++; continue;
        }
        if (x.t === 'stereo') stereo.push(...stereos(x.v));
        else if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: ${kind} web : WebShop${kind === 'lifeline' ? ' (a part: lifeline engine[2] : Engine; its inside: … ref EngineStart)' : ''}`);
      }
      const o = readOptions(st, rest, LOOK, ctx, an(kind));
      if (!name && !type) { err(st.line, st.col, `${an(kind)} needs a name, a type or both: ${kind} web : WebShop (or ${kind} :WebShop)`); return; }
      if (name && !isId(name)) { err(st.line, toks[0].col, W.lang.notName(name)); return; }
      if (type !== null && !type) { err(st.line, st.col, `write the type after " : ": ${kind} ${name} : Type`); return; }
      const id = name || `:${type}`;
      if (parts.has(id)) { err(st.line, st.col, `"${id}" is already declared (line ${parts.get(id).line}). Use another name.`); return; }
      if (st.block || st.inline) err(st.line, st.col, `${an(kind)} has no block. The messages go on lines of their own: a -> b : call()`);
      const nm = name && selector !== null ? `${name}[${selector}]` : name;
      const shown = (text !== null ? text : nm ? (type ? `${nm} : ${type}` : nm) : `:${type}`) + (ref ? `\nref ${ref}` : '');
      const g = { id, label: shown, kind: 'uml-lifeline', isGroup: true, look: lookOf(o, ctx), parent: null, line: st.line, col: st.col, umlKind: kind, uml: { kind, kws: stereo, name: shown }, seq: {}, decl: { name: nm, type, kind } };
      m.groups.push(g);
      parts.set(id, g);
    }

    const part = (tok, st, what) => {
      if (parts.has(tok.v)) return parts.get(tok.v);
      const near = W.closest(tok.v, [...parts.keys()]);
      err(st.line, tok.col, `"${tok.v}" is not declared.${near ? ` Did you mean ${near}?` : ''} Declare it at the top: lifeline ${tok.v.replace(/^:/, '')} : Type${what === 'create' ? ' (its head is drawn at the create message)' : ''}`);
      return null;
    };
    const guardOf = (toks, st) => {
      const words = toks.filter((t) => t.t === 'word').map((t) => t.v);
      if (!words.length) return '';
      const g = words.join(' ');
      if (!g.startsWith('[') || !g.endsWith(']')) { err(st.line, toks[0].col, `"${g}": a guard is written in brackets: [condition]`); return ''; }
      return g;
    };

    // the events of a block, in order: messages, returns, destructions, fragments, refs, notes
    function readEvents(list, call, frag, top, piece) {
      const out = [];
      for (let k = 0; k < list.length; k++) {
        const st = list[k], t0 = st.toks[0];
        if (!t0) { err(st.line, st.col, `a line cannot start with " : ". Write the message first: a -> b : ${st.label ? st.label.v : 'call()'}`); continue; }
        const w = t0.t === 'word' ? t0.v : null;
        if (st.elseOf && w !== 'else' && w !== 'and') err(st.line, st.col, '"} …" goes on only with else (in alt) or and (in par). Put "}" on its own line.');
        if (isPart(st)) { if (!top) err(st.line, st.col, 'declare the lifelines at the top, outside the blocks.'); continue; }
        if (w === 'style') { if (!top) err(st.line, st.col, 'declare styles at the top, outside the blocks.'); else readStyle(st, ctx); continue; }
        if (w === 'rank' || w === 'place' || w === 'align') { err(st.line, st.col, `a sequence diagram keeps the order of the code: "${w}" does not apply. Move the lines instead.`); continue; }
        if (w === 'else' || w === 'and') { if (!st.elseOf) err(st.line, st.col, `"${w}" follows the "}" of ${w === 'else' ? 'an alt' : 'a par'}, on the same line: } ${w} {`); continue; }
        if (w === 'note') { const n = readNote(st, frag); if (n) out.push(n); continue; }
        if (w === 'return') {
          if (!call) { err(st.line, st.col, '"return" answers a call: write it in the block of the call, a -> b : get() { … return value }'); continue; }
          if (call.kind !== 'sync') { err(st.line, st.col, `an asynchronous message (->>) has no answer. Use a call (->) to have one: ${call.from.id} -> ${call.to.id} : …`); continue; }
          // in a part of an alt, each part may answer the call with its own return
          const key = piece && piece.call === call ? piece : call;
          if (key.returned || (key !== call && call.returned && !call.byParts)) { err(st.line, st.col, `this call already returns (line ${key.returned || call.returned}): one return per call${key === call ? ' (or one in each part of an alt)' : ''}.`); continue; }
          if (key === call && call.byParts) { err(st.line, st.col, `this call already returns in the parts of the alt (line ${call.byParts}): one return per call.`); continue; }
          if (k < list.length - 1) err(list[k + 1].line, list[k + 1].col, 'the return ends the call: nothing comes after it in the block. Move this line after the "}".');
          if (st.block || st.inline) err(st.line, st.col, 'a return has no block.');
          key.returned = st.line;
          if (key !== call) call.byParts = call.byParts || st.line;
          const value = noComment(st.raw).trim().replace(/^return\b\s*/, '');
          const e = edge(call.to, call.from, st, st.col, value, { dashed: true, right: 'arrow', op: 'return' });
          out.push({ t: 'return', e, call });
          continue;
        }
        if (w === 'destroy') {
          const who = st.toks[1];
          if (!who || who.t !== 'word' || st.toks.length > 2) { err(st.line, st.col, 'write: destroy name (the lifeline that ends here)'); continue; }
          const p = part(who, st);
          if (p) out.push({ t: 'destroy', p, st });
          continue;
        }
        if (w === 'ref') { const r = readRef(st, frag); if (r) out.push(r); continue; }
        if (FRAGS.includes(w)) { const f = readFrag(st, list, k, call, frag); k = f.last; if (f.ok) out.push(f); continue; }
        const msg = readMessage(st, call, frag);
        if (msg) out.push(msg);
      }
      return out;
    }

    function edge(a, b, st, col, label, more) {
      const e = Object.assign({
        id: `e${m.edges.length + 1}`, src: a.id, dst: b.id, left: null, right: 'arrowFilled', dashed: false, op: '->', label, text: label, readDir: 0,
        srcLabel: '', dstLabel: '', stereo: '', look: {}, weight: 1, kind: 'line', rel: 'message', line: st.line, col,
      }, more);
      m.edges.push(e);
      return e;
    }

    // [create] a -> b : text [{ … }]   (a ->> b async; * for a lost or found message)
    function readMessage(st, call, frag) {
      let toks = guillemets(st.toks);
      const create = toks[0].t === 'word' && toks[0].v === 'create';
      if (create) toks = toks.slice(1);
      const [a, op, b] = toks;
      if (a && b && a.t === 'word' && b.t === 'word' && op && OPS[op.v] && (a.v === '[' || b.v === ']')) return readGate(st, toks, call, frag);
      if (!a || !op || !b || op.t !== 'word' || !OPS[op.v] || a.t !== 'word' || b.t !== 'word') {
        const bad = toks.find((t) => t.t === 'word' && /^[-.<>|*ox+=]{2,}$/.test(t.v));
        if (bad) err(st.line, bad.col, `"${bad.v}" is not a message of a sequence diagram. Write a -> b : call() (a call, it waits), a ->> b : signal (it does not wait), and "return value" in the block of a call.`);
        else {
          const near = W.closest(toks[0].v || '', FRAGS.concat(['actor', 'lifeline', 'return', 'destroy', 'create', 'ref', 'note']));
          err(st.line, st.col, `"${toks[0].v || toks[0].t}" does not start a statement.${near ? ` Did you mean ${near}?` : ''} In a sequence diagram, write: lifeline, actor, a message (a -> b : call()), return, create, destroy, a fragment (alt, opt, loop, par…), ref or note.`);
        }
        return null;
      }
      const stereo = [];
      for (const x of toks.slice(3)) {
        if (x.t === 'stereo') stereo.push(...stereos(x.v));
        else if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Put the text of the message after " : ": ${a.v} ${op.v} ${b.v} : text`);
      }
      const o = readOptions(st, toks.slice(3), MSG_OPTS, ctx, 'a message');
      const lost = b.v === '*', found = a.v === '*';
      if (lost && found) { err(st.line, op.col, 'a message goes from a lifeline, or to one: "* ->> *" has neither.'); return null; }
      if ((lost || found) && (create || st.block)) { err(st.line, op.col, `a ${lost ? 'lost' : 'found'} message has no ${create ? 'create' : 'block'}.`); return null; }
      const A = found ? null : part(a, st), B = lost ? null : part(b, st, create ? 'create' : '');
      if ((!found && !A) || (!lost && !B)) return null;
      if (create && A === B) { err(st.line, op.col, 'a lifeline does not create itself.'); return null; }
      const kind = OPS[op.v];
      const label = st.label ? st.label.v : '';
      const from = A || B, to = B || A;
      const e = edge(from, to, st, op.col, label, { op: op.v, right: kind === 'sync' && !create ? 'arrowFilled' : 'arrow', dashed: create, stereo: stereo.join(', '), look: lookOf(o, ctx) });
      e.text = [e.stereo ? `«${e.stereo}»` : '', label].filter(Boolean).join(' ');
      const ev = { t: 'msg', kind, from, to, create, lost, found, e, st, frag };
      if (o.delay !== undefined) {
        const bad = create ? 'a create' : lost || found ? `a ${lost ? 'lost' : 'found'} message` : A === B ? 'a message to itself' : st.block ? 'a call with a block' : null;
        if (bad) err(st.line, st.col, `delay= is for a message between two lifelines that arrives later; ${bad} cannot take time. Remove delay=.`);
        else if (!(o.delay >= 1 && o.delay <= 20 && Number.isInteger(o.delay))) err(st.line, st.col, `delay=${o.delay}: the rows the message takes, a whole number from 1 to 20.`);
        else ev.delay = o.delay;
      }
      if (st.inline) err(st.line, st.inline.col, 'write the messages of the block on the lines below "{", one per line.');
      if (st.block) ev.block = readEvents(st.block, ev, frag);
      return ev;
    }

    // a gate, a message from outside the frame or out of it: [ -> a : start()   a ->> ] : done
    function readGate(st, toks, call, frag) {
      const [a, op, b] = toks;
      if (a.v === '[' && b.v === ']') { err(st.line, op.col, 'a message goes from a lifeline, or to one: "[ -> ]" has neither.'); return null; }
      if (m.frame !== 'sd') { err(st.line, (a.v === '[' ? a : b).col, 'a gate is on the frame of the diagram, and this one has frame=off. Remove frame=off, or send the message to a lifeline.'); return null; }
      const into = a.v === '[';
      for (const x of toks.slice(3)) if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: ${into ? '[ -> a : start()' : 'a ->> ] : done'}`);
      const o = readOptions(st, toks.slice(3), LINE_LOOK, ctx, 'a message');
      const p = part(into ? b : a, st);
      if (!p) return null;
      if (!into && st.block) { err(st.line, op.col, 'a message out of the frame has no block: its answer comes from outside.'); return null; }
      const kind = OPS[op.v], label = st.label ? st.label.v : '';
      const e = edge(p, p, st, op.col, label, { op: op.v, right: kind === 'sync' ? 'arrowFilled' : 'arrow', look: lookOf(o, ctx) });
      const ev = { t: 'msg', kind, from: p, to: p, gate: into ? 'in' : 'out', e, st, frag };
      if (st.inline) err(st.line, st.inline.col, 'write the messages of the block on the lines below "{", one per line.');
      if (st.block) ev.block = readEvents(st.block, ev, frag);
      return ev;
    }

    // alt [g] { … } else [g] { … }   loop 1..3 [g] { … }   par { … } and { … }   ignore m1, m2 { … }
    function readFrag(st, list, k, call, parent) {
      const op = st.toks[0].v;
      const rest = st.toks.slice(1);
      let min = null, max = null, names = null, i = 0;
      if (op === 'loop' && rest[0] && rest[0].t === 'word' && /^\d/.test(rest[0].v)) {
        const mm = /^(\d+)(?:\.\.(\d+|\*))?$/.exec(rest[0].v);
        if (!mm) err(st.line, rest[0].col, `"${rest[0].v}": the times of a loop are a number, or min..max: loop 1..3 [condition]`);
        else {
          min = Number(mm[1]); max = mm[2] === undefined ? min : mm[2] === '*' ? '*' : Number(mm[2]);
          if (max !== '*' && min > max) err(st.line, rest[0].col, `the loop runs at least ${min} times and at most ${max}: the minimum is above the maximum.`);
        }
        i = 1;
      }
      if (op === 'ignore' || op === 'consider') {
        const ws = rest.filter((t) => t.t === 'word').map((t) => t.v.replace(/,$/, '')).filter(Boolean);
        if (!ws.length) err(st.line, st.col, `${op} lists the messages: ${op} m1, m2 { … }`);
        names = ws; i = rest.length;
      }
      const guard = guardOf(rest.slice(i), st);
      if (guard && !GUARDED.includes(op)) err(st.line, st.col, `${an(op)} fragment has no guard. Guards are for ${GUARDED.join(', ')}.`);
      const g = { id: `frag${++fragN}`, label: op, kind: 'uml-fragment', isGroup: true, overlay: true, look: {}, parent: parent ? parent.id : null, line: st.line, col: st.col, umlKind: op, uml: { kind: op }, seq: {} };
      m.groups.push(g);
      const f = { t: 'frag', op, g, min, max, names, operands: [], last: k, ok: true };
      if (!st.block) { err(st.line, st.col, `${an(op)} needs a block: ${op}${GUARDED.includes(op) ? ' [condition]' : ''} { … }`); f.ok = false; return f; }
      const own = () => (op === 'alt' && call ? { call } : undefined); // the parts of an alt each keep their own return
      let first = own();
      f.operands.push({ guard, events: readEvents(st.block, call, g, false, first), line: st.line });
      let j = k;
      while (list[j + 1] && list[j + 1].elseOf === list[j] && list[j + 1].toks[0] && ['else', 'and'].includes(list[j + 1].toks[0].v)) {
        const nx = list[j + 1], w2 = nx.toks[0].v;
        if (w2 === 'else' && op !== 'alt') err(nx.line, nx.col, `"else" is for alt.${op === 'par' ? ' In par, write: } and {' : ` Start another fragment after the "}" of this ${op}.`}`);
        if (w2 === 'and' && op !== 'par') err(nx.line, nx.col, `"and" is for par.${op === 'alt' ? ' In alt, write: } else [condition] {' : ''}`);
        const gd = guardOf(nx.toks.slice(1), nx);
        if (!nx.block) err(nx.line, nx.col, `write the block of this ${w2}: } ${w2} { …`);
        first = own();
        f.operands.push({ guard: gd, events: readEvents(nx.block || [], call, g, false, first), line: nx.line });
        j++;
      }
      f.last = j;
      if (f.operands.every((p) => !p.events.length)) { err(st.line, st.col, `this ${op} holds no message. Put messages in its block, or remove it.`); f.ok = false; }
      return f;
    }

    // ref Login(customer) [over=a,b]
    function readRef(st, frag) {
      const toks = st.toks.slice(1);
      const text = toks.filter((t) => t.t === 'word' || t.t === 'string').map((t) => t.v).join(' ');
      if (!text) { err(st.line, st.col, 'a ref names the interaction it refers to: ref Login(customer)'); return null; }
      const o = readOptions(st, toks, { over: 'text' }, ctx, 'a ref');
      const args = (/\(([^)]*)\)/.exec(text) || [, ''])[1].split(',').map((s) => s.trim()).filter((s) => parts.has(s));
      let over = args;
      if (o.over !== undefined) {
        over = [];
        for (const v of o.over.split(',').map((s) => s.trim()).filter(Boolean)) { if (parts.has(v)) over.push(v); else err(st.line, st.col, `over=${o.over}: "${v}" is not a lifeline.`); }
        for (const a of args) if (!over.includes(a)) err(st.line, st.col, `the ref uses ${a}, so it covers its lifeline: over=${over.concat(a).join(',')}`);
      }
      if (!over.length) { err(st.line, st.col, `say which lifelines the ref covers: ref ${text} over=${[...parts.keys()].slice(0, 2).join(',')}`); return null; }
      if (st.block || st.inline) err(st.line, st.col, 'a ref has no block.');
      const g = { id: `frag${++fragN}`, label: text, kind: 'uml-fragment', isGroup: true, overlay: true, look: {}, parent: frag ? frag.id : null, line: st.line, col: st.col, umlKind: 'ref', uml: { kind: 'ref' }, seq: {} };
      m.groups.push(g);
      return { t: 'ref', g, over: over.map((v) => parts.get(v)), text };
    }

    // note "text" on a
    function readNote(st, frag) {
      const t = st.toks;
      if (!t[1] || t[1].t !== 'string' || !t[2] || t[2].v !== 'on' || !t[3] || t[3].t !== 'word' || t.length > 4) { err(st.line, st.col, 'write: note "Text." on name (the note goes beside the lifeline, at this row)'); return null; }
      const p = part(t[3], st);
      if (!p) return null;
      const n = { id: `note${++noteN}`, label: t[1].v, shape: 'note', look: {}, parent: frag ? frag.id : null, line: st.line, col: st.col, declared: true, decl: m.nodes.length, umlKind: 'note' };
      m.nodes.push(n);
      return { t: 'note', n, p };
    }

    const events = readEvents(statements, null, null, true);
    if (!parts.size) err(1, 1, 'a sequence diagram needs lifelines: lifeline web : WebShop');
    // the order of time: nothing before a create, nothing after a destroy
    const created = new Map(), destroyed = new Map(), used = new Map();
    const walk = (list) => {
      for (const ev of list) {
        const touch = (p, line) => {
          if (!p) return;
          if (destroyed.has(p.id)) err(line, 1, `${p.id} was destroyed (line ${destroyed.get(p.id)}): nothing happens on its lifeline after that.`);
          if (!used.has(p.id)) used.set(p.id, line);
        };
        if (ev.t === 'msg') {
          touch(ev.lost || ev.gate === 'out' ? ev.from : ev.found || ev.gate === 'in' ? null : ev.from, ev.st.line);
          if (ev.create) {
            if (created.has(ev.to.id)) err(ev.st.line, ev.e.col, `${ev.to.id} is already created (line ${created.get(ev.to.id)}).`);
            else if (used.has(ev.to.id)) err(ev.st.line, ev.e.col, `${ev.to.id} is used at line ${used.get(ev.to.id)}, before it is created here. Move the create up.`);
            created.set(ev.to.id, ev.st.line);
            used.set(ev.to.id, ev.st.line);
          } else touch(ev.lost || ev.gate === 'out' ? null : ev.to, ev.st.line);
          if (ev.block) walk(ev.block);
        } else if (ev.t === 'return') touch(ev.call.from, ev.e.line);
        else if (ev.t === 'destroy') { touch(ev.p, ev.st.line); destroyed.set(ev.p.id, ev.st.line); }
        else if (ev.t === 'frag') for (const o of ev.operands) walk(o.events);
        else if (ev.t === 'ref') for (const p of ev.over) touch(p, ev.g.line);
        else if (ev.t === 'note') touch(ev.p, ev.n.line);
      }
    };
    walk(events);
    for (const g of parts.values()) g.seq.created = created.has(g.id);
    m.seq = { events, parts: [...parts.values()] };
    m.styles = ctx.styles;
  }

  // ---- the layout: columns, then rows ----
  function headOf(g) {
    const look = g.look || {};
    const lines = [];
    if (g.uml.kws.length) lines.push({ t: `«${g.uml.kws.join(', ')}»`, size: KW });
    for (const l of String(g.label).split('\n')) lines.push({ t: l, size: look.size || T.SIZE, bold: look.bold, italic: look.italic });
    let w = 0, h = 0;
    for (const l of lines) { l.h = T.lineHeight(l.size); w = Math.max(w, T.width(l.t, l)); h += l.h; }
    w = Math.ceil(w);
    return g.umlKind === 'actor' ? { lines, w: Math.max(44, w + 8), h: 50 + h, th: h } : { lines, w: Math.max(64, w + 24), h: h + 16, th: h };
  }
  const labelSize = (e) => {
    if (!e.text) return { w: 0, h: 0 };
    const size = (e.look && e.look.size) || MSG;
    const lines = e.text.split('\n');
    return { w: Math.ceil(Math.max(...lines.map((l) => T.width(l, { size, bold: e.look && e.look.bold, italic: e.look && e.look.italic })))) + 4, h: lines.length * T.lineHeight(size) - 2 };
  };
  const noteSize = (n) => { const b = W.draw.sizeOf(n); n.box = b; return b; };
  const tagOf = (f) => {
    if (f.op === 'loop' && f.min !== null) return f.max === f.min ? `loop(${f.min})` : `loop(${f.min},${f.max})`;
    if (f.names) return `${f.op} {${f.names.join(', ')}}`;
    return f.op;
  };

  function placeSeq(model) {
    const P = model.seq.parts, ix = new Map(P.map((g, i) => [g.id, i]));
    const heads = P.map(headOf);
    const H = Math.max(0, ...heads.map((h) => h.h));
    const n = P.length;
    // what each column needs: room for the texts of the messages between two columns, and to its right
    const need = new Map(), right = new Array(n).fill(0);
    const needs = (i, j, w) => { const [a, b] = i < j ? [i, j] : [j, i]; const k = `${a}|${b}`; need.set(k, Math.max(need.get(k) || 0, w)); };
    const tagW = (f) => Math.ceil(T.width(tagOf(f), { size: MSG, bold: true })) + 14;
    // the first column a fragment touches, and how many fragments it holds there (their tags go left of it)
    const colsOf = (list, out) => {
      for (const ev of list) {
        if (ev.t === 'msg' || ev.t === 'return') { out.push(ix.get(ev.e.src), ix.get(ev.e.dst)); if (ev.block) colsOf(ev.block, out); }
        else if (ev.t === 'note' || ev.t === 'destroy') out.push(ix.get(ev.p.id));
        else if (ev.t === 'ref') out.push(...ev.over.map((p) => ix.get(p.id)));
        else if (ev.t === 'frag') for (const o of ev.operands) colsOf(o.events, out);
      }
      return out;
    };
    const tagRoom = (f) => { // the width left of the first column: this tag, or a nested one with its frame
      let w = tagW(f) + 12;
      const first = Math.min(...colsOf(f.operands.flatMap((o) => o.events), []));
      const inner = (list) => { for (const ev of list) { if (ev.t === 'frag' && Math.min(...colsOf(ev.operands.flatMap((o) => o.events), [])) === first) w = Math.max(w, tagRoom(ev) + 12); if (ev.t === 'msg' && ev.block) inner(ev.block); if (ev.t === 'frag') {} } };
      for (const o of f.operands) inner(o.events);
      return w;
    };
    let lead0 = 0; // room left of the first lifeline, for a gate into it
    const scan = (list) => {
      for (const ev of list) {
        if (ev.t === 'msg' || ev.t === 'return') {
          const L = labelSize(ev.e), a = ix.get(ev.e.src), b = ix.get(ev.e.dst);
          if (ev.gate === 'out') right[a] = Math.max(right[a], Math.max(84, L.w + 24));
          else if (ev.gate === 'in') { if (a === 0) lead0 = Math.max(lead0, L.w + 24); else needs(0, a, L.w + 34); }
          else if (ev.lost || ev.found) right[a] = Math.max(right[a], Math.max(84, L.w + 24));
          else if (a === b) right[a] = Math.max(right[a], 44 + L.w + 10);
          else needs(a, b, L.w + 34);
          if (ev.create) needs(a, b, L.w + 34 + heads[b].w / 2);
          if (ev.block) scan(ev.block);
        } else if (ev.t === 'note') right[ix.get(ev.p.id)] = Math.max(right[ix.get(ev.p.id)], noteSize(ev.n).w + 30);
        else if (ev.t === 'frag') {
          const first = Math.min(...colsOf(ev.operands.flatMap((o) => o.events), []));
          if (first > 0) right[first - 1] = Math.max(right[first - 1], tagRoom(ev) + 20);
          for (const o of ev.operands) scan(o.events);
        }
        else if (ev.t === 'ref') {
          const is = ev.over.map((p) => ix.get(p.id)), lo = Math.min(...is), hi = Math.max(...is);
          const w = T.width(ev.text, { size: T.SIZE }) + 40;
          if (lo === hi) right[lo] = Math.max(right[lo], w / 2 + 12); else needs(lo, hi, w - 40);
          if (lo > 0) right[lo - 1] = Math.max(right[lo - 1], Math.ceil(T.width('ref', { size: MSG, bold: true })) + 34); // its tag
        }
      }
    };
    scan(model.seq.events);
    const x = new Array(n).fill(0);
    for (let j = 0; j < n; j++) {
      if (!j) { x[0] = heads[0].w / 2; continue; }
      let v = x[j - 1] + heads[j - 1].w / 2 + heads[j].w / 2 + 28;
      v = Math.max(v, x[j - 1] + right[j - 1]);
      for (let i = 0; i < j; i++) { const w = need.get(`${i}|${j}`); if (w) v = Math.max(v, x[i] + w); }
      x[j] = Math.round(v);
    }

    // the rows
    const R = { nodes: {}, clusters: {}, edges: {}, ends: [], ports: [], marks: [], warnings: [] };
    const D = W.draw;
    const acts = P.map(() => []); // the open activations of each lifeline
    const life = P.map((g, i) => ({ x: x[i], headTop: 0, headH: H, headW: heads[i].w, head: heads[i], acts: [], end: null }));
    const open = []; // the fragments being drawn: their x extents, and the first column they touch
    const extend = (x0, x1) => { for (const f of open) { f.lo = Math.min(f.lo, x0); f.hi = Math.max(f.hi, x1); } };
    const touch = (...is) => { for (const f of open) for (const i of is) { f.first = Math.min(f.first, i); extend(x[i] - 16, x[i] + 16); } };
    const edgeX = (i, side) => { const s = acts[i]; if (!s.length) return x[i]; const lv = s.length - 1; return x[i] + lv * 5 + side * 5; };
    let y = H + 22, later = 0;
    const label = (e, x0, x1, yA) => {
      const L = labelSize(e);
      if (!L.w) return null;
      return { x: Math.round((x0 + x1) / 2 - L.w / 2), y: Math.round(yA - 5 - L.h), w: L.w, h: L.h };
    };
    const put = (e, pts, lab, loop) => {
      R.edges[e.id] = { points: pts.map(([a, b]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10]), label: lab, loop: !!loop };
      const xs = pts.map((p) => p[0]).concat(lab ? [lab.x, lab.x + lab.w] : []);
      extend(Math.min(...xs), Math.max(...xs));
    };
    const dot = (cx, cy) => R.marks.push(`<circle cx="${D.f1(cx)}" cy="${D.f1(cy)}" r="4.5" fill="${D.COLORS.ink}"/>`);
    function rows(list) {
      for (const ev of list) {
        if (ev.t === 'msg') {
          const e = ev.e, a = ix.get(e.src), b = ix.get(e.dst), L = labelSize(e);
          touch(a, b);
          const yA = y + (L.h ? L.h + 7 : 8);
          if (ev.gate) { // from the frame (its left side) or to it (its right side): js/render/svg.js puts the end on the frame
            const i = a, x0 = ev.gate === 'out' ? edgeX(i, 1) : x[0] - heads[0].w / 2 - 20 - lead0, x1 = ev.gate === 'out' ? x[n - 1] + Math.max(heads[n - 1].w / 2, right[n - 1]) + 20 : edgeX(i, -1);
            if (ev.block) acts[i].push({ y0: yA });
            const lab = L.w ? (ev.gate === 'out' ? { x: Math.round(x0 + 10), y: Math.round(yA - 5 - L.h), w: L.w, h: L.h } : { x: Math.round(x1 - 10 - L.w), y: Math.round(yA - 5 - L.h), w: L.w, h: L.h }) : null;
            put(e, [[x0, yA], [x1, yA]], lab);
            R.edges[e.id].gate = ev.gate === 'in' ? 'left' : 'right';
            y = yA + 14;
          } else if (ev.lost || ev.found) {
            const i = a, x0 = ev.lost ? edgeX(i, 1) : x[i] - 74, x1 = ev.lost ? x[i] + 74 : edgeX(i, -1);
            put(e, [[x0, yA], [x1, yA]], label(e, x0, x1, yA));
            dot(ev.lost ? x1 + 4 : x0 - 4, yA);
            extend(x0 - 10, x1 + 10);
            y = yA + 16;
          } else if (a === b) { // to itself: a small loop on the right
            const x0 = edgeX(a, 1);
            if (ev.block) acts[a].push({ y0: yA + 18 });
            const x1 = ev.block ? edgeX(a, 1) : x0;
            const lab = L.w ? { x: Math.round(x0 + 38), y: Math.round(yA + 9 - L.h / 2), w: L.w, h: L.h } : null;
            put(e, [[x0, yA], [x0 + 30, yA], [x0 + 30, yA + 18], [x1, yA + 18]], lab, true);
            y = yA + 18 + 14;
          } else {
            const side = x[b] > x[a] ? 1 : -1;
            const x0 = edgeX(a, side);
            let x1;
            if (ev.create) {
              const lf = life[b];
              lf.headTop = Math.round(yA - H / 2);
              x1 = x[b] - side * lf.headW / 2;
              extend(x[b] - lf.headW / 2, x[b] + lf.headW / 2);
            }
            if (ev.block) acts[b].push({ y0: yA });
            if (!ev.create) x1 = edgeX(b, -side);
            // a message that takes time arrives some rows lower; the rows in between hold other messages
            const yB = ev.delay ? yA + ev.delay * ROW : yA;
            const near = ev.delay && L.w ? { x: Math.round(side > 0 ? x0 + 8 : x0 - 8 - L.w), y: Math.round(yA - 5 - L.h), w: L.w, h: L.h } : null; // the text of a slanted line: above its start
            put(e, [[x0, yA], [x1, yB]], near || label(e, x0, x1, yA));
            if (ev.delay) { later = Math.max(later, yB + 14); e.slanted = true; }
            y = ev.create ? yA + H / 2 + 14 : yA + 14;
          }
          if (ev.block) {
            const i = ev.gate ? a : b, act = acts[i][acts[i].length - 1];
            const before = y;
            rows(ev.block);
            const y1 = ev.returnY !== undefined ? ev.returnY : Math.max(y - 6, act.y0 + 20);
            if (y === before) y = y1 + 6;
            life[i].acts.push({ y0: act.y0, y1, level: acts[i].length - 1 });
            extend(x[i] + (acts[i].length - 1) * 5 - 6, x[i] + (acts[i].length - 1) * 5 + 6);
            acts[i].pop();
            y += 6;
          }
        } else if (ev.t === 'return') {
          const e = ev.e, a = ix.get(e.dst), b = ix.get(e.src), L = labelSize(e);
          touch(a, b);
          const yA = y + (L.h ? L.h + 7 : 8);
          if (ev.call.gate === 'in') { // the answer of a call from outside goes back to the frame
            const x0 = edgeX(b, -1), x1 = x[0] - heads[0].w / 2 - 20 - lead0;
            put(e, [[x0, yA], [x1, yA]], L.w ? { x: Math.round(x0 - 10 - L.w), y: Math.round(yA - 5 - L.h), w: L.w, h: L.h } : null);
            R.edges[e.id].gate = 'left';
          } else {
            const side = x[a] > x[b] ? 1 : -1;
            const x0 = edgeX(b, side), x1 = edgeX(a, -side);
            put(e, [[x0, yA], [x1, yA]], label(e, x0, x1, yA));
          }
          ev.call.returnY = yA;
          y = yA + 8;
        } else if (ev.t === 'destroy') {
          const i = ix.get(ev.p.id);
          touch(i);
          life[i].end = y + 10;
          extend(x[i] - 10, x[i] + 10);
          y += 26;
        } else if (ev.t === 'note') {
          const i = ix.get(ev.p.id), b = ev.n.box || noteSize(ev.n);
          touch(i);
          const nb = { x: Math.round(edgeX(i, 1) + 10), y: Math.round(y + 4), w: b.w, h: b.h };
          R.nodes[ev.n.id] = nb;
          extend(nb.x, nb.x + nb.w);
          y = nb.y + nb.h + 10;
        } else if (ev.t === 'ref') {
          const is = ev.over.map((p) => ix.get(p.id)), lo = Math.min(...is), hi = Math.max(...is);
          touch(lo, hi);
          const tw = T.width(ev.text, { size: T.SIZE }) + 40;
          let x0 = x[lo] - 11 - Math.ceil(T.width('ref', { size: MSG, bold: true })) - 14, x1 = x[hi] + 30; // the tag left of the first lifeline
          if (x1 - x0 < tw) { const c = (x0 + x1) / 2; x0 = c - tw / 2; x1 = c + tw / 2; }
          const b = { x: Math.round(x0), y: Math.round(y + 6), w: Math.round(x1 - x0), h: 40 };
          R.clusters[ev.g.id] = b;
          ev.g.seq = { ref: ev.text };
          extend(b.x, b.x + b.w);
          y = b.y + b.h + 10;
        } else if (ev.t === 'frag') {
          const f = { lo: Infinity, hi: -Infinity, first: Infinity };
          const top = y + 6;
          open.push(f);
          y = top + 26;
          const dividers = [];
          ev.operands.forEach((o, k) => {
            if (k) { y += 4; dividers.push({ y, guard: o.guard }); y += o.guard ? 22 : 8; }
            rows(o.events);
          });
          y = Math.max(y, later); // a message that takes time ends inside its fragment
          open.pop();
          const bottom = y + 6;
          const lead = x[f.first], gx = lead + 16; // the guards start right of the first lifeline
          let lo = Math.min(f.lo - 12, lead - 11 - tagW(ev)), hi = f.hi + 12;
          for (const o of ev.operands) if (o.guard) hi = Math.max(hi, gx + T.width(o.guard, { size: MSG }) + 12);
          const b = { x: Math.round(lo), y: Math.round(top), w: Math.round(hi - lo), h: Math.round(bottom - top) };
          R.clusters[ev.g.id] = b;
          ev.g.seq = { tag: tagOf(ev), guard: ev.operands[0].guard, gx: Math.round(gx), dividers };
          extend(b.x, b.x + b.w);
          y = bottom + 10;
        }
      }
    }
    rows(model.seq.events);
    y = Math.max(y, later);
    const bottom = y + 10;
    P.forEach((g, i) => {
      const lf = life[i];
      lf.bottom = lf.end !== null ? lf.end : bottom;
      g.seq = Object.assign(g.seq, lf);
      R.clusters[g.id] = { x: Math.round(x[i] - lf.headW / 2), y: lf.headTop, w: lf.headW, h: H };
    });
    // the bounds of everything
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const add = (b) => { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); };
    for (const b of Object.values(R.clusters)) add(b);
    for (const b of Object.values(R.nodes)) add(b);
    for (const r of Object.values(R.edges)) { for (const [a, c] of r.points) add({ x: a - 6, y: c, w: 12, h: 0 }); if (r.label) add(r.label); }
    add({ x: x0, y: 0, w: 0, h: bottom });
    R.bounds = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    return R;
  }

  // ---- drawing: a lifeline (its head, its dashed line, its activations, its X) and a fragment ----
  W.groupKinds = W.groupKinds || {};
  W.groupKinds['uml-lifeline'] = {
    draw(g, b) {
      const D = W.draw, { f1, text } = D, p = D.paint(g.look || {});
      const s = g.seq, cx = s.x, top = s.headTop, Hd = s.head;
      let out = '';
      if (g.umlKind === 'actor') {
        out += `<circle cx="${f1(cx)}" cy="${f1(top + 8)}" r="7" fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.line}"/>` +
          `<path d="M${f1(cx)},${f1(top + 15)} V${f1(top + 31)} M${f1(cx - 13)},${f1(top + 21)} H${f1(cx + 13)} M${f1(cx - 11)},${f1(top + 44)} L${f1(cx)},${f1(top + 31)} L${f1(cx + 11)},${f1(top + 44)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>`;
        let yy = top + 48;
        for (const l of Hd.lines) { out += text(cx, yy + l.h / 2 + l.size * 0.35, l.t, { anchor: 'middle', size: l.size, bold: l.bold, italic: l.italic, fill: p.text }); yy += l.h; }
      } else {
        out += `<rect x="${f1(cx - s.headW / 2)}" y="${f1(top)}" width="${f1(s.headW)}" height="${f1(s.headH)}" fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.line}"/>`;
        let yy = top + (s.headH - Hd.th) / 2;
        for (const l of Hd.lines) { out += text(cx, yy + l.h / 2 + l.size * 0.35, l.t, { anchor: 'middle', size: l.size, bold: l.bold, italic: l.italic, fill: p.text }); yy += l.h; }
      }
      out += `<path d="M${f1(cx)},${f1(top + s.headH)} V${f1(s.bottom)}" fill="none" stroke="${p.stroke}" stroke-width="1" stroke-dasharray="6 4"/>`;
      for (const a of s.acts.slice().sort((u, v) => u.level - v.level)) out += `<rect x="${f1(cx + a.level * 5 - 5)}" y="${f1(a.y0)}" width="10" height="${f1(a.y1 - a.y0)}" fill="${D.COLORS.fill}" stroke="${p.stroke}" stroke-width="1.2"/>`;
      if (s.end !== null) out += `<path d="M${f1(cx - 9)},${f1(s.end - 9)} L${f1(cx + 9)},${f1(s.end + 9)} M${f1(cx + 9)},${f1(s.end - 9)} L${f1(cx - 9)},${f1(s.end + 9)}" fill="none" stroke="${p.stroke}" stroke-width="1.8"/>`;
      return out;
    },
  };
  W.groupKinds['uml-fragment'] = {
    draw(g, b) {
      const D = W.draw, { f1, text, COLORS } = D, s = g.seq, ink = COLORS.ink;
      const tag = s.ref ? 'ref' : s.tag;
      const tw = Math.ceil(T.width(tag, { size: MSG, bold: true })) + 14;
      let out = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" fill="none" stroke="${ink}" stroke-width="1.2"/>`;
      out += `<path d="M${f1(b.x)},${f1(b.y)} H${f1(b.x + tw)} V${f1(b.y + 13)} L${f1(b.x + tw - 6)},${f1(b.y + 19)} H${f1(b.x)} Z" fill="${COLORS.fill}" stroke="${ink}" stroke-width="1.2"/>`;
      out += text(b.x + 6, b.y + 14, tag, { size: MSG, bold: true, fill: COLORS.text });
      if (s.ref) return out + text(b.x + b.w / 2, b.y + b.h / 2 + 9, s.ref, { anchor: 'middle', fill: COLORS.text });
      if (s.guard) out += text(s.gx, b.y + 14, s.guard, { size: MSG, fill: COLORS.text });
      for (const d of s.dividers) {
        out += `<path d="M${f1(b.x)},${f1(d.y)} H${f1(b.x + b.w)}" fill="none" stroke="${ink}" stroke-width="1" stroke-dasharray="6 4"/>`;
        if (d.guard) out += text(s.gx, d.y + 15, d.guard, { size: MSG, fill: COLORS.text });
      }
      return out;
    },
  };

  // ---- the communication diagram of a sequence diagram (wombat --to-communication): one link for each pair of
  // lifelines that talk, and the messages numbered as they nest (1, 1.1, 1.2, 2); a guard of alt or opt goes before
  // the number's message ([ok]), a loop adds * (1.2*[i < n]). Returns, gates, lost and found messages are left out.
  function toCommunication(model, file) {
    const out = [], warnings = [], links = [], seen = new Set(), msgs = [];
    const idOf = (g) => g.id;
    const left = new Set();
    const walk = (list, prefix, extra) => {
      let k = 0;
      const next = () => (prefix ? `${prefix}.${++k}` : String(++k));
      const go = (evs, more) => {
        for (const ev of evs) {
          if (ev.t === 'msg') {
            if (ev.gate || ev.lost || ev.found) { if (!left.has('edge')) { left.add('edge'); warnings.push({ line: ev.st.line, col: ev.st.col, text: 'the messages from outside the frame, lost or found, have no link: they are left out.' }); } continue; }
            const num = next();
            const a = idOf(ev.from), b = idOf(ev.to), key = [a, b].sort().join('|');
            if (!seen.has(key)) { seen.add(key); links.push(`${a} -- ${b}`); }
            const ex = more.filter((x) => !x.startsWith('*'));
            const rep = more.find((x) => x.startsWith('*'));
            const text = ev.e.text || (ev.create ? '«create»' : '');
            msgs.push(`${num}${rep === '*' ? '*' : rep ? ' ' + rep : ''}${ex.length ? ' ' + ex.join(' ') : ''} ${a} ${ev.kind === 'sync' ? '->' : '->>'} ${b}${text ? ' : ' + text.replace(/\n/g, ' ') : ''}`);
            if (ev.block) walk(ev.block, num, []);
          } else if (ev.t === 'frag') {
            for (const o of ev.operands) {
              const g = o.guard;
              const m2 = ev.op === 'loop' ? more.concat(g ? `*${g}` : '*') : (ev.op === 'alt' || ev.op === 'opt' || ev.op === 'break') && g ? more.concat(g) : more;
              go(o.events, m2);
            }
          }
        }
      };
      go(list, extra);
    };
    walk(model.seq.events, '', []);
    out.push(`diagram uml communication${model.title ? ` "${model.title.replace(/"/g, "'")}"` : ''}`);
    out.push(`# From ${file} by wombat --to-communication.`);
    out.push('');
    for (const g of model.seq.parts) {
      const d = g.decl || {};
      const kind = d.kind === 'actor' ? 'actor' : 'object';
      out.push(d.name ? `${kind} ${g.id}${d.type ? ` : ${d.type}` : ''}` : `${kind} :${d.type}`);
    }
    out.push('');
    out.push(...links);
    out.push('');
    out.push(...msgs);
    return { text: out.join('\n') + '\n', warnings, counts: { objects: model.seq.parts.length, links: links.length, messages: msgs.length } };
  }
  W.uml.toCommunication = toCommunication;

  W.languages['uml sequence'] = { build, place: placeSeq, hashWords: true, diagramOptions: { frame: ['on', 'off'] }, frameName: 'sd', hints: false,
    words: ['lifeline', 'actor'].concat(FRAGS, ['return', 'create', 'destroy', 'ref', 'note', 'style']) };
})(globalThis.Wombat = globalThis.Wombat || {});
