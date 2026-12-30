#!/usr/bin/env node
/* Wombat — the command line. The same files of js/ as the page, so the picture is the same, byte for byte. */
'use strict';
const fs = require('fs');
const path = require('path');
const { W } = require('./runtime');

const HELP = `Wombat ${W.version} — diagrams from text, with automatic layout.

Usage:
  wombat <file.wombat>                 writes file.svg next to it
  wombat <file.wombat> -o out.png      the picture as PNG (or .svg), drawn by Wombat itself
  wombat a.wombat b.wombat             one picture for each file
  wombat <file.wombat> --check         errors, warnings and the layout numbers; writes nothing
  wombat a.wombat b.wombat --sheet -o compare.png    the pictures side by side, the name of each under it
  wombat --from-sql schema.sql         a diagram of the tables of a SQL file: writes schema.wombat
  wombat --from-plantuml old.puml      a PlantUML diagram brought over: writes old.wombat
  wombat shop.wombat --to-sql postgres the CREATE TABLE lines of a physical diagram (mysql, sqlite too)
  wombat order.wombat --to-communication -o links.wombat   the communication diagram of a sequence diagram

Options:
  -o, --out <file>      where to write the picture: .svg or .png (only with one file, or with --sheet)
  -s, --scale <n>       the PNG at n times the size (0.25 to 8; default 1)
  --crop <x,y,w,h>      only that piece of the PNG (in pixels of the picture at scale 1);
                        with -s 3, a closer look at a corner
  --text-curves         the SVG draws the letters as curves: the same on every computer, even without Inter
  --check               check the file and print the layout numbers (crossings, bends, overlaps…)
                        and the lines that cross, by name
  --from-sql            read SQL files (PostgreSQL, MySQL, SQLite: CREATE TABLE, ALTER TABLE, CREATE INDEX,
                        CREATE VIEW) and write a diagram db physical of each, next to it or at -o x.wombat
  --from-dbml           the same from the DBML files of dbdiagram.io
  --from-plantuml       read PlantUML files (sequence, class, use case, activity, state, component) and
                        write the .wombat of each, with a warning for each line left out
  --to-sql <database>   print the SQL that creates the tables of a physical diagram: postgres, mysql or sqlite
                        (-o file.sql writes it to a file)
  --to-communication    print the communication diagram of a sequence diagram: a link for each pair of
                        lifelines that talk, the messages numbered as they nest (-o file.wombat writes it)
  --time                with --check: how long reading, the layout and the drawing took (it changes from
                        run to run)
  --info                the boxes, lines and groups with their places, the numbers and the warnings
  --json                the same as --info, as JSON (for scripts); with -o, also the picture written;
                        with errors, the errors as JSON (file, line, col, text)
  --at <x,y>            what is at that point of the picture, with the line of the code that drew it
  --at <name>           where a box or a group is, its lines, and what is close to it or passes over it
  --diff <old.wombat>   what changed from the old version: boxes and lines added or removed, what moved, the numbers;
                        first, the locked lines that changed (--diff HEAD: the last commit of the file, with git)
  --notes               the conversation in the file: the remarks and answers for Claude, the questions waiting
                        for the user, the versions and the locks
  --link                print a link that opens the diagram on the page (https://brlebtag.github.io/Wombat/):
                        the code goes in the link, after the #, and is sent to no server
  --use <name=version>  draw another version than the choose line says (--use tidy=b; more: --use tidy=b,side=a)
  --sheet               one picture with all the others side by side, the name of each under it (needs -o):
                        the files given (.wombat, the .svg pictures of Wombat, or a chapter .md: the pictures
                        it shows), and --use name=all for every version of a choose
  -q, --quiet           print only errors and warnings
  -h, --help            this help
  -v, --version         the version

The first line of a file says the kind of diagram:
  diagram free "Title"              any shape, any line (see docs/guide/)
  diagram uml class "Title"         UML: also uml object, uml package, uml component, uml deployment,
                                    uml composite, uml profile, uml usecase, uml activity, uml state, uml sequence,
                                    uml communication, uml overview, uml timing
                                    (frame=on draws the UML frame); lines to the border of a group:
                                    Active -> Fetching (a state inside), Web.http --> Search <<delegate>>
  diagram db physical "Title"       the tables of a database, their keys and foreign keys; also db logical,
                                    and db conceptual (Chen: entities, relationships, attributes in ovals,
                                    specialization Employee { Secretary; Engineer }, union Owner { A; B },
                                    aggregation X { E; R; F }); in physical, also
                                    schema sales { … }, check (total >= 0), view v from=orders { … }
  diagram flowchart "Title"         the steps of an algorithm: start, process p "Text", decision d "Question?",
                                    data, document, display, end; lines a -> b, answers more -> add : yes;
                                    lane Shop { lane Desk { … } } (lanes inside lanes); or written like code, the
                                    steps in order with no names: if "x > 0?" { … } else { … }, while "i <= n?" { … },
                                    repeat { … } until "Done?", for "i from 1 to n" { … }; lanes: lane Shop
                                    alone, then lane=Shop on a step
  diagram bpmn "Title"              a business process in BPMN: start, task t "Text" user, gateway g "Ok?",
                                    end, event e "48 hours" timer on=t, data, store, subprocess s "Text" { … }
                                    (drawn open; transaction, event); pool Shop { lane Sales
                                    { … } }; lines a -> b [cond], a -> b default, messages A ..> b;
                                    colors=bizagi on the first line: the colors of Bizagi
  diagram machinations "Title"      the economy of a game: source mine "Mine" auto, pool gold "Gold" start=10,
                                    sink, gate roll "Roll" random, converter shop "Shop" click,
                                    trader, delay, queue, register r formula="a * b", end; resource gold "Gold"
                                    and of=gold give colors; resources
                                    move along mine -> gold id=dig : 3 (also D6, 25%, all, 5 every 60); a dashed
                                    line changes or allows: carts ..> dig : +1, gold ..> win : >=100

Example:
  diagram free "Deploy"
  node dev "Developer" shape=person
  dev -> repo : push
  repo -> build -> test

The conversation in the file (it draws nothing, but choose):
  remark "The payment side is crowded." on pay, bank      you, to Claude; Claude adds done="what it did"
  ask "Should the database go on the right?" on db         Claude, to you; you add answer="yes"
  version tidy:a { … }  version tidy:b { … }  choose tidy a b use=b     versions of some lines
  node api "API" lock                                       lock: you approved this line

Errors and warnings say the file, the line and the column: file.wombat:3:5 error: …
The usual messages and what to do: docs/guide/problems.md. The words: docs/guide/glossary.md.
The positions of --info, --at and --json are pixels of the picture (the SVG, or the PNG at scale 1).
The exit code is 1 when a file has errors, 2 when the command is wrong.`;

const OPTS = ['out', 'scale', 'crop', 'text-curves', 'check', 'time', 'from-sql', 'from-dbml', 'from-plantuml', 'to-sql', 'to-communication', 'info', 'json', 'at', 'diff', 'notes', 'link', 'use', 'sheet', 'quiet', 'help', 'version'];
function fail(msg) { console.error(`wombat: ${msg}`); process.exit(2); }
const many = (n, w) => `${n} ${w}${n === 1 ? '' : w.endsWith('x') ? 'es' : 's'}`;

function readFile(f) {
  try { return fs.readFileSync(f, 'utf8').replace(/^﻿/, ''); } catch (e) { console.error(`wombat: cannot read "${f}" (${e.code || e.message})`); return null; }
}

function main(argv) {
  const files = [];
  const o = { out: null, scale: 1, crop: null, curves: false, check: false, info: false, json: false, at: null, diff: null, notes: false, link: false, use: {}, sheet: false, quiet: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = (what) => { const v = argv[++i]; if (v === undefined) fail(`${a} needs ${what}.`); return v; };
    if (a === '-h' || a === '--help') { console.log(HELP); return 0; }
    if (a === '-v' || a === '--version') { console.log(W.version); return 0; }
    if (a === '-o' || a === '--out') o.out = val('a file name: -o picture.png');
    else if (a === '-s' || a === '--scale') { o.scale = Number(val('a number: -s 2')); if (!(o.scale >= 0.25 && o.scale <= 8)) fail(`${a} ${argv[i]}: use a number from 0.25 to 8.`); }
    else if (a === '--crop') { const v = val('x,y,w,h: --crop 0,0,300,200').split(',').map(Number); if (v.length !== 4 || v.some((x) => !Number.isFinite(x)) || v[2] <= 0 || v[3] <= 0) fail(`--crop ${argv[i]}: write x,y,width,height, for example --crop 0,0,300,200`); o.crop = v; }
    else if (a === '--text-curves') o.curves = true;
    else if (a === '--check') o.check = true;
    else if (a === '--time') o.time = true;
    else if (a === '--from-sql') o.from = 'sql';
    else if (a === '--from-dbml') o.from = 'dbml';
    else if (a === '--from-plantuml') o.from = 'plantuml';
    else if (a === '--to-communication') o.toComm = true;
    else if (a === '--to-sql') { o.toSql = val('a database: --to-sql postgres (or mysql, sqlite)'); if (!W.sql.DIALECTS.includes(o.toSql)) { const near = W.closest(o.toSql, W.sql.DIALECTS); fail(`--to-sql ${o.toSql}: Wombat writes the SQL of ${W.sql.DIALECTS.join(', ')}.${near ? ` Did you mean ${near}?` : ''}`); } }
    else if (a === '--info') o.info = true;
    else if (a === '--json') o.json = true;
    else if (a === '--at') o.at = val('a point or a name: --at 120,80 or --at Order');
    else if (a === '--diff') o.diff = val('the old file: --diff old.wombat');
    else if (a === '--notes') o.notes = true;
    else if (a === '--link') o.link = true;
    else if (a === '--use') {
      for (const p of val('a name and a version: --use tidy=b').split(',')) {
        const m = /^([\w-]+)=([\w-]+)$/.exec(p);
        if (!m) fail(`--use ${argv[i]}: write the name of a choose and a version, for example --use tidy=b`);
        o.use[m[1]] = m[2];
      }
    }
    else if (a === '--sheet') o.sheet = true;
    else if (a === '-q' || a === '--quiet') o.quiet = true;
    else if (a.startsWith('-')) { const near = W.closest(a.replace(/^-+/, ''), OPTS); fail(`there is no option "${a}".${near ? ` Did you mean --${near}?` : ''} See wombat --help.`); }
    else files.push(a);
  }
  if (!files.length) { console.log(HELP); return 2; }
  if (o.from) return fromFiles(files, o);
  if (o.toSql) return toSqlFiles(files, o);
  if (o.toComm) return toCommFiles(files, o);
  if (o.out && files.length > 1 && !o.sheet) fail('-o works with one file only (or with --sheet, to put the pictures side by side). Without -o, each file gets its picture next to it.');
  const ext = o.out ? path.extname(o.out).toLowerCase() : '.svg';
  if (o.out && ext !== '.svg' && ext !== '.png') fail(`"${o.out}": Wombat writes .svg and .png pictures. Use -o ${o.out.replace(/\.[^.\\/]*$/, '')}.png`);
  if (o.crop && ext !== '.png') fail('--crop cuts a piece of the PNG: add -o piece.png');
  if (o.time && !o.check) fail('--time says how long the check took: add --check (wombat file.wombat --check --time)');
  const report = o.info || o.json || o.notes || o.link || o.at !== null || o.diff !== null;
  const all = Object.keys(o.use).filter((k) => o.use[k] === 'all');
  if (o.sheet) {
    if (!o.out) fail('--sheet writes one picture: add -o sheet.png (or sheet.svg)');
    if (report || o.check) fail('--sheet draws the pictures side by side: it does not go with --check, --info, --json, --at, --diff, --notes or --link');
    return sheet(files, o, ext, all);
  }
  if (all.length) fail(`--use ${all[0]}=all draws every version, side by side: add --sheet -o versions.png`);
  let bad = 0;
  for (const f of files) {
    const text = readFile(f);
    if (text === null) { bad++; continue; }
    const r = W.run(text, f, { use: o.use, time: o.time });
    for (const d of r.errors.concat(r.warnings)) console.error(W.formatDiag(d));
    // --link: the code in a link to the page, also with errors (to show someone the problem)
    if (o.link) console.log(W.link.encodeSync(text, path.basename(f).replace(/\.wombat$/i, '')));
    // --json: a program that calls Wombat (the Weasel) gets its answer in JSON, the errors too
    const said = (list) => list.map((d) => ({ file: d.file, line: d.line, col: d.col, text: d.msg }));
    if (r.errors.length) { if (o.json) console.log(JSON.stringify({ file: f, version: W.version, errors: said(r.errors), warnings: said(r.warnings) }, null, 1)); bad++; continue; }
    const m = r.model;
    const what = `${many(m.nodes.length, 'box')}, ${many(m.edges.length, 'line')}${m.groups.length ? `, ${many(m.groups.length, 'group')}` : ''}`;
    if (o.json && !(o.out && !o.check)) console.log(JSON.stringify(W.report.json(r), null, 1));
    if (o.info) console.log(W.report.info(r));
    if (o.notes) console.log(W.report.notes(r));
    if (o.at !== null) {
      const a = W.report.at(r, o.at);
      if (a && a.error) { console.error(`wombat: ${a.error}`); bad++; } else console.log(a);
    }
    if (o.diff !== null) {
      const old = o.diff === 'HEAD' ? fromGit(f) : readFile(o.diff);
      if (old === null) { bad++; continue; }
      const r0 = W.run(old, o.diff === 'HEAD' ? `${f} (HEAD)` : o.diff);
      if (r0.errors.length) { console.error(`wombat: the old version has errors, so there is nothing to compare:`); for (const d of r0.errors) console.error(W.formatDiag(d)); bad++; }
      else console.log(`${o.diff} -> ${f}:\n${W.report.diff(r0, r)}`);
    }
    if (o.check) {
      const s = r.stats;
      const talk = W.report.talkLine(r);
      if (!o.quiet) console.log(`${f}: ok (${what}) — ${r.width}×${r.height}, crossings ${s.crossings}, bends ${s.bends}, length ${s.length}, overlaps ${s.overlaps}, lines through boxes ${s.throughBox}, lines on lines ${s.lineOverlap}, texts on things ${s.labelHits}${r.warnings.length ? `, ${many(r.warnings.length, 'warning')}` : ''}${talk ? `\n${talk}` : ''}`);
      // which lines cross: the first ten, by name, with their lines in the code
      if (!o.quiet) { const C = W.report.crossings(r); for (const c of C.slice(0, 10)) console.log(`${f}: crossing: ${W.report.crossText(c)}`); if (C.length > 10) console.log(`${f}: and ${C.length - 10} more crossings (--info lists them all)`); }
      if (o.time && r.time) { const ms = (v) => `${v < 10 ? v.toFixed(1) : Math.round(v)} ms`; console.log(`${f}: time: reading ${ms(r.time.read)}, layout ${ms(r.time.layout)}, drawing ${ms(r.time.draw)}`); }
    }
    if (o.check || (report && !o.out)) continue;
    const dest = o.out || f.replace(/\.wombat$/i, '') + '.svg';
    const { data, size } = picture(r.svg, r.width, r.height, ext, o);
    try { fs.writeFileSync(dest, data); } catch (e) { console.error(`wombat: cannot write "${dest}" (${e.code || e.message})`); bad++; continue; }
    // --json with -o: the numbers, and the picture written
    if (o.json) console.log(JSON.stringify(Object.assign({ picture: dest }, W.report.json(r)), null, 1));
    if (!o.quiet) console.log(`${f} -> ${dest} (${size}, ${what})`);
  }
  return bad ? 1 : 0;
}

// --sheet: the pictures side by side in one picture (W.sheet), the name of each under it
// --from-sql and --from-dbml: a .wombat from each file, next to it or at -o; then checked, as any diagram
function fromFiles(files, o) {
  const what = `--from-${o.from}`;
  if (o.out && files.length > 1) fail(`-o works with one file only. Without -o, each ${o.from === "plantuml" ? "PlantUML" : o.from.toUpperCase()} file gets its .wombat next to it.`);
  if (o.out && path.extname(o.out).toLowerCase() !== '.wombat') fail(`${what} writes a diagram: use -o ${o.out.replace(/\.[^.\\/]*$/, '')}.wombat`);
  if (o.check || o.info || o.json || o.sheet || o.at !== null || o.diff !== null || o.notes || o.link) fail(`${what} writes a .wombat: check it after, with wombat file.wombat --check`);
  let bad = 0;
  for (const f of files) {
    const text = readFile(f);
    if (text === null) { bad++; continue; }
    const r = o.from === 'sql' ? W.sql.fromSql(text, f) : o.from === 'plantuml' ? W.plantuml.fromPlantuml(text, f) : W.sql.fromDbml(text, f);
    for (const w of r.warnings) console.error(`${f}:${w.line}:${w.col} warning: ${w.text}`);
    for (const n of r.notes) console.error(`${f}: ${n}`);
    const dest = o.out || f.replace(/\.[^.\\/]*$/, '') + '.wombat';
    if (!o.out && fs.existsSync(dest)) { console.error(`wombat: "${dest}" is already there, and Wombat does not write over a diagram. Give the name: -o ${dest} (to write over it) or -o another.wombat`); bad++; continue; }
    try { fs.writeFileSync(dest, r.text); } catch (e) { console.error(`wombat: cannot write "${dest}" (${e.code || e.message})`); bad++; continue; }
    const back = W.run(r.text, dest);
    for (const d of back.errors) console.error(W.formatDiag(d));
    if (back.errors.length) { bad++; continue; }
    const warns = back.warnings.length;
    if (!o.quiet) console.log(`${f} -> ${dest} (${r.counts}${warns ? `; the diagram has ${many(warns, 'warning')}: wombat ${dest} --check` : ''})`);
  }
  return bad ? 1 : 0;
}

// --to-sql: the CREATE lines of a physical diagram, printed or at -o
function toSqlFiles(files, o) {
  if (files.length > 1) fail('--to-sql writes the SQL of one diagram: give one file.');
  if (o.out && path.extname(o.out).toLowerCase() !== '.sql') fail(`--to-sql writes SQL: use -o ${o.out.replace(/\.[^.\\/]*$/, '')}.sql`);
  if (o.check || o.info || o.json || o.sheet || o.at !== null || o.diff !== null || o.notes || o.link || o.from) fail('--to-sql writes SQL: it does not go with the other options, except -o.');
  const f = files[0];
  const text = readFile(f);
  if (text === null) return 1;
  const r = W.run(text, f, { use: o.use });
  for (const d of r.errors) console.error(W.formatDiag(d));
  if (r.errors.length) return 1;
  if (r.model.db !== 'physical') fail(`--to-sql writes the tables of a physical model (diagram db physical), and ${f} is diagram ${r.model.lang}.`);
  const q = W.sql.toSql(r.model, o.toSql, f);
  for (const w of q.warnings) console.error(`${f}:${w.line}:${w.col} warning: ${w.text}`);
  if (!o.out) { process.stdout.write(q.text); return 0; }
  try { fs.writeFileSync(o.out, q.text); } catch (e) { console.error(`wombat: cannot write "${o.out}" (${e.code || e.message})`); return 1; }
  if (!o.quiet) console.log(`${f} -> ${o.out} (${o.toSql})`);
  return 0;
}

// --to-communication: the communication diagram of a sequence diagram, printed or at -o
function toCommFiles(files, o) {
  if (files.length > 1) fail('--to-communication writes the diagram of one file: give one file.');
  if (o.out && path.extname(o.out).toLowerCase() !== '.wombat') fail(`--to-communication writes a diagram: use -o ${o.out.replace(/\.[^.\\/]*$/, '')}.wombat`);
  if (o.check || o.info || o.json || o.sheet || o.at !== null || o.diff !== null || o.notes || o.link || o.from || o.toSql) fail('--to-communication writes a diagram: it does not go with the other options, except -o.');
  const f = files[0];
  const text = readFile(f);
  if (text === null) return 1;
  const r = W.run(text, f, { use: o.use });
  for (const d of r.errors) console.error(W.formatDiag(d));
  if (r.errors.length) return 1;
  if (r.model.uml !== 'sequence') fail(`--to-communication reads a sequence diagram (diagram uml sequence), and ${f} is diagram ${r.model.lang}.`);
  const q = W.uml.toCommunication(r.model, f.replace(/\\/g, '/'));
  for (const w of q.warnings) console.error(`${f}:${w.line}:${w.col} warning: ${w.text}`);
  if (!o.out) { process.stdout.write(q.text); return 0; }
  if (fs.existsSync(o.out)) fail(`"${o.out}" already exists: Wombat does not write over a diagram. Remove it, or give another name with -o.`);
  try { fs.writeFileSync(o.out, q.text); } catch (e) { console.error(`wombat: cannot write "${o.out}" (${e.code || e.message})`); return 1; }
  const back = W.run(q.text, o.out);
  for (const d of back.errors) console.error(W.formatDiag(d));
  if (!o.quiet) console.log(`${f} -> ${o.out} (${q.counts.objects} objects, ${q.counts.links} links, ${q.counts.messages} messages)`);
  return back.errors.length ? 1 : 0;
}

function sheet(files, o, ext, all) {
  const items = [];
  let bad = 0;
  const fixed = {};
  for (const k of Object.keys(o.use)) if (o.use[k] !== 'all') fixed[k] = o.use[k];
  const add = (p, name) => {
    const svg = readFile(p);
    if (svg === null) { bad++; return; }
    if (!/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="[\d.]+" height="[\d.]+"/.test(svg)) { console.error(`wombat: "${p}" is not a picture that Wombat wrote. A sheet takes .wombat files, the .svg pictures of Wombat and the chapters of the guide (.md).`); bad++; return; }
    items.push({ svg, name });
  };
  for (const f of files) {
    const fx = path.extname(f).toLowerCase();
    if (fx === '.svg') { add(f, path.basename(f)); continue; }
    if (fx === '.md') {
      const text = readFile(f);
      if (text === null) { bad++; continue; }
      const pics = picturesOf(text);
      if (!pics.length) { console.error(`wombat: "${f}" shows no .svg picture (![what it shows](img/name.svg)).`); bad++; continue; }
      for (const p of pics) add(path.join(path.dirname(f), p), path.basename(p, '.svg'));
      continue;
    }
    const text = readFile(f);
    if (text === null) { bad++; continue; }
    // the versions to draw: every combination of the versions of the names with =all
    let uses = [fixed];
    if (all.length) {
      const r0 = W.run(text, f, { use: fixed });
      const talk = r0.model && r0.model.talk;
      if (!talk) { for (const d of r0.errors) console.error(W.formatDiag(d)); bad++; continue; }
      for (const name of all) {
        const c = talk.chooses.find((x) => x.name === name);
        if (!c) { console.error(`wombat: --use ${name}=all: "${f}" has no "choose ${name}" line.`); bad++; uses = []; break; }
        uses = uses.flatMap((u) => c.options.map((v) => Object.assign({}, u, { [name]: v })));
      }
    }
    for (const u of uses) {
      const r = W.run(text, f, { use: u });
      for (const d of r.errors.concat(r.warnings)) console.error(W.formatDiag(d));
      if (r.errors.length) { bad++; continue; }
      const tag = all.map((k) => `${k}=${u[k]}`).join(' ');
      items.push({ svg: r.svg, name: path.basename(f) + (tag ? ' ' + tag : '') });
    }
  }
  if (!items.length) { console.error('wombat: there is no picture to put on the sheet.'); return 1; }
  const s = W.sheet(items);
  const { data, size } = picture(s.svg, s.width, s.height, ext, o);
  try { fs.writeFileSync(o.out, data); } catch (e) { console.error(`wombat: cannot write "${o.out}" (${e.code || e.message})`); return 1; }
  if (!o.quiet) console.log(`${o.out} (${size}, ${items.length} ${items.length === 1 ? 'picture' : 'pictures'}: ${items.map((i) => i.name).join(', ')})`);
  return bad ? 1 : 0;
}

// the pictures a chapter shows (![…](….svg)), outside its code blocks, in order, each once
function picturesOf(md) {
  let inCode = false;
  const out = [];
  for (const l of md.replace(/\r\n/g, '\n').split('\n')) {
    if (/^```/.test(l)) { inCode = !inCode; continue; }
    if (inCode) continue;
    for (const m of l.replace(/`[^`]*`/g, '').matchAll(/!\[[^\]]*\]\(([^)\s]+\.svg)\)/g)) if (!out.includes(m[1]) && !/^[a-z]+:/i.test(m[1])) out.push(m[1]);
  }
  return out;
}

// the picture as the bytes of the file: the PNG (at -s, cut by --crop) or the SVG (with --text-curves, the letters as curves)
function picture(svg, width, height, ext, o) {
  if (ext === '.png') {
    let img = W.raster(svg, { scale: o.scale });
    if (o.crop) img = crop(img, o.crop.map((v) => Math.round(v * o.scale)));
    return { data: W.png.encode(img.w, img.h, img.rgb), size: `${img.w}×${img.h}` };
  }
  return { data: o.curves ? W.textToCurves(svg) : svg, size: `${width}×${height}` };
}

// the file as it is in the last commit (--diff HEAD), with git
function fromGit(f) {
  const { execFileSync } = require('child_process');
  try {
    const dir = path.dirname(path.resolve(f));
    const top = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const rel = path.relative(top, path.resolve(f)).split(path.sep).join('/');
    return execFileSync('git', ['show', `HEAD:${rel}`], { cwd: top, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }).replace(/^﻿/, '');
  } catch (e) {
    console.error(`wombat: --diff HEAD: "${f}" is not in the last commit of a git repository (or git is not installed). Commit it first, or give the old file: --diff old.wombat`);
    return null;
  }
}

// a piece of the picture (the part outside it stays white)
function crop(img, [x, y, w, h]) {
  const out = { w, h, rgb: new Uint8Array(w * h * 3).fill(255) };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = x + i, Y = y + j;
    if (X < 0 || Y < 0 || X >= img.w || Y >= img.h) continue;
    const s = (Y * img.w + X) * 3, d = (j * w + i) * 3;
    out.rgb[d] = img.rgb[s]; out.rgb[d + 1] = img.rgb[s + 1]; out.rgb[d + 2] = img.rgb[s + 2];
  }
  return out;
}

process.exitCode = main(process.argv.slice(2));
