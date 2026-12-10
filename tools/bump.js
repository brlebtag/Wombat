#!/usr/bin/env node
/* Wombat — the version moves together: package.json, the ?v= of index.html (they make the browser load the new
   files), W.version in js/wombat.js, and the first line of the reference (docs/guide/20-reference.md).
     npm run bump 0.2.0              changes them all
     node tools/bump.js --check      only checks that they match (npm test uses it) */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PKG = path.join(ROOT, 'package.json');
const HTML = path.join(ROOT, 'index.html');
const JS = path.join(ROOT, 'js', 'wombat.js');
const REF = path.join(ROOT, 'docs', 'guide', '20-reference.md');
const arg = process.argv[2];

const pkg = JSON.parse(fs.readFileSync(PKG, 'utf8'));
const html = fs.readFileSync(HTML, 'utf8');
const js = fs.readFileSync(JS, 'utf8');
const ref = fs.readFileSync(REF, 'utf8');
const VREF = /Everything Wombat ([0-9]+[.][0-9]+[.][0-9]+) reads/;
const inRef = (ref.match(VREF) || [])[1];
const found = [...html.matchAll(/\?v=([0-9]+\.[0-9]+\.[0-9]+)/g)].map((m) => m[1]);
const inJs = (js.match(/W\.version = '([0-9.]+)'/) || [])[1];

if (arg === '--check' || !arg) {
  const bad = found.filter((v) => v !== pkg.version);
  if (!found.length) { console.error('index.html has no ?v=: the files of js/ and css/ need the ?v= of the version'); process.exitCode = 1; }
  else if (bad.length) { console.error(`index.html has ?v=${bad[0]}, and package.json says ${pkg.version}: run npm run bump ${pkg.version}`); process.exitCode = 1; }
  else if (inJs !== pkg.version) { console.error(`js/wombat.js says ${inJs}, and package.json says ${pkg.version}: run npm run bump ${pkg.version}`); process.exitCode = 1; }
  else if (inRef !== pkg.version) { console.error(`docs/guide/20-reference.md says ${inRef}, and package.json says ${pkg.version}: run npm run bump ${pkg.version}`); process.exitCode = 1; }
  else if (!arg) console.log(`version ${pkg.version} (${found.length} ?v= in index.html)`);
} else {
  if (!/^[0-9]+\.[0-9]+\.[0-9]+$/.test(arg)) { console.error(`"${arg}" is not a version (use 0.2.0)`); process.exit(2); }
  pkg.version = arg;
  fs.writeFileSync(PKG, JSON.stringify(pkg, null, 2) + '\n');
  fs.writeFileSync(HTML, html.replace(/\?v=[0-9]+\.[0-9]+\.[0-9]+/g, `?v=${arg}`));
  fs.writeFileSync(REF, ref.replace(VREF, `Everything Wombat ${arg} reads`));
  fs.writeFileSync(JS, js.replace(/W\.version = '[0-9.]+'/, `W.version = '${arg}'`));
  console.log(`version ${arg}: package.json, js/wombat.js, the reference and ${found.length} ?v= in index.html`);
}
