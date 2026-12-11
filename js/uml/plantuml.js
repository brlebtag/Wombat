/* Wombat — reading PlantUML (wombat --from-plantuml): a .puml file becomes a .wombat, for the sequence, class, use
   case, activity, state and component diagrams. What cannot come over is left out, with a warning at its line.
   The plan: docs/plans/plantuml.md. fromPlantuml(text, file) -> { text, warnings: [{ line, col, text }], notes, counts } */
(function (W) {
  'use strict';
  const q = (s) => `"${String(s).replace(/\\n/g, ' ').replace(/"/g, "'").trim()}"`;
  const unq = (s) => (s && /^".*"$/.test(s) ? s.slice(1, -1) : s);
  const clean = (s) => String(s || '').replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim();
  const guard = (s) => clean(s).replace(/\[/g, '(').replace(/\]/g, ')');
  const STYLE = /^(skinparam|hide|show|!|autonumber|scale|header|footer|legend|endlegend|caption|newpage|left to right|top to bottom|allowmixing|set |center|mainframe)/i;

  function fromPlantuml(text, file = 'diagram.puml') {
    const warnings = [], notes = [];
    const warn = (line, t) => warnings.push({ line, col: 1, text: t });
    // the lines, without comments, between @startuml and @enduml
    let lines = String(text).replace(/\r\n?/g, '\n').split('\n').map((t, i) => ({ t: t.trim(), line: i + 1 }));
    const s0 = lines.findIndex((l) => /^@start/i.test(l.t)), e0 = lines.findIndex((l) => /^@end/i.test(l.t));
    if (s0 >= 0) lines = lines.slice(s0 + 1, e0 > s0 ? e0 : undefined);
    const out = [];
    let inComment = false;
    for (const l of lines) {
      let t = l.t;
      if (inComment) { if (t.includes("'/")) { inComment = false; t = t.slice(t.indexOf("'/") + 2).trim(); } else continue; }
      if (t.startsWith("/'")) { if (!t.includes("'/", 2)) { inComment = true; continue; } t = t.slice(t.indexOf("'/", 2) + 2).trim(); }
      if (!t || t.startsWith("'")) continue;
      out.push({ t, line: l.line });
    }
    lines = out;
    let title = '', dir = '';
    lines = lines.filter((l) => {
      const m = /^title\s+(.*)$/i.exec(l.t);
      if (m) { title = clean(m[1]); return false; }
      if (/^left to right direction$/i.test(l.t)) { dir = 'right'; return false; }
      if (/^top to bottom direction$/i.test(l.t)) return false;
      return true;
    });
    const kind = kindOf(lines);
    const conv = { sequence, activity, state, usecase, component, class: klass }[kind];
    const body = conv(lines, warn, notes);
    const head = `diagram uml ${kind}${title ? ` ${q(title)}` : ''}${dir && kind !== 'sequence' && kind !== 'activity' && kind !== 'state' ? ` direction=${dir}` : ''}`;
    const textOut = [`# From ${String(file).replace(/\\/g, '/').split('/').pop()} (PlantUML), by wombat --from-plantuml`, head, '', ...body.lines].join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
    return { text: textOut, warnings, notes, counts: `${kind === 'activity' ? 'an' : 'a'} ${kind === 'usecase' ? 'use case' : kind} diagram, ${body.count}` };
  }

  // the kind of diagram, from what the file uses
  function kindOf(lines) {
    const has = (re) => lines.some((l) => re.test(l.t));
    if (has(/^(participant|boundary|control|entity|database|collections|queue)\s/) || has(/^(activate|deactivate|alt|loop|opt|par|ref over|autonumber)\b/) || (has(/^\S+\s*-+>>?\s*\S+\s*:/) && !has(/^(class|state|usecase|component|interface|enum|\[\*\])/) && !has(/^:.*;$/) && !has(/^\(.*\)/) && !has(/^\[[^*]/))) return 'sequence';
    if (has(/^start$/) || has(/^:.*[;|<>\]}/]$/) || has(/^if\s*\(.*\)\s*then/)) return 'activity';
    if (has(/\[\*\]/) || has(/^state\s/)) return 'state';
    if (has(/^usecase\s/) || has(/^\(.+\)/) || has(/^:[^:]+:/) || has(/\)\s*$/) && has(/^actor\s/)) return 'usecase';
    if (has(/^component\s/) || has(/^\[[^\]]+\]/) || has(/^\(\)\s/)) return 'component';
    return 'class';
  }

  // a name Wombat can use: letters, digits and _ (the label keeps the original)
  function namer() {
    const used = new Set();
    const ids = new Map();
    return (label) => {
      if (ids.has(label)) return ids.get(label);
      let id = String(label).replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || 'x';
      if (/^\d/.test(id)) id = `x${id}`;
      const base = id; let k = 1;
      while (used.has(id)) id = `${base}${++k}`;
      used.add(id); ids.set(label, id);
      return id;
    };
  }

  // an arrow of PlantUML, without colors and direction words: -[#red]up-> becomes ->
  const plainArrow = (a) => a.replace(/\[[^\]]*\]/g, '').replace(/(left|right|up|down|le|ri|do|u|d|l|r)(?=[-.])/g, '');
  const ARROW = /^((?:"[^"]+"|[^\s"]+?))\s*("[^"]*")?\s*((?:<\||[<*o#x+}^])?[-.]+(?:\[[^\]]*\])?(?:left|right|up|down|le|ri|do|u|d|l|r)?[-.]*(?:\|>|[>*o#x+{^])?)\s*("[^"]*")?\s*((?:"[^"]+"|[^\s"]+))\s*(?::\s*(.*))?$/;

  // ---- sequence ----
  const PARTS = ['participant', 'actor', 'boundary', 'control', 'entity', 'database', 'collections', 'queue'];
  function sequence(lines, warn) {
    const id = namer();
    const parts = new Map(); // label or alias -> { id, label, actor }
    const order = [];
    const part = (name, label, actor) => {
      name = unq(name);
      if (parts.has(name)) return parts.get(name);
      const p = { id: id(name), label: label || name, actor };
      parts.set(name, p); if (label) parts.set(label, p); order.push(p);
      return p;
    };
    const root = { kind: 'root', items: [] };
    const stack = [root];
    const top = () => stack[stack.length - 1];
    let creating = null, msgs = 0;
    // a call that was not answered: its messages go back after it, in its parent
    const unwind = (f) => {
      const parent = stack[stack.indexOf(f) - 1];
      const at = parent.items.indexOf(f.msg);
      parent.items.splice(at + 1, 0, ...f.msg.children);
      f.msg.children = null;
    };
    const closeCalls = () => { while (top().kind === 'call') { unwind(top()); stack.pop(); } };
    const answer = (from, to, text, line) => {
      // the open call from "to" to "from", in this fragment
      for (let k = stack.length - 1; k > 0 && stack[k].kind === 'call'; k--) {
        const m = stack[k].msg;
        if (m.a === to && m.b === from) {
          while (stack.length - 1 > k) { unwind(top()); stack.pop(); }
          m.ret = text; stack.pop();
          return true;
        }
      }
      void line;
      return false;
    };
    let multi = null;
    for (let i = 0; i < lines.length; i++) {
      const { t, line } = lines[i];
      if (multi) { if (/^end\s*(note|ref)$/i.test(t) || /^end(note|ref)$/i.test(t)) { multi.done(multi.text.join(' ')); multi = null; } else multi.text.push(t); continue; }
      let m;
      if ((m = /^(participant|actor|boundary|control|entity|database|collections|queue)\s+(.*)$/.exec(t))) {
        let rest = m[2].replace(/<<[^>]*>>/g, '').replace(/\s+order\s+\d+/, '').replace(/\s+#\S+/, '').trim(), name, label = null;
        let mm;
        if ((mm = /^"([^"]+)"\s+as\s+(\S+)$/.exec(rest))) { label = mm[1]; name = mm[2]; }
        else if ((mm = /^(\S+)\s+as\s+"([^"]+)"$/.exec(rest))) { name = mm[1]; label = mm[2]; }
        else if ((mm = /^(\S+)\s+as\s+(\S+)$/.exec(rest))) { label = mm[1]; name = mm[2]; }
        else if ((mm = /^"([^"]+)"$/.exec(rest))) name = mm[1];
        else name = rest.split(/\s+/)[0];
        const p = part(name, label, m[1] === 'actor');
        if (m[1] === 'actor') p.actor = true;
        continue;
      }
      if ((m = /^create\s+(?:(?:participant|actor|boundary|control|entity|database|collections|queue)\s+)?(\S+)$/.exec(t))) { creating = part(m[1]); continue; }
      if ((m = /^destroy\s+(\S+)$/.exec(t))) { top().items.push({ t: 'raw', text: `destroy ${part(m[1]).id}` }); continue; }
      if ((m = /^(alt|opt|loop|par|break|critical|group)\b\s*(.*)$/.exec(t))) {
        // (a fragment goes inside the calls that are open: they stay open)
        const f = { kind: 'frag', op: m[1], operands: [{ guard: guard(m[2]), items: [] }], line };
        if (m[1] === 'group') warn(line, `PlantUML's "group" has no frame in Wombat: its messages are kept, without the frame.`);
        top().items.push(f); stack.push(f);
        f.items = f.operands[0].items;
        continue;
      }
      if ((m = /^else\b\s*(.*)$/.exec(t))) {
        closeCalls();
        const f = top();
        if (f.kind !== 'frag') { warn(line, '"else" outside a fragment: left out.'); continue; }
        const o = { guard: guard(m[1]), items: [] };
        f.operands.push(o); f.items = o.items;
        continue;
      }
      if (/^end$/.test(t)) {
        closeCalls();
        if (top().kind === 'frag') stack.pop(); else warn(line, '"end" with no fragment open: left out.');
        continue;
      }
      if ((m = /^return\b\s*(.*)$/.exec(t))) {
        const f = top();
        if (f.kind === 'call') { f.msg.ret = clean(m[1]); stack.pop(); } else warn(line, `"return" with no call open: left out (write the call with -> before it).`);
        continue;
      }
      if ((m = /^[hr]?note\s+(?:(?:left|right)\s+of|over)\s+([^:]+?)\s*(?::\s*(.*))?$/i.exec(t))) {
        const who = part(m[1].split(',')[0].trim());
        const done = (txt) => top().items.push({ t: 'raw', text: `note ${q(txt)} on ${who.id}` });
        if (m[2] !== undefined) done(m[2]); else multi = { text: [], done };
        continue;
      }
      if ((m = /^ref\s+over\s+([^:]+?)\s*(?::\s*(.*))?$/i.exec(t))) {
        const who = m[1].split(',').map((x) => part(x.trim()).id).join(',');
        const done = (txt) => top().items.push({ t: 'raw', text: `ref ${q(txt)} over=${who}` });
        if (m[2] !== undefined) done(m[2]); else multi = { text: [], done };
        continue;
      }
      if (/^(activate|deactivate)\b/.test(t)) continue; // Wombat draws the activations from the blocks of the calls
      if (STYLE.test(t) || /^(==|\.\.\.|\|\|\||delay\b|box\b|end box)/.test(t)) { warn(line, `"${t}" is left out: Wombat has no such thing in a sequence diagram.`); continue; }
      // a message
      if ((m = /^(\[|"[^"]+"|[^\s"<>\-]+)\s*((?:[ox]|<{1,2}|\\\\|\/)?-{1,2}(?:\[[^\]]*\])?(?:>{1,2}|\\\\|\/)?[ox]?)\s*(\]|"[^"]+"|[^\s":]+)\s*(?::\s*(.*))?$/.exec(t))) {
        let a = m[1], arrow = m[2].replace(/\[[^\]]*\]/g, ''), b = m[3];
        if (a === '[' || b === ']' || /^[ox]|[ox]$/.test(arrow)) { warn(line, `"${t}": a gate, a lost or a found message is left out.`); continue; }
        if (arrow.startsWith('<')) { [a, b] = [b, a]; arrow = arrow.replace(/^<+/, (x) => '').concat(m[2].startsWith('<<') ? '>>' : '>'); }
        const A = part(a), B = part(b), txt = clean(m[4]);
        msgs++;
        const dashed = arrow.includes('--'), async = arrow.includes('>>') || /[\\/]/.test(arrow);
        if (dashed && !async && answer(A.id, B.id, txt, line)) continue;
        if (dashed) warn(line, `"${t}": a reply from ${A.id} to ${B.id}, and no call from ${B.id} to ${A.id} is open: written as a signal (->>).`);
        const msg = { t: 'msg', a: A.id, b: B.id, op: dashed || async ? '->>' : '->', text: txt, children: [], ret: null, create: creating && creating === B };
        if (creating === B) creating = null;
        top().items.push(msg);
        if (msg.op === '->' && A.id !== B.id) stack.push({ kind: 'call', msg, get items() { return msg.children; } });
        else msg.children = null;
        continue;
      }
      warn(line, `"${t}" is not understood here: left out.`);
    }
    while (stack.length > 1) { const f = top(); if (f.kind === 'call') unwind(f); stack.pop(); }
    // the text
    const outLines = order.map((p) => `${p.actor ? 'actor' : 'lifeline'} ${p.id}${p.label !== p.id ? ` ${q(p.label)}` : ''}`);
    outLines.push('');
    const write = (items, ind) => {
      for (const it of items) {
        if (it.t === 'raw') { outLines.push(ind + it.text); continue; }
        if (it.t === 'msg') {
          const head = `${ind}${it.create ? 'create ' : ''}${it.a} ${it.op} ${it.b}${it.text ? ` : ${it.text}` : ''}`;
          if (it.children && (it.children.length || it.ret !== null)) {
            outLines.push(head + ' {');
            write(it.children, ind + '  ');
            if (it.ret !== null) outLines.push(`${ind}  return${it.ret ? ` ${it.ret}` : ''}`);
            outLines.push(`${ind}}`);
          } else outLines.push(head);
          continue;
        }
        if (it.kind === 'frag') {
          const full = it.operands.filter((o) => hasMsg(o.items));
          if (it.op === 'group' || !full.length) { if (it.op !== 'group') warn(it.line, `the ${it.op} holds no message: left out.`); for (const o of it.operands) write(o.items, ind); continue; }
          it.operands.forEach((o, k) => {
            const g = o.guard ? ` [${o.guard}]` : '';
            outLines.push(k === 0 ? `${ind}${it.op}${g} {` : `${ind}} ${it.op === 'par' ? 'and' : 'else'}${g} {`);
            write(o.items, ind + '  ');
          });
          outLines.push(`${ind}}`);
        }
      }
    };
    const hasMsg = (items) => items.some((x) => x.t === 'msg' || (x.kind === 'frag' && x.operands.some((o) => hasMsg(o.items))));
    write(root.items, '');
    return { lines: outLines, count: `${order.length} lifelines, ${msgs} messages` };
  }

  // ---- class ----
  const CLASSY = /^(abstract\s+class|abstract|class|interface|enum|annotation|entity|struct|exception|protocol|dataclass|record|metaclass|stereotype)\s+(.*)$/;
  function member(raw) {
    let t = raw.trim(), stat = false;
    t = t.replace(/\{(static|classifier)\}\s*/g, () => { stat = true; return ''; }).replace(/\{abstract\}\s*/g, '').replace(/\{field\}\s*|\{method\}\s*/g, '');
    let vis = '';
    if (/^[+\-#~]/.test(t)) { vis = t[0]; t = t.slice(1).trim(); }
    let mm;
    if ((mm = /^([\w.<>\[\],? ]+?)\s+(\w+)\s*(\(.*\))\s*$/.exec(t)) && !t.includes(':')) {
      // Java: int getX(int a) -> getX(a : int) : int
      const params = mm[3].slice(1, -1).split(',').map((p) => p.trim()).filter(Boolean).map((p) => { const w = p.split(/\s+/); return w.length === 2 ? `${w[1]} : ${w[0]}` : p; });
      t = `${mm[2]}(${params.join(', ')})${mm[1] === 'void' ? '' : ` : ${mm[1]}`}`;
    } else if ((mm = /^([\w.<>\[\],?]+)\s+(\w+)$/.exec(t))) t = `${mm[2]} : ${mm[1]}`; // Java: int count -> count : int
    t = t.replace(/\s*:\s*/g, ' : ').replace(/\(\s*/, '(');
    return `${stat ? 'static ' : ''}${vis ? `${vis} ` : ''}${t}`;
  }
  function klass(lines, warn) {
    const id = namer();
    const els = new Map(), order = [], rels = [];
    let open = null, pkg = [];
    const el = (name, kw = 'class') => {
      name = unq(name);
      if (!els.has(name)) { const e = { id: id(name), label: name, kw, members: [], stereo: '' }; els.set(name, e); order.push(e); }
      return els.get(name);
    };
    for (const { t, line } of lines) {
      let m;
      if (open) {
        if (t === '}') { open = null; continue; }
        if (/^(--|==|\.\.|__)/.test(t)) continue;
        if (open.kw === 'enum') { for (const v of t.split(',').map((x) => x.trim()).filter(Boolean)) open.members.push(v.replace(/[;(].*$/, '')); continue; }
        open.members.push(member(t));
        continue;
      }
      if ((m = CLASSY.exec(t))) {
        let rest = m[2], kw = m[1].replace(/\s+/g, ' ');
        if (kw === 'abstract') kw = 'abstract class';
        if (!['class', 'abstract class', 'interface', 'enum'].includes(kw)) { warn(line, `"${m[1]}" is written as a class.`); kw = 'class'; }
        const body = /\{\s*$/.test(rest); rest = rest.replace(/\{\s*$/, '').trim();
        const inline = /\{(.*)\}\s*$/.exec(rest); if (inline) rest = rest.slice(0, inline.index).trim();
        let name, label, mm;
        if ((mm = /^"([^"]+)"\s+as\s+(\S+)(.*)$/.exec(rest))) { label = mm[1]; name = mm[2]; rest = mm[3]; }
        else if ((mm = /^(\S+)\s+as\s+"([^"]+)"(.*)$/.exec(rest))) { name = mm[1]; label = mm[2]; rest = mm[3]; }
        else if ((mm = /^("[^"]+"|\S+)(.*)$/.exec(rest))) { name = unq(mm[1]); rest = mm[2]; }
        if (/<[^<>]+>/.test(name)) { warn(line, `the template of ${name} is left out.`); name = name.replace(/<.*$/, ''); }
        const e = el(name, kw);
        e.kw = kw; if (label) e.label = label;
        const st = /<<([^>]+)>>/.exec(rest); if (st) e.stereo = st[1].trim();
        const ext = /\bextends\s+([\w.,\s]+?)(?=\s+implements|$)/.exec(rest), imp = /\bimplements\s+([\w.,\s]+)$/.exec(rest);
        if (ext) for (const x of ext[1].split(',')) rels.push({ a: e, b: el(x.trim()), op: '--|>' });
        if (imp) for (const x of imp[1].split(',')) rels.push({ a: e, b: el(x.trim(), 'interface'), op: '..|>' });
        if (inline) for (const x of inline[1].split(/;|,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean)) e.members.push(kw === 'enum' ? x : member(x));
        if (body) open = e;
        continue;
      }
      if ((m = /^(package|namespace|folder|frame|rectangle|node)\s+.*\{\s*$/.exec(t))) { pkg.push(line); warn(line, `the ${m[1]} is left out; what it holds is kept.`); continue; }
      if (t === '}' && pkg.length) { pkg.pop(); continue; }
      if ((m = ARROW.exec(t)) && /[-.]/.test(m[3])) { relation(m, line); continue; }
      if (/^note\b/.test(t) || STYLE.test(t) || /^end\s*note$/.test(t)) { warn(line, `"${t}" is left out.`); continue; }
      warn(line, `"${t}" is not understood here: left out.`);
    }
    function relation(m, line) {
      let a = unq(m[1]), b = unq(m[5]), ma = m[2] || '', mb = m[4] || '';
      let arrow = plainArrow(m[3]);
      const dotted = arrow.includes('.');
      let L = (/^(<\||[<*o#x+}^])/.exec(arrow) || [''])[0], R = (/(\|>|[>*o#x+{^])$/.exec(arrow) || [''])[0];
      if (['#', '}', '{', '^'].includes(L) || ['#', '}', '{', '^'].includes(R)) { warn(line, `"${m[3]}": this end of a line is written as a plain end.`); if (['#', '}', '{', '^'].includes(L)) L = ''; if (['#', '}', '{', '^'].includes(R)) R = ''; }
      // the head of a generalization or an arrow on the left: turn the line around
      if ((L === '<|' || L === '<') && !R) { [a, b] = [b, a]; [ma, mb] = [mb, ma]; R = L === '<|' ? '|>' : '>'; L = ''; }
      const op = `${L}${dotted ? '..' : '--'}${R}`;
      const lab = m[6] ? ` : ${clean(m[6])}` : '';
      rels.push({ a: el(a), b: el(b), op, ma, mb, lab });
    }
    const outLines = [];
    for (const e of order) {
      const head = `${e.kw} ${e.id}${e.label !== e.id ? ` ${q(e.label)}` : ''}${e.stereo ? ` <<${e.stereo}>>` : ''}`;
      if (!e.members.length) outLines.push(head);
      else if (e.kw === 'enum') outLines.push(`${head} { ${e.members.join(', ')} }`);
      else { outLines.push(`${head} {`); for (const x of e.members) outLines.push(`  ${x}`); outLines.push('}'); }
    }
    outLines.push('');
    for (const r of rels) outLines.push(`${r.a.id}${r.ma ? ` ${r.ma}` : ''} ${r.op}${r.mb ? ` ${r.mb}` : ''} ${r.b.id}${r.lab || ''}`);
    return { lines: outLines, count: `${order.length} classes, ${rels.length} lines` };
  }

  // ---- use case ----
  function usecase(lines, warn) {
    const id = namer();
    const actors = new Map(), cases = new Map(), order = [], rels = [], subjects = [];
    let subj = null;
    const actor = (name, alias) => {
      const key = alias || name;
      if (actors.has(key)) return actors.get(key);
      const a = { id: id(key), label: name, kind: 'actor' }; actors.set(key, a); if (alias) actors.set(name, a); order.push(a); return a;
    };
    const uc = (text, alias) => {
      const key = alias || text;
      if (cases.has(key)) return cases.get(key);
      const u = { id: id(alias || text), label: text, kind: 'usecase', subj }; cases.set(key, u); if (alias) cases.set(text, u); (subj ? subj.items : order).push(u); return u;
    };
    // a name in a line: (Text), :Actor:, "x", or an alias
    const ref = (s) => {
      let m;
      if ((m = /^\((.+)\)$/.exec(s))) return uc(m[1].trim());
      if ((m = /^:(.+):$/.exec(s))) return actor(m[1].trim());
      s = unq(s);
      return actors.get(s) || cases.get(s) || (subjects.find((x) => x.name === s) || null) || actor(s);
    };
    for (const { t, line } of lines) {
      let m;
      if ((m = /^actor\s+(?:"([^"]+)"|:([^:]+):|(\S+))(?:\s+as\s+(\S+))?/.exec(t))) { actor(m[1] || m[2] || m[3], m[4]); continue; }
      if ((m = /^:([^:]+):(?:\s+as\s+(\S+))?\s*$/.exec(t))) { actor(m[1].trim(), m[2]); continue; }
      if ((m = /^usecase\s+(?:\(([^)]+)\)|"([^"]+)"|(\S+))(?:\s+as\s+(?:"([^"]+)"|(\S+)))?/.exec(t))) {
        if (m[3] && m[4]) uc(m[4], m[3]); else uc(m[1] || m[2] || m[3], m[5]);
        continue;
      }
      if ((m = /^\(([^)]+)\)(?:\s+as\s+(\S+))?\s*$/.exec(t))) { uc(m[1].trim(), m[2]); continue; }
      if ((m = /^(rectangle|package|frame|folder|node)\s+(?:"([^"]+)"|(\S+))(?:\s+as\s+(\S+))?\s*\{\s*$/.exec(t))) {
        const name = m[4] || m[2] || m[3];
        subj = { name, label: m[2] || m[3], id: id(name), items: [], line };
        subjects.push(subj); order.push({ kind: 'subject', s: subj });
        continue;
      }
      if (t === '}') { subj = null; continue; }
      const r = /^(\(.+?\)|:.+?:|"[^"]+"|[^\s"]+)\s*((?:<\||[<*o])?[-.]+(?:\[[^\]]*\])?(?:left|right|up|down|le|ri|do|u|d|l|r)?[-.]*(?:\|>|[>*o])?)\s*(\(.+?\)|:.+?:|"[^"]+"|[^\s"]+)\s*(?::\s*(.*))?$/.exec(t);
      if (r && /[-.]/.test(r[2])) {
        let a = ref(r[1]), b = ref(r[3]), arrow = plainArrow(r[2]);
        const lab = clean(r[4]);
        if (arrow.startsWith('<|')) [a, b] = [b, a];
        else if (arrow.startsWith('<') && !arrow.endsWith('>')) [a, b] = [b, a];
        const kw = /<<\s*(include|extend)\s*>>/i.exec(lab) || (/^(include|extend)$/i.exec(lab));
        if (arrow.includes('|>') || arrow.startsWith('<|')) rels.push(`${a.id} --|> ${b.id}`);
        else if (kw) rels.push(`${a.id} ..> ${b.id} <<${kw[1].toLowerCase()}>>`);
        else if (a.kind !== b.kind) rels.push(`${a.id} -- ${b.id}${lab ? ` : ${lab}` : ''}`);
        else rels.push(`${a.id} ${arrow.includes('.') ? '..>' : '-->'} ${b.id}${lab ? ` : ${lab}` : ''}`);
        continue;
      }
      if (/^note\b/.test(t) || STYLE.test(t) || /^end\s*note$/.test(t)) { warn(line, `"${t}" is left out.`); continue; }
      warn(line, `"${t}" is not understood here: left out.`);
    }
    const outLines = [];
    const decl = (x, ind) => outLines.push(`${ind}${x.kind} ${x.id}${x.label !== x.id ? ` ${q(x.label)}` : ''}`);
    for (const x of order) {
      if (x.kind === 'subject') {
        const s = x.s;
        const inside = s.items.filter((i) => i.kind === 'usecase');
        for (const i of s.items) if (i.kind === 'actor') { warn(s.line, `the actor ${i.id} is outside the subject in UML: it is written before it.`); decl(i, ''); }
        outLines.push(`subject ${s.id}${s.label !== s.id ? ` ${q(s.label)}` : ''} {`);
        for (const i of inside) decl(i, '  ');
        outLines.push('}');
      } else decl(x, '');
    }
    outLines.push('', ...rels);
    return { lines: outLines, count: `${actors.size ? new Set(actors.values()).size : 0} actors, ${new Set(cases.values()).size} use cases, ${rels.length} lines` };
  }

  // ---- activity (the new syntax) ----
  function activity(lines, warn) {
    const nodes = [], edges = [], lanes = [];
    let lane = null, n = 0, tails = [], nextLabel = '';
    const frames = [];
    const node = (kind, label, name) => { const x = { id: name || `${kind[0]}${++n}`, kind, label, lane }; nodes.push(x); return x; };
    const link = (to) => { for (const t of tails) edges.push({ a: t.id, b: to.id, guard: t.guard || '', label: t.guard ? '' : (t.label || nextLabel) }); nextLabel = ''; };
    const go = (x) => { link(x); tails = [{ id: x.id }]; };
    // the merge where a loop comes back: the one an endif just made, if the flow is there and nothing leaves it yet
    const loopMerge = () => {
      const only = tails.length === 1 && !tails[0].guard && !tails[0].label && nodes.find((x) => x.id === tails[0].id);
      if (only && only.kind === 'merge' && !edges.some((e) => e.a === only.id)) return only;
      const mg = node('merge', ''); link(mg); return mg;
    };
    let starts = 0, ends = 0;
    for (let i = 0; i < lines.length; i++) {
      let { t, line } = lines[i];
      let m;
      if (/^\(\*\)|-->\s*\(\*\)/.test(t)) { warn(line, 'the old activity syntax ((*) --> "A") is not read: write it in the new one (start, :A;, stop).'); continue; }
      if ((m = /^\|(?:#\w+\|)?([^|]+)\|$/.exec(t))) { lane = m[1].trim(); if (!lanes.includes(lane)) lanes.push(lane); continue; }
      if (t === 'start') { const x = node('initial', '', starts++ ? `start${starts}` : 'start'); tails = [{ id: x.id }]; continue; }
      if (t === 'stop' || t === 'end') { const x = node('final', '', ends++ ? `done${ends}` : 'done'); link(x); tails = []; continue; }
      if (t === 'kill' || t === 'detach') { const x = node('flowfinal', ''); link(x); tails = []; continue; }
      if (t.startsWith(':')) {
        let txt = t.slice(1);
        while (!/[;|<>\]}/]$/.test(txt) && i + 1 < lines.length) txt += ' ' + lines[++i].t;
        const x = node('action', clean(txt.slice(0, -1)));
        go(x); continue;
      }
      if ((m = /^->\s*(.*?);?$/.exec(t))) { nextLabel = clean(m[1]); for (const tl of tails) if (!tl.guard) tl.label = nextLabel; continue; }
      if ((m = /^if\s*\((.*?)\)\s*(?:is\s*\((.*?)\)\s*)?then\s*(?:\((.*)\))?\s*$/.exec(t)) || (m = /^if\s*\((.*)\)\s*$/.exec(t))) {
        if (m[3] !== undefined) m[2] = m[3];
        const d = node('decision', clean(m[1])); link(d);
        const f = { kind: 'if', d, done: [], els: false };
        frames.push(f); tails = [{ id: d.id, guard: `[${guard(m[2] || m[1])}]` }];
        continue;
      }
      if ((m = /^else\s*if\s*\((.*?)\)\s*(?:then\s*(?:\((.*)\))?)?\s*$/.exec(t))) { const f = frames[frames.length - 1]; if (!f || f.kind !== 'if') { warn(line, '"elseif" outside an if: left out.'); continue; } f.done.push(...tails); tails = [{ id: f.d.id, guard: `[${guard(m[2] && m[2] !== 'yes' ? m[2] : m[1])}]` }]; continue; }
      if ((m = /^else\s*(?:\((.*)\))?$/.exec(t))) { const f = frames[frames.length - 1]; if (!f || f.kind !== 'if') { warn(line, '"else" outside an if: left out.'); continue; } f.done.push(...tails); f.els = true; tails = [{ id: f.d.id, guard: `[${m[1] ? guard(m[1]) : 'else'}]` }]; continue; }
      if (/^end\s*if$/.test(t)) {
        const f = frames.pop(); if (!f || f.kind !== 'if') { warn(line, '"endif" with no if: left out.'); if (f) frames.push(f); continue; }
        const all = f.done.concat(tails, f.els ? [] : [{ id: f.d.id, guard: '[else]' }]);
        if (all.length > 1) { const mg = node('merge', ''); tails = all; link(mg); tails = [{ id: mg.id }]; } else tails = all;
        continue;
      }
      if ((m = /^while\s*\((.*?)\)\s*(?:is\s*\((.*)\))?\s*$/.exec(t))) {
        const mg = loopMerge();
        const d = node('decision', clean(m[1])); tails = [{ id: mg.id }]; link(d);
        frames.push({ kind: 'while', mg, d }); tails = [{ id: d.id, guard: `[${guard(m[2] || m[1])}]` }];
        continue;
      }
      if ((m = /^end\s*while\s*(?:\((.*)\))?$/.exec(t))) {
        const f = frames.pop(); if (!f || f.kind !== 'while') { warn(line, '"endwhile" with no while: left out.'); if (f) frames.push(f); continue; }
        link(f.mg); tails = [{ id: f.d.id, guard: `[${m[1] ? guard(m[1]) : 'else'}]` }];
        continue;
      }
      if (t === 'repeat') { const mg = loopMerge(); tails = [{ id: mg.id }]; frames.push({ kind: 'repeat', mg }); continue; }
      if ((m = /^repeat\s*while\s*(?:\((.*?)\))?\s*(?:is\s*\((.*?)\))?\s*(?:not\s*\((.*?)\))?\s*$/.exec(t))) {
        const f = frames.pop(); if (!f || f.kind !== 'repeat') { warn(line, '"repeat while" with no repeat: left out.'); if (f) frames.push(f); continue; }
        const d = node('decision', clean(m[1])); link(d);
        edges.push({ a: d.id, b: f.mg.id, guard: `[${guard(m[2] || m[1] || 'again')}]`, label: '' });
        tails = [{ id: d.id, guard: `[${m[3] ? guard(m[3]) : 'else'}]` }];
        continue;
      }
      if (t === 'fork' || t === 'split') { const fk = node('fork', ''); link(fk); tails = [{ id: fk.id }]; frames.push({ kind: 'fork', fk, done: [] }); continue; }
      if (t === 'fork again' || t === 'split again') { const f = frames[frames.length - 1]; if (!f || f.kind !== 'fork') { warn(line, `"${t}" with no fork: left out.`); continue; } f.done.push(...tails); tails = [{ id: f.fk.id }]; continue; }
      if (/^end\s*(fork|merge|split)\b/.test(t)) {
        const f = frames.pop(); if (!f || f.kind !== 'fork') { warn(line, `"${t}" with no fork: left out.`); if (f) frames.push(f); continue; }
        const j = node('join', ''); tails = f.done.concat(tails); link(j); tails = [{ id: j.id }];
        continue;
      }
      if (/^(floating\s+)?note\b/.test(t)) { warn(line, 'a note is left out.'); while (!/[:]/.test(t) && i + 1 < lines.length && !/^end\s*note$/.test(lines[i + 1].t)) i++; if (!/:/.test(t) && i + 1 < lines.length) i++; continue; }
      if (STYLE.test(t) || /^(partition|group|package|rectangle)\b|^\}$|^detach$/.test(t)) { warn(line, `"${t}" is left out.`); continue; }
      warn(line, `"${t}" is not understood here: left out.`);
    }
    // a flow that stops at a join, a merge or a decision ends at a final node
    if (tails.length && tails.some((tl) => ['join', 'merge', 'decision', 'fork'].includes(nodes.find((x) => x.id === tl.id).kind))) { const x = node('final', '', ends++ ? `done${ends}` : 'done'); link(x); }
    if (lanes.length) for (const x of nodes) if (!x.lane) x.lane = lanes[0];
    const outLines = [];
    const decl = (x) => `${x.kind}${x.id ? ` ${x.id}` : ''}${x.kind === 'action' || (x.kind === 'decision' && x.label) ? ` ${q(x.label)}` : ''}`;
    if (lanes.length) {
      const id = namer();
      for (const l of lanes) { outLines.push(`partition ${id(l)}${id(l) !== l ? ` ${q(l)}` : ''} {`); for (const x of nodes.filter((y) => y.lane === l)) outLines.push(`  ${decl(x)}`); outLines.push('}'); }
    } else for (const x of nodes) outLines.push(decl(x));
    outLines.push('');
    for (const e of edges) outLines.push(`${e.a} -> ${e.b}${e.guard ? ` ${e.guard}` : ''}${e.label ? ` : ${e.label}` : ''}`);
    return { lines: outLines, count: `${nodes.length} nodes, ${edges.length} flows` };
  }

  // ---- state ----
  const PSEUDO = { choice: 'choice', fork: 'fork', join: 'join', end: 'final', entrypoint: 'entrypoint', exitpoint: 'exitpoint', history: 'history', 'history*': 'deephistory', inputpin: 'entrypoint', outputpin: 'exitpoint', expansioninput: 'entrypoint', expansionoutput: 'exitpoint' };
  function state(lines, warn) {
    const id = namer();
    const states = new Map();
    const root = { kind: 'root', items: [], trans: [], uses: new Set() };
    const stack = [root];
    const top = () => stack[stack.length - 1];
    const st = (name, scope) => {
      name = unq(name);
      if (states.has(name)) return states.get(name);
      const s = { id: id(name), label: name, kind: 'state', acts: [], scope: scope || top(), items: [], trans: [], uses: new Set(), regions: null };
      states.set(name, s); s.scope.items.push(s);
      return s;
    };
    const end = (s, side) => {
      // [*] is the initial (as the start) or the final (as the end) of the state it is written in; [H] its history
      if (s === '[*]') { top().uses.add(side === 'a' ? 'initial' : 'final'); return side === 'a' ? 'initial' : 'final'; }
      if (s === '[H]' || s === '[H*]') { const w = s === '[H]' ? 'history' : 'deephistory'; top().uses.add(w); return w; }
      const m = /^(\w+)\[(H\*?)\]$/.exec(s);
      if (m) { warn(0, `the history of another state (${s}) is written as the history of this one.`); return 'history'; }
      return st(s).id;
    };
    for (let i = 0; i < lines.length; i++) {
      const { t, line } = lines[i];
      let m;
      if (t === '}') {
        if (stack.length > 1) {
          const s = stack.pop();
          if (s.regions) { s.regions.push({ items: s.items, trans: s.trans, uses: s.uses }); }
        } else warn(line, '"}" with no state open: left out.');
        continue;
      }
      if (t === '--' || t === '||') {
        const s = top(); if (s.kind === 'root') { warn(line, `"${t}" outside a state: left out.`); continue; }
        s.regions = s.regions || [];
        s.regions.push({ items: s.items, trans: s.trans, uses: s.uses });
        s.items = []; s.trans = []; s.uses = new Set();
        continue;
      }
      if ((m = /^state\s+(?:"([^"]+)"\s+as\s+(\S+)|(\S+)\s+as\s+"([^"]+)"|(\S+))\s*(.*)$/.exec(t))) {
        const name = m[2] || m[3] || m[5], label = m[1] || m[4];
        let rest = m[6].replace(/#\S+/g, '').replace(/##\[\w+\]\S*/g, '').trim();
        const s = st(name);
        if (label) s.label = label;
        const ps = /<<\s*(\w+\*?)\s*>>/.exec(rest);
        if (ps) { const k = PSEUDO[ps[1].toLowerCase()]; if (k) s.kind = k; else warn(line, `<<${ps[1]}>> is left out.`); rest = rest.replace(ps[0], '').trim(); }
        if (rest.startsWith(':')) { act(s, rest.slice(1), line); continue; }
        if (rest.endsWith('{')) stack.push(s);
        continue;
      }
      const r = /^(\[\*\]|\[H\*?\]|[\w.]+(?:\[H\*?\])?|"[^"]+")\s*([-.]+(?:\[[^\]]*\])?(?:left|right|up|down|le|ri|do|u|d|l|r)?[-.]*>)\s*(\[\*\]|\[H\*?\]|[\w.]+(?:\[H\*?\])?|"[^"]+")\s*(?::\s*(.*))?$/.exec(t);
      if (r) { top().trans.push(`${end(r[1], 'a')} -> ${end(r[3], 'b')}${r[4] ? ` : ${clean(r[4])}` : ''}`); continue; }
      if ((m = /^(\w+)\s*:\s*(.*)$/.exec(t))) { act(st(m[1]), m[2], line); continue; }
      if (/^note\b/.test(t) || STYLE.test(t) || /^end\s*note$/.test(t)) { warn(line, `"${t}" is left out.`); continue; }
      warn(line, `"${t}" is not understood here: left out.`);
    }
    function act(s, text, line) {
      text = clean(text);
      if (/^(entry|exit|do)\b/.test(text) || text.includes('/')) {
        if (!text.includes('/')) text = text.replace(/^(entry|exit|do)\s*:?\s*/, '$1 / ');
        s.acts.push(text);
      } else warn(line, `"${text}": the text of ${s.id} is left out (Wombat writes activities as entry / x, do / y).`);
    }
    const outLines = [];
    const writeScope = (sc, ind) => {
      for (const w of ['initial', 'history', 'deephistory']) if (sc.uses.has(w)) outLines.push(`${ind}${w}`);
      for (const s of sc.items) writeState(s, ind);
      if (sc.uses.has('final')) outLines.push(`${ind}final`);
      for (const x of sc.trans) outLines.push(ind + x);
    };
    const writeState = (s, ind) => {
      if (s.kind !== 'state') { outLines.push(`${ind}${s.kind} ${s.id}`); return; }
      const head = `${ind}state ${s.id}${s.label !== s.id ? ` ${q(s.label)}` : ''}`;
      const inner = s.regions ? s.regions.concat(s.items.length || s.trans.length ? [{ items: s.items, trans: s.trans, uses: s.uses }] : []) : null;
      if (!s.acts.length && !s.items.length && !s.trans.length && !s.uses.size && !inner) { outLines.push(head); return; }
      outLines.push(`${head} {`);
      for (const a of s.acts) outLines.push(`${ind}  ${a}`);
      if (inner) inner.forEach((rg, k) => { outLines.push(`${ind}  region r${k + 1} {`); writeScope(rg, ind + '    '); outLines.push(`${ind}  }`); });
      else writeScope(s, ind + '  ');
      outLines.push(`${ind}}`);
    };
    writeScope(root, '');
    const nT = [...states.values()].reduce((k, s) => k + s.trans.length, root.trans.length);
    return { lines: outLines, count: `${states.size} states, ${nT} transitions` };
  }

  // ---- component ----
  function component(lines, warn) {
    const id = namer();
    const comps = new Map(), ifaces = new Map(), order = [], rels = [];
    const stack = [{ items: order }];
    const top = () => stack[stack.length - 1];
    const comp = (name, label) => {
      name = unq(name);
      if (comps.has(name)) return comps.get(name);
      const c = { id: id(name), label: label || name, kind: 'component', provides: [], requires: [], items: [] };
      comps.set(name, c); if (label) comps.set(label, c); top().items.push(c); return c;
    };
    const iface = (name, label) => {
      name = unq(name);
      if (ifaces.has(name)) return ifaces.get(name);
      const f = { id: id(name), label: label || name, kind: 'interface', by: [], need: [] };
      ifaces.set(name, f); if (label) ifaces.set(label, f); return f;
    };
    const ref = (s) => {
      let m;
      if ((m = /^\[(.+)\]$/.exec(s))) return comp(m[1].trim());
      if ((m = /^\(\)\s*(.+)$/.exec(s))) return iface(m[1].trim());
      s = unq(s);
      return comps.get(s) || ifaces.get(s) || comp(s);
    };
    for (const { t, line } of lines) {
      let m;
      if ((m = /^(?:component\s+)?\[([^\]]+)\](?:\s+as\s+(\S+))?\s*(\{)?\s*$/.exec(t)) || (m = /^component\s+(?:"([^"]+)"|(\S+))(?:\s+as\s+(\S+))?.*?(\{)?\s*$/.exec(t))) {
        let c;
        if (t.startsWith('component') && !t.startsWith('component [')) c = m[3] ? comp(m[3], m[1] || m[2]) : comp(m[1] || m[2]);
        else c = m[2] ? comp(m[2], m[1]) : comp(m[1]);
        if (/\{\s*$/.test(t)) stack.push(c);
        continue;
      }
      if ((m = /^(?:interface|\(\))\s+(?:"([^"]+)"|(\S+))(?:\s+as\s+(\S+))?/.exec(t))) { if (m[3]) iface(m[3], m[1] || m[2]); else iface(m[1] || m[2]); continue; }
      if ((m = /^(package|node|folder|frame|cloud|rectangle|database)\s+(?:"([^"]+)"|(\S+))(?:\s+as\s+(\S+))?\s*\{\s*$/.exec(t))) {
        if (m[1] !== 'package') warn(line, `the ${m[1]} is written as a package.`);
        const name = m[4] || m[2] || m[3];
        const p = { id: id(name), label: m[2] || m[3], kind: 'package', items: [] };
        top().items.push(p); stack.push(p);
        continue;
      }
      if ((m = /^database\s+(?:"([^"]+)"|(\S+))(?:\s+as\s+(\S+))?\s*$/.exec(t))) { warn(line, 'the database is written as a component <<database>>.'); const c = m[3] ? comp(m[3], m[1] || m[2]) : comp(m[1] || m[2]); c.stereo = 'database'; continue; }
      if (t === '}') { if (stack.length > 1) stack.pop(); continue; }
      const r = /^(\[[^\]]+\]|\(\)\s*\S+|"[^"]+"|[^\s"]+)\s*((?:[<o*])?[-.]+(?:\[[^\]]*\])?(?:left|right|up|down|le|ri|do|u|d|l|r)?[-.]*(?:\(|[>o*])?)\s*(\[[^\]]+\]|\(\)\s*\S+|"[^"]+"|[^\s"]+)\s*(?::\s*(.*))?$/.exec(t);
      if (r && /[-.]/.test(r[2])) {
        let a = ref(r[1]), b = ref(r[3]), arrow = plainArrow(r[2]);
        if (arrow.startsWith('<')) [a, b] = [b, a];
        if (a.kind === 'interface' && b.kind !== 'interface') [a, b] = [b, a];
        const lab = clean(r[4]);
        if (b.kind === 'interface' && a.kind === 'component') {
          // a plain line: the component offers it; an arrow or a cup -( : it needs it
          if (/[>(]$/.test(arrow) || arrow.startsWith('<')) { if (!a.requires.includes(b)) a.requires.push(b); b.need.push(a); }
          else { if (!a.provides.includes(b)) a.provides.push(b); b.by.push(a); }
          continue;
        }
        const dotted = arrow.includes('.');
        rels.push(`${a.id} ${dotted ? '..>' : arrow.includes('>') ? '-->' : '--'} ${b.id}${lab ? ` : ${lab}` : ''}`);
        continue;
      }
      if (/^note\b/.test(t) || STYLE.test(t) || /^end\s*note$/.test(t)) { warn(line, `"${t}" is left out.`); continue; }
      warn(line, `"${t}" is not understood here: left out.`);
    }
    // an interface both offered and needed: the assembly, a line from who needs it to who offers it
    for (const f of new Set(ifaces.values())) for (const a of f.need) for (const b of f.by) rels.push(`${a.id} -- ${b.id} : ${f.id}`);
    const outLines = [];
    const write = (x, ind) => {
      const head = `${ind}${x.kind} ${x.id}${x.label !== x.id ? ` ${q(x.label)}` : ''}${x.stereo ? ` <<${x.stereo}>>` : ''}`;
      const inner = x.kind === 'component' ? x.provides.map((f) => `provides ${f.id}`).concat(x.requires.map((f) => `requires ${f.id}`)) : [];
      if (!inner.length && !x.items.length) { outLines.push(head); return; }
      outLines.push(`${head} {`);
      for (const l of inner) outLines.push(`${ind}  ${l}`);
      for (const y of x.items) write(y, ind + '  ');
      outLines.push(`${ind}}`);
    };
    for (const x of order) write(x, '');
    outLines.push('', ...rels);
    return { lines: outLines, count: `${new Set(comps.values()).size} components, ${new Set(ifaces.values()).size} interfaces, ${rels.length} lines` };
  }

  W.plantuml = { fromPlantuml, kindOf };
})(globalThis.Wombat = globalThis.Wombat || {});
