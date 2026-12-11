#!/usr/bin/env node
/* Wombat — the shortcuts of the studio, checked:
   - every key of js/studio/keys.js is in the guide (docs/guide/start/03-the-studio.md), in backticks, as `Ctrl+G`;
   - every key that a menu shows (key: '…' in js/app.js) is in js/studio/keys.js.
   A new shortcut needs a line in the list and a line in the guide. Part of npm test. */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
globalThis.Wombat = globalThis.Wombat || {};
require('../js/studio/keys.js');
const K = globalThis.Wombat.keys;
const guide = fs.readFileSync(path.join(ROOT, 'docs', 'guide', 'start', '03-the-studio.md'), 'utf8');
const app = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');

const all = new Set();
for (const g of K.groups) for (const it of g.items) for (const k of K.list(it.k)) all.add(k);
const notInGuide = [...all].filter((k) => !guide.includes('`' + k + '`'));
const menuKeys = [...app.matchAll(/key: '([^']+)'/g)].map((m) => m[1]);
const notInList = menuKeys.filter((k) => !all.has(k));

let bad = 0;
if (notInGuide.length) { bad++; console.error(`docs/guide/start/03-the-studio.md: add these shortcuts of js/studio/keys.js, each in backticks: ${notInGuide.join(', ')}`); }
if (notInList.length) { bad++; console.error(`js/studio/keys.js: the menus show these keys, but the list does not have them: ${notInList.join(', ')}`); }
if (bad) process.exit(1);
console.log(`the shortcuts: ${all.size} keys, all in the guide; ${menuKeys.length} keys of the menus, all in the list`);
