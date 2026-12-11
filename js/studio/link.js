/* Wombat — a diagram in a link.

   The link carries the code in the address, after the #, so the browser never sends it to a server:

     https://brlebtag.github.io/Wombat/#code=<the code, packed with deflate (raw), in base64 for addresses>&name=<the name>

   The page opens it as a new diagram, beside the others (js/app.js). The guide writes one under each picture
   (tools/guide.js), and wombat --link prints one (cli/wombat.js). In the browser the packing is done by the browser
   (CompressionStream and DecompressionStream); in Node, by zlib. Both give the same text back. */
(function (W) {
  'use strict';
  const PAGE = 'https://brlebtag.github.io/Wombat/';
  const MAX = 200000; // letters of code: a diagram of the guide has a few hundred
  const node = typeof process !== 'undefined' && !!(process.versions && process.versions.node) && typeof require === 'function';

  // { data, name } from the address (location.hash), or null when it is not a link with a diagram
  function parse(hash) {
    const m = /^#?code=([A-Za-z0-9_-]+)(?:&name=([^&]*))?$/.exec(hash || '');
    if (!m) return null;
    let name = '';
    try { name = decodeURIComponent(m[2] || ''); } catch (e) { name = ''; }
    return { data: m[1], name: name.trim() };
  }
  const href = (data, name, page) => `${page || PAGE}#code=${data}${name ? `&name=${encodeURIComponent(name)}` : ''}`;

  const BROKEN = 'the link is broken (is a piece of it missing?)';
  const toB64 = (bytes) => {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const fromB64 = (data) => {
    const b = data.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b + '='.repeat((4 - (b.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  };
  const clean = (text) => {
    if (text.length > MAX) throw new Error(`the code of the link is too big (more than ${MAX} letters)`);
    return text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  };

  // ---- in Node: at once ----
  function encodeSync(code, name, page) {
    const zlib = require('zlib');
    return href(zlib.deflateRawSync(Buffer.from(code, 'utf8'), { level: 9 }).toString('base64url'), name, page);
  }
  function decodeSync(data) {
    const zlib = require('zlib');
    let text;
    try { text = zlib.inflateRawSync(Buffer.from(data, 'base64url')).toString('utf8'); } catch (e) { throw new Error(BROKEN); }
    return clean(text);
  }

  // ---- in the browser: a Promise ----
  async function decode(data) {
    if (node) return decodeSync(data);
    if (typeof DecompressionStream === 'undefined') throw new Error('this browser cannot open the link (Chrome, Edge, Firefox and Safari since 2023 can)');
    let bytes, text;
    try { bytes = fromB64(data); } catch (e) { throw new Error(BROKEN); }
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      text = await new Response(stream).text();
    } catch (e) { throw new Error(BROKEN); }
    return clean(text);
  }
  async function encode(code, name, page) {
    if (node) return encodeSync(code, name, page);
    if (typeof CompressionStream === 'undefined') throw new Error('this browser cannot make a link (Chrome, Edge, Firefox and Safari since 2023 can)');
    const stream = new Blob([new TextEncoder().encode(code)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return href(toB64(new Uint8Array(await new Response(stream).arrayBuffer())), name, page);
  }

  W.link = { PAGE, MAX, parse, href, encode, decode, encodeSync, decodeSync };
})(globalThis.Wombat = globalThis.Wombat || {});
