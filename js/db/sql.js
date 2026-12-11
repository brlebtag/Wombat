/* Wombat — SQL in and out (wombat --from-sql, --from-dbml, --to-sql). fromSql(text, file) reads the CREATE TABLE,
   ALTER TABLE, CREATE INDEX, CREATE SCHEMA and CREATE VIEW statements of PostgreSQL (also what pg_dump writes),
   MySQL (also mysqldump) and SQLite, and writes a diagram db physical. fromDbml(text, file) does the same from the
   language of dbdiagram.io. toSql(model, dialect, file) writes the CREATE lines of a physical diagram. Each
   returns { text, warnings, notes }: a warning says what was skipped, with the line and column of the file read.
   The same file gives the same text, byte for byte. */
(function (W) {
  'use strict';

  const DEFAULT_SCHEMAS = ['public', 'dbo', 'main'];
  const lc = (s) => String(s).toLowerCase();
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // ---------------------------------------------------------------------------------------------------------------
  // the tokens of SQL: { t: 'word' | 'id' (quoted name) | 'str' | 'num' | 'p', v, line, col, s, e }, in statements
  // (split at ";" or at the delimiter of a MySQL DELIMITER line)
  function sqlStatements(src) {
    const out = [];
    let cur = [], delim = ';', i = 0, line = 1, lineAt = 0, hidden = 0;
    const n = src.length;
    const push = () => { if (cur.length) out.push(cur); cur = []; };
    const adv = (k) => { for (let j = 0; j < k; j++) { if (src[i] === '\n') { line++; lineAt = i + 1; } i++; } };
    let sl = 1, sc = 1; // where the token being read starts
    const tok = (t, v, s) => cur.push({ t, v, line: sl, col: sc, s, e: i });
    while (i < n) {
      const c = src[i];
      if (i === lineAt) {
        const m = /^[ \t]*DELIMITER[ \t]+(\S+)[^\n]*/i.exec(src.slice(i, i + 200));
        if (m) { push(); delim = m[1]; adv(m[0].length); continue; }
      }
      if (/\s/.test(c)) { adv(1); continue; }
      if (c === '-' && src[i + 1] === '-') { while (i < n && src[i] !== '\n') adv(1); continue; }
      if (c === '#' && (src[i + 1] === ' ' || src[i + 1] === '\n' || src[i + 1] === '#')) { while (i < n && src[i] !== '\n') adv(1); continue; }
      if (c === '/' && src[i + 1] === '*') {
        const v = /^\/\*!\d*/.exec(src.slice(i, i + 12));
        if (v && v[0].length > 2) { hidden++; adv(v[0].length); continue; } // MySQL runs what is inside /*!50001 … */
        const end = src.indexOf('*/', i + 2);
        adv((end < 0 ? n : end + 2) - i); continue;
      }
      if (c === '*' && src[i + 1] === '/' && hidden) { hidden--; adv(2); continue; }
      if (src.startsWith(delim, i)) { adv(delim.length); push(); continue; }
      const s = i;
      sl = line; sc = i - lineAt + 1;
      if (c === "'") {
        adv(1);
        while (i < n && !(src[i] === "'" && src[i + 1] !== "'")) { if (src[i] === '\\' || (src[i] === "'" && src[i + 1] === "'")) adv(1); adv(1); }
        adv(1); tok('str', src.slice(s, i), s); continue;
      }
      if (c === '"' || c === '`') { const end = src.indexOf(c, i + 1); adv((end < 0 ? n : end + 1) - i); tok('id', src.slice(s + 1, i - 1), s); continue; }
      if (c === '[' && src[i + 1] !== ']' && !/[\w)\]]/.test(src[i - 1] || ' ')) { const end = src.indexOf(']', i + 1); adv((end < 0 ? n : end + 1) - i); tok('id', src.slice(s + 1, i - 1), s); continue; }
      const dq = /^\$([A-Za-z_]\w*)?\$/.exec(src.slice(i, i + 64));
      if (dq) { const end = src.indexOf(dq[0], i + dq[0].length); adv((end < 0 ? n : end + dq[0].length) - i); tok('str', src.slice(s, i), s); continue; }
      const num = /^\d+(\.\d+)?([eE][-+]?\d+)?/.exec(src.slice(i, i + 40));
      if (num) { adv(num[0].length); tok('num', num[0], s); continue; }
      const w = /^[\p{L}_][\p{L}\p{N}_$]*/u.exec(src.slice(i, i + 200));
      if (w) { adv(w[0].length); tok('word', w[0], s); continue; }
      const op = /^(::|>=|<=|<>|!=|\|\||->>|->)/.exec(src.slice(i, i + 3));
      adv(op ? op[0].length : 1); tok('p', op ? op[0] : c, s);
    }
    push();
    return out;
  }

  // a reader of one statement: the tokens, and the words of SQL in any case
  function cursor(toks, src) {
    let k = 0;
    const C = {
      get k() { return k; }, set k(v) { k = v; },
      peek: (d = 0) => toks[k + d],
      done: () => k >= toks.length,
      next: () => toks[k++],
      is: (w, d = 0) => { const t = toks[k + d]; return !!t && t.t === 'word' && lc(t.v) === lc(w); },
      isP: (p, d = 0) => { const t = toks[k + d]; return !!t && t.t === 'p' && t.v === p; },
      eat: (...ws) => { for (let j = 0; j < ws.length; j++) if (!C.is(ws[j], j)) return false; k += ws.length; return true; },
      eatP: (p) => (C.isP(p) ? (k++, true) : false),
      // a name: word or quoted, with its parts (a.b.c)
      name: () => {
        const parts = [];
        const t = toks[k];
        if (!t || (t.t !== 'word' && t.t !== 'id')) return null;
        parts.push(t.v); k++;
        while (C.isP('.') && toks[k + 1] && (toks[k + 1].t === 'word' || toks[k + 1].t === 'id')) { parts.push(toks[k + 1].v); k += 2; }
        return { parts, tok: t };
      },
      // from "(" to its ")": the tokens inside; k after the ")"
      group: () => {
        if (!C.isP('(')) return null;
        const from = ++k;
        let depth = 1;
        while (k < toks.length) { const t = toks[k]; if (t.t === 'p' && t.v === '(') depth++; else if (t.t === 'p' && t.v === ')' && --depth === 0) break; k++; }
        const inside = toks.slice(from, k);
        k++;
        return inside;
      },
      text: (a, b) => (a < b ? src.slice(toks[a].s, toks[b - 1].e).replace(/\s+/g, ' ').trim() : ''),
    };
    return C;
  }
  // an expression without the brackets around all of it, and without MySQL's back quotes: ((`total` >= 0)) is
  // total >= 0
  function bare(s) {
    s = s.replace(/`([^`]*)`/g, '$1');
    for (;;) {
      if (!s.startsWith('(') || !s.endsWith(')')) return s;
      let depth = 0, q = false, closes = -1;
      for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === "'") q = !q; if (q) continue; if (c === '(') depth++; if (c === ')' && --depth === 0) { closes = i; break; } }
      if (closes !== s.length - 1) return s;
      s = s.slice(1, -1).trim();
    }
  }
  // the pieces between commas at the top level
  const commas = (list) => {
    const out = [[]];
    let depth = 0;
    for (const t of list) {
      if (t.t === 'p' && t.v === '(') depth++;
      if (t.t === 'p' && t.v === ')') depth--;
      if (t.t === 'p' && t.v === ',' && !depth) { out.push([]); continue; }
      out[out.length - 1].push(t);
    }
    return out.filter((x) => x.length);
  };

  // ---------------------------------------------------------------------------------------------------------------
  // the tables found, before they are written: shared by SQL and DBML
  function makeDb(file, warnings) {
    const db = { tables: [], byKey: new Map(), schemas: [], groups: [], notes: [], warnings, file, title: null };
    // a name Wombat accepts: letters, digits and "_"
    db.safe = (name, line, col, what) => {
      let s = String(name).replace(/[^\p{L}\p{N}_]/gu, '_');
      if (!/^[\p{L}_]/u.test(s)) s = '_' + s;
      if (s !== name) warnings.push({ line, col, text: `the ${what} "${name}" is written ${s}: a name of Wombat has only letters, digits and _.` });
      return s;
    };
    db.key = (schema, name) => `${lc(schema || '')}.${lc(name)}`;
    db.defaults = DEFAULT_SCHEMAS.slice();
    db.split = (parts) => {
      const name = parts[parts.length - 1];
      let schema = parts.length > 1 ? parts[parts.length - 2] : null;
      if (schema && db.defaults.includes(lc(schema))) schema = null;
      return { schema, name };
    };
    db.find = (parts) => {
      const { schema, name } = db.split(parts);
      if (schema !== null && db.byKey.has(db.key(schema, name))) return db.byKey.get(db.key(schema, name));
      // sakila.film, when sakila is the database (MySQL's USE) and not a schema of this file
      if (schema !== null && db.schemas.some((x) => lc(x) === lc(schema))) return null;
      const exact = db.byKey.get(db.key(null, name));
      if (exact) return exact;
      const any = db.tables.filter((t) => lc(t.name) === lc(name));
      return any.length === 1 ? any[0] : null;
    };
    db.add = (parts, line, col, view) => {
      const { schema, name } = db.split(parts);
      if (db.byKey.has(db.key(schema, name))) return { dup: db.byKey.get(db.key(schema, name)) };
      const sch = schema ? db.safe(schema, line, col, 'schema') : null;
      if (sch && !db.schemas.includes(sch)) db.schemas.push(sch);
      const t = { schema: sch, name: db.safe(name, line, col, view ? 'view' : 'table'), raw: name, cols: [], pk: null, uniques: [], indexes: [], checks: [], fks: [], view: !!view, from: [], line, col };
      db.tables.push(t); db.byKey.set(db.key(schema, name), t);
      return t;
    };
    db.col = (t, name) => t.cols.find((c) => lc(c.raw) === lc(name));
    return db;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // reading SQL
  const TYPE_STOP = ['not', 'null', 'primary', 'unique', 'references', 'default', 'check', 'constraint', 'collate', 'generated', 'auto_increment', 'autoincrement', 'comment', 'on', 'charset', 'as', 'identity', 'visible', 'invisible', 'storage', 'compression', 'key'];
  const TYPE_NAMES = [[/^character varying/, 'varchar'], [/^timestamp without time zone/, 'timestamp'], [/^timestamp with time zone/, 'timestamptz'], [/^time without time zone/, 'time'], [/^time with time zone/, 'timetz']];
  const SERIAL = { int: 'serial', integer: 'serial', int4: 'serial', bigint: 'bigserial', int8: 'bigserial', smallint: 'smallserial', int2: 'smallserial' };

  // the text of a type: the words in lower case, the strings as written, no spaces around brackets
  function typeText(list) {
    let s = '';
    list.forEach((t, j) => {
      const v = t.t === 'word' ? lc(t.v) : t.t === 'id' ? t.v : t.v;
      const prev = list[j - 1];
      if (j && (t.t === 'word' || t.t === 'id') && prev && (prev.t === 'word' || prev.t === 'id' || (prev.t === 'p' && prev.v === ')'))) s += ' ';
      s += v;
    });
    for (const [re, to] of TYPE_NAMES) s = s.replace(re, to);
    // a type of a schema (public.year): the default schema is left out
    s = s.replace(/^(public|dbo|main)\./, '');
    return s;
  }

  function fromSql(text, file = 'schema.sql') {
    const warnings = [];
    const db = makeDb(file, warnings);
    const skipped = new Map();
    const skip = (kind) => skipped.set(kind, (skipped.get(kind) || 0) + 1);
    const warn = (t, msg) => warnings.push({ line: t ? t.line : 1, col: t ? t.col : 1, text: msg });
    const partitions = new Set();
    const pending = []; // ALTER TABLE and CREATE INDEX of tables written later, and views (read at the end)

    // DEFAULT x, x::type, f(…), (…), -1: the tokens of the value; k after it
    function readDefault(C) {
      const a = C.k;
      if (C.isP('-') || C.isP('+')) C.next();
      if (C.isP('(')) C.group();
      else if (C.peek() && C.peek().t === 'word' && C.isP('(', 1)) { C.next(); C.group(); }
      else C.next();
      while (C.isP('::')) {
        C.next();
        while (C.peek() && (C.peek().t === 'word' || C.peek().t === 'id') && !TYPE_STOP.includes(lc(C.peek().v))) { C.next(); if (C.isP('.')) C.next(); }
        if (C.isP('(')) C.group();
        if (C.isP('[') && C.isP(']', 1)) C.k += 2;
      }
      return { a, b: C.k };
    }
    const defaultValue = (C, a, b) => {
      let s = C.text(a, b);
      if (/^null$/i.test(s)) return { value: null };
      if (/^nextval\s*\(/i.test(s)) return { serial: true };
      s = s.replace(/::[\w\s."]+(\[\])?(\(\d+\))?/g, '').trim(); // the casts of PostgreSQL: 'G'::mpaa_rating
      return { value: bare(s) };
    };

    // a column: name type constraints
    function readColumn(C, t, first) {
      const nameTok = C.next();
      const a = C.k;
      let depth = 0;
      while (!C.done()) {
        const x = C.peek();
        if (x.t === 'p' && x.v === '(') depth++;
        if (x.t === 'p' && x.v === ')') depth--;
        if (!depth && x.t === 'word' && TYPE_STOP.includes(lc(x.v)) && !(lc(x.v) === 'key' && C.k === a)) break;
        if (!depth && x.t === 'word' && lc(x.v) === 'character' && C.is('set', 1)) break;
        C.next();
      }
      const type = typeText(tokensOf(C, a, C.k)) || 'any'; // SQLite allows a column with no type
      const exists = db.col(t, nameTok.v);
      if (exists) { warn(nameTok, `the column "${nameTok.v}" is twice in ${t.raw}: the second one is skipped.`); return; }
      const c = { name: db.safe(nameTok.v, nameTok.line, nameTok.col, 'column'), raw: nameTok.v, type, notNull: false, pk: false, unique: false, def: null, fk: null, line: nameTok.line };
      t.cols.push(c);
      let cname = null;
      while (!C.done()) {
        if (C.eat('not', 'null')) c.notNull = true;
        else if (C.eat('null')) {}
        else if (C.eat('primary', 'key')) { c.pk = true; C.eat('asc') || C.eat('desc'); C.eat('autoincrement'); }
        else if (C.eat('unique')) { C.eat('key'); c.unique = true; }
        else if (C.eat('references')) { const ref = readRef(C); if (ref) t.fks.push({ cols: [c.raw], ref, tok: nameTok }); }
        else if (C.eat('default')) { const { a: da, b: db2 } = readDefault(C); const d = defaultValue(C, da, db2); if (d.serial) c.serial = true; else c.def = d.value; }
        else if (C.eat('check')) { const g = C.group(); if (g) t.checks.push({ name: cname, expr: exprText(g), tok: nameTok }); cname = null; }
        else if (C.eat('constraint')) { const nm = C.name(); cname = nm ? nm.parts.join('.') : null; }
        else if (C.eat('collate')) C.name();
        else if (C.eat('generated')) { C.eat('always') || C.eat('by', 'default'); if (C.eat('as', 'identity')) { if (C.isP('(')) C.group(); } else if (C.eat('as')) { C.group(); C.eat('stored') || C.eat('virtual'); } }
        else if (C.eat('as')) { C.group(); C.eat('stored') || C.eat('virtual'); }
        else if (C.eat('auto_increment') || C.eat('autoincrement') || C.eat('identity')) { if (C.isP('(')) C.group(); }
        else if (C.eat('comment')) C.next();
        else if (C.eat('on', 'update')) readDefault(C);
        else if (C.eat('character', 'set') || C.eat('charset')) C.name();
        else if (C.eat('visible') || C.eat('invisible')) {}
        else { warn(C.peek(), `"${C.peek().v}" in the column ${t.raw}.${nameTok.v} is not understood: the rest of the column is skipped.`); break; }
      }
    }
    const tokensOf = (C, a, b) => { const out = []; const save = C.k; C.k = a; while (C.k < b) out.push(C.next()); C.k = save; return out; };
    const exprText = (g) => (g.length ? bare(text.slice(g[0].s, g[g.length - 1].e).replace(/\s+/g, ' ').trim()) : '');
    // REFERENCES t [(a, b)] [MATCH …] [ON DELETE …]
    function readRef(C) {
      const nm = C.name();
      if (!nm) return null;
      const g = C.isP('(') ? C.group() : null;
      const cols = g ? commas(g).map((p) => p[0].v) : null;
      while (!C.done()) {
        if (C.eat('match')) C.next();
        else if (C.eat('on', 'delete') || C.eat('on', 'update')) { if (!(C.eat('no', 'action') || C.eat('set', 'null') || C.eat('set', 'default'))) C.next(); }
        else if (C.eat('deferrable') || C.eat('not', 'deferrable') || C.eat('initially', 'deferred') || C.eat('initially', 'immediate')) {}
        else break;
      }
      return { parts: nm.parts, cols, tok: nm.tok };
    }
    const names = (g) => commas(g).map((p) => p[0]).filter((x) => x && (x.t === 'word' || x.t === 'id'));
    // a constraint of a table: PRIMARY KEY (…), UNIQUE (…), FOREIGN KEY (…) REFERENCES …, CHECK (…), KEY name (…)
    function readConstraint(C, t, cname) {
      const at = C.peek();
      if (C.eat('primary', 'key')) { const g = C.group(); if (g) { if (t.pk) warn(at, `${t.raw} has two primary keys: the second one is skipped.`); else t.pk = names(g).map((x) => x.v); } return true; }
      if (C.is('unique')) {
        C.next(); C.eat('key') || C.eat('index');
        if (!C.isP('(')) C.name();
        const g = C.group(); if (g) t.uniques.push(names(g).map((x) => x.v));
        return true;
      }
      if (C.eat('foreign', 'key')) {
        if (!C.isP('(')) C.name();
        const g = C.group();
        if (!g || !C.eat('references')) { warn(at, `the foreign key of ${t.raw} is not understood: it is skipped.`); return true; }
        const ref = readRef(C);
        if (ref) t.fks.push({ cols: names(g).map((x) => x.v), ref, tok: at });
        return true;
      }
      if (C.eat('check')) { const g = C.group(); if (g) t.checks.push({ name: cname, expr: exprText(g), tok: at }); C.eat('no', 'inherit'); return true; }
      const listAt = (d) => C.isP('(', d) && C.peek(d + 1) && (C.peek(d + 1).t === 'word' || C.peek(d + 1).t === 'id');
      const named = (d) => listAt(d) || (C.peek(d) && (C.peek(d).t === 'word' || C.peek(d).t === 'id') && listAt(d + 1));
      const kw = (d) => C.is('key', d) || C.is('index', d);
      if (((C.is('key') || C.is('index')) && named(1)) || ((C.is('fulltext') || C.is('spatial')) && (named(1) || (kw(1) && named(2))))) {
        C.next(); C.eat('key') || C.eat('index');
        let nm = null;
        if (!C.isP('(')) { const x = C.name(); nm = x ? x.parts.join('_') : null; }
        const g = C.group();
        if (g) addIndex(t, nm, g, at, false);
        return true;
      }
      if (C.is('exclude')) { warn(at, `the EXCLUDE constraint of ${t.raw} is not drawn: it is skipped.`); return true; }
      return false;
    }
    function addIndex(t, name, g, at, unique) {
      const cols = [];
      for (const p of commas(g)) {
        const x = p[0];
        // a column, maybe with a length (MySQL: name(10)), an order (DESC) or an operator class (vector_cosine_ops)
        const plain = (x.t === 'word' || x.t === 'id') && (p.length === 1 || (p[1].t === 'p' && p[1].v === '(' && p[2] && p[2].t === 'num') || p.slice(1).every((y) => y.t === 'word' || y.t === 'id' || (y.t === 'p' && y.v === '.')));
        if (!plain) { warn(at, `the index ${name || ''} of ${t.raw} is on an expression (${exprText(p)}), which a diagram does not show: it is skipped.`.replace('index  of', 'index of')); return; }
        cols.push(x.v);
      }
      if (unique) t.uniques.push(cols);
      else t.indexes.push({ name, cols });
    }

    function createTable(C, first) {
      C.eat('if', 'not', 'exists');
      const nm = C.name();
      if (!nm) { warn(first, 'a CREATE TABLE with no name: it is skipped.'); return; }
      if (C.eat('partition', 'of')) { partitions.add(lc(nm.parts.join('.'))); skip('CREATE TABLE … PARTITION OF'); return; }
      if (C.is('as') || C.is('like')) { warn(first, `the table ${nm.parts.join('.')} is made from a query or another table (${C.peek().v.toUpperCase()}), which Wombat does not read: it is skipped.`); return; }
      const g = C.group();
      if (!g) { warn(first, `the table ${nm.parts.join('.')} has no columns in brackets: it is skipped.`); return; }
      const t = db.add(nm.parts, nm.tok.line, nm.tok.col, false);
      if (t.dup) { warn(nm.tok, `the table ${nm.parts.join('.')} is created twice: the second one is skipped.`); return; }
      for (const piece of commas(g)) {
        const P = cursor(piece, text);
        let cname = null;
        if (P.eat('constraint')) { const x = P.name(); cname = x ? x.parts.join('.') : null; }
        if (readConstraint(P, t, cname)) continue;
        if (P.is('like')) { warn(P.peek(), `LIKE in the table ${t.raw} is not read: its columns are not drawn.`); continue; }
        if (P.peek() && (P.peek().t === 'word' || P.peek().t === 'id')) readColumn(P, t, true);
      }
    }

    function alterTable(C, first) {
      C.eat('if', 'exists'); C.eat('only');
      const nm = C.name();
      if (!nm) return skip('ALTER TABLE');
      const t = db.find(nm.parts);
      const actions = commas(C.rest());
      if (!t) {
        const adds = actions.some((p) => p[0] && p[0].t === 'word' && lc(p[0].v) === 'add');
        if (adds && !partitions.has(lc(nm.parts.join('.')))) warn(nm.tok, `ALTER TABLE ${nm.parts.join('.')}: there is no such table above. It is skipped.`);
        else skip('ALTER TABLE of a sequence, a view or a partition');
        return;
      }
      for (const piece of actions) {
        const P = cursor(piece, text);
        if (P.eat('attach', 'partition')) { const x = P.name(); if (x) { const sp = db.split(x.parts); partitions.add(db.key(sp.schema, sp.name)); } continue; }
        if (P.eat('add')) {
          let cname = null;
          if (P.eat('constraint')) { const x = P.name(); cname = x ? x.parts.join('.') : null; }
          if (readConstraint(P, t, cname)) continue;
          P.eat('column'); P.eat('if', 'not', 'exists');
          if (P.peek()) readColumn(P, t, false);
        } else if (P.eat('alter')) {
          P.eat('column');
          const x = P.next(), c = x && db.col(t, x.v);
          if (!c) continue;
          if (P.eat('set', 'default')) { const { a, b } = readDefault(P); const d = defaultValue(P, a, b); if (d.serial) c.serial = true; else c.def = d.value; }
          else if (P.eat('set', 'not', 'null')) c.notNull = true;
          else if (P.eat('drop', 'not', 'null')) c.notNull = false;
        }
        // OWNER TO, ATTACH PARTITION, ENABLE TRIGGER…: nothing to draw
      }
    }

    function createIndex(C, first, unique) {
      C.eat('concurrently'); C.eat('if', 'not', 'exists');
      let name = null;
      if (!C.is('on')) { const x = C.name(); name = x ? x.parts[x.parts.length - 1] : null; }
      if (!C.eat('on')) return warn(first, 'a CREATE INDEX with no ON: it is skipped.');
      C.eat('only');
      const nm = C.name();
      if (C.eat('using')) C.next();
      const g = C.group();
      const t = nm && db.find(nm.parts);
      if (!t || !g) {
        if (nm && pending.some((v) => lc(v.nm.parts.join('.')) === lc(nm.parts.join('.')))) return skip('CREATE INDEX of a materialized view');
        if (nm && partitions.has(lc(nm.parts.join('.')))) return skip('CREATE INDEX of a partition'); return warn(first, `the index ${name ? name + ' ' : ''}is on a table that is not above (${nm ? nm.parts.join('.') : '?'}): it is skipped.`); }
      addIndex(t, name ? db.safe(name, first.line, first.col, 'index') : null, g, first, unique);
    }

    // CREATE VIEW v [(a, b)] AS SELECT …: its columns, and the tables of FROM and JOIN
    function createView(C, first) {
      const nm = C.name();
      if (!nm) return warn(first, 'a CREATE VIEW with no name: it is skipped.');
      const given = C.isP('(') ? names(C.group()).map((x) => x.v) : null;
      while (!C.done() && !C.is('as')) C.next();
      C.eat('as');
      pending.push({ nm, given, toks: C.rest(), first });
    }
    function readView({ nm, given, toks, first }) {
      const t = db.add(nm.parts, nm.tok.line, nm.tok.col, true);
      if (t.dup) return warn(nm.tok, `the name ${nm.parts.join('.')} is used twice: the view is skipped.`);
      // the tables of FROM and JOIN, at any depth outside the brackets of a function, with their short names
      const alias = new Map(), from = [];
      for (let j = 0; j < toks.length; j++) {
        const x = toks[j];
        if (!(x.t === 'word' && ['from', 'join'].includes(lc(x.v)))) continue;
        let k = j + 1;
        while (toks[k] && toks[k].t === 'p' && toks[k].v === '(' && !(toks[k + 1] && toks[k + 1].t === 'word' && lc(toks[k + 1].v) === 'select')) k++;
        for (;;) {
          const y = toks[k];
          if (!y || !(y.t === 'word' || y.t === 'id') || (y.t === 'word' && ['select', 'lateral'].includes(lc(y.v)))) break;
          const parts = [y.v]; k++;
          while (toks[k] && toks[k].t === 'p' && toks[k].v === '.' && toks[k + 1]) { parts.push(toks[k + 1].v); k += 2; }
          if (toks[k] && toks[k].t === 'p' && toks[k].v === '(') break; // a function
          const tab = db.find(parts);
          let al = null;
          if (toks[k] && toks[k].t === 'word' && lc(toks[k].v) === 'as') k++;
          if (toks[k] && (toks[k].t === 'id' || (toks[k].t === 'word' && !['on', 'using', 'where', 'join', 'left', 'right', 'inner', 'outer', 'full', 'cross', 'natural', 'group', 'order', 'limit', 'union', 'having', 'window', 'with'].includes(lc(toks[k].v))))) { al = toks[k].v; k++; }
          if (tab && tab !== t) { if (!from.includes(tab)) from.push(tab); alias.set(lc(al || parts[parts.length - 1]), tab); }
          else if (!tab) warn(y, `the view ${t.raw} reads ${parts.join('.')}, which is not a table above: it is left out of from=.`);
          if (toks[k] && toks[k].t === 'p' && toks[k].v === ',') { k++; continue; }
          break;
        }
      }
      t.from = from;
      // the columns: the list after the first SELECT, up to its FROM
      const sel = toks.findIndex((x) => x.t === 'word' && lc(x.v) === 'select');
      let end = sel + 1, depth = 0;
      for (; end < toks.length; end++) { const x = toks[end]; if (x.t === 'p' && x.v === '(') depth++; if (x.t === 'p' && x.v === ')') depth--; if (!depth && x.t === 'word' && lc(x.v) === 'from') break; }
      let list = sel < 0 ? [] : toks.slice(sel + 1, end);
      if (list[0] && list[0].t === 'word' && lc(list[0].v) === 'distinct') list = list.slice(1);
      const items = commas(list);
      items.forEach((p, j) => {
        let name = null, type = '';
        const last = p[p.length - 1];
        if (last.t === 'p' && last.v === '*') { if (!given) warn(last, `the view ${t.raw} has a "*": its columns are not known, and are not drawn.`); return; }
        if (p.length >= 2 && p[p.length - 2].t === 'word' && lc(p[p.length - 2].v) === 'as') name = last.v;
        else if (p.length >= 2 && (last.t === 'word' || last.t === 'id') && !(p[p.length - 2].t === 'p' && p[p.length - 2].v === '.')) name = last.v;
        const ref = p.slice(0, name && p.length >= 2 && lc(p[p.length - 2].v) === 'as' ? -2 : name && p.length > 1 ? -1 : p.length);
        if (ref.length === 1 && (ref[0].t === 'word' || ref[0].t === 'id')) { name = name || ref[0].v; for (const tab of from) { const c = db.col(tab, ref[0].v); if (c) { type = c.type; break; } } }
        else if (ref.length === 3 && ref[1].t === 'p' && ref[1].v === '.') { name = name || ref[2].v; const tab = alias.get(lc(ref[0].v)); const c = tab && db.col(tab, ref[2].v); if (c) type = c.type; }
        if (given && given[j]) name = given[j];
        if (!name) { warn(p[0], `a column of the view ${t.raw} has no name (${exprText(p)}): it is not drawn. Give it one with AS.`); return; }
        if (db.col(t, name)) return;
        t.cols.push({ name: db.safe(name, p[0].line, p[0].col, 'column'), raw: name, type: type.replace(/serial$/, (s) => (s === 'bigserial' ? 'bigint' : s === 'smallserial' ? 'smallint' : 'integer')), notNull: false, pk: false, unique: false, def: null, fk: null });
      });
      if (!t.from.length) warn(first, `the view ${t.raw} reads no table of this file: it is drawn with no arrows.`);
    }

    // ---- the statements ----
    for (const toks of sqlStatements(text)) {
      const C = cursor(toks, text);
      C.rest = () => { const out = toks.slice(C.k); C.k = toks.length; return out; };
      const first = toks[0];
      if (first.t !== 'word') { skip('other'); continue; }
      const w = (j) => (toks[j] && toks[j].t === 'word' ? lc(toks[j].v) : '');
      if (C.eat('create')) {
        C.eat('or', 'replace');
        while (['temp', 'temporary', 'unlogged', 'global', 'local'].includes(w(C.k))) C.next();
        // MySQL: ALGORITHM=…, DEFINER=…, SQL SECURITY …
        while (C.is('algorithm') || C.is('definer') || C.is('sql')) { if (C.eat('sql', 'security')) C.next(); else { C.next(); C.eatP('='); C.next(); if (C.isP('@')) { C.next(); C.next(); } } }
        if (C.eat('table')) createTable(C, first);
        else if (C.eat('unique', 'index')) createIndex(C, first, true);
        else if (C.eat('index')) createIndex(C, first, false);
        else if (C.eat('materialized', 'view') || C.eat('view')) createView(C, first);
        else if (C.eat('schema') || C.eat('database')) { C.eat('if', 'not', 'exists'); skip(`CREATE ${w(1).toUpperCase()}`); }
        else skip(`CREATE ${(toks[C.k] ? toks[C.k].v : '').toUpperCase()}`);
      } else if (C.eat('alter', 'table')) alterTable(C, first);
      else if (C.eat('use')) { const x = C.name(); if (x) db.defaults.push(lc(x.parts[0])); skip('USE'); }
      else skip(first.v.toUpperCase());
    }
    // the partitions of a table (pg_dump: CREATE TABLE, then ATTACH PARTITION) are left out: the table says it all
    for (const t of db.tables.filter((x) => partitions.has(db.key(x.schema, x.raw)))) { db.tables.splice(db.tables.indexOf(t), 1); db.byKey.delete(db.key(t.schema, t.raw)); skip('a partition of a table'); }
    for (const v of pending) readView(v);
    if (!db.tables.length) warnings.push({ line: 1, col: 1, text: 'there is no CREATE TABLE in this file: the diagram is empty.' });
    const notes = [];
    if (skipped.size) notes.push(`skipped (nothing to draw): ${[...skipped].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, v]) => (v > 1 ? `${k} ×${v}` : k)).join(', ')}`);
    return finish(db, file, '--from-sql', notes);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // the keys and the foreign keys, checked and put on the columns; then the text of the diagram
  function finish(db, file, how, notes) {
    const W_ = db.warnings;
    for (const t of db.tables) {
      if (t.view) continue;
      for (const c of t.cols) if (c.serial) { const base = lc(c.type); c.type = SERIAL[base] || c.type; }
      if (t.pk) {
        const cols = t.pk.map((r) => db.col(t, r)).filter(Boolean);
        if (cols.length !== t.pk.length) W_.push({ line: t.line, col: t.col, text: `the primary key of ${t.raw} names a column it does not have: it is skipped.` });
        else if (cols.length === 1) cols[0].pk = true;
        else t.pkCols = cols;
      }
      t.uniqueLists = [];
      for (const u of t.uniques) {
        const cols = u.map((r) => db.col(t, r));
        if (cols.some((c) => !c)) { W_.push({ line: t.line, col: t.col, text: `a unique list of ${t.raw} names a column it does not have: it is skipped.` }); continue; }
        if (cols.length === 1) { if (!cols[0].pk) cols[0].unique = true; }
        else t.uniqueLists.push(cols);
      }
      for (const ix of t.indexes) ix.colsOk = ix.cols.map((r) => db.col(t, r));
      t.indexes = t.indexes.filter((ix) => { if (ix.colsOk.some((c) => !c)) { W_.push({ line: t.line, col: t.col, text: `the index ${ix.name ? ix.name + ' ' : ''}of ${t.raw} names ${ix.cols.find((r) => !db.col(t, r))}, which is not a column of the table: it is skipped.` }); return false; } return true; });
      for (const f of t.fks) {
        const p = db.find(f.ref.parts);
        if (!p || p.view) { W_.push({ line: f.ref.tok.line, col: f.ref.tok.col, text: `${t.raw} points to ${f.ref.parts.join('.')}, which is not a table of this file: the foreign key is left out.` }); continue; }
        let targets = f.ref.cols;
        if (!targets) targets = p.pkCols ? p.pkCols.map((c) => c.raw) : p.cols.filter((c) => c.pk).map((c) => c.raw);
        if (!targets || targets.length !== f.cols.length) { W_.push({ line: f.tok.line, col: f.tok.col, text: `the foreign key of ${t.raw} to ${p.raw} does not say which columns it points to: it is left out.` }); continue; }
        f.cols.forEach((r, j) => {
          const c = db.col(t, r), tc = db.col(p, targets[j]);
          if (!c || !tc) { W_.push({ line: f.tok.line, col: f.tok.col, text: `the foreign key ${t.raw}.${r} -> ${p.raw}.${targets[j]} names a column that does not exist: it is left out.` }); return; }
          if (c.fk) return;
          c.fk = { table: p, col: tc };
        });
      }
    }
    // ---- the text ----
    const q = (s) => (/^[^\s"]+$/.test(s) && !/[{};#]/.test(s) ? s : `"${String(s).replace(/"/g, "'")}"`);
    const ref = (t) => (t.schema ? `${t.schema}.${t.name}` : t.name);
    const colLine = (c) => {
      const out = [c.name];
      if (c.type) out.push(q(c.type));
      if (c.pk) out.push('pk');
      if (c.unique) out.push('unique');
      if (c.notNull && !c.pk) out.push('not null');
      if (c.fk) out.push(`fk=${ref(c.fk.table)}.${c.fk.col.name}`);
      if (c.def !== null && c.def !== undefined && c.def !== '') out.push(`default=${q(c.def)}`);
      return out.join(' ');
    };
    const tableText = (t, pad) => {
      const L = [];
      if (t.view) L.push(`${pad}view ${t.name}${t.from.length ? ` from=${t.from.map((x) => (x.schema && x.schema !== t.schema ? ref(x) : x.name)).join(',')}` : ''} {`);
      else L.push(`${pad}table ${t.name} {`);
      for (const c of t.cols) L.push(`${pad}  ${colLine(c)}`);
      if (t.pkCols) L.push(`${pad}  pk (${t.pkCols.map((c) => c.name).join(', ')})`);
      for (const u of t.uniqueLists || []) L.push(`${pad}  unique (${u.map((c) => c.name).join(', ')})`);
      for (const ix of t.indexes) L.push(`${pad}  index ${ix.name ? db.safe(ix.name, t.line, t.col, 'index') + ' ' : ''}(${ix.colsOk.map((c) => c.name).join(', ')})`);
      for (const k of t.checks) L.push(`${pad}  check ${k.name ? db.safe(k.name, k.tok.line, k.tok.col, 'check') + ' ' : ''}(${k.expr})`);
      L.push(`${pad}}`);
      return L.join('\n');
    };
    // a view with no from= cannot be written: it becomes a table of its columns? No: a view without from is left
    // out, with its warning already said
    const kept = db.tables.filter((t) => !t.view || t.from.length);
    const counts = [plural(kept.filter((t) => !t.view).length, 'table'), kept.some((t) => t.view) ? plural(kept.filter((t) => t.view).length, 'view') : ''].filter(Boolean).join(', ');
    const base = String(file).replace(/^.*[\\/]/, '');
    const out = [`diagram db physical "${(db.title || base.replace(/\.[^.]+$/, '')).replace(/"/g, "'")}"`, `# From ${base} by wombat ${how} (${counts}).`];
    const done = new Set();
    const inGroup = new Map();
    for (const g of db.groups) for (const t of g.tables) if (!t.schema) inGroup.set(t, g);
    for (const t of kept) {
      if (done.has(t)) continue;
      out.push('');
      if (t.schema) {
        const all = kept.filter((x) => x.schema === t.schema);
        out.push(`schema ${t.schema} {`, all.map((x) => tableText(x, '  ')).join('\n'), '}');
        all.forEach((x) => done.add(x));
      } else if (inGroup.has(t)) {
        const g = inGroup.get(t), all = kept.filter((x) => inGroup.get(x) === g);
        out.push(`group ${g.name} {`, all.map((x) => tableText(x, '  ')).join('\n'), '}');
        all.forEach((x) => done.add(x));
      } else { out.push(tableText(t, '')); done.add(t); }
    }
    for (const n of db.notes) if (kept.includes(n.table)) out.push(`note "${n.text.replace(/"/g, "'").replace(/\n/g, ' ')}" on ${ref(n.table)}`);
    W_.sort((a, b) => a.line - b.line || a.col - b.col);
    return { text: out.join('\n') + '\n', warnings: W_, notes, tables: kept.length, counts };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // reading DBML (dbdiagram.io)
  function dbmlTokens(src) {
    const out = [];
    let i = 0, line = 1, lineAt = 0;
    const n = src.length;
    const adv = (k) => { for (let j = 0; j < k; j++) { if (src[i] === '\n') { line++; lineAt = i + 1; } i++; } };
    while (i < n) {
      const c = src[i], s = i, l = line, col = i - lineAt + 1;
      const tok = (t, v) => out.push({ t, v, line: l, col });
      if (c === '\n') { tok('nl', '\n'); adv(1); continue; }
      if (/\s/.test(c)) { adv(1); continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') adv(1); continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); adv((e < 0 ? n : e + 2) - i); continue; }
      if (src.startsWith("'''", i)) { const e = src.indexOf("'''", i + 3); adv((e < 0 ? n : e + 3) - i); tok('str', src.slice(s + 3, i - 3)); continue; }
      if (c === "'" || c === '"') { adv(1); while (i < n && src[i] !== c) { if (src[i] === '\\') adv(1); adv(1); } adv(1); tok(c === '"' ? 'id' : 'str', src.slice(s + 1, i - 1)); continue; }
      if (c === '`') { const e = src.indexOf('`', i + 1); adv((e < 0 ? n : e + 1) - i); tok('expr', src.slice(s + 1, i - 1)); continue; }
      const w = /^[\p{L}\p{N}_$]+/u.exec(src.slice(i, i + 200));
      if (w) { adv(w[0].length); tok('word', w[0]); continue; }
      const op = /^(<>|[<>\-{}[\]():,.])/.exec(src.slice(i, i + 2));
      adv(op ? op[0].length : 1); tok('p', op ? op[0] : c);
    }
    return out;
  }

  function fromDbml(text, file = 'schema.dbml') {
    const warnings = [];
    const db = makeDb(file, warnings);
    const toks = dbmlTokens(text);
    const warn = (t, msg) => warnings.push({ line: t ? t.line : 1, col: t ? t.col : 1, text: msg });
    const aliases = new Map(), refs = [], groups = [];
    let k = 0;
    const peek = (d = 0) => toks[k + d];
    const isW = (w, d = 0) => peek(d) && peek(d).t === 'word' && lc(peek(d).v) === lc(w);
    const isP = (p, d = 0) => peek(d) && peek(d).t === 'p' && peek(d).v === p;
    const skipNl = () => { while (peek() && peek().t === 'nl') k++; };
    const name = () => { const parts = []; if (!peek() || !['word', 'id'].includes(peek().t)) return null; const tok = peek(); parts.push(toks[k++].v); while (isP('.') && peek(1) && ['word', 'id'].includes(peek(1).t)) { parts.push(peek(1).v); k += 2; } return { parts, tok }; };
    // { … } with the depth: k after the "}"
    const block = () => { const from = k + 1; let depth = 0; for (; k < toks.length; k++) { if (isP('{')) depth++; else if (isP('}') && --depth === 0) break; } const inside = toks.slice(from, k); k++; return inside; };
    const bracket = () => { const from = k + 1; let depth = 0; for (; k < toks.length; k++) { if (isP('[')) depth++; else if (isP(']') && --depth === 0) break; } const inside = toks.slice(from, k); k++; return inside; };
    const lines = (list) => { const out = [[]]; let depth = 0; for (const t of list) { if (t.t === 'p' && '{[('.includes(t.v)) depth++; if (t.t === 'p' && '}])'.includes(t.v)) depth--; if (t.t === 'nl' && !depth) { out.push([]); continue; } out[out.length - 1].push(t); } return out.map((x) => { while (x.length && x[0].t === 'nl') x.shift(); while (x.length && x[x.length - 1].t === 'nl') x.pop(); return x; }).filter((x) => x.length); };
    const settingsOf = (list) => commas(list.map((t) => (t.t === 'p' && t.v === ',' ? { t: 'p', v: ',' } : t))).map((p) => ({ key: p[0] ? lc(p[0].v) : '', toks: p }));
    // a ref: a.b > c.d, or a.(b, c) > d.(e, f)
    const refEnd = (list, j) => {
      const parts = [];
      while (list[j] && ['word', 'id'].includes(list[j].t)) { parts.push(list[j].v); j++; if (list[j] && list[j].t === 'p' && list[j].v === '.') j++; else break; }
      let cols;
      if (list[j] && list[j].t === 'p' && list[j].v === '(') { cols = []; j++; while (list[j] && !(list[j].t === 'p' && list[j].v === ')')) { if (list[j].t !== 'p') cols.push(list[j].v); j++; } j++; }
      else cols = [parts.pop()];
      return { end: { parts, cols }, j };
    };
    const readRefText = (list, tok) => {
      const a = refEnd(list, 0);
      const op = list[a.j];
      if (!op || op.t !== 'p' || !['<', '>', '-', '<>'].includes(op.v)) { warn(tok, 'a Ref is not understood: write it as posts.user_id > users.id'); return; }
      const b = refEnd(list, a.j + 1);
      refs.push({ a: a.end, b: b.end, op: op.v, tok });
    };

    while (k < toks.length) {
      skipNl();
      const t = peek();
      if (!t) break;
      if (isW('project')) { k++; const nm = name(); if (nm) db.title = nm.parts.join('.'); if (isP('{')) block(); continue; }
      if (isW('table')) {
        k++;
        const nm = name();
        if (!nm) { warn(t, 'a Table with no name: it is skipped.'); if (isP('{')) block(); continue; }
        let alias = null;
        if (isW('as')) { k++; alias = peek().v; k++; }
        if (isP('[')) bracket();
        const T = db.add(nm.parts, nm.tok.line, nm.tok.col, false);
        if (T.dup) { warn(nm.tok, `the table ${nm.parts.join('.')} is written twice: the second one is skipped.`); block(); continue; }
        if (alias) aliases.set(lc(alias), T);
        for (const L of lines(block())) {
          const x = L[0];
          if (!(x.t === 'word' && lc(x.v) === 'indexes')) { for (let j = L.length - 1; j >= 0; j--) if (L[j].t === 'nl') L.splice(j, 1); }
          if (x.t === 'word' && lc(x.v) === 'indexes' && L.some((y) => y.t === 'p' && y.v === '{')) {
            const inner = L.slice(L.findIndex((y) => y.t === 'p' && y.v === '{') + 1, -1);
            for (const IL of lines(inner)) {
              const bi = IL.findIndex((y) => y.t === 'p' && y.v === '[');
              const head = bi < 0 ? IL : IL.slice(0, bi);
              const sets = bi < 0 ? [] : settingsOf(IL.slice(bi + 1, -1));
              if (head.some((y) => y.t === 'expr')) { warn(IL[0], `an index of ${T.raw} is on an expression, which a diagram does not show: it is skipped.`); continue; }
              const cols = head.filter((y) => y.t === 'word' || y.t === 'id').map((y) => y.v);
              const nmSet = sets.find((s) => s.key === 'name');
              if (sets.some((s) => s.key === 'pk')) T.pk = cols;
              else if (sets.some((s) => s.key === 'unique')) T.uniques.push(cols);
              else T.indexes.push({ name: nmSet && nmSet.toks[2] ? nmSet.toks[2].v : null, cols });
            }
            continue;
          }
          if (x.t === 'word' && lc(x.v) === 'note') { const s = L.find((y) => y.t === 'str'); if (s) db.notes.push({ table: T, text: s.v }); continue; }
          if (!['word', 'id'].includes(x.t)) continue;
          const bi = L.findIndex((y) => y.t === 'p' && y.v === '[');
          const typeToks = (bi < 0 ? L : L.slice(0, bi)).slice(1);
          const c = { name: db.safe(x.v, x.line, x.col, 'column'), raw: x.v, type: typeToks.length ? typeText(typeToks.map((y) => (y.t === 'id' ? { t: 'word', v: y.v } : y))) : '', notNull: false, pk: false, unique: false, def: null, fk: null, line: x.line };
          if (db.col(T, x.v)) { warn(x, `the column "${x.v}" is twice in ${T.raw}: the second one is skipped.`); continue; }
          T.cols.push(c);
          if (bi < 0) continue;
          for (const s of settingsOf(L.slice(bi + 1, -1))) {
            if (s.key === 'pk' || (s.key === 'primary' && s.toks[1] && lc(s.toks[1].v) === 'key')) c.pk = true;
            else if (s.key === 'not' && s.toks[1] && lc(s.toks[1].v) === 'null') c.notNull = true;
            else if (s.key === 'unique') c.unique = true;
            else if (s.key === 'increment') c.serial = true;
            else if (s.key === 'default') { const v = s.toks[2]; if (v) c.def = v.t === 'str' ? `'${v.v}'` : v.t === 'expr' ? v.v : s.toks.slice(2).map((y) => y.v).join(''); }
            else if (s.key === 'ref') { const rest = s.toks.slice(2); const op = rest[0]; const e = refEnd(rest, 1); refs.push({ a: { parts: [...nm.parts], cols: [x.v] }, b: e.end, op: op ? op.v : '>', tok: x }); }
          }
        }
        continue;
      }
      if (isW('ref')) {
        k++;
        if (peek() && peek().t !== 'p') k++; // its name
        if (isP(':')) { k++; const L = []; while (peek() && peek().t !== 'nl') L.push(toks[k++]); const bi = L.findIndex((y) => y.t === 'p' && y.v === '['); readRefText(bi < 0 ? L : L.slice(0, bi), t); continue; }
        if (isP('{')) { for (const L of lines(block())) { const bi = L.findIndex((y) => y.t === 'p' && y.v === '['); readRefText(bi < 0 ? L : L.slice(0, bi), t); } continue; }
      }
      if (isW('tablegroup')) { k++; const nm = name(); const inner = isP('{') ? block() : []; groups.push({ name: nm ? db.safe(nm.parts.join('_'), t.line, t.col, 'group') : 'group', members: lines(inner).map((L) => L.filter((y) => y.t !== 'p').map((y) => y.v)), tok: t }); continue; }
      if (isW('enum') || isW('note') || isW('tablepartial')) { k++; while (peek() && !isP('{') && peek().t !== 'nl') k++; if (isP('{')) block(); continue; }
      warn(t, `"${t.v}" does not start anything DBML has: the line is skipped.`);
      while (peek() && peek().t !== 'nl') k++;
    }
    // the refs: the side with many holds the foreign key
    const findT = (parts) => (parts.length === 1 && aliases.get(lc(parts[0]))) || db.find(parts);
    for (const r of refs) {
      if (r.op === '<>') { warn(r.tok, `${r.a.parts.join('.')} <> ${r.b.parts.join('.')} is many to many: no column holds it. Add the table in between, with a foreign key to each side.`); continue; }
      const [child, parent] = r.op === '<' ? [r.b, r.a] : [r.a, r.b];
      const T = findT(child.parts), P = findT(parent.parts);
      if (!T || !P) { warn(r.tok, `the Ref names a table that is not written: ${(!T ? child : parent).parts.join('.')}. It is skipped.`); continue; }
      T.fks.push({ cols: child.cols, ref: { parts: P.schema ? [P.schema, P.raw] : [P.raw], cols: parent.cols, tok: r.tok }, tok: r.tok });
      if (r.op === '-' && child.cols.length === 1) { const c = db.col(T, child.cols[0]); if (c && !c.pk) c.unique = true; }
    }
    for (const g of groups) {
      const tables = [];
      for (const m of g.members) { const T = findT(m); if (!T) warn(g.tok, `the TableGroup ${g.name} names ${m.join('.')}, which is not a table: it is left out.`); else if (T.schema) warn(g.tok, `${T.schema}.${T.raw} is in a schema, so it is drawn in its schema and not in the group ${g.name}.`); else tables.push(T); }
      if (tables.length) db.groups.push({ name: g.name, tables });
    }
    return finish(db, file, '--from-dbml', []);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // writing SQL from a physical diagram
  const RESERVED = ['all', 'and', 'any', 'as', 'asc', 'by', 'case', 'check', 'column', 'constraint', 'create', 'default', 'delete', 'desc', 'distinct', 'drop', 'else', 'end', 'foreign', 'from', 'grant', 'group', 'having', 'in', 'index', 'insert', 'into', 'is', 'join', 'key', 'limit', 'not', 'null', 'on', 'or', 'order', 'primary', 'references', 'select', 'set', 'table', 'then', 'to', 'union', 'unique', 'update', 'user', 'values', 'when', 'where'];
  const DIALECTS = ['postgres', 'mysql', 'sqlite'];

  function toSql(model, dialect, file = 'diagram.wombat') {
    const warnings = [];
    const tables = model.nodes.filter((n) => n.db && !n.db.view);
    const views = model.nodes.filter((n) => n.db && n.db.view);
    const mysql = dialect === 'mysql', sqlite = dialect === 'sqlite';
    const quote = (s) => {
      const needs = RESERVED.includes(lc(s)) || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(s) || (dialect === 'postgres' && /[A-Z]/.test(s));
      return needs ? (mysql ? `\`${s}\`` : `"${s}"`) : s;
    };
    const nameOf = (n) => {
      const T = n.db;
      if (!T.schema) return quote(T.name);
      return sqlite ? quote(`${T.schema}_${T.name}`) : `${quote(T.schema)}.${quote(T.name)}`;
    };
    const base = String(file).replace(/^.*[\\/]/, '');
    const out = [`-- From ${base} by wombat --to-sql ${dialect}.`];
    const schemas = model.groups.filter((g) => g.schema).map((g) => g.id);
    if (schemas.length && sqlite) warnings.push({ line: model.groups.find((g) => g.schema).line, col: 1, text: `SQLite has no schemas: the tables of ${schemas.join(', ')} are written as ${schemas[0]}_table.` });
    else if (schemas.length) { out.push(''); for (const s of schemas) out.push(mysql ? `CREATE DATABASE IF NOT EXISTS ${quote(s)};` : `CREATE SCHEMA IF NOT EXISTS ${quote(s)};`); }
    const byId = new Map(model.nodes.map((n) => [n.id, n]));
    const fkOf = (n, c) => {
      const e = model.edges.find((x) => x.kind === 'fk' && x.id === `${n.id}.${c.name}`);
      if (!e) return null;
      const p = byId.get(e.dst);
      return { p, col: p.db.cols[e.dbRows[1]] };
    };
    const later = [];
    for (const n of tables) {
      const T = n.db, L = [];
      for (const c of T.cols) {
        let s = `  ${quote(c.name)} ${c.type || 'text'}`;
        if (c.notNull && !c.pk) s += ' NOT NULL';
        if (c.def !== null && c.def !== undefined) s += ` DEFAULT ${c.def}`;
        if (c.unique && !c.pk) s += ' UNIQUE';
        L.push(s);
      }
      const pk = T.cols.filter((c) => c.pk);
      if (pk.length) L.push(`  PRIMARY KEY (${pk.map((c) => quote(c.name)).join(', ')})`);
      for (const u of T.uniques) if (u.cols.length > 1) L.push(`  UNIQUE (${u.cols.map((r) => quote(r.name)).join(', ')})`);
      for (const k of T.checks || []) L.push(`  ${k.name ? `CONSTRAINT ${quote(k.name)} ` : ''}CHECK (${k.expr})`);
      for (const c of T.cols) {
        const f = fkOf(n, c);
        if (!f) continue;
        const line = `FOREIGN KEY (${quote(c.name)}) REFERENCES ${nameOf(f.p)} (${quote(f.col.name)})`;
        if (sqlite) L.push(`  ${line}`);
        else later.push(`ALTER TABLE ${nameOf(n)} ADD ${line};`);
      }
      out.push('', `CREATE TABLE ${nameOf(n)} (`, L.join(',\n'), ');');
      for (const ix of T.indexes) {
        const nm = ix.name || `${T.schema && sqlite ? T.schema + '_' : ''}${T.name}_${ix.cols.map((r) => r.name).join('_')}_idx`;
        out.push(`CREATE INDEX ${quote(nm)} ON ${nameOf(n)} (${ix.cols.map((r) => quote(r.name)).join(', ')});`);
      }
    }
    if (later.length) out.push('', ...later);
    for (const v of views) {
      const T = v.db;
      const from = model.edges.filter((e) => e.kind === 'view' && e.src === v.id).map((e) => nameOf(byId.get(e.dst)));
      warnings.push({ line: v.line, col: v.col, text: `the view ${T.name} is written as a comment: the diagram does not have its query. Write the SELECT and remove the "--".` });
      out.push('', `-- The view ${T.name} reads ${from.join(', ') || 'no table'}. Write its query:`, `-- CREATE VIEW ${nameOf(v)} AS`, `--   SELECT ${T.cols.map((c) => quote(c.name)).join(', ') || '…'}`, `--   FROM ${from.join(', ') || '…'};`);
    }
    return { text: out.join('\n') + '\n', warnings };
  }

  W.sql = { fromSql, fromDbml, toSql, DIALECTS, statements: sqlStatements };
})(globalThis.Wombat = globalThis.Wombat || {});
