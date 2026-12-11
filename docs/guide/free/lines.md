<!-- diagram: free -->
# Lines

A line joins two boxes: a call, a flow, a link, a part of a whole. You write it with the names of the two boxes and a little drawing of the line between them: `a -> b`.

## An arrow

<!-- picture: free/arrow -->
```wombat
diagram free "An arrow"
order -> invoice
```

![A box order above a box invoice, an arrow from order to invoice](../img/free/arrow.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVByzFNILCrKL1fiyi9KSS1S0LVTyMwry89MTuUCAA&name=free-arrow)

`->` is an arrow from `order` to `invoice`. The arrow also tells Wombat the flow: the box it starts from goes **above** the box it points at (or **left** of it, with `direction=right`).

## The body: solid or dashed

<!-- picture: free/bodies -->
```wombat
diagram free "Solid and dashed" direction=right
a -- b
c -> d
e ..> f
g .. h
```

![Four pairs of boxes: a plain solid line, a solid arrow, a dashed arrow, a dashed line with no head](../img/free/bodies.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=BcHRDcAgCAXAf6Z48V82qEs4ARVUklYT6v7pnbqMkBc9zJDqflwhS6HyTdME9bB2fK8rfMxDgpxxU0MuUDIwF3QaYMakHw&name=free-bodies)

The body of a line is made of **dashes** (solid) or **dots** (dashed): `--` or `->` is solid, `..` or `..>` is dashed. One or more: `-->` and `->` are the same line.

## The heads

A head goes at either end. On the right end it is written after the body (`-->`, `--|>`), on the left end before it (`<--`, `<|--`):

| Head | Left end | Right end |
|---|---|---|
| arrow | `<` | `>` |
| triangle | `<\|` | `\|>` |
| filled diamond | `*` | `*` |
| empty diamond | `o` | `o` |
| cross | `x` | `x` |
| circle with a cross | `+` | `+` |

<!-- file: examples/lines.wombat -->
<!-- picture: free/heads -->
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

![Six pairs of boxes, each joined by a different line: a filled diamond, a diamond with 1 and 0..* at the ends, a triangle, a dashed arrow, an arrow on both ends and a cross](../img/free/heads.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=XY_BbsQgDETvfMWI3qKA2iuqcuon9AcccBa0EFfANltpP75iV22l3jwj-3kmJDpVKtgqM_R7ZOS0c9PqCUNEptAgG-juOyygWuWYcVvQa6L9lHnGhC3lzAEhUZE9zJC_8QpfpTWLN-kNhc6M1BGoRQ5WHVEyYzIGH1Q73D-S6kwF-kVDjIF-tnbSKFxWrnC_Sz6mHGDMbRkU3gfnJ53yOQ3H2gWN62fyPC7v7x9lFOHVLFjhsEqPOOirKU-XxjDmijWLP3OAe_RQ3w&name=free-heads)

The heads come from UML, where each one means something (a triangle is "is a kind of", a diamond is "is made of"). In a free diagram they mean what you say they mean.

<!-- picture: free/plus -->
```wombat
diagram free "Contains"
folder +-- file
```

![A box folder above a box file; the line has a circle with a cross at the folder](../img/free/plus.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVByzs8rSczMK1biSsvPSUktUtDW1VVIy8xJ5QIA&name=free-plus)

`+` is a circle with a cross: in UML, "the folder contains the file".

## Which box goes above

Wombat puts the boxes in rows (layers), along the flow of the lines:

- an **arrow** points down the flow: in `a -> b`, `a` is above `b`;
- a **triangle** and a **diamond** point up: in `child --|> parent`, the parent is above; in `whole *-- part`, the whole is above;
- a **plain line** puts its first box above.

So the same two boxes can go either way, and the line decides. When a line should not decide, see [weight](layout.md#weight-a-line-that-does-not-pull).

## Texts on a line

<!-- picture: free/line-texts -->
```wombat
diagram free "Texts on lines"
customer "1" -- "0..*" order : places
order -> payment : paid by
```

![customer and order joined by a line labeled places, with 1 near customer and 0..* near order; an arrow labeled paid by from order to payment](../img/free/line-texts.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=Jck7CoAwEAXAPqd4bClEtLXwFF5gTVYJ5CObCOb2IpbD-MCncsKhIqBNnlZRMmLIUsm4u7aSREEzwVrQNI4DoagXxYIrspNqftoVF_ckuX3DwWPv5gU&name=free-line-texts)

- The **label** goes after ` : ` (a space on each side of the colon): `order -> payment : paid by`.
- A text **at an end** goes in quotes, next to its box: `customer "1" -- "0..*" order`. It is how UML writes how many (a multiplicity), and it can be any short text.

## Chains

<!-- picture: free/chain -->
```wombat
diagram free "A chain"
plan -> build -> test -> ship : on green
```

![Four boxes in a column joined by arrows; the last arrow, from test to ship, is labeled on green](../img/free/chain.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVByVEjOSMzMU-IqyEnMU9C1U0gqzcxJATFKUotLQHRxRmaBgpVCfp5CelFqah4XAA&name=free-chain)

`a -> b -> c` is two lines, `a -> b` and `b -> c`. A label at the end of a chain goes on its **last** line. The arrows of a chain can differ: `a -> b ..> c`.

## A line from a box to itself

<!-- picture: free/self -->
```wombat
diagram free "A loop"
build -> build : retry
build -> deploy
```

![A box build with a loop on its right side labeled retry, and an arrow down to deploy](../img/free/self.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVByVMjJzy9Q4koqzcxJUdC1U4AwrBSKUkuKKhHCKakFOfmVXAA&name=free-self)

A line from a box to itself is a loop on the right side of the box.

## The options of a line

Options go after the second name, before the label:

| Option | What it changes | Example |
|---|---|---|
| `stroke` | the color of the line and its heads | `stroke=red` |
| `line` | the width, 0.5 to 8 | `line=2` |
| `text`, `size`, `bold`, `italic` | its label | `text=#888 italic=true` |
| `style` | a named set of options | `style=hot` |
| `weight` | how hard the line pulls its boxes together (see [layout](layout.md#weight-a-line-that-does-not-pull)) | `weight=0` |

<!-- picture: free/line-options -->
```wombat
diagram free "Options of a line"
api -> db stroke=#c0392b line=3 : hot path
api -> logs stroke=#999 text=#999 italic=true : later
```

![A thick red arrow labeled hot path from api to db, and a thin grey arrow labeled later in grey italics from api to logs](../img/free/line-options.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PcpBCoNADEbhvaf4setCqasRplfoGaJGDR3NkIng8QXF7h68bxCajBaMxoz6m110LdARhCQr1xVlwfODoUNx0x_HR_9qwrs7d2zQYlZHJp9vmnQqfxxCgPPuV4lTkj66bYwWiZytOgA&name=free-line-options)

## Next

[Groups, notes and styles](groups-notes-styles.md): frames around boxes, notes, and colors.
