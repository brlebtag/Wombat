/* Wombat — the conceptual model of a database: diagram db conceptual, in Peter Chen's notation. Entities are
   rectangles (a weak entity, a double one), relationships are diamonds (an identifying relationship, a double
   one), and the attributes are ovals around their entity: a key underlined, a partial key with a dashed line, a
   multivalued attribute in a double oval, a derived one in a dashed oval, a composite one with its parts further
   out. A line joins an entity and a relationship: -- is partial participation, == total (a double line). The text
   next to the entity is the cardinality: Employee "N" == WorksFor -- "1" Department.
   From left to right by default; attributes=inside on the first line lists the attributes in the entity's box.
   specialization Employee disjoint total by=job_type { Secretary "secretary"; Engineer } (or generalization, the same
   picture) draws the "is a" of the extended model: a circle with d or o between the superclass and its kinds, a
   double line when it is total, and the subset sign on the line of each kind; one kind alone has no circle.
   The shapes are drawn in js/db/draw-chen.js. */
(function (W) {
  'use strict';
  const { isId, notName, readOptions, lookOf, readStyle, readHint, checkHints } = W.lang;
  const closest = (w, list) => W.closest(w, list);

  const LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width' };
  const GROUP_LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const LINE_LOOK = { style: 'style', stroke: 'color', text: 'color', line: 'width' };
  const MARKS = ['key', 'partial', 'multi', 'derived'];
  const MODES = ['disjoint', 'overlapping', 'total', 'partial'];
  const SPEC_LOOK = Object.assign({ by: 'text' }, LINE_LOOK);
  const OPS = ['--', '=='];
  const isOp = (t) => t && t.t === 'word' && /^[-.=<>|*ox+]{2,}$/.test(t.v) && /[-.=]/.test(t.v);
  // a cardinality: 1, N, M (or another letter), *, a number, or (min,max)
  const CARD = /^(\d+|[A-Za-z]|\*|\(\s*\d+\s*,\s*(\d+|[A-Za-z]|\*)\s*\))$/;
  const EX = 'Employee "N" == WorksFor -- "1" Department';

  function build(statements, ctx) {
    const m = ctx.model, err = ctx.error, warn = ctx.warn;
    if (!m.dirGiven) m.dir = 'right';
    m.db = 'conceptual';
    const inside = m.options.attributes === 'inside';
    const byId = new Map(); // entities, relationships, groups and notes
    const elems = [], lines = [], notes = [], specs = [];
    let noteN = 0;

    function inlineStatements(st) {
      const out = [];
      for (const p of W.db.split(st.inline.text)) {
        const r = W.read('\n'.repeat(st.line - 1) + ' '.repeat(st.inline.at + p.at) + p.text, m.file);
        for (const e of r.errors) m.errors.push(e);
        out.push(...r.statements);
      }
      return out;
    }
    const blockOf = (st) => st.block || (st.inline ? inlineStatements(st) : []);
    const STARTS = ['entity', 'weak', 'relationship', 'identifying', 'specialization', 'generalization', 'union', 'aggregation', 'group', 'note', 'style', 'rank', 'place', 'align'];

    function readBlock(list, parent) {
      for (const st of list) {
        const t0 = st.toks[0], w = t0 && t0.t === 'word' ? t0.v : null;
        if (!t0) { err(st.line, st.col, 'a line cannot start with " : ". Write an entity, a relationship, or a line.'); continue; }
        const line = st.toks.some(isOp);
        if (w === 'entity' && !line) readElem(st, parent, 'entity', false);
        else if (w === 'relationship' && !line) readElem(st, parent, 'rel', false);
        else if (w === 'weak' && !line) readElem(st, parent, 'entity', true);
        else if (w === 'identifying' && !line) readElem(st, parent, 'rel', true);
        else if ((w === 'specialization' || w === 'generalization' || w === 'union') && !line) readSpec(st, parent, w);
        else if (w === 'aggregation' && !line) readAgg(st, parent);
        else if (w === 'group') readGroup(st, parent);
        else if (w === 'note') readNote(st, parent);
        else if (w === 'style') { if (parent) err(st.line, st.col, 'declare styles at the top level, outside the groups.'); else readStyle(st, ctx); }
        else if (w === 'rank' || w === 'place' || w === 'align') readHint(st, ctx);
        else if (line) readLine(st);
        else if (w === 'table') err(st.line, st.col, `a conceptual model has entities and relationships: write entity ${st.toks[1] ? st.toks[1].v : 'Name'} { … } (table is for diagram db physical).`);
        else if (w === 'diagram') err(st.line, st.col, 'only the first line says "diagram". Remove this line, or start a new file.');
        else {
          const near = w ? closest(w, STARTS) : null;
          err(st.line, st.col, `"${t0.v || t0.t}" does not start a statement.${near ? ` Did you mean ${near}?` : ''} In a conceptual model, write: entity, weak entity, relationship, identifying relationship, specialization, generalization, union, aggregation, group, note, style, rank same, place, align, or a line such as ${EX}.`);
        }
        const known = STARTS.includes(w) || line;
        if ((st.block || st.inline) && known && !['entity', 'weak', 'relationship', 'identifying', 'specialization', 'generalization', 'union', 'aggregation', 'group'].includes(w)) err(st.line, st.col, 'only an entity, a relationship, a specialization, a union, an aggregation and a group have a { } block here.');
      }
    }

    // entity Name { … }, weak entity Name, relationship Name { … }, identifying relationship Name
    function readElem(st, parent, kind, special) {
      const word = kind === 'entity' ? 'entity' : 'relationship';
      const first = kind === 'entity' ? 'weak' : 'identifying';
      const ex = kind === 'entity' ? (special ? 'weak entity Dependent { name partial }' : 'entity Employee { ssn key }') : (special ? 'identifying relationship HasDependent' : 'relationship WorksFor { since }');
      let k = 1;
      if (special) {
        if (!st.toks[1] || st.toks[1].v !== word) { err(st.line, (st.toks[1] || st.toks[0]).col, `"${first}" goes before ${word}: ${ex}`); return; }
        k = 2;
      }
      const idt = st.toks[k], rest = st.toks.slice(k + 1);
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, (idt || st).col, idt && idt.t === 'word' ? notName(idt.v) : `${kind === 'entity' ? (special ? 'a weak entity' : 'an entity') : (special ? 'an identifying relationship' : 'a relationship')} needs a name: ${ex}`); return; }
      for (const t of rest) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: ${special ? first + ' ' : ''}${word} ${idt.v} { … }, with the attributes inside, one per line.`);
      if (st.label) err(st.line, st.label.col - 2, `${kind === 'entity' ? 'an entity' : 'a relationship'} has no " : ". Write its attributes in its block.`);
      const o = readOptions(st, rest, LOOK, ctx, kind === 'entity' ? 'an entity' : 'a relationship');
      if (byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already declared (line ${byId.get(idt.v).line}). Use another name.`); return; }
      const C = { kind, weak: kind === 'entity' && special, identifying: kind === 'rel' && special, attrs: [], inside: inside && kind === 'entity', degree: 0 };
      const n = { id: idt.v, label: idt.v, shape: kind === 'entity' ? 'chenEntity' : 'chenRel', look: lookOf(o, ctx), parent, line: st.line, col: idt.col, declared: true, decl: m.nodes.length, chen: C };
      m.nodes.push(n); byId.set(n.id, n); elems.push(n);
      C.attrs = readAttrs(blockOf(st), n, false);
    }

    // one attribute per line: its name, then its marks; a block makes it composite (its parts)
    function readAttrs(list, n, isPart) {
      const C = n.chen, out = [];
      const whose = C.kind === 'entity' ? (C.weak ? 'weak entity' : 'entity') : 'relationship';
      for (const st of list) {
        const toks = st.toks, t0 = toks[0];
        if (st.label) err(st.line, st.label.col - 2, 'an attribute has no " : ". Write its name, then its marks: ssn key');
        if (!t0) continue;
        if (t0.t !== 'word' || !isId(t0.v)) { err(st.line, t0.col, t0.t === 'word' ? notName(t0.v) : 'an attribute starts with its name: ssn key'); continue; }
        const a = { name: t0.v, key: false, partial: false, multi: false, derived: false, parts: [], line: st.line, col: t0.col };
        for (const t of toks.slice(1)) {
          if (t.t === 'word' && MARKS.includes(t.v)) { a[t.v] = true; continue; }
          if (t.t === 'option') { err(st.line, t.col, `an attribute has no options. Its marks are: ${MARKS.join(', ')}.`); continue; }
          const near = t.t === 'word' ? closest(t.v, MARKS) : null;
          err(st.line, t.col, `"${t.v || t.t}" is not a mark of an attribute.${near ? ` Did you mean ${near}?` : ''} The marks: key (it identifies the ${whose}), partial (the key of a weak entity), multi (several values), derived (computed from others). A type belongs to the logical model.`);
        }
        if (st.block || st.inline) {
          if (isPart) err(st.line, st.col, `a part has no parts of its own. Write all the parts in one block: name { first; last }`);
          else a.parts = readAttrs(blockOf(st), n, true);
        }
        // the keys: where each one belongs
        if (a.key && a.partial) err(st.line, a.col, `"${a.name}" is key and partial: keep one. A weak entity has a partial key, the others a key.`);
        else if ((a.key || a.partial) && isPart) err(st.line, a.col, `mark the whole composite attribute, not one of its parts: name key { first; last }`);
        else if ((a.key || a.partial) && C.kind === 'rel') err(st.line, a.col, `a relationship has no key: remove ${a.key ? 'key' : 'partial'} from "${a.name}". Its rows are told apart by the keys of its entities.`);
        else if (a.key && C.weak) err(st.line, a.col, `a weak entity has no key of its own: mark "${a.name}" partial. Its rows are told apart by the partial key and the key of the entity it depends on.`);
        else if (a.partial && !C.weak) err(st.line, a.col, `partial is the key of a weak entity. Write key, or declare it: weak entity ${n.id}`);
        if ((a.key || a.partial) && (a.multi || a.derived)) err(st.line, a.col, `a key has one value, kept as it is: "${a.name}" cannot be ${a.multi ? 'multi' : 'derived'}.`);
        const old = out.find((x) => x.name === a.name);
        if (old) { err(st.line, a.col, `"${a.name}" is already ${isPart ? 'a part' : 'an attribute'} here (line ${old.line}). Use another name.`); continue; }
        out.push(a);
      }
      return out;
    }

    // specialization Employee [disjoint|overlapping] [total|partial] [by=attribute] { Secretary "value"; … }
    function readSpec(st, parent, word) {
      const ex = word === 'specialization' ? 'specialization Employee { Secretary; Engineer }' : word === 'union' ? 'union Owner { Person; Bank }' : 'generalization Vehicle { Car; Truck }';
      const supT = st.toks[1];
      if (!supT || supT.t !== 'word' || !isId(supT.v)) { err(st.line, (supT || st).col, supT && supT.t === 'word' ? notName(supT.v) : word === 'union' ? `a union names the entity it makes (the category), then the entities it comes from, in a block: ${ex}` : `a ${word} names the general entity, then its kinds in a block: ${ex}`); return; }
      const S = { word, st, sup: supT, parent, disjoint: null, total: null, disTok: null, by: null, kinds: [] };
      for (const t of st.toks.slice(2)) {
        if (t.t === 'option') continue;
        if (t.t === 'word' && MODES.includes(t.v)) {
          if (word === 'union' && (t.v === 'disjoint' || t.v === 'overlapping')) { err(st.line, t.col, `a union has no ${t.v}: its entity is one of the entities it comes from. Write total or partial: union ${supT.v} total { … }`); continue; }
          const dis = t.v === 'disjoint' || t.v === 'overlapping', key = dis ? 'disjoint' : 'total', val = t.v === 'disjoint' || t.v === 'total';
          if (S[key] !== null && S[key] !== val) err(st.line, t.col, dis ? 'disjoint and overlapping together: keep one. Disjoint: an entity is of one kind only; overlapping: of several at once.' : 'total and partial together: keep one. Total: every entity is of some kind; partial: some are of no kind.');
          else { S[key] = val; if (dis) S.disTok = t; }
          continue;
        }
        const near = t.t === 'word' ? closest(t.v, MODES) : null;
        err(st.line, t.col, `"${t.v || t.t}" is not expected here.${near ? ` Did you mean ${near}?` : ''} Write: ${word} ${supT.v} [disjoint or overlapping] [total or partial] [by=attribute] { its kinds }`);
      }
      if (st.label) err(st.line, st.label.col - 2, `a ${word} has no " : ". Write its kinds in its block: ${ex}`);
      const o = readOptions(st, st.toks.slice(2), SPEC_LOOK, ctx, `a ${word}`);
      if (o.by !== undefined && word === 'union') { err(st.line, st.toks.find((t) => t.t === 'option' && t.k === 'by').col, 'a union has no by=: each entity of the category comes from one of the entities of the block.'); delete o.by; }
      if (o.by !== undefined) { S.by = { v: o.by, col: st.toks.find((t) => t.t === 'option' && t.k === 'by').col }; delete o.by; }
      S.look = lookOf(o, ctx);
      if (!st.block && !st.inline) { err(st.line, st.col, `a ${word} lists its kinds in a block: ${ex}`); return; }
      for (const k of blockOf(st)) {
        const t0 = k.toks[0];
        if (!t0 || t0.t !== 'word' || !isId(t0.v)) { err(k.line, (t0 || k).col, 'write one kind per line, by its name: Secretary (with by=, its value after it: Secretary "secretary")'); continue; }
        const value = k.toks[1] && k.toks[1].t === 'string' ? k.toks[1] : null;
        for (const t of k.toks.slice(value ? 2 : 1)) err(k.line, t.col, `"${t.v || t.t}" is not expected after a kind. Write its name, and with by= its value: ${t0.v} "value"`);
        if (value && word === 'union') err(k.line, value.col, 'a union has no values after its entities: write one entity per line.');
        if (k.block || k.inline || k.label) err(k.line, k.col, `a kind is only a name here: declare its attributes in its own entity, entity ${t0.v} { … }`);
        S.kinds.push({ tok: t0, value, line: k.line });
      }
      specs.push(S);
    }

    // aggregation Assignment { Employee; WorksOn; Project }: a relationship and its entities in a box, which is used as
    // an entity in other relationships (Assignment -- Requires -- Machine); the lines end on its border
    const aggs = [];
    function readAgg(st, parent) {
      const [, idt, ...rest] = st.toks;
      const ex = 'aggregation Assignment { Employee; WorksOn; Project }';
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, (idt || st).col, idt && idt.t === 'word' ? notName(idt.v) : `an aggregation needs a name, for the lines to use: ${ex}`); return; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: ${ex}`);
      if (st.label) err(st.line, st.label.col - 2, `an aggregation has no " : ". Write: ${ex}`);
      const o = readOptions(st, rest.slice(k), GROUP_LOOK, ctx, 'an aggregation');
      if (byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already used (line ${byId.get(idt.v).line}). Use another name for the aggregation.`); return; }
      if (!st.block && !st.inline) { err(st.line, st.col, `an aggregation lists a relationship and its entities in a block: ${ex}`); return; }
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent, line: st.line, col: idt.col, isGroup: true, kind: 'chen-agg', chen: { kind: 'entity', agg: true, attrs: [] } };
      m.groups.push(g); byId.set(g.id, g);
      const members = [];
      for (const s of blockOf(st)) {
        const t0 = s.toks[0];
        if (!t0 || t0.t !== 'word' || !isId(t0.v) || s.toks.length > 1 || s.block || s.inline || s.label) { err(s.line, (t0 || s).col, `write one name per line, an entity or a relationship declared outside: ${ex}`); continue; }
        members.push({ tok: t0, line: s.line });
      }
      aggs.push({ g, members, st });
    }

    function readGroup(st, parent) {
      const [, idt, ...rest] = st.toks;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, st.col, 'a group needs a name: group hr "Human resources" { … }'); return; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: group ${idt.v} "Label" { … }`);
      const o = readOptions(st, rest.slice(k), GROUP_LOOK, ctx, 'a group');
      if (byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already used (line ${byId.get(idt.v).line}). Use another name for the group.`); return; }
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent, line: st.line, col: idt.col, isGroup: true, kind: 'group' };
      m.groups.push(g); byId.set(g.id, g);
      if (st.inline) { err(st.line, st.inline.col, 'write the inside of a group on the lines below "{", one statement per line.'); return; }
      if (!st.block) { err(st.line, st.col, `a group needs a block: group ${idt.v} "${label}" { … }`); return; }
      readBlock(st.block, g.id);
    }

    function readNote(st, parent) {
      const t = st.toks;
      let k = 1, id = null;
      if (t[k] && t[k].t === 'word' && t[k + 1] && t[k + 1].t === 'string') { id = t[k].v; k++; }
      if (!t[k] || t[k].t !== 'string') { err(st.line, st.col, 'a note needs its text in quotes: note "Kept for 5 years." on Employee'); return; }
      const text = t[k].v; k++;
      let target = null;
      if (t[k] && t[k].t === 'word' && t[k].v === 'on') {
        if (!t[k + 1] || t[k + 1].t !== 'word') { err(st.line, t[k].col, 'say what the note is on: note "…" on Employee'); return; }
        target = t[k + 1]; k += 2;
      }
      for (const x of t.slice(k)) if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: note "text" on name`);
      const o = readOptions(st, t.slice(k), LOOK, ctx, 'a note');
      if (id && byId.has(id)) { err(st.line, t[1].col, `"${id}" is already used. Use another name for the note.`); return; }
      const n = { id: id || `note${++noteN}`, label: text, shape: 'note', look: lookOf(o, ctx), parent, line: st.line, col: st.col, declared: true, decl: m.nodes.length };
      m.nodes.push(n); byId.set(n.id, n);
      if (target) notes.push({ n, target, st });
    }

    // A "N" == R -- "1" B [options] [: role]: a text after a name is at that name's end of the next line, a text
    // before a name at its end of the line before
    function readLine(st) {
      const items = [], ops = [];
      let want = 'name', pending = null, i = 0;
      const toks = st.toks;
      for (; i < toks.length && toks[i].t !== 'option'; i++) {
        const t = toks[i];
        if (t.t === 'string') {
          if (want === 'name') { if (pending) { err(st.line, t.col, `two texts in a row. Write one cardinality at each end: ${EX}`); return; } pending = t; }
          else { const last = items[items.length - 1]; if (last.post) { err(st.line, t.col, `two texts in a row. Write one cardinality at each end: ${EX}`); return; } last.post = t; }
        } else if (isOp(t)) {
          if (want !== 'op') { err(st.line, t.col, `a line goes between two names: ${EX}`); return; }
          if (!OPS.includes(t.v)) { err(st.line, t.col, `a Chen line is -- (partial participation: some take part) or == (total: every one takes part). Write: ${EX}`); return; }
          ops.push(t); want = 'name';
        } else if (t.t === 'word') {
          if (want !== 'name') { err(st.line, t.col, `"${t.v}" follows a name: put -- or == between two names: ${EX}`); return; }
          items.push({ tok: t, pre: pending, post: null }); pending = null; want = 'op';
        } else { err(st.line, t.col, `"${t.v || t.t}" is not expected in a line. Write: ${EX}`); return; }
      }
      for (const t of toks.slice(i)) if (t.t !== 'option') { err(st.line, t.col, `"${t.v || t.t}" is not expected after the options. Write: ${EX} : role`); return; }
      if (want === 'name' || pending) { err(st.line, (pending || ops[ops.length - 1] || st).col, `a line ends with a name: ${EX}`); return; }
      if (items[0].pre) { err(st.line, items[0].pre.col, `"${items[0].pre.v}" is before the first name. Write the cardinality between the entity and the line: ${items[0].tok.v} "${items[0].pre.v}" -- …`); return; }
      const last = items[items.length - 1];
      if (last.post) { err(st.line, last.post.col, `"${last.post.v}" is after the last name. Write the cardinality between the line and the entity: … -- "${last.post.v}" ${last.tok.v}`); return; }
      const o = readOptions(st, toks.slice(i), LINE_LOOK, ctx, 'a line');
      lines.push({ st, items, ops, role: st.label ? st.label.v : '', look: lookOf(o, ctx) });
    }

    readBlock(statements, null);

    // ---- the aggregations: their members go inside them ----
    const inAgg = new Map();
    for (const A of aggs) {
      for (const x of A.members) {
        const n = byId.get(x.tok.v);
        if (!n || !n.chen || n.isGroup) { const near = closest(x.tok.v, elems.map((e) => e.id)); err(x.line, x.tok.col, n ? `"${x.tok.v}" is ${n.isGroup ? 'a group' : 'a note'}: an aggregation holds a relationship and its entities.` : `there is nothing named "${x.tok.v}".${near ? ` Did you mean ${near}?` : ''}`); continue; }
        if (inAgg.has(n.id)) { err(x.line, x.tok.col, `${n.id} is already in the aggregation ${inAgg.get(n.id)}: an element is in one aggregation.`); continue; }
        if (n.parent !== A.g.parent) { err(x.line, x.tok.col, `${n.id} is declared in another group than the aggregation ${A.g.id}: declare them side by side.`); continue; }
        inAgg.set(n.id, A.g.id); n.parent = A.g.id; A.ok = (A.ok || []).concat(n);
      }
      const rels = (A.ok || []).filter((n) => n.chen.kind === 'rel');
      if (rels.length !== 1) err(A.st.line, A.st.col, `an aggregation holds one relationship and its entities, and ${A.g.id} has ${rels.length ? rels.map((n) => n.id).join(' and ') : 'none'}.`);
      A.rel = rels.length === 1 ? rels[0] : null;
    }

    // ---- the lines: an entity and a relationship each, the cardinality at the entity ----
    const chenOf = (name) => { const n = byId.get(name); return n && n.chen ? n : null; };
    const elemNames = () => elems.map((n) => n.id);
    let k = 0;
    const said = new Set();
    for (const L of lines) {
      const { st } = L;
      for (let j = 0; j < L.ops.length; j++) {
        const a = L.items[j], b = L.items[j + 1], op = L.ops[j];
        const A = chenOf(a.tok.v), B = chenOf(b.tok.v);
        for (const [x, X] of [[a, A], [b, B]]) if (!X && !said.has(x.tok)) {
          said.add(x.tok);
          const other = byId.get(x.tok.v);
          if (other) err(st.line, x.tok.col, `"${x.tok.v}" is ${other.isGroup ? 'a group' : 'a note'}: a line joins an entity and a relationship.`);
          else { const near = closest(x.tok.v, elemNames()); err(st.line, x.tok.col, `"${x.tok.v}" is not declared.${near ? ` Did you mean ${near}?` : ` Declare it first: entity ${x.tok.v}, or relationship ${x.tok.v}`}`); }
        }
        if (!A || !B) continue;
        if (A.chen.kind === B.chen.kind) {
          if (A.chen.kind === 'entity') err(st.line, op.col, `a line joins an entity and a relationship, and ${A.id} and ${B.id} are both entities. Put a relationship between them: ${A.id} -- WorksFor -- ${B.id}`);
          else err(st.line, op.col, `two relationships never join each other: ${A.id} and ${B.id} are both relationships. Join each one to its entities.`);
          continue;
        }
        const [E, eCard, rCard] = A.chen.kind === 'entity' ? [A, a.post, b.pre] : [B, b.pre, a.post];
        const R = E === A ? B : A;
        if (rCard) { err(st.line, rCard.col, `"${rCard.v}" is next to the relationship ${R.id}. Write the cardinality next to the entity: ${E === A ? `${E.id} "${rCard.v}" ${op.v} ${R.id}` : `${R.id} ${op.v} "${rCard.v}" ${E.id}`}`); continue; }
        let card = eCard ? eCard.v.trim() : '';
        if (eCard && !CARD.test(card)) { err(st.line, eCard.col, `"${eCard.v}" is not a cardinality. Write 1, N, M (or another letter), *, or (min,max) such as (1,N).`); card = ''; }
        const mm = /^\(\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(card);
        if (mm && +mm[1] > +mm[2]) { err(st.line, eCard.col, `in ${card}, the minimum is more than the maximum. Write (min,max): (${mm[2]},${mm[1]})`); card = ''; }
        // the role goes with the cardinality, at the entity: a role in the middle of the line would need room between
        // the entity and the diamond, and the two lines of a relationship with itself would bend around it
        const end = [card, L.role].filter(Boolean).join(' ');
        m.edges.push({ id: `c${++k}`, src: A.id, dst: B.id, left: null, right: null, label: '', role: L.role, look: L.look, weight: 1, line: st.line, col: op.col,
          srcLabel: E === A ? end : '', dstLabel: E === B ? end : '', double: op.v === '==', op: op.v, kind: 'chen', chenEnt: E.id, chenRel: R.id });
      }
    }
    // an aggregation holds its relationship with all its entities; its own lines end on its border
    for (const A of aggs) {
      if (!A.rel) continue;
      const mine = m.edges.filter((e) => e.kind === 'chen' && e.chenRel === A.rel.id);
      for (const e of mine) if (inAgg.get(e.chenEnt) !== A.g.id) err(e.line, e.col, `${A.rel.id} is in the aggregation ${A.g.id}, and joins ${e.chenEnt}, outside it: put ${e.chenEnt} in its block too.`);
      for (const n of A.ok) if (n !== A.rel && !mine.some((e) => e.chenEnt === n.id)) err(n.line, n.col, `${n.id} is in the aggregation ${A.g.id} and is not joined to ${A.rel.id}: an aggregation holds a relationship and its own entities.`);
      if (!m.edges.some((e) => e.kind === 'chen' && e.chenEnt === A.g.id)) warn(A.g.line, A.g.col, `the aggregation ${A.g.id} takes part in no relationship: join it as an entity (${A.g.id} -- Requires -- Machine), or remove it.`);
    }
    let bn = 0;
    for (const e of m.edges) for (const [end, at] of [['src', 'last'], ['dst', 'first']]) {
      const g = byId.get(e[end]);
      if (!g || !g.chen || !g.chen.agg) continue;
      const n = { id: `${g.id}:border${++bn}`, label: '', shape: 'borderPoint', look: {}, parent: g.id, line: e.line, col: e.col, declared: true, decl: m.nodes.length, border: at };
      m.nodes.push(n); e[end] = n.id; if (e.chenEnt === g.id) e.chenEnt = n.id;
    }
    // ---- the specializations: a circle between the superclass and its kinds (no circle for one kind alone) ----
    const up = new Map(); // a kind -> [{ sup, line }]
    const unions = new Set(); // the categories: their key comes from the entities they come from
    const above = (id, seen = new Set()) => { for (const x of up.get(id) || []) if (!seen.has(x.sup)) { seen.add(x.sup); above(x.sup, seen); } return seen; };
    let isaN = 0, isaE = 0;
    for (const S of specs) {
      const { st } = S;
      const ent = (tok, line) => {
        const n = byId.get(tok.v);
        if (!n) { const near = closest(tok.v, elems.filter((e) => e.chen.kind === 'entity').map((e) => e.id)); err(line, tok.col, `there is no entity "${tok.v}".${near ? ` Did you mean ${near}?` : ` Declare it first: entity ${tok.v}`}`); return null; }
        if (!n.chen || n.chen.agg) { err(line, tok.col, `"${tok.v}" is ${n.chen ? 'an aggregation' : n.isGroup ? 'a group' : 'a note'}: a ${S.word} joins entities.`); return null; }
        if (n.chen.kind !== 'entity') { err(line, tok.col, `a ${S.word} joins entities, and ${tok.v} is a relationship.`); return null; }
        return n;
      };
      const sup = ent(S.sup, st.line);
      const ok = [], seen = new Set();
      for (const k of S.kinds) {
        const n = ent(k.tok, k.line); if (!n || !sup) continue;
        if (n === sup) { err(k.line, k.tok.col, S.word === 'union' ? `${n.id} is the entity this union makes, and cannot be one it comes from.` : `${n.id} is the general entity of this ${S.word}, and cannot be one of its kinds.`); continue; }
        if (seen.has(n.id)) { err(k.line, k.tok.col, `${n.id} is already a kind in this block: write it once.`); continue; }
        if (n.chen.weak) { err(k.line, k.tok.col, `a kind is not a weak entity: ${n.id} is told apart by the key of ${sup.id}. Declare it: entity ${n.id}`); continue; }
        if (S.word === 'union') { seen.add(n.id); ok.push({ n, k }); continue; } // (a category does not inherit from all of them)
        const prev = (up.get(n.id) || []).find((x) => x.sup === sup.id);
        if (prev) { err(k.line, k.tok.col, `${n.id} is already a kind of ${sup.id} (line ${prev.line}).`); continue; }
        if (above(sup.id).has(n.id)) { err(k.line, k.tok.col, `this closes a circle: ${sup.id} is already a kind of ${n.id}. An entity cannot be a kind of itself.`); continue; }
        seen.add(n.id); ok.push({ n, k });
        up.set(n.id, (up.get(n.id) || []).concat({ sup: sup.id, line: k.line }));
      }
      if (!sup) continue;
      if (S.word === 'union') {
        // a union type (a category): the entities it comes from, a circle with ∪, and the subset sign on the line to it
        if (ok.length < 2) { if (ok.length) err(st.line, st.col, `a union comes from two entities or more, and ${sup.id} has one: write it as a specialization of ${ok[0].n.id}.`); continue; }
        unions.add(sup.id);
        let id; do id = `union${++isaN}`; while (byId.has(id));
        m.nodes.push({ id, label: `the union of ${sup.id}`, shape: 'chenIsa', look: S.look, parent: S.parent, line: st.line, col: st.col, declared: true, decl: m.nodes.length, chen: { kind: 'isa', union: true, total: S.total === true, attrs: [] } });
        for (const { n, k } of ok) m.edges.push({ id: `i${++isaE}`, src: n.id, dst: id, left: null, right: null, label: '', look: S.look, weight: 1, line: k.line, col: k.tok.col, srcLabel: '', dstLabel: '', op: '--', kind: 'isa' });
        m.edges.push({ id: `i${++isaE}`, src: id, dst: sup.id, left: null, right: null, label: '', look: S.look, weight: 1, line: st.line, col: S.sup.col, srcLabel: '', dstLabel: '', op: '--', kind: 'isa', subset: true, double: S.total === true });
        continue;
      }
      let by = S.by;
      if (by && !sup.chen.attrs.some((a) => a.name === by.v)) {
        const near = closest(by.v, sup.chen.attrs.map((a) => a.name));
        err(st.line, by.col, `${sup.id} has no attribute "${by.v}".${near ? ` Did you mean by=${near}?` : ''} by= names the attribute of ${sup.id} that says the kind.`);
        by = null;
      }
      const values = new Map();
      for (const { n, k } of ok) if (k.value) {
        if (!S.by) { err(k.line, k.value.col, `a value after a kind needs by=, the attribute it is a value of: ${S.word} ${sup.id} by=attribute { ${n.id} "${k.value.v}" }`); k.value = null; continue; }
        if (values.has(k.value.v)) { err(k.line, k.value.col, `${values.get(k.value.v)} has the value "${k.value.v}" already: each kind has its own value.`); continue; }
        values.set(k.value.v, n.id);
      }
      if (!ok.length) continue;
      if (ok.length === 1 && S.disTok) warn(st.line, S.disTok.col, `with one kind, ${S.disTok.v} says nothing: there is no other kind to compare. Remove it.`);
      const total = S.total === true;
      const isaLine = (src, dst, k, extra) => m.edges.push(Object.assign({ id: `i${++isaE}`, src, dst, left: null, right: null, label: '', look: S.look, weight: 1, line: k ? k.line : st.line, col: k ? k.tok.col : S.sup.col, srcLabel: '', dstLabel: '', op: '--', kind: 'isa' }, extra));
      if (ok.length === 1) { const { n, k } = ok[0]; isaLine(sup.id, n.id, k, { subset: true, double: total, dstLabel: k.value ? k.value.v : '', label: by ? by.v : '' }); continue; }
      let id; do id = `${S.word}${++isaN}`; while (byId.has(id));
      const c = { id, label: `the ${S.word} of ${sup.id}`, shape: 'chenIsa', look: S.look, parent: S.parent, line: st.line, col: st.col, declared: true, decl: m.nodes.length, chen: { kind: 'isa', disjoint: S.disjoint !== false, total, attrs: [] } };
      m.nodes.push(c);
      isaLine(sup.id, id, null, { double: total, label: by ? by.v : '' });
      for (const { n, k } of ok) isaLine(id, n.id, k, { subset: true, dstLabel: k.value ? k.value.v : '' });
    }
    // what a kind inherits: it repeats no attribute of the entities above it, and its superclasses share a key
    const keyOf = (id) => { const tops = [...above(id)].filter((x) => !up.has(x)); const roots = tops.length ? tops : [id]; return roots.map((r) => byId.get(r).chen.attrs.filter((a) => a.key).map((a) => a.name).join('+')).filter(Boolean); };
    for (const [id, sups] of up) {
      const n = byId.get(id), ups = above(id);
      for (const a of n.chen.attrs) for (const s of ups) if (byId.get(s).chen.attrs.some((b) => b.name === a.name)) { warn(a.line, a.col, `${id} is a kind of ${s}, and has its attribute "${a.name}" already: remove it from ${id}.`); break; }
      if (sups.length > 1) {
        const keys = sups.map((x) => ({ sup: x.sup, key: keyOf(x.sup).join(', ') }));
        if (new Set(keys.map((x) => x.key)).size > 1) warn(n.line, n.col, `${id} is a kind of ${keys.map((x) => x.sup).join(' and ')}, whose keys are different (${keys.map((x) => x.key || 'none').join(' and ')}). Such an entity is a union type: union ${id} { ${keys.map((x) => x.sup).join('; ')} }`);
      }
    }
    // ---- the notes ----
    for (const { n, target, st } of notes) {
      const el = byId.get(target.v);
      if (!el) { const near = closest(target.v, [...byId.keys()]); err(st.line, target.col, `there is nothing named "${target.v}".${near ? ` Did you mean ${near}?` : ''}`); continue; }
      if (el.isGroup) { err(st.line, target.col, `"${target.v}" is a group. Put the note on an entity or a relationship.`); continue; }
      m.edges.push({ id: `e${m.edges.length + 1}`, src: n.id, dst: el.id, left: null, right: null, dashed: true, label: '', look: {}, weight: 1, kind: 'anchor', line: st.line, col: target.col });
    }
    // ---- the rules of Chen ----
    const chenLines = m.edges.filter((e) => e.kind === 'chen');
    const of = (id) => chenLines.filter((e) => e.chenEnt === id || e.chenRel === id);
    for (const n of elems) {
      const C = n.chen, mine = of(n.id);
      if (C.kind === 'rel') {
        if (mine.length === 0) err(n.line, n.col, `the relationship "${n.id}" joins nothing. Join it to two entities: Employee "N" -- ${n.id} -- "1" Department`);
        else if (mine.length === 1) err(n.line, n.col, `the relationship "${n.id}" has one line. A relationship joins two entities or more, or one entity twice with a role on each line: Employee -- ${n.id} : manager`);
        if (C.identifying && !mine.some((e) => byId.get(e.chenEnt).chen.weak)) err(n.line, n.col, `the identifying relationship "${n.id}" joins no weak entity. Join it to one (… -- ${n.id} == Dependent), or write relationship ${n.id}.`);
        continue;
      }
      if (C.weak) {
        const owners = mine.filter((e) => byId.get(e.chenRel).chen.identifying);
        if (!owners.length) err(n.line, n.col, `the weak entity "${n.id}" needs an identifying relationship with the entity it depends on: identifying relationship Has${n.id}, then Employee "1" -- Has${n.id} == "N" ${n.id}`);
        for (const e of owners) if (!e.double) err(e.line, e.col, `a weak entity takes part totally in its identifying relationship: write == on the side of ${n.id}.`);
        if (C.attrs.length && !C.attrs.some((a) => a.partial)) warn(n.line, n.col, `the weak entity "${n.id}" has no partial key: mark the attribute that tells its rows apart, with partial.`);
      } else if (C.attrs.length && !up.has(n.id) && !unions.has(n.id) && !C.attrs.some((a) => a.key)) warn(n.line, n.col, `the entity "${n.id}" has no key: mark the attribute that identifies it, with key.`);
    }
    checkHints(ctx, (id) => byId.has(id) && !byId.get(id).isGroup, () => [...byId.keys()].filter((x) => !byId.get(x).isGroup));
    m.styles = ctx.styles;
  }

  // ---- the layout: the engine places the entities and the diamonds; the ovals go around their entity (the box
  // of an entity is the room of its ovals, js/db/draw-chen.js) ----
  function placeChen(model, opt) {
    const deg = new Map();
    for (const e of model.edges) if (e.kind === 'chen') for (const id of [e.chenEnt, e.chenRel]) deg.set(id, (deg.get(id) || 0) + 1);
    // the lines of a specialization arrive at the entity too: it grows for them
    for (const e of model.edges) if (e.kind === 'isa') for (const id of [e.src, e.dst]) deg.set(id, (deg.get(id) || 0) + 1);
    for (const n of model.nodes) if (n.chen) n.chen.degree = deg.get(n.id) || 0;
    // a relationship of an entity with itself: its two lines are not drawn into one corner
    for (const n of model.nodes) if (n.chen && n.chen.kind === 'rel') n.chen.self = new Set(model.edges.filter((e) => e.chenRel === n.id).map((e) => e.chenEnt)).size < n.chen.degree;
    // a cardinality never goes on another one (textOnText: what that costs, against 2 for a text on a line)
    // left to right, the texts at the ends lie along the lines: the gap between two columns fits the widest one
    let rankSep = 40;
    if (model.dir === 'right' || model.dir === 'left') for (const e of model.edges) if (e.kind === 'chen' || e.kind === 'isa') for (const t of [e.srcLabel, e.dstLabel]) if (t) rankSep = Math.max(rankSep, Math.ceil(W.text.width(t, { size: W.place.END_SIZE })) + 30);
    const R = W.place(model, Object.assign({ rankSep, trackSep: 12, portGap: 18, textOnText: 9 }, opt, { plain: true }));
    // the size of the picture: what is drawn (the box of an entity is as deep on both sides as on its deepest one)
    const byId = new Map(model.nodes.map((n) => [n.id, n]));
    const drawn = {};
    for (const [id, b] of Object.entries(R.nodes)) {
      const parts = W.draw.solid(byId.get(id), b);
      if (!parts.length) continue; // a point on the border of an aggregation
      const x = Math.min(...parts.map((p) => p.x)), y = Math.min(...parts.map((p) => p.y));
      drawn[id] = { x, y, w: Math.max(...parts.map((p) => p.x + p.w)) - x, h: Math.max(...parts.map((p) => p.y + p.h)) - y };
    }
    R.bounds = W.place.bounds(Object.assign({}, R, { nodes: drawn }));
    return R;
  }

  W.languages['db conceptual'] = { build, place: placeChen, diagramOptions: { attributes: ['ovals', 'inside'] }, words: ['entity', 'weak', 'relationship', 'identifying', 'specialization', 'generalization', 'union', 'aggregation', 'group', 'note', 'style', 'rank', 'place', 'align'] };
})(globalThis.Wombat = globalThis.Wombat || {});
