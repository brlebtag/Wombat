/* Wombat — the menu bar, as in the Weasel: a click opens a menu, moving the mouse to the next menu opens that one, the
   arrows walk, Enter picks, Esc closes. The focus stays where it was, so the shortcuts still work with a menu open.

   A menu: { label, items }. An item is '-' (a line), { head: 'text' } (a gray title) or
   { label, icon, key, run, on, enabled, visible, sub }:
   - icon: a name of W.icons, drawn on the left; key: the shortcut, only shown;
   - on: a ✓ on the right (the view, the theme); enabled: false grays it out; visible: false hides it;
   - sub: the items of a submenu.
   label, on, enabled, visible and sub can be functions: they are read each time the menu opens.
   popup(items, x, y) opens items at a place (the Download button). */
(function (W) {
  'use strict';

  // the icons: 16×16, drawn with lines (stroke), in the color of the text
  const ICONS = {
    new: 'M9.5 1.5H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5zM9.5 1.5V5H13M8 7.5V12M5.75 9.75h4.5',
    open: 'M1.5 12.5v-9a1 1 0 0 1 1-1h3.2l1.6 1.6h5.2a1 1 0 0 1 1 1v1.4M1.5 12.5l2-6h11l-2 6z',
    examples: 'M8 1.5l1.8 4.2 4.5.4-3.4 3 1 4.4L8 11.2l-3.9 2.3 1-4.4-3.4-3 4.5-.4z',
    rename: 'M10.8 2.2a1.4 1.4 0 0 1 2 2L5.5 11.5l-2.8.8.8-2.8zM9.5 3.5l3 3',
    duplicate: 'M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3',
    delete: 'M2.5 4.5h11M6 4.5V3a.5.5 0 0 1 .5-.5h3a.5.5 0 0 1 .5.5v1.5M4 4.5l.7 9a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9l.7-9M6.7 7v4.5M9.3 7v4.5',
    download: 'M8 2v8.5M4.8 7.3 8 10.5l3.2-3.2M2.5 12v1.5h11V12',
    svg: 'M2.5 13.5C4 7 8.5 3.5 13.5 2.5M1.5 12.5h2v2h-2zM12.5 1.5h2v2h-2z',
    png: 'M1.8 2.8h12.4v10.4H1.8zM1.8 11.2 5.5 7.5l3.2 3.2 1.8-1.8 3.7 3.5M10 5.5h1v1h-1z',
    code: 'M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9 3 7 13',
    zip: 'M1.8 3h12.4v3H1.8zM2.8 6v7.5h10.4V6M8 7.5v4M6 9.8l2 2 2-2',
    undo: 'M5.5 3 2.5 6l3 3M2.5 6h7a3.5 3.5 0 0 1 0 7H7',
    redo: 'M10.5 3l3 3-3 3M13.5 6h-7a3.5 3.5 0 0 0 0 7H9',
    all: 'M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3M5.5 5.5h5v5h-5z',
    comment: 'M6.5 2.5 5 13.5M11 2.5 9.5 13.5M2.5 6h11M2 10.5h11',
    line2: 'M2.5 4h11M2.5 8h11M2.5 12h6M11.5 10v4M9.5 12h4',
    up: 'M8 13V3M4.5 6.5 8 3l3.5 3.5',
    down: 'M8 3v10M4.5 9.5 8 13l3.5-3.5',
    goto: 'M2 8h8M7 5l3 3-3 3M12.5 3v10',
    problem: 'M8 2 14.5 13.5h-13zM8 6.5v3.5M8 12v.2',
    viewCode: 'M2 2.5h12v11H2zM4.5 5.5h5M4.5 8h7M4.5 10.5h4',
    viewSplit: 'M2 2.5h12v11H2zM8 2.5v11M3.8 5.5h2.4M3.8 8h2.4M10 5.5h2v2h-2zM10 10h2',
    viewDiagram: 'M2 2.5h5v3.5H2zM9 10h5v3.5H9zM4.5 6v5.75H9',
    zoomIn: 'M7 2.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9M10.3 10.3 14 14M5 7h4M7 5v4',
    zoomOut: 'M7 2.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9M10.3 10.3 14 14M5 7h4',
    fit: 'M2 5.5V2h3.5M10.5 2H14v3.5M14 10.5V14h-3.5M5.5 14H2v-3.5',
    actual: 'M4 5.5v5.5M2.8 6.6 4 5.5M12 5.5v5.5M10.8 6.6 12 5.5M8 7v.2M8 9.6v.2',
    theme: 'M8 1.5a6.5 6.5 0 1 0 0 13zM8 1.5a6.5 6.5 0 1 1 0 13',
    sun: 'M8 5a3 3 0 1 0 0 6a3 3 0 1 0 0-6M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1',
    moon: 'M13.5 10A6 6 0 0 1 6 2.5a6 6 0 1 0 7.5 7.5z',
    system: 'M2 2.5h12v8.5H2zM5.5 14h5M8 11v3',
    help: 'M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M6 6.2a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.3v.4M8 11.6v.2',
    keys: 'M1.5 4h13v8.5h-13zM4 6.5h.2M6.5 6.5h.2M9 6.5h.2M11.5 6.5h.2M4 9h.2M11.5 9h.2M6.5 9h3',
    book: 'M3 2.5h8.5a1 1 0 0 1 1 1V14H4a1 1 0 0 1-1-1zM3 12a1 1 0 0 1 1-1h8.5',
    link: 'M9 2.5h4.5V7M13.5 2.5 7.5 8.5M11.5 9.5v4h-9v-9h4',
    folder: 'M1.5 12.5v-9a1 1 0 0 1 1-1h3.2l1.6 1.6h5.2a1 1 0 0 1 1 1v6.9a.5.5 0 0 1-.5.5h-12z',
  };
  const icon = (name) => (ICONS[name] ? `<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="${ICONS[name]}"/></svg>` : '<span class="i"></span>');
  W.icons = ICONS;
  W.icon = icon;

  const val = (v, d) => (typeof v === 'function' ? v() : v === undefined ? d : v);

  function menubar(root, menus) {
    let open = -1, ctx = false;
    const pops = []; // the menus on the screen: the top one and its submenus, each { el, rows, sel }
    const btns = menus.map((m, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = m.label;
      b.setAttribute('aria-haspopup', 'menu');
      b.addEventListener('mousedown', (e) => { e.preventDefault(); if (open === i) close(); else show(i); });
      b.addEventListener('mouseenter', () => { if (open >= 0 && open !== i) show(i); });
      root.appendChild(b);
      return b;
    });

    function build(items, level, place) {
      const el = document.createElement('div');
      el.className = 'menu-pop';
      el.setAttribute('role', 'menu');
      const rows = [];
      let lastSep = true;
      for (const it of val(items, [])) {
        if (it === '-') { if (!lastSep) { el.appendChild(document.createElement('hr')); lastSep = true; } continue; }
        if (!it || !val(it.visible, true)) continue;
        if (it.head) { const h = document.createElement('div'); h.className = 'mh'; h.textContent = val(it.head, ''); el.appendChild(h); lastSep = false; continue; }
        const row = document.createElement('div'), on = val(it.on, null), ok = val(it.enabled, true);
        row.className = 'mi' + (on ? ' on' : '') + (ok ? '' : ' dis') + (it.sub ? ' sub' : '');
        row.setAttribute('role', on === null ? 'menuitem' : 'menuitemradio');
        if (on !== null) row.setAttribute('aria-checked', String(!!on));
        if (!ok) row.setAttribute('aria-disabled', 'true');
        row.innerHTML = icon(it.icon);
        const t = document.createElement('span');
        t.className = 'lb';
        t.textContent = val(it.label, '');
        row.appendChild(t);
        if (it.key) { const k = document.createElement('span'); k.className = 'kb'; k.textContent = W.keys ? W.keys.shown(it.key) : it.key; row.appendChild(k); }
        const r = { row, it, ok };
        row.addEventListener('mouseenter', () => hot(level, rows.indexOf(r)));
        row.addEventListener('click', () => pick(level, rows.indexOf(r)));
        rows.push(r);
        el.appendChild(row);
        lastSep = false;
      }
      if (el.lastChild && el.lastChild.tagName === 'HR') el.removeChild(el.lastChild);
      el.addEventListener('mousedown', (e) => e.preventDefault());
      document.body.appendChild(el);
      place(el);
      while (pops.length > level) pops.pop().el.remove();
      pops.push({ el, rows, sel: -1 });
    }
    function show(i) {
      closePops(0);
      ctx = false;
      open = i;
      btns.forEach((b, k) => { b.classList.toggle('open', k === i); b.setAttribute('aria-expanded', String(k === i)); });
      const r = btns[i].getBoundingClientRect();
      build(menus[i].items, 0, (el) => {
        el.style.left = Math.max(4, Math.min(window.innerWidth - el.offsetWidth - 4, r.left)) + 'px';
        el.style.top = r.bottom + 2 + 'px';
      });
    }
    function openSub(level, idx) {
      const p = pops[level], r = p && p.rows[idx];
      if (!r || !r.it.sub || !r.ok) return;
      const box = r.row.getBoundingClientRect();
      build(r.it.sub, level + 1, (el) => {
        const w = el.offsetWidth, h = el.offsetHeight;
        el.style.left = (box.right + w + 2 < window.innerWidth ? box.right + 2 : Math.max(4, box.left - w - 2)) + 'px';
        el.style.top = Math.max(4, Math.min(window.innerHeight - h - 4, box.top - 5)) + 'px';
      });
    }
    function closePops(from) { while (pops.length > from) pops.pop().el.remove(); }
    function close() {
      closePops(0);
      open = -1;
      ctx = false;
      btns.forEach((b) => { b.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); });
    }
    function hot(level, idx) {
      const p = pops[level];
      if (!p) return;
      closePops(level + 1);
      p.sel = idx;
      p.rows.forEach((r, k) => r.row.classList.toggle('hot', k === idx));
      if (idx >= 0 && p.rows[idx].it.sub) openSub(level, idx);
    }
    function pick(level, idx) {
      const p = pops[level], r = p && p.rows[idx];
      if (!r || !r.ok) return;
      if (r.it.sub) { openSub(level, idx); return; }
      close();
      if (r.it.run) r.it.run();
    }
    function popup(items, x, y) {
      close();
      ctx = true;
      build(items, 0, (el) => {
        const w = el.offsetWidth, h = el.offsetHeight;
        el.style.left = Math.max(4, Math.min(window.innerWidth - w - 4, x)) + 'px';
        el.style.top = (y + h + 4 < window.innerHeight ? y : Math.max(4, window.innerHeight - h - 4)) + 'px';
      });
    }

    document.addEventListener('keydown', (e) => {
      if (open < 0 && !ctx) return;
      const lv = pops.length - 1, p = pops[lv], n = p ? p.rows.length : 0;
      const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      if (e.key === 'Escape') { stop(); if (lv > 0) closePops(lv); else close(); return; }
      if (!n) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        stop();
        let k = p.sel;
        for (let t = 0; t < n; t++) { k = (k + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; if (p.rows[k].ok) break; }
        p.sel = k;
        p.rows.forEach((r, j) => r.row.classList.toggle('hot', j === k));
        closePops(lv + 1);
        return;
      }
      if (e.key === 'ArrowRight') { stop(); if (p.sel >= 0 && p.rows[p.sel].it.sub) { openSub(lv, p.sel); hot(lv + 1, 0); } else if (!ctx) show((Math.max(open, 0) + 1) % menus.length); return; }
      if (e.key === 'ArrowLeft') { stop(); if (lv > 0) closePops(lv); else if (!ctx) show((open - 1 + menus.length) % menus.length); return; }
      if (e.key === 'Enter' || e.key === ' ') { stop(); if (p.sel >= 0) { pick(lv, p.sel); if (pops[lv + 1]) hot(lv + 1, 0); } }
    }, true);
    document.addEventListener('mousedown', (e) => {
      if ((open < 0 && !ctx) || (!ctx && root.contains(e.target)) || pops.some((p) => p.el.contains(e.target))) return;
      close();
    }, true);
    window.addEventListener('blur', close);
    window.addEventListener('resize', close);
    return { close, popup, isOpen: () => open >= 0 || ctx };
  }

  W.ui = W.ui || {};
  W.ui.menubar = menubar;
})(globalThis.Wombat);
