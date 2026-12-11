#!/usr/bin/env node
/* Wombat — writes the "# expect:" lines of a test case from what Wombat says now.

     npm run test:expect -- test/cases/errors/talk.wombat     (or: node tools/expect.js file.wombat …)

   The messages go where the expect lines are (or on line 2, after the diagram line; on line 1 when there is none),
   with the file named as test/regress.js names it: only its name in test/cases/errors/, its path from the root
   elsewhere. Adding the lines moves the lines below them, so the line numbers are those of the file as written.
   It prints every message, with + for a new one and - for one that went away: read them before the commit. The
   tool writes what Wombat says, not what it should say. */
'use strict';
const fs = require('fs');
const path = require('path');
const { W } = require('../cli/runtime');

const ROOT = path.join(__dirname, '..');
const ERRORS = path.join(ROOT, 'test', 'cases', 'errors');
const EXPECT = /^# expect: (.*)$/;
const CUT = 90; // an expect line is the start of the message: cut at the first space after this many letters

function nameOf(f) {
  const abs = path.resolve(f);
  return path.dirname(abs) === ERRORS ? path.basename(abs) : path.relative(ROOT, abs).split(path.sep).join('/');
}

function write(f) {
  const name = nameOf(f);
  const old = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const before = old.filter((l) => EXPECT.test(l)).map((l) => EXPECT.exec(l)[1].trim());
  let at = old.findIndex((l) => EXPECT.test(l));
  const lines = old.filter((l) => !EXPECT.test(l));
  if (at < 0) at = /^diagram\s/.test(lines[0] || '') ? 1 : 0;
  const say = (text) => { const r = W.run(text, name, { measure: true }); return r.errors.concat(r.warnings).map(W.formatDiag); };
  // the lines it adds move the lines below them: count the messages, put as many lines, ask again
  let msgs = say(lines.join('\n'));
  for (let i = 0; i < 3; i++) {
    const n = msgs.length;
    const with_ = lines.slice(0, at).concat(Array(n).fill('# expect: …'), lines.slice(at));
    msgs = say(with_.join('\n'));
    if (msgs.length === n) break;
  }
  const cut = (m) => { const i = m.indexOf(' ', CUT); return i > 0 ? m.slice(0, i) : m; };
  const now = msgs.map(cut);
  fs.writeFileSync(f, lines.slice(0, at).concat(now.map((m) => '# expect: ' + m), lines.slice(at)).join('\n'));
  // the old messages, with the lines below the expect lines moved as much as the expect lines grew or shrank
  const moved = before.map((b) => b.replace(/^(.*?):(\d+):(\d+) /, (all, file, l, c) => `${file}:${Number(l) > at + before.length ? Number(l) + now.length - before.length : l}:${c} `));
  const alike = (m, b) => m.startsWith(b) || b.startsWith(m);
  console.log(`${path.relative(ROOT, path.resolve(f)).split(path.sep).join('/')}: ${now.length} ${now.length === 1 ? 'message' : 'messages'}`);
  for (const m of msgs) console.log(`  ${moved.some((b) => alike(cut(m), b)) ? ' ' : '+'} ${m}`);
  moved.forEach((b, i) => { if (!now.some((m) => alike(m, b))) console.log(`  - ${before[i]}`); });
  if (!now.length && path.dirname(path.resolve(f)) === ERRORS) console.log('  an error case must give a message: this one gives none');
}

const files = process.argv.slice(2);
if (!files.length) {
  console.log('Writes the "# expect:" lines of a test case from what Wombat says now.\n  npm run test:expect -- test/cases/errors/x.wombat\nRead the messages it prints before the commit.');
  process.exitCode = 2;
}
for (const f of files) {
  if (!fs.existsSync(f)) { console.error(`expect: there is no file "${f}"`); process.exitCode = 1; continue; }
  write(f);
}
