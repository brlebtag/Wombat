#!/usr/bin/env node
/* Wombat — regression tests. For each example (examples/) and each case (test/cases/), compares with test/ref/:
   - the picture (<name>.svg): byte for byte; when it changes, the new one goes to test/out/ to be looked at;
   - the numbers (<name>.json): crossings, bends, length, overlaps… (to say what changed in the layout).
   The examples and the cases may not give warnings.
   The cases of test/cases/errors/ say what they expect on lines "# expect: …" (the start of an error or warning
   message, with file:line:col). Every message must be expected, and every expected message must come.

     npm test                       compares everything
     npm run test:update            writes the references again (only after looking at the pictures that changed)
     node test/regress.js flat      only the cases whose name has "flat" */
'use strict';
const fs = require('fs');
const path = require('path');
const { W } = require('../cli/runtime');

const ROOT = path.join(__dirname, '..');
const REF = path.join(__dirname, 'ref');
const OUT = path.join(__dirname, 'out');
const args = process.argv.slice(2);
const UPDATE = args.includes('--update');
const only = args.filter((a) => !a.startsWith('--'));

const tty = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : s);
const res = { ok: 0, fail: 0, new: 0, updated: 0 };

const list = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.wombat')).sort().map((f) => path.join(dir, f));
const normal = list(path.join(ROOT, 'examples')).concat(list(path.join(__dirname, 'cases')));
const errors = list(path.join(__dirname, 'cases', 'errors'));
const pick = (f) => !only.length || only.some((o) => path.basename(f).includes(o));

function pass(name, extra = '') { res.ok++; console.log(`${paint(32, 'ok')}     ${name}${extra}`); }
function fail(name, why) { res.fail++; console.log(`${paint(31, 'FAILED')} ${name}\n       ${why.split('\n').join('\n       ')}`); }
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

function compare(name, file, have, show) {
  const ref = path.join(REF, file);
  if (UPDATE || !fs.existsSync(ref)) {
    const existed = fs.existsSync(ref);
    if (!existed || read(ref) !== have) { fs.writeFileSync(ref, have); res[existed ? 'updated' : 'new']++; }
    return null;
  }
  if (read(ref) === have) return null;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, file), have);
  return show(read(ref));
}

fs.mkdirSync(REF, { recursive: true });
for (const f of normal.filter(pick)) {
  const name = path.basename(f, '.wombat');
  const rel = path.relative(ROOT, f).split(path.sep).join('/');
  let r;
  try { r = W.run(read(f), rel, { measure: true }); } catch (e) { fail(name, `stopped: ${e.stack}`); continue; }
  const msgs = r.errors.concat(r.warnings).map(W.formatDiag);
  if (msgs.length) { fail(name, msgs.join('\n')); continue; }
  const json = JSON.stringify(r.stats, null, 1) + '\n';
  const bad = [];
  const a = compare(name, `${name}.svg`, r.svg, () => `the picture changed: look at test/out/${name}.svg`);
  if (a) bad.push(a);
  const b = compare(name, `${name}.json`, json, (old) => {
    const o = JSON.parse(old), diff = Object.keys(r.stats).filter((k) => o[k] !== r.stats[k]).map((k) => `${k} ${o[k]} -> ${r.stats[k]}`);
    return `the numbers changed: ${diff.join(', ') || '(the same values)'}`;
  });
  if (b) bad.push(b);
  if (bad.length) fail(name, bad.join('\n'));
  else pass(name, `  ${r.width}×${r.height}, crossings ${r.stats.crossings}, bends ${r.stats.bends}`);
}

for (const f of errors.filter(pick)) {
  const name = 'errors/' + path.basename(f, '.wombat');
  const text = read(f);
  const want = [...text.matchAll(/^# expect: (.+)$/gm)].map((m) => m[1].trim());
  const file = path.basename(f);
  let r;
  try { r = W.run(text, file); } catch (e) { fail(name, `stopped: ${e.stack}`); continue; }
  const got = r.errors.concat(r.warnings).map(W.formatDiag);
  const missing = want.filter((w) => !got.some((g) => g.startsWith(w)));
  const extra = got.filter((g) => !want.some((w) => g.startsWith(w)));
  if (!want.length) fail(name, 'the case says nothing it expects: add a line "# expect: file:line:col error: …"');
  else if (missing.length || extra.length) fail(name, [...missing.map((m) => `expected: ${m}`), ...extra.map((m) => `not expected: ${m}`)].join('\n'));
  else pass(name);
}

const parts = [`${res.ok} ok`];
if (res.fail) parts.push(paint(31, `${res.fail} failed`));
if (res.new) parts.push(`${res.new} new references`);
if (res.updated) parts.push(`${res.updated} references written again`);
console.log(parts.join(', '));
if (res.fail) process.exitCode = 1;
