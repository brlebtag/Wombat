# Checking a diagram

A diagram can be correct and still hard to read: a line over a box, two labels on each other, too many crossings. Wombat finds these problems, says where they are in the code, and lets you (or Claude) look at the picture closely.

## The warnings of the layout

Every time Wombat draws, it also checks the picture. A problem becomes a warning, at the line of the code that can fix it:

```
shop.wombat:14:9 warning: the line order -> invoice passes over the box "cart". Try place, rank same, or direction=right.
shop.wombat:20:1 warning: the text "pays" of the line order -> payment sits on the box "bank".
shop.wombat:1:1 warning: 14 crossings. Try another direction (direction=right), or rank same and place for the boxes that belong together.
```

Wombat warns about:

- two boxes on each other, a box drawn inside a group it does not belong to, two groups on each other;
- a line that passes over a box;
- two lines on top of each other (they read as one line);
- a label on a box, on a line or on another label;
- many crossings (more than a third of the lines, and at least 4);
- text smaller than 9 pixels;
- letters that the font inside Wombat does not have (they are drawn as "?").

The picture is still drawn: a warning is advice, not an error. On the page, the warnings are listed under the code; on the command line, they come before the result.

## The numbers

```
node cli/wombat.js shop.wombat --check
```

```
shop.wombat: ok (12 boxes, 15 lines, 2 groups) — 640×480, crossings 1, bends 18, length 2310, overlaps 0, lines through boxes 0, lines on lines 0, texts on things 0
```

The numbers point where to look. Lower is better, but the picture decides: sometimes one crossing reads better than a long detour.

## The picture as PNG

```
node cli/wombat.js shop.wombat -o shop.png          # the size of the SVG
node cli/wombat.js shop.wombat -o shop.png -s 2     # twice as big
```

Wombat draws the PNG itself, with the letters of the font inside it: no browser, and no fonts from the computer. The page (**Download PNG**) and the command line give the same file, byte for byte.

**A closer look:** `--crop x,y,width,height` keeps only a piece of the picture (in the pixels of the SVG), and `-s` enlarges it:

```
node cli/wombat.js shop.wombat -o corner.png --crop 100,250,160,140 -s 3
```

## What is where: --info

```
node cli/wombat.js examples/deploy.wombat --info
```

```
examples/deploy.wombat: diagram free "Deploy", direction=down, 357×615 pixels
numbers: crossings 0, bends 8, length 922, …

boxes (6):
  dev    person    at 97,44 size 64×64  (line 5)  "Developer"
  repo   cylinder  at 87,163 size 56×52  (line 6)  "Git"
  …
lines (7):
  dev -> repo : push  (line 13)  0 bends, length 55: 115,108 115,163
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

## What changed: --diff

Before changing a diagram, keep a copy. Then:

```
node cli/wombat.js shop.wombat --diff shop-before.wombat
```

```
shop-before.wombat -> shop.wombat:
lines added: order -> invoice
moved: 2 of 12 boxes
  invoice: +120, +0
  payment: +0, -60
numbers: crossings 3 -> 1, bends 20 -> 18
```

It says the boxes and lines added or removed, which boxes moved and by how much, and how the numbers changed. A small change in the code should give a small change in the picture; `--diff` shows when it does not.

## Text as curves

The SVG names the font Inter, with common fonts after it for computers that do not have Inter; the letters can then be a little wider or narrower than Wombat measured. `--text-curves` draws the letters of the SVG as curves, from the font inside Wombat, so the SVG looks the same everywhere (the text can no longer be selected or searched):

```
node cli/wombat.js shop.wombat -o shop.svg --text-curves
```
