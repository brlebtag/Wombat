# Free diagrams

`diagram free` draws any diagram: boxes of any shape, lines of any kind, groups, notes. It has no rules about what connects to what. (For strict UML, Wombat will have `diagram uml …`.)

```
diagram free "A web app" direction=down
```

The first line has the title (in quotes, optional) and the direction of the main flow (optional): `down` (the default), `right`, `up` or `left`.

## Boxes

```
node api "Public API" shape=hexagon
```

- `api` is the name, used in the lines. It starts with a letter and has letters, digits, `_`, `.` or `-`.
- `"Public API"` is the text in the box. Without it, the box shows its name. `\n` starts a new line in the text: `"Public\nAPI"`.
- `shape=` is one of: `box` (the default), `rounded`, `pill`, `ellipse`, `circle`, `diamond`, `hexagon`, `cylinder`, `cloud`, `document`, `person`, `queue`, `folder`, `note`.

A name used in a line without a `node` line becomes a plain box. A `node` line after the line that used the name is fine: the declaration wins.

## Lines

```
a -> b                  an arrow
a -- b                  a plain line
a <-> b                 arrows on both ends
a ..> b                 dashed (two or more dots)
a --|> b                a triangle (like UML's generalization)
a *-- b                 a filled diamond at a
a o-- b                 an empty diamond at a
a --x b                 a cross at b
a -> b -> c             a chain: two lines
a -> b : label          the label, after " : "
a "1" -- "0..*" b       texts at the two ends of the line
```

The head goes on either end: `<-`, `<|--`, `--*`, `x--`. The line is dashed with dots instead of dashes: `..`, `<..`, `..|>`.

**Which box goes above?** The arrow points down the flow: in `a -> b`, `a` goes above `b`. A triangle or a diamond goes up: in `child --|> parent`, the parent is above, and in `whole *-- part`, the whole is above. A plain line puts its first box above.

**A box to itself** (`build -> build : retry`) is a loop on the right side of the box.

## Groups

```
group cloud "Cloud" {
  group front "Front" {
    node web "Web server"
  }
  node db "Database" shape=cylinder
}
```

A group draws a frame around its boxes. Groups go inside groups as deep as you like. A box belongs to the group where its `node` line is, or where the line that first uses it is. Lines connect boxes, not groups: `web -> db`, not `front -> db`.

## Notes

```
note "Under one hour." on prod
note "Read me first."
```

A note is a box with a folded corner. With `on`, a dashed line ties it to a box. A note can have a name (`note n1 "…" on prod`), to use it in hints.

## Styles

```
style warn fill=#fde2e1 stroke=#c0392b
node prod "Production" style=warn
node db "Database" fill=lightyellow bold=true
a -> b stroke=red line=2 : hot path
```

A style is a name for a set of options. Declare it once, at the top level, and use `style=name` on boxes, groups, notes and lines. An option written on the element itself wins over its style.

| Option | What it changes | Values |
|---|---|---|
| `fill` | the inside | `#rgb`, `#rrggbb` or a color name (`red`, `lightblue`…) |
| `stroke` | the border, or the line | a color |
| `text` | the text | a color |
| `line` | the width of the border or the line | 0.5 to 8 |
| `size` | the size of the text | 8 to 40 |
| `bold`, `italic` | the text | `true` or `false` |

## Layout hints

Wombat places everything by itself. When you know better, a hint says what you want, without coordinates, so it still works when the diagram grows:

```
rank same db files          these boxes on the same layer (row, or column with direction=right)
place audit below order     audit somewhere below order
place cache right of api    cache on api's layer, to its right
align api db                api and db on one line across the layers
a -> b weight=0             this line does not pull its boxes together
```

- Between two boxes of `rank same`, a line runs along the layer: straight from side to side when the boxes are next to each other, or under them when something is between.
- A hint that cannot be kept (it contradicts the lines or another hint) gives a warning with its line, and the picture follows the lines.
- `weight=` is a number: `0` lets the line go long, `2` or more pulls harder than the others.

## Comments

`#` starts a comment, to the end of the line: `a -> b   # the main flow`.

## Checking a diagram

```
node cli/wombat.js shop.wombat --check
```

prints the errors, the warnings and the numbers of the layout: crossings, bends, length, overlaps, lines through boxes, lines on lines, texts on things. Wombat tries to keep all of them low. They point where to look; the picture decides. The next chapter, [checking a diagram](03-checking.md), shows how to look closer.

The examples in `examples/` show all of this; open them on the page from the menu at the top.
