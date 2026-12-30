/* Wombat — the SVG of a diagram. The order of drawing: the groups (outermost first), the lines, the boxes, then
   the heads of the lines and every text on top. Each element carries data-id and data-line, so the page can go
   from a click on the picture to its line in the code. */
(function (W) {
  'use strict';
  const T = W.text, D = W.draw;
  const { f1, esc, text, COLORS } = D;
  const PAD = 16;

  // the head at the end P of a line whose last piece comes from Q
  // the subset sign of a specialization (Chen's extended model): a small arc across the line to a kind, open toward
  // the superclass, on the last piece of the line, near the kind
  function subsetSign(pts, p) {
    const A = pts[pts.length - 2], B = pts[pts.length - 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
    const d = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], nm = [-d[1], d[0]], r = 6;
    const t = len > 30 ? len - 15 : len / 2;
    const C = [A[0] + d[0] * t, A[1] + d[1] * t];
    const P = (u, v) => `${f1(C[0] + nm[0] * u + d[0] * v)},${f1(C[1] + nm[1] * u + d[1] * v)}`;
    // (a cubic, not an arc: the PNG renderer reads M, L, C, Q and Z)
    return `<path d="M${P(r, -r * 0.8)} L${P(r, 0)} C${P(r, r * 1.33)} ${P(-r, r * 1.33)} ${P(-r, 0)} L${P(-r, -r * 0.8)}" fill="none" stroke="${p.stroke}" stroke-width="${f1(p.line * 1.1)}"/>`;
  }
  function marker(kind, P, Q, p) {
    if (!kind) return '';
    let dx = P[0] - Q[0], dy = P[1] - Q[1];
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const nx = -dy, ny = dx;
    const at = (a, b) => `${f1(P[0] - dx * a + nx * b)},${f1(P[1] - dy * a + ny * b)}`;
    const sw = `stroke="${p.stroke}" stroke-width="${p.line}"`;
    const ring = (a) => `<circle cx="${f1(P[0] - dx * a)}" cy="${f1(P[1] - dy * a)}" r="4" fill="${COLORS.fill}" ${sw}/>`;
    const foot = () => `<path d="M${at(0, 6)} L${at(12, 0)} L${at(0, -6)}" fill="none" ${sw}/>`;
    switch (kind) {
      case 'arrow': return `<polyline points="${at(11, 6)} ${at(0, 0)} ${at(11, -6)}" fill="none" ${sw}/>`;
      case 'arrowFilled': return `<polygon points="${at(0, 0)} ${at(11, 5)} ${at(11, -5)}" fill="${p.stroke}" ${sw}/>`;
      case 'triangleFilled': return `<polygon points="${at(0, 0)} ${at(15, 8)} ${at(15, -8)}" fill="${p.stroke}" ${sw}/>`;
      case 'triangle': return `<polygon points="${at(0, 0)} ${at(15, 8)} ${at(15, -8)}" fill="${COLORS.fill}" ${sw}/>`;
      case 'diamond': return `<polygon points="${at(0, 0)} ${at(9, 5.5)} ${at(18, 0)} ${at(9, -5.5)}" fill="${COLORS.fill}" ${sw}/>`;
      case 'diamondFilled': return `<polygon points="${at(0, 0)} ${at(9, 5.5)} ${at(18, 0)} ${at(9, -5.5)}" fill="${p.stroke}" ${sw}/>`;
      case 'cross': return `<path d="M${at(8, 5)} L${at(16, -5)} M${at(8, -5)} L${at(16, 5)}" fill="none" ${sw}/>`;
      case 'plus': { // UML's containment: a circle with a cross, at the owner
        const cx = P[0] - dx * 7, cy = P[1] - dy * 7;
        return `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="7" fill="${COLORS.fill}" ${sw}/><path d="M${f1(cx - 7)},${f1(cy)} H${f1(cx + 7)} M${f1(cx)},${f1(cy - 7)} V${f1(cy + 7)}" fill="none" ${sw}/>`;
      }
      // BPMN: the slash of the default way, near the start; the small circle at the start of a message
      case 'slash': return `<path d="M${at(8, -6)} L${at(14, 6)}" fill="none" ${sw}/>`;
      case 'ringStart': return `<circle cx="${f1(P[0] - dx * 4.5)}" cy="${f1(P[1] - dy * 4.5)}" r="4.5" fill="${COLORS.fill}" ${sw}/>`;
      case 'circle': return `<circle cx="${f1(P[0] - dx * 6)}" cy="${f1(P[1] - dy * 6)}" r="6" fill="${COLORS.fill}" ${sw}/>`;
      // crow's foot (the database diagrams): a bar is one, a circle zero, the foot many. Next to the box: the most; farther: the least
      case 'one': return `<path d="M${at(6, 5)} L${at(6, -5)} M${at(11, 5)} L${at(11, -5)}" fill="none" ${sw}/>`;
      case 'zeroOne': return `<path d="M${at(6, 5)} L${at(6, -5)}" fill="none" ${sw}/>` + ring(16);
      case 'zeroMany': return foot() + ring(19);
      case 'oneMany': return foot() + `<path d="M${at(16, 5)} L${at(16, -5)}" fill="none" ${sw}/>`;
    }
    return '';
  }

  const attrs = (id, line) => ` data-id="${esc(id)}" data-line="${line}"`;

  // the SVG text of the picture; R from W.place
  function renderSVG(model, R) {
    const B = R.bounds;
    const head = model.title || model.frame ? 28 : 0;
    const fp = model.frame ? 8 : 0; // the frame of UML keeps 8 pixels more around the picture
    const ox = PAD + fp - B.x, oy = PAD + fp + head - B.y;
    let Wd = Math.ceil(B.w + 2 * PAD + 2 * fp), Ht = Math.ceil(B.h + 2 * PAD + head + 2 * fp);
    // a title wider than the picture: the picture grows to the right to hold it (the boxes stay at the left)
    const titleEnd = model.title && !model.frame ? PAD + T.width(model.title, { size: 14, bold: true }) : 0;
    if (titleEnd > Wd) Wd = Math.ceil(titleEnd + PAD);
    // UML's frame: a rectangle around the diagram, with its kind and name in the tab at the top left
    let frame = '';
    if (model.frame) {
      const kind = model.frame, name = model.title || '';
      const kw = T.width(kind, { size: 12, bold: true }), tw = kw + (name ? 4 + T.width(name, { size: 12 }) : 0);
      Wd = Math.max(Wd, Math.ceil(tw + 60));
      const x = 8, y = 8, w = Wd - 16, h = Ht - 16, tx = x + tw + 18;
      frame = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${COLORS.ink}" stroke-width="1.2"/>` +
        `<path d="M${x},${y + 22} H${f1(tx - 8)} L${f1(tx)},${y + 14} V${y}" fill="none" stroke="${COLORS.ink}" stroke-width="1.2"/>` +
        text(x + 8, y + 15, kind, { size: 12, bold: true, fill: COLORS.text }) + (name ? text(x + 8 + kw + 4, y + 15, name, { size: 12, fill: COLORS.text }) : '');
    }
    // a gate of a sequence diagram: the end of its message is on the frame (left or right)
    if (model.frame) for (const r of Object.values(R.edges)) if (r.gate) {
      const fx = r.gate === 'left' ? 8 - ox : Wd - 8 - ox, xs = r.points.map((p) => p[0]);
      const k = xs.indexOf(r.gate === 'left' ? Math.min(...xs) : Math.max(...xs));
      r.points[k] = [Math.round(fx * 10) / 10, r.points[k][1]];
    }
    let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Ht}" viewBox="0 0 ${Wd} ${Ht}">`;
    s += `<style>text{font-family:${T.FAMILY.replace(/'/g, '&apos;')};font-kerning:none;white-space:pre}</style>`;
    s += `<rect width="${Wd}" height="${Ht}" fill="${COLORS.back}"/>`;
    if (frame) s += frame;
    else if (model.title) s += text(PAD, PAD + 8, model.title, { bold: true, size: 14, fill: COLORS.title });
    s += `<g transform="translate(${f1(ox)},${f1(oy)})">`;
    // groups, outermost first
    const gById = new Map(model.groups.map((g) => [g.id, g]));
    const depth = (g) => { let d = 0, p = g.parent; while (p) { d++; p = gById.get(p).parent; } return d; };
    const groups = model.groups.map((g, i) => ({ g, i })).sort((a, b) => depth(a.g) - depth(b.g) || a.i - b.i).map((x) => x.g);
    for (const g of groups) {
      const b = R.clusters[g.id]; if (!b) continue;
      const look = g.look || {};
      s += `<g${attrs(g.id, g.line)}>`;
      if (W.groupKinds && W.groupKinds[g.kind]) s += W.groupKinds[g.kind].draw(g, b, R.clusters);
      else {
        s += `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="10" fill="${look.fill || COLORS.soft}" stroke="${look.stroke || COLORS.group}" stroke-width="${look.line || 1.2}" stroke-dasharray="5 3"/>`;
        s += text(b.x + (b.nameX || 10), b.y + 19, g.label, { bold: look.bold !== undefined ? look.bold : true, italic: look.italic, size: look.size || 12, fill: look.text || COLORS.groupText });
      }
      s += '</g>';
    }
    // lines, then boxes, then heads and texts
    let heads = '', labels = '';
    for (const e of model.edges) {
      const r = R.edges[e.id]; if (!r) continue;
      const pts = r.points;
      const look = e.look || {};
      const p = { stroke: look.stroke || COLORS.ink, line: look.line || 1.3, text: look.text || COLORS.text };
      const d = pts.map((q, i) => `${i ? 'L' : 'M'}${f1(q[0])},${f1(q[1])}`).join(' ');
      if (e.double) s += `<path${attrs(e.id, e.line)} d="${d}" fill="none" stroke="${p.stroke}" stroke-width="${f1(p.line + 3.7)}"/><path d="${d}" fill="none" stroke="${COLORS.back}" stroke-width="1.8"/>`; // two lines (Chen's total participation)
      else s += `<path${attrs(e.id, e.line)} d="${d}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"${e.dashed ? ' stroke-dasharray="6 4"' : ''}/>`;
      if (r.assoc) s += `<path${attrs(e.id, e.line)} d="M${f1(r.assoc.from[0])},${f1(r.assoc.from[1])} L${f1(r.assoc.to[0])},${f1(r.assoc.to[1])}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}" stroke-dasharray="6 4"/>`;
      heads += marker(e.left, pts[0], pts[1], p) + marker(e.right, pts[pts.length - 1], pts[pts.length - 2], p);
      if (e.subset) heads += subsetSign(pts, p);
      const L = r.label;
      if (L && e.text && !e.ownLabel) { // (ownLabel: a sub-language draws the text, in R.marks)
        const size = look.size || W.place.LABEL_SIZE;
        const o = { size, bold: look.bold, italic: look.italic, fill: p.text };
        const lines = e.text.split('\n');
        const lh = T.lineHeight(size);
        const cx = L.x + L.w / 2 - (e.readDir ? 6 : 0), cy = L.y + L.h / 2;
        labels += `<g${attrs(e.id, e.line)}><rect x="${f1(L.x)}" y="${f1(L.y)}" width="${f1(L.w)}" height="${f1(L.h)}" fill="${COLORS.back}" opacity="0.85"/>`;
        lines.forEach((l, i) => { labels += text(cx, cy + size * 0.35 + (i - (lines.length - 1) / 2) * lh, l, Object.assign({ anchor: 'middle' }, o)); });
        const tw = Math.max(...lines.map((l) => T.width(l, o)));
        const tx = cx + tw / 2 + 4;
        if (e.readDir > 0) labels += `<polygon points="${f1(tx)},${f1(cy - 4)} ${f1(tx + 7)},${f1(cy)} ${f1(tx)},${f1(cy + 4)}" fill="${p.text}"/>`;
        if (e.readDir < 0) labels += `<polygon points="${f1(tx + 7)},${f1(cy - 4)} ${f1(tx)},${f1(cy)} ${f1(tx + 7)},${f1(cy + 4)}" fill="${p.text}"/>`;
        labels += '</g>';
      }
    }
    for (const n of model.nodes) {
      const b = R.nodes[n.id]; if (!b) continue;
      s += `<g${attrs(n.id, n.line)}>${D.drawNode(n, b)}</g>`;
    }
    for (const q of R.ports || []) {
      if (q.qual) { // a qualifier: a box with its keys
        heads += `<rect${attrs(q.node, q.line)} x="${f1(q.x)}" y="${f1(q.y)}" width="${f1(q.w)}" height="${f1(q.h)}" fill="${COLORS.fill}" stroke="${COLORS.ink}" stroke-width="1.3"/>` +
          text(q.x + q.w / 2, q.y + q.h / 2 + 4, q.qual, { anchor: 'middle', size: 11, fill: COLORS.text });
      } else heads += `<rect${attrs(q.node, q.line)} x="${f1(q.x)}" y="${f1(q.y)}" width="10" height="10" fill="${COLORS.fill}" stroke="${COLORS.ink}" stroke-width="1.3"/>`;
    }
    for (const l of R.ends) labels += text(l.x + l.w / 2, l.y + l.h / 2 + 4, l.txt, { anchor: 'middle', size: W.place.END_SIZE });
    labels += (R.marks || []).join(''); // what a sub-language draws on top
    s += heads + labels + '</g></svg>\n';
    return { svg: s, width: Wd, height: Ht, offset: [ox, oy] };
  }

  W.renderSVG = renderSVG;
  W.marker = marker;
})(globalThis.Wombat = globalThis.Wombat || {});
