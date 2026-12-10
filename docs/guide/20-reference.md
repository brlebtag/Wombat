# Reference

Everything Wombat 0.2.0 reads and does, on one page. The chapters teach it: [first diagram](01-first-diagram.md), [free diagrams](02-free.md), [checking a diagram](03-checking.md).

## The file

- Text, UTF-8, extension `.wombat`. One statement per line.
- `#` starts a comment (outside quotes), to the end of the line.
- Texts go in double quotes: `"Public API"`. Inside them: `\"` a quote, `\\` a backslash, `\n` a new line.
- Options are `name=value`, with no spaces around `=`; a value with spaces goes in quotes: `name="two words"`.
- A label comes after ` : ` (a colon with a space on each side) and runs to the end of the line.
- A block opens with `{` at the end of a line and closes with `}` alone on its line.

## The first line

```
diagram <kind> ["Title"] [direction=down|right|up|left]
```

| Kind | What it draws |
|---|---|
| `free` | any shape, any line |

## diagram free

| Statement | Example |
|---|---|
| a box | `node api "Public API" shape=hexagon fill=#eef style=main` |
| a group | `group ci "CI" { … }` |
| a note | `note "Text." on api`, `note n1 "Text."` |
| a style | `style main fill=#eef stroke=#336 bold=true` |
| a line | `a -> b`, `a -> b -> c : label`, `a "1" -- "0..*" b` |
| same layer | `rank same a b c` |
| a relative place | `place a below b`, `place a above b`, `place a left of b`, `place a right of b` |
| one line across the layers | `align a b c` |

**Shapes:** `box`, `rounded`, `pill`, `ellipse`, `circle`, `diamond`, `hexagon`, `cylinder`, `cloud`, `document`, `person`, `queue`, `folder`, `note`.

**Lines:** a body of dashes (`--`, solid) or dots (`..`, dashed), with an optional head on each end.

| Head | Left end | Right end | Goes |
|---|---|---|---|
| arrow | `<` | `>` | down the flow |
| triangle | `<\|` | `\|>` | up |
| filled diamond | `*` | `*` | up |
| diamond | `o` | `o` | up |
| cross | `x` | `x` | — |

**Options of a box:** `shape`, `style`, `fill`, `stroke`, `text`, `line`, `size`, `bold`, `italic`.
**Options of a group or a note:** `style`, `fill`, `stroke`, `text`, `line`, `size`, `bold`, `italic`.
**Options of a line:** `style`, `stroke`, `text`, `line`, `size`, `bold`, `italic`, `weight` (a number, 0 or more; 1 is the default).

| Option | Values |
|---|---|
| `fill`, `stroke`, `text` | `#rgb`, `#rrggbb`, or a color name |
| `line` | 0.5 to 8 |
| `size` | 8 to 40 (the text of a box is 13) |
| `bold`, `italic` | `true`, `false` (also `yes`, `no`) |

## The command line

```
node cli/wombat.js <file.wombat> [more files] [options]
```

| Option | What it does |
|---|---|
| (none) | writes `file.svg` next to each file |
| `-o`, `--out <file>` | writes the picture there: `.svg` or `.png` (one file only) |
| `-s`, `--scale <n>` | the PNG at n times the size, 0.25 to 8 (1 is the size of the SVG) |
| `--crop <x,y,w,h>` | only that piece of the PNG, in pixels of the SVG |
| `--text-curves` | the SVG draws the letters as curves (the same everywhere, without Inter installed) |
| `--check` | prints the errors, the warnings and the layout numbers; writes nothing |
| `--info` | the boxes, groups and lines with their places (pixels of the SVG, 0,0 at the top left) and their lines in the code; the numbers; the warnings |
| `--json` | the same as `--info`, as JSON |
| `--at <x,y>` | what is at that point: boxes, lines, labels, groups, each with its line in the code |
| `--at <name>` | where a box or group is, its lines, what is close to it and what passes over it |
| `--diff <old.wombat>` | boxes and lines added or removed, the boxes that moved (by their centers), and the numbers before and after |
| `-q`, `--quiet` | prints only errors and warnings |
| `-h`, `--help` | the help |
| `-v`, `--version` | the version |

Messages look like `shop.wombat:12:5 error: …`. The exit code is 0 when all is well, 1 when a file has errors, 2 when the command is wrong.

**The layout numbers** of `--check`: crossings (pieces of lines that cross), bends (corners of the lines), length (of all the lines, in pixels), overlaps (boxes on boxes, boxes in a group not theirs), lines through boxes, lines on lines (two lines on the same track), texts on things (labels on boxes, lines or other labels).

**The warnings of the layout** (on the page and on the command line, also without `--check`): boxes or groups on each other, a box inside a group not its own, a line over a box, two lines on top of each other, a label on a box, a line or another label, many crossings (at least 4, and more than a third of the lines), text smaller than 9, and letters the font inside Wombat does not have.

## The page

- `index.html` opens straight from the disk; `npm run web` serves it at `http://localhost:5321` (`-- --port 8080` for another port).
- The picture is drawn again as you type; with errors, the last good picture stays, faded, and the messages are listed under the code (a click goes to the line).
- A click on a part of the picture goes to its line in the code.
- **Download SVG** (Ctrl+S) and **Download PNG** (Ctrl+Shift+S, at twice the size) save the picture. The PNG is drawn by Wombat: the same bytes as `-o file.png -s 2`.
- The menu at the top opens the examples; "Your diagram" brings your code back. Your code is kept in this browser.
- `npm run web -- --dir diagrams/` is the folder mode of the server (the page will use it in a later version).

## The same picture everywhere

Wombat measures text with the widths of the Inter font, carried inside it (`js/text/inter.js`), never with the fonts of the computer, and draws the PNG with the outlines of its letters (`js/text/inter-outlines.js`). The page and the command line run the same files of `js/`, so the SVG and the PNG are the same, byte for byte. The SVG names Inter, with common fonts after it for computers that do not have Inter (or `--text-curves`).

## For people changing Wombat

| Command | What it does |
|---|---|
| `npm test` | the version, the examples file and the regression tests (the SVG byte for byte, the md5 of the PNG, the numbers, the messages, and the outputs of `test/commands.txt`) |
| `npm run test:update` | writes the test references again (after looking at the pictures that changed, in `test/out/`) |
| `npm run examples` | writes `js/examples.js` from `examples/*.wombat` |
| `npm run bump 0.2.0` | the version in `package.json`, `index.html` and `js/wombat.js` |
| `node tools/font.js <folder>` | writes the font tables from the Inter `.ttf` files |
