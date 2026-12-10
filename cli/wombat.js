#!/usr/bin/env node
/* Wombat — the command line. The same files of js/ as the page, so the picture is the same, byte for byte. */
'use strict';
const fs = require('fs');
const path = require('path');
const { W } = require('./runtime');

const HELP = `Wombat ${W.version} — diagrams from text, with automatic layout.

Usage:
  wombat <file.wombat>                 writes file.svg next to it
  wombat <file.wombat> -o out.svg      writes the picture there
  wombat a.wombat b.wombat             one picture for each file
  wombat <file.wombat> --check         errors, warnings and the layout numbers; writes nothing

Options:
  -o, --out <file>   where to write the picture (.svg); only with one file
  --check            check the file and print the layout numbers (crossings, bends, overlaps…)
  -q, --quiet        print only errors and warnings
  -h, --help         this help
  -v, --version      the version

The first line of a file says the kind of diagram:
  diagram free "Title"              any shape, any line (see docs/guide/)

Example:
  diagram free "Deploy"
  node dev "Developer" shape=person
  dev -> repo : push
  repo -> build -> test

Errors and warnings say the file, the line and the column: file.wombat:3:5 error: …
The exit code is 1 when a file has errors, 2 when the command is wrong.`;

function fail(msg) { console.error(`wombat: ${msg}`); process.exit(2); }

function main(argv) {
  const files = [];
  let out = null, check = false, quiet = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') { console.log(HELP); return 0; }
    if (a === '-v' || a === '--version') { console.log(W.version); return 0; }
    if (a === '-o' || a === '--out') { out = argv[++i]; if (!out) fail(`${a} needs a file name: -o picture.svg`); continue; }
    if (a === '--check') { check = true; continue; }
    if (a === '-q' || a === '--quiet') { quiet = true; continue; }
    if (a.startsWith('-')) { const near = W.closest(a.replace(/^-+/, ''), ['out', 'check', 'quiet', 'help', 'version']); fail(`there is no option "${a}".${near ? ` Did you mean --${near}?` : ''} See wombat --help.`); }
    files.push(a);
  }
  if (!files.length) { console.log(HELP); return 2; }
  if (out && files.length > 1) fail('-o works with one file only. Without -o, each file gets its picture next to it.');
  if (out && path.extname(out).toLowerCase() !== '.svg') fail(`"${out}": for now Wombat writes .svg pictures. Use -o ${out.replace(/\.[^.\\/]*$/, '')}.svg`);
  let bad = 0;
  for (const f of files) {
    let text;
    try { text = fs.readFileSync(f, 'utf8').replace(/^﻿/, ''); } catch (e) { console.error(`wombat: cannot read "${f}" (${e.code || e.message})`); bad++; continue; }
    const r = W.run(text, f, { measure: check });
    for (const d of r.errors) console.error(W.formatDiag(d));
    for (const d of r.warnings) console.error(W.formatDiag(d));
    if (r.errors.length) { bad++; continue; }
    const st = r.model;
    const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const what = `${many(st.nodes.length, 'box').replace('boxs', 'boxes')}, ${many(st.edges.length, 'line')}${st.groups.length ? `, ${many(st.groups.length, 'group')}` : ''}`;
    if (check) {
      const s = r.stats;
      if (!quiet) console.log(`${f}: ok (${what}) — ${r.width}×${r.height}, crossings ${s.crossings}, bends ${s.bends}, length ${s.length}, overlaps ${s.overlaps}, lines through boxes ${s.throughBox}, lines on lines ${s.lineOverlap}, texts on things ${s.labelHits}`);
      continue;
    }
    const dest = out || f.replace(/\.wombat$/i, '') + '.svg';
    try { fs.writeFileSync(dest, r.svg); } catch (e) { console.error(`wombat: cannot write "${dest}" (${e.code || e.message})`); bad++; continue; }
    if (!quiet) console.log(`${f} -> ${dest} (${r.width}×${r.height}, ${what})`);
  }
  return bad ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
