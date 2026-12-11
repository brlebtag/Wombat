# Free diagrams

`diagram free` draws any diagram: boxes of any shape, lines of any kind, groups, notes. It has no rules about what connects to what. (For strict UML, there is `diagram uml …`: chapters 4 to 6.)

```wombat
diagram free "A web app" direction=down
```

The first line has the title (in quotes, optional) and the direction of the main flow (optional): `down` (the default), `right`, `up` or `left`.

## Boxes

```
node api "Public API" shape=hexagon
```

- `api` is the **name**, used in the lines. It starts with a letter and has letters, digits, `_`, `.` or `-`.
- `"Public API"` is the **text** in the box. Without it, the box shows its name. `\n` starts a new line in the text: `"Public\nAPI"`.
- `shape=` is the **shape**. Here are all of them:

<!-- file: examples/shapes.wombat -->
<!-- picture: free-shapes -->
```wombat
diagram free "The shapes" direction=right
# Every shape of a free diagram, from left to right.
node a "box"
node b "rounded" shape=rounded
node c "pill" shape=pill
node d "ellipse" shape=ellipse
node e "circle" shape=circle
node f "diamond" shape=diamond
node g "hexagon" shape=hexagon
node h "cylinder" shape=cylinder
node i "cloud" shape=cloud
node j "document" shape=document
node k "person" shape=person
node l "queue" shape=queue
node m "folder" shape=folder
node n "note" shape=note
a -> b -> c -> d -> e
f -> g -> h -> i -> j
k -> l -> m -> n
```

![Three rows of boxes, each with the name of its shape: box, rounded, pill, ellipse, circle; diamond, hexagon, cylinder, cloud, document; person, queue, folder, note](img/free-shapes.svg)

The symbols of a flowchart are shapes too: `parallelogram`, `documents`, `slanted`, `trapezoid`, `display`, `subroutine`, `delay`, `stored`, `internal`, `drum`, `loopstart`, `loopend`, `offpage`, `triangle`, `orjunction`, `sumjunction`, `parallel`, `bracket`. The [flowchart chapter](10-flowcharts.md#the-symbols) shows what each one means; for a real flowchart, `diagram flowchart` also checks it.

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

The body of a line is made of dashes (solid) or dots (dashed). A head goes on either end: `<-`, `<|--`, `--*`, `x--`. All of them together:

<!-- file: examples/lines.wombat -->
<!-- picture: free-lines -->
```wombat
diagram free "The lines"
# The heads of a line: > arrow, |> triangle, * filled diamond, o diamond, x cross. Dots make it dashed.
whole *-- part : filled diamond
team "1" o-- "0..*" member : diamond
child --|> parent : triangle
client ..> service : dashed arrow
a <-> b : both ways
cause --x blocked : cross
```

![Six pairs of boxes, each joined by a different line: a filled diamond, a diamond with 1 and 0..* at the ends, a triangle, a dashed arrow, an arrow on both ends and a cross](img/free-lines.svg)

**Which box goes above?** The arrow points down the flow: in `a -> b`, `a` goes above `b`. A triangle or a diamond goes up: in `child --|> parent`, the parent is above, and in `whole *-- part`, the whole is above. A plain line puts its first box above.

**A box to itself** (`build -> build : retry`) is a loop on the right side of the box.

## Groups

A group draws a frame around its boxes. Put the boxes (their `node` lines) inside its `{ }`:

<!-- picture: free-groups -->
```wombat
diagram free "Groups"
node user "User" shape=person
group cloud "Cloud" {
  group front "Front" {
    node web "Web server"
  }
  node db "Database" shape=cylinder
}
user -> web : HTTPS
web -> db : SQL
```

![A person outside, and a frame Cloud with a frame Front inside it; the web server is in Front, the database in Cloud](img/free-groups.svg)

- The `{` ends the line of the group, and the `}` is alone on its line.
- Groups go inside groups as deep as you like.
- A box belongs to the group where its `node` line is, or where the line that first uses it is.
- Lines connect boxes, not groups: `web -> db`, not `front -> db`.

## Notes

<!-- picture: free-notes -->
```wombat
diagram free "Notes"
node prod "Production" shape=cloud
build -> test -> prod
note "Under one hour." on prod
note "Read me first."
```

![A note with a folded corner tied to the cloud by a dashed line, and a note alone](img/free-notes.svg)

A note is a box with a folded corner. With `on`, a dashed line ties it to a box. A note can have a name (`note n1 "…" on prod`), to use it in hints.

## Styles

<!-- picture: free-styles -->
```wombat
diagram free "Styles"
style warn fill=#fde2e1 stroke=#c0392b
node prod "Production" style=warn
node db "Database" shape=cylinder fill=lightyellow bold=true
api -> prod stroke=red line=2 : hot path
api -> db
```

![The production box in light red with a red border, the database in light yellow with bold text, and a thick red line to production](img/free-styles.svg)

A **style** is a name for a set of options. Declare it once, at the top level, and use `style=name` on boxes, groups, notes and lines. An option written on the element itself wins over its style.

| Option | What it changes | Values |
|---|---|---|
| `fill` | the inside | `#rgb`, `#rrggbb` or a color name (`red`, `lightblue`…) |
| `stroke` | the border, or the line | a color |
| `text` | the text | a color |
| `line` | the width of the border or the line | 0.5 to 8 |
| `size` | the size of the text | 8 to 40 |
| `bold`, `italic` | the text | `true` or `false` |

## Layout hints

Wombat places everything by itself. When you know better, a **hint** says what you want, without coordinates, so it still works when the diagram grows. Here is a diagram without hints:

<!-- picture: free-hints -->
```wombat
diagram free "Orders"
node shop "Shop"
shop -> order -> pay -> ship
order -> stock
pay -> audit
```

![Shop, order, pay and ship one under the other; stock beside pay, audit beside ship](img/free-hints.svg)

The two stores, `stock` and `audit`, are on different rows. `rank same` puts them on the same row:

<!-- picture: free-rank -->
```wombat
diagram free "Orders"
node shop "Shop"
shop -> order -> pay -> ship
order -> stock
pay -> audit
rank same stock audit
```

![The same diagram: stock is now on the bottom row, next to ship and audit](img/free-rank.svg)

And `place` puts one box on a side of another:

<!-- picture: free-place -->
```wombat
diagram free "Orders"
node shop "Shop"
shop -> order -> pay -> ship
order -> stock
pay -> audit
place audit below ship
```

![The same diagram: audit is now below ship](img/free-place.svg)

All the hints:

```
rank same db files          these boxes on the same layer (row, or column with direction=right)
place audit below order     audit somewhere below order (also above, left of, right of)
place cache right of api    cache on api's layer, to its right
align api db                api and db on one line across the layers
a -> b weight=0             this line does not pull its boxes together
```

- Between two boxes of `rank same`, a line runs along the layer: straight from side to side when the boxes are next to each other, or under them when something is between.
- A hint that cannot be kept (it contradicts the lines or another hint) gives a warning with its line, and the picture follows the lines.
- `weight=` is a number: `0` lets the line go long, `2` or more pulls harder than the others.
- On the page, dragging a box beside another writes a `place` line for you.

## Comments

`#` starts a comment, to the end of the line: `a -> b   # the main flow`.

## Checking a diagram

```
node cli/wombat.js shop.wombat --check
```

prints the errors, the warnings and the numbers of the layout: crossings, bends, length, overlaps, lines through boxes, lines on lines, texts on things. Wombat tries to keep all of them low. They point where to look; the picture decides. The next chapter, [checking a diagram](start/02-checking.md), shows how to look closer.

The examples in `examples/` show all of this; open them on the page from **File › Examples**.
