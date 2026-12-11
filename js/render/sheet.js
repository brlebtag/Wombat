/* Wombat — a sheet: several pictures side by side in one SVG, the name of each under it, to compare them at a
   glance (before and after a change, the versions of a choose, the pictures of a chapter of the guide).
   W.sheet([{ svg, name }]) -> { svg, width, height }
   Each picture is an SVG that Wombat wrote; it goes into the sheet as it is, moved to its place, so the PNG of the
   sheet (W.raster) has the same pixels as the PNG of each picture. The pictures go left to right, in the order
   given, and start a new row when the row would be wider than ROW (or than the widest picture). */
(function (W) {
  'use strict';
  const GAP = 24, PAD = 16, NAME = 12, BAND = 26, ROW = 1600;
  const BACK = '#e6e9ee', INK = '#3d4654';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const num = (svg, k) => Number((new RegExp(`<svg[^>]*\\s${k}="([\\d.]+)"`).exec(svg) || [])[1] || 0);

  function sheet(items) {
    const pics = items.map((it) => {
      const w = num(it.svg, 'width'), h = num(it.svg, 'height');
      const body = it.svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<style>[\s\S]*?<\/style>/g, '');
      const nw = W.text.width(it.name, { size: NAME, bold: true });
      return { w, h, body, name: it.name, cw: Math.max(w, Math.ceil(nw)) };
    });
    const limit = Math.max(ROW, ...pics.map((p) => p.cw));
    // the rows: as many pictures as fit in the limit
    const rows = [];
    let row = null;
    for (const p of pics) {
      if (!row || (row.w + GAP + p.cw > limit && row.pics.length)) { row = { pics: [], w: -GAP, h: 0 }; rows.push(row); }
      row.pics.push(p); row.w += GAP + p.cw; row.h = Math.max(row.h, p.h);
    }
    const width = PAD * 2 + Math.max(0, ...rows.map((r) => r.w));
    let y = PAD, out = '';
    for (const r of rows) {
      let x = PAD;
      for (const p of r.pics) {
        const px = x + Math.floor((p.cw - p.w) / 2);
        out += `<g transform="translate(${px},${y})">${p.body}</g>`;
        out += `<text x="${x + p.cw / 2}" y="${y + p.h + BAND - 8}" font-size="${NAME}" fill="${INK}" font-weight="bold" text-anchor="middle">${esc(p.name)}</text>`;
        x += p.cw + GAP;
      }
      y += r.h + BAND + GAP;
    }
    const height = y - GAP + PAD - 8;
    const style = `<style>text{font-family:${W.text.FAMILY.replace(/'/g, '&apos;')};font-kerning:none;white-space:pre}</style>`;
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${style}<rect width="${width}" height="${height}" fill="${BACK}"/>${out}</svg>`, width, height };
  }

  W.sheet = sheet;
})(globalThis.Wombat = globalThis.Wombat || {});
