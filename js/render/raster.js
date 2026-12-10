/* Wombat — the PNG drawing: reads the SVG that Wombat wrote (its own small set of elements) and paints it into
   pixels, with the letters drawn from the outlines of the font inside Wombat. No browser, no fonts of the machine,
   and only + - * / and square roots, so every computer gives the same pixels.
   W.raster(svg, { scale }) -> { w, h, rgb }   W.toPNG(svg, { scale }) -> Uint8Array */
(function (W) {
  'use strict';
  const K = 0.5522847498307936;
  // the unit circle in 16 points, written out (no sine or cosine)
  const CIRCLE = [[1, 0], [0.9238795325112867, 0.3826834323650898], [0.7071067811865476, 0.7071067811865476], [0.3826834323650898, 0.9238795325112867],
    [0, 1], [-0.3826834323650898, 0.9238795325112867], [-0.7071067811865476, 0.7071067811865476], [-0.9238795325112867, 0.3826834323650898],
    [-1, 0], [-0.9238795325112867, -0.3826834323650898], [-0.7071067811865476, -0.7071067811865476], [-0.3826834323650898, -0.9238795325112867],
    [0, -1], [0.3826834323650898, -0.9238795325112867], [0.7071067811865476, -0.7071067811865476], [0.9238795325112867, -0.3826834323650898]];
  const dist = (ax, ay, bx, by) => Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));

  // ---- colors ----
  function color(v) {
    if (!v || v === 'none') return null;
    let s = String(v).trim().toLowerCase();
    if (!s.startsWith('#')) s = W.colorNames[s] || '#000000';
    if (s === 'none') return null;
    if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  }

  // ---- the elements of the SVG: tags, attributes and texts ----
  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  function parseSVG(svg) {
    const out = [];
    const re = /<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g;
    let m;
    while ((m = re.exec(svg))) {
      if (m[5] !== undefined) { out.push({ text: unesc(m[5]) }); continue; }
      const a = {};
      m[3].replace(/([\w:-]+)="([^"]*)"/g, (_, k, v) => { a[k] = unesc(v); return ''; });
      out.push({ close: !!m[1], tag: m[2], a, self: !!m[4] });
    }
    return out;
  }

  // ---- paths: the commands Wombat writes (M L H V C Z), as lists of points ----
  function flattenCubic(pts, x0, y0, x1, y1, x2, y2, x3, y3) {
    const len = dist(x0, y0, x1, y1) + dist(x1, y1, x2, y2) + dist(x2, y2, x3, y3);
    const n = Math.max(2, Math.min(40, Math.ceil(len / 3)));
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]);
    }
  }
  function pathOf(d) {
    const subs = [];
    const toks = d.match(/[MLHVCZmlhvcz]|-?[0-9]*\.?[0-9]+(?:e[-+]?[0-9]+)?/g) || [];
    let i = 0, cmd = null, cur = null, x = 0, y = 0;
    const num = () => Number(toks[i++]);
    while (i < toks.length) {
      if (/[A-Za-z]/.test(toks[i])) cmd = toks[i++];
      switch (cmd) {
        case 'M': x = num(); y = num(); cur = { pts: [[x, y]], closed: false }; subs.push(cur); cmd = 'L'; break;
        case 'L': x = num(); y = num(); cur.pts.push([x, y]); break;
        case 'H': x = num(); cur.pts.push([x, y]); break;
        case 'V': y = num(); cur.pts.push([x, y]); break;
        case 'C': { const a = num(), b = num(), c = num(), e = num(), f = num(), g = num(); flattenCubic(cur.pts, x, y, a, b, c, e, f, g); x = f; y = g; break; }
        case 'Z': case 'z': cur.closed = true; x = cur.pts[0][0]; y = cur.pts[0][1]; break;
        default: i++; // a command Wombat does not write: skipped
      }
    }
    return subs;
  }
  function ellipseOf(cx, cy, rx, ry) {
    const pts = [[cx + rx, cy]];
    const q = [[cx + rx, cy, cx, cy + ry], [cx, cy + ry, cx - rx, cy], [cx - rx, cy, cx, cy - ry], [cx, cy - ry, cx + rx, cy]];
    for (const [ax, ay, bx, by] of q) {
      const kx = ax === cx ? 0 : 1;
      // the control points: along the tangents, K times the radius
      const c1 = kx ? [ax, ay + (by - ay) * K] : [ax + (bx - ax) * K, ay];
      const c2 = kx ? [bx + (ax - bx) * K, by] : [bx, by + (ay - by) * K];
      flattenCubic(pts, ax, ay, c1[0], c1[1], c2[0], c2[1], bx, by);
    }
    return [{ pts, closed: true }];
  }
  function roundRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    const pts = [[x + r, y], [x + w - r, y]];
    flattenCubic(pts, x + w - r, y, x + w - r + r * K, y, x + w, y + r - r * K, x + w, y + r);
    pts.push([x + w, y + h - r]);
    flattenCubic(pts, x + w, y + h - r, x + w, y + h - r + r * K, x + w - r + r * K, y + h, x + w - r, y + h);
    pts.push([x + r, y + h]);
    flattenCubic(pts, x + r, y + h, x + r - r * K, y + h, x, y + h - r + r * K, x, y + h - r);
    pts.push([x, y + r]);
    flattenCubic(pts, x, y + r, x, y + r - r * K, x + r - r * K, y, x + r, y);
    return [{ pts, closed: true }];
  }
  const pointsOf = (s) => { const v = s.trim().split(/[\s,]+/).map(Number); const p = []; for (let i = 0; i + 1 < v.length; i += 2) p.push([v[i], v[i + 1]]); return p; };

  // ---- strokes as filled pieces: a quad for each piece of line, a small disc at each corner ----
  function dashes(sub, pattern) {
    if (!pattern) return [sub];
    const P = sub.closed ? sub.pts.concat([sub.pts[0]]) : sub.pts;
    const out = [];
    let k = 0, left = pattern[0], on = true, cur = on ? [P[0]] : null;
    for (let i = 0; i + 1 < P.length; i++) {
      let [ax, ay] = P[i];
      const [bx, by] = P[i + 1];
      let seg = dist(ax, ay, bx, by);
      while (seg > 0) {
        const step = Math.min(left, seg), t = step / seg;
        const nx = ax + (bx - ax) * t, ny = ay + (by - ay) * t;
        if (on) cur.push([nx, ny]);
        ax = nx; ay = ny; seg -= step; left -= step;
        if (left <= 1e-9) {
          if (on && cur.length > 1) out.push({ pts: cur, closed: false });
          on = !on; k = (k + 1) % pattern.length; left = pattern[k];
          cur = on ? [[ax, ay]] : null;
        }
      }
    }
    if (on && cur && cur.length > 1) out.push({ pts: cur, closed: false });
    return out;
  }
  function strokePolys(subs, width, pattern) {
    const hw = width / 2, polys = [];
    const orient = (poly) => { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? poly.reverse() : poly; };
    for (const sub0 of subs) for (const sub of dashes(sub0, pattern)) {
      const P = sub.pts.filter((p, i, A) => i === 0 || dist(A[i - 1][0], A[i - 1][1], p[0], p[1]) > 1e-6);
      const n = P.length;
      if (n < 2) continue;
      const segs = sub.closed ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const [ax, ay] = P[i], [bx, by] = P[(i + 1) % n];
        const l = dist(ax, ay, bx, by); if (l < 1e-9) continue;
        const nx = -(by - ay) / l * hw, ny = (bx - ax) / l * hw;
        polys.push(orient([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]]));
      }
      const joints = sub.closed ? P : P.slice(1, -1);
      for (const [cx, cy] of joints) polys.push(orient(CIRCLE.map(([u, v]) => [cx + u * hw, cy + v * hw])));
    }
    return polys;
  }

  // ---- the letters: the outlines of the font inside Wombat (TrueType: straight pieces and quadratic curves) ----
  const glyphCache = {};
  function outlineOf(style, cp) {
    let m = glyphCache[style];
    if (!m) {
      m = glyphCache[style] = new Map();
      for (const [first, list] of W.fontOutlines[style]) list.forEach((s, i) => m.set(first + i, s));
    }
    const s = m.get(cp);
    if (s === undefined) return null;
    if (typeof s !== 'string') return s;
    const cs = s ? s.split('|').map((c) => c.split(' ').map((p) => { const off = p[0] === '~'; const [x, y] = (off ? p.slice(1) : p).split(',').map(Number); return [x, y, !off]; })) : [];
    m.set(cp, cs);
    return cs;
  }
  function textPolys(str, x, y, o) {
    const F = W.fontData, k = o.size / F.upm;
    const L = W.text.letters(str, o);
    const total = L.reduce((s, l) => s + l[1], 0);
    let px = o.anchor === 'middle' ? x - total / 2 : o.anchor === 'end' ? x - total : x;
    const style = W.text.styleOf(o);
    const polys = [];
    const steps = Math.max(2, Math.min(8, Math.ceil(o.size / 5)));
    for (const [cp, adv] of L) {
      const cs = outlineOf(style, cp) || [];
      for (const c of cs) {
        if (c.length < 2) continue;
        // start on a point that is on the curve (or the middle of two that are not)
        let start = c.findIndex((p) => p[2]);
        let pts = [];
        const at = (p) => [px + p[0] * k, y - p[1] * k];
        let first;
        if (start < 0) { const a = c[0], b = c[c.length - 1]; first = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true]; start = 0; }
        else first = c[start];
        const seq = c.slice(start).concat(c.slice(0, start));
        if (seq[0] !== first) seq.unshift(first);
        seq.push(first);
        pts.push(at(first));
        let ctrl = null, last = first;
        for (let i = 1; i < seq.length; i++) {
          const p = seq[i];
          if (!p[2]) {
            if (ctrl) { const mid = [(ctrl[0] + p[0]) / 2, (ctrl[1] + p[1]) / 2, true]; quad(pts, last, ctrl, mid, at, steps); last = mid; }
            ctrl = p;
          } else {
            if (ctrl) quad(pts, last, ctrl, p, at, steps); else pts.push(at(p));
            ctrl = null; last = p;
          }
        }
        polys.push(pts);
      }
      px += adv;
    }
    return polys;
  }
  function quad(pts, a, c, b, at, n) {
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push(at([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]));
    }
  }

  // ---- painting: the area of each pixel covered by the shape (the accumulation of font-rs), then the color ----
  function paint(img, polys, rgb, alpha) {
    if (!rgb || !polys.length || alpha <= 0) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of polys) for (const [x, y] of p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const ox = Math.floor(x0) - 1, oy = Math.floor(y0) - 1;
    const bw = Math.ceil(x1) - ox + 3, bh = Math.ceil(y1) - oy + 2;
    if (bw <= 0 || bh <= 0 || bw * bh > 64e6) return;
    const acc = new Float32Array(bw * bh + 2);
    for (const p of polys) for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      line(acc, bw, bh, a[0] - ox, a[1] - oy, b[0] - ox, b[1] - oy);
    }
    const [r, g, bl] = rgb;
    for (let j = 0; j < bh; j++) {
      const Y = oy + j;
      let s = 0;
      for (let i = 0; i < bw; i++) {
        s += acc[j * bw + i];
        const X = ox + i;
        if (Y < 0 || Y >= img.h || X < 0 || X >= img.w) continue;
        let c = s < 0 ? -s : s;
        if (c < 0.002) continue;
        if (c > 1) c = 1;
        const a = c * alpha, q = (Y * img.w + X) * 3, d = img.rgb;
        d[q] = Math.round(d[q] + (r - d[q]) * a);
        d[q + 1] = Math.round(d[q + 1] + (g - d[q + 1]) * a);
        d[q + 2] = Math.round(d[q + 2] + (bl - d[q + 2]) * a);
      }
    }
  }
  function line(acc, W_, H_, x0, y0, x1, y1) {
    if (y0 === y1) return;
    let dir = 1;
    if (y0 > y1) { dir = -1; let t = x0; x0 = x1; x1 = t; t = y0; y0 = y1; y1 = t; }
    const dxdy = (x1 - x0) / (y1 - y0);
    let x = x0;
    const ys = Math.max(0, Math.floor(y0)), ye = Math.min(H_, Math.ceil(y1));
    if (y0 < ys) x += (ys - y0) * dxdy;
    for (let y = ys; y < ye; y++) {
      const row = y * W_;
      const dy = Math.min(y + 1, y1) - Math.max(y, y0);
      const xn = x + dxdy * dy;
      const d = dy * dir;
      const xa = x < xn ? x : xn, xb = x < xn ? xn : x;
      const xai = Math.floor(xa), xbi = Math.ceil(xb);
      if (xbi <= xai + 1) {
        const xmf = 0.5 * (x + xn) - xai;
        acc[row + xai] += d - d * xmf;
        acc[row + xai + 1] += d * xmf;
      } else {
        const s = 1 / (xb - xa);
        const x0f = xa - xai;
        const a0 = 0.5 * s * (1 - x0f) * (1 - x0f);
        const x1f = xb - xbi + 1;
        const am = 0.5 * s * x1f * x1f;
        acc[row + xai] += d * a0;
        if (xbi === xai + 2) acc[row + xai + 1] += d * (1 - a0 - am);
        else {
          const a1 = s * (1.5 - x0f);
          acc[row + xai + 1] += d * (a1 - a0);
          for (let xi = xai + 2; xi < xbi - 1; xi++) acc[row + xi] += d * s;
          const a2 = a1 + (xbi - xai - 3) * s;
          acc[row + xbi - 1] += d * (1 - a2 - am);
        }
        acc[row + xbi] += d * am;
      }
      x = xn;
    }
  }

  // ---- the whole picture ----
  function raster(svg, opt = {}) {
    const S = opt.scale || 1;
    const els = parseSVG(svg);
    const root = els.find((e) => e.tag === 'svg');
    const w = Math.max(1, Math.round(Number(root.a.width) * S)), h = Math.max(1, Math.round(Number(root.a.height) * S));
    const img = { w, h, rgb: new Uint8Array(w * h * 3).fill(255) };
    const stack = [[0, 0]];
    let tx = 0, ty = 0;
    const T = (pts) => pts.map(([x, y]) => [(x + tx) * S, (y + ty) * S]);
    for (let i = 0; i < els.length; i++) {
      const e = els[i];
      if (e.text !== undefined || !e.tag) continue;
      if (e.close) { if (e.tag === 'g') { stack.pop(); [tx, ty] = stack[stack.length - 1]; } continue; }
      const a = e.a;
      if (e.tag === 'g') {
        const m = /translate\(\s*(-?[\d.]+)[ ,]+(-?[\d.]+)\s*\)/.exec(a.transform || '');
        const t = m ? [tx + Number(m[1]), ty + Number(m[2])] : [tx, ty];
        if (!e.self) { stack.push(t); [tx, ty] = t; }
        continue;
      }
      if (e.tag === 'text') {
        let str = '';
        for (let j = i + 1; j < els.length && !(els[j].close && els[j].tag === 'text'); j++) if (els[j].text !== undefined) str += els[j].text;
        const size = Number(a['font-size'] || 13);
        const o = { size: size * S, bold: a['font-weight'] === 'bold', italic: a['font-style'] === 'italic', anchor: a['text-anchor'] };
        paint(img, textPolys(str, (Number(a.x) + tx) * S, (Number(a.y) + ty) * S, o), color(a.fill || '#000'), Number(a.opacity || 1));
        continue;
      }
      let subs = null;
      const N = (k) => Number(a[k] || 0);
      if (e.tag === 'rect') subs = N('rx') > 0 ? roundRect(N('x'), N('y'), N('width'), N('height'), N('rx')) : [{ pts: [[N('x'), N('y')], [N('x') + N('width'), N('y')], [N('x') + N('width'), N('y') + N('height')], [N('x'), N('y') + N('height')]], closed: true }];
      else if (e.tag === 'ellipse') subs = ellipseOf(N('cx'), N('cy'), N('rx'), N('ry'));
      else if (e.tag === 'circle') subs = ellipseOf(N('cx'), N('cy'), N('r'), N('r'));
      else if (e.tag === 'polygon') subs = [{ pts: pointsOf(a.points), closed: true }];
      else if (e.tag === 'polyline') subs = [{ pts: pointsOf(a.points), closed: false }];
      else if (e.tag === 'line') subs = [{ pts: [[N('x1'), N('y1')], [N('x2'), N('y2')]], closed: false }];
      else if (e.tag === 'path') subs = pathOf(a.d || '');
      if (!subs) continue;
      subs = subs.map((s) => ({ pts: T(s.pts), closed: s.closed }));
      const op = Number(a.opacity || 1);
      const fill = a.fill === undefined ? '#000' : a.fill;
      if (e.tag !== 'line') paint(img, subs.map((s) => s.pts), color(fill), op); // as in SVG: filled black unless fill="none"
      if (a.stroke && a.stroke !== 'none') {
        const dash = a['stroke-dasharray'] ? a['stroke-dasharray'].split(/[\s,]+/).map((v) => Number(v) * S) : null;
        paint(img, strokePolys(subs, Number(a['stroke-width'] || 1) * S, dash), color(a.stroke), op);
      }
    }
    return img;
  }

  // the letters of a line of text as a path (SVG "d"), for --text-curves
  function textPath(str, x, y, o) {
    const r = (v) => Math.round(v * 100) / 100;
    return textPolys(str, x, y, o).map((p) => 'M' + p.map(([a, b]) => `${r(a)},${r(b)}`).join('L') + 'Z').join('');
  }

  // the SVG with every text drawn as curves (the letters of the font inside Wombat), for --text-curves
  function textToCurves(svg) {
    return svg.replace(/<text ([^>]*)>([^<]*)<\/text>/g, (all, attrs, body) => {
      const a = {};
      attrs.replace(/([\w:-]+)="([^"]*)"/g, (_, k, v) => { a[k] = v; return ''; });
      const o = { size: Number(a['font-size'] || 13), bold: a['font-weight'] === 'bold', italic: a['font-style'] === 'italic', anchor: a['text-anchor'] };
      const d = textPath(unesc(body), Number(a.x), Number(a.y), o);
      return d ? `<path d="${d}" fill="${a.fill || '#000'}"${a.opacity ? ` opacity="${a.opacity}"` : ''}/>` : '';
    });
  }

  W.raster = raster;
  W.textToCurves = textToCurves;
  W.toPNG = (svg, opt) => { const img = raster(svg, opt); return W.png.encode(img.w, img.h, img.rgb); };
  W.textPath = textPath;
})(globalThis.Wombat = globalThis.Wombat || {});
