/* Wombat — UML timing diagrams (UML 2.5, as uml-diagrams.org draws them): one band per lifeline, its states at the
   side, a line that steps from one state to the next along a time axis (or a row of hexagons, for a lifeline of
   values), messages from one band to another, duration constraints and the X of a destruction. Its own layout:
   time goes right, the bands go down in the order of the code. The plan: docs/plans/timing.md. */
(function (W) {
  'use strict';
  const T = W.text;
  const { isId } = W.lang, closest = (w, list) => W.closest(w, list);
  const OPS = { '->': { right: 'arrowFilled' }, '->>': { right: 'arrow' }, '-->': { right: 'arrow', dashed: true } };
  const NUM = /^-?\d+(\.\d+)?$/, RANGE = /^(-?\d+(?:\.\d+)?)\.\.(-?\d+(?:\.\d+)?)$/;
  const WORDS = ['lifeline', 'at', 'duration', 'until'];
  const SIZE = 12, LEVEL = 22, GAP = 40;

  // ---- the reader ----
  function build(statements, ctx) {
    const m = ctx.model, err = ctx.error;
    m.uml = 'timing';
    if (m.dirGiven) err(1, 1, 'a timing diagram always goes right, with the time: remove direction=.');
    if (m.options.frame !== 'off') m.frame = 'sd'; // a timing diagram is an interaction: UML draws it in its frame
    const byId = new Map(), changes = [], durations = [];
    let until = null;
    const num = (st, tok, example) => {
      if (tok && tok.t === 'word' && NUM.test(tok.v)) return Number(tok.v);
      err(st.line, tok ? tok.col : st.col, `${tok ? `"${tok.v}"` : 'the time'} is not a time. A time is a number: ${example}`);
      return null;
    };
    const lifeOf = (st, tok) => {
      if (!tok) return null;
      if (byId.has(tok.v)) return byId.get(tok.v);
      const near = closest(tok.v, [...byId.keys()]);
      err(st.line, tok.col, `"${tok.v}" is not declared.${near ? ` Did you mean ${near}?` : ''} Declare it at the top: lifeline ${tok.v} : Type { State1, State2 }`);
      return null;
    };

    for (const st of statements) {
      const t = st.toks, w = t[0] && t[0].t === 'word' ? t[0].v : null;
      if (!t[0]) { err(st.line, st.col, 'a line cannot start with " : ". Write the time first: at 10 a -> b : text'); continue; }
      if (st.block || st.inline) { err(st.line, st.col, 'a timing diagram has no blocks: write each change on its own line, at 10 virus is Active'); continue; }
      if (w === 'lifeline') readLife(st);
      else if (w === 'at') readAt(st);
      else if (w === 'duration') readDuration(st);
      else if (w === 'until') {
        if (st.label || t.length !== 2) err(st.line, st.col, 'until gives where the time axis ends: until 50');
        else { const u = num(st, t[1], 'until 50'); if (u !== null) until = { t: u, line: st.line, col: t[1].col }; }
      } else {
        const near = closest(w || '', WORDS);
        err(st.line, st.col, `"${t[0].v || t[0].t}" does not start a statement.${near ? ` Did you mean ${near}?` : ''} In a timing diagram, write: lifeline, at, duration or until.`);
      }
    }

    function readLife(st) {
      const t = st.toks;
      if (!t[1] || t[1].t !== 'word' || !isId(t[1].v) || t.length > 2) { err(st.line, st.col, 'a lifeline has a name, its type and its states: lifeline virus : Virus { Dormant, Active }'); return; }
      const id = t[1].v;
      if (byId.has(id)) { err(st.line, t[1].col, `"${id}" is already declared (line ${byId.get(id).line}). Use another name.`); return; }
      const after = st.label ? st.label.v.trim() : '';
      const mm = /^([^\s{]*)\s*(?:\{([^}]*)\}|(values))?\s*$/.exec(after);
      if (!st.label || !mm || !mm[1]) { err(st.line, st.col, `say the type of ${id} and its states: lifeline ${id} : Type { State1, State2 } (or: lifeline ${id} : Type values)`); return; }
      const values = !!mm[3];
      const states = mm[2] !== undefined ? mm[2].split(',').map((s) => s.trim()).filter(Boolean) : [];
      if (!values && !states.length) { err(st.line, st.label.col, `${id} needs its states, top to bottom: lifeline ${id} : ${mm[1]} { State1, State2 } (or "values", for a lifeline of values)`); return; }
      const seen = new Set();
      for (const s of states) { if (seen.has(s)) err(st.line, st.label.col, `the state "${s}" is written twice in ${id}.`); seen.add(s); }
      const g = { id, label: `${id} : ${mm[1]}`, look: {}, parent: null, line: st.line, col: st.col, isGroup: true, kind: 'uml-timeline', timing: { states, values, changes: [], end: null } };
      m.groups.push(g); byId.set(id, g);
    }

    function readAt(st) {
      const t = st.toks;
      const tt = t[1];
      if (!tt) { err(st.line, st.col, 'at needs a time and what happens then: at 10 virus is Active'); return; }
      let t0, t1;
      const r = tt.t === 'word' && RANGE.exec(tt.v);
      if (r) { t0 = Number(r[1]); t1 = Number(r[2]); if (t1 < t0) { err(st.line, tt.col, `${tt.v}: the end comes before the start. Write ${r[2]}..${r[1]}`); return; } }
      else { t0 = num(st, tt, 'at 10 virus is Active'); if (t0 === null) return; t1 = t0; }
      // at T destroy name
      if (t[2] && t[2].v === 'destroy') {
        const g = lifeOf(st, t[3]); if (!g) { if (!t[3]) err(st.line, t[2].col, 'destroy needs the lifeline: at 40 destroy virus'); return; }
        if (r) err(st.line, tt.col, 'a destruction happens at one time: at 40 destroy virus');
        if (g.timing.end) { err(st.line, st.col, `${g.id} is already destroyed (line ${g.timing.end.line}).`); return; }
        g.timing.end = { t: t0, line: st.line, col: st.col };
        return;
      }
      // at T a -> b : text
      const opAt = t.findIndex((x) => x.t === 'word' && OPS[x.v]);
      if (opAt >= 0) {
        const a = lifeOf(st, t[opAt - 1]), b = lifeOf(st, t[opAt + 1]);
        if (opAt !== 3 || !t[opAt + 1] || t.length > opAt + 2) { err(st.line, st.col, 'a message is written: at 25 virus ->> system : attack (at 25..27: it arrives at 27)'); return; }
        if (!a || !b) return;
        const op = OPS[t[opAt].v], text = st.label ? st.label.v : '';
        const e = { id: `m${m.edges.length + 1}`, src: a.id, dst: b.id, left: null, right: op.right, dashed: !!op.dashed, label: text, text, look: {}, ownLabel: false, line: st.line, col: st.col, timing: { t0, t1 } };
        m.edges.push(e);
        return;
      }
      // at T name is State
      if (r) err(st.line, tt.col, `a change happens at one time: at ${r[1]} ${t[2] ? t[2].v : 'virus'} is …`);
      const g = lifeOf(st, t[2]);
      if (!t[2] || !t[3] || t[3].v !== 'is' || !t[4] || st.label) { if (t[2] && g) err(st.line, st.col, `write the new state of ${g.id}: at ${t0} ${g.id} is ${g.timing.states[0] || '10'}`); else if (!t[2]) err(st.line, st.col, 'at needs a time and what happens then: at 10 virus is Active'); return; }
      if (!g) return;
      const v = t.slice(4).map((x) => x.v).join(' ');
      if (!g.timing.values && !g.timing.states.includes(v)) {
        const near = closest(v, g.timing.states);
        err(st.line, t[4].col, `${g.id} has no state "${v}".${near ? ` Did you mean ${near}?` : ''} Its states: ${g.timing.states.join(', ')}.`);
        return;
      }
      const same = g.timing.changes.find((c) => c.t === t0);
      if (same) { err(st.line, st.col, `${g.id} already changes at ${t0} (line ${same.line}): one change at a time.`); return; }
      g.timing.changes.push({ t: t0, v, line: st.line, col: st.col });
    }

    function readDuration(st) {
      const t = st.toks;
      const g = lifeOf(st, t[1]);
      const r = t[2] && t[2].t === 'word' && RANGE.exec(t[2].v);
      if (!t[1] || !r || (t[3] && t[3].t !== 'string') || t.length > 4) { if (t[1] && (!t[1] || g)) err(st.line, st.col, `a duration constraint is written: duration ${t[1] ? t[1].v : 'virus'} 10..25 "{5..20}"`); else if (!t[1]) err(st.line, st.col, 'a duration constraint is written: duration virus 10..25 "{5..20}"'); return; }
      if (!g) return;
      const a = Number(r[1]), b = Number(r[2]);
      if (b < a) { err(st.line, t[2].col, `${t[2].v}: the end comes before the start. Write ${r[2]}..${r[1]}`); return; }
      durations.push({ g: g.id, t0: a, t1: b, text: t[3] ? t[3].v : '', line: st.line, col: st.col });
    }

    if (!byId.size && !m.errors.length) err(1, 1, 'a timing diagram needs a lifeline: lifeline virus : Virus { Dormant, Active }');
    // nothing after the destruction of a lifeline
    for (const g of byId.values()) {
      const end = g.timing.end; if (!end) continue;
      for (const c of g.timing.changes) if (c.t > end.t) err(c.line, c.col, `${g.id} is destroyed at ${end.t} (line ${end.line}): nothing happens to it after that.`);
      for (const e of m.edges) if ((e.src === g.id && e.timing.t0 > end.t) || (e.dst === g.id && e.timing.t1 > end.t)) err(e.line, e.col, `${g.id} is destroyed at ${end.t} (line ${end.line}): no message after that.`);
    }
    for (const g of byId.values()) g.timing.changes.sort((a, b) => a.t - b.t);
    if (until) {
      const last = Math.max(0, ...[...byId.values()].flatMap((g) => g.timing.changes.map((c) => c.t).concat(g.timing.end ? [g.timing.end.t] : [])), ...m.edges.map((e) => e.timing.t1), ...durations.map((d) => d.t1));
      if (until.t < last) err(until.line, until.col, `until ${until.t} is before the last time of the diagram (${last}): the axis ends after it.`);
    }
    m.timing = { durations, until: until ? until.t : null };
    m.styles = ctx.styles;
  }

  // ---- the layout ----
  function placeTiming(model) {
    const lives = model.groups.filter((g) => g.kind === 'uml-timeline');
    const R = { nodes: {}, clusters: {}, edges: {}, ends: [], ports: [], marks: [], warnings: [] };
    const D = W.draw, { f1, text, COLORS } = D;
    const ink = COLORS.ink;
    // the times: every time the code uses, and where the axis ends
    const used = new Set([0]);
    for (const g of lives) { for (const c of g.timing.changes) used.add(c.t); if (g.timing.end) used.add(g.timing.end.t); }
    for (const e of model.edges) { used.add(e.timing.t0); used.add(e.timing.t1); }
    for (const d of model.timing.durations) { used.add(d.t0); used.add(d.t1); }
    let times = [...used].sort((a, b) => a - b);
    const lo = times[0];
    let gaps = times.slice(1).map((t, i) => t - times[i]).filter((x) => x > 0);
    const minGap = gaps.length ? Math.min(...gaps) : 10;
    const last = times[times.length - 1];
    const end = model.timing.until !== null ? model.timing.until : last + Math.max(minGap, (last - lo) * 0.1);
    if (!used.has(end)) times.push(end);
    const span = Math.max(end - lo, 1e-9);
    let scale = Math.max(GAP / minGap, 360 / span);
    // a message's text fits between its two times
    for (const e of model.edges) if (e.timing.t1 > e.timing.t0 && e.text) scale = Math.max(scale, (T.width(e.text, { size: SIZE }) + 16) / (e.timing.t1 - e.timing.t0));
    scale = Math.min(scale, 1600 / span);
    // the columns: the names, the states
    const nameW = Math.ceil(Math.max(...lives.map((g) => T.width(g.label, { size: 13, bold: true })))) + 20;
    const stateW = Math.ceil(Math.max(0, ...lives.map((g) => Math.max(0, ...g.timing.states.map((s) => T.width(s, { size: SIZE })))))) + 16;
    const x0 = nameW + stateW + 16; // where time lo is
    const X = (t) => Math.round((x0 + (t - lo) * scale) * 10) / 10;
    const right = X(end) + 16;
    // the bands, top to bottom
    let y = 0;
    for (const g of lives) {
      const s = g.timing, n = s.values ? 1 : s.states.length;
      // a band with a duration constraint keeps room under its line for the measure and its text
      const under = model.timing.durations.some((d) => d.g === g.id) ? 26 : 0;
      const h = Math.max(n * LEVEL + 16, Math.ceil(T.lineHeight(13)) + 16, 44) + under;
      const top = y;
      const levelY = (v) => (s.values ? top + (h - under) / 2 : top + (h - under - n * LEVEL) / 2 + LEVEL / 2 + s.states.indexOf(v) * LEVEL);
      Object.assign(s, { top, h, levelY, nameW, stateW, x0, right, X, endT: s.end ? s.end.t : end });
      R.clusters[g.id] = { x: 0, y: top, w: right, h };
      y += h;
    }
    const bottom = y;
    // the state of a lifeline at a time: its last change at or before it (its first state before any change)
    const stateAt = (g, t) => { let v = g.timing.values ? null : g.timing.states[0]; for (const c of g.timing.changes) if (c.t <= t) v = c.v; return v; };
    const byId = new Map(lives.map((g) => [g.id, g]));
    // the messages: from the line of a to the line of b
    for (const e of model.edges) {
      const a = byId.get(e.src), b = byId.get(e.dst);
      const p0 = [X(e.timing.t0), a.timing.levelY(stateAt(a, e.timing.t0))], p1 = [X(e.timing.t1), b.timing.levelY(stateAt(b, e.timing.t1))];
      R.edges[e.id] = { points: [p0, p1] };
      if (e.text) {
        const w = Math.ceil(T.width(e.text, { size: W.place.LABEL_SIZE })) + 4, h = Math.ceil(T.lineHeight(W.place.LABEL_SIZE)) - 2;
        const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
        R.edges[e.id].label = p0[0] === p1[0] ? { x: Math.round(mx + 6), y: Math.round(my - h / 2), w, h } : { x: Math.round(mx - w / 2), y: Math.round(my - h - 3), w, h };
      }
    }
    // the duration constraints: a measure with two heads under the band's line, its text above it
    for (const d of model.timing.durations) {
      const g = byId.get(d.g), s = g.timing, yy = s.top + s.h - 7, a = X(d.t0), b = X(d.t1);
      R.marks.push(`<path d="M${f1(a)},${f1(yy)} H${f1(b)} M${f1(a)},${f1(yy - 5)} V${f1(yy + 5)} M${f1(b)},${f1(yy - 5)} V${f1(yy + 5)}" fill="none" stroke="${ink}" stroke-width="1"/>` +
        `<polygon points="${f1(a)},${f1(yy)} ${f1(a + 7)},${f1(yy - 3)} ${f1(a + 7)},${f1(yy + 3)}" fill="${ink}"/><polygon points="${f1(b)},${f1(yy)} ${f1(b - 7)},${f1(yy - 3)} ${f1(b - 7)},${f1(yy + 3)}" fill="${ink}"/>`);
      if (d.text) {
        const w = T.width(d.text, { size: SIZE });
        R.marks.push(`<rect x="${f1((a + b) / 2 - w / 2 - 2)}" y="${f1(yy - 17)}" width="${f1(w + 4)}" height="14" fill="${COLORS.back}" opacity="0.85"/>` + text((a + b) / 2, yy - 6, d.text, { size: SIZE, anchor: 'middle', fill: COLORS.text }));
      }
    }
    // the time axis: a tick and a number at each time (a number that would touch the one before is left out)
    let axis = `<path d="M${f1(x0)},${f1(bottom + 8)} H${f1(X(end))}" fill="none" stroke="${ink}" stroke-width="1"/>`;
    let lastRight = -Infinity;
    for (const t of times) {
      const x = X(t), label = String(Math.round(t * 1000) / 1000), w = T.width(label, { size: 11 });
      axis += `<path d="M${f1(x)},${f1(bottom + 4)} V${f1(bottom + 12)}" fill="none" stroke="${ink}" stroke-width="1"/>`;
      if (x - w / 2 > lastRight + 4) { axis += text(x, bottom + 25, label, { size: 11, anchor: 'middle', fill: COLORS.text }); lastRight = x + w / 2; }
    }
    R.marks.push(axis);
    R.nodes = {};
    R.bounds = { x: 0, y: 0, w: Math.ceil(right), h: bottom + 30 };
    return R;
  }

  // ---- drawing: a band (its name, its states, its line), the X of a destruction ----
  W.groupKinds = W.groupKinds || {};
  W.groupKinds['uml-timeline'] = {
    draw(g, b) {
      const D = W.draw, { f1, text, COLORS } = D, p = D.paint(g.look || {});
      const s = g.timing, top = b.y, h = b.h;
      let out = `<rect x="${f1(b.x)}" y="${f1(top)}" width="${f1(b.w)}" height="${f1(h)}" fill="${COLORS.back}" stroke="${p.stroke}" stroke-width="1.2"/>`;
      out += `<path d="M${f1(s.nameW)},${f1(top)} V${f1(top + h)}" fill="none" stroke="${p.stroke}" stroke-width="1"/>`;
      out += text(s.nameW / 2, top + h / 2 + 4.5, g.label, { size: 13, bold: true, anchor: 'middle', fill: p.text });
      for (const v of s.states) out += text(s.nameW + s.stateW - 4, s.levelY(v) + 4, v, { size: SIZE, anchor: 'end', fill: p.text });
      const changes = s.changes.slice();
      const endX = s.X(s.endT);
      if (s.values) {
        // a row of hexagons, one for each value, the value inside
        const yc = s.levelY(), hh = 10;
        for (let i = 0; i < changes.length; i++) {
          const a = s.X(changes[i].t), z = i + 1 < changes.length ? s.X(changes[i + 1].t) : endX, k = Math.min(5, (z - a) / 3);
          out += `<polygon points="${f1(a)},${f1(yc)} ${f1(a + k)},${f1(yc - hh)} ${f1(z - k)},${f1(yc - hh)} ${f1(z)},${f1(yc)} ${f1(z - k)},${f1(yc + hh)} ${f1(a + k)},${f1(yc + hh)}" fill="${COLORS.fill}" stroke="${p.stroke}" stroke-width="1.4"/>`;
          out += text((a + z) / 2, yc + 4, changes[i].v, { size: SIZE, anchor: 'middle', fill: p.text });
        }
      } else {
        // the line of the states: across at its level, a step at each change
        let d = `M${f1(s.X(Math.min(0, ...changes.map((c) => c.t))))},${f1(s.levelY(s.states[0]))}`;
        for (const c of changes) d += ` H${f1(s.X(c.t))} V${f1(s.levelY(c.v))}`;
        d += ` H${f1(endX)}`;
        out += `<path d="${d}" fill="none" stroke="${p.stroke}" stroke-width="1.6"/>`;
      }
      if (s.end) {
        const x = s.X(s.end.t), yy = s.values ? s.levelY() : s.levelY(changes.reduce((v, c) => (c.t <= s.end.t ? c.v : v), s.states[0]));
        out += `<path d="M${f1(x - 6)},${f1(yy - 6)} L${f1(x + 6)},${f1(yy + 6)} M${f1(x + 6)},${f1(yy - 6)} L${f1(x - 6)},${f1(yy + 6)}" fill="none" stroke="${p.stroke}" stroke-width="1.6"/>`;
      }
      return out;
    },
  };

  W.languages['uml timing'] = { build, place: placeTiming, hashWords: true, diagramOptions: { frame: ['on', 'off'] }, frameName: 'sd', hints: false, words: WORDS };
})(globalThis.Wombat = globalThis.Wombat || {});
