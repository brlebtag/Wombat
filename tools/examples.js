#!/usr/bin/env node
/* Wombat — writes js/examples.js (the examples of the page) from examples/*.wombat.
   The page opens straight from the disk (file://), where it cannot read other files; so the examples go inside a .js.
     npm run examples                  writes js/examples.js again
     node tools/examples.js --check    only checks that it is up to date (npm test uses it) */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'examples');
const OUT = path.join(ROOT, 'js', 'examples.js');

function build() {
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.wombat')).sort();
  const items = files.map((f) => {
    const text = fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\r\n/g, '\n');
    // the title is the one on the first line (diagram free "Title"), or the file name
    const title = (/^diagram [^"\n]*"([^"]+)"/m.exec(text) || [null, f.replace(/\.wombat$/, '')])[1];
    return `    { name: ${JSON.stringify(f.replace(/\.wombat$/, ''))}, title: ${JSON.stringify(title)}, text: ${JSON.stringify(text)} },`;
  });
  return `/* Wombat — the examples of the page. WRITTEN by tools/examples.js from examples/*.wombat: do not change it here
   (change the .wombat and run npm run examples). */
(function (W) {
  'use strict';
  W.examples = [
${items.join('\n')}
  ];
})(globalThis.Wombat = globalThis.Wombat || {});
`;
}

const want = build();
if (process.argv.includes('--check')) {
  const have = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (have !== want) {
    console.error('js/examples.js does not match examples/*.wombat: run npm run examples');
    process.exitCode = 1;
  }
} else {
  fs.writeFileSync(OUT, want);
  console.log(`js/examples.js: ${want.split('{ name:').length - 1} examples`);
}
