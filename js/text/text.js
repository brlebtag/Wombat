/* Wombat — text: the width of a line of text in the font inside Wombat (Inter, js/text/inter.js), the same in
   Node and in every browser. The layout depends on these widths, never on the fonts of the machine. */
(function (W) {
  'use strict';
  const F = W.fontData;
  const tables = {};
  for (const [style, ranges] of Object.entries(F.styles)) {
    const m = new Map();
    for (const [first, widths] of ranges) widths.forEach((w, i) => { if (w >= 0) m.set(first + i, w); });
    tables[style] = m;
  }
  const styleOf = (o) => (o.bold ? (o.italic ? 'bolditalic' : 'bold') : o.italic ? 'italic' : 'regular');
  const FALLBACK = 63; // a letter the font does not have takes the width of "?"

  const SIZE = 13; // the size of the text in a box, in pixels

  // the width of one line of text, in pixels
  function width(s, o = {}) {
    const t = tables[styleOf(o)];
    let u = 0;
    for (const ch of String(s)) {
      const w = t.get(ch.codePointAt(0));
      u += w === undefined ? t.get(FALLBACK) : w;
    }
    return u * (o.size || SIZE) / F.upm;
  }

  // each letter of a line with the room it takes, in pixels: [[code point, advance]…] (a missing letter is "?")
  function letters(s, o = {}) {
    const t = tables[styleOf(o)], k = (o.size || SIZE) / F.upm;
    const out = [];
    for (const ch of String(s)) {
      let c = ch.codePointAt(0);
      if (!t.has(c)) c = FALLBACK;
      out.push([c, t.get(c) * k]);
    }
    return out;
  }

  // the letters the font inside Wombat does not have (they are drawn as "?")
  function missing(s) {
    const out = [];
    for (const ch of String(s)) if (!tables.regular.has(ch.codePointAt(0)) && !out.includes(ch) && ch !== '\n') out.push(ch);
    return out;
  }

  // the distance between two lines of text, in pixels
  const lineHeight = (size = SIZE) => Math.round(size * 1.38);

  W.text = { width, letters, missing, lineHeight, styleOf, SIZE, FONT: 'Inter', FAMILY: "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" };
})(globalThis.Wombat = globalThis.Wombat || {});
