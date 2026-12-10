/* Wombat — the theme of the studio: Light (the default), Dark, or System (follows Windows, macOS or Linux).
   index.html puts data-theme on <html> before the page is painted, so it does not flash; here is the change from
   View › Theme, kept in this browser. Only the studio changes: the diagram is the same picture in every theme. */
(function (W) {
  'use strict';
  const KEY = 'wombat.theme', PREFS = ['light', 'dark', 'system'];
  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let pref = 'light';
  try { const p = localStorage.getItem(KEY); if (PREFS.includes(p)) pref = p; } catch (e) { /* no storage: Light */ }
  const current = () => (pref === 'system' ? (mq && mq.matches ? 'dark' : 'light') : pref);
  const apply = () => { document.documentElement.dataset.theme = current(); };
  if (mq) {
    const follow = () => { if (pref === 'system') apply(); };
    if (mq.addEventListener) mq.addEventListener('change', follow); else if (mq.addListener) mq.addListener(follow);
  }
  W.theme = {
    pref: () => pref, // what the menu chose: 'light', 'dark' or 'system'
    current, // what is used now: 'light' or 'dark'
    set(p) {
      if (!PREFS.includes(p)) return;
      pref = p;
      try { localStorage.setItem(KEY, p); } catch (e) { /* no storage: only until the page closes */ }
      apply();
    },
  };
  apply();
})(globalThis.Wombat);
