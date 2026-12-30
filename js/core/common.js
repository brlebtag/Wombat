/* Wombat — what every sub-language shares: the first line ("diagram …"), options, the line operators that look
   like the drawing (-> --|> *-- ..>), styles, notes and the layout hints (rank same, place, align). */
(function (W) {
  'use strict';
  const { diag, closest } = W;

  // ---- the sub-languages register here: W.languages['free'], W.languages['uml class'], … ----
  W.languages = W.languages || {};

  // ---- line operators: an optional head, a solid (-) or dashed (..) line, an optional head ----
  // (+ is the circle with a cross of UML's containment, at the owner's end)
  const LEFT = { '<|': 'triangle', '<': 'arrow', '*': 'diamondFilled', o: 'diamond', x: 'cross', '+': 'plus' };
  const RIGHT = { '|>': 'triangle', '>': 'arrow', '*': 'diamondFilled', o: 'diamond', x: 'cross', '+': 'plus' };
  const OP = /^(<\||<|\*|o|x|\+)?(-+|\.{2,})(\|>|>|\*|o|x|\+)?$/;
  function parseOp(w) {
    const m = OP.exec(w);
    if (!m) return null;
    return { left: m[1] ? LEFT[m[1]] : null, right: m[3] ? RIGHT[m[3]] : null, dashed: m[2][0] === '.', text: w };
  }

  // ---- names ----
  const ID = /^[\p{L}_][\p{L}\p{N}_.-]*$/u;
  const isId = (w) => ID.test(w) && !OP.test(w);

  // ---- colors: #rgb, #rrggbb or a name of CSS (js/core/colors.js) ----
  const isColor = (v) => /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v) || Object.prototype.hasOwnProperty.call(W.colorNames, String(v).toLowerCase());

  // ---- the style properties, for boxes, groups and lines ----
  const STYLE_KEYS = {
    fill: 'color', stroke: 'color', text: 'color', line: 'width', size: 'size', bold: 'bool', italic: 'bool',
  };
  function styleValue(k, v, st, tok, ctx) {
    const kind = STYLE_KEYS[k];
    if (kind === 'color') {
      if (!isColor(v)) { ctx.error(st.line, tok.col, `"${v}" is not a color. Write #rgb, #rrggbb or a name such as red, blue, gray.`); return undefined; }
      return v.toLowerCase();
    }
    if (kind === 'width' || kind === 'size') {
      const n = Number(v);
      const [lo, hi] = kind === 'width' ? [0.5, 8] : [8, 40];
      if (!(n >= lo && n <= hi)) { ctx.error(st.line, tok.col, `${k}=${v}: use a number from ${lo} to ${hi}.`); return undefined; }
      return n;
    }
    if (kind === 'bool') {
      if (v === '' || v === 'true' || v === 'yes') return true;
      if (v === 'false' || v === 'no') return false;
      ctx.error(st.line, tok.col, `${k}=${v}: use ${k}=true or ${k}=false.`); return undefined;
    }
    return v;
  }

  // the options of a statement, checked against what it accepts: { name: 'color'|'width'|… or a list of words }
  function readOptions(st, toks, accepts, ctx, what) {
    const o = {};
    for (const t of toks) {
      if (t.t !== 'option') continue;
      if (!(t.k in accepts)) {
        const near = closest(t.k, Object.keys(accepts));
        ctx.error(st.line, t.col, `${what} has no option "${t.k}".${near ? ` Did you mean ${near}=?` : ''} It accepts: ${Object.keys(accepts).join(', ')}.`);
        continue;
      }
      const a = accepts[t.k];
      if (Array.isArray(a)) {
        if (!a.includes(t.v)) { const near = closest(t.v, a); ctx.error(st.line, t.col, `${t.k}=${t.v} is not known.${near ? ` Did you mean ${t.k}=${near}?` : ''} Use one of: ${a.join(', ')}.`); continue; }
        o[t.k] = t.v;
      } else if (a === 'style') {
        if (!ctx.styles[t.v]) { const near = closest(t.v, Object.keys(ctx.styles)); ctx.error(st.line, t.col, `there is no style "${t.v}".${near ? ` Did you mean ${near}?` : ''} Declare it first: style ${t.v} fill=… stroke=…`); continue; }
        o.style = t.v;
      } else if (a === 'number') {
        const n = Number(t.v);
        if (!Number.isFinite(n) || n < 0) { ctx.error(st.line, t.col, `${t.k}=${t.v}: use a number (0 or more).`); continue; }
        o[t.k] = n;
      } else if (a === 'text') o[t.k] = t.v;
      else { const v = styleValue(t.k, t.v, st, t, ctx); if (v !== undefined) o[t.k] = v; }
    }
    return o;
  }

  // the look of an element: its style, then its own options on top
  function lookOf(opts, ctx) {
    const s = Object.assign({}, opts.style ? ctx.styles[opts.style] : {});
    for (const k of Object.keys(STYLE_KEYS)) if (opts[k] !== undefined) s[k] = opts[k];
    return s;
  }

  // ---- the context a sub-language builds the model in ----
  function context(file, model) {
    const ctx = {
      file, model, styles: {},
      error: (line, col, msg) => model.errors.push(diag('error', file, line, col, msg)),
      warn: (line, col, msg) => model.warnings.push(diag('warning', file, line, col, msg)),
    };
    return ctx;
  }

  // style name k=v …
  function readStyle(st, ctx) {
    const name = st.toks[1];
    if (!name || name.t !== 'word' || !isId(name.v)) { ctx.error(st.line, st.col, 'a style needs a name: style warn fill=#fde2e1 stroke=#c0392b'); return; }
    const s = {};
    for (const t of st.toks.slice(2)) {
      if (t.t !== 'option') { ctx.error(st.line, t.col, `"${t.v || t.t}" is not an option. A style has only name=value pairs: ${Object.keys(STYLE_KEYS).join(', ')}.`); continue; }
      if (!(t.k in STYLE_KEYS)) { const near = closest(t.k, Object.keys(STYLE_KEYS)); ctx.error(st.line, t.col, `a style has no "${t.k}".${near ? ` Did you mean ${near}?` : ''} It accepts: ${Object.keys(STYLE_KEYS).join(', ')}.`); continue; }
      const v = styleValue(t.k, t.v, st, t, ctx);
      if (v !== undefined) s[t.k] = v;
    }
    if (ctx.styles[name.v]) ctx.warn(st.line, name.col, `the style "${name.v}" was already declared; this one replaces it.`);
    ctx.styles[name.v] = s;
  }

  // ---- layout hints: rank same a b …, place a below|above|left of|right of b, align a b … ----
  function readHint(st, ctx) {
    const w = st.toks.map((t) => (t.t === 'word' || t.t === 'string' ? t.v : null));
    const ref = (i) => ({ id: w[i], line: st.line, col: st.toks[i].col });
    const head = w[0];
    if (head === 'rank') {
      if (w[1] !== 'same' || st.toks.length < 4 || w.slice(2).some((x) => x === null)) { ctx.error(st.line, st.col, 'write: rank same A B (two or more names, on the same layer)'); return; }
      ctx.model.hints.push({ kind: 'rank', ids: st.toks.slice(2).map((_, i) => ref(i + 2)), line: st.line, col: st.col });
      return;
    }
    if (head === 'align') {
      if (st.toks.length < 3 || w.slice(1).some((x) => x === null)) { ctx.error(st.line, st.col, 'write: align A B (two or more names, lined up across the layers)'); return; }
      ctx.model.hints.push({ kind: 'align', ids: st.toks.slice(1).map((_, i) => ref(i + 1)), line: st.line, col: st.col });
      return;
    }
    // place
    let rel = null, k = 2;
    if (w[2] === 'below' || w[2] === 'above') { rel = w[2]; k = 3; }
    else if ((w[2] === 'left' || w[2] === 'right') && w[3] === 'of') { rel = w[2]; k = 4; }
    if (!w[1] || !rel || !w[k] || st.toks.length !== k + 1) { ctx.error(st.line, st.col, 'write: place A below B (or above, left of, right of)'); return; }
    ctx.model.hints.push({ kind: 'place', rel, a: ref(1), b: ref(k), line: st.line, col: st.col });
  }

  // after all the elements: the hints must name elements that exist. A group with boxes inside (a UML node with a
  // block, a package) goes in place and rank same too, and moves whole; a lane does not: its place is its order
  const BANDS = ['lane', 'uml-partition', 'bpmn-pool', 'bpmn-lane'];
  function checkHints(ctx, has, names) {
    const m = ctx.model, groups = new Map(m.groups.map((g) => [g.id, g])), nodes = new Map(m.nodes.map((n) => [n.id, n]));
    const within = (id, gid) => { let p = (nodes.get(id) || groups.get(id) || {}).parent; while (p) { if (p === gid) return true; p = (groups.get(p) || {}).parent; } return false; };
    const ok = (r, kind) => {
      if (has(r.id)) return true;
      const g = groups.get(r.id);
      if (g) {
        if (BANDS.includes(g.kind)) { ctx.error(r.line, r.col, `"${r.id}" is ${g.kind === 'bpmn-pool' ? 'a pool' : g.kind === 'uml-partition' ? 'a partition' : 'a lane'}: these are drawn in the order of the code. Move its block, or name a box inside it.`); return false; }
        const inside = m.nodes.filter((n) => within(n.id, g.id));
        if (!inside.length) { ctx.error(r.line, r.col, `"${r.id}" has no box inside, so there is nothing to place.`); return false; }
        if (kind !== 'align') return true;
        ctx.error(r.line, r.col, `"${r.id}" holds other boxes, and align lines up single boxes. Name a box inside it, for example ${inside[0].id}.`);
        return false;
      }
      const near = closest(r.id, names());
      ctx.error(r.line, r.col, `"${r.id}" is not an element of this diagram.${near ? ` Did you mean ${near}?` : ''}`);
      return false;
    };
    ctx.model.hints = ctx.model.hints.filter((h) => {
      const refs = h.kind === 'place' ? [h.a, h.b] : h.ids;
      if (!refs.map((r) => ok(r, h.kind)).every(Boolean)) return false;
      for (const r of refs) { // a box and the group that holds it are not beside each other
        const out = refs.find((x) => within(r.id, x.id));
        if (out) { ctx.error(r.line, r.col, `"${r.id}" is inside "${out.id}": it cannot be beside it. Name something outside.`); return false; }
      }
      return true;
    });
  }

  // ---- the first line: diagram <sub-language> ["Title"] [direction=…] ----
  const DIRS = ['down', 'right', 'up', 'left'];
  // opt.use: { name: version } picks other versions than the choose lines of the file (see js/core/talk.js)
  function parse(text, file = 'diagram.wombat', opt = {}) {
    let { statements, errors } = W.read(text, file);
    const model = { file, lang: null, title: '', dir: 'down', nodes: [], groups: [], edges: [], hints: [], errors: errors.slice(), warnings: [] };
    const first = statements[0];
    const langs = Object.keys(W.languages);
    if (!first || first.toks[0]?.v !== 'diagram') {
      model.errors.push(diag('error', file, first ? first.line : 1, first ? first.col : 1,
        `the first line must say the kind of diagram, for example: diagram free${langs.length > 1 ? `   (or: ${langs.filter((l) => l !== 'free').slice(0, 3).map((l) => 'diagram ' + l).join(', ')})` : ''}`));
      return model;
    }
    const words = first.toks.filter((t) => t.t === 'word').map((t) => t.v);
    let lang = null, used = 1;
    const isWord = (i) => first.toks[i] && first.toks[i].t === 'word';
    if (isWord(1) && isWord(2) && W.languages[first.toks[1].v + ' ' + first.toks[2].v]) { lang = first.toks[1].v + ' ' + first.toks[2].v; used = 3; }
    else if (isWord(1) && W.languages[first.toks[1].v]) { lang = first.toks[1].v; used = 2; }
    if (!lang) {
      const asked = words.slice(1, 3).join(' ') || '(nothing)';
      const near = closest(asked, langs) || closest(words[1] || '', langs);
      // diagram db, diagram uml: the family is right, its second word is missing
      const family = isWord(1) && !isWord(2) ? langs.filter((l) => l.startsWith(words[1] + ' ')) : [];
      if (family.length) {
        model.errors.push(diag('error', file, first.line, first.toks[1].col, `"diagram ${words[1]}" needs one more word: ${family.map((l) => l.split(' ')[1]).join(', ')}. For example: diagram ${family[0]}`));
        return model;
      }
      model.errors.push(diag('error', file, first.line, (first.toks[1] || first.toks[0]).col,
        `"${asked}" is not a kind of diagram Wombat knows.${near ? ` Did you mean "diagram ${near}"?` : ''} Known: ${langs.join(', ')}.`));
      return model;
    }
    model.lang = lang;
    Object.defineProperty(model, 'source', { value: text, enumerable: false }); // (an interaction overview reads its blocks again)
    const L = W.languages[lang];
    // UML reads "#name" as a protected member, not as a comment: the text is read again that way
    if (L.hashWords) { ({ statements, errors } = W.read(text, file, { hash: true })); model.errors = errors.slice(); }
    const ctx = context(file, model);
    const rest = first.toks.slice(used);
    const more = L.diagramOptions || {}; // the options of this kind of diagram: { frame: ['on', 'off'] }
    const accepted = [`direction=${DIRS.join('|')}`].concat(Object.keys(more).map((k) => `${k}=${more[k].join('|')}`)).join(', ');
    model.options = {};
    for (const t of rest) {
      if (t.t === 'string' && !model.title) model.title = t.v;
      else if (t.t === 'option' && t.k === 'direction') {
        if (DIRS.includes(t.v)) { model.dir = t.v; model.dirGiven = true; }
        else { const near = closest(t.v, DIRS); ctx.error(first.line, t.col, `direction=${t.v} is not known.${near ? ` Did you mean direction=${near}?` : ''} Use: ${DIRS.join(', ')}.`); }
      } else if (t.t === 'option' && more[t.k]) {
        if (more[t.k].includes(t.v)) model.options[t.k] = t.v;
        else { const near = closest(t.v, more[t.k]); ctx.error(first.line, t.col, `${t.k}=${t.v} is not known.${near ? ` Did you mean ${t.k}=${near}?` : ''} Use: ${more[t.k].join(', ')}.`); }
      } else if (t.t === 'option') { const near = closest(t.k, ['direction'].concat(Object.keys(more))); ctx.error(first.line, t.col, `the diagram line has no option "${t.k}".${near && near !== 'direction' ? ` Did you mean ${near}=?` : ''} It accepts: ${accepted}.`); }
      else ctx.error(first.line, t.col, `"${t.v || t.t}" is not expected here. The first line is: diagram ${lang} "Title" direction=down`);
    }
    if (first.block || first.inline) ctx.error(first.line, first.col, 'the diagram line has no block: write the elements on the lines below it.');
    if (model.options.frame === 'on') model.frame = L.frameName || lang;
    // the conversation (remark, ask, choose, version, lock) is taken out first: it draws nothing
    L.build(W.talk.take(statements.slice(1), ctx, opt.use || {}), ctx);
    model.warnings.push(...W.talk.check(model));
    return model;
  }

  // "x" is not a name, and what to write instead: a label glued to its name (b:push) needs spaces around the colon
  function notName(w) {
    const m = /^([A-Za-z_][\w.-]*):(\S.*)$/.exec(w);
    return `"${w}" is not a name. A name starts with a letter and has letters, digits, _ . or -.${m ? ` For a label, put a space on each side of the colon: ${m[1]} : ${m[2]}` : ''}`;
  }

  W.lang = { notName, parseOp, isId, isColor, readOptions, lookOf, readStyle, readHint, checkHints, context, STYLE_KEYS, LEFT, RIGHT, DIRS };
  W.parse = parse;
})(globalThis.Wombat = globalThis.Wombat || {});
