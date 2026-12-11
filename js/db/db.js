/* Wombat — the database diagrams: diagram db physical (tables, columns with their types, keys, defaults and indexes)
   and diagram db logical (entities and attributes, the types optional), drawn in crow's foot. The lines come from the
   foreign keys (customer_id bigint fk=customers.id); in a logical model they can also be written by hand
   (Order "0..*" -- "1" Customer : places). From left to right by default: a line leaves the row of the column it
   points to and arrives at the row of its foreign key. The box of a table is drawn in js/db/draw-db.js.
   A physical model also has schemas (schema sales { table orders { … } }: the table is sales.orders, and orders
   inside the schema), check constraints (check (total >= 0) in the block of a table) and views (view big_orders
   from=orders { … }: a dashed box, with a dashed arrow to each table it reads). */
(function (W) {
  'use strict';
  const { isId, notName, readOptions, lookOf, readStyle, readHint, checkHints } = W.lang;
  const closest = (w, list) => W.closest(w, list);

  const LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width' };
  const GROUP_LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const LINE_LOOK = { style: 'style', stroke: 'color', text: 'color', line: 'width' };
  // the ends crow's foot draws, from a multiplicity: a bar is one, a circle zero, the foot many
  const ENDS = { 1: 'one', '1..1': 'one', '0..1': 'zeroOne', '*': 'zeroMany', '0..*': 'zeroMany', '1..*': 'oneMany' };
  const ONE = ['one', 'zeroOne'];
  // the same type under other names (int and serial in PostgreSQL), for the check of a foreign key's type
  const SAME = { integer: 'int', int4: 'int', serial: 'int', serial4: 'int', int8: 'bigint', bigserial: 'bigint', serial8: 'bigint', int2: 'smallint', smallserial: 'smallint', serial2: 'smallint' };
  const typeKey = (t) => { const k = String(t).toLowerCase().replace(/\s+/g, ''); return SAME[k] || k; };
  const MARK_WORDS = ['pk', 'unique', 'not', 'null'];
  // names that most databases accept only in quotes (a warning in the physical model)
  const SQL_WORDS = ['order', 'user', 'group', 'select', 'from', 'where', 'table', 'index', 'key', 'check', 'default', 'limit'];

  // "a; b" at the top level of a one-line block (not inside quotes or brackets), with where each piece starts
  function split(s) {
    const out = [];
    let depth = 0, q = false, from = 0;
    for (let i = 0; i <= s.length; i++) {
      const c = s[i];
      if (i < s.length) {
        if (c === '"' && s[i - 1] !== '\\') q = !q;
        if (q) continue;
        if ('([{'.includes(c)) depth++;
        else if (')]}'.includes(c)) depth = Math.max(0, depth - 1);
        if (depth || c !== ';') continue;
      }
      const piece = s.slice(from, i), lead = piece.length - piece.trimStart().length;
      if (piece.trim()) out.push({ text: piece.trim(), at: from + lead });
      from = i + 1;
    }
    return out;
  }

  function build(kind, statements, ctx) {
    const m = ctx.model, err = ctx.error, warn = ctx.warn;
    const physical = kind === 'physical';
    const ELEM = physical ? 'table' : 'entity', OTHER = physical ? 'entity' : 'table';
    const COL = physical ? 'column' : 'attribute';
    const an = (w) => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
    const example = physical ? 'table orders {\n  id bigint pk\n}' : 'entity Order {\n  id pk\n}';
    if (!m.dirGiven) m.dir = 'right';
    m.db = kind;
    const byId = new Map(); // tables (or entities), groups and notes
    const tables = [], written = [], notes = [], views = [], schemas = [];
    let noteN = 0;

    // the statements of a one-line block, { a; b }: read again, at their own columns
    function inlineStatements(st) {
      const out = [];
      for (const p of split(st.inline.text)) {
        const r = W.read('\n'.repeat(st.line - 1) + ' '.repeat(st.inline.at + p.at) + p.text, m.file);
        for (const e of r.errors) m.errors.push(e);
        out.push(...r.statements);
      }
      return out;
    }
    const blockOf = (st) => st.block || (st.inline ? inlineStatements(st) : []);
    const looksLikeLine = (st) => st.toks.some((t) => t.t === 'word' && /^[-.=<>|*ox+]{2,}$/.test(t.v) && /[-.=]/.test(t.v));

    function readBlock(list, parent, schema) {
      for (const st of list) {
        const t0 = st.toks[0], w = t0 && t0.t === 'word' ? t0.v : null;
        if (!t0) { err(st.line, st.col, `a line cannot start with " : ". Write ${an(ELEM)}, or a note.`); continue; }
        if (w === ELEM) readTable(st, parent, schema);
        else if ((w === 'schema' || w === 'view') && !physical) err(st.line, st.col, `${an(w)} belongs to the physical model (diagram db physical). Remove it here.`);
        else if (w === 'schema') readSchema(st, parent, schema);
        else if (w === 'view') readTable(st, parent, schema, true);
        else if (w === OTHER && !looksLikeLine(st)) {
          const name = st.toks[1] ? st.toks[1].v : 'Name';
          err(st.line, st.col, physical ? `a physical model has tables: write table ${name} { … } (entity is for diagram db logical).` : `a logical model has entities: write entity ${name} { … } (table is for diagram db physical).`);
        } else if (w === 'group') readGroup(st, parent, schema);
        else if (w === 'note') readNote(st, parent);
        else if (w === 'style') { if (parent) err(st.line, st.col, 'declare styles at the top level, outside the groups.'); else readStyle(st, ctx); }
        else if (w === 'rank' || w === 'place' || w === 'align') readHint(st, ctx);
        else if (looksLikeLine(st)) readLine(st);
        else if (w === 'diagram') err(st.line, st.col, 'only the first line says "diagram". Remove this line, or start a new file.');
        else {
          const near = w ? closest(w, [ELEM, 'group', 'note', 'style', 'rank', 'place', 'align'].concat(physical ? ['schema', 'view'] : [])) : null;
          err(st.line, st.col, `"${t0.v || t0.t}" does not start a statement.${near ? ` Did you mean ${near}?` : ''} In a ${kind} model, write: ${ELEM}, ${physical ? 'view, schema, ' : ''}group, note, style, rank same, place, align${physical ? '. The lines come from the foreign keys (fk=table.column).' : ', or a line such as Order "0..*" -- "1" Customer.'}`);
        }
        const known = [ELEM, OTHER, 'group', 'note', 'style', 'rank', 'place', 'align', 'schema', 'view'].includes(w) || looksLikeLine(st);
        if ((st.block || st.inline) && known && ![ELEM, OTHER, 'group', 'schema', 'view'].includes(w)) err(st.line, st.col, `only ${an(ELEM)}${physical ? ', a view, a schema' : ''} and a group have a { } block here.`);
      }
    }

    function readTable(st, parent, schema, view) {
      const [, idt, ...all] = st.toks;
      const what = view ? 'view' : ELEM;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, (idt || st).col, idt && idt.t === 'word' ? notName(idt.v) : view ? 'a view needs a name: view big_orders from=orders { … }' : `${an(ELEM)} needs a name: ${example.split('\n')[0]} … }`); return; }
      if (physical && idt.v.includes('.')) { err(st.line, idt.col, `the name of ${an(what)} has no dot. To put it in a schema, write it inside the schema: schema ${idt.v.split('.')[0]} { ${what} ${idt.v.split('.').pop()} { … } }`); return; }
      const fromTok = view ? all.find((t) => t.t === 'option' && t.k === 'from') : null;
      const rest = all.filter((t) => t !== fromTok);
      for (const t of rest) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: ${what} ${idt.v}${view ? ' from=orders' : ''} { … }, with the ${COL}s inside, one per line.`);
      if (st.label) err(st.line, st.label.col - 2, `${an(what)} has no " : ". Write its ${COL}s in its block.`);
      const o = readOptions(st, rest, LOOK, ctx, an(what));
      const id = schema ? `${schema}.${idt.v}` : idt.v;
      if (byId.has(id)) { err(st.line, idt.col, `"${id}" is already declared (line ${byId.get(id).line}). Use another name.`); return; }
      const T = { name: idt.v, schema, cols: [], pk: null, uniques: [], indexes: [], checks: [], view: !!view };
      const n = { id, label: idt.v, shape: 'dbTable', look: lookOf(o, ctx), parent, line: st.line, col: idt.col, declared: true, decl: m.nodes.length, db: T, dbKind: kind };
      m.nodes.push(n); byId.set(n.id, n); tables.push(n);
      if (view) {
        views.push(n);
        if (!fromTok) err(st.line, idt.col, `say which tables the view reads: view ${idt.v} from=orders,customers { … }`);
        else { let at = fromTok.col + 5; T.from = []; for (const piece of fromTok.v.split(',')) { const name = piece.trim(); if (name) T.from.push({ name, col: at + piece.indexOf(name) }); at += piece.length + 1; } }
      }
      if (!st.block && !st.inline) {
        if (physical) err(st.line, st.col, `${an(what)} needs its columns, in a block, one per line:\n${(view ? 'view big_orders from=orders {\n  id bigint\n}' : example).replace(/orders|big_orders/, idt.v)}`);
        return;
      }
      for (const c of blockOf(st)) readColumn(c, n);
      if (physical && !T.cols.length && !view) err(st.line, st.col, `the ${what} "${idt.v}" has no columns. Write them in its block, one per line: id bigint${view ? '' : ' pk'}`);
      // a check names a column of its table
      for (const k of T.checks) {
        const names = k.expr.replace(/'[^']*'/g, ' ').match(/[\p{L}_][\p{L}\p{N}_]*/gu) || [];
        if (!names.some((x) => T.cols.some((c) => c.name === x))) warn(k.line, k.col, `the check (${k.expr}) names no column of ${idt.v}. A check tests the columns of its table: check (total >= 0)`);
      }
      // the key of several columns, the unique lists and the indexes name columns of this table
      const has = (r, what) => {
        if (T.cols.some((c) => c.name === r.name)) return true;
        const near = closest(r.name, T.cols.map((c) => c.name));
        err(r.line, r.col, `${what} names "${r.name}", which is not a ${COL} of ${idt.v}.${near ? ` Did you mean ${near}?` : ''}`);
        return false;
      };
      if (T.pk) {
        if (T.cols.some((c) => c.pk)) err(T.pk.line, T.pk.col, `the key of ${idt.v} is written twice: keep pk on its ${COL}, or pk (a, b) for a key of several ${COL}s.`);
        else for (const r of T.pk.cols) if (has(r, 'the key')) { const c = T.cols.find((x) => x.name === r.name); c.pk = true; c.inKey = T.pk.cols.length; }
      }
      for (const u of T.uniques) for (const r of u.cols) has(r, 'unique');
      for (const ix of T.indexes) for (const r of ix.cols) has(r, 'the index');
      for (const c of T.cols) if (c.pk) { c.notNull = true; if (!c.inKey) c.inKey = 1; }
    }

    // pk (a, b), unique (a, b), index (a, b), index name (a, b): the names in the brackets, with their columns
    function readList(st, from, what) {
      const raw = st.raw, open = raw.indexOf('(', from);
      const close = raw.indexOf(')', open);
      if (open < 0 || close < 0) { err(st.line, from + 1, `write the ${COL}s in brackets: ${what} (a, b)`); return null; }
      const tail = raw.slice(close + 1).replace(/\s+#.*$/, '').trim();
      if (tail) err(st.line, close + 2, `"${tail}" is not expected after the list. Write: ${what} (a, b)`);
      const cols = [];
      let at = open + 1;
      for (const piece of raw.slice(open + 1, close).split(',')) {
        const name = piece.trim(), col = at + piece.indexOf(name) + 1;
        at += piece.length + 1;
        if (!name) { err(st.line, col, `an empty name in the list. Write: ${what} (a, b)`); continue; }
        if (!isId(name)) { err(st.line, col, notName(name)); continue; }
        if (cols.some((c) => c.name === name)) { err(st.line, col, `"${name}" is twice in the list.`); continue; }
        cols.push({ name, line: st.line, col });
      }
      return cols.length ? cols : null;
    }

    function readColumn(st, n) {
      const T = n.db, toks = st.toks, t0 = toks[0];
      if (st.block || st.inline) err(st.line, st.col, `${an(COL)} has no { } block. A ${COL} is one line: email varchar(255) not null`);
      if (st.label) err(st.line, st.label.col - 2, `${an(COL)} has no " : ". Write: name type, then its marks (pk, unique, not null, fk=table.column).`);
      if (!t0) return;
      const w0 = t0.t === 'word' ? t0.v : null, next = toks[1];
      const opens = (t) => t && t.t === 'word' && t.v.startsWith('(');
      if (w0 === 'check' && (opens(next) || (next && next.t === 'word' && opens(toks[2])))) {
        if (!physical) { err(st.line, t0.col, 'a check belongs to the physical model (diagram db physical). Remove it here.'); return; }
        if (T.view) { err(st.line, t0.col, 'a view has no checks: they belong to the tables it reads.'); return; }
        readCheck(st, T, opens(next) ? null : next);
        return;
      }
      if (T.view && ((w0 === 'pk' || w0 === 'unique') && opens(next) || w0 === 'index' && next)) { err(st.line, t0.col, `a view has no ${w0 === 'index' ? 'index' : w0 === 'pk' ? 'primary key' : 'unique list'}: it shows the rows of the tables it reads. Remove this line.`); return; }
      if ((w0 === 'pk' || w0 === 'unique') && opens(next)) {
        const cols = readList(st, t0.at, w0);
        if (!cols) return;
        if (w0 === 'pk') { if (T.pk) err(st.line, t0.col, `${T.name} has one primary key; it is already written on line ${T.pk.line}.`); else T.pk = { cols, line: st.line, col: t0.col }; }
        else T.uniques.push({ cols, line: st.line });
        return;
      }
      if (w0 === 'index' && (opens(next) || (next && next.t === 'word' && opens(toks[2])))) {
        if (!physical) { err(st.line, t0.col, 'an index belongs to the physical model (diagram db physical). Remove it here.'); return; }
        const name = opens(next) ? null : next.v;
        if (name && !isId(name)) { err(st.line, next.col, notName(name)); return; }
        const cols = readList(st, t0.at, name ? `index ${name}` : 'index');
        if (cols) T.indexes.push({ name, cols, line: st.line });
        return;
      }
      if (!w0 || !isId(w0)) { err(st.line, t0.col, w0 ? notName(w0) : `${an(COL)} starts with its name: email varchar(255) not null`); return; }
      const c = { name: w0, type: '', pk: false, fk: null, unique: false, notNull: false, def: null, line: st.line, col: t0.col, row: T.cols.length, inView: T.view };
      let k = 1, nullWord = false;
      if (next && next.t === 'string') { c.type = next.v; k = 2; }
      else if (next && next.t === 'word' && !MARK_WORDS.includes(next.v)) { c.type = next.v; k = 2; }
      if (physical && !c.type && !T.view) err(st.line, (next || t0).col, `the column "${c.name}" needs a type: ${c.name} int. A type of several words goes in quotes: "double precision".`);
      for (; k < toks.length; k++) {
        const t = toks[k];
        if (t.t === 'option') {
          if (t.k === 'fk') {
            const mm = (physical ? /^((?:[^.\s]+\.)?[^.\s]+)\.([^.\s]+)$/ : /^([^.\s]+)\.([^.\s]+)$/).exec(t.v);
            if (T.view) err(st.line, t.col, 'a view has no foreign keys: the lines of the tables it reads say how they join.');
            else if (!mm) err(st.line, t.col, `fk=${t.v}: write the ${ELEM} and the ${COL} it points to, with a dot: fk=${physical ? 'customers.id (or sales.customers.id, with the schema)' : 'Customer.id'}`);
            else if (c.fk) err(st.line, t.col, `"${c.name}" has two fk=. A ${COL} points to one ${ELEM}.`);
            else c.fk = { table: mm[1], col: mm[2], tcol: t.col, at: t.col + 3 };
          } else if (t.k === 'default') c.def = t.v;
          else { const near = closest(t.k, ['fk', 'default']); err(st.line, t.col, `${an(COL)} has no option "${t.k}".${near ? ` Did you mean ${near}=?` : ''} It accepts: fk=${ELEM}.${COL}, default=value.`); }
          continue;
        }
        if (t.t !== 'word') { err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: name type, then its marks (pk, unique, not null, fk=table.column).`); continue; }
        if (t.v === 'pk') { if (T.view) err(st.line, t.col, 'a view has no primary key: it shows the rows of the tables it reads. Remove pk.'); else c.pk = true; }
        else if (t.v === 'unique') c.unique = true;
        else if (t.v === 'not' && toks[k + 1] && toks[k + 1].v === 'null') { c.notNull = true; k++; }
        else if (t.v === 'null') nullWord = true;
        else {
          const near = closest(t.v.replace(/^not_?null$/i, 'not null'), ['pk', 'unique', 'not null', 'null']);
          const two = k === 2 && c.type ? ` A type of several words goes in quotes: "${c.type} ${t.v}".` : '';
          err(st.line, t.col, `"${t.v}" is not a mark of ${an(COL)}.${near ? ` Did you mean ${near}?` : ''}${two} The marks: pk, unique, not null, null, fk=${ELEM}.${COL}, default=value.`);
        }
      }
      if (c.notNull && nullWord) err(st.line, c.col, `"${c.name}" says both null and not null. Keep one.`);
      if (c.pk && nullWord) err(st.line, c.col, `a primary key cannot be null: remove null from "${c.name}".`);
      const old = T.cols.find((x) => x.name === c.name);
      if (old) { err(st.line, t0.col, `the ${COL} "${c.name}" is already in ${T.name} (line ${old.line}). Use another name.`); return; }
      T.cols.push(c);
    }

    // check (total >= 0)   or   check positive_total (total >= 0): the test in brackets, read as it is written
    function readCheck(st, T, nameTok) {
      const raw = st.raw, open = raw.indexOf('(', nameTok ? nameTok.at + nameTok.v.length : st.toks[0].at);
      let depth = 0, close = -1, q = false;
      for (let i = open; i < raw.length; i++) {
        const ch = raw[i];
        if (ch === "'") q = !q;
        if (q) continue;
        if (ch === '(') depth++;
        else if (ch === ')' && --depth === 0) { close = i; break; }
      }
      if (close < 0) { err(st.line, open + 1, 'the brackets of the check do not close. Write: check (total >= 0)'); return; }
      const tail = raw.slice(close + 1).replace(/\s+#.*$/, '').trim();
      if (tail) err(st.line, close + 2, `"${tail}" is not expected after the check. Write: check (total >= 0)`);
      if (nameTok && !isId(nameTok.v)) { err(st.line, nameTok.col, notName(nameTok.v)); return; }
      const expr = raw.slice(open + 1, close).trim();
      if (!expr) { err(st.line, open + 1, 'the check is empty. Write the test in the brackets: check (total >= 0)'); return; }
      if (nameTok && T.checks.some((k) => k.name === nameTok.v)) { err(st.line, nameTok.col, `${T.name} already has a check "${nameTok.v}". Use another name.`); return; }
      T.checks.push({ name: nameTok ? nameTok.v : null, expr, line: st.line, col: st.toks[0].col });
    }

    // schema sales { table orders { … } }: a group; its tables are sales.orders
    function readSchema(st, parent, schema) {
      const [, idt, ...rest] = st.toks;
      if (!idt || idt.t !== 'word' || !isId(idt.v) || idt.v.includes('.')) { err(st.line, (idt || st).col, idt && idt.t === 'word' ? (idt.v.includes('.') ? 'the name of a schema has no dot: schema sales { … }' : notName(idt.v)) : 'a schema needs a name: schema sales { table orders { … } }'); return; }
      if (schema) { err(st.line, st.col, `a schema inside a schema is not drawn: write schema ${idt.v} at the top level.`); return; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: schema ${idt.v} { … }`);
      const o = readOptions(st, rest.slice(k), GROUP_LOOK, ctx, 'a schema');
      if (byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already used (line ${byId.get(idt.v).line}). Use another name for the schema.`); return; }
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent, line: st.line, col: idt.col, isGroup: true, kind: 'group', schema: true };
      m.groups.push(g); byId.set(g.id, g); schemas.push(g);
      if (st.inline) { err(st.line, st.inline.col, 'write the inside of a schema on the lines below "{", one statement per line.'); return; }
      if (!st.block) { err(st.line, st.col, `a schema needs a block, with its tables: schema ${idt.v} { table orders { … } }`); return; }
      readBlock(st.block, g.id, idt.v);
    }

    function readGroup(st, parent, schema) {
      const [, idt, ...rest] = st.toks;
      if (!idt || idt.t !== 'word' || !isId(idt.v)) { err(st.line, st.col, `a group needs a name: group sales "Sales" { … }`); return; }
      let label = idt.v, k = 0;
      if (rest[0] && rest[0].t === 'string') { label = rest[0].v; k = 1; }
      for (const t of rest.slice(k)) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: group ${idt.v} "Label" { … }`);
      const o = readOptions(st, rest.slice(k), GROUP_LOOK, ctx, 'a group');
      if (byId.has(idt.v)) { err(st.line, idt.col, `"${idt.v}" is already used (line ${byId.get(idt.v).line}). Use another name for the group.`); return; }
      const g = { id: idt.v, label, look: lookOf(o, ctx), parent, line: st.line, col: idt.col, isGroup: true, kind: 'group' };
      m.groups.push(g); byId.set(g.id, g);
      if (st.inline) { err(st.line, st.inline.col, 'write the inside of a group on the lines below "{", one statement per line.'); return; }
      if (!st.block) { err(st.line, st.col, `a group needs a block: group ${idt.v} "${label}" { … }`); return; }
      readBlock(st.block, g.id, schema);
    }

    // note "text" [on name]   or   note id "text" [on name]
    function readNote(st, parent) {
      const t = st.toks;
      let k = 1, id = null;
      if (t[k] && t[k].t === 'word' && t[k + 1] && t[k + 1].t === 'string') { id = t[k].v; k++; }
      if (!t[k] || t[k].t !== 'string') { err(st.line, st.col, `a note needs its text in quotes: note "Kept for 5 years." on ${physical ? 'orders' : 'Order'}`); return; }
      const text = t[k].v; k++;
      let target = null;
      if (t[k] && t[k].t === 'word' && t[k].v === 'on') {
        if (!t[k + 1] || t[k + 1].t !== 'word') { err(st.line, t[k].col, `say what the note is on: note "…" on ${physical ? 'orders' : 'Order'}`); return; }
        target = t[k + 1]; k += 2;
      }
      for (const x of t.slice(k)) if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: note "text" on name`);
      const o = readOptions(st, t.slice(k), LOOK, ctx, 'a note');
      if (id && byId.has(id)) { err(st.line, t[1].col, `"${id}" is already used. Use another name for the note.`); return; }
      const n = { id: id || `note${++noteN}`, label: text, shape: 'note', look: lookOf(o, ctx), parent, line: st.line, col: st.col, declared: true, decl: m.nodes.length };
      m.nodes.push(n); byId.set(n.id, n);
      if (target) notes.push({ n, target, st });
    }

    // Order "0..*" -- "1" Customer [options] [: verb]   (only in a logical model)
    function readLine(st) {
      if (physical) { err(st.line, st.col, 'in a physical model, the lines come from the foreign keys. Add a column that points to the other table: customer_id bigint not null fk=customers.id'); return; }
      const toks = st.toks, words = [];
      let i = 0;
      const ex = 'Order "0..*" -- "1" Customer';
      while (i < toks.length && toks[i].t !== 'option') words.push(toks[i++]);
      const opts = toks.slice(i);
      for (const t of opts) if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected after the options. Write: ${ex} : verb`);
      const [a, ma, op, mb, b, ...more] = words;
      if (!op || op.t !== 'word' || !/^[-.=<>|*ox+]{2,}$/.test(op.v) || !a || a.t !== 'word' || !b || b.t !== 'word' || !ma || !mb || ma.t !== 'string' || mb.t !== 'string') {
        const opTok = words.find((t) => t.t === 'word' && /^[-.=<>|*ox+]{2,}$/.test(t.v));
        if (opTok && opTok.v !== '--') err(st.line, opTok.col, `only -- joins two entities: ${ex}. The ends say how many, in quotes.`);
        else err(st.line, st.col, `write how many at each end, in quotes, around --: ${ex} (1, 0..1, 0..* or 1..*)`);
        return;
      }
      if (op.v !== '--') { err(st.line, op.col, `only -- joins two entities: ${ex}. The ends say how many, in quotes.`); return; }
      if (more.length) { err(st.line, more[0].col, `one line joins two entities. Write a line for each pair: ${ex}`); return; }
      let ok = true;
      for (const t of [ma, mb]) if (!ENDS[t.v.trim()]) { err(st.line, t.col, `"${t.v}" cannot be drawn in crow's foot. Use 1, 0..1, 0..* (or *) or 1..*.`); ok = false; }
      if (!ok) return;
      const o = readOptions(st, opts, LINE_LOOK, ctx, 'a line');
      written.push({ st, a, b, ma: ENDS[ma.v.trim()], mb: ENDS[mb.v.trim()], label: st.label ? st.label.v : '', look: lookOf(o, ctx) });
    }

    readBlock(statements, null, null);

    // ---- the foreign keys: the lines, and the checks ----
    const tableOf = (name) => { const n = byId.get(name); return n && n.db ? n : null; };
    const tableNames = () => tables.map((t) => t.id);
    // a table by its name, from a table of the schema "from": sales.orders, or orders (in the same schema, then
    // outside the schemas, then in the one schema that has it). Several schemas with it: an error, at (line, col)
    const findTable = (name, from, line, col, ex) => {
      if (name.includes('.')) return tableOf(name);
      if (from && tableOf(`${from}.${name}`)) return tableOf(`${from}.${name}`);
      if (tableOf(name)) return tableOf(name);
      const inSchemas = tables.filter((t) => t.db.schema && t.db.name === name);
      if (inSchemas.length > 1) { err(line, col, `two schemas have "${name}" (${inSchemas.map((t) => t.db.schema).join(', ')}): write the full name, ${ex(inSchemas[0].id)}`); return false; }
      return inSchemas[0] || null;
    };
    const fkLines = [];
    for (const n of tables) for (const c of n.db.cols) {
      if (!c.fk) continue;
      const p = findTable(c.fk.table, n.db.schema, c.line, c.fk.at, (full) => `fk=${full}.${c.fk.col}`);
      if (p === false) continue;
      if (p && p.db.view) { err(c.line, c.fk.at, `${p.id} is a view: a foreign key points to a table.`); continue; }
      if (!p) { const near = closest(c.fk.table, tableNames()); err(c.line, c.fk.at, `there is no ${ELEM} "${c.fk.table}".${near ? ` Did you mean ${near}?` : ''}`); continue; }
      const target = p.db.cols.find((x) => x.name === c.fk.col);
      if (!target) { const near = closest(c.fk.col, p.db.cols.map((x) => x.name)); err(c.line, c.fk.at + c.fk.table.length + 1, `${p.id} has no ${COL} "${c.fk.col}".${near ? ` Did you mean ${near}?` : ''}`); continue; }
      if (target === c) { err(c.line, c.fk.tcol, `"${c.name}" points to itself. A foreign key points to the key of another row: fk=${n.id}.id`); continue; }
      const isKey = (target.pk && target.inKey === 1) || target.unique || p.db.uniques.some((u) => u.cols.length === 1 && u.cols[0].name === target.name);
      if (!isKey) warn(c.line, c.fk.tcol, `${n.id}.${c.name} points to ${p.id}.${target.name}, which is not a key. A foreign key points to a pk or a unique ${COL}: mark ${target.name} unique, or point to the key.`);
      if (c.type && target.type && typeKey(c.type) !== typeKey(target.type)) warn(c.line, c.fk.tcol, `${n.id}.${c.name} is ${c.type}, but ${p.id}.${target.name} is ${target.type}. A foreign key has the type of the ${COL} it points to.`);
      const oneToOne = c.unique || (c.pk && c.inKey === 1) || n.db.uniques.some((u) => u.cols.length === 1 && u.cols[0].name === c.name);
      const e = { id: `${n.id}.${c.name}`, src: n.id, dst: p.id, left: oneToOne ? 'zeroOne' : 'zeroMany', right: c.notNull ? 'one' : 'zeroOne', up: 'dst',
        label: '', look: {}, weight: 1, line: c.line, col: c.fk.tcol, dbRows: [c.row, target.row], kind: 'fk' };
      m.edges.push(e); fkLines.push(e);
    }
    // ---- the views: a dashed arrow to each table (or view) they read ----
    for (const v of views) for (const r of v.db.from || []) {
      const t = findTable(r.name, v.db.schema, v.line, r.col, (full) => `from=${full}`);
      if (t === false) continue;
      if (!t) { const near = closest(r.name, tableNames()); err(v.line, r.col, `there is no table "${r.name}" for the view ${v.db.name} to read.${near ? ` Did you mean ${near}?` : ''}`); continue; }
      if (t === v) { err(v.line, r.col, `the view ${v.db.name} reads itself: from= names other tables or views.`); continue; }
      if (m.edges.some((e) => e.kind === 'view' && e.src === v.id && e.dst === t.id)) { err(v.line, r.col, `from= names ${r.name} twice.`); continue; }
      m.edges.push({ id: `${v.id}>${t.id}`, src: v.id, dst: t.id, left: null, right: 'arrow', dashed: true, up: 'dst', label: '', look: {}, weight: 1, line: v.line, col: r.col, dbRows: [-1, -1], kind: 'view' });
    }
    // ---- the lines written by hand ----
    written.forEach((x, i) => {
      const A = tableOf(x.a.v), B = tableOf(x.b.v);
      for (const [t, n] of [[x.a, A], [x.b, B]]) if (!n) { const near = closest(t.v, tableNames()); err(x.st.line, t.col, `there is no entity "${t.v}".${near ? ` Did you mean ${near}?` : ''}`); }
      if (!A || !B) return;
      const fk = fkLines.find((e) => (e.src === A.id && e.dst === B.id) || (e.src === B.id && e.dst === A.id));
      if (fk && !x.label) warn(x.st.line, x.st.col, `the foreign key ${fk.id} (line ${fk.line}) already draws a line between ${A.id} and ${B.id}. Remove this line, or give it a verb if it is another relationship: … : manages`);
      const up = ONE.includes(x.mb) && !ONE.includes(x.ma) ? 'dst' : 'src';
      m.edges.push({ id: `line${i + 1}`, src: A.id, dst: B.id, left: x.ma, right: x.mb, up, label: x.label, look: x.look, weight: 1, line: x.st.line, col: x.st.col, dbRows: [-1, -1], kind: 'written' });
    });
    // ---- the notes ----
    for (const { n, target, st } of notes) {
      let el = byId.get(target.v);
      if (!el || el.isGroup) { const t = findTable(target.v, null, st.line, target.col, (full) => `on ${full}`); if (t === false) continue; if (t) el = t; }
      if (!el) { const near = closest(target.v, [...byId.keys()]); err(st.line, target.col, `there is nothing named "${target.v}".${near ? ` Did you mean ${near}?` : ''}`); continue; }
      if (el.isGroup) { err(st.line, target.col, `"${target.v}" is ${el.schema ? 'a schema' : 'a group'}. Put the note on ${an(ELEM)}.`); continue; }
      m.edges.push({ id: `e${m.edges.length + 1}`, src: n.id, dst: el.id, left: null, right: null, dashed: true, label: '', look: {}, weight: 1, kind: 'anchor', line: st.line, col: target.col });
    }
    // ---- a key in every table ----
    for (const n of tables) if (!n.db.view && n.db.cols.length && !n.db.cols.some((c) => c.pk)) warn(n.line, n.col, `the ${ELEM} "${n.id}" has no primary key: mark ${an(COL)} pk, or write pk (a, b) for a key of several ${COL}s.`);
    // ---- names that are SQL words ----
    if (physical) {
      const sqlWord = (w) => SQL_WORDS.includes(String(w).toLowerCase());
      const plural = (w) => (/x$/i.test(w) ? `${w}es` : `${w}s`);
      for (const g of schemas) if (sqlWord(g.id)) warn(g.line, g.col, `the schema "${g.id}" has the name of an SQL word, so most databases need it in quotes: call it ${plural(g.id)}`);
      for (const n of tables) {
        const what = n.db.view ? 'view' : 'table';
        if (sqlWord(n.db.name)) warn(n.line, n.col, `the ${what} "${n.db.name}" has the name of an SQL word, so most databases need it in quotes: call it ${plural(n.db.name)}`);
        for (const c of n.db.cols) if (sqlWord(c.name)) warn(c.line, c.col, `the column "${c.name}" has the name of an SQL word, so most databases need it in quotes: call it ${c.name}_id, or ${c.name}_name`);
      }
    }
    checkHints(ctx, (id) => byId.has(id) && !byId.get(id).isGroup, () => [...byId.keys()].filter((k) => !byId.get(k).isGroup));
    m.styles = ctx.styles;
  }

  // ---- the layout: left to right, each line at the row of its column ----
  const SIDE_GAP = 12, LOOP = 32;
  function placeDb(model, opt) {
    const D = W.draw, G = W.dbTable;
    const LR = model.dir === 'right' || model.dir === 'left';
    const byId = new Map(model.nodes.map((n) => [n.id, n]));
    const lines = model.edges.filter((e) => e.dbRows);
    if (LR) {
      const size = new Map();
      for (const n of model.nodes) if (n.shape === 'dbTable') { const b = D.sizeOf(n); size.set(n.id, b); n.portW = b.h; }
      // the ends at one row: those with the same symbol share a point, the others keep 12 pixels apart (a foot is 12 tall)
      const at = new Map(); // node|row -> sorted kinds
      const key = (id, row) => `${id}|${row}`;
      for (const e of lines) {
        if (e.src === e.dst) continue;
        for (const [id, row, kind] of [[e.src, e.dbRows[0], e.left], [e.dst, e.dbRows[1], e.right]]) {
          const k = key(id, row); if (!at.has(k)) at.set(k, []);
          if (!at.get(k).includes(kind)) at.get(k).push(kind);
        }
      }
      for (const list of at.values()) list.sort();
      const off = (id, row, kind) => { const list = at.get(key(id, row)); return G.rowY(row) - size.get(id).h / 2 + (list.indexOf(kind) - (list.length - 1) / 2) * SIDE_GAP; };
      for (const e of lines) if (e.src !== e.dst) e.portAt = { [e.src]: off(e.src, e.dbRows[0], e.left), [e.dst]: off(e.dst, e.dbRows[1], e.right) };
    }
    const R = W.place(model, Object.assign({ rankSep: 64 }, opt, { plain: true }));
    // a table that points to itself: a loop from one row to the other, on the side where it crosses fewer lines (the
    // side its lines leave from when both cross as many)
    if (LR) {
      const out = model.dir === 'left' ? -1 : 1;
      const segs = (pts) => pts.slice(1).map((p, i) => [pts[i], p]);
      const cross = ([a, b], [c, d]) => {
        const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
        if (!den) return false;
        const u = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, v = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
        return u > 0.01 && u < 0.99 && v > 0.01 && v < 0.99;
      };
      for (const e of lines) {
        if (e.src !== e.dst || !R.edges[e.id]) continue;
        const b = R.nodes[e.src], same = e.dbRows[0] === e.dbRows[1] ? 7 : 0; // a line written from an entity to itself: both ends on the band
        const y1 = b.y + G.rowY(e.dbRows[0]) - same, y2 = b.y + G.rowY(e.dbRows[1]) + same;
        const loopAt = (s) => { const x = s > 0 ? b.x + b.w : b.x; return [[x, y1], [x + s * LOOP, y1], [x + s * LOOP, y2], [x, y2]]; };
        const others = model.edges.filter((o) => o !== e && R.edges[o.id]).flatMap((o) => segs(R.edges[o.id].points));
        const hits = (s) => segs(loopAt(s)).reduce((k, q) => k + others.filter((t) => cross(q, t)).length, 0);
        const s = hits(-out) < hits(out) ? -out : out;
        const r = R.edges[e.id], x = s > 0 ? b.x + b.w : b.x;
        r.points = loopAt(s);
        if (r.label) r.label = { x: s > 0 ? x + LOOP + 4 : x - LOOP - 4 - r.label.w, y: (y1 + y2) / 2 - r.label.h / 2, w: r.label.w, h: r.label.h };
      }
      R.bounds = W.place.bounds(R);
    }
    return R;
  }

  for (const kind of ['physical', 'logical']) W.languages[`db ${kind}`] = { build: (st, ctx) => build(kind, st, ctx), place: placeDb, words: (kind === 'physical' ? ['table', 'view', 'schema'] : ['entity']).concat(['group', 'note', 'style', 'rank', 'place', 'align']) };
  W.db = { split }; // for the conceptual model (js/db/chen.js)
})(globalThis.Wombat = globalThis.Wombat || {});
