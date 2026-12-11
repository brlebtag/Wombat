/* Wombat — the shapes of BPMN 2.0 (diagram bpmn, js/bpmn/bpmn.js): the events (a circle: thin to start, double in
   the middle, thick to end, with the sign of what they wait for or send), the tasks (a rounded box, the sign of
   their kind at the top left, the marks of a loop or a sub-process at the bottom), the gateways (a diamond with
   its mark), the data objects and stores; the pools and lanes (bands with their name in a strip at the left) and
   the groups (a dashed rounded box). The text of an event, a gateway or data is under the shape. */
(function (W) {
  'use strict';
  const T = W.text, D = W.draw;
  const { f1, text, quarter } = D;
  const SMALL = 12, LABEL_GAP = 4;
  const st = (p, extra = '') => `fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.line}"${extra}`;
  const line = (p, w) => `fill="none" stroke="${p.stroke}" stroke-width="${w || p.line}"`;
  const ellipse = (cx, cy, r, attrs) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(r)}" ry="${f1(r)}" ${attrs}/>`;
  const lc = (s) => String(s).toLowerCase();
  // the points of a circle, written out: Math.cos and Math.sin may round differently from one browser to another
  const H3 = 0.8660254037844386, H2 = 0.7071067811865476;
  const CLOCK = [[1, 0], [H3, 0.5], [0.5, H3], [0, 1], [-0.5, H3], [-H3, 0.5], [-1, 0], [-H3, -0.5], [-0.5, -H3], [0, -1], [0.5, -H3], [H3, -0.5]];
  const EIGHT = [[1, 0], [H2, H2], [0, 1], [-H2, H2], [-1, 0], [-H2, -H2], [0, -1], [H2, -H2]];
  const FIVE = [[0, -1], [0.9510565162951535, -0.3090169943749474], [0.5877852522924731, 0.8090169943749475], [-0.5877852522924731, 0.8090169943749475], [-0.9510565162951535, -0.3090169943749474]];

  // the text under a shape: its lines, the size of the block
  const under = (n) => {
    if (!n.label) return { lines: [], w: 0, h: 0 };
    const lines = String(n.label).split('\n');
    const o = { size: SMALL };
    return { lines, w: Math.ceil(Math.max(...lines.map((l) => T.width(l, o)))), h: lines.length * T.lineHeight(SMALL) };
  };
  // a shape of size s with its text under it: the box keeps the shape in its middle, so the lines meet the shape
  // when the flow goes down, the lines come in from above and leave below: the text goes at the right side
  const side = (n) => n.layoutDir === 'down' || n.layoutDir === 'up';
  const withText = (s, left) => (n) => {
    const L = under(n);
    // a gateway: the name under it, to the left, out of the way of the line that leaves its bottom corner
    if (left && L.h && !side(n)) return { w: Math.max(s.w, 2 * (L.w + 8)), h: s.h + 2 * (L.h + LABEL_GAP), lines: L.lines, sw: s.w, sh: s.h, left: true };
    if (!L.h) return { w: s.w, h: s.h, lines: [], sw: s.w, sh: s.h };
    if (side(n)) return { w: s.w + 2 * (L.w + LABEL_GAP), h: Math.max(s.h, L.h), lines: L.lines, sw: s.w, sh: s.h, side: true };
    return { w: Math.max(s.w, L.w), h: s.h + 2 * (L.h + LABEL_GAP), lines: L.lines, sw: s.w, sh: s.h };
  };
  const textUnder = (n, b, p) => {
    if (!n.box.lines.length) return '';
    const L = T.lineHeight(SMALL);
    if (n.box.side) {
      // a boundary event: above the right of its circle, out of the way of the line that leaves it
      const x = b.x + b.w / 2 + n.box.sw / 2 + LABEL_GAP, top = n.onBorderOf || (n.bpmn && n.bpmn.openTask) ? b.y + b.h / 2 - n.box.sh / 2 - n.box.lines.length * L + 4 : b.y + b.h / 2 - (n.box.lines.length * L) / 2;
      return n.box.lines.map((l, i) => text(x, top + SMALL * 0.95 + i * L, l, { size: SMALL, anchor: 'start', fill: p.text })).join('');
    }
    // an event on the right border of a sub-process drawn open: at its left, inside the sub-process, where no line goes
    if (n.bpmn && n.bpmn.openTask && !n.box.side) {
      const x = b.x + b.w / 2 - n.box.sw / 2 - LABEL_GAP, top = b.y + b.h / 2 - (n.box.lines.length * L) / 2;
      return n.box.lines.map((l, i) => text(x, top + SMALL * 0.95 + i * L, l, { size: SMALL, anchor: 'end', fill: p.text })).join('');
    }
    const cy = b.y + b.h / 2 + n.box.sh / 2 + LABEL_GAP;
    const x = n.box.left ? b.x + b.w / 2 - 8 : b.x + b.w / 2;
    return n.box.lines.map((l, i) => text(x, cy + SMALL * 0.95 + i * L, l, { size: SMALL, anchor: n.box.left ? 'end' : 'middle', fill: p.text })).join('');
  };

  // ---- the signs inside an event (cx, cy: the middle; r: the radius of the event; dark: thrown, so filled) ----
  function sign(kind, cx, cy, r, p, dark) {
    const fill = dark ? p.stroke : p.fill;
    const s = r * 0.55;
    switch (kind) {
      case 'message': {
        const w = s * 1.5, h = s * 1.05, x = cx - w / 2, y = cy - h / 2;
        return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}" stroke="${p.stroke}" stroke-width="1"/>` +
          `<path d="M${f1(x)},${f1(y)} L${f1(cx)},${f1(y + h * 0.55)} L${f1(x + w)},${f1(y)}" fill="none" stroke="${dark ? p.fill : p.stroke}" stroke-width="1"/>`;
      }
      case 'timer': {
        let s2 = ellipse(cx, cy, s * 1.05, `fill="${p.fill}" stroke="${p.stroke}" stroke-width="1"`);
        for (const [c, si] of CLOCK) { s2 += `<path d="M${f1(cx + c * s * 0.8)},${f1(cy + si * s * 0.8)} L${f1(cx + c * s * 1.0)},${f1(cy + si * s * 1.0)}" ${line(p, 0.8)}/>`; }
        return s2 + `<path d="M${f1(cx)},${f1(cy)} L${f1(cx)},${f1(cy - s * 0.7)} M${f1(cx)},${f1(cy)} L${f1(cx + s * 0.5)},${f1(cy + s * 0.15)}" ${line(p, 1)}/>`;
      }
      case 'signal': return `<polygon points="${f1(cx)},${f1(cy - s)} ${f1(cx + s * 0.95)},${f1(cy + s * 0.65)} ${f1(cx - s * 0.95)},${f1(cy + s * 0.65)}" fill="${fill}" stroke="${p.stroke}" stroke-width="1"/>`;
      case 'conditional': {
        const w = s * 1.3, h = s * 1.6, x = cx - w / 2, y = cy - h / 2;
        let s2 = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${p.fill}" stroke="${p.stroke}" stroke-width="1"/>`;
        for (let k = 1; k <= 4; k++) s2 += `<path d="M${f1(x + 2)},${f1(y + (h * k) / 5)} H${f1(x + w - 2)}" ${line(p, 0.8)}/>`;
        return s2;
      }
      case 'error': return `<polygon points="${f1(cx - s * 0.8)},${f1(cy + s * 0.8)} ${f1(cx - s * 0.35)},${f1(cy - s * 0.7)} ${f1(cx + s * 0.15)},${f1(cy + s * 0.1)} ${f1(cx + s * 0.8)},${f1(cy - s * 0.8)} ${f1(cx + s * 0.35)},${f1(cy + s * 0.7)} ${f1(cx - s * 0.15)},${f1(cy - s * 0.1)}" fill="${fill}" stroke="${p.stroke}" stroke-width="1"/>`;
      case 'escalation': return `<polygon points="${f1(cx)},${f1(cy - s)} ${f1(cx + s * 0.7)},${f1(cy + s * 0.8)} ${f1(cx)},${f1(cy + s * 0.1)} ${f1(cx - s * 0.7)},${f1(cy + s * 0.8)}" fill="${fill}" stroke="${p.stroke}" stroke-width="1"/>`;
      case 'compensation': return `<polygon points="${f1(cx - s)},${f1(cy)} ${f1(cx)},${f1(cy - s * 0.6)} ${f1(cx)},${f1(cy + s * 0.6)}" fill="${fill}" stroke="${p.stroke}" stroke-width="1"/><polygon points="${f1(cx)},${f1(cy)} ${f1(cx + s)},${f1(cy - s * 0.6)} ${f1(cx + s)},${f1(cy + s * 0.6)}" fill="${fill}" stroke="${p.stroke}" stroke-width="1"/>`;
      case 'terminate': return ellipse(cx, cy, r * 0.6, `fill="${p.stroke}" stroke="none"`);
      case 'link': return `<polygon points="${f1(cx - s)},${f1(cy - s * 0.35)} ${f1(cx + s * 0.2)},${f1(cy - s * 0.35)} ${f1(cx + s * 0.2)},${f1(cy - s * 0.8)} ${f1(cx + s)},${f1(cy)} ${f1(cx + s * 0.2)},${f1(cy + s * 0.8)} ${f1(cx + s * 0.2)},${f1(cy + s * 0.35)} ${f1(cx - s)},${f1(cy + s * 0.35)}" fill="${fill}" stroke="${p.stroke}" stroke-width="1"/>`;
    }
    return '';
  }

  const R = 18; // the radius of an event
  W.shapes.bpmnEvent = {
    box: withText({ w: 2 * R, h: 2 * R }),
    render(n, b, p) {
      const e = n.bpmn, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      const dash = e.position === 'boundary' && e.interrupting === false ? ' stroke-dasharray="5 3"' : '';
      let s;
      if (e.position === 'end') s = ellipse(cx, cy, R, `fill="${p.fill}" stroke="${p.stroke}" stroke-width="3.2"`);
      else if (e.position === 'start') s = ellipse(cx, cy, R, `fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.line}"${dash}`);
      else s = ellipse(cx, cy, R, `fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.line}"${dash}`) + ellipse(cx, cy, R - 3.5, `fill="none" stroke="${p.stroke}" stroke-width="${p.line}"${dash}`);
      return s + sign(e.sign, cx, cy, R, p, e.position === 'end' || e.throw) + textUnder(n, b, p);
    },
    inside: (b, x, y) => (x - b.x - b.w / 2) ** 2 + (y - b.y - b.h / 2) ** 2 <= R * R,
    solid: (n, b) => W.draw.oval({ x: b.x + b.w / 2 - R, y: b.y + b.h / 2 - R, w: 2 * R, h: 2 * R }),
  };

  // ---- a gateway: a diamond and its mark ----
  const G = 25;
  W.shapes.bpmnGateway = {
    box: withText({ w: 2 * G, h: 2 * G }, true),
    render(n, b, p) {
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, k = n.bpmn.kind;
      let s = `<polygon points="${f1(cx)},${f1(cy - G)} ${f1(cx + G)},${f1(cy)} ${f1(cx)},${f1(cy + G)} ${f1(cx - G)},${f1(cy)}" ${st(p)}/>`;
      const m = 10;
      if (k === 'exclusive') s += `<path d="M${f1(cx - m * 0.75)},${f1(cy - m * 0.75)} L${f1(cx + m * 0.75)},${f1(cy + m * 0.75)} M${f1(cx + m * 0.75)},${f1(cy - m * 0.75)} L${f1(cx - m * 0.75)},${f1(cy + m * 0.75)}" ${line(p, 3.5)}/>`;
      else if (k === 'parallel') s += `<path d="M${f1(cx - m)},${f1(cy)} H${f1(cx + m)} M${f1(cx)},${f1(cy - m)} V${f1(cy + m)}" ${line(p, 3.5)}/>`;
      else if (k === 'inclusive') s += ellipse(cx, cy, m, line(p, 2.6));
      else if (k === 'complex') s += `<path d="M${f1(cx - m)},${f1(cy)} H${f1(cx + m)} M${f1(cx)},${f1(cy - m)} V${f1(cy + m)} M${f1(cx - m * 0.7)},${f1(cy - m * 0.7)} L${f1(cx + m * 0.7)},${f1(cy + m * 0.7)} M${f1(cx + m * 0.7)},${f1(cy - m * 0.7)} L${f1(cx - m * 0.7)},${f1(cy + m * 0.7)}" ${line(p, 3)}/>`;
      else if (k === 'event-based') {
        s += ellipse(cx, cy, 12, line(p, 1)) + ellipse(cx, cy, 9.5, line(p, 1));
        const P = FIVE.map(([c, si]) => `${f1(cx + c * 6)},${f1(cy + si * 6)}`);
        s += `<polygon points="${P.join(' ')}" fill="none" stroke="${p.stroke}" stroke-width="1"/>`;
      }
      return s + textUnder(n, b, p);
    },
    inside: (b, x, y) => Math.abs(x - b.x - b.w / 2) / G + Math.abs(y - b.y - b.h / 2) / G <= 1,
    solid: (n, b) => [{ x: b.x + b.w / 2 - G, y: b.y + b.h / 2 - G, w: 2 * G, h: 2 * G }],
  };

  // ---- a task, a sub-process, a call activity ----
  const NAME = 13;
  W.shapes.bpmnTask = {
    box(n) {
      const lines = String(n.label).split('\n');
      const o = { size: NAME };
      const tw = Math.max(...lines.map((l) => T.width(l, o))), th = lines.length * T.lineHeight(NAME);
      const top = n.bpmn.type ? 18 : 0, bottom = n.bpmn.marks.length ? 16 : 0;
      return { w: Math.max(100, Math.ceil(tw + 28)), h: Math.max(60, Math.ceil(th + 22 + Math.max(top, bottom) * 2)), lines };
    },
    render(n, b, p) {
      const t = n.bpmn;
      let s = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="10" ${st(p, '')}${t.call ? ' stroke-width="3.5"' : ''}/>`.replace(/stroke-width="[^"]*" stroke-width="3.5"/, 'stroke-width="3.5"');
      s += D.label(n.box.lines, b.x + b.w / 2, b.y + b.h / 2, Object.assign({}, p, { size: NAME }));
      if (t.type) s += taskSign(t.type, b.x + 8, b.y + 7, p);
      // the marks at the bottom, side by side: the loop, many, the + of a sub-process
      const marks = t.marks, w = 14, gap = 4;
      let x = b.x + b.w / 2 - (marks.length * w + (marks.length - 1) * gap) / 2;
      const y = b.y + b.h - 18;
      for (const m of marks) { s += mark(m, x, y, w, p); x += w + gap; }
      return s;
    },
  };
  function mark(m, x, y, w, p) {
    if (m === 'subprocess') return `<rect x="${f1(x)}" y="${f1(y)}" width="${w}" height="${w}" fill="none" stroke="${p.stroke}" stroke-width="1"/><path d="M${f1(x + 3)},${f1(y + w / 2)} H${f1(x + w - 3)} M${f1(x + w / 2)},${f1(y + 3)} V${f1(y + w - 3)}" ${line(p, 1.2)}/>`;
    if (m === 'multi') return `<path d="M${f1(x + 3)},${f1(y + 1)} V${f1(y + w - 1)} M${f1(x + 7)},${f1(y + 1)} V${f1(y + w - 1)} M${f1(x + 11)},${f1(y + 1)} V${f1(y + w - 1)}" ${line(p, 1.6)}/>`;
    if (m === 'sequential') return `<path d="M${f1(x + 1)},${f1(y + 3)} H${f1(x + w - 1)} M${f1(x + 1)},${f1(y + 7)} H${f1(x + w - 1)} M${f1(x + 1)},${f1(y + 11)} H${f1(x + w - 1)}" ${line(p, 1.6)}/>`;
    if (m === 'loop') {
      const cx = x + w / 2, cy = y + w / 2, r = 5.5;
      // three quarters of a circle and the head of an arrow, with curves (no arcs: see js/render/shapes.js)
      return `<path d="M${f1(cx - r)},${f1(cy)} ${quarter(cx - r, cy, cx, cy - r, cx - r, cy - r)} ${quarter(cx, cy - r, cx + r, cy, cx + r, cy - r)} ${quarter(cx + r, cy, cx, cy + r, cx + r, cy + r)}" ${line(p, 1.2)}/><path d="M${f1(cx - 3.5)},${f1(cy + r - 2.5)} L${f1(cx)},${f1(cy + r)} L${f1(cx - 3)},${f1(cy + r + 3)}" ${line(p, 1.2)}/>`;
    }
    return '';
  }
  // the sign of the kind of a task, at its top left
  function taskSign(k, x, y, p) {
    const sw = `stroke="${p.stroke}" stroke-width="1"`;
    switch (k) {
      case 'user': return `${ellipse(x + 7, y + 4, 3.5, `fill="${p.fill}" ${sw}`)}<path d="M${f1(x + 1)},${f1(y + 15)} C${f1(x + 1)},${f1(y + 8)} ${f1(x + 13)},${f1(y + 8)} ${f1(x + 13)},${f1(y + 15)} Z" fill="${p.fill}" ${sw}/>`;
      case 'service': {
        let s = '';
        for (const [c, si] of EIGHT) s += `<path d="M${f1(x + 7 + c * 4)},${f1(y + 7 + si * 4)} L${f1(x + 7 + c * 7)},${f1(y + 7 + si * 7)}" fill="none" stroke="${p.stroke}" stroke-width="2"/>`;
        return s + ellipse(x + 7, y + 7, 4.5, `fill="${p.fill}" ${sw}`) + ellipse(x + 7, y + 7, 1.8, `fill="none" ${sw}`);
      }
      case 'manual': return `<path d="M${f1(x)},${f1(y + 6)} H${f1(x + 12)} M${f1(x + 2)},${f1(y + 9)} H${f1(x + 13)} M${f1(x + 2)},${f1(y + 12)} H${f1(x + 11)} M${f1(x)},${f1(y + 6)} V${f1(y + 15)} H${f1(x + 10)}" fill="none" ${sw}/>`;
      case 'script': return `<path d="M${f1(x + 3)},${f1(y)} H${f1(x + 13)} C${f1(x + 9)},${f1(y + 4)} ${f1(x + 15)},${f1(y + 10)} ${f1(x + 11)},${f1(y + 15)} H${f1(x + 1)} C${f1(x + 5)},${f1(y + 10)} ${f1(x - 1)},${f1(y + 4)} ${f1(x + 3)},${f1(y)} Z M${f1(x + 4)},${f1(y + 4)} H${f1(x + 10)} M${f1(x + 5)},${f1(y + 7.5)} H${f1(x + 11)} M${f1(x + 4)},${f1(y + 11)} H${f1(x + 10)}" fill="${p.fill}" ${sw}/>`;
      case 'send': case 'receive': {
        const dark = k === 'send';
        return `<rect x="${f1(x)}" y="${f1(y + 2)}" width="15" height="10" fill="${dark ? p.stroke : p.fill}" ${sw}/><path d="M${f1(x)},${f1(y + 2)} L${f1(x + 7.5)},${f1(y + 8)} L${f1(x + 15)},${f1(y + 2)}" fill="none" stroke="${dark ? p.fill : p.stroke}" stroke-width="1"/>`;
      }
      case 'rule': return `<rect x="${f1(x)}" y="${f1(y + 1)}" width="15" height="12" fill="${p.fill}" ${sw}/><path d="M${f1(x)},${f1(y + 5)} H${f1(x + 15)} M${f1(x)},${f1(y + 9)} H${f1(x + 15)} M${f1(x + 5)},${f1(y + 5)} V${f1(y + 13)}" fill="none" ${sw}/><rect x="${f1(x)}" y="${f1(y + 1)}" width="15" height="4" fill="${p.stroke}" opacity="0.35"/>`;
    }
    return '';
  }

  // ---- data: a page with a folded corner (the marks of a collection, an input, an output); a store: a cylinder ----
  W.shapes.bpmnData = {
    box: withText({ w: 36, h: 46 }),
    render(n, b, p) {
      const w = 36, h = 46, x = b.x + b.w / 2 - w / 2, y = b.y + b.h / 2 - h / 2, k = 10, d = n.bpmn;
      let s = `<path d="M${f1(x)},${f1(y)} H${f1(x + w - k)} L${f1(x + w)},${f1(y + k)} V${f1(y + h)} H${f1(x)} Z" ${st(p)}/><path d="M${f1(x + w - k)},${f1(y)} V${f1(y + k)} H${f1(x + w)}" ${line(p, 1)}/>`;
      if (d.collection) s += `<path d="M${f1(x + w / 2 - 6)},${f1(y + h - 12)} V${f1(y + h - 3)} M${f1(x + w / 2)},${f1(y + h - 12)} V${f1(y + h - 3)} M${f1(x + w / 2 + 6)},${f1(y + h - 12)} V${f1(y + h - 3)}" ${line(p, 1.8)}/>`;
      if (d.io) s += `<polygon points="${f1(x + 4)},${f1(y + 7)} ${f1(x + 10)},${f1(y + 7)} ${f1(x + 10)},${f1(y + 4)} ${f1(x + 16)},${f1(y + 10)} ${f1(x + 10)},${f1(y + 16)} ${f1(x + 10)},${f1(y + 13)} ${f1(x + 4)},${f1(y + 13)}" fill="${d.io === 'output' ? p.stroke : p.fill}" stroke="${p.stroke}" stroke-width="1"/>`;
      return s + textUnder(n, b, p);
    },
    inside: (b, x, y) => Math.abs(x - b.x - b.w / 2) <= 18 && Math.abs(y - b.y - b.h / 2) <= 23,
    solid: (n, b) => [{ x: b.x + b.w / 2 - 18, y: b.y + b.h / 2 - 23, w: 36, h: 46 }],
  };
  W.shapes.bpmnStore = {
    box: withText({ w: 50, h: 44 }),
    render(n, b, p) {
      const w = 50, h = 44, x = b.x + b.w / 2 - w / 2, y = b.y + b.h / 2 - h / 2, r = 7, cx = x + w / 2, B = y + h;
      let s = `<path d="M${f1(x)},${f1(y + r)} ${quarter(x, y + r, cx, y, x, y)} ${quarter(cx, y, x + w, y + r, x + w, y)} V${f1(B - r)} ${quarter(x + w, B - r, cx, B, x + w, B)} ${quarter(cx, B, x, B - r, x, B)} Z" ${st(p)}/>`;
      for (const dy of [r, r + 5, r + 10]) s += `<path d="M${f1(x)},${f1(y + dy)} ${quarter(x, y + dy, cx, y + dy + r, x, y + dy + r)} ${quarter(cx, y + dy + r, x + w, y + dy, x + w, y + dy + r)}" ${line(p, 1)}/>`;
      return s + textUnder(n, b, p);
    },
    inside: (b, x, y) => Math.abs(x - b.x - b.w / 2) <= 25 && Math.abs(y - b.y - b.h / 2) <= 22,
    solid: (n, b) => [{ x: b.x + b.w / 2 - 25, y: b.y + b.h / 2 - 22, w: 50, h: 44 }],
  };
  // the place of a pool drawn closed (a black box): nothing, only room
  W.shapes.bpmnBlank = { box: () => ({ w: 160, h: 24, lines: [] }), render: () => '', solid: () => [] };

  // ---- pools and lanes: a band, its name in a strip at the left (at the top, when the flow goes down) ----
  const across = (g) => g.layoutDir !== 'down' && g.layoutDir !== 'up';
  const lookOf = (g) => D.paint(g.look, { fill: 'none', stroke: D.COLORS.ink });
  const headOf = (g) => {
    const p = lookOf(g), lines = String(g.label).split('\n');
    const o = { size: p.size, bold: g.bpmnKind === 'pool' };
    return { lines, w: Math.ceil(Math.max(...lines.map((l) => T.width(l, o)))), h: lines.length * T.lineHeight(p.size), o };
  };
  const band = {
    pad(g) {
      const sizes = (g.bpmn.siblings || [g]).map(headOf);
      g.head = across(g) ? Math.max(...sizes.map((x) => x.w)) + 16 : Math.max(...sizes.map((x) => x.h)) + 12;
      const inner = g.bpmn.hasLanes ? 0 : 14;
      return across(g) ? { top: inner, bottom: inner, left: g.head + (g.bpmn.hasLanes ? 0 : 14), right: inner } : { top: g.head + (g.bpmn.hasLanes ? 0 : 14), bottom: inner, left: inner, right: inner };
    },
    minW: (g) => (across(g) ? g.head + 60 : headOf(g).w + 28),
    draw(g, b) {
      const p = lookOf(g), H = headOf(g);
      const fill = g.look && g.look.fill ? g.look.fill : '#ffffff';
      let s = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" fill="${fill}" stroke="${p.stroke}" stroke-width="${g.look && g.look.line ? g.look.line : g.bpmnKind === 'pool' ? 1.6 : 1}"/>`;
      const tp = Object.assign({}, p, H.o, { text: p.text });
      // a palette paints the strip of the name (js/bpmn/bpmn.js, colorsOf)
      if (g.strip) s += across(g) ? `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(g.head)}" height="${f1(b.h)}" fill="${g.strip}" stroke="${p.stroke}" stroke-width="1"/>` : `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(g.head)}" fill="${g.strip}" stroke="${p.stroke}" stroke-width="1"/>`;
      if (across(g)) s += `<path d="M${f1(b.x + g.head)},${f1(b.y)} V${f1(b.y + b.h)}" fill="none" stroke="${p.stroke}" stroke-width="1"/>` + D.label(H.lines, b.x + g.head / 2, b.y + b.h / 2, tp);
      else s += `<path d="M${f1(b.x)},${f1(b.y + g.head)} H${f1(b.x + b.w)}" fill="none" stroke="${p.stroke}" stroke-width="1"/>` + D.label(H.lines, b.x + b.w / 2, b.y + g.head / 2, tp);
      return s;
    },
  };
  W.groupKinds['bpmn-pool'] = band;
  W.groupKinds['bpmn-lane'] = band;
  // a group of BPMN: a dashed rounded box, its name at the top
  W.groupKinds['bpmn-group'] = {
    pad(g) { const L = headOf(g); return { top: L.h + 16, bottom: 12, left: 12, right: 12 }; },
    minW: (g) => headOf(g).w + 24,
    draw(g, b) {
      const p = lookOf(g), L = headOf(g);
      return `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="8" fill="none" stroke="${p.stroke}" stroke-width="1.2" stroke-dasharray="8 3 2 3"/>` +
        D.label(L.lines, b.x + b.w / 2, b.y + 8 + L.h / 2, Object.assign({}, p, { text: p.text }));
    },
  };
  // a sub-process drawn open: a rounded box, its name at the top left, its marks at the bottom; dotted for an event
  // sub-process, a double line for a transaction
  const subHead = (g) => { const p = lookOf(g), lines = String(g.label).split('\n'), o = { size: NAME }; return { lines, w: Math.ceil(Math.max(...lines.map((l) => T.width(l, o)))), h: lines.length * T.lineHeight(NAME), o, p }; };
  W.groupKinds['bpmn-sub'] = {
    pad(g) { const L = subHead(g); return { top: L.h + 18, bottom: g.bpmn.marks.length ? 30 : 14, left: 14, right: 14 }; },
    minW: (g) => subHead(g).w + 28,
    draw(g, b) {
      const L = subHead(g), p = L.p, t = g.bpmn;
      const fill = g.look && g.look.fill ? g.look.fill : '#ffffff';
      const dash = t.event ? ' stroke-dasharray="2 3"' : '';
      let s = `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="10" fill="${fill}" stroke="${p.stroke}" stroke-width="${g.look && g.look.line ? g.look.line : 1.2}"${dash}/>`;
      if (t.transaction) s += `<rect x="${f1(b.x + 4)}" y="${f1(b.y + 4)}" width="${f1(b.w - 8)}" height="${f1(b.h - 8)}" rx="7" fill="none" stroke="${p.stroke}" stroke-width="1.2"/>`;
      const lh = T.lineHeight(NAME);
      s += L.lines.map((l, i) => text(b.x + 12, b.y + 8 + NAME * 0.95 + i * lh, l, Object.assign({}, p, L.o, { anchor: 'start', fill: p.text }))).join('');
      const marks = t.marks, w = 14, gap = 4;
      let x = b.x + b.w / 2 - (marks.length * w + (marks.length - 1) * gap) / 2;
      for (const m of marks) { s += mark(m, x, b.y + b.h - 20, w, p); x += w + gap; }
      return s;
    },
  };
  W.bpmnDraw = { R, G, lc };
})(globalThis.Wombat = globalThis.Wombat || {});
