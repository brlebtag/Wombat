/* Wombat — the page of stage 1: the code on the left, the picture on the right. The picture is drawn again a
   moment after each change; with errors the last good picture stays, faded. The code is kept in this browser.
   A click on the picture goes to the line of that part; a click on a message goes to its line. */
(function (W) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const code = $('code'), gutter = $('gutter'), pic = $('pic'), msgs = $('msgs'), stats = $('stats'), sel = $('exampleSel');
  const KEY = 'wombat.code';
  let timer = null, last = null, marks = new Map();

  $('ver').textContent = W.version;
  const first = W.examples[0].text;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* no storage (file://, private window) */ }
  code.value = saved || first;

  // the examples: the first item is your own code
  const mine = { text: code.value };
  sel.innerHTML = '<option value="">Your diagram</option>' + W.examples.map((e, i) => `<option value="${i}">Example: ${e.title}</option>`).join('');
  sel.addEventListener('change', () => {
    if (sel.value === '') code.value = mine.text;
    else { if (!sel.dataset.example) mine.text = code.value; code.value = W.examples[+sel.value].text; }
    sel.dataset.example = sel.value;
    draw();
  });

  function lines() {
    const n = code.value.split('\n').length;
    let s = '';
    for (let i = 1; i <= n; i++) s += marks.has(i) ? `<span class="${marks.get(i)}">${i}</span>\n` : `${i}\n`;
    gutter.innerHTML = s;
    gutter.scrollTop = code.scrollTop;
  }

  function goTo(line, col = 1) {
    const L = code.value.split('\n');
    let at = 0;
    for (let i = 0; i < line - 1 && i < L.length; i++) at += L[i].length + 1;
    at += Math.max(0, col - 1);
    code.focus();
    code.setSelectionRange(at, at + (L[line - 1] || '').length - Math.max(0, col - 1));
    const lh = 20;
    code.scrollTop = Math.max(0, (line - 4) * lh);
  }

  function draw() {
    clearTimeout(timer);
    const text = code.value;
    if (sel.value === '') { mine.text = text; try { localStorage.setItem(KEY, text); } catch (e) { /* ignore */ } }
    let r;
    try { r = W.run(text, sel.value === '' ? 'diagram.wombat' : `${W.examples[+sel.value].name}.wombat`, { measure: true }); } catch (e) {
      r = { errors: [{ level: 'error', line: 1, col: 1, msg: `Wombat stopped with an internal error: ${e.message}. Please tell us, with this code.` }], warnings: [] };
      console.error(e);
    }
    marks = new Map();
    const all = r.errors.concat(r.warnings);
    for (const d of all) if (!marks.has(d.line) || d.level === 'error') marks.set(d.line, d.level === 'error' ? 'bad' : 'warn');
    msgs.innerHTML = all.map((d, i) => `<li class="${d.level}" data-i="${i}"><b>line ${d.line}:${d.col}</b>${esc(d.msg)}</li>`).join('');
    msgs.onclick = (ev) => { const li = ev.target.closest('li'); if (li) { const d = all[+li.dataset.i]; goTo(d.line, d.col); } };
    lines();
    if (r.svg) {
      last = r;
      pic.innerHTML = r.svg;
      pic.classList.remove('old');
      const s = r.stats;
      stats.textContent = `${r.width}×${r.height} · ${r.model.nodes.length} boxes · ${r.model.edges.length} lines · crossings ${s.crossings} · bends ${s.bends}${s.overlaps ? ` · overlaps ${s.overlaps}` : ''}${s.labelHits ? ` · texts on things ${s.labelHits}` : ''}`;
    } else {
      pic.classList.toggle('old', !!last);
      stats.textContent = `${r.errors.length} error${r.errors.length === 1 ? '' : 's'}: the picture shows the last version without errors`;
    }
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  code.addEventListener('input', () => { lines(); clearTimeout(timer); timer = setTimeout(draw, 250); });
  code.addEventListener('scroll', () => { gutter.scrollTop = code.scrollTop; });
  code.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey) { // two spaces
      e.preventDefault();
      const a = code.selectionStart, b = code.selectionEnd;
      code.setRangeText('  ', a, b, 'end');
      code.dispatchEvent(new Event('input'));
    }
  });
  pic.addEventListener('click', (e) => { const g = e.target.closest('[data-line]'); if (g) goTo(+g.dataset.line); });

  // the picture as a file: the SVG, or the PNG drawn by Wombat (the same bytes as the command line with -s 2)
  function download(png) {
    if (!last) return;
    const name = (sel.value === '' ? (last.model.title || 'diagram') : W.examples[+sel.value].name).replace(/[^\w.-]+/g, '-').toLowerCase();
    const a = document.createElement('a');
    const blob = png ? new Blob([W.toPNG(last.svg, { scale: 2 })], { type: 'image/png' }) : new Blob([last.svg], { type: 'image/svg+xml' });
    a.href = URL.createObjectURL(blob);
    a.download = `${name}.${png ? 'png' : 'svg'}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $('saveSvg').addEventListener('click', () => download(false));
  $('savePng').addEventListener('click', () => download(true));
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); download(e.shiftKey); } });

  draw();
})(globalThis.Wombat);
