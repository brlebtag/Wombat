/* Wombat — the box of a table (diagram db physical) or of an entity (diagram db logical): the name in a band at the
   top, then one row per column (its marks PK, FK, UQ, its name, its type), then the indexes and the unique lists in
   small text, and the checks. A view has «view» before its name and a dashed border. A "?" after the type: the
   column can be empty (null). The rows have a fixed height, so a line can
   leave or reach the row of its column (W.dbTable.rowY). */
(function (W) {
  'use strict';
  const T = W.text, D = W.draw;
  const { f1, text } = D;
  const HEAD = 28, ROW = 20, PADX = 10, NAME = 13, COLS = 12, MARK = 10, SMALL = 11, SMALL_ROW = 16;
  const BAND = '#e9eef5', SOFT = '#6b7684', PK = '#a0522d', FK = '#3a6ea5';

  // the middle of row i, from the top of the box (row -1: the band with the name)
  const rowY = (i) => (i < 0 ? HEAD / 2 : HEAD + i * ROW + ROW / 2);
  W.dbTable = { HEAD, ROW, rowY };

  const marksOf = (c) => [c.pk ? 'PK' : '', c.fk ? 'FK' : '', !c.pk && c.unique ? 'UQ' : ''].filter(Boolean).join(' ');
  const typeOf = (c) => (c.type ? c.type + (c.notNull || c.inView ? '' : '?') : '') + (c.def !== null && c.def !== undefined ? ` = ${c.def}` : '');
  const smallOf = (t) => t.indexes.map((ix) => `index ${ix.name ? ix.name + ' ' : ''}(${ix.cols.map((c) => c.name).join(', ')})`)
    .concat(t.uniques.filter((u) => u.cols.length > 1).map((u) => `unique (${u.cols.map((c) => c.name).join(', ')})`))
    .concat((t.checks || []).map((k) => `check ${k.name ? k.name + ' ' : ''}(${k.expr})`));
  const VIEW = '«view» ';

  function box(n) {
    const t = n.db;
    const markW = Math.max(0, ...t.cols.map((c) => T.width(marksOf(c), { size: MARK, bold: true })));
    const nameW = Math.max(0, ...t.cols.map((c) => T.width(c.name, { size: COLS, bold: c.pk })));
    const typeW = Math.max(0, ...t.cols.map((c) => T.width(typeOf(c), { size: COLS })));
    const small = smallOf(t);
    const smallW = Math.max(0, ...small.map((s) => T.width(s, { size: SMALL, italic: true })));
    const viewW = t.view ? T.width(VIEW, { size: MARK, italic: true }) : 0;
    const inner = Math.max(T.width(t.name, { size: NAME, bold: true }) + viewW + 8, (markW ? markW + 8 : 0) + nameW + (typeW ? 18 + typeW : 0), smallW);
    const rows = t.cols.length;
    const h = rows ? HEAD + rows * ROW + (small.length ? 4 + small.length * SMALL_ROW : 0) + 4 : HEAD + 6;
    return { w: Math.max(90, Math.ceil(inner + 2 * PADX)), h, lines: [], markW, small, viewW };
  }

  function render(n, b, p) {
    const t = n.db, B = n.box, look = n.look || {};
    const sw = `stroke="${p.stroke}" stroke-width="${p.line}"`;
    let s = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="4" fill="#ffffff"/>`;
    const band = t.cols.length ? HEAD : b.h;
    s += `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(band)}" rx="4" fill="${look.fill || BAND}"/>`;
    if (t.cols.length) {
      s += `<rect x="${f1(b.x)}" y="${f1(b.y + HEAD - 6)}" width="${f1(b.w)}" height="6" fill="${look.fill || BAND}"/>`;
      s += `<path d="M${f1(b.x)},${f1(b.y + HEAD)} H${f1(b.x + b.w)}" fill="none" ${sw}/>`;
    }
    s += `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="4" fill="none" ${sw}${t.view ? ' stroke-dasharray="6 4"' : ''}/>`;
    if (t.view) {
      const nw = T.width(t.name, { size: NAME, bold: true }), x0 = b.x + b.w / 2 - (B.viewW + nw) / 2;
      s += text(x0, b.y + band / 2 + NAME * 0.35, VIEW.trim(), { size: MARK, italic: true, fill: SOFT });
      s += text(x0 + B.viewW, b.y + band / 2 + NAME * 0.35, t.name, { size: NAME, bold: true, fill: p.text });
    } else s += text(b.x + b.w / 2, b.y + band / 2 + NAME * 0.35, t.name, { size: NAME, bold: true, anchor: 'middle', fill: p.text });
    const xName = b.x + PADX + (B.markW ? B.markW + 8 : 0);
    t.cols.forEach((c, i) => {
      const y = b.y + rowY(i) + COLS * 0.35;
      const mk = marksOf(c);
      if (mk) s += text(b.x + PADX, y - 0.5, mk, { size: MARK, bold: true, fill: c.pk ? PK : c.fk ? FK : SOFT });
      s += text(xName, y, c.name, { size: COLS, bold: c.pk, fill: p.text });
      const ty = typeOf(c);
      if (ty) s += text(b.x + b.w - PADX, y, ty, { size: COLS, anchor: 'end', fill: SOFT });
    });
    if (B.small.length) {
      const y0 = b.y + HEAD + t.cols.length * ROW + 2;
      s += `<path d="M${f1(b.x + 6)},${f1(y0)} H${f1(b.x + b.w - 6)}" fill="none" stroke="#c9d1db" stroke-width="1"/>`;
      B.small.forEach((line, k) => { s += text(b.x + PADX, y0 + 14 + k * SMALL_ROW, line, { size: SMALL, italic: true, fill: SOFT }); });
    }
    return s;
  }

  W.shapes.dbTable = { box, render, fill: '#ffffff' };
})(globalThis.Wombat = globalThis.Wombat || {});
