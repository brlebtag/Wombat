/* Wombat — every shortcut of the studio, as data (k: the key, or keys that do the same; d: what it does; w: where it
   works). The panel Help › Keyboard shortcuts (Shift+F1) shows this list with a search; the menus show their keys
   from it; npm test checks that every key here is in the guide (docs/guide/start/03-the-studio.md). A new shortcut needs a
   line here. The data has no screen, so the command line can read it too. */
(function (W) {
  'use strict';
  const ANY = 'anywhere', CODE = 'in the code', PIC = 'on the diagram';

  const groups = [
    { title: 'General and files', items: [
      { k: 'F1', d: 'opens and closes the language in one minute', w: ANY },
      { k: ['Shift+F1', 'Ctrl+?'], d: 'opens and closes this list of shortcuts', w: ANY },
      { k: 'Esc', d: 'closes these panels and the menus', w: ANY },
      { k: 'Alt+N', d: 'a new diagram, kept in this browser (in folder mode, a new file in the folder)', w: ANY },
      { k: 'Ctrl+O', d: 'opens .wombat files from the disk: each one becomes a diagram of the list', w: ANY },
      { k: ['Alt+PageUp', 'Alt+PageDown'], d: 'the diagram before or after in the list', w: ANY },
      { k: 'Ctrl+S', d: 'downloads the picture as SVG', w: ANY },
      { k: 'Ctrl+Shift+S', d: 'downloads the picture as PNG, at twice the size', w: ANY },
    ] },
    { title: 'Views and zoom', items: [
      { k: 'Alt+1', d: 'Code: only the code', w: ANY },
      { k: 'Alt+2', d: 'Split: the code and the diagram side by side (drag the line between them)', w: ANY },
      { k: 'Alt+3', d: 'Diagram: only the diagram', w: ANY },
      { k: ['Ctrl+=', 'Ctrl+-'], d: 'zooms the diagram in and out', w: ANY },
      { k: 'Ctrl+1', d: 'shows the diagram at its real size (100%)', w: ANY },
      { k: 'Ctrl+0', d: 'fits the diagram in the view (never above 100%)', w: ANY },
      { k: 'Ctrl+wheel', d: 'zooms in and out', w: PIC },
    ] },
    { title: 'Code', items: [
      { k: 'Ctrl+Z', d: 'undoes (also a hint written by dragging a box)', w: CODE },
      { k: ['Ctrl+Y', 'Ctrl+Shift+Z'], d: 'redoes', w: CODE },
      { k: 'Tab', d: 'two spaces; with lines selected, moves them right', w: CODE },
      { k: 'Shift+Tab', d: 'moves the lines left', w: CODE },
      { k: 'Enter', d: 'a new line with the same indent (two more spaces after a {)', w: CODE },
      { k: 'Ctrl+/', d: 'turns the lines into comments (#), or back', w: CODE },
      { k: 'Ctrl+D', d: 'copies the line (or the selected lines) below', w: CODE },
      { k: ['Alt+Up', 'Alt+Down'], d: 'moves the line (or the selected lines) up or down', w: CODE },
      { k: 'Ctrl+A', d: 'selects all the code', w: CODE },
      { k: 'Ctrl+G', d: 'goes to a line, by its number', w: ANY },
      { k: ['F8', 'Shift+F8'], d: 'goes to the next or the previous error or warning', w: ANY },
      { k: 'Alt+M', d: 'a remark for Claude, at the end of the code, on the part that the line of the cursor draws', w: ANY },
    ] },
    { title: 'The diagram (mouse)', items: [
      { k: 'Click', d: 'goes to the line of that part in the code; the cursor on a line lights up its part', w: PIC },
      { k: 'Drag a box', d: 'drop it beside another box: Wombat writes a hint, as place api below db (Ctrl+Z takes it back)', w: PIC },
      { k: 'Esc', d: 'while dragging, puts the box back', w: PIC },
      { k: 'Right-click a box', d: 'a remark for Claude on that box (or group), written at the end of the code', w: PIC },
    ] },
  ];
  const intro = 'Most keys work anywhere; the ones of the group Code work with the cursor in the code.';

  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  const list = (k) => (Array.isArray(k) ? k : [k]);
  // a key as this computer writes it: on a Mac, ⌘ for Ctrl and ⌥ for Alt
  const shown = (k) => (mac ? String(k).replace(/Ctrl\+/g, '⌘').replace(/Alt\+/g, '⌥') : String(k));
  W.keys = { groups, intro, list, shown };
  if (typeof document === 'undefined') return;

  // ---- the panel (Help › Keyboard shortcuts) ----
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let built = false;
  function build(body) {
    let h = `<p class="keys-intro">${esc(intro)}</p>`;
    for (const g of groups) {
      h += `<section><h3>${esc(g.title)}</h3><table>`;
      for (const it of g.items) {
        const text = [...list(it.k), it.d, it.w || ''].join(' ').toLowerCase();
        h += `<tr data-t="${esc(text)}"><td>${list(it.k).map((k) => `<kbd>${esc(shown(k))}</kbd>`).join(' ')}</td><td>${esc(it.d)}${it.w ? ` <small>· ${esc(it.w)}</small>` : ''}</td></tr>`;
      }
      h += '</table></section>';
    }
    body.innerHTML = h + '<p class="keys-none" hidden>No shortcut with this text.</p>';
    built = true;
  }
  function filter(body, q) {
    q = q.trim().toLowerCase();
    let any = false;
    for (const sec of body.querySelectorAll('section')) {
      let n = 0;
      for (const tr of sec.querySelectorAll('tr')) { const on = !q || tr.dataset.t.includes(q); tr.hidden = !on; if (on) n++; }
      sec.hidden = !n;
      if (n) any = true;
    }
    body.querySelector('.keys-none').hidden = any;
  }
  W.keys.panel = (panel, body, find) => {
    find.addEventListener('input', () => filter(body, find.value));
    return { open() { if (!built) build(body); find.value = ''; filter(body, ''); } };
  };
})(globalThis.Wombat || (globalThis.Wombat = {}));
