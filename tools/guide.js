#!/usr/bin/env node
/* Wombat — the pictures and the checks of the guide (docs/guide/).

   A block ```wombat that starts with "diagram" (comments may come first) is a whole diagram. Marks on the lines just
   before it, as HTML comments, say what to do with it:

     <!-- picture: free-shapes -->            its picture is docs/guide/img/free-shapes.svg (the letters as curves,
                                              the same on every computer); the chapter shows it with ![…](img/…)
     <!-- picture: talk-a side=a -->          the same, with another version chosen (as --use side=a)
     <!-- expect: error: "Ordr" is not … --> it must give this message (the start of it, after file:line:col)
     <!-- file: examples/deploy.wombat -->    the block is that file, the same text

   Every whole diagram must give no error or warning but the ones it expects. A block that does not start with
   "diagram" is a piece of a diagram, and is not checked (it is in a chapter that shows it whole).

   The other checks:
   - every picture is up to date, and img/ has no picture that no chapter draws;
   - under each picture, the link "▶ Open in the studio" carries the code of its example (js/studio/link.js);
   - every link from a chapter to a file leads to a file that exists, and to a heading that exists in it;
   - the reference (reference.md) names every option of the command line and every kind of diagram.

     npm run guide                    writes the pictures and the links "▶ Open in the studio" again
     node tools/guide.js --check      checks everything and writes nothing (npm test uses it) */
'use strict';
const fs = require('fs');
const path = require('path');
const { W } = require('../cli/runtime');

const ROOT = path.join(__dirname, '..');
const GUIDE = path.join(ROOT, 'docs', 'guide');
const IMG = path.join(GUIDE, 'img');
const check = process.argv.includes('--check');
const problems = [];
const OPEN = '▶ Open in the studio';
const LINK_RE = /^\[▶ Open in the studio\]\((\S+)\)$/;
const say = (file, line, msg) => problems.push(`docs/guide/${file}:${line}: ${msg}`);
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
// the pages of the guide, in its folders too (start/, uml/…): paths from docs/guide, with /
const walk = (dir, rel = '') => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? (d.name === 'img' ? [] : walk(path.join(dir, d.name), `${rel}${d.name}/`)) : d.name.endsWith('.md') ? [`${rel}${d.name}`] : []));
const chapters = walk(GUIDE).sort();
const svgs = (dir, rel = '') => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? svgs(path.join(dir, d.name), `${rel}${d.name}/`) : d.name.endsWith('.svg') ? [`${rel}${d.name}`] : [])) : []);

// the code blocks of a chapter: { lang, code, line (of the first line of code), marks: [{ kind, rest }] }
function blocks(text) {
  const out = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = /^```(\w*)\s*$/.exec(lines[i]);
    if (!m) continue;
    let j = i + 1;
    while (j < lines.length && !/^```\s*$/.test(lines[j])) j++;
    const marks = [];
    for (let k = i - 1; k >= 0 && /^<!--.*-->\s*$/.test(lines[k]); k--) {
      const d = /^<!--\s*(picture|expect|file):\s*(.*?)\s*-->\s*$/.exec(lines[k]);
      if (d) marks.unshift({ kind: d[1], rest: d[2], line: k + 1 });
    }
    out.push({ lang: m[1], code: lines.slice(i + 1, j).join('\n') + '\n', line: i + 2, marks });
    i = j;
  }
  return out;
}

// the text of a chapter without its code blocks (a "# comment" in a block is not a heading)
function prose(text) {
  let inCode = false;
  return text.split('\n').map((l) => { if (/^```/.test(l)) { inCode = !inCode; return ''; } return inCode ? '' : l; });
}

// the anchor GitHub gives a heading: lower case, no punctuation, spaces as dashes
const slug = (h) => h.trim().toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-');
const headings = new Map();
function anchorsOf(file) {
  if (!headings.has(file)) {
    const seen = new Map(), out = new Set();
    for (const l of prose(read(file))) {
      const m = /^#{1,6}\s+(.*)$/.exec(l);
      if (!m) continue;
      const s = slug(m[1]), n = seen.get(s) || 0;
      out.add(n ? `${s}-${n}` : s);
      seen.set(s, n + 1);
    }
    headings.set(file, out);
  }
  return headings.get(file);
}

const pictures = new Map(); // name -> chapter
const shownAll = []; // [chapter, name]: the pictures shown, made in this chapter or in another
const noCode = (l) => l.replace(/`[^`]*`/g, ''); // a link in backticks is an example, not a link
for (const ch of chapters) {
  const text = read(path.join(GUIDE, ch));
  // a picture shown: ![…](img/x.svg), or ![…](../img/uml/x.svg) from a folder; its name is its path in img/, without .svg
  const here = path.dirname(path.join(GUIDE, ch));
  const up = '../'.repeat(ch.split('/').length - 1);
  const shown = new Set([...prose(text).map(noCode).join('\n').matchAll(/!\[[^\]]*\]\(([^)\s]*img\/[\w./-]+)\.svg\)/g)].map((m) => path.relative(IMG, path.resolve(here, m[1])).replace(/\\/g, '/')));
  for (const name of shown) shownAll.push([ch, name]);

  // the examples
  const links = []; // { name, code }: a link "Open in the studio" goes under each picture made here
  for (const b of blocks(text)) {
    const whole = /^(\s*#.*\n|\s*\n)*diagram\s/.test(b.code);
    if (b.lang !== 'wombat') {
      if (whole && !b.lang) say(ch, b.line, 'this block is a whole diagram: mark it ```wombat, so the guide checks it (or ```text, when it is not one)');
      continue;
    }
    if (!whole) {
      if (b.marks.length) say(ch, b.marks[0].line, 'a mark goes only before a whole diagram (a block that starts with "diagram")');
      continue;
    }
    const file = b.marks.find((m) => m.kind === 'file');
    if (file) {
      const p = path.join(ROOT, file.rest);
      if (!fs.existsSync(p)) say(ch, file.line, `${file.rest} does not exist`);
      else if (read(p) !== b.code) say(ch, file.line, `the block is not the same as ${file.rest}: copy the file again`);
    }
    const r = W.run(b.code, ch);
    const got = r.errors.concat(r.warnings).map((d) => `${d.level}: ${d.msg}`);
    const want = b.marks.filter((m) => m.kind === 'expect').map((m) => m.rest);
    for (const g of got) if (!want.some((w) => g.startsWith(w))) say(ch, b.line, `the example gives "${g}". Fix it, or mark it <!-- expect: ${g.slice(0, 60)}… -->`);
    for (const w of want) if (!got.some((g) => g.startsWith(w))) say(ch, b.line, `the example does not give the message it expects: ${w}`);
    for (const pic of b.marks.filter((m) => m.kind === 'picture')) {
      const [name, ...uses] = pic.rest.split(/\s+/);
      const use = {};
      for (const u of uses) { const m = /^([\w-]+)=([\w-]+)$/.exec(u); if (m) use[m[1]] = m[2]; else say(ch, pic.line, `"${u}" is not a version to draw: write name=version, as side=a`); }
      if (!/^([\w-]+\/)*[\w-]+$/.test(name)) { say(ch, pic.line, `"${name}" is not a good picture name: use letters, digits and - (and / for a folder: uml/class-members)`); continue; }
      if (pictures.has(name)) { say(ch, pic.line, `the picture ${name} is already made in ${pictures.get(name)}: give this one another name`); continue; }
      pictures.set(name, ch);
      links.push({ name, code: b.code, line: pic.line });
      if (!shown.has(name)) say(ch, pic.line, `show the picture below the example: ![what it shows](${up}img/${name}.svg)`);
      const rp = uses.length ? W.run(b.code, ch, { use }) : r;
      if (uses.length) for (const d of rp.errors) say(ch, pic.line, `with ${uses.join(' ')}: ${d.msg}`);
      if (!rp.svg) { say(ch, pic.line, `the example has errors, so it has no picture ${name}`); continue; }
      const svg = W.textToCurves(rp.svg), dest = path.join(IMG, `${name}.svg`);
      const have = fs.existsSync(dest) ? fs.readFileSync(dest, 'utf8') : null;
      if (have === svg) continue;
      if (check) say(ch, pic.line, `the picture img/${name}.svg is ${have === null ? 'missing' : 'old'}: run npm run guide`);
      else { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, svg); console.log(`docs/guide/img/${name}.svg`); }
    }
  }

  // the links
  prose(text).forEach((l, i) => {
    for (const m of noCode(l).matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:)/.test(target)) continue;
      const [file, anchor] = target.split('#');
      const p = file ? path.resolve(here, file) : path.join(GUIDE, ch);
      if (!fs.existsSync(p)) { say(ch, i + 1, `the link ${target} leads to no file`); continue; }
      if (anchor && p.endsWith('.md') && !anchorsOf(p).has(anchor)) say(ch, i + 1, `the link ${target}: ${path.basename(p)} has no heading "#${anchor}"`);
    }
  });

  // the link "Open in the studio" under each picture made here: it carries the code of the example (js/studio/link.js)
  const lines = text.split('\n');
  let changed = false;
  for (const k of links) {
    const at = lines.findIndex((l) => l.includes(`(${up}img/${k.name}.svg)`) && /^!\[/.test(l.trim()));
    if (at < 0) continue; // "show the picture below the example" is said above
    const want = `[${OPEN}](${W.link.encodeSync(k.code, k.name.replace(/\//g, '-'))})`;
    const next = lines[at + 1] === '' ? at + 2 : -1;
    const have = next > 0 ? LINK_RE.exec(lines[next] || '') : null;
    let good = false;
    if (have) { const l = W.link.parse(have[1].slice(have[1].indexOf('#'))); try { good = !!l && l.name === k.name.replace(/\//g, '-') && W.link.decodeSync(l.data) === k.code; } catch (e) { good = false; } }
    if (good) continue;
    if (check) { say(ch, at + 1, `the link "${OPEN}" under img/${k.name}.svg is ${have ? 'old' : 'missing'}: run npm run guide`); continue; }
    if (have) lines[next] = want; else lines.splice(at + 1, 0, '', want);
    changed = true;
  }
  if (changed) { fs.writeFileSync(path.join(GUIDE, ch), lines.join('\n')); console.log(`docs/guide/${ch}: the links "${OPEN}"`); }
}

// a picture shown must be made by an example (here or in another chapter)
for (const [ch, name] of shownAll) if (!pictures.has(name)) say(ch, 1, `img/${name}.svg is shown, but no example makes it: add <!-- picture: ${name} --> before its example`);

// the pictures that no chapter makes any more
if (fs.existsSync(IMG)) {
  for (const f of svgs(IMG)) {
    if (pictures.has(f.slice(0, -4))) continue;
    if (check) problems.push(`docs/guide/img/${f}: no chapter makes this picture: run npm run guide`);
    else { fs.unlinkSync(path.join(IMG, f)); console.log(`removed docs/guide/img/${f}`); }
  }
}

// the reference names every option of the command line and every kind of diagram
const REF = 'reference.md';
const ref = read(path.join(GUIDE, REF));
const opts = JSON.parse(/const OPTS = (\[[^\]]*\])/.exec(read(path.join(ROOT, 'cli', 'wombat.js')))[1].replace(/'/g, '"'));
for (const o of opts) if (!ref.includes('`--' + o)) problems.push(`docs/guide/${REF}: the command line has --${o}: add it to the table of "The command line"`);
for (const k of Object.keys(W.languages)) if (!ref.includes('`' + k + '`')) problems.push(`docs/guide/${REF}: Wombat knows "diagram ${k}": add it to the table of "The first line"`);

// every feature has an example: a page marked <!-- diagram: uml class --> has, in its examples of that kind, a line that
// starts with each word that starts a statement (W.languages[k].words), and each option of the first line
const covered = new Map(); // kind -> { lines, heads, pages }: a kind may have several pages (free/), the check adds them up
for (const ch of chapters) {
  const text = read(path.join(GUIDE, ch));
  for (const m of text.matchAll(/^<!--\s*diagram:\s*(.*?)\s*-->\s*$/gm)) {
    const k = m[1];
    if (!W.languages[k]) { say(ch, 1, `<!-- diagram: ${k} -->: Wombat knows no "diagram ${k}"`); continue; }
    if (!covered.has(k)) covered.set(k, { lines: [], heads: [], pages: [] });
    const c = covered.get(k);
    c.pages.push(ch);
    const codes = blocks(text).filter((b) => b.lang === 'wombat' && new RegExp(`^(\\s*#.*\\n|\\s*\\n)*diagram ${k}(\\s|$)`).test(b.code)).map((b) => b.code);
    c.lines.push(...codes.flatMap((code) => code.split('\n').map((l) => l.trim().replace(/^\}\s*/, ''))));
    c.heads.push(...codes.map((code) => code.split('\n').find((l) => /^diagram /.test(l)) || ''));
  }
}
for (const [k, c] of covered) {
  const L = W.languages[k], where = c.pages.join(', ');
  const missing = (L.words || []).filter((w) => !c.lines.some((l) => l === w || l.startsWith(`${w} `) || l.startsWith(`${w}{`)));
  if (missing.length) problems.push(`docs/guide/${where}: diagram ${k}: no example starts a line with ${missing.map((w) => `"${w}"`).join(', ')}. Every statement has an example on its page.`);
  for (const o of Object.keys(L.diagramOptions || {})) if (!c.heads.some((h) => h.includes(`${o}=`))) problems.push(`docs/guide/${where}: diagram ${k}: no example uses ${o}= on its first line.`);
}
const notYet = Object.keys(W.languages).filter((k) => !covered.has(k));
if (notYet.length) problems.push(`docs/guide: no page is marked <!-- diagram: … --> for ${notYet.join(', ')}`);

for (const p of problems) console.error(p);
if (problems.length) process.exitCode = 1;
else console.log(`the guide: ${chapters.length} pages, ${pictures.size} pictures${check ? ', all up to date' : ''}, the examples, the links and the reference checked; every statement has an example for ${covered.size} of ${Object.keys(W.languages).length} kinds of diagram${notYet.length ? ` (not yet: ${notYet.join(', ')})` : ''}`);
