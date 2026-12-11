/* Wombat — the reports for Claude (and for scripts): --info, --at, --diff and --json. Every position is in the
   pixels of the picture (the SVG, and the PNG at scale 1), with 0,0 at the top left. */
(function (W) {
  'use strict';
  const r1 = (v) => Math.round(v * 10) / 10;
  const lineName = (e) => `${e.src} ${e.op || '--'} ${e.dst}`;

  // the picture's boxes, lines and groups, moved to the picture's pixels
  function geometry(r) {
    const [ox, oy] = r.offset, R = r.layout, m = r.model;
    const box = (b) => ({ x: r1(b.x + ox), y: r1(b.y + oy), w: r1(b.w), h: r1(b.h) });
    const pt = new Map(m.nodes.filter((n) => n.shape === 'borderPoint').map((n) => [n.id, n.shown || n.parent]));
    const shownEnd = (id) => pt.get(id) || id; // a point on the border of a group: named after the group
    const boxes = m.nodes.filter((n) => n.shape !== 'borderPoint').map((n) => Object.assign({ id: n.id, label: n.label, shape: n.shape, group: n.parent || null, line: n.line }, box(R.nodes[n.id])));
    const groups = m.groups.map((g) => Object.assign({ id: g.id, label: g.label, parent: g.parent || null, line: g.line }, box(R.clusters[g.id] || { x: 0, y: 0, w: 0, h: 0 })));
    const lines = m.edges.map((e) => {
      const g = R.edges[e.id];
      const points = g.points.map(([x, y]) => [r1(x + ox), r1(y + oy)]);
      let len = 0;
      for (let i = 0; i + 1 < points.length; i++) len += Math.sqrt((points[i + 1][0] - points[i][0]) ** 2 + (points[i + 1][1] - points[i][1]) ** 2);
      return {
        id: e.id, from: shownEnd(e.src), to: shownEnd(e.dst), op: e.op || '--', kind: e.kind, label: e.text || '', ends: [e.srcLabel || '', e.dstLabel || ''],
        line: e.line, points, bends: g.loop ? 0 : Math.max(0, points.length - 2), length: Math.round(len), labelBox: g.label ? box(g.label) : null,
      };
    });
    const ends = R.ends.map((l) => Object.assign({ line: l.edge, text: l.txt }, box(l)));
    return { boxes, groups, lines, ends };
  }

  // the lines that cross, by name, with their lines in the code and the point where they cross (in the picture's pixels)
  function crossings(r) {
    const [ox, oy] = r.offset, m = r.model;
    const pt = new Map(m.nodes.filter((n) => n.shape === 'borderPoint').map((n) => [n.id, n.shown || n.parent]));
    const shownEnd = (id) => pt.get(id) || id;
    const one = (e) => ({ from: shownEnd(e.src), op: e.op || '--', to: shownEnd(e.dst), line: e.line });
    return (r.stats.crossList || []).map((c) => ({ lines: [one(c.a), one(c.b)], at: [Math.round(c.at[0] + ox), Math.round(c.at[1] + oy)] }));
  }
  const crossText = (c) => c.lines.map((l) => `${l.from} ${l.op} ${l.to} (line ${l.line})`).join(' × ') + ` at ${c.at[0]},${c.at[1]}`;

  function json(r) {
    const m = r.model, G = geometry(r);
    const out = {
      file: m.file, kind: m.lang, title: m.title, direction: m.dir, width: r.width, height: r.height, version: W.version,
      numbers: r.stats, crossings: crossings(r), boxes: G.boxes, lines: G.lines, groups: G.groups, endTexts: G.ends,
      warnings: r.warnings.map((d) => ({ file: d.file, line: d.line, col: d.col, text: d.msg, message: d.msg })), // text as in the errors; message kept for older readers
    };
    // the conversation, only in a file that has one (see --notes)
    const T = m.talk;
    if (T && (T.remarks.length || T.asks.length || T.chooses.length || T.locks.length)) {
      const on = (x) => x.on.map((o) => o.id);
      out.talk = {
        remarks: T.remarks.map((x) => ({ line: x.line, text: x.text, on: on(x), done: x.done })),
        questions: T.asks.map((x) => ({ line: x.line, text: x.text, on: on(x), answer: x.answer })),
        versions: T.chooses.map((c) => ({ line: c.line, name: c.name, options: c.options, drawn: c.use, lines: T.versions.filter((v) => v.name === c.name).map((v) => ({ version: v.v, from: v.line, to: v.endLine })) })),
        locked: T.locks.map((l) => ({ from: l.line, to: l.endLine })),
      };
    }
    return out;
  }

  function info(r) {
    const m = r.model, G = geometry(r), s = r.stats;
    const out = [];
    out.push(`${m.file}: diagram ${m.lang}${m.title ? ` "${m.title}"` : ''}, direction=${m.dir}, ${r.width}×${r.height} pixels`);
    out.push(`numbers: crossings ${s.crossings}, bends ${s.bends}, length ${s.length}, overlaps ${s.overlaps}, lines through boxes ${s.throughBox}, lines on lines ${s.lineOverlap}, texts on things ${s.labelHits}`);
    for (const c of crossings(r)) out.push(`crossing: ${crossText(c)}`);
    out.push('', `boxes (${G.boxes.length}):`);
    const pad = (v, n) => String(v).padEnd(n);
    const w1 = Math.max(4, ...G.boxes.map((b) => b.id.length));
    for (const b of G.boxes) out.push(`  ${pad(b.id, w1)}  ${pad(b.shape, 9)} at ${b.x},${b.y} size ${b.w}×${b.h}${b.group ? `  in ${b.group}` : ''}  (line ${b.line})${b.label !== b.id ? `  "${b.label.replace(/\n/g, '\\n')}"` : ''}`);
    if (G.groups.length) {
      out.push('', `groups (${G.groups.length}):`);
      for (const g of G.groups) out.push(`  ${g.id}  at ${g.x},${g.y} size ${g.w}×${g.h}${g.parent ? `  in ${g.parent}` : ''}  (line ${g.line})  "${g.label}"`);
    }
    out.push('', `lines (${G.lines.length}):`);
    for (const l of G.lines) {
      const ends = l.ends.some(Boolean) ? `  ends "${l.ends[0]}" "${l.ends[1]}"` : '';
      out.push(`  ${l.from} ${l.op} ${l.to}${l.label ? ` : ${l.label.replace(/\n/g, '\\n')}` : ''}${ends}  (line ${l.line})  ${l.bends} bend${l.bends === 1 ? '' : 's'}, length ${l.length}: ${l.points.map((p) => p.join(',')).join(' ')}`);
    }
    if (r.warnings.length) { out.push('', `warnings (${r.warnings.length}):`); for (const d of r.warnings) out.push(`  line ${d.line}:${d.col} ${d.msg}`); }
    return out.join('\n');
  }

  // what is at a point (x,y in pixels), or where a named element is and what touches it
  function at(r, where) {
    const G = geometry(r), out = [];
    const m = /^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/.exec(where);
    const near = (pts, x, y) => {
      let best = Infinity;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
        const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
        const px = ax + t * dx, py = ay + t * dy;
        best = Math.min(best, Math.sqrt((x - px) ** 2 + (y - py) ** 2));
      }
      return best;
    };
    const inBox = (b, x, y, k = 0) => x >= b.x - k && x <= b.x + b.w + k && y >= b.y - k && y <= b.y + b.h + k;
    if (m) {
      const x = Number(m[1]), y = Number(m[2]);
      out.push(`at ${x},${y}:`);
      for (const b of G.boxes) if (inBox(b, x, y)) out.push(`  the box ${b.id} (line ${b.line}): ${b.shape} at ${b.x},${b.y} size ${b.w}×${b.h}`);
      for (const l of G.lines) {
        if (l.labelBox && inBox(l.labelBox, x, y)) out.push(`  the label "${l.label}" of the line ${l.from} ${l.op} ${l.to} (line ${l.line})`);
        const d = near(l.points, x, y);
        if (d <= 6) out.push(`  the line ${l.from} ${l.op} ${l.to} (line ${l.line}), ${r1(d)} pixels away`);
      }
      for (const e of G.ends) if (inBox(e, x, y)) { const l = G.lines.find((q) => q.id === e.line); out.push(`  the text "${e.text}" at an end of the line ${l.from} ${l.op} ${l.to} (line ${l.line})`); }
      const gs = G.groups.filter((g) => inBox(g, x, y)).sort((a, b) => a.w * a.h - b.w * b.h);
      for (const g of gs) out.push(`  inside the group ${g.id} (line ${g.line})`);
      if (out.length === 1) out.push('  nothing: an empty part of the picture');
      return out.join('\n');
    }
    const name = where.trim();
    const b = G.boxes.find((q) => q.id === name), g = G.groups.find((q) => q.id === name);
    if (!b && !g) {
      const close = W.closest(name, G.boxes.map((q) => q.id).concat(G.groups.map((q) => q.id)));
      return { error: `"${name}" is not a box or a group of this diagram.${close ? ` Did you mean ${close}?` : ''} Give a name, or a point: --at 120,80` };
    }
    const it = b || g;
    out.push(`${it.id} (line ${it.line}): ${b ? `the box, ${b.shape},` : 'the group'} at ${it.x},${it.y} size ${it.w}×${it.h}, center ${r1(it.x + it.w / 2)},${r1(it.y + it.h / 2)}${it.group || it.parent ? `, inside ${it.group || it.parent}` : ''}`);
    if (b) {
      for (const l of G.lines) if (l.from === name || l.to === name) out.push(`  line ${l.from} ${l.op} ${l.to}${l.label ? ` : ${l.label}` : ''} (line ${l.line}): ${l.points.map((p) => p.join(',')).join(' ')}`);
      const gap = (o) => Math.max(0, o.x - (b.x + b.w), b.x - (o.x + o.w)) + Math.max(0, o.y - (b.y + b.h), b.y - (o.y + o.h));
      for (const o of G.boxes) if (o.id !== name && gap(o) < 8) out.push(`  close to the box ${o.id} (line ${o.line}): ${r1(gap(o))} pixels between them`);
      // a line of other boxes that crosses this one: a point of the box's inside within 1 pixel of the line
      const crosses = (pts) => { for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; if (Math.min(ax, bx) < b.x + b.w - 2 && Math.max(ax, bx) > b.x + 2 && Math.min(ay, by) < b.y + b.h - 2 && Math.max(ay, by) > b.y + 2) return true; } return false; };
      for (const l of G.lines) if (l.from !== name && l.to !== name && crosses(l.points)) out.push(`  the line ${l.from} ${l.op} ${l.to} (line ${l.line}) passes over it`);
    } else {
      const inside = G.boxes.filter((q) => q.group === name).map((q) => q.id).concat(G.groups.filter((q) => q.parent === name).map((q) => q.id));
      out.push(`  inside: ${inside.join(', ') || 'nothing'}`);
    }
    return out.join('\n');
  }

  // what changed from an older version of the diagram: in the model, and in the picture (what moved)
  function diff(before, after) {
    const out = [];
    // first, what the user locked and is now changed or gone (the same text anywhere in the new file is kept)
    const now = new Set((after.lines || []).map((l) => l.trim()));
    const lost = ((before.model.talk && before.model.talk.lockedText) || []).filter((l) => !now.has(l.text));
    if (lost.length) {
      out.push(`attention: ${lost.length === 1 ? 'a locked line was' : `${lost.length} locked lines were`} changed or removed (ask the user first):`);
      for (const l of lost) out.push(`  line ${l.line}: ${l.text}`);
    }
    const A = geometry(before), B = geometry(after);
    const ids = (G) => new Map(G.boxes.map((b) => [b.id, b]));
    const a = ids(A), b = ids(B);
    const key = (l) => `${l.from} ${l.op} ${l.to}${l.label ? ` : ${l.label}` : ''}`;
    const la = new Map(A.lines.map((l) => [key(l), l])), lb = new Map(B.lines.map((l) => [key(l), l]));
    const added = [...b.keys()].filter((k) => !a.has(k)), removed = [...a.keys()].filter((k) => !b.has(k));
    const ladd = [...lb.keys()].filter((k) => !la.has(k)), lrem = [...la.keys()].filter((k) => !lb.has(k));
    if (added.length) out.push(`boxes added: ${added.join(', ')}`);
    if (removed.length) out.push(`boxes removed: ${removed.join(', ')}`);
    if (ladd.length) out.push(`lines added: ${ladd.join('; ')}`);
    if (lrem.length) out.push(`lines removed: ${lrem.join('; ')}`);
    // the picture: moves of the centers (the picture may grow, so the moves are measured from the top left)
    const moved = [];
    for (const [k, x] of b) {
      const o = a.get(k); if (!o) continue;
      const dx = r1(x.x + x.w / 2 - (o.x + o.w / 2)), dy = r1(x.y + x.h / 2 - (o.y + o.h / 2));
      if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) moved.push({ k, dx, dy, d: Math.sqrt(dx * dx + dy * dy) });
    }
    moved.sort((p, q) => q.d - p.d || (p.k < q.k ? -1 : 1));
    const same = [...b.keys()].filter((k) => a.has(k)).length;
    if (moved.length) {
      out.push(`moved: ${moved.length} of ${same} boxes`);
      for (const mv of moved.slice(0, 20)) out.push(`  ${mv.k}: ${mv.dx >= 0 ? '+' : ''}${mv.dx}, ${mv.dy >= 0 ? '+' : ''}${mv.dy}`);
      if (moved.length > 20) out.push(`  … and ${moved.length - 20} more`);
    } else out.push(same ? `moved: none of the ${same} boxes` : 'moved: no box is in both versions');
    const s0 = before.stats, s1 = after.stats;
    const ch = Object.keys(s1).filter((k) => s0[k] !== s1[k]).map((k) => `${k} ${s0[k]} -> ${s1[k]}`);
    out.push(ch.length ? `numbers: ${ch.join(', ')}` : 'numbers: the same');
    if (before.width !== after.width || before.height !== after.height) out.push(`size: ${before.width}×${before.height} -> ${after.width}×${after.height}`);
    return out.join('\n');
  }

  // the conversation in the file (--notes): first what is for Claude, then what waits for the user, then the versions
  // and the locks. Each part named after "on" comes with its place in the picture.
  function notes(r) {
    const T = r.model.talk || { remarks: [], asks: [], chooses: [], versions: [], locks: [] };
    const G = geometry(r);
    const where = (id) => {
      const b = G.boxes.find((q) => q.id === id) || G.groups.find((q) => q.id === id);
      return b ? `${id} (at ${b.x},${b.y}, ${b.w}×${b.h})` : `${id} (not in the picture)`;
    };
    const on = (item) => (item.on.length ? ` on ${item.on.map((x) => where(x.id)).join(', ')}` : ' (the whole diagram)');
    const q = (s) => JSON.stringify(s);
    const forClaude = [], forUser = [];
    for (const m of T.remarks) {
      if (m.done === null) forClaude.push(`  line ${m.line}: remark ${q(m.text)}${on(m)}`);
      else forUser.push(`  line ${m.line}: remark ${q(m.text)}, done${m.done ? `: ${q(m.done)}` : ''}: the user looks, then deletes the line (or takes done out)`);
    }
    for (const a of T.asks) {
      if (a.answer !== null) forClaude.push(`  line ${a.line}: ask ${q(a.text)}, answered: ${q(a.answer)}${on(a)}: act on it, then delete the question`);
      else forUser.push(`  line ${a.line}: ask ${q(a.text)}: no answer yet`);
    }
    const out = [];
    out.push(forClaude.length ? `for Claude (${forClaude.length}):` : 'for Claude: nothing');
    out.push(...forClaude);
    out.push(forUser.length ? `waiting for the user (${forUser.length}):` : 'waiting for the user: nothing');
    out.push(...forUser);
    for (const c of T.chooses) {
      const vs = c.options.map((o) => { const v = T.versions.find((x) => x.name === c.name && x.v === o); return `${o}${o === c.use ? ' (drawn)' : ''}${v ? ` lines ${v.line}-${v.endLine}` : ''}`; });
      out.push(`versions of ${c.name} (line ${c.line}): ${vs.join(', ')}`);
    }
    const ls = T.locks.map((l) => (l.endLine > l.line ? `${l.line}-${l.endLine}` : `${l.line}`));
    if (T.locks.length) out.push(`locked (change only after asking): ${ls.length === 1 && !ls[0].includes('-') ? 'line' : 'lines'} ${ls.join(', ')}`);
    return out.join('\n');
  }

  // one line for --check: what the conversation asks for, or nothing
  function talkLine(r) {
    const T = r.model.talk;
    if (!T) return '';
    const todo = T.remarks.filter((m) => m.done === null).length, answered = T.asks.filter((a) => a.answer !== null).length;
    const done = T.remarks.length - todo, open = T.asks.length - answered;
    const parts = [todo && `${todo} remark${todo > 1 ? 's' : ''} to do`, answered && `${answered} answer${answered > 1 ? 's' : ''} to read`,
      done && `${done} remark${done > 1 ? 's' : ''} done (the user looks)`, open && `${open} question${open > 1 ? 's' : ''} waiting`,
      T.chooses.length && `${T.chooses.length} choice${T.chooses.length > 1 ? 's' : ''} of versions`, T.locks.length && `${T.locks.length} lock${T.locks.length > 1 ? 's' : ''}`].filter(Boolean);
    return parts.length ? `  the conversation: ${parts.join(', ')} (--notes)` : '';
  }

  W.report = { geometry, json, info, at, diff, notes, talkLine, crossings, crossText };
})(globalThis.Wombat = globalThis.Wombat || {});
