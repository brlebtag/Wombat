/* Wombat — the shapes of the boxes. Each shape knows three things: its size for a text (size), how it is drawn
   (draw, SVG), and which points are inside it (inside), so a line can stop on the outline and not on the
   rectangle around it. A sub-language adds its own shapes here (the UML class, the state, the actor…). */
(function (W) {
  'use strict';
  const T = W.text;
  const f1 = (v) => Math.round(v * 10) / 10;
  // a quarter of an ellipse as a cubic curve: the curves are drawn without arcs (A), whose conversion needs sine and
  // cosine, which may round differently from one browser to another
  const K = 0.5522847498307936;
  // the cubic "C" from (x0, y0) to (x1, y1) around the corner (cx, cy): a quarter of an ellipse
  const quarter = (x0, y0, x1, y1, cx, cy) => `C${f1(x0 + (cx - x0) * K)},${f1(y0 + (cy - y0) * K)} ${f1(x1 + (cx - x1) * K)},${f1(y1 + (cy - y1) * K)} ${f1(x1)},${f1(y1)}`;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const COLORS = { ink: '#2b3440', text: '#1c2330', fill: '#ffffff', soft: '#f3f5f8', group: '#9aa6b4', groupText: '#4a5563', note: '#fffbe6', title: '#5a6573', back: '#ffffff' };

  // the look of a box: its colors, the width of its border and its text
  function paint(look = {}, base = {}) {
    return {
      fill: look.fill || base.fill || COLORS.fill,
      stroke: look.stroke || base.stroke || COLORS.ink,
      text: look.text || base.text || COLORS.text,
      line: look.line || base.line || 1.4,
      size: look.size || base.size || T.SIZE,
      bold: look.bold !== undefined ? look.bold : !!base.bold,
      italic: look.italic !== undefined ? look.italic : !!base.italic,
    };
  }

  // one line of text; o: { size, bold, italic, fill, anchor, underline }
  function text(x, y, s, o = {}) {
    const st = `${o.italic ? ' font-style="italic"' : ''}${o.bold ? ' font-weight="bold"' : ''}`;
    let t = `<text x="${f1(x)}" y="${f1(y)}" font-size="${o.size || T.SIZE}" fill="${o.fill || COLORS.text}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${st}>${esc(s)}</text>`;
    if (o.underline) {
      const w = T.width(s, o);
      const x0 = o.anchor === 'middle' ? x - w / 2 : o.anchor === 'end' ? x - w : x;
      t += `<line x1="${f1(x0)}" y1="${f1(y + 2)}" x2="${f1(x0 + w)}" y2="${f1(y + 2)}" stroke="${o.fill || COLORS.text}" stroke-width="1"/>`;
    }
    return t;
  }

  // the lines of a label, centered at (cx, cy)
  function label(lines, cx, cy, p) {
    const L = T.lineHeight(p.size);
    return lines.map((l, i) => text(cx, cy + p.size * 0.35 + (i - (lines.length - 1) / 2) * L, l, { anchor: 'middle', size: p.size, bold: p.bold, italic: p.italic, fill: p.text })).join('');
  }

  // the size of the text block of a box
  function textBox(n, p) {
    const lines = String(n.label).split('\n');
    const tw = Math.ceil(Math.max(...lines.map((l) => T.width(l, p))));
    const th = lines.length * T.lineHeight(p.size);
    return { lines, tw, th };
  }

  const st = (p) => `fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.line}"`;
  const rectPath = (b, p, rx = 0) => `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}"${rx ? ` rx="${f1(rx)}"` : ''} ${st(p)}/>`;

  // a shape: size(tw, th) -> [w, h]; draw(b, p, lines) -> svg; inside(b, x, y) (omitted: the whole rectangle)
  const shapes = {
    box: { size: (tw, th) => [tw + 24, th + 18], draw: (b, p) => rectPath(b, p) },
    rounded: { size: (tw, th) => [tw + 24, th + 18], draw: (b, p) => rectPath(b, p, 8) },
    pill: {
      size: (tw, th) => [tw + th + 24, th + 18], draw: (b, p) => rectPath(b, p, b.h / 2),
      inside: (b, x, y) => { const r = b.h / 2, dx = Math.abs(x - b.x - b.w / 2) - (b.w / 2 - r), dy = y - b.y - r; return dx <= 0 || dx * dx + dy * dy <= r * r; },
    },
    ellipse: {
      size: (tw, th) => [tw * 1.3 + 24, th + 26],
      draw: (b, p) => `<ellipse cx="${f1(b.x + b.w / 2)}" cy="${f1(b.y + b.h / 2)}" rx="${f1(b.w / 2)}" ry="${f1(b.h / 2)}" ${st(p)}/>`,
      inside: (b, x, y) => ((x - b.x - b.w / 2) / (b.w / 2)) ** 2 + ((y - b.y - b.h / 2) / (b.h / 2)) ** 2 <= 1,
      solid: (n, b) => oval(b),
    },
    circle: {
      size: (tw, th) => { const d = Math.max(tw + 24, th + 24); return [d, d]; },
      draw: (b, p) => `<ellipse cx="${f1(b.x + b.w / 2)}" cy="${f1(b.y + b.h / 2)}" rx="${f1(b.w / 2)}" ry="${f1(b.h / 2)}" ${st(p)}/>`,
      inside: (b, x, y) => ((x - b.x - b.w / 2) / (b.w / 2)) ** 2 + ((y - b.y - b.h / 2) / (b.h / 2)) ** 2 <= 1,
      solid: (n, b) => oval(b),
    },
    diamond: {
      size: (tw, th) => [tw + 56, th + 40],
      draw: (b, p) => { const cx = b.x + b.w / 2, cy = b.y + b.h / 2; return `<polygon points="${f1(cx)},${f1(b.y)} ${f1(b.x + b.w)},${f1(cy)} ${f1(cx)},${f1(b.y + b.h)} ${f1(b.x)},${f1(cy)}" ${st(p)}/>`; },
      inside: (b, x, y) => Math.abs(x - b.x - b.w / 2) / (b.w / 2) + Math.abs(y - b.y - b.h / 2) / (b.h / 2) <= 1,
    },
    hexagon: {
      size: (tw, th) => [tw + 40, th + 18],
      draw: (b, p) => { const { x, y, w, h } = b, cy = y + h / 2; return `<polygon points="${f1(x + 14)},${f1(y)} ${f1(x + w - 14)},${f1(y)} ${f1(x + w)},${f1(cy)} ${f1(x + w - 14)},${f1(y + h)} ${f1(x + 14)},${f1(y + h)} ${f1(x)},${f1(cy)}" ${st(p)}/>`; },
      inside: (b, x, y) => { const dy = Math.abs(y - b.y - b.h / 2) / (b.h / 2); return dy <= 1 && Math.abs(x - b.x - b.w / 2) <= b.w / 2 - 14 * dy; },
    },
    cylinder: {
      size: (tw, th) => [tw + 24, th + 34], dy: 4,
      draw: (b, p) => {
        const { x, y, w, h } = b, r = 7;
        const cx = x + w / 2, B = y + h;
        return `<path d="M${f1(x)},${f1(y + r)} ${quarter(x, y + r, cx, y, x, y)} ${quarter(cx, y, x + w, y + r, x + w, y)} V${f1(B - r)} ${quarter(x + w, B - r, cx, B, x + w, B)} ${quarter(cx, B, x, B - r, x, B)} Z" ${st(p)}/>` +
          `<path d="M${f1(x)},${f1(y + r)} ${quarter(x, y + r, cx, y + 2 * r, x, y + 2 * r)} ${quarter(cx, y + 2 * r, x + w, y + r, x + w, y + 2 * r)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>`;
      },
      inside: (b, x, y) => { const u = (x - b.x - b.w / 2) / (b.w / 2), k = 7 * Math.sqrt(Math.max(0, 1 - u * u)); return Math.abs(u) <= 1 && y >= b.y + 7 - k && y <= b.y + b.h - 7 + k; },
    },
    cloud: {
      size: (tw, th) => [tw * 1.25 + 36, th + 36], dy: 3,
      draw: (b, p) => {
        const { x, y, w, h } = b;
        const P = (a, c) => `${f1(x + w * a)},${f1(y + h * c)}`;
        return `<path d="M${P(0.2, 0.85)} C${P(-0.05, 0.85)} ${P(-0.02, 0.4)} ${P(0.18, 0.42)} C${P(0.2, 0.05)} ${P(0.55, 0)} ${P(0.62, 0.25)} C${P(0.75, 0.1)} ${P(0.95, 0.25)} ${P(0.88, 0.45)} C${P(1.05, 0.55)} ${P(1, 0.88)} ${P(0.8, 0.85)} Z" ${st(p)}/>`;
      },
      inside: (b, x, y) => y <= b.y + b.h * 0.85 && ((x - b.x - b.w / 2) / (b.w * 0.49)) ** 2 + ((y - b.y - b.h * 0.47) / (b.h * 0.47)) ** 2 <= 1,
    },
    document: {
      size: (tw, th) => [tw + 24, th + 26], dy: -3,
      draw: (b, p) => { const { x, y, w, h } = b; return `<path d="M${f1(x)},${f1(y)} H${f1(x + w)} V${f1(y + h - 6)} C${f1(x + w * 0.7)},${f1(y + h - 16)} ${f1(x + w * 0.3)},${f1(y + h + 4)} ${f1(x)},${f1(y + h - 6)} Z" ${st(p)}/>`; },
      inside: (b, x, y) => { const s = 1 - (x - b.x) / b.w; return y <= b.y + b.h - 6 + 30 * s * (1 - s) * (2 * s - 1); },
    },
    queue: {
      size: (tw, th) => [tw + 40, th + 18],
      draw: (b, p) => {
        const { x, y, w, h } = b, cy = y + h / 2, R = x + w, B = y + h;
        return `<path d="M${f1(x + 8)},${f1(y)} H${f1(R - 8)} ${quarter(R - 8, y, R, cy, R, y)} ${quarter(R, cy, R - 8, B, R, B)} H${f1(x + 8)} ${quarter(x + 8, B, x, cy, x, B)} ${quarter(x, cy, x + 8, y, x, y)} Z" ${st(p)}/>` +
          `<path d="M${f1(R - 8)},${f1(y)} ${quarter(R - 8, y, R - 16, cy, R - 16, y)} ${quarter(R - 16, cy, R - 8, B, R - 16, B)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>`;
      },
      inside: (b, x, y) => { const v = (y - b.y - b.h / 2) / (b.h / 2), k = 8 * Math.sqrt(Math.max(0, 1 - v * v)); return Math.abs(v) <= 1 && x >= b.x + 8 - k && x <= b.x + b.w - 8 + k; },
    },
    folder: {
      size: (tw, th) => [tw + 24, th + 26], dy: 3,
      draw: (b, p) => { const { x, y, w, h } = b; return `<path d="M${f1(x)},${f1(y + 6)} H${f1(x + w * 0.4)} L${f1(x + w * 0.45)},${f1(y)} H${f1(x + w)} V${f1(y + h)} H${f1(x)} Z" ${st(p)}/>`; },
      inside: (b, x, y) => y >= (x < b.x + b.w * 0.42 ? b.y + 6 : b.y),
    },
    note: {
      size: (tw, th) => [tw + 30, th + 16], fill: COLORS.note,
      draw: (b, p) => {
        const { x, y, w, h } = b, k = 10;
        return `<path d="M${f1(x)},${f1(y)} H${f1(x + w - k)} L${f1(x + w)},${f1(y + k)} V${f1(y + h)} H${f1(x)} Z" ${st(p)}/>` +
          `<path d="M${f1(x + w - k)},${f1(y)} V${f1(y + k)} H${f1(x + w)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>`;
      },
    },
    person: {
      size: (tw, th) => [Math.max(tw, 40), 46 + th], min: 40,
      draw: (b, p, lines) => {
        const { x, y } = b, hx = x + b.w / 2, hy = y + 8;
        const L = T.lineHeight(p.size);
        return `<circle cx="${f1(hx)}" cy="${f1(hy)}" r="7" ${st(p)}/><path d="M${f1(hx)},${f1(hy + 7)} V${f1(y + 28)} M${f1(hx - 12)},${f1(y + 19)} H${f1(hx + 12)} M${f1(hx - 10)},${f1(y + 40)} L${f1(hx)},${f1(y + 28)} L${f1(hx + 10)},${f1(y + 40)}" fill="none" stroke="${p.stroke}" stroke-width="${p.line}"/>` +
          lines.map((l, i) => text(hx, y + 46 + p.size * 0.9 + i * L, l, { anchor: 'middle', size: p.size, bold: p.bold, italic: p.italic, fill: p.text })).join('');
      },
      ownText: true,
    },
  };

  // the size of a box: { w, h, lines } (whole pixels)
  function sizeOf(n) {
    const S = shapes[n.shape] || shapes.box;
    if (S.box) return S.box(n);
    const p = paint(n.look, { fill: S.fill });
    const { lines, tw, th } = textBox(n, p);
    const [w, h] = S.size(tw, th, n, p);
    return { w: Math.max(S.min || 56, Math.round(w)), h: Math.round(h), lines };
  }

  // the SVG of a box placed at b
  function drawNode(n, b) {
    const S = shapes[n.shape] || shapes.box;
    const p = paint(n.look, { fill: S.fill });
    if (S.render) return S.render(n, b, p);
    let s = S.draw(b, p, n.box.lines, n);
    if (!S.ownText) s += label(n.box.lines, b.x + b.w / 2, b.y + b.h / 2 + (S.dy || 0), p);
    return s;
  }

  // where a line that comes into the box along one axis meets the outline: moves P (on the rectangle) inwards
  function clip(n, b, P, Q) {
    const S = shapes[n.shape] || shapes.box;
    if (!S.inside) return P;
    const dx = Math.sign(Math.round(P[0] - Q[0])), dy = Math.sign(Math.round(P[1] - Q[1])); // the way in
    if (dx && dy) return P;
    const far = dx ? b.w : b.h;
    let t = 0;
    while (t < far && !S.inside(b, P[0] + dx * t, P[1] + dy * t, n)) t += 0.5;
    if (t >= far) return P;
    let lo = Math.max(0, t - 0.5), hi = t; // the edge, to a tenth of a pixel
    while (hi - lo > 0.05) { const m = (lo + hi) / 2; if (S.inside(b, P[0] + dx * m, P[1] + dy * m, n)) hi = m; else lo = m; }
    return [P[0] + dx * hi, P[1] + dy * hi];
  }

  // the parts of a placed box that are really drawn, for the checks and the end texts: the box itself, or for a
  // shape with room around it (the ovals of Chen) the pieces it says
  // a round shape (an ellipse, a circle) as horizontal strips that follow its curve: each strip as wide as the curve
  // where it is widest in that strip, so nothing outside the strips touches the shape, and its empty corners stay free
  function oval(b, k = 8) {
    const out = [], cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2, ry = b.h / 2;
    for (let i = 0; i < k; i++) {
      const y0 = b.y + (b.h * i) / k, y1 = b.y + (b.h * (i + 1)) / k;
      const near = y0 <= cy && cy <= y1 ? 0 : Math.min(Math.abs(y0 - cy), Math.abs(y1 - cy)); // the edge nearest the middle
      const hw = rx * Math.sqrt(Math.max(0, 1 - (near / ry) ** 2));
      out.push({ x: cx - hw, y: y0, w: 2 * hw, h: y1 - y0 });
    }
    return out;
  }
  function solid(n, b) {
    const S = n && shapes[n.shape];
    return S && S.solid ? S.solid(n, b) : [b];
  }

  // the end of a line on the border of a group (js/layout/place.js, onBorder): nothing is drawn
  shapes.borderPoint = { box: () => ({ w: 2, h: 2, lines: [] }), render: () => '', solid: () => [] };
  W.shapes = shapes;
  W.draw = { COLORS, paint, text, label, textBox, sizeOf, drawNode, clip, solid, oval, esc, f1, quarter, K };
})(globalThis.Wombat = globalThis.Wombat || {});
