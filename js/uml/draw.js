/* Wombat — how UML elements are drawn (UML 2.5, as uml-diagrams.org draws them): the classifier with its
   compartments (classes, interfaces, objects, components, artifacts), the package (a folder), the node (a 3D box),
   the ball and the cup of the interfaces, the assembly (a ball in a cup), the diamond of an n-ary association, and
   the same package, component and node as groups around other elements. */
(function (W) {
  'use strict';
  const T = W.text, Dr = W.draw;
  const { f1, text, COLORS, paint, quarter } = Dr;
  const KW = 12, MEM = 12, NAME = 11, DEPTH = 10;

  const lookOf = (el) => paint(el.look || {});
  // the header of an element: «keywords» on one line, then the name (bold, italic when abstract, underlined for an
  // instance)
  function header(el, p) {
    const u = el.uml, look = el.look || {};
    const lines = [];
    if (u.kws && u.kws.length) lines.push({ t: `«${u.kws.join(', ')}»`, size: KW });
    const bold = look.bold !== undefined ? look.bold : u.bold !== false;
    const italic = look.italic !== undefined ? look.italic : !!u.abstract;
    for (const l of String(u.name).split('\n')) if (l || !lines.length) lines.push({ t: l, size: p.size, bold, italic, underline: !!u.underline });
    let h = 0, w = 0;
    for (const l of lines) { l.h = T.lineHeight(l.size); h += l.h; w = Math.max(w, T.width(l.t, l)); }
    return { lines, w: Math.ceil(w), h };
  }
  // the lines of a header, centered at cx, from the top y (or from the left x, when left is given)
  function drawHeader(H, cx, y, p, left) {
    let s = '';
    for (const l of H.lines) {
      const o = { anchor: left ? undefined : 'middle', size: l.size, bold: l.bold, italic: l.italic, underline: l.underline, fill: p.text };
      s += text(left ? left : cx, y + l.h / 2 + l.size * 0.35, l.t, o);
      y += l.h;
    }
    return s;
  }
  const st = (p) => `fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.line}"`;
  const thin = (p) => `fill="${COLORS.fill}" stroke="${p.stroke}" stroke-width="1"`;

  // the small icons at the top right: the component (a box with two tabs) and the artifact (a page)
  function icon(kind, x, y, p) {
    if (kind === 'component') return `<rect x="${f1(x + 3)}" y="${f1(y)}" width="11" height="14" ${thin(p)}/><rect x="${f1(x)}" y="${f1(y + 3)}" width="6" height="3" ${thin(p)}/><rect x="${f1(x)}" y="${f1(y + 8)}" width="6" height="3" ${thin(p)}/>`;
    if (kind === 'artifact') return `<path d="M${f1(x + 2)},${f1(y)} H${f1(x + 9)} L${f1(x + 13)},${f1(y + 4)} V${f1(y + 14)} H${f1(x + 2)} Z" ${thin(p)}/><path d="M${f1(x + 9)},${f1(y)} V${f1(y + 4)} H${f1(x + 13)}" fill="none" stroke="${p.stroke}" stroke-width="1"/>`;
    return '';
  }

  // ---- the classifier: a rectangle with the header and the compartments ----
  function classifierBox(n) {
    const u = n.uml, p = lookOf(n);
    const H = header(n, p);
    const lh = T.lineHeight(MEM);
    const comps = (u.comps || []).map((c) => ({ items: c, h: c.length ? 8 + c.length * lh : 10, w: Math.ceil(Math.max(0, ...c.map((it) => T.width(it.text, { size: MEM, italic: it.italic })))) }));
    const iconW = u.icon ? 22 : 0;
    const tpl = u.template ? { w: Math.ceil(T.width(u.template, { size: NAME })) + 12, h: 18 } : null;
    const hh = H.h + 14;
    let w = Math.max(80, H.w + 24 + 2 * iconW, ...comps.map((c) => c.w + 20));
    if (tpl) w = Math.max(w, H.w + 2 * tpl.w + 8);
    const h = hh + comps.reduce((s, c) => s + c.h, 0);
    const out = { w: Math.round(w), h: Math.round(h), lines: [], H, comps, hh, tpl, dy: 0, tr: 0 };
    if (tpl) { out.w += 6; out.h += 9; out.dy = 9; out.tr = 6; } // the template's box sticks out at the top right
    return out;
  }
  function classifierDraw(n, b, p) {
    const B = n.box, r = { x: b.x, y: b.y + B.dy, w: b.w - B.tr, h: b.h - B.dy };
    let s = `<rect x="${f1(r.x)}" y="${f1(r.y)}" width="${f1(r.w)}" height="${f1(r.h)}" ${st(p)}/>`;
    s += drawHeader(B.H, r.x + r.w / 2, r.y + 7, p);
    const lh = T.lineHeight(MEM);
    let y = r.y + B.hh;
    for (const c of B.comps) {
      s += `<path d="M${f1(r.x)},${f1(y)} H${f1(r.x + r.w)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>`;
      let yy = y + 4;
      for (const it of c.items) { s += text(r.x + 8, yy + lh / 2 + MEM * 0.35, it.text, { size: MEM, italic: it.italic, underline: it.underline, fill: p.text }); yy += lh; }
      y += c.h;
    }
    if (n.uml.icon) s += icon(n.uml.icon, r.x + r.w - 21, r.y + 7, p);
    if (B.tpl) {
      const t = B.tpl, tx = b.x + b.w - t.w, ty = b.y;
      s += `<rect x="${f1(tx)}" y="${f1(ty)}" width="${t.w}" height="${t.h}" fill="${COLORS.fill}" stroke="${p.stroke}" stroke-width="1" stroke-dasharray="4 2"/>` + text(tx + 6, ty + 13, n.uml.template, { size: NAME, fill: p.text });
    }
    return s;
  }

  // ---- the package: a folder, its name in the middle (a model has a small triangle) ----
  function packageBox(n) {
    const p = lookOf(n), H = header(n, p);
    const w = Math.max(70, H.w + 24 + (n.uml.model ? 28 : 0));
    return { w: Math.round(w), h: Math.round(10 + H.h + 22), lines: [], H, tab: Math.max(24, Math.round(w * 0.38)) };
  }
  const triangle = (x, y, p) => `<path d="M${f1(x)},${f1(y + 9)} L${f1(x + 5.5)},${f1(y)} L${f1(x + 11)},${f1(y + 9)} Z" fill="none" stroke="${p.stroke}" stroke-width="1"/>`;
  function packageDraw(n, b, p) {
    const B = n.box;
    let s = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${B.tab}" height="10" ${st(p)}/><rect x="${f1(b.x)}" y="${f1(b.y + 10)}" width="${f1(b.w)}" height="${f1(b.h - 10)}" ${st(p)}/>`;
    s += drawHeader(B.H, b.x + b.w / 2, b.y + 10 + 11, p);
    if (n.uml.model) s += triangle(b.x + b.w - 19, b.y + 16, p);
    return s;
  }

  // ---- the node: a 3D box (devices and execution environments too) ----
  function nodeBox(n) {
    const p = lookOf(n), H = header(n, p);
    return { w: Math.round(Math.max(80, H.w + 28) + DEPTH), h: Math.round(H.h + 24 + DEPTH), lines: [], H };
  }
  function cube(x, y, w, h, p) {
    const D = DEPTH;
    return `<path d="M${f1(x)},${f1(y + D)} L${f1(x + D)},${f1(y)} H${f1(x + w)} V${f1(y + h - D)} L${f1(x + w - D)},${f1(y + h)} H${f1(x)} Z" ${st(p)}/>` +
      `<path d="M${f1(x)},${f1(y + D)} H${f1(x + w - D)} V${f1(y + h)} M${f1(x + w - D)},${f1(y + D)} L${f1(x + w)},${f1(y)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>`;
  }
  function nodeDraw(n, b, p) {
    return cube(b.x, b.y, b.w, b.h, p) + drawHeader(n.box.H, b.x + (b.w - DEPTH) / 2, b.y + DEPTH + 12, p);
  }
  const inCube = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h && (x - b.x) + (y - b.y) >= DEPTH && (b.x + b.w - x) + (b.y + b.h - y) >= DEPTH;

  // ---- the interfaces: a ball (provided), a cup (required), a ball in a cup (an assembly), with the name beside
  // (or above, when the lines go across) ----
  const across = (n) => n.layoutDir === 'right' || n.layoutDir === 'left';
  function ifaceBox(n, d) {
    const tw = Math.ceil(T.width(n.label, { size: NAME }));
    if (!n.label) return { w: d, h: d, lines: [], tw };
    return across(n) ? { w: Math.max(d, tw + 4), h: d + 32, lines: [], tw } : { w: d + 2 * (tw + 6), h: d, lines: [], tw };
  }
  function ifaceName(n, b, p, r) {
    if (!n.label) return '';
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    return across(n) ? text(cx, cy - r - 5, n.label, { anchor: 'middle', size: NAME, fill: p.text }) : text(cx + r + 5, cy + 4, n.label, { size: NAME, fill: p.text });
  }
  // half a circle of radius r around (cx, cy), its middle toward (fx, fy)
  function cup(cx, cy, r, f, p) {
    const [fx, fy] = f, px = -fy, py = fx;
    const A = [cx + px * r, cy + py * r], M = [cx + fx * r, cy + fy * r], B = [cx - px * r, cy - py * r];
    return `<path d="M${f1(A[0])},${f1(A[1])} ${quarter(A[0], A[1], M[0], M[1], A[0] + fx * r, A[1] + fy * r)} ${quarter(M[0], M[1], B[0], B[1], B[0] + fx * r, B[1] + fy * r)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>`;
  }
  const circle = (cx, cy, r, p) => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${r}" fill="${COLORS.fill}" stroke="${p.stroke}" stroke-width="${p.line}"/>`;
  const inCircle = (r) => (b, x, y) => (x - b.x - b.w / 2) ** 2 + (y - b.y - b.h / 2) ** 2 <= r * r;

  // ---- the diamond of an association of three or more classes ----
  function naryBox(n) {
    const tw = n.label ? Math.ceil(T.width(n.label, { size: MEM })) : 0;
    if (!tw) return { w: 36, h: 24, lines: [] };
    return across(n) ? { w: Math.max(36, tw + 4), h: 24 + 36, lines: [] } : { w: 36 + 2 * (tw + 8), h: 24, lines: [] };
  }
  function naryDraw(n, b, p) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    let s = `<polygon points="${f1(cx)},${f1(cy - 12)} ${f1(cx + 18)},${f1(cy)} ${f1(cx)},${f1(cy + 12)} ${f1(cx - 18)},${f1(cy)}" ${st(p)}/>`;
    if (n.label) s += across(n) ? text(cx, cy - 18, n.label, { anchor: 'middle', size: MEM, fill: p.text }) : text(cx + 26, cy + 4, n.label, { size: MEM, fill: p.text });
    return s;
  }

  Object.assign(W.shapes, {
    classifier: {
      box: classifierBox, render: (n, b, p) => classifierDraw(n, b, p),
      inside: (b, x, y, n) => !n || (y >= b.y + n.box.dy && x <= b.x + b.w - n.box.tr),
    },
    package: { box: packageBox, render: packageDraw, inside: (b, x, y, n) => y >= b.y + 10 || x <= b.x + (n ? n.box.tab : b.w) },
    node3d: { box: nodeBox, render: nodeDraw, inside: inCube },
    ball: { onePort: true, box: (n) => ifaceBox(n, 16), render: (n, b, p) => circle(b.x + b.w / 2, b.y + b.h / 2, 7, p) + ifaceName(n, b, p, 8), inside: inCircle(7) },
    socket: { onePort: true, box: (n) => ifaceBox(n, 18), render: (n, b, p) => cup(b.x + b.w / 2, b.y + b.h / 2, 8, b.face || [0, -1], p) + ifaceName(n, b, p, 9), inside: inCircle(8) },
    assembly: {
      onePort: true,
      box: (n) => ifaceBox(n, 20),
      render: (n, b, p) => circle(b.x + b.w / 2, b.y + b.h / 2, 5, p) + cup(b.x + b.w / 2, b.y + b.h / 2, 9, b.face || [0, -1], p) + ifaceName(n, b, p, 10),
      inside: inCircle(9),
    },
    nary: { onePort: true, box: naryBox, render: naryDraw, inside: (b, x, y) => Math.abs(x - b.x - b.w / 2) / 18 + Math.abs(y - b.y - b.h / 2) / 12 <= 1 },
  });

  // ---- the same as groups: a package with its contents, a component with its parts, a node with what is on it ----
  W.groupKinds = W.groupKinds || {};
  W.groupKinds['uml-package'] = {
    pad(g) { const H = header(g, lookOf(g)); g.H = H; g.tabH = H.h + 8; g.tabW = H.w + 16 + (g.uml.model ? 20 : 0); return { top: g.tabH + 14, bottom: 12, left: 12, right: 12 }; },
    minW: (g) => g.tabW + 24,
    draw(g, b) {
      const p = lookOf(g);
      let s = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${g.tabW}" height="${g.tabH}" ${st(p)}/><rect x="${f1(b.x)}" y="${f1(b.y + g.tabH)}" width="${f1(b.w)}" height="${f1(b.h - g.tabH)}" ${st(p)}/>`;
      s += drawHeader(g.H, 0, b.y + 4, p, b.x + 8);
      if (g.uml.model) s += triangle(b.x + g.tabW - 17, b.y + g.tabH / 2 - 4.5, p);
      return s;
    },
  };
  W.groupKinds['uml-classifier'] = {
    pad(g) { const H = header(g, lookOf(g)); g.H = H; return { top: H.h + 22, bottom: 12, left: 12, right: 12 }; },
    minW: (g) => g.H.w + 24 + 44,
    draw(g, b) {
      const p = lookOf(g);
      // the name in the middle; at a side when a line comes through the top border there
      let cx = b.x + b.w / 2;
      const hits = (c) => (b.avoid || []).some((x) => Math.abs(x - c) < g.H.w / 2 + 10);
      if (hits(cx)) { const l = b.x + 12 + g.H.w / 2, r = b.x + b.w - 12 - (g.uml.icon ? 24 : 0) - g.H.w / 2; cx = !hits(l) ? l : !hits(r) ? r : cx; }
      return `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" ${st(p)}/>` + drawHeader(g.H, cx, b.y + 7, p) + (g.uml.icon ? icon(g.uml.icon, b.x + b.w - 21, b.y + 7, p) : '');
    },
  };
  // a collaboration: a dashed ellipse, its name at the top, its roles inside (the padding keeps the corners of what is
  // inside within the ellipse)
  W.groupKinds['uml-collab'] = {
    pad(g) { const H = header(g, lookOf(g)); g.H = H; return { top: H.h + 34, bottom: 30, left: 46, right: 46 }; },
    minW: (g) => g.H.w + 80,
    draw(g, b) {
      const p = lookOf(g);
      return `<ellipse cx="${f1(b.x + b.w / 2)}" cy="${f1(b.y + b.h / 2)}" rx="${f1(b.w / 2)}" ry="${f1(b.h / 2)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}" stroke-dasharray="6 4"/>` + drawHeader(g.H, b.x + b.w / 2, b.y + 12, p);
    },
  };
  W.groupKinds['uml-node3d'] = {
    pad(g) { const H = header(g, lookOf(g)); g.H = H; return { top: DEPTH + H.h + 18, bottom: 12, left: 12, right: 12 + DEPTH }; },
    minW: (g) => g.H.w + 28 + DEPTH,
    draw(g, b) {
      const p = lookOf(g);
      return cube(b.x, b.y, b.w, b.h, p) + drawHeader(g.H, b.x + (b.w - DEPTH) / 2, b.y + DEPTH + 8, p);
    },
  };
})(globalThis.Wombat = globalThis.Wombat || {});
