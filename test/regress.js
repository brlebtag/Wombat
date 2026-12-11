#!/usr/bin/env node
/* Wombat — regression tests. For each example (examples/) and each case (test/cases/), compares with test/ref/:
   - the picture (<name>.svg): byte for byte; when it changes, the new one goes to test/out/ to be looked at;
   - the numbers (<name>.json): crossings, bends, length, overlaps… (to say what changed in the layout), and the
     md5 of the PNG at scale 1.
   The examples may not give warnings; a case may, when it says so in a line "# expect: …".
   The cases of test/cases/errors/ say what they expect on lines "# expect: …" (the start of an error or warning
   message, with file:line:col). Every message must be expected, and every expected message must come.
   npm run test:expect -- <file> writes those lines from what Wombat says now (tools/expect.js).
   test/commands.txt runs the real command line (--info, --at, --diff…) and compares what it prints with
   test/ref/commands/<name>.txt; a command that writes into test/out/ (-o test/out/x.svg) has its file compared too.

     npm test                       compares everything
     npm run test:update            writes the references again (only after looking at the pictures that changed)
     node test/regress.js flat      only the cases whose name has "flat" */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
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
  fs.mkdirSync(path.dirname(path.join(OUT, file)), { recursive: true });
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
  const want = [...read(f).matchAll(/^# expect: (.+)$/gm)].map((m) => m[1].trim());
  const odd = msgs.filter((g) => !want.some((w) => g.startsWith(w))).concat(want.filter((w) => !msgs.some((g) => g.startsWith(w))).map((w) => `expected: ${w}`));
  if (odd.length || r.errors.length) { fail(name, odd.join('\n') + (odd.length ? `\nif the messages of now are right: npm run test:expect -- ${rel}` : '')); continue; }
  // the PNG at scale 1, by its md5: the same file, the same pixels
  const png = crypto.createHash('md5').update(W.toPNG(r.svg)).digest('hex');
  const json = JSON.stringify(Object.assign({}, r.stats, { png }), null, 1) + '\n';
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
  const rel = path.relative(ROOT, f).split(path.sep).join('/');
  if (!want.length) fail(name, `the case says nothing it expects: npm run test:expect -- ${rel} writes the lines "# expect: …" from what Wombat says now`);
  else if (missing.length || extra.length) fail(name, [...missing.map((m) => `expected: ${m}`), ...extra.map((m) => `not expected: ${m}`)].join('\n') + `\nif the messages of now are right: npm run test:expect -- ${rel}`);
  else pass(name);
}

// the command line, for real
const CMDS = path.join(__dirname, 'commands.txt');
fs.mkdirSync(path.join(REF, 'commands'), { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
for (const ln of read(CMDS).split('\n')) {
  const m = /^([\w-]+):\s+(.+)$/.exec(ln.trim());
  if (!m || !pick(m[1])) continue;
  const [, name, cmd] = m;
  const argv = cmd.split(/\s+/);
  // the messages (stderr) come before the results (stdout), as on the screen
  const run = spawnSync(process.execPath, [path.join(ROOT, 'cli', 'wombat.js'), ...argv], { cwd: ROOT, encoding: 'utf8' });
  const outText = run.stderr + run.stdout, code = run.status;
  // the version changes at every stage: it is written as <version>
  const have = `$ wombat ${cmd}\n${outText.replace(/\r\n/g, '\n').split(W.version).join('<version>')}(exit ${code})\n`;
  const bad = compare(name, path.join('commands', name + '.txt'), have, (old) => {
    const a = old.split('\n'), b = have.split('\n');
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    return `the output changed at line ${i + 1}:\n  before: ${a[i] ?? '(nothing)'}\n  now:    ${b[i] ?? '(nothing)'}`;
  });
  // a command that writes into test/out/ (-o test/out/x.svg): the file is compared too, the SVG byte for byte and
  // the PNG by its md5; when it is the same, it is removed (test/out/ keeps only what changed)
  const oi = argv.indexOf('-o');
  const wrote = oi >= 0 && /^test\/out\//.test(argv[oi + 1] || '') ? path.join(ROOT, argv[oi + 1]) : null;
  let badFile = null;
  if (wrote) {
    const ext = path.extname(wrote).toLowerCase();
    const data = fs.existsSync(wrote) ? fs.readFileSync(wrote) : null;
    const haveFile = data === null ? '(no file)\n' : ext === '.png' ? `md5 ${crypto.createHash('md5').update(data).digest('hex')}\n` : data.toString('utf8');
    badFile = compare(name, path.join('commands', name + (ext === '.png' ? '.png.md5' : ext)), haveFile, () => `the file ${argv[oi + 1]} changed: look at it in test/out/`);
    if (!badFile && data !== null) fs.unlinkSync(wrote);
  }
  if (bad || badFile) fail('command ' + name, [bad, badFile].filter(Boolean).join('\n')); else pass('command ' + name);
}


// a flowchart written like code (test/flowcode/x.code.wombat) gives the picture of its long form (x.long.wombat):
// the same SVG, but for the marks data-id and data-line (the names and the lines of the code differ)
{
  const DIR = path.join(__dirname, 'flowcode');
  const strip = (s) => s.replace(/ data-(id|line)="[^"]*"/g, '');
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.code.wombat')).sort()) {
    const name = 'flowcode ' + f.replace('.code.wombat', '');
    if (only.length && !only.some((o) => name.includes(o))) continue;
    const run = (x) => W.run(fs.readFileSync(path.join(DIR, x), 'utf8'), `test/flowcode/${x}`);
    const a = run(f), b = run(f.replace('.code.', '.long.'));
    const said = a.errors.concat(a.warnings, b.errors, b.warnings).map((d) => W.formatDiag(d));
    if (said.length) fail(name, said.join('\n'));
    else if (strip(a.svg) !== strip(b.svg)) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, f.replace('.wombat', '.svg')), a.svg); fs.writeFileSync(path.join(OUT, f.replace('.code.wombat', '.long.svg')), b.svg); fail(name, 'the picture is not the one of the long form: look at both in test/out/'); }
    else pass(name);
  }
}

// the link with a diagram (js/studio/link.js): what the guide and --link write, the page reads back
if (!only.length || only.some((o) => 'link'.includes(o))) {
  const L = W.link, text = 'diagram free "Ação"\ndev -> repo : push\n';
  const u = L.encodeSync(text, 'start/first');
  const p = L.parse(u.slice(u.indexOf('#')));
  const why = [];
  if (!u.startsWith('https://brlebtag.github.io/Wombat/#code=')) why.push(`the link goes elsewhere: ${u.slice(0, 50)}`);
  if (!p || p.name !== 'start/first' || L.decodeSync(p.data) !== text) why.push('the code or the name do not come back the same');
  if (L.parse('#shop/checkout.wombat') !== null || L.parse('') !== null) why.push('a file name in folder mode is read as a link');
  let msg = '';
  try { L.decodeSync('AAAA'); } catch (e) { msg = e.message; }
  if (!/broken/.test(msg)) why.push(`a broken link should say so, it says "${msg}"`);
  // wombat --link: the link of the file, read back (not compared letter by letter: another Node may pack it otherwise)
  const cli = spawnSync(process.execPath, [path.join(ROOT, 'cli', 'wombat.js'), 'examples/deploy.wombat', '--link'], { cwd: ROOT, encoding: 'utf8' });
  const got = L.parse((cli.stdout || '').trim().replace(/^[^#]*/, ''));
  if (cli.status !== 0 || !got || got.name !== 'deploy' || L.decodeSync(got.data) !== fs.readFileSync(path.join(ROOT, 'examples', 'deploy.wombat'), 'utf8').replace(/\r\n?/g, '\n')) why.push(`wombat --link does not give the code of the file back: ${(cli.stdout || cli.stderr).slice(0, 80)}`);
  if (why.length) fail('link', why.join('\n')); else pass('link');
}

// what the Weasel reads (its cli/diagrama.js runs: wombat x.wombat -o x.svg --text-curves --json -q): width, height,
// errors and warnings as { file, line, col, text }, and the picture of -o. The Weasel tests itself with a fake
// Wombat, so a change here would not show there: if this test has to change, tell the Weasel.
if (!only.length || only.some((o) => 'weasel'.includes(o))) {
  const why = [];
  const diag = (list, what) => {
    if (!Array.isArray(list)) return why.push(`${what} is not a list`);
    for (const d of list) if (typeof d.file !== 'string' || !Number.isInteger(d.line) || !Number.isInteger(d.col) || typeof d.text !== 'string' || !d.text) why.push(`${what} has one without file, line, col or text: ${JSON.stringify(d)}`);
  };
  const run = (file, svg) => {
    const c = spawnSync(process.execPath, [path.join(ROOT, 'cli', 'wombat.js'), file, '-o', svg, '--text-curves', '--json', '-q'], { cwd: ROOT, encoding: 'utf8' });
    let j = null;
    try { j = JSON.parse(c.stdout); } catch (e) { why.push(`${file}: the answer is not JSON: ${(c.stdout || c.stderr).slice(0, 80)}`); }
    return { c, j };
  };
  fs.mkdirSync(OUT, { recursive: true });
  // a diagram that draws, with a warning
  const svg = path.join(OUT, 'weasel.svg');
  if (fs.existsSync(svg)) fs.unlinkSync(svg);
  const good = run('test/cases/errors/hint.wombat', svg);
  if (good.j) {
    if (good.c.status !== 0) why.push(`a diagram that draws ends with ${good.c.status}, not 0`);
    if (!(good.j.width > 0) || !(good.j.height > 0)) why.push('a diagram that draws has no width or height');
    if (!good.j.warnings || !good.j.warnings.length) why.push('the hint case gives no warning');
    diag(good.j.warnings, 'the warnings of a diagram that draws');
    if (!fs.existsSync(svg) || !/^<svg/.test(fs.readFileSync(svg, 'utf8'))) why.push('-o wrote no SVG');
  }
  if (fs.existsSync(svg)) fs.unlinkSync(svg);
  // a diagram with errors
  const bad = run('test/cases/errors/shape.wombat', path.join(OUT, 'weasel-bad.svg'));
  if (bad.j) {
    if (bad.c.status !== 1) why.push(`a diagram with errors ends with ${bad.c.status}, not 1`);
    if (!bad.j.errors || !bad.j.errors.length) why.push('a diagram with errors answers no errors');
    diag(bad.j.errors, 'the errors');
    diag(bad.j.warnings, 'the warnings of a diagram with errors');
  }
  if (why.length) fail('weasel', why.join('\n') + '\nif this changed on purpose, tell the Weasel (its cli/diagrama.js reads it)'); else pass('weasel');
}
const parts = [`${res.ok} ok`];
if (res.fail) parts.push(paint(31, `${res.fail} failed`));
if (res.new) parts.push(`${res.new} new references`);
if (res.updated) parts.push(`${res.updated} references written again`);
console.log(parts.join(', '));
if (res.fail) process.exitCode = 1;
