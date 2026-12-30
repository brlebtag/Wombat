# Checking a diagram

A diagram can be correct and still hard to read: a line over a box, two labels on each other, too many crossings. Wombat finds these problems, says where they are in the code, and lets you (or Claude) look at the picture closely.

## The warnings of the layout

Every time Wombat draws, it also checks the picture. A problem becomes a **warning**, at the line of the code that can fix it. Here, a lead and three developers who all use the same three tools:

<!-- expect: warning: 9 crossings. -->
<!-- picture: start/check-team -->
```wombat
diagram free "Team"
lead -> dev1
lead -> dev2
lead -> dev3
dev1 -> repo
dev2 -> repo
dev3 -> repo
dev1 -> board
dev2 -> board
dev3 -> board
dev1 -> chat
dev2 -> chat
dev3 -> chat
```

![Three developers, each with lines to the same three tools: the lines cross nine times](../img/start/check-team.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VcoxCoAwDEDRvacI3R1sdk_hBaKJVbBUgnh-acEQx8f_fFBWKrCpCMRZqMRwCjEME7A8o0fywNByg8pVG5IHevRtqaRsnwl_6ue6023jBzS8&name=start-check-team)

```
team.wombat:1:1 warning: 9 crossings. Try another direction (direction=right), or rank same and place for the boxes that belong together.
```

When every box of one row connects to every box of the next, the lines must cross, wherever the boxes go: no hint helps. The fix is in what the diagram says. The three developers do the same thing, so say it once:

<!-- picture: start/check-team-fixed -->
```wombat
diagram free "Team"
node team "Developers\n(dev1, dev2, dev3)"
lead -> team
team -> repo
team -> board
team -> chat
```

![One box for the three developers, with a line to each tool: no crossings](../img/start/check-team-fixed.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PYs7CoAwEAX7nGLZSkELtbfyCJY2q_v8gElklZxfSJFmYGBGLzlMPO0GEM8Qzy5EBX0QTzwh4Y4P7F1CpUhdQ4rUZw41uxui1I65dnlpRzI8scgaxbTYdsrnfg&name=start-check-team-fixed)

Wombat warns about:

- two boxes on each other, a box drawn inside a group it does not belong to, two groups on each other;
- a line that passes over a box;
- two lines on top of each other (they read as one line);
- a label on a box, on a line or on another label;
- a label more than 40 pixels away from its own line (it seems to belong to nothing);
- many crossings (more than a third of the lines, and at least 4);
- text smaller than 9 pixels;
- letters that the font inside Wombat does not have (they are drawn as "?").

The picture is still drawn: a warning is advice, not an error. On the page, the warnings are listed under the code; on the command line, they come before the result.

## The numbers

```
node cli/wombat.js team.wombat --check
```

```
team.wombat: ok (5 boxes, 4 lines) — 264×266, crossings 0, bends 4, length 280, overlaps 0, lines through boxes 0, lines on lines 0, texts on things 0
```

`--check` writes no picture. It says the size of the picture, and the numbers of the layout: the **crossings** (pieces of lines that cross), the **bends** (corners of the lines), the **length** of all the lines, the **overlaps** (boxes on boxes), the lines through boxes, the lines on lines, and the texts on things. When lines cross, `--check` also names them, the first ten, with their lines in the code and the point (in pixels) where they cross:

```text
order-process.wombat: crossing: inStock -> pack (line 24) × reject ..> Customer (line 31) at 717,320
```

`--info` lists them all. The numbers point where to look. Lower is better, but the picture decides: sometimes one crossing reads better than a long detour.

## The picture as PNG

```
node cli/wombat.js team.wombat -o team.png          # the size of the SVG
node cli/wombat.js team.wombat -o team.png -s 2     # twice as big
```

Wombat draws the PNG itself, with the letters of the font inside it: no browser, and no fonts from the computer. The page (**Download PNG**) and the command line give the same file, byte for byte.

**A closer look:** `--crop x,y,width,height` keeps only a piece of the picture (in the pixels of the SVG), and `-s` enlarges it:

```
node cli/wombat.js examples/deploy.wombat -o corner.png --crop 100,250,160,140 -s 3
```

## What is where: --info

```
node cli/wombat.js examples/deploy.wombat --info
```

```
examples/deploy.wombat: diagram free "Deploy", direction=down, 357×615 pixels
numbers: crossings 0, bends 8, length 922, overlaps 0, lines through boxes 0, lines on lines 0, texts on things 0

boxes (6):
  dev    person    at 97,44 size 64×64  (line 5)  "Developer"
  repo   cylinder  at 87,163 size 56×52  (line 6)  "Git"
  build  rounded   at 28,285 size 56×36  in ci  (line 8)  "Build"
  test   diamond   at 111,361 size 84×58  in ci  (line 9)  "Test"
  …
```

Every box, group and line, with its place in the picture (in pixels, 0,0 at the top left) and its line in the code. `--json` gives the same as JSON, for scripts.

## Pointing at a part: --at

When something in the picture looks wrong, `--at` says which line of the code drew it:

```
node cli/wombat.js examples/deploy.wombat --at 150,362
```

```
at 150,362:
  the box test (line 9): diamond at 111,361 size 84×58
  inside the group ci (line 7)
```

With a name, `--at` says where that box or group is, its lines, the boxes close to it and the lines that pass over it:

```
node cli/wombat.js examples/deploy.wombat --at test
```

```
test (line 9): the box, diamond, at 111,361 size 84×58, center 153,390, inside ci
  line build -> test (line 14): 56,321 56,341 139,341 139,370.7
  line test -> prod : green (line 15): 153,419 153,545.8
  line test -> dev : red (line 16): 167,370.7 167,118 143,118 143,108
```

## What changed: --diff

Before changing a diagram, keep a copy. In [the chapter on free diagrams](../free/layout.md#hints), `rank same stock audit` was added to `orders.wombat`; with a copy from before:

```
node cli/wombat.js orders.wombat --diff orders-before.wombat
```

```
orders-before.wombat -> orders.wombat:
moved: 4 of 6 boxes
  order: +131, +0
  shop: +131, +0
  stock: +72, +76
  pay: +58, +0
numbers: length 317 -> 407, width 158 -> 230
size: 190×324 -> 262×324
```

It says the boxes and lines added or removed, which boxes moved and by how much (in pixels, right and down), and how the numbers changed. A small change in the code should give a small change in the picture; `--diff` shows when it does not. `--diff HEAD` compares with the file in the last commit, when the file is in git.

## Side by side: --sheet

`--diff` says what moved; to see it, put the two pictures side by side:

```
node cli/wombat.js orders-before.wombat orders.wombat --sheet -o compare.png
```

```
compare.png (508×374, 2 pictures: orders-before.wombat, orders.wombat)
```

`--sheet` writes one picture (`.png` or `.svg`) with the pictures of the files given, left to right in the order given, the name of each under it, on a gray background. Many pictures make several rows. Besides `.wombat` files, a sheet takes the `.svg` pictures that Wombat wrote, and a chapter of this guide (`docs/guide/04-uml-structure.md`): its pictures. `-s` and `--crop` work as for one picture.

With [versions](04-talking.md#versions-two-ways-side-by-side), `--use side=all` puts every version of `side` on the sheet.

## Text as curves

The SVG names the font Inter, with common fonts after it for computers that do not have Inter; the letters can then be a little wider or narrower than Wombat measured. `--text-curves` draws the letters of the SVG as curves, from the font inside Wombat, so the SVG looks the same everywhere (the text can no longer be selected or searched). The pictures of this guide are made that way:

```
node cli/wombat.js team.wombat -o team.svg --text-curves
```

Next: [the studio](03-the-studio.md), the page where you write and see a diagram.
