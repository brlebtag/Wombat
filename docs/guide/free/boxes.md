<!-- diagram: free -->
# Boxes

A box is a thing in the diagram: a server, a person, a step, an idea. This page shows how to make one, how to name it, what it says, and all its shapes. Its colors are on [groups, notes and styles](groups-notes-styles.md#styles).

## A box with node

<!-- picture: free/node -->
```wombat
diagram free "One box"
node api "Public API" shape=hexagon
```

![One hexagon with the text Public API](../img/free/node.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVDyz0tVSMqvUOLKy09JVUgsyFRQCihNyslMVnAM8FRSKM5ILEi1zUitSEzPz-MCAA&name=free-node)

A `node` line has three parts:

- `api` is the **name** of the box. The lines use it: `web -> api`. A name starts with a letter and has letters, digits, `_`, `.` or `-` (`api`, `db_main`, `web-2`).
- `"Public API"` is the **text** drawn in the box, in quotes. It is optional: without it, the box shows its name.
- `shape=hexagon` is an **option**, written `key=value`. Without it, the box is a rectangle (`shape=box`).

## Boxes without a node line

<!-- picture: free/implicit -->
```wombat
diagram free "No node lines"
browser -> server -> database
```

![Three rectangles, browser, server and database, joined by arrows](../img/free/implicit.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVDyy1fIy09JVcjJzEstVuJKKsovL04tUtC1UyhOLSqDsFISSxKTEotTuQA&name=free-implicit)

A name that a line uses, and that no `node` line declares, becomes a plain box with its name as text. That is the quickest way to start. Add a `node` line later, when the box needs a text or a shape; it may come before or after the lines that use the name.

## Texts on several lines

<!-- picture: free/lines-of-text -->
```wombat
diagram free "Two lines"
node api "Public API\nversion 2"
node db "Orders\n(PostgreSQL)" shape=cylinder
api -> db
```

![A box with two lines of text, Public API and version 2, above a cylinder with Orders and (PostgreSQL)](../img/free/lines-of-text.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=Lcy7CgJBDAXQfr7ikkoLG3sFS0FwRMttZjZxDYyZJfGBfy-C_eGwlsnLHVcXAV3eHU1NgpJ1FpRZQflZm47Y5f1gL_HQblj_AVfQ0Vk8BlvkHo_J5Xw6LAlxK7Nsxk9TY_H0m1ZbcE1f&name=free-lines-of-text)

`\n` in a text starts a new line. The box grows to fit its text: you never give a width or a height.

## The shapes

These fourteen shapes are for any diagram:

<!-- file: examples/shapes.wombat -->
<!-- picture: free/shapes -->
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

![Three rows of boxes, each with the name of its shape: box, rounded, pill, ellipse, circle; diamond, hexagon, cylinder, cloud, document; person, queue, folder, note](../img/free/shapes.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY9BcsMgDEX3nOKPum17g3TXG_QCBIRNgpGLcSe5fQcL026-ePOQBD7aqdgFoTCDvmbGNtuVN4KPhV2Nki8lTnM1L_j84fJUDwmw2uR1witCkQWJQ0UVHD3vJotnWNBVHqRwBRXZs2dPOurSUbUDrTGl07WzCg_ilOK68ek6qmaQi8WlYZVUBpCPdpE8dnZUPYFmfthJ8qk7qp5B7pli9lzG8M56IYJckn0MP0DVDeTF7QvnOlZ31gt30Mpl-1utpDKBvnfex58OULWAgqR_T1JSmUFZ6mhrZ2Px9oFrC9fCt2ATWplazC1ii5u5t5JaLC2y-QU&name=free-shapes)

Some common uses:

| Shape | Often means |
|---|---|
| `box`, `rounded` | a part of a system, a step |
| `pill` | a start or an end |
| `diamond` | a question, a choice |
| `cylinder` | a database, a store |
| `cloud` | the internet, a cloud service |
| `document`, `folder` | files |
| `person` | a user, a role (the text goes under the figure) |
| `queue` | a message queue |
| `note` | a remark (for a real note tied to a box, see [notes](groups-notes-styles.md#notes)) |

## The shapes of a flowchart

The symbols of a flowchart are shapes too, and a free diagram can use them:

<!-- picture: free/flow-shapes -->
```wombat
diagram free "Flowchart shapes" direction=right
node a "parallelogram" shape=parallelogram
node b "documents" shape=documents
node c "slanted" shape=slanted
node d "trapezoid" shape=trapezoid
node e "display" shape=display
node f "subroutine" shape=subroutine
node g "delay" shape=delay
node h "stored" shape=stored
node i "internal" shape=internal
node j "drum" shape=drum
node k "loopstart" shape=loopstart
node l "loopend" shape=loopend
node m "offpage" shape=offpage
node n "triangle" shape=triangle
node o "orjunction" shape=orjunction
node p "sumjunction" shape=sumjunction
node q "parallel" shape=parallel
node r "bracket" shape=bracket
a -> b -> c -> d -> e -> f
g -> h -> i -> j -> k -> l
m -> n -> o -> p -> q -> r
```

![Three rows of flowchart symbols, each with its name: parallelogram, documents, slanted, trapezoid, display, subroutine; delay, stored, internal, drum, loopstart, loopend; offpage, triangle, orjunction, sumjunction, parallel, bracket](../img/free/flow-shapes.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=XZJNcoMwDIX3nEKjfY-QLnsPgQU4MZYjm-m0p-8oAifN5pn39PlPOERalDaYlRnwK8n3tJI2qCsVrgghKk8tSr5oXNY2ZAkMBFhIKSVOYrPR8cu_0NERMMi0b5xbPbEeODIB1kS5cTiBw3o5ADalwr8SO9ADRxgwxFoS_fQt3Hp5Bqz7qLK3mLnv0ROHFsDArytwn78C1ib6cr6H82IEjLmxZkpn-fQOXAGD7r1H9u2FG2ASKbWRtrPaA0eSI5zDK8D52HsDlHkutPRbHdbL2ToXKS-Jn41z74AAil73_PjBfYmeOFSse9s79RI5dn--iffn4IACjkrTjftlDzsQfHzCaDKZBBM2mYfFhtUkmlxNbiZp2GzIJmJSTO4mOvwB&name=free-flow-shapes)

What each symbol means is on [the flowchart page](../process/flowchart.md#input-and-output). For a real flowchart, `diagram flowchart` draws the same symbols with their own words (`decision`, `data`, `document`…) and checks the flow.

## The options of a box

| Option | What it changes | Example |
|---|---|---|
| `shape` | the shape (above) | `shape=cylinder` |
| `fill` | the color inside | `fill=#eef6ff`, `fill=lightyellow` |
| `stroke` | the color of the border | `stroke=#336699` |
| `text` | the color of the text | `text=white` |
| `line` | the width of the border, 0.5 to 8 | `line=2` |
| `size` | the size of the text, 8 to 40 (13 by default) | `size=16` |
| `bold`, `italic` | the text | `bold=true` |
| `style` | a named set of these options | `style=warn` |

<!-- picture: free/box-options -->
```wombat
diagram free "Options of a box" direction=right
node a "fill" fill=#e8f4ff
node b "stroke and line" stroke=#c0392b line=3
node c "text" fill=#2c3e50 text=white
node d "size" size=20
node e "bold and italic" bold=true italic=true
a -> b -> c -> d -> e
```

![Five boxes: a light blue one, one with a thick red border, a dark one with white text, one with big text, and one in bold italic](../img/free/box-options.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NY1NCsIwEIX3PcVjuhZKq6CLeAXPkJ9JHYyJpBFLTy9pdPMxfO_xxomes37CZ2bQ7VUkxQXJQ8OkleAks61SZZnvpYvJMTTISwiEStXz2R-9b5EBLSWnB0NHhyCRCU2o3g7TZTS7VFOrW1DhtfyXRjvxaUBV6nOXwq3lQItsdUk2VuPQLINMCm5_JEUHsYQqVMlv_pn97jQOV5gKW-EquPsC&name=free-box-options)

Colors and styles are explained on [groups, notes and styles](groups-notes-styles.md#styles).

## Next

[Lines](lines.md): how the boxes connect.
