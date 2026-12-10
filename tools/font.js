#!/usr/bin/env node
/* Wombat — makes js/text/inter.js, the font inside Wombat, from the TTF files of Inter (SIL Open Font License 1.1).

     node tools/font.js <folder with Inter-Regular.ttf, Inter-Italic.ttf, Inter-Bold.ttf, Inter-BoldItalic.ttf>

   The TTF files are not part of the repository: download Inter from https://github.com/rsms/inter (the files are
   in extras/ttf/ of the release zip). The output keeps, for the letters Wombat uses, the width of each letter
   (for the layout) and the outline of each letter (to draw the PNG and the text as curves). Run it again only
   to change the font or the set of letters: every picture depends on these numbers. */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'js', 'text', 'inter.js');
const OUT_OUTLINES = path.join(ROOT, 'js', 'text', 'inter-outlines.js');
const STYLES = { regular: 'Inter-Regular.ttf', italic: 'Inter-Italic.ttf', bold: 'Inter-Bold.ttf', bolditalic: 'Inter-BoldItalic.ttf' };
// the letters Wombat knows: ASCII, Latin-1, Latin Extended-A, punctuation, arrows and a few signs
const RANGES = [[0x20, 0x7e], [0xa0, 0x17f], [0x2010, 0x2027], [0x2030, 0x203a], [0x20ac, 0x20ac], [0x2122, 0x2122],
  [0x2190, 0x2195], [0x21d0, 0x21d4], [0x2212, 0x2212], [0x221e, 0x221e], [0x2260, 0x2265],
  [0x25b2, 0x25b2], [0x25b6, 0x25b6], [0x25bc, 0x25bc], [0x25c0, 0x25c0], [0x2713, 0x2713], [0x2717, 0x2717]];

function readTTF(buf) {
  const u16 = (o) => buf.readUInt16BE(o), i16 = (o) => buf.readInt16BE(o), u32 = (o) => buf.readUInt32BE(o);
  const tables = {};
  const n = u16(4);
  for (let i = 0; i < n; i++) { const r = 12 + 16 * i; tables[buf.toString('latin1', r, r + 4)] = u32(r + 8); }
  for (const t of ['head', 'hhea', 'maxp', 'hmtx', 'cmap', 'loca', 'glyf']) if (tables[t] === undefined) throw new Error(`no ${t} table`);
  const head = tables.head, hhea = tables.hhea;
  const upm = u16(head + 18), locFormat = i16(head + 50);
  const ascender = i16(hhea + 4), descender = i16(hhea + 6), lineGap = i16(hhea + 8), nh = u16(hhea + 34);
  const numGlyphs = u16(tables.maxp + 4);
  const advance = (g) => u16(tables.hmtx + 4 * Math.min(g, nh - 1));
  // cmap: the Unicode table (format 12 if there is one, else format 4)
  const cmap = tables.cmap;
  let sub12 = null, sub4 = null;
  for (let i = 0; i < u16(cmap + 2); i++) {
    const r = cmap + 4 + 8 * i, pid = u16(r), eid = u16(r + 2), off = cmap + u32(r + 4);
    const fmt = u16(off);
    if (fmt === 12 && (pid === 3 && eid === 10 || pid === 0)) sub12 = off;
    if (fmt === 4 && (pid === 3 && eid === 1 || pid === 0)) sub4 = off;
  }
  const glyphOf = (cp) => {
    if (sub12 !== null) {
      const ng = u32(sub12 + 12);
      for (let i = 0; i < ng; i++) {
        const r = sub12 + 16 + 12 * i, s = u32(r), e = u32(r + 4);
        if (cp >= s && cp <= e) return u32(r + 8) + cp - s;
      }
      return 0;
    }
    const segX2 = u16(sub4 + 6), ends = sub4 + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ros = deltas + segX2;
    for (let i = 0; i < segX2 / 2; i++) {
      if (cp > u16(ends + 2 * i)) continue;
      const s = u16(starts + 2 * i);
      if (cp < s) return 0;
      const ro = u16(ros + 2 * i);
      if (!ro) return (cp + i16(deltas + 2 * i)) & 0xffff;
      const g = u16(ros + 2 * i + ro + 2 * (cp - s));
      return g ? (g + i16(deltas + 2 * i)) & 0xffff : 0;
    }
    return 0;
  };
  // glyf: the outline of a glyph as contours of [x, y, onCurve] (composite glyphs flattened)
  const locaAt = (g) => (locFormat ? u32(tables.loca + 4 * g) : 2 * u16(tables.loca + 2 * g));
  const outline = (g, depth = 0) => {
    const a = locaAt(g), b = locaAt(g + 1);
    if (a === b || depth > 8) return [];
    const o = tables.glyf + a;
    const nc = i16(o);
    if (nc >= 0) {
      const endPts = []; for (let i = 0; i < nc; i++) endPts.push(u16(o + 10 + 2 * i));
      const np = nc ? endPts[nc - 1] + 1 : 0;
      let p = o + 10 + 2 * nc;
      p += 2 + u16(p); // instructions
      const flags = [];
      while (flags.length < np) { const f = buf[p++]; flags.push(f); if (f & 8) { let r = buf[p++]; while (r--) flags.push(f); } }
      const xs = [], ys = [];
      let v = 0;
      for (const f of flags) { if (f & 2) { const d = buf[p++]; v += f & 16 ? d : -d; } else if (!(f & 16)) { v += i16(p); p += 2; } xs.push(v); }
      v = 0;
      for (const f of flags) { if (f & 4) { const d = buf[p++]; v += f & 32 ? d : -d; } else if (!(f & 32)) { v += i16(p); p += 2; } ys.push(v); }
      const cs = []; let s = 0;
      for (const e of endPts) { const c = []; for (let i = s; i <= e; i++) c.push([xs[i], ys[i], flags[i] & 1]); cs.push(c); s = e + 1; }
      return cs;
    }
    // composite
    const cs = [];
    let p = o + 10, more = true;
    while (more) {
      const fl = u16(p), gi = u16(p + 2); p += 4;
      let dx, dy;
      if (fl & 1) { dx = i16(p); dy = i16(p + 2); p += 4; } else { dx = buf.readInt8(p); dy = buf.readInt8(p + 1); p += 2; }
      let m = [1, 0, 0, 1];
      const f2 = (q) => buf.readInt16BE(q) / 16384;
      if (fl & 8) { const s = f2(p); m = [s, 0, 0, s]; p += 2; } else if (fl & 0x40) { m = [f2(p), 0, 0, f2(p + 2)]; p += 4; } else if (fl & 0x80) { m = [f2(p), f2(p + 2), f2(p + 4), f2(p + 6)]; p += 8; }
      if (!(fl & 2)) throw new Error('composite glyph with point matching is not supported');
      for (const c of outline(gi, depth + 1)) cs.push(c.map(([x, y, on]) => [Math.round(m[0] * x + m[2] * y + dx), Math.round(m[1] * x + m[3] * y + dy), on]));
      more = !!(fl & 0x20);
    }
    return cs;
  };
  return { upm, ascender, descender, lineGap, numGlyphs, glyphOf, advance, outline };
}

// an outline as a short text: contours split by "|", points "x,y" with a "~" before the off-curve ones
const packOutline = (cs) => cs.map((c) => c.map(([x, y, on]) => (on ? '' : '~') + x + ',' + y).join(' ')).join('|');

function main() {
  const dir = process.argv[2];
  if (!dir) { console.error('usage: node tools/font.js <folder with the Inter TTF files>'); process.exit(2); }
  const out = { name: 'Inter', version: '4.1', styles: {} };
  for (const [style, file] of Object.entries(STYLES)) {
    const f = readTTF(fs.readFileSync(path.join(dir, file)));
    Object.assign(out, { upm: f.upm, ascender: f.ascender, descender: f.descender, lineGap: f.lineGap });
    const ranges = [];
    for (const [a, b] of RANGES) {
      const w = [], o = [];
      for (let cp = a; cp <= b; cp++) {
        const g = f.glyphOf(cp);
        w.push(g ? f.advance(g) : -1);
        o.push(g ? packOutline(f.outline(g)) : '');
      }
      ranges.push([a, w, o]);
    }
    out.styles[style] = ranges;
  }
  const head = (what) => [
    `/* Wombat — the font inside: Inter 4.1 by The Inter Project Authors, under the SIL Open Font License 1.1`,
    `   (js/text/OFL.txt). Made by tools/font.js from the TTF files; do not edit by hand. ${what} */`,
    "(function (W) {", "  'use strict';"];
  const tail = "})(globalThis.Wombat = globalThis.Wombat || {});";
  // the widths: for each style, ranges [first code point, advance widths in font units (-1: the font has no such letter)]
  const wl = head("The width of each letter, for the layout.");
  wl.push(`  W.fontData = { name: 'Inter', version: '4.1', upm: ${out.upm}, ascender: ${out.ascender}, descender: ${out.descender}, lineGap: ${out.lineGap}, styles: {`);
  for (const [style, ranges] of Object.entries(out.styles)) wl.push(`    ${style}: [${ranges.map(([a, w]) => `[${a}, ${JSON.stringify(w)}]`).join(", ")}],`);
  wl.push("  } };", tail);
  fs.writeFileSync(OUT, wl.join('\n') + '\n');
  // the outlines: for each style, ranges [first code point, outlines]; contours split by "|", points "x,y", "~" off the curve
  const ol = head("The outline of each letter, to draw the PNG and text as curves.");
  ol.push("  W.fontOutlines = {");
  for (const [style, ranges] of Object.entries(out.styles)) {
    ol.push(`    ${style}: [`);
    for (const [a, , o] of ranges) ol.push(`      [${a}, ${JSON.stringify(o)}],`);
    ol.push("    ],");
  }
  ol.push("  };", tail);
  fs.writeFileSync(OUT_OUTLINES, ol.join('\n') + '\n');
  for (const f of [OUT, OUT_OUTLINES]) console.log(`${path.relative(ROOT, f)}: ${(fs.statSync(f).size / 1024).toFixed(0)} KB`);
}

if (require.main === module) main();
module.exports = { readTTF };
