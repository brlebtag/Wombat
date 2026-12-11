/* Wombat — UML, the structure diagrams: class, object, package, component and deployment, with the notation of
   UML 2.5 as uml-diagrams.org draws it. One reader serves the five kinds, because UML lets them mix: an element
   that belongs to another kind is drawn, with a warning. Every name must be declared (an element may be declared
   below the line that uses it: the lines are read after all the elements). What UML forbids is an error that says
   what to write instead. */
(function (W) {
  'use strict';
  const { parseOp, isId, readOptions, lookOf, readStyle, readHint, checkHints } = W.lang;

  const LOOK = { style: 'style', fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool' };
  const LINE_OPTS = { style: 'style', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool', weight: 'number', class: 'text' };

  // the elements: their shape, what their block holds, their keyword («interface»), and whether "name : Type" (an
  // instance) is allowed
  const KINDS = {
    class: { shape: 'classifier', body: 'members' },
    interface: { shape: 'classifier', body: 'members', kw: 'interface' },
    datatype: { shape: 'classifier', body: 'members', kw: 'dataType' },
    primitive: { shape: 'classifier', body: 'members', kw: 'primitive' },
    enum: { shape: 'classifier', body: 'literals', kw: 'enumeration' },
    object: { shape: 'classifier', body: 'slots', typed: true },
    package: { shape: 'package', body: 'elements' },
    model: { shape: 'package', body: 'elements' },
    component: { shape: 'classifier', body: 'component', icon: 'component', typed: true },
    artifact: { shape: 'classifier', body: null, kw: 'artifact', icon: 'artifact', typed: true },
    node: { shape: 'node3d', body: 'elements', typed: true },
    device: { shape: 'node3d', body: 'elements', kw: 'device', typed: true },
    environment: { shape: 'node3d', body: 'elements', kw: 'executionEnvironment', typed: true },
    // the composite structure: a part of a class (engine : Engine [4]), a collaboration and its roles
    part: { shape: 'classifier', body: null, typed: true, inner: true },
    collaboration: { shape: 'collab', body: 'elements' },
    role: { shape: 'classifier', body: null, typed: true, inner: true },
    // the profile diagram: a profile (a package of stereotypes), a stereotype and its tagged values, a metaclass
    profile: { shape: 'package', body: 'elements', kw: 'profile' },
    stereotype: { shape: 'classifier', body: 'members', kw: 'stereotype' },
    metaclass: { shape: 'classifier', body: null, kw: 'metaclass' },
  };
  // the diagram each element belongs to (for the warning), and what each diagram is about
  const HOME = { class: 'class', interface: 'class', datatype: 'class', primitive: 'class', enum: 'class', object: 'object', package: 'package', model: 'package', component: 'component', artifact: 'deployment', node: 'deployment', device: 'deployment', environment: 'deployment', part: 'composite', collaboration: 'composite', role: 'composite', profile: 'profile', stereotype: 'profile', metaclass: 'profile' };
  const DIAGRAMS = {
    class: { frame: 'class', kinds: ['class', 'interface', 'datatype', 'primitive', 'enum', 'package', 'model'], example: 'class' },
    object: { frame: 'object', kinds: ['object', 'class', 'package'], example: 'object' },
    package: { frame: 'pkg', kinds: ['package', 'model', 'class', 'interface', 'datatype', 'primitive', 'enum', 'component', 'artifact'], example: 'package' },
    component: { frame: 'cmp', kinds: ['component', 'interface', 'class', 'artifact', 'package', 'datatype', 'enum'], example: 'component' },
    deployment: { frame: 'dep', kinds: ['node', 'device', 'environment', 'artifact', 'component', 'package'], example: 'node' },
    composite: { frame: 'class', kinds: ['class', 'component', 'collaboration', 'interface', 'part', 'role'], example: 'class' },
    profile: { frame: 'pkg', kinds: ['profile', 'stereotype', 'metaclass', 'package', 'model', 'class', 'enum', 'datatype', 'primitive'], example: 'stereotype' },
  };
  // what may be inside the block of each kind of group
  const NODES = ['node', 'device', 'environment', 'artifact'];
  const CONTAINS = {
    package: Object.keys(KINDS), model: Object.keys(KINDS),
    component: ['component', 'class', 'interface', 'datatype', 'enum', 'primitive', 'artifact', 'package', 'part'],
    class: ['part'], // in a composite structure diagram
    part: [], collaboration: ['role'], role: [],
    profile: ['stereotype', 'metaclass', 'class', 'enum', 'datatype', 'primitive', 'package', 'profile'],
    node: NODES, device: NODES, environment: NODES,
  };
  // the keywords of a dependency (dashed arrow), and the ones whose ends are checked
  const DEP_KEYWORDS = ['apply', 'flow', 'use', 'create', 'call', 'send', 'instantiate', 'derive', 'refine', 'trace', 'abstraction', 'substitute', 'import', 'access', 'merge', 'deploy', 'manifest'];
  const IS_CLASSIFIER = ['class', 'interface', 'datatype', 'primitive', 'enum', 'component', 'artifact', 'node', 'device', 'environment'];

  // a multiplicity of UML: 1, *, 0..1, 1..*, 2..5; returns what is wrong, or null
  function multProblem(s) {
    const m = /^(\d+|\*)(?:\.\.(\d+|\*))?$/.exec(s);
    if (!m) return `"${s}" is not a multiplicity. Write 1, *, 0..1, 1..* or 2..5.`;
    if (m[2] !== undefined && m[1] === '*') return `"${s}": the lower bound cannot be *. Write 0..* or *.`;
    if (m[2] !== undefined && m[2] !== '*' && Number(m[1]) > Number(m[2])) return `"${s}": the lower bound is above the upper one. Write ${m[2]}..${m[1]}.`;
    return null;
  }

  // a text cut at the separators that are outside quotes and brackets: [{ text, at }]
  function split(s, seps) {
    const out = [];
    let depth = 0, q = false, from = 0;
    for (let i = 0; i <= s.length; i++) {
      const c = s[i];
      if (i < s.length) {
        if (c === '"' && s[i - 1] !== '\\') q = !q;
        if (q) continue;
        if ('([{'.includes(c)) depth++;
        else if (')]}'.includes(c)) depth = Math.max(0, depth - 1);
        if (depth || !seps.includes(c)) continue;
      }
      const piece = s.slice(from, i), lead = piece.length - piece.trimStart().length;
      if (piece.trim()) out.push({ text: piece.trim(), at: from + lead });
      from = i + 1;
    }
    return out;
  }

  // the code of a line without its comment: "#" before a space or at the end starts one ("#name" is a member)
  function noComment(raw) {
    let q = false;
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (c === '"' && raw[i - 1] !== '\\') q = !q;
      else if (!q && c === '#' && (i === 0 || /\s/.test(raw[i - 1])) && !/[\p{L}_]/u.test(raw[i + 1] || '')) return raw.slice(0, i);
    }
    return raw;
  }

  // «entity» and «entity, auditable» written with the guillemets become stereotypes, as <<entity>>
  function guillemets(toks) {
    const out = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.t === 'word' && t.v.startsWith('«')) {
        let v = t.v, j = i;
        while (!v.endsWith('»') && toks[j + 1] && toks[j + 1].t === 'word') { j++; v += ' ' + toks[j].v; }
        if (v.endsWith('»')) { out.push({ t: 'stereo', v: v.slice(1, -1).trim(), col: t.col, at: t.at }); i = j; continue; }
      }
      out.push(t);
    }
    return out;
  }
  const an = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
  const stereos = (v) => v.split(',').map((s) => s.trim()).filter(Boolean);

  function build(dk, statements, ctx) {
    const m = ctx.model, D = DIAGRAMS[dk];
    const err = ctx.error, warn = ctx.warn;
    const byId = new Map();
    const lines = [], notes = [], nary = [], feats = [];
    let noteN = 0, naryN = 0;
    m.uml = dk;

    const isLine = (st) => st.toks.some((t) => t.t === 'word' && parseOp(t.v));
    const isDecl = (st) => {
      const w = st.toks[0] && st.toks[0].t === 'word' ? st.toks[0].v : null;
      return !!w && (KINDS[w] || w === 'abstract' || w === 'association' || w === 'note') && !isLine(st);
    };

    // the statements of a one-line block, { a; b }: read again, at their own columns
    function inlineStatements(st, inline) {
      const out = [];
      for (const p of split(inline.text, ';')) {
        const text = '\n'.repeat(st.line - 1) + ' '.repeat(inline.at + p.at) + p.text;
        const r = W.read(text, m.file, { hash: true });
        for (const e of r.errors) m.errors.push(e);
        out.push(...r.statements);
      }
      return out;
    }

    // the part after " : " of a declaration (node s1 : Server <<x>> { … }): its tokens, and a one-line block
    function afterColon(st) {
      const at = st.label.at;
      const errs = [];
      const { toks } = W.read.lex(' '.repeat(at + 1) + st.raw.slice(at + 1), st.line, m.file, errs, { hash: true });
      m.errors.push(...errs);
      const open = toks.findIndex((t) => t.t === '{');
      if (open < 0) return { toks: guillemets(toks), inline: null };
      let inline = null;
      if (!st.block) {
        const close = st.raw.lastIndexOf('}');
        if (close > toks[open].at) inline = { text: st.raw.slice(toks[open].at + 1, close), col: toks[open].col + 1, at: toks[open].at + 1 };
        else err(st.line, toks[open].col, 'a "{" must end the line (a block) or be closed on the same line.');
      }
      return { toks: guillemets(toks.slice(0, open)), inline };
    }

    // the end of a line on the border of a group (js/layout/place.js moves it there): nothing is drawn
    let borderN = 0;
    const portPoint = new Map(); // "Web.http" -> the point on the border where its delegation starts (one per port)
    function borderPoint(g, at, st, port) {
      const key = port ? `${g.id}.${port.name}` : null;
      if (key && portPoint.has(key)) return portPoint.get(key);
      const n = { id: `${g.id}:border${++borderN}`, label: '', shape: 'borderPoint', look: {}, parent: g.id, line: st.line, col: st.col, declared: true, decl: m.nodes.length, border: at, umlKind: 'border', uml: { kind: 'border', kws: [], name: '', comps: [], ports: [] } };
      if (key) { n.portOf = g.id; n.shown = key; portPoint.set(key, n); }
      m.nodes.push(n); byId.set(n.id, n);
      return n;
    }
    // the lines from outside to a port that delegates go to the same point on the border
    function samePortPoints() {
      for (const e of m.edges) {
        if (e.srcPort && portPoint.has(`${e.src}.${e.srcPort.name}`)) e.src = portPoint.get(`${e.src}.${e.srcPort.name}`).id;
        if (e.dstPort && portPoint.has(`${e.dst}.${e.dstPort.name}`)) e.dst = portPoint.get(`${e.dst}.${e.dstPort.name}`).id;
      }
    }

    // a qualifier: Bank [account : Number] -- Person. The brackets hold " : ", which would cut the line: they are
    // taken out (with spaces, so the columns stay), and the line is read again
    function unqualify(st) {
      const raw = st.raw, out = [];
      if (!raw || raw.indexOf('[') < 0) return null;
      let q = false, spaced = raw;
      for (let i = 0; i < raw.length; i++) {
        const c = raw[i];
        if (c === '"') q = !q;
        else if (c === '#' && !q) break;
        else if (c === '[' && !q) {
          const j = raw.indexOf(']', i);
          if (j < 0) return null;
          out.push({ text: raw.slice(i + 1, j).trim(), at: i, col: st.col + i });
          spaced = spaced.slice(0, i) + ' '.repeat(j - i + 1) + spaced.slice(j + 1);
          i = j;
        }
      }
      if (!out.length) return null;
      const r = W.read(spaced, st.file);
      const ns = r.statements[0];
      if (!ns || !isLine(ns)) return null;
      const shift = st.col - 1;
      ns.line = st.line; ns.col = st.col; ns.raw = st.raw; ns.file = st.file;
      for (const t of ns.toks) t.col += shift;
      if (ns.label) ns.label.col += shift;
      return { st: ns, quals: out };
    }

    function readBlock(list, parent, owner) {
      for (let st of list) {
        const uq = unqualify(st);
        if (uq) {
          const ops = uq.st.toks.filter((t) => t.t === 'word' && parseOp(t.v));
          if (ops.length !== 1) { err(st.line, (ops[1] || st).col, 'a line with a qualifier joins two elements: Bank [account : Number] -- Person'); continue; }
          for (const x of uq.quals) {
            if (!x.text) { err(st.line, x.col, 'write the qualifier inside the brackets: Bank [account : Number] -- Person'); }
            x.side = x.at < ops[0].at ? 'src' : 'dst';
          }
          if (uq.quals.filter((x) => x.side === 'src').length > 1 || uq.quals.filter((x) => x.side === 'dst').length > 1) { err(st.line, st.col, 'an end of a line has one qualifier box: put the keys in it, [bank : Bank, account : Number].'); continue; }
          const first = uq.st.toks[0], end = uq.st.toks[uq.st.toks.length - 1];
          for (const x of uq.quals) {
            const next = uq.st.toks.find((t) => t.at > x.at);
            const prev = uq.st.toks.filter((t) => t.at < x.at).pop();
            // the box sits next to its element: Bank [..] -- …   or   … -- [..] Person
            const ok = x.side === 'src' ? prev === first && next && next.at > x.at : next === end;
            if (!ok) err(st.line, x.col, `a qualifier goes right after the element it belongs to: ${first.v} [${x.text}] -- …, or … -- [${x.text}] ${end.v}`);
          }
          st = uq.st;
          st.quals = uq.quals;
        }
        const t0 = st.toks[0];
        if (st.elseOf) err(st.line, st.col, '"} …" continues a block only in diagrams that have "else"; put "}" on its own line.');
        if (!t0) { err(st.line, st.col, `a line cannot start with " : ". Write the line first: A --> B : ${st.label ? st.label.v : 'label'}`); continue; }
        const w = t0.t === 'word' ? t0.v : null;
        const line = isLine(st);
        if (w === 'abstract' && !line) {
          if (st.toks[1] && st.toks[1].v === 'class') readElement(st, parent, owner, 'class', 2, true);
          else err(st.line, t0.col, '"abstract" goes before "class": abstract class Shape');
        } else if (w && KINDS[w] && !line) readElement(st, parent, owner, w, 1, false);
        else if (w === 'association' && !line) readNary(st, parent);
        else if (w === 'generalization' && !line) readGenSet(st, parent);
        else if (w === 'note' && !line) readNote(st, parent);
        else if (w === 'style') { if (parent) err(st.line, st.col, 'declare styles at the top level, outside the blocks.'); else readStyle(st, ctx); }
        else if (w === 'rank' || w === 'place' || w === 'align') readHint(st, ctx);
        else if (w === 'provides' || w === 'requires' || w === 'port') {
          if (owner && (owner.umlKind === 'component' || (owner.umlKind === 'class' && dk === 'composite'))) readFeature(st, owner, w);
          else err(st.line, t0.col, `"${w}" goes inside a component: component Web { ${w} ${w === 'port' ? 'http' : 'IOrders'} }`);
        } else if (line) readLine(st, parent);
        else if (w === 'diagram') err(st.line, st.col, 'only the first line says "diagram". Remove this line, or start a new file.');
        else if (t0.t === 'word' && /^[+\-#~/]/.test(t0.v) && dk === 'composite' && owner) err(st.line, st.col, `"${t0.v}" looks like a member: in a composite structure diagram, a class shows its parts and ports. Its members go in a class diagram.`);
        else if (t0.t === 'word' && /^[+\-#~/]/.test(t0.v)) err(st.line, st.col, `"${t0.v}" looks like a member: members go inside the block of a class: class Order { ${noComment(st.raw).trim()} }`);
        else {
          const near = W.closest(w || '', Object.keys(KINDS).concat(['abstract', 'association', 'generalization', 'note', 'style', 'rank', 'place', 'align', 'provides', 'requires', 'port']));
          err(st.line, st.col, `"${t0.v || t0.t}" does not start a statement.${near ? ` Did you mean ${near}?` : ''} In ${an(dk)} diagram, write an element (${D.kinds.slice(0, 4).join(', ')}…), a note, a style, or a line such as A --> B.`);
        }
        if ((st.block || st.inline) && (line || !(w && (KINDS[w] || w === 'abstract' || w === 'generalization')))) err(st.line, st.col, 'only an element has a { } block.');
      }
    }

    function readElement(st, parent, owner, kind, k0, abstract) {
      // in a composite structure diagram, a class holds its parts and ports, not its members
      const K = kind === 'class' && dk === 'composite' ? Object.assign({}, KINDS.class, { body: 'component' }) : KINDS[kind];
      if (K.inner && !owner) { err(st.line, st.col, kind === 'part' ? `a part is inside a class or a component: class Car { part engine : Engine }` : `a role is inside a collaboration: collaboration Observer { role subject : Subject }`); return; }
      const toks = guillemets(st.toks.slice(k0));
      let i = 0, name = null, tpl = null, type = null, idCol = st.col;
      if (toks[0] && toks[0].t === 'word') {
        const t = toks[0];
        let w = t.v; idCol = t.col; i = 1;
        // a template: List<T>, or List<K, V> written with a space
        if (w.includes('<') && !w.includes('>')) while (toks[i] && toks[i].t === 'word') { w += ' ' + toks[i].v; i++; if (toks[i - 1].v.includes('>')) break; }
        const tm = /^([^<]+)<(.+)>$/.exec(w);
        if (tm) {
          w = tm[1]; tpl = tm[2].trim();
          if (!['class', 'interface', 'datatype', 'component'].includes(kind)) err(st.line, t.col, `${an(kind)} has no template parameters: they are for classes, interfaces, data types and components (class List<T>).`);
        }
        const cm = /^([^:]*):(.+)$/.exec(w); // alice:Customer, written together
        if (cm) { w = cm[1]; type = cm[2]; }
        if (w && !isId(w)) { err(st.line, t.col, W.lang.notName(w)); return; }
        if (w && (KINDS[w] || w === 'abstract' || w === 'association' || w === 'note')) { err(st.line, t.col, `"${w}" is a word of the language. Use another name.`); return; }
        name = w || null;
      }
      let label = null;
      if (toks[i] && toks[i].t === 'string') { label = toks[i].v; i++; }
      let all = toks.slice(i), inline = st.inline;
      if (st.label) {
        if (!K.typed) {
          err(st.line, st.label.col - 2, kind === 'class' ? 'a class has no " : ". An instance of a class is an object: object alice : Customer' : `${an(kind)} has no " : ". Write: ${kind} ${name || 'Name'} "Label"`);
          return;
        }
        const a = afterColon(st);
        if (!a.toks.length || a.toks[0].t !== 'word') { err(st.line, st.label.col, `write the type after " : ": ${kind} ${name || 'a'} : Type`); return; }
        type = a.toks[0].v;
        all = all.concat(a.toks.slice(1));
        if (a.inline) inline = a.inline;
      }
      if (type && !K.typed) { err(st.line, idCol, `${an(kind)} is not an instance: write ${kind} ${name}`); return; }
      if (type && !isId(type)) { err(st.line, idCol, `"${type}" is not a name of a type.`); return; }
      if (!name && !type) {
        const ex = label !== null ? `${label.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '') || 'a'} "${label}"` : kind === 'object' ? 'alice : Customer' : kind === 'interface' ? 'IOrders' : kind === 'package' || kind === 'model' ? 'sales' : 'Order';
        err(st.line, st.col, `${an(kind)} needs a name${label !== null ? ' before its text' : ''}: ${kind} ${ex}`);
        return;
      }
      const stereo = [];
      let mult = null;
      for (const x of all) {
        if (x.t === 'stereo') stereo.push(...stereos(x.v));
        else if (K.inner && x.t === 'word' && /^\[.+\]$/.test(x.v) && !mult) { const p = multProblem(x.v.slice(1, -1)); if (p) err(st.line, x.col, p); else mult = x.v; }
        else if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: ${kind} ${name || 'Name'} "Label" <<stereotype>> style=…`);
      }
      const o = readOptions(st, all, LOOK, ctx, `${an(kind)}`);
      const id = name || `:${type}`;
      if (byId.has(id)) {
        const old = byId.get(id);
        err(st.line, idCol, name ? `"${id}" is already declared (line ${old.line}). Use another name.` : `there are two "${id}" without a name (lines ${old.line} and ${st.line}). Give them names: ${kind} a : ${type}`);
        return;
      }
      if (owner && !(CONTAINS[owner.umlKind] || []).includes(kind)) {
        if (kind === 'component' && KINDS[owner.umlKind].shape === 'node3d') err(st.line, st.col, `a component is not deployed on a node directly: an artifact manifests it. Write an artifact inside ${owner.id} (artifact orders.jar), and the line orders.jar ..> ${id} <<manifest>>.`);
        else if (KINDS[owner.umlKind].shape === 'node3d') err(st.line, st.col, `${an(kind)} cannot be inside the ${owner.umlKind} ${owner.id}: a node holds nodes, devices, execution environments and the artifacts deployed on it.`);
        else if (owner.umlKind === 'class') err(st.line, st.col, `${an(kind)} cannot be inside the class ${owner.id}: here a class holds its parts and ports (part engine : Engine).`);
        else if (owner.umlKind === 'collaboration') err(st.line, st.col, `${an(kind)} cannot be inside the collaboration ${owner.id}: a collaboration holds its roles (role subject : Subject).`);
        else err(st.line, st.col, `${an(kind)} cannot be inside the ${owner.umlKind} ${owner.id}. A component holds components, classes, interfaces, artifacts and parts.`);
        return;
      }
      if (!D.kinds.includes(kind) && !owner) warn(st.line, st.col, `${an(kind)} belongs to ${HOME[kind]} diagrams. UML allows it here; if most of the diagram is about ${kind === 'artifact' ? 'artifacts' : kind + 's'}, the first line may be: diagram uml ${HOME[kind]}`);
      // an instance is underlined (alice : Customer); a part inside a component is not (:SearchEngine)
      const part = kind === 'component' && owner && owner.umlKind === 'component';
      let shown = type ? `${name ? `${label || name} ` : ''}:${name ? ' ' : ''}${type}` : label || name;
      if (mult) shown += ` ${mult}`;
      const u = {
        kind, kws: [K.kw].concat(stereo).filter(Boolean), name: shown, abstract, template: tpl, icon: K.icon || null,
        underline: kind === 'object' || (!!type && !part && !K.inner), bold: kind !== 'object' && !(type && !part) && !K.inner,
        comps: [], provides: [], requires: [], ports: [], type,
      };
      if (kind === 'model' && !stereo.length) u.model = true;
      // the block: members, literals, slots, or other elements
      let stmts = st.block || null;
      if (!stmts && inline) stmts = K.body === 'members' || K.body === 'literals' || K.body === 'slots' ? null : inlineStatements(st, inline);
      if ((st.block || inline) && !K.body) { err(st.line, st.col, `${an(kind)} has no block.`); return; }
      const group = !!stmts && (K.body === 'elements' || K.body === 'component') && stmts.some(isDecl);
      const look = lookOf(o, ctx);
      let el;
      if (group) {
        el = { id, label: shown, look, parent, line: st.line, col: idCol, isGroup: true, kind: `uml-${K.shape}`, umlKind: kind, uml: u };
        m.groups.push(el);
      } else {
        el = { id, label: shown, shape: K.shape, look, parent, line: st.line, col: idCol, declared: true, decl: m.nodes.length, umlKind: kind, uml: u };
        m.nodes.push(el);
      }
      byId.set(id, el);
      if (K.body === 'members') u.comps = members(st, inline, kind, abstract, id);
      else if (K.body === 'literals') u.comps = [literals(st, inline)];
      else if (K.body === 'slots') u.comps = [slots(st, inline)];
      else if (stmts) readBlock(stmts, group ? id : parent, el);
    }

    // the lines of a block, as written, with their positions: [{ text, line, col }]
    function rawLines(st, inline, seps) {
      if (inline) return split(inline.text, seps).map((p) => ({ text: p.text, line: st.line, col: inline.at + p.at + 1 }));
      const out = [];
      for (const s of st.block || []) {
        if (s.block) err(s.line, s.col, 'a member has no block. Put the properties in braces on the same line: + id : Integer {readOnly}');
        const text = noComment(s.raw);
        const lead = text.length - text.trimStart().length;
        if (seps === '\n') out.push({ text: text.trim(), line: s.line, col: lead + 1 });
        else for (const p of split(text, seps)) out.push({ text: p.text, line: s.line, col: p.at + 1 });
        if (s.block) out.push(...rawLines(s, null, seps));
      }
      return out;
    }

    // the attributes and operations of a class: [[attributes], [operations]], as UML writes them
    function members(st, inline, kind, abstractClass, id) {
      const attrs = [], ops = [];
      let abstractOp = null;
      for (const r of rawLines(st, inline, inline ? ';' : '\n')) {
        let s = r.text, isStatic = false, isAbstract = false;
        for (;;) {
          const k = /^(static|abstract)\s+/.exec(s);
          if (!k) break;
          if (k[1] === 'static') isStatic = true; else isAbstract = true;
          s = s.slice(k[0].length);
        }
        if (s !== '...' && !/^[+\-#~]?\s*\/?\s*[\p{L}_]/u.test(s)) { err(r.line, r.col, `"${s}" is not a member. Write an attribute (+ name : Type) or an operation (+ name(param : Type) : Type); the visibility is + - # or ~.`); continue; }
        for (const mm of s.matchAll(/\[([^\]]*)\]/g)) { const p = multProblem(mm[1].trim()); if (p) err(r.line, r.col + mm.index, p); }
        const isOp = s.includes('(');
        if (isOp) {
          const inner = s.slice(s.indexOf('(') + 1, s.lastIndexOf(')') > 0 ? s.lastIndexOf(')') : s.length);
          if (s.lastIndexOf(')') < 0) err(r.line, r.col, `the operation "${s}" has no ")". Write: name(param : Type) : Type`);
          for (const p of split(inner, ',')) {
            const w = p.text.split(/\s+/);
            if (w.length > 1 && w[1] !== ':' && !w[1].startsWith(':') && /^[a-z]+$/.test(w[0]) && !['in', 'out', 'inout', 'return'].includes(w[0])) {
              const near = W.closest(w[0], ['in', 'out', 'inout', 'return']);
              err(r.line, r.col, `"${w[0]}" is not a direction of a parameter.${near ? ` Did you mean ${near}?` : ''} Use in, out, inout or return.`);
            }
          }
          if (isAbstract && kind !== 'interface') abstractOp = abstractOp || r;
        } else if (isAbstract) err(r.line, r.col, 'only operations are abstract. Remove "abstract" from the attribute.');
        (isOp ? ops : attrs).push({ text: s, underline: isStatic, italic: isAbstract && kind !== 'interface', line: r.line });
      }
      if (abstractOp && !abstractClass && kind === 'class') warn(abstractOp.line, abstractOp.col, `${id} has an abstract operation, so it is an abstract class. Write: abstract class ${id}`);
      if (!attrs.length && !ops.length) return [];
      return ops.length ? [attrs, ops] : [attrs];
    }

    function literals(st, inline) {
      const out = [];
      for (const r of rawLines(st, inline, ',\n')) {
        if (!isId(r.text)) { err(r.line, r.col, `"${r.text}" is not a literal: an enumeration lists names (open, paid, shipped).`); continue; }
        out.push({ text: r.text, line: r.line });
      }
      return out;
    }

    function slots(st, inline) {
      const out = [];
      for (const r of rawLines(st, inline, inline ? ';,' : '\n')) {
        if (!/^[\p{L}_][\p{L}\p{N}_]*\s*(:\s*[^=]+)?=\s*\S/u.test(r.text)) { err(r.line, r.col, `"${r.text}" is not a slot. Write: name = value (email = "a@x.org")`); continue; }
        out.push({ text: r.text, line: r.line });
      }
      return out;
    }

    // provides IOrders, requires IPayments, port http : HTTP (inside a component)
    function readFeature(st, comp, w) {
      if (w === 'port') {
        const nt = st.toks[1];
        if (!nt || nt.t !== 'word' || !isId(nt.v) || st.toks.length > 2) { err(st.line, st.col, 'write: port http   (or port http : HTTP)'); return; }
        if (comp.uml.ports.some((p) => p.name === nt.v)) { err(st.line, nt.col, `${comp.id} already has a port "${nt.v}".`); return; }
        const type = st.label ? st.label.v : null;
        comp.uml.ports.push({ name: nt.v, type, label: type ? `${nt.v} : ${type}` : nt.v, line: st.line, col: nt.col });
        return;
      }
      if (st.label) err(st.line, st.label.col - 2, `"${w}" has no " : ". Write: ${w} IOrders`);
      const names = st.toks.slice(1).flatMap((t) => (t.t === 'word' ? split(t.v, ',').map((p) => ({ v: p.text, col: t.col + p.at })) : [{ v: t.v || t.t, col: t.col, bad: true }]));
      if (!names.length) { err(st.line, st.col, `say the interface: ${w} IOrders`); return; }
      for (const x of names) {
        if (x.bad || !isId(x.v)) { err(st.line, x.col, `"${x.v}" is not the name of an interface.`); continue; }
        comp.uml[w].push({ name: x.v, line: st.line, col: x.col });
        feats.push({ comp, w, name: x.v, line: st.line, col: x.col });
      }
    }

    // association Booking : Room, Guest, Period — the n-ary association, a big diamond with a line to each
    function readNary(st, parent) {
      const nt = st.toks[1];
      let id = null, col = st.col;
      if (nt && nt.t === 'word') { if (!isId(nt.v)) { err(st.line, nt.col, `"${nt.v}" is not a name.`); return; } id = nt.v; col = nt.col; }
      if (!st.label || split(st.label.v, ',').length < 3) { err(st.line, st.col, 'an n-ary association joins three or more classes: association Booking : Room, Guest, Period (for two, draw a line: Room -- Guest)'); return; }
      const own = id || `assoc${++naryN}`;
      if (byId.has(own)) { err(st.line, col, `"${own}" is already declared (line ${byId.get(own).line}). Use another name.`); return; }
      const n = { id: own, label: id || '', shape: 'nary', look: {}, parent, line: st.line, col, declared: true, decl: m.nodes.length, umlKind: 'association', uml: { kind: 'association', kws: [], name: id || '', comps: [] } };
      m.nodes.push(n); byId.set(own, n);
      nary.push({ n, st, ends: split(st.label.v, ',').map((p) => ({ v: p.text, col: st.label.col + p.at })) });
    }

    // note "text" on X   or   note n1 "text"  (and n1 .. X)
    function readNote(st, parent) {
      const t = st.toks;
      let k = 1, id = null;
      if (t[k] && t[k].t === 'word' && t[k + 1] && t[k + 1].t === 'string') { id = t[k].v; k++; }
      if (!t[k] || t[k].t !== 'string') { err(st.line, st.col, 'a note needs its text in quotes: note "Paid orders are kept 5 years." on Order'); return; }
      const text = t[k].v; k++;
      let target = null;
      if (t[k] && t[k].t === 'word' && t[k].v === 'on') {
        if (!t[k + 1] || t[k + 1].t !== 'word') { err(st.line, t[k].col, 'say what the note is on: note "…" on Order'); return; }
        target = t[k + 1]; k += 2;
      }
      for (const x of t.slice(k)) if (x.t !== 'option') err(st.line, x.col, `"${x.v || x.t}" is not expected here. Write: note "text" on Name`);
      const o = readOptions(st, t.slice(k), LOOK, ctx, 'a note');
      if (id && byId.has(id)) { err(st.line, t[1].col, `"${id}" is already used. Use another name for the note.`); return; }
      const n = { id: id || `note${++noteN}`, label: text, shape: 'note', look: lookOf(o, ctx), parent, line: st.line, col: st.col, declared: true, decl: m.nodes.length, umlKind: 'note' };
      m.nodes.push(n); byId.set(n.id, n);
      if (target) notes.push({ n, target, st });
    }

    // a generalization set: generalization Party {disjoint, complete} { Person; Company } — the lines --|> to Party,
    // which share their trunk, and the constraints beside it
    const genSets = [];
    const SET_WORDS = { complete: 'complete', incomplete: 'complete', disjoint: 'disjoint', overlapping: 'disjoint' };
    function readGenSet(st, parent) {
      const ex = 'generalization Party {disjoint, complete} { Person; Company }';
      const [, gen, ...rest] = st.toks;
      if (dk !== 'class') { err(st.line, st.col, 'a generalization set is drawn in a class diagram. Here, write the lines one by one: Person --|> Party'); return; }
      if (!gen || gen.t !== 'word' || gen.v.startsWith('{')) { err(st.line, st.col, `name the general class: ${ex}`); return; }
      const words = rest.filter((t) => t.t === 'word').map((t) => ({ v: t.v.replace(/[{},]/g, ''), col: t.col })).filter((x) => x.v);
      for (const t of rest) if (t.t !== 'word') err(st.line, t.col, `"${t.v || t.t}" is not expected here. Write: ${ex}`);
      const seen = {}, cons = [];
      for (const x of words) {
        const k = SET_WORDS[x.v];
        if (!k) { const near = W.closest(x.v, Object.keys(SET_WORDS)); err(st.line, x.col, `"${x.v}" is not a constraint of a generalization set.${near ? ` Did you mean ${near}?` : ''} Write complete or incomplete, disjoint or overlapping: ${ex}`); continue; }
        if (seen[k]) { err(st.line, x.col, seen[k] === x.v ? `${x.v} is written twice: keep one.` : `${seen[k]} and ${x.v} cannot both hold: keep one.`); continue; }
        seen[k] = x.v; cons.push(x.v);
      }
      if (rest.length && !rest[0].v.startsWith('{')) err(st.line, rest[0].col, `the constraints go in braces: ${ex}`);
      // the classes: { Person; Company } on one line, or one per line in the block
      const names = [];
      if (st.inline) {
        let at = 0;
        for (const part of st.inline.text.split(';')) {
          const v = part.trim();
          if (v) names.push({ v, col: st.inline.col + at + part.indexOf(v) });
          at += part.length + 1;
        }
      } else if (st.block) for (const s of st.block) { if (s.toks.length !== 1 || s.toks[0].t !== 'word') err(s.line, s.col, `one class per line, by its name: ${ex}`); else names.push({ v: s.toks[0].v, col: s.toks[0].col, line: s.line }); }
      else { err(st.line, st.col, `list the specific classes in the block: ${ex}`); return; }
      if (names.length < 1) { err(st.line, st.col, `list the specific classes in the block: ${ex}`); return; }
      for (const x of names) if (!isId(x.v)) err(x.line || st.line, x.col, W.lang.notName(x.v));
      genSets.push({ st, gen, names: names.filter((x) => isId(x.v)), text: cons.length ? `{${cons.join(', ')}}` : '' });
    }
    function makeGenSets() {
      const op = parseOp('--|>');
      for (const S of genSets) {
        const G = resolve(S.gen, S.st);
        if (!G) continue;
        S.names.forEach((x, k) => {
          const A = resolve({ v: x.v, col: x.col }, { line: x.line || S.st.line });
          if (!A) return;
          if (A.el === G.el) { err(x.line || S.st.line, x.col, `${x.v} cannot be a kind of itself.`); return; }
          const st = { line: x.line || S.st.line, col: x.col };
          if (!check('generalization', op, A.el, G.el, { mult: '' }, { mult: '' }, [], st, x.col, '', {})) return;
          // the lines share the trunk to the general class; the constraints go beside its triangle (js/layout/place.js)
          m.edges.push({ id: `e${m.edges.length + 1}`, src: A.el.id, dst: G.el.id, left: op.left, right: op.right, dashed: false, op: op.text, label: '', srcLabel: '', dstLabel: '', srcLabel2: '', dstLabel2: '', stereo: '', look: {}, weight: 1, kind: 'line', rel: 'generalization', line: st.line, col: x.col, genSet: k === 0 ? S.text : '' });
        });
      }
    }

    // A "1" --> "0..* +orders" B <<stereo>> options : label   (read now, joined to the elements at the end)
    function readLine(st, parent) {
      const toks = guillemets(st.toks);
      const items = [], stereo = [];
      let i = 0, pend = null;
      while (i < toks.length && toks[i].t !== 'option') {
        const t = toks[i];
        if (t.t === 'stereo') { stereo.push(...stereos(t.v)); i++; continue; }
        if (t.t === 'word' && parseOp(t.v)) {
          if (!items.length || items[items.length - 1].op) { err(st.line, t.col, `"${t.v}" needs an element on each side: A ${t.v} B`); return; }
          items.push({ op: parseOp(t.v), tok: t, before: pend }); pend = null; i++; continue;
        }
        const prev = items[items.length - 1];
        if (t.t === 'string') {
          if (prev && !prev.op && toks[i + 1] && toks[i + 1].t === 'word' && parseOp(toks[i + 1].v)) { pend = { v: t.v, col: t.col }; i++; continue; }
          if (prev && prev.op) { prev.after = { v: t.v, col: t.col }; i++; continue; }
          err(st.line, t.col, `"${t.v}": a text in quotes goes at an end of a line, next to the operator: A "1" -- "0..*" B`); return;
        }
        if (t.t !== 'word') { err(st.line, t.col, `"${t.v || t.t}" is not expected in a line. Write: A --> B : label`); return; }
        if (prev && !prev.op) { err(st.line, t.col, `two elements with no line between them. Write: ${prev.tok.v} --> ${t.v}`); return; }
        items.push({ tok: t }); i++;
      }
      if (items.length < 3 || items[items.length - 1].op) { err(st.line, st.col, 'a line needs an element at each end: A --> B'); return; }
      for (const t of toks.slice(i)) {
        if (t.t === 'stereo') stereo.push(...stereos(t.v));
        else if (t.t !== 'option') err(st.line, t.col, `"${t.v || t.t}" is not expected after the options. Put the options at the end, and the label after " : ".`);
      }
      const o = readOptions(st, toks.slice(i).filter((t) => t.t === 'option'), LINE_OPTS, ctx, 'a line');
      lines.push({ st, items, stereo, o, parent, quals: st.quals || [] });
    }

    // a name in a line: an element, a port (Web.http), or an instance without a name (:Order)
    function resolve(tok, st) {
      const v = tok.v;
      if (byId.has(v)) return { el: byId.get(v), port: null };
      const dot = v.lastIndexOf('.');
      if (dot > 0 && byId.has(v.slice(0, dot))) {
        const owner = byId.get(v.slice(0, dot)), pn = v.slice(dot + 1);
        const p = owner.uml && owner.uml.ports.find((q) => q.name === pn);
        if (p) return { el: owner, port: p };
        const near = owner.uml ? W.closest(pn, owner.uml.ports.map((q) => q.name)) : null;
        err(st.line, tok.col, `${owner.id} has no port "${pn}".${near ? ` Did you mean ${owner.id}.${near}?` : ''} Declare it: component ${owner.id} { port ${pn} }`);
        return null;
      }
      const near = W.closest(v, [...byId.keys()]);
      err(st.line, tok.col, `"${v}" is not declared.${near ? ` Did you mean ${near}?` : ''} Declare it first, for example: ${D.example} ${/^:/.test(v) ? `${an(v)}` : v}`);
      return null;
    }

    // what is above what: the ancestors of an element (the groups it is inside)
    const ancestors = (el) => { const out = []; let p = el.parent; while (p) { out.push(p); p = byId.get(p) && byId.get(p).parent; } return out; };
    const kindOf = (el) => el.umlKind;
    const isPkg = (el) => kindOf(el) === 'package' || kindOf(el) === 'model' || kindOf(el) === 'profile';

    // the end texts of a line: "0..* +orders {ordered}" -> the multiplicity, and the role with its properties
    function endTexts(x, st) {
      if (!x) return { mult: '', role: '' };
      let mult = '';
      const role = [];
      for (const p of split(x.v, ' ')) {
        if (/^[\d*]/.test(p.text)) {
          const problem = multProblem(p.text);
          if (problem) err(st.line, x.col + 1 + p.at, problem); else if (mult) err(st.line, x.col + 1 + p.at, 'an end has one multiplicity.'); else mult = p.text;
        } else role.push(p.text);
      }
      return { mult, role: role.join(' '), col: x.col };
    }

    // what kind of relationship a line is, from its operator: or null (an error was given)
    function relationOf(op, a, b, st, col) {
      const heads = [op.left, op.right].filter(Boolean);
      const note = kindOf(a) === 'note' || kindOf(b) === 'note';
      if (note) {
        if (op.dashed && !heads.length) return 'anchor';
        err(st.line, col, `a note is joined with "..": ${a.id} .. ${b.id}`); return null;
      }
      if (heads.includes('plus')) {
        if (op.dashed || heads.length > 1) { err(st.line, col, 'the containment is a solid line with the circle at the owner only: Owner +-- Member'); return null; }
        return 'containment';
      }
      if (heads.includes('triangle')) {
        if (heads.length > 1) { err(st.line, col, `"${op.text}": ${an(op.dashed ? 'realization' : 'generalization')} has one triangle and nothing at the other end: A ${op.dashed ? '..|>' : '--|>'} B`); return null; }
        return op.dashed ? 'realization' : 'generalization';
      }
      if (op.dashed) {
        if (heads.length === 1 && heads[0] === 'arrow') return 'dependency';
        if (!heads.length) { err(st.line, col, '".." without a head joins a note. A dependency has an arrow: A ..> B'); return null; }
        err(st.line, col, `"${op.text}" is not a line of UML. A dashed line is a dependency (..>) or a realization (..|>).`); return null;
      }
      if (heads.filter((h) => h === 'diamond' || h === 'diamondFilled').length > 1) { err(st.line, col, 'only one end of an association can have a diamond: the end of the whole. Write: Whole *-- Part'); return null; }
      return 'association';
    }

    function makeEdges(L) {
      const { st, items, stereo, o } = L;
      const refs = items.filter((x) => !x.op).map((x) => resolve(x.tok, st));
      if (refs.some((r) => !r)) return;
      const ops = items.filter((x) => x.op);
      ops.forEach((x, k) => {
        const A = refs[k], B = refs[k + 1], a = A.el, b = B.el, op = x.op, col = x.tok.col;
        const rel = relationOf(op, a, b, st, col);
        if (!rel) return;
        if (a === b && rel !== 'association') { err(st.line, col, `${an(rel)} from ${a.id} to itself is not allowed.`); return; }
        let inside = null; // a line between an element and the group that holds it: drawn to the border of the group
        if (rel !== 'anchor' && (ancestors(a).includes(b.id) || ancestors(b).includes(a.id))) {
          const [outer, inner] = ancestors(a).includes(b.id) ? [b, a] : [a, b];
          const port = outer === a ? A.port : B.port;
          if (rel === 'containment') { err(st.line, col, `${inner.id} is already inside ${outer.id} (its block): draw it inside the block or with +--, not both.`); return; }
          // a delegation (from a port of the component to a part inside it), or a dependency to the group
          if (!port && rel !== 'dependency') { err(st.line, col, `${inner.id} is inside ${outer.id}: from inside, only a dependency (..>) goes to the border of ${outer.id}${KINDS[kindOf(outer)] && kindOf(outer) === 'component' ? `, or a delegation from one of its ports: ${outer.id}.port --> ${inner.id} <<delegate>>` : ''}.`); return; }
          inside = { outer, at: outer === a ? 'first' : 'last', port };
        }
        const src = endTexts(x.before, st), dst = endTexts(x.after, st);
        const last = k === ops.length - 1;
        const label = last && st.label ? st.label.v : '';
        const kws = stereo.slice();
        // the checks of UML
        if (!check(rel, op, a, b, src, dst, kws, st, col, label, o)) return;
        const e = {
          id: `e${m.edges.length + 1}`, src: a.id, dst: b.id, left: op.left, right: op.right, dashed: op.dashed, op: op.text,
          label, srcLabel: src.mult, dstLabel: dst.mult, srcLabel2: src.role, dstLabel2: dst.role, stereo: kws.join(', '),
          look: lookOf(o, ctx), weight: o.weight === undefined ? 1 : o.weight, kind: rel === 'anchor' ? 'anchor' : 'line', rel,
          line: st.line, col, srcPort: A.port, dstPort: B.port,
        };
        // an assembly: A -- B : IOrders, where one requires IOrders and the other provides it -> ball and socket
        const asm = rel === 'association' && !op.left && !op.right && label && assembly(a, b, label);
        if (asm) { makeAssembly(e, asm, st, col); return; }
        if (rel === 'association' && !op.left && !op.right && label) missedAssembly(a, b, label, st);
        if (o.class !== undefined) { if (!assocClass(e, o.class, st, col)) return; }
        // an extension: a solid line with a filled triangle at the metaclass
        if (rel === 'association' && (kindOf(a) === 'metaclass' || kindOf(b) === 'metaclass')) { e.rel = 'extension'; if (e.right === 'arrow') e.right = 'triangleFilled'; else e.left = 'triangleFilled'; }
        if (inside) { const bp = borderPoint(inside.outer, inside.at, st, inside.port); if (inside.at === 'first') e.src = bp.id; else e.dst = bp.id; }
        // an information flow: the items it carries beside a small black triangle in the middle of the line
        if (rel === 'dependency' && kws.includes('flow')) e.flowMark = true;
        for (const q of L.quals || []) {
          if (rel !== 'association') { err(st.line, q.col, `a qualifier is on an association (--, o--, *--, -->), and this line is ${an(rel)}.`); return; }
          if (q.text) e[q.side === 'src' ? 'srcQual' : 'dstQual'] = { text: q.text, line: st.line };
        }
        m.edges.push(e);
      });
    }

    function check(rel, op, a, b, src, dst, kws, st, col, label, o) {
      const ka = kindOf(a), kb = kindOf(b);
      if (kws.length && rel !== 'dependency') {
        const dep = kws.find((k) => DEP_KEYWORDS.includes(k));
        if (dep) { err(st.line, col, `«${dep}» is a dependency: draw it as a dashed arrow, ${a.id} ..> ${b.id} <<${dep}>>`); return false; }
      }
      if (rel === 'association' && (ka === 'metaclass' || kb === 'metaclass')) {
        const st0 = ka === 'stereotype' ? a : kb === 'stereotype' ? b : null;
        if (!st0) { err(st.line, col, `a metaclass is extended by stereotypes only, and ${ka === 'metaclass' ? b.id : a.id} is ${an(ka === 'metaclass' ? kb : ka)}.`); return false; }
        const meta = st0 === a ? b : a;
        const toMeta = meta === b ? op.right === 'arrow' && !op.left : op.left === 'arrow' && !op.right;
        if (!toMeta) { err(st.line, col, `an extension goes from the stereotype to the metaclass, with an arrow: ${st0.id} --> ${meta.id}`); return false; }
        for (const x of [src, dst]) if (x.mult) { err(st.line, x.col, 'an extension has no multiplicity. Write {required} after " : " when every element must have the stereotype.'); return false; }
        return true;
      }
      if (rel === 'association') {
        if (isPkg(a) || isPkg(b)) { err(st.line, col, 'packages are joined by dependencies (..> with <<import>>, <<access>>, <<merge>>) and by containment (+--), not by associations.'); return false; }
        const whole = op.left === 'diamondFilled' ? src : op.right === 'diamondFilled' ? dst : null;
        if (whole && whole.mult && whole.mult !== '1' && whole.mult !== '0..1') { err(st.line, whole.col, `the whole of a composition is "1" or "0..1" (a part belongs to one whole at a time), not "${whole.mult}". Use o-- (aggregation) if the part is shared.`); return false; }
        if (ka === 'object' || kb === 'object') {
          for (const x of [src, dst]) if (x.mult) { err(st.line, x.col, `"${x.mult}": a link between objects has no multiplicity. Write the role only, or nothing.`); return false; }
        }
      }
      if (rel === 'generalization') {
        if (ka === 'object' || kb === 'object') { err(st.line, col, 'objects have no generalization: generalize their classes, in a class diagram.'); return false; }
        if (isPkg(a) || isPkg(b) || ka === 'note') { err(st.line, col, 'a generalization joins two classifiers (classes, interfaces, components, nodes…).'); return false; }
        if (kb === 'interface' && ka !== 'interface') { err(st.line, col, `${a.id} implements the interface ${b.id}: that is a realization, a dashed line: ${a.id} ..|> ${b.id}`); return false; }
        if (ka === 'interface' && kb !== 'interface') { err(st.line, col, `an interface generalizes only interfaces, and ${b.id} is ${an(kb)}.`); return false; }
      }
      if (rel === 'realization') {
        const general = op.right === 'triangle' ? b : a, specific = general === b ? a : b;
        if (!['interface', 'component'].includes(kindOf(general))) { err(st.line, col, `a realization points to an interface (or a component), and ${general.id} is ${an(kindOf(general))}.${kindOf(general) === 'class' ? ` For a subclass, draw a generalization: ${specific.id} --|> ${general.id}` : ''}`); return false; }
      }
      if (rel === 'containment') {
        const owner = op.left === 'plus' ? a : b, member = owner === a ? b : a;
        if (!isPkg(owner) && !['class', 'interface', 'component'].includes(kindOf(owner))) { err(st.line, col, `the circle with a cross is at the owner, a package or a class, and ${owner.id} is ${an(kindOf(owner))}.`); return false; }
        if (member.parent) { err(st.line, col, `${member.id} is already inside ${member.parent} (its block): draw it inside the block or with +--, not both.`); return false; }
      }
      if (rel === 'dependency') {
        const from = op.right === 'arrow' ? a : b, to = from === a ? b : a;
        for (const k of kws) {
          if (k === 'import' || k === 'access') { if (!isPkg(from)) { err(st.line, col, `«${k}» goes from a package (that imports) to a package or an element, and ${from.id} is ${an(kindOf(from))}.`); return false; } }
          else if (k === 'apply') { if (!isPkg(from) || kindOf(to) !== 'profile') { err(st.line, col, `«apply» goes from a package to the profile it uses: ${isPkg(from) ? from.id : 'shop'} ..> ${kindOf(to) === 'profile' ? to.id : 'Persistence'} <<apply>>`); return false; } }
          else if (k === 'merge') { if (!isPkg(from) || !isPkg(to)) { err(st.line, col, '«merge» joins two packages: the one that receives, and the one merged into it.'); return false; } }
          else if (k === 'deploy') { if (kindOf(from) !== 'artifact' || KINDS[kindOf(to)].shape !== 'node3d') { err(st.line, col, `«deploy» goes from an artifact to a node, a device or an execution environment: ${kindOf(from) === 'artifact' ? from.id : 'shop.war'} ..> ${KINDS[kindOf(to)] && KINDS[kindOf(to)].shape === 'node3d' ? to.id : 'server'} <<deploy>>`); return false; } }
          else if (k === 'manifest') { if (kindOf(from) !== 'artifact') { err(st.line, col, `«manifest» goes from an artifact to what it is the file of (a component, a class), and ${from.id} is ${an(kindOf(from))}.`); return false; } if (kindOf(to) === 'artifact' || KINDS[kindOf(to)] && KINDS[kindOf(to)].shape === 'node3d') { err(st.line, col, `an artifact manifests a component or a class, not ${an(kindOf(to))}. To put it on a node, use <<deploy>>.`); return false; } }
        }
      }
      if (o.class !== undefined && (rel !== 'association' || label)) { err(st.line, col, rel !== 'association' ? 'only an association has an association class (class=…).' : 'an association class names the association: remove the label after " : ".'); return false; }
      return true;
    }

    // which interface an assembly joins: { requirer, provider, name }, or null
    function assembly(a, b, name) {
      const has = (el, w) => el.uml && el.uml[w] && el.uml[w].some((x) => x.name === name);
      if (has(a, 'requires') && has(b, 'provides')) return { requirer: a, provider: b, name };
      if (has(b, 'requires') && has(a, 'provides')) return { requirer: b, provider: a, name };
      return null;
    }
    // a line named like an interface one side requires or provides, that makes no assembly: say what is missing
    function missedAssembly(a, b, name, st) {
      const names = (el, w) => (el.uml && el.uml[w] ? el.uml[w].map((x) => x.name) : []);
      const at = st.label ? st.label.col : st.col;
      for (const [x, y] of [[a, b], [b, a]]) {
        for (const [w, other, verb] of [['requires', 'provides', 'provide'], ['provides', 'requires', 'require']]) {
          if (!names(x, w).includes(name)) continue;
          const near = W.closest(name, names(y, other));
          const fix = near && near !== name ? ` ${y.id} ${other} ${near}: write the same name on both.` : ` Add ${other} ${name} to ${y.id}, for a ball in a cup.`;
          warn(st.line, at, `${x.id} ${w} ${name}, and ${y.id} does not ${verb} it: the line is drawn as a plain association.${fix}`);
          return;
        }
      }
    }
    const usedIfaces = new Set();
    function makeAssembly(e, asm, st, col) {
      const id = `${asm.requirer.id}.${asm.name}`;
      usedIfaces.add(`${asm.requirer.id}|requires|${asm.name}`); usedIfaces.add(`${asm.provider.id}|provides|${asm.name}`);
      if (byId.has(id)) return; // drawn already
      const parent = asm.requirer.parent === asm.provider.parent ? asm.requirer.parent : null;
      const j = { id, label: asm.name, shape: 'assembly', look: {}, parent, line: st.line, col, declared: true, decl: m.nodes.length, umlKind: 'assembly', uml: { kind: 'assembly', kws: [], name: asm.name, comps: [] } };
      m.nodes.push(j); byId.set(id, j);
      const fromReq = e.src === asm.requirer.id;
      const base = { left: null, right: null, dashed: false, op: '--', label: '', srcLabel: '', dstLabel: '', srcLabel2: '', dstLabel2: '', stereo: '', look: e.look, weight: e.weight, kind: 'line', rel: 'assembly', line: st.line, col };
      const r = Object.assign({}, base, { id: `e${m.edges.length + 1}`, src: asm.requirer.id, dst: id, srcPort: fromReq ? e.srcPort : e.dstPort, dstPort: null });
      m.edges.push(r);
      j.requirer = r.id;
      m.edges.push(Object.assign({}, base, { id: `e${m.edges.length + 1}`, src: id, dst: asm.provider.id, srcPort: null, dstPort: fromReq ? e.dstPort : e.srcPort }));
    }

    const assocUsed = new Map();
    function assocClass(e, name, st, col) {
      const c = byId.get(name);
      if (!c) { const near = W.closest(name, [...byId.keys()]); err(st.line, col, `class=${name}: there is no class "${name}".${near ? ` Did you mean ${near}?` : ''} Declare it: class ${name} { … }`); return false; }
      if (c.umlKind !== 'class' || c.isGroup) { err(st.line, col, `class=${name}: an association class is a class, and ${name} is ${an(c.umlKind)}.`); return false; }
      if (assocUsed.has(name)) { err(st.line, col, `${name} is already the class of another association (line ${assocUsed.get(name)}).`); return false; }
      assocUsed.set(name, st.line);
      c.onEdge = e.id; e.assocClass = name;
      return true;
    }

    readBlock(statements, null, null);
    for (const L of lines) makeEdges(L);
    makeGenSets();
    samePortPoints();
    for (const { n, st, ends } of nary) {
      for (const x of ends) {
        const r = resolve({ v: x.v, col: x.col }, st);
        if (!r) continue;
        m.edges.push({ id: `e${m.edges.length + 1}`, src: n.id, dst: r.el.id, left: null, right: null, dashed: false, op: '--', label: '', srcLabel: '', dstLabel: '', srcLabel2: '', dstLabel2: '', stereo: '', look: {}, weight: 1, kind: 'line', rel: 'association', line: st.line, col: x.col });
      }
    }
    for (const { n, target, st } of notes) {
      const r = resolve(target, st);
      if (!r) continue;
      m.edges.push({ id: `e${m.edges.length + 1}`, src: n.id, dst: r.el.id, left: null, right: null, dashed: true, op: '..', label: '', srcLabel: '', dstLabel: '', look: {}, weight: 1, kind: 'anchor', rel: 'anchor', line: st.line, col: target.col });
    }
    // the interfaces no assembly joins: a ball (provided) or a cup (required) on a short line
    for (const f of feats) {
      if (usedIfaces.has(`${f.comp.id}|${f.w}|${f.name}`)) continue;
      const id = `${f.comp.id}.${f.name}`;
      if (byId.has(id)) { err(f.line, f.col, `${f.comp.id} ${f.w} ${f.name} twice, or "${id}" is already a name.`); continue; }
      const n = { id, label: f.name, shape: f.w === 'provides' ? 'ball' : 'socket', look: {}, parent: f.comp.parent || null, line: f.line, col: f.col, declared: true, decl: m.nodes.length, umlKind: f.w === 'provides' ? 'provided' : 'required', uml: { kind: 'interface', kws: [], name: f.name, comps: [] } };
      if (f.comp.isGroup) n.parent = f.comp.parent || null;
      m.nodes.push(n); byId.set(id, n);
      const e = { id: `e${m.edges.length + 1}`, src: f.comp.id, dst: id, left: null, right: null, dashed: false, op: '--', label: '', srcLabel: '', dstLabel: '', look: {}, weight: 1, kind: 'line', rel: f.w, line: f.line, col: f.col };
      m.edges.push(e);
      if (f.w === 'requires') n.requirer = e.id;
    }
    // generalization and containment cannot go in a circle
    for (const rel of ['generalization', 'containment']) {
      const up = new Map();
      for (const e of m.edges) {
        if (e.rel !== rel) continue;
        const [lo, hi] = rel === 'generalization' ? (e.right === 'triangle' ? [e.src, e.dst] : [e.dst, e.src]) : (e.left === 'plus' ? [e.dst, e.src] : [e.src, e.dst]);
        if (!up.has(lo)) up.set(lo, []);
        up.get(lo).push({ to: hi, e });
      }
      const state = new Map();
      const visit = (v) => {
        state.set(v, 1);
        for (const { to, e } of up.get(v) || []) {
          if (state.get(to) === 1) { err(e.line, e.col, rel === 'generalization' ? `this generalization closes a circle (${to} is already more specific than ${v}): a class cannot be its own ancestor.` : `this containment closes a circle: ${to} already contains ${v}.`); continue; }
          if (!state.has(to)) visit(to);
        }
        state.set(v, 2);
      };
      for (const v of [...up.keys()].sort()) if (!state.has(v)) visit(v);
    }
    for (const [name, line] of assocUsed) {
      const c = byId.get(name);
      const other = m.edges.find((e) => (e.src === name || e.dst === name) && e.kind !== 'anchor');
      if (other) err(other.line, other.col, `${name} is the class of an association (line ${line}); its own lines are not drawn yet. Draw them to the classes at the ends of the association.`);
      if (c.parent) err(line, 1, `${name}, an association class, is inside a group: declare it outside the blocks.`);
    }
    checkHints(ctx, (id) => byId.has(id) && !byId.get(id).isGroup, () => m.nodes.map((n) => n.id));
    m.styles = ctx.styles;
  }

  for (const k of Object.keys(DIAGRAMS)) {
    W.languages[`uml ${k}`] = { build: (st, ctx) => build(k, st, ctx), hashWords: true, diagramOptions: { frame: ['on', 'off'] }, frameName: DIAGRAMS[k].frame,
      words: DIAGRAMS[k].kinds.concat(k === 'class' ? ['abstract', 'association', 'generalization'] : [], k === 'component' || k === 'composite' ? ['provides', 'requires', 'port'] : [], ['note', 'style', 'rank', 'place', 'align']) };
  }
  W.uml = { KINDS, DIAGRAMS, multProblem, util: { split, noComment, guillemets, stereos, an, multProblem } };
})(globalThis.Wombat = globalThis.Wombat || {});
