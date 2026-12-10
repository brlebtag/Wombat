/* Wombat — PNG files, written by Wombat itself in plain JavaScript, so the page and the command line give the same
   bytes (the browser's and Node's compressors do not). The compression is the "deflate" of zlib with fixed
   codes: simple, and good enough for diagrams, which are mostly flat color.
   W.png.encode(w, h, rgb) -> Uint8Array   (rgb: Uint8Array of w * h * 3) */
(function (W) {
  'use strict';

  const CRC = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    CRC[n] = c >>> 0;
  }
  function crc32(buf, from = 0, to = buf.length) {
    let c = 0xffffffff;
    for (let i = from; i < to; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function adler32(buf) {
    let a = 1, b = 0;
    for (let i = 0; i < buf.length; i += 3800) { // in pieces, so the sums stay small
      const end = Math.min(buf.length, i + 3800);
      for (let j = i; j < end; j++) { a += buf[j]; b += a; }
      a %= 65521; b %= 65521;
    }
    return ((b << 16) | a) >>> 0;
  }

  // a growing buffer of bits, the lowest bit first (as deflate wants)
  function bitWriter(size) {
    let buf = new Uint8Array(size), pos = 0, bit = 0, cur = 0;
    const grow = () => { const nb = new Uint8Array(buf.length * 2); nb.set(buf); buf = nb; };
    return {
      bits(v, n) { // n bits of v, lowest first
        for (let i = 0; i < n; i++) {
          cur |= ((v >>> i) & 1) << bit;
          if (++bit === 8) { if (pos >= buf.length) grow(); buf[pos++] = cur; cur = 0; bit = 0; }
        }
      },
      code(c, n) { // a Huffman code, highest bit first
        for (let i = n - 1; i >= 0; i--) {
          cur |= ((c >>> i) & 1) << bit;
          if (++bit === 8) { if (pos >= buf.length) grow(); buf[pos++] = cur; cur = 0; bit = 0; }
        }
      },
      done() { if (bit) { if (pos >= buf.length) grow(); buf[pos++] = cur; cur = 0; bit = 0; } return buf.subarray(0, pos); },
    };
  }

  const LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LEXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const DEXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const lenCode = new Uint8Array(259), distCode = new Uint8Array(32769);
  for (let c = 0; c < 29; c++) for (let l = LBASE[c]; l < (c < 28 ? LBASE[c + 1] : 259); l++) lenCode[l] = c;
  lenCode[258] = 28;
  for (let c = 0; c < 30; c++) for (let d = DBASE[c]; d < (c < 29 ? DBASE[c + 1] : 32769); d++) distCode[d] = c;

  // the fixed literal/length code of deflate
  function lit(w, v) {
    if (v < 144) w.code(0x30 + v, 8);
    else if (v < 256) w.code(0x190 + v - 144, 9);
    else if (v < 280) w.code(v - 256, 7);
    else w.code(0xc0 + v - 280, 8);
  }

  // zlib (deflate with fixed codes, matches found with a hash of 3 bytes)
  function deflate(data) {
    const n = data.length, w = bitWriter(Math.max(1024, n >> 3));
    w.bits(0x78, 8); w.bits(0x01, 8); // the zlib header
    w.bits(1, 1); w.bits(1, 2); // one block, the last; fixed codes
    const WIN = 32768, HASH = 1 << 15, MAXCHAIN = 48;
    const head = new Int32Array(HASH).fill(-1), prev = new Int32Array(WIN);
    const hashAt = (i) => ((data[i] << 10) ^ (data[i + 1] << 5) ^ data[i + 2]) & (HASH - 1);
    const insert = (i) => { if (i + 2 < n) { const h = hashAt(i); prev[i & (WIN - 1)] = head[h]; head[h] = i; } };
    let i = 0;
    while (i < n) {
      let bestLen = 0, bestDist = 0;
      if (i + 2 < n) {
        let j = head[hashAt(i)], chain = MAXCHAIN;
        const max = Math.min(258, n - i);
        while (j >= 0 && i - j <= WIN && chain-- > 0) {
          if (data[j + bestLen] === data[i + bestLen]) {
            let l = 0;
            while (l < max && data[j + l] === data[i + l]) l++;
            if (l > bestLen) { bestLen = l; bestDist = i - j; if (l === max) break; }
          }
          j = prev[j & (WIN - 1)];
        }
      }
      if (bestLen >= 3) {
        const lc = lenCode[bestLen];
        lit(w, 257 + lc); if (LEXTRA[lc]) w.bits(bestLen - LBASE[lc], LEXTRA[lc]);
        const dc = distCode[bestDist];
        w.code(dc, 5); if (DEXTRA[dc]) w.bits(bestDist - DBASE[dc], DEXTRA[dc]);
        for (let k = 0; k < bestLen; k++) insert(i + k);
        i += bestLen;
      } else {
        lit(w, data[i]); insert(i); i++;
      }
    }
    lit(w, 256); // the end of the block
    const body = w.done();
    const out = new Uint8Array(body.length + 4);
    out.set(body);
    const a = adler32(data);
    out[body.length] = a >>> 24; out[body.length + 1] = (a >>> 16) & 255; out[body.length + 2] = (a >>> 8) & 255; out[body.length + 3] = a & 255;
    return out;
  }

  // each row gets the filter that gives the smallest numbers (the usual choice of libpng)
  function filtered(w, h, rgb) {
    const stride = w * 3, out = new Uint8Array((stride + 1) * h);
    const cand = [0, 1, 2, 3, 4].map(() => new Uint8Array(stride));
    for (let y = 0; y < h; y++) {
      const row = y * stride, up = row - stride;
      let best = 0, bestSum = Infinity;
      for (let f = 0; f < 5; f++) {
        const c = cand[f];
        let sum = 0;
        for (let x = 0; x < stride; x++) {
          const v = rgb[row + x], a = x >= 3 ? rgb[row + x - 3] : 0, b = y ? rgb[up + x] : 0, d = x >= 3 && y ? rgb[up + x - 3] : 0;
          let p;
          if (f === 0) p = v;
          else if (f === 1) p = v - a;
          else if (f === 2) p = v - b;
          else if (f === 3) p = v - ((a + b) >> 1);
          else { const q = a + b - d, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - d); p = v - (pa <= pb && pa <= pc ? a : pb <= pc ? b : d); }
          p &= 255; c[x] = p; sum += p < 128 ? p : 256 - p;
          if (sum >= bestSum) break;
        }
        if (sum < bestSum) { bestSum = sum; best = f; }
      }
      // the chosen filter again, in full (the loop above may have stopped early)
      const o = y * (stride + 1);
      out[o] = best;
      for (let x = 0; x < stride; x++) {
        const v = rgb[row + x], a = x >= 3 ? rgb[row + x - 3] : 0, b = y ? rgb[up + x] : 0, d = x >= 3 && y ? rgb[up + x - 3] : 0;
        let p;
        if (best === 0) p = v;
        else if (best === 1) p = v - a;
        else if (best === 2) p = v - b;
        else if (best === 3) p = v - ((a + b) >> 1);
        else { const q = a + b - d, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - d); p = v - (pa <= pb && pa <= pc ? a : pb <= pc ? b : d); }
        out[o + 1 + x] = p & 255;
      }
    }
    return out;
  }

  function encode(w, h, rgb) {
    const idat = deflate(filtered(w, h, rgb));
    const chunks = [];
    const chunk = (type, data) => {
      const c = new Uint8Array(12 + data.length);
      const len = data.length;
      c[0] = len >>> 24; c[1] = (len >>> 16) & 255; c[2] = (len >>> 8) & 255; c[3] = len & 255;
      for (let i = 0; i < 4; i++) c[4 + i] = type.charCodeAt(i);
      c.set(data, 8);
      const crc = crc32(c, 4, 8 + len);
      c[8 + len] = crc >>> 24; c[9 + len] = (crc >>> 16) & 255; c[10 + len] = (crc >>> 8) & 255; c[11 + len] = crc & 255;
      chunks.push(c);
    };
    const ihdr = new Uint8Array(13);
    ihdr[0] = w >>> 24; ihdr[1] = (w >>> 16) & 255; ihdr[2] = (w >>> 8) & 255; ihdr[3] = w & 255;
    ihdr[4] = h >>> 24; ihdr[5] = (h >>> 16) & 255; ihdr[6] = (h >>> 8) & 255; ihdr[7] = h & 255;
    ihdr[8] = 8; ihdr[9] = 2; // 8 bits, RGB
    chunk('IHDR', ihdr);
    chunk('IDAT', idat);
    chunk('IEND', new Uint8Array(0));
    const sig = [137, 80, 78, 71, 13, 10, 26, 10];
    const total = sig.length + chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(total);
    out.set(sig, 0);
    let p = sig.length;
    for (const c of chunks) { out.set(c, p); p += c.length; }
    return out;
  }

  W.png = { encode, deflate, crc32 };
})(globalThis.Wombat = globalThis.Wombat || {});
