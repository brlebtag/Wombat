/* Wombat — the studio (the page). The code, with colors, and the diagram, drawn again a moment after each change;
   with errors, the last good picture stays, faded. Three views (Code, Split, Diagram), the menus, the themes, the
   help (F1) and the shortcuts (Shift+F1). Many diagrams are kept in this browser; in folder mode (npm run web --
   --dir folder) the list is the .wombat files of that folder: what you change is saved there, and what another
   program (Claude) saves there appears here at once. A click on a part goes to its line; the cursor on a line
   lights up its part; dragging a box beside another writes a hint (place a below b) in the code. The conversation
   with Claude (remark, ask, choose, lock) has its list above the picture. */
(function (W) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const code = $('code'), hl = $('hl'), gutter = $('gutter'), curline = $('curline'), pic = $('pic'), msgs = $('msgs');
  const stats = $('stats'), errBtn = $('errBtn'), caretInfo = $('caretInfo'), noteEl = $('note'), fileSel = $('fileSel');
  const main = $('main'), divider = $('divider'), zoomPct = $('zoomPct'), help = $('help'), keys = $('keys');
  const keysFind = $('keysFind'), fileIn = $('fileIn'), dragTip = $('dragTip'), folderTag = $('folderTag');
  const LH = 20, PAD = 10;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* no storage (a private window): only until the page closes */ } },
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const welcome = () => (W.examples.find((e) => e.name === 'deploy') || W.examples[0]).text;

  let projects = [], curId = null, folder = null; // folder: { name, local, saved, timers } in folder mode
  let last = null, timer = null, marks = new Map(), problems = [], zoom = 'fit', drag = null, noteTimer = null, locked = new Set();

  // ---- the diagrams of the list: in this browser, or the files of the folder ----
  const PKEY = 'wombat.projects';
  const current = () => projects.find((p) => p.id === curId);
  function loadLocal() {
    let st = null;
    try { st = JSON.parse(store.get(PKEY) || 'null'); } catch (e) { /* broken: start again */ }
    const list = st && Array.isArray(st.list) ? st.list.filter((p) => p && typeof p.text === 'string') : [];
    // the code of the page before 0.6.0 becomes the first diagram
    projects = list.length ? list.map((p) => ({ id: String(p.id), name: String(p.name || 'Diagram'), text: p.text }))
      : [{ id: 'p1', name: 'My diagram', text: store.get('wombat.code') || welcome() }];
    curId = projects.some((p) => p.id === (st && st.cur)) ? st.cur : projects[0].id;
  }
  const saveLocal = () => { if (!folder) store.set(PKEY, JSON.stringify({ v: 1, cur: curId, list: projects })); };
  function newId() { let n = 1; while (projects.some((p) => p.id === 'p' + n)) n++; return 'p' + n; }
  function freeName(base) {
    const has = (n) => projects.some((p) => p.name.toLowerCase() === n.toLowerCase());
    let name = base, k = 2;
    while (has(name)) name = `${base} ${k++}`;
    return name;
  }
  const fileOf = (p) => (folder ? p.id : `${p.name}.wombat`);
  const slug = (s) => s.replace(/\.wombat$/i, '').split('/').pop().replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'diagram';

  function fillList() {
    fileSel.innerHTML = projects.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
    fileSel.value = curId;
    $('fileRen').hidden = $('fileDel').hidden = !!folder;
    $('fileDel').disabled = projects.length < 2;
  }
  function openProject(id) {
    const p = projects.find((q) => q.id === id);
    if (!p) return;
    if (timer) draw();
    curId = id;
    fileSel.value = id;
    code.value = p.text;
    code.setSelectionRange(0, 0);
    code.scrollTop = 0;
    if (folder) { store.set('wombat.dirFile', id); if (fromHash() !== id) history.replaceState(null, '', '#' + encodeURI(id)); } else saveLocal();
    last = null;
    pic.innerHTML = '';
    zoom = 'fit';
    draw();
  }
  function addProject(name, text) {
    const p = { id: newId(), name, text };
    projects.push(p);
    fillList();
    openProject(p.id);
  }
  function stepProject(d) {
    const i = projects.findIndex((p) => p.id === curId);
    openProject(projects[(i + d + projects.length) % projects.length].id);
  }
  const starter = (title) => `diagram free "${title.replace(/"/g, '')}"\n\nnode a "A"\nnode b "B"\na -> b\n`;

  function newDiagram() {
    if (folder) {
      let p = prompt('The name of the new file, in the folder:', 'diagram.wombat');
      if (!p || !(p = p.trim().replace(/\\/g, '/'))) return;
      if (!/\.wombat$/i.test(p)) p += '.wombat';
      if (projects.some((q) => q.id === p)) { openProject(p); return; }
      folderAdd(p, starter(slug(p)));
      return;
    }
    const name = prompt('The name of the new diagram:', freeName('Diagram'));
    if (name && name.trim()) addProject(freeName(name.trim()), starter(name.trim()));
  }
  async function openFiles(files) {
    for (const f of files) {
      const text = (await f.text()).replace(/^﻿/, '').replace(/\r\n/g, '\n');
      if (folder) {
        let p = f.name, k = 2;
        while (projects.some((q) => q.id === p)) p = f.name.replace(/(\.\w+)?$/, ` ${k++}.wombat`);
        folderAdd(/\.wombat$/i.test(p) ? p : p + '.wombat', text);
      } else addProject(freeName(f.name.replace(/\.(wombat|txt)$/i, '')), text);
    }
  }
  function openExample(e) {
    if (folder) {
      const p = `${e.name}.wombat`;
      if (projects.some((q) => q.id === p)) openProject(p); else folderAdd(p, e.text);
      return;
    }
    const same = projects.find((p) => p.text === e.text);
    if (same) openProject(same.id); else addProject(freeName(e.title), e.text);
  }
  function rename() {
    const p = current();
    const name = prompt('The new name of this diagram:', p.name);
    if (!name || !name.trim() || name.trim() === p.name) return;
    p.name = freeName(name.trim());
    fillList();
    saveLocal();
  }
  function duplicate() {
    if (timer) draw();
    const p = current();
    if (folder) {
      let q = p.id.replace(/\.wombat$/i, ' copy.wombat'), k = 2;
      while (projects.some((x) => x.id === q)) q = p.id.replace(/\.wombat$/i, ` copy ${k++}.wombat`);
      folderAdd(q, p.text);
    } else addProject(freeName(p.name + ' copy'), p.text);
  }
  function remove() {
    if (folder || projects.length < 2) return;
    const p = current();
    if (!confirm(`Delete "${p.name}" from this browser? It cannot be undone. (File › Download the code keeps a copy first.)`)) return;
    const i = projects.indexOf(p);
    projects.splice(i, 1);
    curId = projects[Math.min(i, projects.length - 1)].id;
    fillList();
    openProject(curId);
  }

  // ---- the code: colors, line numbers, the line of the cursor ----
  function paintCode() {
    hl.innerHTML = W.codeColors.paint(code.value, marks);
    const n = code.value.split('\n').length;
    let s = '';
    for (let i = 1; i <= n; i++) {
      const c = [marks.get(i), locked.has(i) && 'lk'].filter(Boolean).join(' ');
      s += c ? `<span class="${c}">${i}</span>\n` : `${i}\n`;
    }
    gutter.innerHTML = s;
    syncScroll();
  }
  function syncScroll() {
    hl.scrollTop = gutter.scrollTop = code.scrollTop;
    hl.scrollLeft = code.scrollLeft;
    placeCur();
  }
  const caretLine = () => code.value.slice(0, code.selectionStart).split('\n').length;
  function placeCur() { curline.style.top = `${PAD + (caretLine() - 1) * LH - code.scrollTop}px`; }
  function onCaret() {
    placeCur();
    const before = code.value.slice(0, code.selectionStart), ln = before.split('\n').length;
    caretInfo.textContent = `Line ${ln}, column ${before.length - before.lastIndexOf('\n')}`;
    light(document.activeElement === code ? ln : 0);
  }
  // the part of the diagram that the line of the cursor draws
  function light(ln) {
    for (const el of pic.querySelectorAll('.lit')) el.classList.remove('lit');
    if (ln) for (const el of pic.querySelectorAll(`[data-line="${ln}"]`)) el.classList.add('lit');
  }
  function goTo(line, col = 1) {
    if (main.dataset.layout === 'diagram') setLayout('split');
    const L = code.value.split('\n');
    line = Math.max(1, Math.min(line, L.length));
    let at = 0;
    for (let i = 0; i < line - 1; i++) at += L[i].length + 1;
    const c = Math.max(0, Math.min(col - 1, L[line - 1].length));
    code.focus({ preventScroll: true });
    code.setSelectionRange(at + c, at + L[line - 1].length);
    code.scrollTop = Math.max(0, (line - 1) * LH - code.clientHeight / 2 + LH);
    syncScroll();
    onCaret();
  }

  // one change of the text, as one step that Ctrl+Z takes back (execCommand keeps the undo of the text area)
  function edit(a, b, s) {
    const back = document.activeElement !== code;
    code.focus({ preventScroll: true });
    code.setSelectionRange(a, b);
    let ok = false;
    try { ok = document.execCommand(s ? 'insertText' : 'delete', false, s); } catch (e) { ok = false; }
    if (!ok) { code.setRangeText(s, a, b, 'end'); onInput(); }
    if (back && main.dataset.layout === 'diagram') code.blur();
  }
  function undo(redo) {
    const back = document.activeElement !== code;
    code.focus({ preventScroll: true });
    document.execCommand(redo ? 'redo' : 'undo');
    if (back && main.dataset.layout === 'diagram') code.blur();
  }
  // the whole lines of the selection: { a, b, text }
  function lineRange() {
    const v = code.value, s = code.selectionStart;
    let e = code.selectionEnd;
    if (e > s && v[e - 1] === '\n') e--;
    const a = v.lastIndexOf('\n', s - 1) + 1;
    let b = v.indexOf('\n', e);
    if (b < 0) b = v.length;
    return { a, b, text: v.slice(a, b) };
  }
  function setLines(a, b, out) { edit(a, b, out); code.setSelectionRange(a, a + out.length); }
  function toggleComment() {
    const { a, b, text } = lineRange(), L = text.split('\n'), used = L.filter((l) => l.trim());
    if (!used.length) return;
    const all = used.every((l) => /^\s*#/.test(l));
    const ind = Math.min(...used.map((l) => /^\s*/.exec(l)[0].length));
    setLines(a, b, L.map((l) => (!l.trim() ? l : all ? l.replace(/^(\s*)# ?/, '$1') : l.slice(0, ind) + '# ' + l.slice(ind))).join('\n'));
  }
  function indent(d) {
    const { a, b, text } = lineRange();
    setLines(a, b, text.split('\n').map((l) => (d > 0 ? (l ? '  ' + l : l) : l.replace(/^( {1,2}|\t)/, ''))).join('\n'));
  }
  function dupLines() {
    const { b, text } = lineRange();
    edit(b, b, '\n' + text);
    code.setSelectionRange(b + 1, b + 1 + text.length);
  }
  function moveLines(d) {
    const v = code.value, { a, b, text } = lineRange();
    if (d < 0) {
      if (a === 0) return;
      const pa = v.lastIndexOf('\n', a - 2) + 1, prev = v.slice(pa, a - 1);
      edit(pa, b, text + '\n' + prev);
      code.setSelectionRange(pa, pa + text.length);
    } else {
      if (b >= v.length) return;
      let nb = v.indexOf('\n', b + 1);
      if (nb < 0) nb = v.length;
      const next = v.slice(b + 1, nb);
      edit(a, nb, next + '\n' + text);
      code.setSelectionRange(a + next.length + 1, a + next.length + 1 + text.length);
    }
  }
  function newline() {
    const v = code.value, s = code.selectionStart, line = v.slice(v.lastIndexOf('\n', s - 1) + 1, s);
    edit(s, code.selectionEnd, '\n' + /^\s*/.exec(line)[0] + (/\{\s*$/.test(line) ? '  ' : ''));
  }
  function askLine() {
    const n = parseInt(prompt('Go to line:', String(caretLine())), 10);
    if (n > 0) goTo(n);
  }
  function nextProblem(d) {
    if (!problems.length) return;
    const ln = caretLine(), list = problems.slice().sort((x, y) => x.line - y.line || x.col - y.col);
    const p = d > 0 ? list.find((x) => x.line > ln) || list[0] : list.slice().reverse().find((x) => x.line < ln) || list[list.length - 1];
    goTo(p.line, p.col);
  }

  // ---- the diagram ----
  function onInput() {
    paintCode();
    onCaret();
    clearTimeout(timer);
    timer = setTimeout(draw, 250);
  }
  function draw() {
    clearTimeout(timer);
    timer = null;
    const p = current(), text = code.value;
    if (p.text !== text) { p.text = text; if (folder) saveSoon(p); }
    if (!folder) saveLocal();
    let r;
    try { r = W.run(text, fileOf(p), { measure: true }); } catch (e) {
      r = { errors: [{ level: 'error', line: 1, col: 1, msg: `Wombat stopped with an internal error: ${e.message}. Please tell us, with this code.` }], warnings: [] };
      console.error(e);
    }
    problems = r.errors.concat(r.warnings);
    marks = new Map();
    for (const d of problems) if (!marks.has(d.line) || d.level === 'error') marks.set(d.line, d.level === 'error' ? 'bad' : 'warn');
    msgs.innerHTML = problems.map((d, i) => `<li class="${d.level}" data-i="${i}"><b>line ${d.line}:${d.col}</b>${esc(d.msg)}</li>`).join('');
    const ne = r.errors.length, nw = r.warnings.length;
    errBtn.textContent = !ne && !nw ? 'no problems' : [ne && `${ne} error${ne > 1 ? 's' : ''}`, nw && `${nw} warning${nw > 1 ? 's' : ''}`].filter(Boolean).join(' · ');
    errBtn.className = 'errs ' + (ne ? 'bad' : nw ? 'warn' : 'ok');
    if (r.svg) {
      last = r;
      pic.innerHTML = r.svg;
      pic.classList.remove('old');
      const s = r.stats;
      stats.textContent = `${r.width}×${r.height} · ${r.model.nodes.length} boxes · ${r.model.edges.length} lines · crossings ${s.crossings} · bends ${s.bends}${s.overlaps ? ` · overlaps ${s.overlaps}` : ''}${s.labelHits ? ` · texts on things ${s.labelHits}` : ''}`;
    } else {
      pic.classList.toggle('old', !!last);
      stats.textContent = last ? 'the picture is the last one without errors' : '';
    }
    showTalk(r);
    paintCode();
    pic.classList.toggle('can-drag', hintsOk());
    applyZoom();
    onCaret();
  }
  msgs.addEventListener('click', (ev) => { const li = ev.target.closest('li'); if (li) { const d = problems[+li.dataset.i]; goTo(d.line, d.col); } });
  errBtn.addEventListener('click', () => nextProblem(1));

  // ---- the conversation in the file: remarks, questions, versions and locks (see js/core/talk.js) ----
  // Every button writes in the code, as one step that Ctrl+Z takes back. A button that would write on a locked line
  // is off: the lock is the user's, and only the user takes it out (in the code).
  const talkEl = $('talk'), talkList = $('talkList'), talkSum = $('talkSum');
  let talk = null, talkItems = [];
  const lineStart = (n) => { const L = code.value.split('\n'); let at = 0; for (let i = 0; i < n - 1 && i < L.length; i++) at += L[i].length + 1; return at; };
  const lineText = (n) => code.value.split('\n')[n - 1] || '';
  const quote = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
  // the words of a line of the code, with their places (to put or take an option)
  const wordsOf = (n) => W.read.lex(lineText(n), n, '', [], { hash: !!(last && W.languages[last.model.lang] && W.languages[last.model.lang].hashWords) }).toks;
  // key=value on line n: put in place of the one there, or after the last word (not after a # comment)
  function setOption(n, key, value) {
    const toks = wordsOf(n), t = toks.find((x) => x.t === 'option' && x.k === key), at = lineStart(n);
    const opt = `${key}=${/^[\w.-]+$/.test(value) ? value : quote(value)}`;
    if (t) edit(at + t.at, at + t.end, opt);
    else { const end = toks.length ? toks[toks.length - 1].end : lineText(n).length; edit(at + end, at + end, ' ' + opt); }
    draw();
  }
  // a word or an option out of line n, with the spaces before it
  function dropWord(n, t) {
    const at = lineStart(n), sp = lineText(n).slice(0, t.at).match(/[ \t]*$/)[0].length;
    edit(at + t.at - sp, at + t.end, '');
    draw();
  }
  function deleteLine(n) {
    const a = lineStart(n), L = code.value.split('\n');
    edit(a, Math.min(code.value.length, a + L[n - 1].length + 1), '');
    draw();
  }
  // a remark for Claude, at the end of the file; on: the name of a part (or none: the whole diagram)
  function addRemark(on) {
    if (on === undefined) {
      // the part that the line of the cursor draws, if it is a box or a group
      const ln = caretLine(), el = pic.querySelector(`g[data-id][data-line="${ln}"]`);
      on = el && partIds().has(el.dataset.id) ? el.dataset.id : null;
    }
    const text = prompt(`A remark for Claude${on ? ` on ${on}` : ' on the whole diagram (right-click a box for a remark on it)'}:\nWhat should change, or what to look at.`, '');
    if (!text || !text.trim()) return;
    const v = code.value, ins = `${v && !v.endsWith('\n') ? '\n' : ''}remark ${quote(text.trim())}${on ? ` on ${on}` : ''}\n`;
    edit(v.length, v.length, ins);
    draw();
    note('Wrote the remark at the end of the code. Claude reads it with --notes.');
  }
  const partIds = () => new Set(last ? last.model.nodes.map((n) => n.id).concat(last.model.groups.map((g) => g.id)) : []);
  function showTalk(r) {
    if (r.model && r.model.talk) { talk = r.model.talk; locked = W.talk.lockedLines(r.model); }
    else if (r.errors.length) { /* with errors, the last conversation stays */ } else { talk = null; locked = new Set(); }
    const T = talk;
    talkItems = [];
    const has = T && (T.remarks.length || T.asks.length || T.chooses.length || T.locks.length);
    talkEl.hidden = !has;
    for (const g of pic.querySelectorAll('.remarked')) g.classList.remove('remarked');
    if (!has) return;
    const on = (item) => (item.on.length ? ` <span class="on">on ${esc(item.on.map((x) => x.id).join(', '))}</span>` : '');
    const off = (n) => (locked.has(n) ? ' disabled title="This line is locked"' : '');
    const rows = [];
    const add = (item, html) => { talkItems.push(item); rows.push(`<li data-i="${talkItems.length - 1}" class="${item.cls}">${html}</li>`); };
    for (const m of T.remarks) {
      if (m.done === null) add({ ...m, cls: 'todo' }, `<span class="who">for Claude</span>${esc(m.text)}${on(m)}`);
      else add({ ...m, cls: 'done' }, `<span class="who">done</span>${esc(m.text)}${m.done ? ` <span class="said">${esc(m.done)}</span>` : ''}${on(m)}<span class="btns"><button type="button" data-do="ok"${off(m.line)} title="It looks good: delete the remark">Looks good</button><button type="button" data-do="again"${off(m.line)} title="Take done out: the remark goes back to Claude">Not yet</button></span>`);
    }
    for (const a of T.asks) {
      if (a.answer === null) add({ ...a, cls: 'ask' }, `<span class="who">question</span>${esc(a.text)}${on(a)}<span class="btns"><button type="button" data-do="yes"${off(a.line)}>Yes</button><button type="button" data-do="no"${off(a.line)}>No</button><button type="button" data-do="answer"${off(a.line)}>Answer…</button></span>`);
      else add({ ...a, cls: 'answered' }, `<span class="who">answered</span>${esc(a.text)} <span class="said">${esc(a.answer)}</span>${on(a)}`);
    }
    for (const c of T.chooses) {
      add({ ...c, on: [], cls: 'choose' }, `<span class="who">versions</span>${esc(c.name)}<span class="btns">${c.options.map((o) => `<button type="button" data-do="use" data-v="${esc(o)}" class="${o === c.use ? 'on' : ''}"${off(c.line)} title="Draw the version ${esc(c.name)}:${esc(o)}">${esc(o)}</button>`).join('')}</span>`);
    }
    talkList.innerHTML = rows.join('');
    const todo = T.remarks.filter((m) => m.done === null).length + T.asks.filter((a) => a.answer !== null).length, wait = T.asks.filter((a) => a.answer === null).length + T.remarks.filter((m) => m.done !== null).length;
    talkSum.textContent = [todo && `${todo} for Claude`, wait && `${wait} for you`, T.locks.length && `${T.locks.length} locked`].filter(Boolean).join(' · ');
    // the parts named by the remarks that Claude still has to do
    const ids = new Set(T.remarks.filter((m) => m.done === null).flatMap((m) => m.on.map((x) => x.id)));
    for (const g of pic.querySelectorAll('g[data-id]')) if (ids.has(g.dataset.id)) g.classList.add('remarked');
  }
  talkList.addEventListener('click', (ev) => {
    const li = ev.target.closest('li');
    if (!li) return;
    const it = talkItems[+li.dataset.i], b = ev.target.closest('button');
    if (!b) { goTo(it.line, it.col); return; }
    if (b.disabled) return;
    const what = b.dataset.do;
    if (what === 'ok') { deleteLine(it.line); note('Deleted the remark (Ctrl+Z takes it back).'); }
    else if (what === 'again') { const t = wordsOf(it.line).find((x) => (x.t === 'option' && x.k === 'done') || (x.t === 'word' && x.v === 'done')); if (t) dropWord(it.line, t); note('The remark goes back to Claude.'); }
    else if (what === 'yes' || what === 'no') setOption(it.line, 'answer', what);
    else if (what === 'answer') { const s = prompt(`Your answer to: ${it.text}`, ''); if (s && s.trim()) setOption(it.line, 'answer', s.trim()); }
    else if (what === 'use') setOption(it.line, 'use', b.dataset.v);
  });
  // the mouse over a line of the list lights up its parts in the picture
  talkList.addEventListener('mouseover', (ev) => {
    const li = ev.target.closest('li');
    for (const el of pic.querySelectorAll('.lit')) el.classList.remove('lit');
    if (!li) return;
    const ids = new Set(talkItems[+li.dataset.i].on.map((x) => x.id));
    for (const g of pic.querySelectorAll('g[data-id]')) if (ids.has(g.dataset.id)) g.classList.add('lit');
  });
  talkList.addEventListener('mouseleave', () => light(0));
  $('talkAdd').addEventListener('click', () => addRemark(null));
  $('talkFold').addEventListener('click', () => { talkEl.classList.toggle('folded'); store.set('wombat.talkFolded', talkEl.classList.contains('folded') ? '1' : ''); });
  if (store.get('wombat.talkFolded')) talkEl.classList.add('folded');
  // a right click on a box or a group: a remark on it
  pic.addEventListener('contextmenu', (e) => {
    const el = e.target.closest('g[data-id]');
    if (!el || !partIds().has(el.dataset.id)) return;
    e.preventDefault();
    const id = el.dataset.id, ln = +el.dataset.line;
    bar.popup([
      { label: `A remark on ${id}…`, icon: 'comment', run: () => addRemark(id) },
      { label: 'Go to its line', icon: 'goto', run: () => goTo(ln) },
    ], e.clientX, e.clientY);
  });

  // ---- zoom ----
  const STEPS = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5, 2, 3, 4];
  function zoomNow() {
    if (!last) return 1;
    if (zoom !== 'fit') return zoom;
    const w = pic.clientWidth - 40, h = pic.clientHeight - 40;
    return w > 0 && h > 0 ? Math.max(0.1, Math.min(1, w / last.width, h / last.height)) : 1;
  }
  function applyZoom() {
    const svg = pic.querySelector('svg'), z = zoomNow();
    if (svg && last) { svg.style.width = `${last.width * z}px`; svg.style.height = `${last.height * z}px`; }
    zoomPct.textContent = `${Math.round(z * 100)}%`;
  }
  function setZoom(z) { zoom = z; applyZoom(); }
  function zoomBy(d) {
    const z = zoomNow();
    setZoom((d > 0 ? STEPS.find((s) => s > z + 1e-6) : STEPS.slice().reverse().find((s) => s < z - 1e-6)) || z);
  }
  if (window.ResizeObserver) new ResizeObserver(() => { if (zoom === 'fit') applyZoom(); }).observe(pic);
  pic.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1 : -1); } }, { passive: false });
  $('zIn').addEventListener('click', () => zoomBy(1));
  $('zOut').addEventListener('click', () => zoomBy(-1));
  $('zFit').addEventListener('click', () => setZoom('fit'));
  zoomPct.addEventListener('click', () => setZoom(1));

  // ---- the views and the line between code and diagram ----
  const LAYOUTS = ['code', 'split', 'diagram'];
  function setLayout(l) {
    main.dataset.layout = l;
    for (const b of document.querySelectorAll('#layoutSw button')) b.classList.toggle('on', b.dataset.layout === l);
    store.set('wombat.layout', l);
    $('codeSide').scrollLeft = 0;
    applyZoom();
    if (l === 'code') code.focus({ preventScroll: true });
  }
  for (const b of document.querySelectorAll('#layoutSw button')) b.addEventListener('click', () => setLayout(b.dataset.layout));
  let codeW = Math.max(18, Math.min(82, parseFloat(store.get('wombat.codeWidth')) || 42));
  main.style.setProperty('--code-w', `${codeW}%`);
  divider.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    divider.setPointerCapture(e.pointerId);
    divider.classList.add('drag');
    const move = (ev) => {
      const r = main.getBoundingClientRect();
      codeW = Math.max(18, Math.min(82, ((ev.clientX - r.left) / r.width) * 100));
      main.style.setProperty('--code-w', `${codeW.toFixed(1)}%`);
      applyZoom();
    };
    const up = () => {
      divider.removeEventListener('pointermove', move);
      divider.removeEventListener('pointerup', up);
      divider.classList.remove('drag');
      store.set('wombat.codeWidth', codeW.toFixed(1));
    };
    divider.addEventListener('pointermove', move);
    divider.addEventListener('pointerup', up);
  });
  divider.addEventListener('dblclick', () => { codeW = 42; main.style.setProperty('--code-w', '42%'); store.set('wombat.codeWidth', '42'); applyZoom(); });

  // ---- a click goes to the line; dragging a box beside another writes a hint ----
  const ID = /^[A-Za-z_][\w.-]*$/;
  function hintsOk() {
    const lang = last && W.languages[last.model.lang];
    return !!last && !pic.classList.contains('old') && !(lang && lang.hints === false);
  }
  // the boxes whose name is written in the code (not note1, initial2… that Wombat names itself)
  const written = (id) => new RegExp(`(^|[^\\w.-])${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\w.-])`, 'm').test(code.value);
  function boxes() {
    const ids = new Set(last.model.nodes.map((n) => n.id).filter(written)), out = new Map();
    for (const g of pic.querySelectorAll('g[data-id]')) {
      const id = g.dataset.id;
      if (ids.has(id) && !out.has(id)) { const b = g.getBBox(); out.set(id, { x: b.x, y: b.y, w: b.width, h: b.height }); }
    }
    return out;
  }
  // where the dragged box is now, said as a hint: the nearest box and the side it is on
  function suggest(d, dx, dy) {
    const me = d.boxes.get(d.id);
    if (!me) return null;
    const cx = me.x + me.w / 2 + dx, cy = me.y + me.h / 2 + dy;
    let best = null, bd = Infinity;
    for (const [id, b] of d.boxes) {
      if (id === d.id || !ID.test(id)) continue;
      const gx = Math.max(b.x - cx, 0, cx - b.x - b.w), gy = Math.max(b.y - cy, 0, cy - b.y - b.h), dd = Math.hypot(gx, gy);
      if (dd < bd) { bd = dd; best = id; }
    }
    if (!best || bd > Math.max(120, me.w, me.h) * 1.2) return null;
    const b = d.boxes.get(best);
    const rx = (cx - b.x - b.w / 2) / ((b.w + me.w) / 2), ry = (cy - b.y - b.h / 2) / ((b.h + me.h) / 2);
    if (Math.abs(rx) < 0.35 && Math.abs(ry) < 0.35) return null;
    const where = Math.abs(rx) >= Math.abs(ry) ? (rx > 0 ? 'right of' : 'left of') : ry > 0 ? 'below' : 'above';
    return { text: `place ${d.id} ${where} ${best}` };
  }
  // the hint goes in place of the box's own "place" line (its comment stays), or at the end of the code. A locked
  // place line stays as it is.
  function writeHint(id, h) {
    const v = code.value, idRe = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = new RegExp(`^([ \\t]*)place[ \\t]+${idRe}[ \\t]+(?:below|above|left[ \\t]+of|right[ \\t]+of)[ \\t]+\\S+([ \\t]+lock)?([ \\t]+#.*)?[ \\t]*$`, 'm').exec(v);
    const a = m ? m.index : v.length, b = m ? m.index + m[0].length : v.length;
    if (m && (m[2] || locked.has(v.slice(0, a).split('\n').length))) { note(`"${m[0].trim()}" is locked: change it in the code, or take its lock out.`, true); return; }
    const ins = m ? m[1] + h.text + (m[3] || '') : `${v && !v.endsWith('\n') ? '\n' : ''}${h.text}\n`;
    edit(a, b, ins);
    const at = a + ins.replace(/\n$/, '').length;
    code.setSelectionRange(at, at);
    draw();
    note(`Wrote "${h.text}" in the code (Ctrl+Z takes it back).`);
  }
  function tip(text, x, y, ok) {
    dragTip.hidden = !text;
    if (!text) return;
    dragTip.textContent = text;
    dragTip.classList.toggle('none', !ok);
    dragTip.style.left = `${x + 14}px`;
    dragTip.style.top = `${y + 18}px`;
  }
  function cancelDrag() {
    if (!drag) return;
    if (drag.g) { drag.g.removeAttribute('transform'); drag.g.classList.remove('dragging'); }
    drag = null;
    tip(null);
  }
  pic.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const el = e.target.closest('[data-line]');
    if (!el) return;
    e.preventDefault();
    drag = { id: el.dataset.id, line: +el.dataset.line, x: e.clientX, y: e.clientY, moved: false, g: null };
    if (hintsOk() && ID.test(drag.id) && last.model.nodes.some((n) => n.id === drag.id) && written(drag.id)) {
      drag.g = Array.prototype.find.call(pic.querySelectorAll('g[data-id]'), (g) => g.dataset.id === drag.id) || null;
    }
    pic.setPointerCapture(e.pointerId);
  });
  pic.addEventListener('pointermove', (e) => {
    if (!drag || !drag.g || (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5)) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.boxes = boxes();
      drag.scale = pic.querySelector('svg').getScreenCTM().a || 1;
      drag.g.classList.add('dragging');
    }
    const dx = (e.clientX - drag.x) / drag.scale, dy = (e.clientY - drag.y) / drag.scale;
    drag.g.setAttribute('transform', `translate(${dx.toFixed(1)},${dy.toFixed(1)})`);
    drag.hint = suggest(drag, dx, dy);
    tip(drag.hint ? drag.hint.text : 'drop it beside another box', e.clientX, e.clientY, !!drag.hint);
  });
  pic.addEventListener('pointerup', () => {
    const d = drag;
    if (!d) return;
    const hint = d.moved && d.hint;
    cancelDrag();
    if (!d.moved) { if (d.line) goTo(d.line); return; }
    if (hint) writeHint(d.id, hint);
  });
  pic.addEventListener('pointercancel', cancelDrag);

  // ---- downloads ----
  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const baseName = () => slug(folder ? current().id : current().name);
  function downloadPic(png) {
    if (timer) draw();
    if (!last) { note('There is no picture yet: fix the errors first.', true); return; }
    // the PNG is drawn by Wombat: the same bytes as the command line with -s 2
    save(png ? new Blob([W.toPNG(last.svg, { scale: 2 })], { type: 'image/png' }) : new Blob([last.svg], { type: 'image/svg+xml' }), `${baseName()}.${png ? 'png' : 'svg'}`);
  }
  function downloadCode() { save(new Blob([code.value], { type: 'text/plain' }), `${baseName()}.wombat`); }
  function downloadZip() {
    if (timer) draw();
    const used = new Set();
    const files = projects.map((p) => {
      const base = folder ? p.id.replace(/\.wombat$/i, '') : slug(p.name);
      let n = `${base}.wombat`, k = 2;
      while (used.has(n)) n = `${base}-${k++}.wombat`;
      used.add(n);
      return { name: n, text: p.text };
    });
    save(new Blob([W.zip(files)], { type: 'application/zip' }), `${folder ? slug(folder.name) : 'wombat-diagrams'}.zip`);
  }

  // a short line in the status bar (saved, written, could not…)
  function note(msg, bad) {
    clearTimeout(noteTimer);
    noteEl.textContent = msg;
    noteEl.classList.toggle('bad', !!bad);
    noteTimer = setTimeout(() => { noteEl.textContent = ''; }, bad ? 8000 : 4000);
  }

  // ---- the panels: the language in one minute (F1) and the shortcuts (Shift+F1) ----
  const kp = W.keys.panel(keys, $('keysBody'), keysFind);
  function toggleHelp(on) {
    const open = on === undefined ? help.hidden : on;
    if (open) toggleKeys(false);
    help.hidden = !open;
  }
  function toggleKeys(on) {
    const open = on === undefined ? keys.hidden : on;
    if (open) { toggleHelp(false); kp.open(); keys.hidden = false; keysFind.focus(); } else {
      keys.hidden = true;
      if (document.activeElement === keysFind) code.focus({ preventScroll: true });
    }
  }
  $('helpClose').addEventListener('click', () => toggleHelp(false));
  $('keysClose').addEventListener('click', () => toggleKeys(false));

  // ---- the menus ----
  const theme = (t, label, icon) => ({ label, icon, on: () => W.theme.pref() === t, run: () => W.theme.set(t) });
  const menus = [
    { label: 'File', items: [
      { label: () => (folder ? 'New file in the folder…' : 'New diagram…'), icon: 'new', key: 'Alt+N', run: newDiagram },
      { label: () => (folder ? 'Add files to the folder…' : 'Open files…'), icon: 'open', key: 'Ctrl+O', run: () => fileIn.click() },
      { label: 'Examples', icon: 'examples', sub: () => W.examples.map((e) => ({ label: e.title, icon: 'viewDiagram', run: () => openExample(e) })) },
      '-',
      { label: 'Rename…', icon: 'rename', run: rename, visible: () => !folder },
      { label: 'Duplicate', icon: 'duplicate', run: duplicate },
      { label: 'Delete…', icon: 'delete', run: remove, visible: () => !folder, enabled: () => projects.length > 1 },
      '-',
      { label: 'Download the picture as SVG', icon: 'svg', key: 'Ctrl+S', run: () => downloadPic(false) },
      { label: 'Download the picture as PNG', icon: 'png', key: 'Ctrl+Shift+S', run: () => downloadPic(true) },
      { label: 'Download the code (.wombat)', icon: 'code', run: downloadCode },
      { label: 'Download all as .zip', icon: 'zip', run: downloadZip },
      '-',
      { label: 'Copy a link to this diagram', icon: 'link', run: copyLink },
    ] },
    { label: 'Edit', items: [
      { label: 'Undo', icon: 'undo', key: 'Ctrl+Z', run: () => undo(false) },
      { label: 'Redo', icon: 'redo', key: 'Ctrl+Y', run: () => undo(true) },
      '-',
      { label: 'Select all', icon: 'all', key: 'Ctrl+A', run: () => { code.focus(); code.select(); } },
      { label: 'Comment the lines', icon: 'comment', key: 'Ctrl+/', run: toggleComment },
      { label: 'Copy the line below', icon: 'line2', key: 'Ctrl+D', run: dupLines },
      { label: 'Move the line up', icon: 'up', key: 'Alt+Up', run: () => moveLines(-1) },
      { label: 'Move the line down', icon: 'down', key: 'Alt+Down', run: () => moveLines(1) },
      '-',
      { label: 'Go to line…', icon: 'goto', key: 'Ctrl+G', run: askLine },
      { label: 'A remark for Claude…', icon: 'comment', key: 'Alt+M', run: () => addRemark() },
      { label: 'Next problem', icon: 'problem', key: 'F8', run: () => nextProblem(1), enabled: () => problems.length > 0 },
    ] },
    { label: 'View', items: [
      { label: 'Code', icon: 'viewCode', key: 'Alt+1', on: () => main.dataset.layout === 'code', run: () => setLayout('code') },
      { label: 'Split', icon: 'viewSplit', key: 'Alt+2', on: () => main.dataset.layout === 'split', run: () => setLayout('split') },
      { label: 'Diagram', icon: 'viewDiagram', key: 'Alt+3', on: () => main.dataset.layout === 'diagram', run: () => setLayout('diagram') },
      '-',
      { label: 'Zoom in', icon: 'zoomIn', key: 'Ctrl+=', run: () => zoomBy(1) },
      { label: 'Zoom out', icon: 'zoomOut', key: 'Ctrl+-', run: () => zoomBy(-1) },
      { label: 'Real size (100%)', icon: 'actual', key: 'Ctrl+1', run: () => setZoom(1) },
      { label: 'Fit in the view', icon: 'fit', key: 'Ctrl+0', on: () => zoom === 'fit', run: () => setZoom('fit') },
      '-',
      { label: 'Theme', icon: 'theme', sub: [theme('light', 'Light', 'sun'), theme('dark', 'Dark', 'moon'), theme('system', 'System (like the computer)', 'system')] },
    ] },
    { label: 'Help', items: [
      { label: 'The language in one minute', icon: 'help', key: 'F1', run: () => toggleHelp(true) },
      { label: 'Keyboard shortcuts', icon: 'keys', key: 'Shift+F1', run: () => toggleKeys(true) },
      { label: 'The guide', icon: 'book', run: () => window.open('https://github.com/brlebtag/Wombat/blob/master/docs/guide/README.md', '_blank', 'noopener') },
      '-',
      { label: () => `Wombat ${W.version} on GitHub`, icon: 'link', run: () => window.open('https://github.com/brlebtag/Wombat', '_blank', 'noopener') },
    ] },
  ];
  const bar = W.ui.menubar($('menubar'), menus);
  $('btnDownload').addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    bar.popup(menus[0].items.slice(-4), r.right - 250, r.bottom + 2);
  });

  // the buttons of the list of diagrams, and the icons of the other buttons
  for (const [id, ic] of [['fileAdd', 'new'], ['fileRen', 'rename'], ['fileDel', 'delete'], ['fileZip', 'zip']]) $(id).innerHTML = W.icon(ic);
  for (const b of document.querySelectorAll('[data-icon]')) b.insertAdjacentHTML('afterbegin', W.icon(b.dataset.icon));
  $('fileAdd').addEventListener('click', newDiagram);
  $('fileRen').addEventListener('click', rename);
  $('fileDel').addEventListener('click', remove);
  $('fileZip').addEventListener('click', downloadZip);
  fileSel.addEventListener('change', () => openProject(fileSel.value));
  fileIn.addEventListener('change', () => { openFiles(Array.from(fileIn.files)); fileIn.value = ''; });

  // ---- the keys ----
  code.addEventListener('input', onInput);
  code.addEventListener('scroll', syncScroll);
  code.addEventListener('focus', onCaret);
  code.addEventListener('blur', () => light(0));
  document.addEventListener('selectionchange', () => { if (document.activeElement === code) onCaret(); });
  code.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) indent(-1);
      else if (code.value.slice(code.selectionStart, code.selectionEnd).includes('\n')) indent(1);
      else edit(code.selectionStart, code.selectionEnd, '  ');
    } else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); newline(); }
  });
  document.addEventListener('keydown', (e) => {
    const ctrl = e.ctrlKey || e.metaKey, k = e.key, inCode = e.target === code;
    const typing = inCode || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || '');
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (k === 'F1') { stop(); if (e.shiftKey) toggleKeys(); else toggleHelp(); return; }
    if (ctrl && k === '?') { stop(); toggleKeys(); return; }
    if (k === 'Escape') {
      if (drag) { stop(); cancelDrag(); } else if (!keys.hidden) { stop(); toggleKeys(false); } else if (!help.hidden) { stop(); toggleHelp(false); }
      return;
    }
    if (k === 'F8') { stop(); nextProblem(e.shiftKey ? -1 : 1); return; }
    if (e.altKey && !ctrl) {
      const v = { Digit1: 'code', Digit2: 'split', Digit3: 'diagram' }[e.code];
      if (v) { stop(); setLayout(v); return; }
      if (e.code === 'KeyN') { stop(); newDiagram(); return; }
      if (e.code === 'KeyM') { stop(); addRemark(); return; }
      if (k === 'PageUp' || k === 'PageDown') { stop(); stepProject(k === 'PageUp' ? -1 : 1); return; }
      if (inCode && (k === 'ArrowUp' || k === 'ArrowDown')) { stop(); moveLines(k === 'ArrowUp' ? -1 : 1); return; }
    }
    if (ctrl && !e.altKey) {
      const l = k.toLowerCase();
      if (l === 's') { stop(); downloadPic(e.shiftKey); return; }
      if (l === 'o') { stop(); fileIn.click(); return; }
      if (l === 'g') { stop(); askLine(); return; }
      if (k === '=' || k === '+') { stop(); zoomBy(1); return; }
      if (k === '-' || k === '_') { stop(); zoomBy(-1); return; }
      if (k === '0') { stop(); setZoom('fit'); return; }
      if (k === '1') { stop(); setZoom(1); return; }
      if (inCode && k === '/') { stop(); toggleComment(); return; }
      if (inCode && l === 'd') { stop(); dupLines(); return; }
      if (!typing && (l === 'z' || l === 'y')) { stop(); undo(l === 'y' || e.shiftKey); }
    }
  });

  // ---- folder mode: the .wombat files of a folder, through the local server ----
  async function startFolder() {
    if (!/^https?:$/.test(location.protocol) || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return false;
    let info;
    try {
      const r = await fetch('/__dir/info', { cache: 'no-store' });
      if (!r.ok) return false;
      info = await r.json();
    } catch (e) { return false; }
    if (!info || !info.dir) return false;
    folder = { name: info.name, local: info.local, saved: new Map(), timers: new Map() };
    projects = Object.keys(info.files).map((p) => ({ id: p, name: p, text: info.files[p] }));
    for (const p of projects) folder.saved.set(p.id, p.text);
    // an empty folder: a first file, written at the first change
    if (!projects.length) projects.push({ id: 'diagram.wombat', name: 'diagram.wombat', text: welcome() });
    // the file in the address (http://localhost:5321/#shop/checkout.wombat), or the last one seen
    const want = fromHash() || store.get('wombat.dirFile');
    curId = projects.some((p) => p.id === want) ? want : projects[0].id;
    window.addEventListener('hashchange', () => { const h = fromHash(); if (h && h !== curId && projects.some((p) => p.id === h)) openProject(h); });
    folderTag.hidden = false;
    folderTag.lastChild.textContent = info.name;
    folderTag.title = `Folder mode: the .wombat files of the folder ${info.name}. What you change is saved there; what another program (Claude) saves there appears here at once.`;
    listen();
    return true;
  }
  function fromHash() { try { return decodeURIComponent(location.hash.slice(1)).replace(/\\/g, '/'); } catch (e) { return ''; } }
  function folderAdd(path, text) {
    projects.push({ id: path, name: path, text });
    projects.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    fillList();
    put(path, text);
    openProject(path);
  }
  function saveSoon(p) {
    if (!folder.local) { note('This page is not on this computer: the folder is only read.', true); return; }
    clearTimeout(folder.timers.get(p.id));
    folder.timers.set(p.id, setTimeout(() => put(p.id, p.text), 300));
  }
  async function put(path, text, keepalive) {
    clearTimeout(folder.timers.get(path));
    folder.timers.delete(path);
    folder.saved.set(path, text);
    try {
      const r = await fetch(`/__dir/file?p=${encodeURIComponent(path)}`, { method: 'PUT', body: text, keepalive: !!keepalive, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      if (!r.ok) throw new Error(await r.text());
      note(`Saved ${path}`);
    } catch (e) { folder.saved.delete(path); note(`Could not save ${path}: ${e.message}`, true); }
  }
  function listen() {
    const es = new EventSource('/__dir/events');
    es.onmessage = async (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      const p = projects.find((q) => q.id === m.path);
      if (m.gone) {
        if (!p || projects.length < 2) return;
        projects.splice(projects.indexOf(p), 1);
        folder.saved.delete(p.id);
        fillList();
        if (p.id === curId) openProject(projects[0].id);
        note(`${m.path} was deleted from the folder.`);
        return;
      }
      let text;
      try {
        const r = await fetch(`/__dir/file?p=${encodeURIComponent(m.path)}`, { cache: 'no-store' });
        if (!r.ok) return;
        text = await r.text();
      } catch (e) { return; }
      if (folder.saved.get(m.path) === text) return; // our own save
      folder.saved.set(m.path, text);
      if (!p) {
        projects.push({ id: m.path, name: m.path, text });
        projects.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
        fillList();
        note(`A new file in the folder: ${m.path}`);
        return;
      }
      p.text = text;
      if (p.id !== curId) return;
      // the file on the screen changed on the disk: the disk wins, as one step that Ctrl+Z takes back
      clearTimeout(folder.timers.get(p.id));
      folder.timers.delete(p.id);
      const s = code.selectionStart, top = code.scrollTop;
      edit(0, code.value.length, text);
      code.setSelectionRange(Math.min(s, text.length), Math.min(s, text.length));
      code.scrollTop = top;
      draw();
      note(`${m.path} changed on the disk.`);
    };
  }
  window.addEventListener('pagehide', () => {
    if (timer) draw();
    if (folder) for (const id of Array.from(folder.timers.keys())) { const p = projects.find((q) => q.id === id); if (p) put(id, p.text, true); }
  });

  // ---- a diagram in a link (#code=…&name=…, js/studio/link.js): it opens beside the others ----
  // The address goes back to normal, so a reload does not open it again. The same code already in the list only
  // opens; a diagram you changed stays, and the link's one comes in with a new name. Folder mode writes nothing.
  async function openLink(hash) {
    const l = W.link.parse(hash);
    if (!l) return;
    if (W.link.parse(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (folder) { note(`A link with a diagram opens on the page without a folder (GitHub Pages, or index.html opened from the disk). Here the diagrams are the files of ${folder.name}.`, true); return; }
    let text;
    try { text = await W.link.decode(l.data); } catch (e) { note(`The diagram of the link did not open: ${e.message}.`, true); return; }
    if (timer) draw();
    const same = projects.find((p) => p.text === text);
    if (same) { if (same.id !== curId) openProject(same.id); note(`"${same.name}" is the diagram of the link, already in your list.`); return; }
    const name = freeName(l.name || 'From a link');
    addProject(name, text);
    note(`"${name}" opened from the link, beside your diagrams.`);
  }
  window.addEventListener('hashchange', () => { openLink(location.hash); });
  // File › Copy a link: the code of the diagram in a link to this page (on the disk, to the page on GitHub Pages)
  async function copyLink() {
    const page = /^https?:$/.test(location.protocol) ? location.origin + location.pathname.replace(/index\.html$/, '') : W.link.PAGE;
    const name = current().name.replace(/\.wombat$/i, '').split('/').pop();
    let url;
    try { url = await W.link.encode(code.value, name, page); } catch (e) { note(`No link: ${e.message}.`, true); return; }
    try { await navigator.clipboard.writeText(url); } catch (e) { prompt('Copy the link (Ctrl+C):', url); return; }
    note(`The link to "${name}" is copied (${url.length} letters). The code goes in the link, and no server keeps it.`);
  }

  // ---- start ----
  (async function start() {
    $('ver').textContent = W.version;
    const l = store.get('wombat.layout');
    setLayout(LAYOUTS.includes(l) ? l : 'split');
    const hash = location.hash; // read before folder mode puts the file's name there
    if (!(await startFolder())) loadLocal();
    fillList();
    openProject(curId);
    openLink(hash);
  })();
})(globalThis.Wombat);
