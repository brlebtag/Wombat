/* Wombat — the conversation in the file, the same in every kind of diagram. These lines draw nothing (but choose,
   which picks the version that is drawn):

     remark "The payment side is crowded." on pay, bank     you, to Claude (Claude adds done="…" when it is done)
     ask "Should the database go on the right?" on db        Claude, to you (you add answer="…", or click on the page)
     version tidy:a { … }   version tidy:b { … }             versions of some lines
     choose tidy a b use=b                                   which version is drawn (without use=, the first)
     node api "API" lock                                     "lock" at the end of a line: you approved it

   take() runs before the diagram is built: it takes these lines out of the statements and keeps them in model.talk.
   check() runs after: the names after "on" must be parts of the diagram. */
(function (W) {
  'use strict';
  const ARROW = /^(?=[-.<>|*ox+=]*[-.<>])[-.<>|*ox+=]{2,}$/;
  const word = (t) => (t && t.t === 'word' ? t.v : null);

  // is this statement a line of the conversation? (not a box named remark: "remark -> b" is a line between boxes)
  function kindOf(st) {
    const w0 = word(st.toks[0]), t1 = st.toks[1];
    if ((w0 === 'remark' || w0 === 'ask') && t1 && t1.t === 'string') return w0;
    if (w0 === 'choose' && word(t1) && !ARROW.test(t1.v)) return 'choose';
    if (w0 === 'version' && word(t1) && t1.v.includes(':')) return 'version';
    return null;
  }

  // use: { tidy: 'b' } picks other versions than the file does (--use tidy=b on the command line, a click on the page)
  function take(statements, ctx, use = {}) {
    const T = { remarks: [], asks: [], chooses: [], versions: [], locks: [], lockedText: [] };
    ctx.model.talk = T;
    const err = (st, col, msg) => ctx.error(st.line, col || st.col, msg);
    const warn = (st, col, msg) => ctx.warn(st.line, col || st.col, msg);

    // the locks (a locked block locks its lines), the chooses and the versions, anywhere in the file
    (function walk(list, inLock) {
      for (const st of list) {
        if (st.lock && !inLock) T.locks.push({ line: st.line, endLine: st.block ? st.endLine || st.line : st.line, col: st.lock.col });
        if (st.lock || inLock) T.lockedText.push({ line: st.line, text: st.raw.trim() });
        const k = kindOf(st);
        if (k === 'choose') readChoose(st);
        if (k === 'version') {
          const [name, v] = st.toks[1].v.split(':');
          if (!name || !v || !/^[\w-]+$/.test(name) || !/^[\w-]+$/.test(v)) err(st, st.toks[1].col, `"${st.toks[1].v}" is not a version. Write a name, ":" and the version: version tidy:a { … }`);
          else if (!st.block) err(st, st.col, `a version is a block of lines: version ${name}:${v} { … }, with the lines inside and "}" on a line of its own.`);
          else if (st.toks.length > 2) err(st, st.toks[2].col, `"version ${name}:${v}" takes nothing more: put the lines inside its block.`);
          else if (T.versions.some((x) => x.name === name && x.v === v)) err(st, st.col, `the version ${name}:${v} is already written (line ${T.versions.find((x) => x.name === name && x.v === v).line}). Give this one another letter: ${name}:${nextLetter(name)}.`);
          else T.versions.push({ name, v, line: st.line, endLine: st.endLine || st.line, st });
        }
        if (st.block) walk(st.block, inLock || !!st.lock);
      }
    })(statements, false);

    function readChoose(st) {
      const name = st.toks[1].v, opts = [];
      let pick = null;
      for (const t of st.toks.slice(2)) {
        if (t.t === 'option' && t.k === 'use') pick = t;
        else if (t.t === 'word') opts.push(...t.v.split(',').filter(Boolean));
        else err(st, t.col, `choose takes the name, its versions and use=: choose ${name} a b use=a`);
      }
      if (T.chooses.some((c) => c.name === name)) { err(st, st.col, `${name} is already chosen at line ${T.chooses.find((c) => c.name === name).line}: one choose for each name.`); return; }
      if (opts.length < 2) { err(st, st.col, `choose needs two versions or more: choose ${name} a b use=a`); return; }
      if (pick && !opts.includes(pick.v)) { err(st, pick.col, `use=${pick.v} is not one of the versions of this choose (${opts.join(', ')}).`); return; }
      T.chooses.push({ name, options: opts, use: pick ? pick.v : opts[0], line: st.line, col: st.col, useCol: pick ? pick.col : null });
    }
    function nextLetter(name) {
      const used = new Set(T.versions.filter((x) => x.name === name).map((x) => x.v));
      for (const c of 'abcdefghijklmnopqrstuvwxyz') if (!used.has(c)) return c;
      return 'z2';
    }

    // the versions of each choose must exist; the version to draw
    const chosen = new Map();
    for (const c of T.chooses) {
      for (const o of c.options) if (!T.versions.some((x) => x.name === c.name && x.v === o)) err({ line: c.line, col: c.col }, c.col, `there is no version ${c.name}:${o}. Write it: version ${c.name}:${o} { … }, or take ${o} out of the choose.`);
      const wanted = use[c.name];
      if (wanted && !c.options.includes(wanted)) err({ line: c.line, col: c.col }, c.col, `--use ${c.name}=${wanted}: the versions of ${c.name} are ${c.options.join(", ")}.`);
      chosen.set(c.name, wanted && c.options.includes(wanted) ? wanted : c.use);
    }
    for (const [name] of Object.entries(use)) if (!T.chooses.some((c) => c.name === name)) ctx.error(1, 1, `--use ${name}=${use[name]}: this file has no "choose ${name}", so ${name} has no versions to pick from.`);
    for (const x of T.versions) {
      if (!T.chooses.some((c) => c.name === x.name)) warn(x.st, x.st.col, `the version ${x.name}:${x.v} is in no choose, so it is not drawn. Add one: choose ${x.name} ${T.versions.filter((y) => y.name === x.name).map((y) => y.v).join(' ')}`);
      else if (!T.chooses.find((c) => c.name === x.name).options.includes(x.v)) warn(x.st, x.st.col, `the version ${x.name}:${x.v} is not in its choose (line ${T.chooses.find((c) => c.name === x.name).line}), so it is not drawn.`);
      x.used = chosen.get(x.name) === x.v;
      delete x.st;
    }

    // the remarks and the questions
    function readNote(st, kind) {
      const text = st.toks[1].v, on = [];
      let done = null, answer = null, afterOn = false;
      for (const t of st.toks.slice(2)) {
        if (t.t === 'word' && t.v === 'on' && !afterOn) { afterOn = true; continue; }
        if (kind === 'remark' && t.t === 'word' && t.v === 'done') { done = ''; continue; }
        if (kind === 'remark' && t.t === 'option' && t.k === 'done') { done = t.v; continue; }
        if (kind === 'ask' && t.t === 'option' && t.k === 'answer') { answer = t.v; continue; }
        if (afterOn && t.t === 'word') { for (const n of t.v.split(',').filter(Boolean)) on.push({ id: n, col: t.col }); continue; }
        if (t.t === 'option') err(st, t.col, kind === 'remark' ? `a remark has no option ${t.k}=. It has done="what you did" (written by Claude when it is done).` : `a question has no option ${t.k}=. It has answer="…".`);
        else err(st, t.col, `write: ${kind} "${kind === 'remark' ? 'what to look at' : 'the question'}" on name1, name2${kind === 'remark' ? ' (and done="…" when it is done)' : ''}`);
      }
      if (afterOn && !on.length) err(st, st.col, `"on" needs the names of the parts: ${kind} "…" on api, db`);
      if (st.block || st.inline) err(st, st.col, `a ${kind} has no block.`);
      const item = { text, on, line: st.line, col: st.col };
      if (kind === 'remark') { item.done = done; T.remarks.push(item); } else { item.answer = answer; T.asks.push(item); }
    }

    // the statements without the conversation, with the chosen versions in place
    return (function filter(list) {
      const out = [];
      for (const st of list) {
        const k = kindOf(st);
        if (k === 'remark' || k === 'ask') { readNote(st, k); continue; }
        if (k === 'choose') continue;
        if (k === 'version') {
          const [name, v] = st.toks[1].v.split(':');
          const x = T.versions.find((y) => y.name === name && y.v === v && y.line === st.line);
          if (x && x.used && st.block) out.push(...filter(st.block));
          continue;
        }
        if (st.block) st.block = filter(st.block);
        out.push(st);
      }
      return out;
    })(statements);
  }

  // after the build: the names after "on" are parts of the diagram (boxes, groups, lifelines)
  function check(model) {
    const T = model.talk;
    if (!T || !T.remarks.length && !T.asks.length) return [];
    const names = new Set(model.nodes.map((n) => n.id).concat(model.groups.map((g) => g.id)));
    const list = [...names];
    const out = [];
    for (const item of T.remarks.concat(T.asks)) {
      for (const r of item.on) {
        if (names.has(r.id)) continue;
        const near = W.closest(r.id, list);
        out.push(W.diag('warning', model.file, item.line, r.col, `"${r.id}" is not a part of this diagram.${near ? ` Did you mean ${near}?` : ''} Write the name of a box or a group after "on".`));
      }
    }
    return out;
  }

  // the lines of the file that are locked: a Set of line numbers
  function lockedLines(model) {
    const s = new Set();
    for (const l of (model.talk && model.talk.locks) || []) for (let i = l.line; i <= l.endLine; i++) s.add(i);
    return s;
  }

  W.talk = { take, check, lockedLines, kindOf };
})(globalThis.Wombat = globalThis.Wombat || {});
