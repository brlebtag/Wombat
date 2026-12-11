/* Wombat — the shapes of a flowchart (diagram flowchart, js/flow/flowchart.js), from ISO 5807: data (a
   parallelogram), documents, manual input and operation, display, predefined process, delay, the stores of data,
   the limits of a loop, the off-page connector, merge and the junctions, parallel mode, and the comment. They are
   shapes of diagram free too (shape=parallelogram…). Each has its size for a text, its drawing and its inside. */
(function (W) {
  'use strict';
  const { f1, quarter } = W.draw;
  const st = (p) => `fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.line}"`;
  const line = (p) => `fill="none" stroke="${p.stroke}" stroke-width="${p.line}"`;
  const poly = (pts, p) => `<polygon points="${pts.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ')}" ${st(p)}/>`;
  // inside a convex polygon (the points go around clockwise on the screen)
  const inPoly = (pts) => (x, y) => pts.every((a, i) => { const b = pts[(i + 1) % pts.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= -0.01; });
  const inEllipse = (b) => (x, y) => ((x - b.x - b.w / 2) / (b.w / 2)) ** 2 + ((y - b.y - b.h / 2) / (b.h / 2)) ** 2 <= 1;
  const SL = 12; // the slant of a parallelogram or a trapezoid, the cut of a corner
  const para = (b) => [[b.x + SL, b.y], [b.x + b.w, b.y], [b.x + b.w - SL, b.y + b.h], [b.x, b.y + b.h]];
  const trap = (b) => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w - SL, b.y + b.h], [b.x + SL, b.y + b.h]];
  const slant = (b) => [[b.x, b.y + 10], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
  const loopTop = (b) => [[b.x + 10, b.y], [b.x + b.w - 10, b.y], [b.x + b.w, b.y + 10], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y + 10]];
  const loopBottom = (b) => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h - 10], [b.x + b.w - 10, b.y + b.h], [b.x + 10, b.y + b.h], [b.x, b.y + b.h - 10]];
  const offpage = (b) => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h - 12], [b.x + b.w / 2, b.y + b.h], [b.x, b.y + b.h - 12]];
  const tri = (b) => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w / 2, b.y + b.h]];
  const polyShape = (size, pts, dy) => ({ size, dy, draw: (b, p) => poly(pts(b), p), inside: (b, x, y) => inPoly(pts(b))(x, y) });
  const ring = (mark) => ({
    size: () => [26, 26], min: 26, ownText: true,
    draw: (b, p) => {
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = b.w / 2, k = mark === 'x' ? r * 0.7071 : r;
      const m = mark === 'x' ? `M${f1(cx - k)},${f1(cy - k)} L${f1(cx + k)},${f1(cy + k)} M${f1(cx + k)},${f1(cy - k)} L${f1(cx - k)},${f1(cy + k)}` : `M${f1(cx - k)},${f1(cy)} H${f1(cx + k)} M${f1(cx)},${f1(cy - k)} V${f1(cy + k)}`;
      return `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(r)}" ry="${f1(r)}" ${st(p)}/><path d="${m}" ${line(p)}/>`;
    },
    inside: (b, x, y) => inEllipse(b)(x, y),
  });

  Object.assign(W.shapes, {
    // data, input and output
    parallelogram: polyShape((tw, th) => [tw + 24 + 2 * SL, th + 18], para),
    // a stack of documents: two edges behind the front page
    documents: {
      size: (tw, th) => [tw + 32, th + 34], dy: -2,
      draw: (b, p) => {
        const { x, y, w, h } = b, page = (dx, dy) => `M${f1(x + dx)},${f1(y + dy)} H${f1(x + w - 8 + dx)} V${f1(y + h - 14 + dy)} C${f1(x + (w - 8) * 0.7 + dx)},${f1(y + h - 24 + dy)} ${f1(x + (w - 8) * 0.3 + dx)},${f1(y + h - 4 + dy)} ${f1(x + dx)},${f1(y + h - 14 + dy)} Z`;
        return `<path d="${page(8, 0)}" ${st(p)}/><path d="${page(4, 4)}" ${st(p)}/><path d="${page(0, 8)}" ${st(p)}/>`;
      },
      inside: (b, x, y) => x <= b.x + b.w && y >= b.y && y <= b.y + b.h - 6,
    },
    // manual input: the top slants up to the right, like a keyboard
    slanted: polyShape((tw, th) => [tw + 24, th + 28], slant, 4),
    // manual operation: a trapezoid, narrower at the bottom
    trapezoid: polyShape((tw, th) => [tw + 24 + 2 * SL, th + 18], trap),
    // display: pointed on the left, round on the right
    display: {
      size: (tw, th) => [tw + 48, th + 20],
      draw: (b, p) => {
        const { x, y, w, h } = b, cy = y + h / 2, r = Math.min(16, w / 4), R = x + w;
        return `<path d="M${f1(x)},${f1(cy)} L${f1(x + 16)},${f1(y)} H${f1(R - r)} ${quarter(R - r, y, R, cy, R, y)} ${quarter(R, cy, R - r, y + h, R, y + h)} H${f1(x + 16)} Z" ${st(p)}/>`;
      },
      inside: (b, x, y) => { const cy = b.y + b.h / 2, v = Math.abs(y - cy) / (b.h / 2), r = Math.min(16, b.w / 4); return v <= 1 && x >= b.x + 16 * v && x <= b.x + b.w - r + r * Math.sqrt(Math.max(0, 1 - v * v)); },
    },
    // predefined process: a rectangle with a second line inside each side
    subroutine: {
      size: (tw, th) => [tw + 44, th + 18],
      draw: (b, p) => `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" ${st(p)}/><path d="M${f1(b.x + 9)},${f1(b.y)} V${f1(b.y + b.h)} M${f1(b.x + b.w - 9)},${f1(b.y)} V${f1(b.y + b.h)}" ${line(p)}/>`,
    },
    // delay: a D
    delay: {
      size: (tw, th) => [tw + 40, th + 18],
      draw: (b, p) => {
        const { x, y, w, h } = b, cy = y + h / 2, r = Math.min(h / 2, w / 2), R = x + w;
        return `<path d="M${f1(x)},${f1(y)} H${f1(R - r)} ${quarter(R - r, y, R, cy, R, y)} ${quarter(R, cy, R - r, y + h, R, y + h)} H${f1(x)} Z" ${st(p)}/>`;
      },
      inside: (b, x, y) => { const r = Math.min(b.h / 2, b.w / 2), v = (y - b.y - b.h / 2) / (b.h / 2); return Math.abs(v) <= 1 && x >= b.x && x <= b.x + b.w - r + r * Math.sqrt(Math.max(0, 1 - v * v)); },
    },
    // stored data: round on the left, hollow on the right
    stored: {
      size: (tw, th) => [tw + 40, th + 18],
      draw: (b, p) => {
        const { x, y, w, h } = b, cy = y + h / 2, k = 12, R = x + w;
        return `<path d="M${f1(x + k)},${f1(y)} H${f1(R)} ${quarter(R, y, R - k, cy, R - k, y)} ${quarter(R - k, cy, R, y + h, R - k, y + h)} H${f1(x + k)} ${quarter(x + k, y + h, x, cy, x, y + h)} ${quarter(x, cy, x + k, y, x, y)} Z" ${st(p)}/>`;
      },
      inside: (b, x, y) => { const v = (y - b.y - b.h / 2) / (b.h / 2), c = 12 * Math.sqrt(Math.max(0, 1 - v * v)); return Math.abs(v) <= 1 && x >= b.x + 12 - c && x <= b.x + b.w - c; },
    },
    // internal storage: a rectangle with a line along its top and its left side
    internal: {
      size: (tw, th) => [tw + 34, th + 28], dy: 5,
      draw: (b, p) => `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" ${st(p)}/><path d="M${f1(b.x)},${f1(b.y + 10)} H${f1(b.x + b.w)} M${f1(b.x + 10)},${f1(b.y)} V${f1(b.y + b.h)}" ${line(p)}/>`,
    },
    // direct access storage: a cylinder lying on its side
    drum: {
      size: (tw, th) => [tw + 46, th + 18],
      draw: (b, p) => {
        const { x, y, w, h } = b, cy = y + h / 2, r = 9, R = x + w, B = y + h;
        return `<path d="M${f1(x + r)},${f1(y)} H${f1(R - r)} ${quarter(R - r, y, R, cy, R, y)} ${quarter(R, cy, R - r, B, R, B)} H${f1(x + r)} ${quarter(x + r, B, x, cy, x, B)} ${quarter(x, cy, x + r, y, x, y)} Z" ${st(p)}/>` +
          `<path d="M${f1(R - r)},${f1(y)} ${quarter(R - r, y, R - 2 * r, cy, R - 2 * r, y)} ${quarter(R - 2 * r, cy, R - r, B, R - 2 * r, B)}" ${line(p)}/>`;
      },
      inside: (b, x, y) => { const v = (y - b.y - b.h / 2) / (b.h / 2), c = 9 * Math.sqrt(Math.max(0, 1 - v * v)); return Math.abs(v) <= 1 && x >= b.x + 9 - c && x <= b.x + b.w - 9 + c; },
    },
    // the limits of a loop: the top corners cut (its start), the bottom ones (its end)
    loopstart: polyShape((tw, th) => [tw + 32, th + 20], loopTop, 2),
    loopend: polyShape((tw, th) => [tw + 32, th + 20], loopBottom, -2),
    // the off-page connector: a pentagon pointing down
    offpage: Object.assign(polyShape((tw, th) => [Math.max(tw + 24, 40), th + 26], offpage, -5), { min: 40 }),
    // merge: a triangle pointing down
    triangle: Object.assign(polyShape((tw, th) => [Math.max(tw + 48, 40), th + 22], tri, -6), { min: 40 }),
    // the junctions: or (a circle with a plus), summing (a circle with an X)
    orjunction: ring('+'),
    sumjunction: ring('x'),
    // parallel mode: two lines across, the flows leaving from the lower one
    parallel: {
      size: (tw) => [Math.max(tw + 24, 90), 10], min: 90, ownText: true,
      draw: (b, p) => `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" fill="${p.fill}" stroke="none"/><path d="M${f1(b.x)},${f1(b.y)} H${f1(b.x + b.w)} M${f1(b.x)},${f1(b.y + b.h)} H${f1(b.x + b.w)}" ${line(p)}/>`,
    },
    // a comment: an open bracket on the left, joined by a dashed line
    bracket: {
      size: (tw, th) => [tw + 24, th + 16], fill: 'none',
      draw: (b, p) => `<path d="M${f1(b.x + 10)},${f1(b.y)} H${f1(b.x)} V${f1(b.y + b.h)} H${f1(b.x + 10)}" ${line(p)}/>`,
    },
  });
  // the names a free diagram accepts too
  W.FLOW_SHAPES = ['parallelogram', 'documents', 'slanted', 'trapezoid', 'display', 'subroutine', 'delay', 'stored', 'internal', 'drum', 'loopstart', 'loopend', 'offpage', 'triangle', 'orjunction', 'sumjunction', 'parallel', 'bracket'];
})(globalThis.Wombat = globalThis.Wombat || {});
