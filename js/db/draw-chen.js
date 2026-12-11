/* Wombat — the shapes of the conceptual model (diagram db conceptual, js/db/chen.js). The box the engine places is
   the room of an entity and its ovals: the rectangle (or the diamond of a relationship) in the middle, and its
   attributes in ovals on the two sides the lines do not use (above and below when the diagram goes right, left
   and right when it goes down), half of the room on each side, in the order of the code. A composite attribute
   has its parts one step further out. The lines of the engine arrive at the rectangle: the box spreads them over
   the rectangle's side only (portW), and the rectangle grows 18 pixels for each line. */
(function (W) {
  'use strict';
  const T = W.text, D = W.draw;
  const { f1, text, COLORS } = D;
  const OV_H = 26, GAP = 20, BULGE = 10, VG = 6, HG = 8, PG = 12, NAME = 13, ATTR = 12, PER_LINE = 18, MARGIN = 16;
  const ovalW = (a) => Math.max(46, Math.ceil(T.width(a.name, { size: ATTR })) + (a.multi ? 30 : 22));
  const across = (n) => n.layoutDir === 'right' || n.layoutDir === 'left'; // the lines come from the left and right
  const center = (r) => [r.x + r.w / 2, r.y + r.h / 2];
  const inRect = (r) => (x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const inDiamond = (r) => (x, y) => Math.abs(x - r.x - r.w / 2) / (r.w / 2) + Math.abs(y - r.y - r.h / 2) / (r.h / 2) <= 1;
  const inEllipse = (r) => (x, y) => ((x - r.x - r.w / 2) / (r.w / 2)) ** 2 + ((y - r.y - r.h / 2) / (r.h / 2)) ** 2 <= 1;
  // the point where the piece from A (inside a shape) to B leaves it
  function leave(A, B, isIn) {
    if (isIn(B[0], B[1])) return B;
    let lo = 0, hi = 1;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (isIn(A[0] + (B[0] - A[0]) * m, A[1] + (B[1] - A[1]) * m)) lo = m; else hi = m; }
    return [A[0] + (B[0] - A[0]) * hi, A[1] + (B[1] - A[1]) * hi];
  }

  // the rectangle or the diamond, without the ovals
  function coreOf(n) {
    const C = n.chen;
    if (C.kind === 'rel') { const tw = T.width(n.id, { size: ATTR }); return C.identifying ? { w: Math.ceil(tw + 64), h: 52 } : { w: Math.ceil(tw + 44), h: 44 }; }
    if (C.inside) { // attributes=inside: the attributes listed in the box
      const lines = insideLines(C.attrs);
      const w = Math.max(T.width(n.id, { size: NAME, bold: true }), ...lines.map((l) => T.width(l.text, { size: ATTR }) + l.indent));
      const need = Math.max(0, C.degree - 1) * PER_LINE + 24, w0 = Math.max(90, Math.ceil(w + 24)), h0 = 30 + lines.length * 18 + 6;
      return across(n) ? { w: w0, h: Math.max(h0, need), lines } : { w: Math.max(w0, need), h: h0, lines };
    }
    const need = Math.max(0, C.degree - 1) * PER_LINE + 24;
    const w = Math.max(90, Math.ceil(T.width(n.id, { size: NAME, bold: true }) + 32));
    return across(n) ? { w, h: Math.max(40, need) } : { w: Math.max(w, need), h: 40 };
  }
  // the attributes in the box: {multi}, /derived, the parts of a composite indented
  function insideLines(as, indent = 0) {
    const out = [];
    for (const a of as) {
      out.push({ a, indent, text: (a.derived ? '/' : '') + (a.multi ? `{${a.name}}` : a.name) });
      out.push(...insideLines(a.parts, indent + 14));
    }
    return out;
  }

  // the ovals around a core of size cw × ch, from its center: on the left and right (down), or above and below (right)
  function satellites(as, cw, ch, down) {
    const ovals = [];
    const sizeOf = (a) => (down ? Math.max(OV_H, a.parts.length * (OV_H + VG) - VG) + VG : Math.max(ovalW(a), a.parts.reduce((t, p) => t + ovalW(p) + HG, -HG)) + HG);
    const total = as.reduce((t, a) => t + sizeOf(a), 0);
    let half = 0, acc = 0;
    while (half < as.length && (half === 0 || acc + sizeOf(as[half]) / 2 <= total / 2)) { acc += sizeOf(as[half]); half++; }
    if (as.length > 1 && half === as.length) half--;
    const sides = [as.slice(0, half), as.slice(half)];
    if (down) {
      let room = 0, hmax = ch;
      sides.forEach((list, si) => {
        const s = si === 0 ? -1 : 1;
        const rows = list.map((a) => {
          const pw = a.parts.length ? Math.max(...a.parts.map(ovalW)) : 0;
          const ph = a.parts.length * OV_H + (a.parts.length - 1) * VG;
          return { a, w: ovalW(a), pw, h: Math.max(OV_H, ph), ph };
        });
        const colH = rows.reduce((t, r) => t + r.h, 0) + VG * (rows.length - 1);
        let y = -colH / 2;
        rows.forEach((r, i) => {
          const t = rows.length > 1 ? (i / (rows.length - 1)) * 2 - 1 : 0;
          const inner = cw / 2 + GAP + BULGE * (1 - t * t); // a little further out in the middle: an arc
          const cy = y + r.h / 2, cx = s * (inner + r.w / 2);
          const me = { a: r.a, x: cx - r.w / 2, y: cy - OV_H / 2, w: r.w, h: OV_H, parent: null };
          ovals.push(me);
          let py = cy - r.ph / 2;
          for (const p of r.a.parts) {
            const w = ovalW(p), px = s * (inner + r.w + PG + w / 2);
            ovals.push({ a: p, x: px - w / 2, y: py, w, h: OV_H, parent: me });
            py += OV_H + VG;
          }
          room = Math.max(room, GAP + BULGE + r.w + (r.pw ? PG + r.pw : 0));
          y += r.h + VG;
        });
        hmax = Math.max(hmax, colH);
      });
      return { w: cw + 2 * room, h: hmax, ovals };
    }
    let room = 0, wmax = cw;
    sides.forEach((list, si) => {
      const s = si === 0 ? -1 : 1;
      const cells = list.map((a) => {
        const ws = a.parts.map(ovalW);
        const pw = ws.reduce((t, w) => t + w, 0) + HG * Math.max(0, ws.length - 1);
        return { a, w: ovalW(a), cw: Math.max(ovalW(a), pw), pw, ws };
      });
      const rowW = cells.reduce((t, c) => t + c.cw, 0) + HG * (cells.length - 1);
      let x = -rowW / 2;
      cells.forEach((c, i) => {
        const t = cells.length > 1 ? (i / (cells.length - 1)) * 2 - 1 : 0;
        const inner = ch / 2 + GAP + BULGE * (1 - t * t);
        const cx = x + c.cw / 2, cy = s * (inner + OV_H / 2);
        const me = { a: c.a, x: cx - c.w / 2, y: cy - OV_H / 2, w: c.w, h: OV_H, parent: null };
        ovals.push(me);
        let px = cx - c.pw / 2;
        c.a.parts.forEach((p, j) => {
          const py = s * (inner + OV_H + PG + OV_H / 2);
          ovals.push({ a: p, x: px, y: py - OV_H / 2, w: c.ws[j], h: OV_H, parent: me });
          px += c.ws[j] + HG;
        });
        room = Math.max(room, GAP + BULGE + OV_H + (c.a.parts.length ? PG + OV_H : 0));
        x += c.cw + HG;
      });
      wmax = Math.max(wmax, rowW);
    });
    return { w: wmax, h: ch + 2 * room, ovals };
  }

  const coreRect = (n, b) => ({ x: b.x + b.w / 2 - n.core.w / 2, y: b.y + b.h / 2 - n.core.h / 2, w: n.core.w, h: n.core.h });

  function box(n) {
    const C = n.chen;
    n.core = coreOf(n);
    n.sat = C.attrs.length && !C.inside ? satellites(C.attrs, n.core.w, n.core.h, !across(n)) : { w: n.core.w, h: n.core.h, ovals: [] };
    // an entity with no ovals keeps room on the two sides its lines arrive at, for the cardinalities
    if (C.kind === 'entity' && !n.sat.ovals.length) n.sat = across(n) ? { w: n.core.w + 2 * MARGIN, h: n.core.h, ovals: [] } : { w: n.core.w, h: n.core.h + 2 * MARGIN, ovals: [] };
    // the lines of the engine arrive at the core: a diamond with two lines takes them at its corners
    if (C.kind === 'rel' && C.degree <= 2 && !C.self) n.onePort = true;
    else n.portW = across(n) ? n.core.h + (C.kind === 'rel' ? 8 : 0) : n.core.w;
    return { w: Math.ceil(n.sat.w), h: Math.ceil(n.sat.h), lines: [] };
  }

  function ovalSvg(o, p) {
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2, a = o.a, sw = `stroke="${p.stroke}" stroke-width="${f1(p.line * 0.93)}"`;
    let s = `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(o.w / 2)}" ry="${f1(o.h / 2)}" fill="${COLORS.fill}" ${sw}${a.derived ? ' stroke-dasharray="4 3"' : ''}/>`;
    if (a.multi) s += `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(o.w / 2 - 3)}" ry="${f1(o.h / 2 - 3)}" fill="none" ${sw}/>`;
    s += text(cx, cy + ATTR * 0.35, a.name, { size: ATTR, anchor: 'middle', fill: p.text });
    if (a.key || a.partial) s += underline(cx - T.width(a.name, { size: ATTR }) / 2, cy + ATTR * 0.35 + 2.5, T.width(a.name, { size: ATTR }), a.partial, p);
    return s;
  }
  const underline = (x, y, w, dashed, p) => `<path d="M${f1(x)},${f1(y)} H${f1(x + w)}" fill="none" stroke="${p.text}" stroke-width="1"${dashed ? ' stroke-dasharray="3 2"' : ''}/>`;
  const diamond = (r, k) => `${f1(r.x + r.w / 2)},${f1(r.y + k)} ${f1(r.x + r.w - k * 1.6)},${f1(r.y + r.h / 2)} ${f1(r.x + r.w / 2)},${f1(r.y + r.h - k)} ${f1(r.x + k * 1.6)},${f1(r.y + r.h / 2)}`;

  function render(n, b, p) {
    const C = n.chen, c = coreRect(n, b), [cx, cy] = center(c);
    const sw = `stroke="${p.stroke}" stroke-width="${p.line}"`;
    const isCore = C.kind === 'rel' ? inDiamond(c) : inRect(c);
    // the ovals and their lines: a part to its composite, an attribute to the side of the core it faces
    const placed = n.sat.ovals.map((o) => Object.assign({}, o, { x: cx + o.x, y: cy + o.y }));
    let lines = '', ovals = '';
    for (const o of placed) {
      const oc = center(o);
      let A, B;
      if (o.parent) {
        const pr = placed[n.sat.ovals.indexOf(o.parent)];
        A = leave(oc, center(pr), inEllipse(o)); B = leave(center(pr), oc, inEllipse(pr));
      } else {
        let aim;
        if (C.kind === 'rel') aim = [cx, cy];
        else if (!across(n)) aim = [cx + Math.sign(oc[0] - cx) * (c.w / 2 - 8), Math.max(c.y + 4, Math.min(c.y + c.h - 4, oc[1]))];
        else aim = [Math.max(c.x + 6, Math.min(c.x + c.w - 6, oc[0])), cy + Math.sign(oc[1] - cy) * (c.h / 2 - 6)];
        A = leave(oc, aim, inEllipse(o)); B = leave(aim, oc, isCore);
      }
      lines += `<path d="M${f1(A[0])},${f1(A[1])} L${f1(B[0])},${f1(B[1])}" fill="none" stroke="${p.stroke}" stroke-width="${f1(p.line * 0.86)}"/>`;
      ovals += ovalSvg(o, p);
    }
    let s = lines + ovals;
    if (C.kind === 'rel') {
      s += `<polygon points="${diamond(c, 0)}" fill="${p.fill}" ${sw}/>`;
      if (C.identifying) s += `<polygon points="${diamond(c, 5)}" fill="none" stroke="${p.stroke}" stroke-width="${f1(p.line * 0.86)}"/>`;
      s += text(cx, cy + ATTR * 0.35, n.id, { size: ATTR, anchor: 'middle', fill: p.text });
      return s;
    }
    s += `<rect x="${f1(c.x)}" y="${f1(c.y)}" width="${f1(c.w)}" height="${f1(c.h)}" fill="${p.fill}" ${sw}/>`;
    if (C.weak) s += `<rect x="${f1(c.x + 4)}" y="${f1(c.y + 4)}" width="${f1(c.w - 8)}" height="${f1(c.h - 8)}" fill="none" stroke="${p.stroke}" stroke-width="${f1(p.line * 0.86)}"/>`;
    if (!C.inside) return s + text(cx, cy + NAME * 0.35, n.id, { size: NAME, bold: true, anchor: 'middle', fill: p.text });
    const top = C.weak ? 30 : 26;
    s += `<path d="M${f1(c.x + (C.weak ? 4 : 0))},${f1(c.y + top)} H${f1(c.x + c.w - (C.weak ? 4 : 0))}" fill="none" stroke="${p.stroke}" stroke-width="${f1(p.line * 0.8)}"/>`;
    s += text(cx, c.y + 17 + (C.weak ? 2 : 0), n.id, { size: NAME, bold: true, anchor: 'middle', fill: p.text });
    n.core.lines.forEach((l, i) => {
      const y = c.y + top + 16 + i * 18, x = c.x + 12 + l.indent;
      s += text(x, y, l.text, { size: ATTR, italic: l.a.derived, fill: p.text });
      if (l.a.key || l.a.partial) s += underline(x, y + 2.5, T.width(l.text, { size: ATTR }), l.a.partial, p);
    });
    return s;
  }

  const inside = (b, x, y, n) => { const c = coreRect(n, b); return n.chen.kind === 'rel' ? inDiamond(c)(x, y) : inRect(c)(x, y); };
  // what is drawn: the core and the ovals (the room between them is free for the texts at the ends of the lines)
  function solid(n, b) {
    const c = coreRect(n, b), [cx, cy] = center(c);
    return [c].concat(n.sat.ovals.map((o) => ({ x: cx + o.x, y: cy + o.y, w: o.w, h: o.h })));
  }
  // the circle of a specialization: d (disjoint) or o (overlapping); its lines meet at the middle of its sides
  const ISA = 26;
  W.shapes.chenIsa = {
    onePort: true,
    box: () => ({ w: ISA, h: ISA, lines: [] }),
    render(n, b, p) {
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      const ring = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(ISA / 2)}" fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.line}"/>`;
      // a union type: the sign ∪, drawn (a cubic, not a glyph of the font)
      if (n.chen.union) return ring + `<path d="M${f1(cx - 5)},${f1(cy - 5)} V${f1(cy + 1)} C${f1(cx - 5)},${f1(cy + 7.5)} ${f1(cx + 5)},${f1(cy + 7.5)} ${f1(cx + 5)},${f1(cy + 1)} V${f1(cy - 5)}" fill="none" stroke="${p.text}" stroke-width="1.8"/>`;
      return ring + text(cx, cy + NAME * 0.35, n.chen.disjoint ? 'd' : 'o', { size: NAME, bold: true, anchor: 'middle', fill: p.text });
    },
    inside: (b, x, y) => inEllipse(b)(x, y),
  };
  // an aggregation: a rectangle around a relationship and its entities, its name at the top left
  W.groupKinds = W.groupKinds || {};
  W.groupKinds['chen-agg'] = {
    pad: (g) => ({ top: T.lineHeight(NAME) + 16, bottom: 14, left: 14, right: 14 }),
    minW: (g) => Math.ceil(T.width(g.label, { size: NAME })) + 28,
    draw(g, b) {
      const p = D.paint(g.look, { fill: 'none', stroke: D.COLORS.ink });
      return `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>` + text(b.x + 10, b.y + 8 + NAME * 0.95, g.label, { size: NAME, anchor: 'start', fill: p.text });
    },
  };
  W.shapes.chenEntity = { box, render, inside, solid };
  W.shapes.chenRel = { box, render, inside, solid };
})(globalThis.Wombat = globalThis.Wombat || {});
