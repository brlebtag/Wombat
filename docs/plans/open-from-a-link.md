# A diagram opened from a link

The Ferret has a link under each example of its guide: **▶ Tocar na página** ("play on the page"). The link carries the code of the example in the address, so a click opens the page with the example in it, ready to play. Nothing is sent to a server: the code is in the part of the address after `#`, which the browser never sends.

This plan brings the same to Wombat. Under each picture of the guide, a link **▶ Open in the studio** opens the page with that diagram, so the reader can change it and see the picture change.

## How the Ferret does it

- **The address:** `https://brlebtag.github.io/Ferret/#codigo=<code>&nome=<name>`. The code is the text of the example, packed with deflate (raw, level 9) and written in base64 for addresses (`A-Z a-z 0-9 - _`, no `=`).
- **The guide:** `tools/figuras.js` writes the line `[▶ Tocar na página](…)` after each ` ```ferret ` block (`npm run docs`). `npm test` says when a link is out of date.
- **The page:** `js/musicas.js` has `parseLink` (reads the address), `decodeLink` (unpacks it with the browser's `DecompressionStream`, with a clear message when the link is broken or the code is too big) and `fromLink` (the name in the list). `js/app.js` opens it at load and on `hashchange`, then puts the address back to normal with `history.replaceState`, so a reload does not open the example again.
- **The name:** the example opens as a new song, beside yours. The same name with the same text just opens it. If you changed it, the example comes in as `name (2)`, and yours stays.
- **Folder mode:** the page does not open it. It says that the link opens on the page without a folder.

## What changes in Wombat

**The address:** `https://brlebtag.github.io/Wombat/#code=<code>&name=<name>`, packed the same way as the Ferret. In English, as the rest of Wombat.

The 296 whole diagrams of the guide give from 30 to 583 letters of code, 168 on average. That is a short link.

**The guide.** `tools/guide.js` (`npm run guide`) writes the link on the line after the picture of each example that has a `<!-- picture: … -->` mark (244 today):

~~~text
<!-- picture: start/first -->
```wombat
diagram free "Deploy"
dev -> repo : push
...
```

![Five boxes, dev, repo, build, test and prod, one under the other, joined by arrows down](../img/start/first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=…&name=start-first)
~~~

The name is the name of the picture, with `/` turned into `-` (`start-first`). `--check` (`npm test`) says when a link is missing or old. It unpacks the link and compares the text, and does not compare the packed letters. A new Node can pack the same text in other letters, and the link would still be right.

**The page.** It does what the Ferret's page does:

- At load and on `hashchange`, a `#code=…` opens the diagram as a new one in the list, beside the others, and the address goes back to normal.
- The same text already in the list just opens. If the reader changed it, it comes in as `start-first 2` (the way `freeName` already names them), and theirs stays.
- A broken link, a browser without `DecompressionStream`, or code too big (over 200,000 letters) gives a message in the status line, and nothing else changes.

**The folder mode** already uses the address: `#shop/checkout.wombat` opens that file. A `#code=` is not a file name, so the two do not mix. In folder mode the page says the link opens on the page without a folder, as the Ferret does. It writes nothing into the folder.

**The code** goes into a new small file, `js/studio/link.js`, with `parse`, `decode` and `encode`. The page and the guide tool both use it, so the address is written in one place. The packing in Node is `zlib.deflateRawSync`. In the browser it is `CompressionStream`, which the browser has, so the page needs no dependency.

## Stages

1. **The link in the page.** `#code=…&name=…` opens a diagram, with the messages for a broken link and for folder mode. A step in `test/page.html` opens a link and checks the list and the address. The guide's chapter on the studio (`start/03-the-studio.md`) says how it works.
2. **The links in the guide.** `npm run guide` writes the 244 links, and `npm test` checks them. One commit with all the chapters.
3. **A link to your own diagram** (if you want it). **File › Copy a link** puts the link of the diagram you are writing on the clipboard, to send to someone. `wombat file.wombat --link` prints the same link on the command line, so Claude can give a link to a diagram it drew, and you open it with one click, with no file to copy.

## What is still open

- **The words of the link.** "▶ Open in the studio" (recommended: the guide calls the page "the studio"), or "▶ Try it", or "▶ Open on the page".
- **Where the link goes.** Under the picture (recommended: the reader sees the picture, then the link to change it), or between the code and the picture, as the Ferret puts it right after the code.
- **The examples with a version chosen** (`<!-- picture: talk-a side=a -->`). The link opens the code, and the studio shows the version written first. Recommended: leave it so in stage 2. The code has every version, and the studio lets the reader choose.
- **Stage 3**, yes or no. Recommended: yes, because `--link` is the shortest way for Claude to show you a diagram from another project.

## Recommendation

Stages 1 and 2 together: the link without the guide has no one to use it, and the guide without the page opens nothing. Stage 3 after, on its own go-ahead. No prototype is needed: the Ferret has already tried the idea, and the numbers above show the links are short.

## How it turned out

**Stage 1 (0.45.0).** `js/studio/link.js` has `parse`, `decode` and `encode`, plus `encodeSync` and `decodeSync` for Node (zlib). The page opens `#code=…&name=…` at load and on `hashchange`. It reads the address before folder mode puts a file's name there, so in folder mode it can still say why it does not open the link. A broken link says "the link is broken (is a piece of it missing?)" in the status line, and nothing changes. `npm test` checks the round trip, the names of folder mode and a broken link. `test/page.html` has two new steps: a link opens a new diagram and the address goes back to normal, and the same link again adds nothing. All 14 steps pass.

**Stage 2 (0.46.0).** `npm run guide` writes `[▶ Open in the studio](…)` on the line after the picture of each example that makes one: 238 links on 50 pages. The name of the link is the name of the picture, with `-` for `/` (`start-first`, `uml-class-members`). `--check` reads each link back and compares the code and the name, not the packed letters, so a new Node cannot make it fail. The longest example gives a link of under 700 letters.

**Stage 3 (0.47.0).** **File › Copy a link to this diagram** puts the link on the clipboard. On GitHub Pages and on `npm run web` it points to the page it was made on; from the disk (`file:`), to GitHub Pages. `wombat file.wombat --link` prints the link, also when the file has errors, so you can show someone the problem. Its name is the file's name. `npm test` runs `--link` and reads the link back. The `wombat` skill tells Claude to give the user a link.
