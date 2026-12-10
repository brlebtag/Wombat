#!/usr/bin/env node
/* Wombat — a local server for the page (npm run web). The page also opens straight from index.html.

     npm run web                        http://localhost:5321
     npm run web -- --port 8080         another port
     npm run web -- --dir diagrams/     folder mode: the page opens the .wombat files of that folder (and of the
                                        folders inside it), saves there what you change, and reloads what another
                                        program (Claude) saves there

   In folder mode, the page asks for the list at /__dir/info and listens to the changes at /__dir/events. Without
   --dir (or on GitHub Pages, or opened straight from the disk), it keeps the code in the browser. The server only
   answers this computer. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.wombat': 'text/plain; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};
const SKIP = new Set(['.git', 'node_modules']);
const MAX = 4 * 1024 * 1024; // a .wombat file never comes close to this
const isWombat = (n) => /\.wombat$/i.test(n);

// the .wombat files of the folder (and of the folders inside it), by their path inside it, with /
function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    let list;
    try { list = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const e of list.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      if (SKIP.has(e.name) || e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile() && isWombat(e.name)) out.push(path.relative(dir, p).split(path.sep).join('/'));
    }
  };
  walk(dir);
  return out;
}

// the path p (inside the folder, with /) on the disk; null when it leaves the folder or goes through a hidden one
function inDir(dir, p) {
  if (!p || typeof p !== 'string' || /^[\\/]|^[A-Za-z]:/.test(p)) return null;
  const f = path.resolve(dir, p);
  const r = path.relative(dir, f);
  if (!r || r.startsWith('..') || path.isAbsolute(r)) return null;
  if (r.split(path.sep).some((x) => SKIP.has(x) || x.startsWith('.'))) return null;
  return f;
}

// the changes in the folder, for the page (Server-Sent Events)
function watchDir(dir, clients) {
  const timers = new Map();
  const changed = (name) => {
    if (!name) return;
    const p = String(name).split(path.sep).join('/');
    if (p.split('/').some((x) => SKIP.has(x) || x.startsWith('.')) || !isWombat(p)) return;
    clearTimeout(timers.get(p));
    timers.set(p, setTimeout(() => {
      timers.delete(p);
      const msg = `data: ${JSON.stringify({ path: p, gone: !fs.existsSync(path.join(dir, p)) })}\n\n`;
      for (const res of clients) res.write(msg);
    }, 120));
  };
  const watchers = [];
  try { watchers.push(fs.watch(dir, { recursive: true }, (ev, name) => changed(name))); } catch (e) {
    // without recursive (Linux with an old Node): one watcher per folder
    const dirs = new Set([dir]);
    for (const p of listFiles(dir)) dirs.add(path.dirname(path.join(dir, p)));
    for (const d of dirs) watchers.push(fs.watch(d, (ev, name) => changed(name && path.relative(dir, path.join(d, name)))));
  }
  // a comment now and then, so the connection stays open
  const beat = setInterval(() => { for (const res of clients) res.write(': still here\n\n'); }, 20000);
  beat.unref();
  return () => { clearInterval(beat); for (const w of watchers) w.close(); for (const t of timers.values()) clearTimeout(t); };
}

// starts the server; returns { server, port, close }
function start({ port = 5321, dir = null, quiet = false } = {}) {
  const clients = new Set();
  const unwatch = dir ? watchDir(dir, clients) : () => {};
  const local = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

  function dirApi(req, res, rel, q) {
    const json = (code, v) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(v)); };
    const send = (code, msg) => { res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }); res.end(msg); };
    // without --dir, the page asks and hears "no folder" (a 404 would show as an error in the console)
    if (rel === '/__dir/info') {
      if (!dir) return json(200, { dir: false });
      const files = {};
      for (const p of listFiles(dir)) files[p] = fs.readFileSync(path.join(dir, p), 'utf8').replace(/^﻿/, '');
      return json(200, { dir: true, name: path.basename(dir), files, local: local(req) });
    }
    if (!dir) return send(404, 'no folder (open with npm run web -- --dir <folder>)');
    if (rel === '/__dir/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write(': connected\n\n');
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }
    if (rel !== '/__dir/raw' && rel !== '/__dir/file') return send(404, 'not found');
    const f = inDir(dir, q.get('p'));
    if (!f) return send(403, 'outside the folder');
    if (req.method === 'PUT') {
      if (rel !== '/__dir/file' || !isWombat(f)) return send(403, 'only .wombat files are saved');
      if (!local(req)) return send(403, 'saving only from this computer');
      const chunks = [];
      let size = 0;
      req.on('data', (c) => { size += c.length; if (size <= MAX) chunks.push(c); });
      req.on('end', () => {
        if (size > MAX) return send(413, 'the file is too big');
        try {
          fs.mkdirSync(path.dirname(f), { recursive: true });
          fs.writeFileSync(f, Buffer.concat(chunks));
          send(200, 'saved');
        } catch (e) { send(500, `could not save (${e.code || e.message})`); }
      });
      return;
    }
    if (!isWombat(f)) return send(403, 'only .wombat files are read');
    fs.readFile(f, 'utf8', (err, text) => {
      if (err) return send(404, 'not found');
      res.writeHead(200, { 'content-type': TYPES['.wombat'], 'cache-control': 'no-store' });
      res.end(text.replace(/^﻿/, ''));
    });
  }

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let p;
    try { p = decodeURIComponent(url.pathname); } catch (e) { res.writeHead(400); return res.end('bad address'); }
    if (p.startsWith('/__dir/')) return dirApi(req, res, p, url.searchParams);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    // only files inside the project, and nothing hidden (.git, .claude)
    if (!file.startsWith(ROOT + path.sep) || /(^|[\\/])\./.test(path.relative(ROOT, file))) { res.writeHead(403); return res.end('no'); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('not found: ' + p); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(data);
    });
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      const real = server.address().port;
      if (!quiet) {
        console.log(`Wombat: http://localhost:${real}`);
        if (dir) console.log(`  the folder: ${dir} (${listFiles(dir).length} .wombat files)`);
      }
      resolve({
        server, port: real,
        close: () => new Promise((ok) => { unwatch(); for (const c of clients) c.end(); server.close(() => ok()); }),
      });
    });
  });
}

module.exports = { start, listFiles, inDir };

if (require.main === module) {
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] === undefined ? '' : args[i + 1]) : null; };
  const port = opt('--port') !== null ? Number(opt('--port')) : Number(process.env.PORT) || 5321;
  if (!Number.isInteger(port) || port < 0 || port > 65535) { console.error(`wombat web: --port ${opt('--port')}: use a number from 1 to 65535`); process.exit(2); }
  let dir = opt('--dir');
  if (dir !== null) {
    if (!dir) { console.error('wombat web: use --dir <folder>, as in npm run web -- --dir diagrams/'); process.exit(2); }
    // npm run runs in the Wombat folder: the path counts from where you called it
    const full = path.resolve(process.env.INIT_CWD || process.cwd(), dir);
    if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) { console.error(`wombat web: the folder "${dir}" was not found (${full})`); process.exit(2); }
    dir = full;
  }
  start({ port, dir }).catch((e) => {
    console.error(e.code === 'EADDRINUSE' ? `wombat web: the port ${port} is in use. Use another one: npm run web -- --port 8080` : `wombat web: ${e.message}`);
    process.exit(1);
  });
}
