# Wombat: a diagram language with automatic layout

The proposal, to decide whether and how to start. Nothing here is built yet: this is the plan, the risks and what is still open. The UML part of the language has its own document: [The UML sub-language](uml-language.md).

## Short answer

**It can be done, and it is worth it.** Half of the hard work is already solved in the Weasel and the Ferret: the way of working (plans, one version per stage, tests), the page with no dependencies, the command line, the local server that shares a folder with Claude, and the habit of giving Claude tools to check its own work.

The hard part is not drawing boxes and arrows. **The hard part is the layout:** placing the boxes and routing the lines so the diagram reads well, without the author writing a single coordinate. That is the center of the project, the way the "ears" were the center of the Ferret. The second hard part is **following UML for real**: the right shape, the right arrowhead, and an error when the text breaks a UML rule.

## What Wombat is

A text language for diagrams. You declare the parts and how they connect; Wombat picks the shapes, places everything and draws the lines. One file is one diagram:

```
diagram free "Deploy pipeline"

node dev  "Developer"      shape=person
node repo "Git repository" shape=cylinder
group ci "CI" {
  node build "Build"
  node test  "Tests"
  node scan  "Security scan"
}
node prod "Production" shape=cloud

dev -> repo : push
repo -> build -> test -> prod
build -> scan
scan ..> prod : blocks a bad release
```

Like its siblings:

- **A web page and a command line** that run the same `js/` files, so the picture is the same, byte for byte, in both.
- **The page has no dependencies and no build:** it opens straight from `index.html` and from GitHub Pages. The command line needs only Node 18+.
- **Deterministic:** the same file gives the same SVG and the same PNG, byte for byte. No random numbers, no clock, no installed fonts.
- **The code is the source of truth.** What the page does (dragging a box, choosing a direction) becomes a line in the code.
- **Errors and warnings** with file, line and column, in plain English, saying what to do.

The whole project is in English: the language, the guide, the messages, the plans and the commits.

## Sub-languages

The first line chooses the sub-language. Every sub-language shares the same basic rules (one statement per line, `#` comments, `name=value` options, quoted text, `{ }` blocks), so learning one teaches most of the others.

```
diagram free                  # free: any shape, any line, no rules beyond the basics
diagram uml class             # UML: the class diagram, following UML
diagram uml usecase
diagram uml sequence
```

- **Free (`diagram free`)** is for any diagram: architecture sketches, flows, mind maps, org charts. Shapes and lines are chosen freely. A name used in an edge without a declaration becomes a plain box.
- **A strict sub-language (`diagram uml …`)** has its own words, and its own rules. Every element must be declared. Each line kind exists only where UML allows it: an `<<include>>` between an actor and a use case is an error, and so is a transition with a trigger out of an initial state. The shapes and the arrowheads are the ones UML defines; you can change colors, not notation.

The same edge syntax works everywhere, and it looks like the drawing: `-` is a solid line, `.` a dashed one, and the ends say the heads (`>` arrow, `|>` hollow triangle, `*` filled diamond, `o` hollow diamond). In `free`, any combination is fine. In `uml class`, only the combinations that are a UML relationship are allowed, and each one has its UML name in the messages:

```
Customer --|> Party                       # generalization
Order ..|> Payable                        # interface realization
Order "1" *-- "1..* +lines" OrderLine     # composition, with multiplicities and a role name
Order ..> Clock <<use>>                   # usage dependency
Order *..> Clock                          # error: "*..>" is not a UML relationship. Did you mean composition (*--)?
```

**UML first, other sub-languages later.** The design leaves room for more (`c4`, entity-relationship, BPMN, network), each as a new folder of rules on the same core. None of them is in this plan.

### Free, in more detail

```
diagram free "Support flow" direction=right

style warn fill=#fde2e1 stroke=#c0392b

node start "Ticket arrives" shape=pill
node triage "Triage" shape=diamond
node bot "Answer with a template"
node human "Send to a person" style=warn
node done "Closed" shape=pill

start -> triage
triage -> bot : known problem
triage -> human : new problem
bot -> done
human -> done
note "Under one hour for paying customers." on human
```

- **Shapes:** `box` (the default), `rounded`, `pill`, `ellipse`, `circle`, `diamond`, `hexagon`, `cylinder`, `cloud`, `document`, `person`, `queue`, `folder`, `note`.
- **Lines:** `->`, `<->`, `--`, `..>`, `..`, with a label after `:`, and chains (`a -> b -> c`).
- **Groups:** `group name "Label" { … }`, nested as deep as you like.
- **Style:** `style name …` once, `style=name` on the element; colors, line width, font size.
- **Layout hints** (below): `direction=`, `rank same`, `place`, `align`.

### UML, in short

Each UML diagram kind is its own sub-language, with the words of [uml-diagrams.org](https://www.uml-diagrams.org/) (the reference for this project). A class diagram:

```
diagram uml class "Shop"

package sales {
  abstract class Party {
    - id : UUID {readOnly}
    + name : String
  }
  class Customer {
    + email : String [0..1]
    + register(email : String) : Customer
    static + count : Integer = 0
  }
  class Order {
    - placedAt : DateTime
    + total() : Money {query}
  }
  class OrderLine {
    + quantity : Integer = 1
  }
  enum OrderStatus { open, paid, shipped, cancelled }
  interface Payable {
    + pay(amount : Money) : Receipt
  }
}

Customer --|> Party
Order ..|> Payable
Customer "1" -- "0..* +orders" Order : places >
Order "1" *-- "1..* +lines {ordered}" OrderLine
Order --> OrderStatus : status
note "Totals are cached after payment." on Order
```

The members are written as UML writes them (`visibility name : type [multiplicity] = default {properties}`), and Wombat draws them the UML way: `abstract` makes the name italic, `static` underlines the member, `<<use>>` is drawn as «use». A sequence diagram:

```
diagram uml sequence "Checkout"

actor customer : Customer
lifeline web : WebShop
lifeline orders : OrderService
lifeline bank : PaymentGateway

customer -> web : checkout(cart) {
  web -> orders : place(cart) {
    orders -> bank : charge(total) {
      return receipt
    }
    alt [receipt.ok] {
      orders ->> mail : sendConfirmation()
    } else {
      orders -> orders : cancel()
    }
    return order
  }
  return page
}
```

A call with a block draws its activation bar for the length of the block, and `return` draws the dashed reply to the caller. Fragments (`alt`, `opt`, `loop`, `par`, `break`, `critical`, `ref`…) are blocks too, so they always close. The [UML document](uml-language.md) has every diagram kind: the elements, the lines, the rules Wombat checks, and a proposed syntax for each.

## Why a new language

There are good diagram tools already. None of them joins what Wombat needs:

| What exists | Good at | Why it is not enough |
|---|---|---|
| PlantUML | Many UML diagram kinds | Needs Java (and Graphviz for most kinds). The layout is Graphviz's, which knows nothing about UML, and it is hard to steer. It does not check UML rules. |
| Mermaid | Runs in the browser, very popular | Covers only part of UML (no use case, component or deployment diagrams). Little control over the layout. Not strict. |
| Graphviz (DOT) | The classic layered layout | A native program, no UML at all, no notation. |
| D2 | Modern syntax, nice themes | Not UML, no strictness; its best layout engine is not free. |
| Structurizr DSL | The C4 model | Not UML. |

The space for Wombat: **short text + strict UML from uml-diagrams.org + a free mode + the same picture everywhere, byte for byte + a page with no installs + tools that let Claude check a diagram without a person looking first.**

From what Claude already knows well, Wombat borrows on purpose: arrows that look like the drawing (close to PlantUML), UML's own text syntax for members and transitions, and `{ }` blocks. Claude makes fewer mistakes in a notation it has seen many times.

## The center of the project: the layout

"The best layout possible" needs a definition, so Wombat can measure it, test it and report it. A good diagram has, in this order:

1. **No overlaps:** no box on a box, no line through a box, no label on a line or on another label. These are errors in Wombat's own output, never accepted.
2. **The conventions of its kind:** in a class diagram, the general class above the specific ones; in an activity, the flow from top to bottom; in a use case diagram, actors outside the subject, on the sides; in a sequence diagram, time going down.
3. **Few crossings** between lines.
4. **Few bends**, and short lines.
5. **Balance:** symmetry, a sensible aspect ratio, groups kept tight.

Each of these is a number. `--info` reports them, `--check` warns about them, and the tests watch them, so a change to the engine that makes the diagrams worse shows up before a commit.

### The engines

Different diagram kinds need different engines:

- **Layered (the Sugiyama method)** for everything that is a graph: free diagrams, class, package, component, deployment, use case, activity, state machine. It works in steps: break cycles, put each box in a layer, order each layer to cut crossings, give the coordinates, route the lines. It is the method behind Graphviz `dot` and ELK Layered, and it is well documented. Wombat adds what UML needs:
  - **Groups as real containers** (packages, the subject of a use case, composite states, swimlanes, nodes in a deployment): the engine lays out the inside and the outside together, so lines do not cut through groups.
  - **Not every line is equal.** In a class diagram, generalization and composition decide the layers; associations follow, with less weight. That is how a person draws a class diagram, and it is what a plain graph tool cannot do.
  - **Ports** on the border (component ports, activity pins, the entry and exit points of a state).
  - **Labels with space reserved for them,** so the name of a line and the multiplicities at its ends do not fall on something else.
  - **Orthogonal lines** (only horizontal and vertical) by default in UML, and straight or curved lines as options.
- **Columns and rows** for the sequence diagram: lifelines are columns in the order they are declared, and each message is a row, in text order. No graph layout is needed, and none would help.
- **Later:** a time axis for the timing diagram; a tree layout and a force layout for free diagrams that are trees or loose networks.

**Trying several, keeping the best.** The ordering step is a heuristic. Wombat can run a few deterministic variants (another direction, another ordering seed) and keep the one with the best score. Same file, same choice, every time.

### Steering, written in the code

Sometimes the author knows better. The hints are statements, not coordinates, so they survive when the diagram grows:

```
direction=right                 # in the diagram line: the main flow goes right
rank same Order Invoice         # these two on the same layer
place Audit below Order         # a relative position
align Customer Supplier         # same row (or column)
Order -- Product weight=0       # this line does not pull the layout
```

**Stability:** a small change in the code should give a small change in the picture. Ties are broken by the order of the declarations, never by chance, and `--diff` measures how much the boxes moved.

### Text that measures the same everywhere

The layout depends on the width of every word. A browser measures text with the fonts it has; Node has no fonts at all. So Wombat carries **one open font** inside it (for example Inter, OFL license: regular, italic and bold, for UML's italic abstract classes and bold class names): the widths of each letter for the layout, and the outlines of the letters to draw the PNG. The SVG names the same font and can embed it (`--embed-font`), so it looks the same on any computer.

## Giving eyes to Claude

Claude reads text and sees images, so Wombat gives both, the way the Weasel and the Ferret do:

| Command | What it answers |
|---|---|
| `--check` | Errors and warnings: the UML rules, a name used but never declared ("did you mean…?"), overlaps, a line through a group, too many crossings, text too small to read, an element with no lines. |
| `-o diagram.png` | The picture, drawn by Wombat itself (no browser, no fonts from the machine): Claude reads it and looks. |
| `--info` | Elements, lines and groups; the size of the picture; the layout numbers (crossings, bends, line length, overlaps); `--json` for scripts. |
| `--at 120,80` / `--at Order` | Which line of the file drew that point; where an element is, and what touches it. "The arrow on the right is wrong" becomes a line of code. |
| `--diff before.wombat` | What changed: in the model (elements and lines added or removed) and in the picture (what moved, new crossings). |

Examples of messages:

```
shop.wombat:14:10 error: <<include>> connects two use cases, but "Customer" is an actor. Use an association: Customer -- checkout
shop.wombat:22:30 error: "checkout" has no extension point "payments". It has: payment.
model.wombat:31:12 error: "Clock" was never declared. Declare it (class Clock) or check the name: did you mean "Lock"?
order.wombat:9:5 error: "return" must be inside a call block (a message followed by { … }).
order.wombat:4:1 error: the transition out of an initial state cannot have a trigger ("pay"). Move it to the next transition.
shop.wombat:18:1 warning: 6 crossings between "sales" and "billing". Try direction=right, or rank same Order Invoice.
```

**What no command solves:** taste, and whether the diagram tells the right story. You still look. The gain is that you look **after** the mechanical problems are gone, and you can point at a part by name ("the payment side is crowded"), which `--at` turns into lines of code.

## The page

The same page as the siblings, in English. **The studio follows the Weasel closely** (asked on 10/12/2026): a Help menu with the shortcuts, the Code / Image views, many projects kept in the browser, menus with icons, and the studio themes.

- the code on one side and the diagram on the other, redrawn as you type; three views (**Code**, **Split**, **Diagram**) with dividers you can drag;
- menus (File, Edit, View, Help), the themes Dark, Light and System, examples, and many diagrams kept in the browser, with a `.zip` of all;
- **click a box and the cursor goes to its line;** put the cursor on a line and its box lights up;
- download SVG and PNG; F1 is the language in one minute, Shift+F1 the shortcuts;
- **folder mode:** `npm run web -- --dir diagrams/` opens the `.wombat` files of a folder. What you change on the page goes to the disk, and what Claude writes appears on the page at once. Claude writes and checks through the code; you look and correct through the page;
- later, **dragging a box writes a hint** (`place`, `rank same`) in the code, with one Ctrl+Z for the whole gesture.

## Working together in the file

The Ferret's conversation in the file (`note`, `ask`, `choose`, `lock`) carries over, with one change: in UML, `note` is already an element of the diagram (the box with the folded corner). So the conversation needs other words; for example `remark` for your comments to Claude. Stage 7 brought it, with a `wombat` skill for Claude, like the `ferret` and `weasel` skills (see "How it turned out: stage 7").

## Proposed structure

```
index.html, css/style.css        the page
js/core/                         the shared language: reading lines, blocks, options, errors
js/free/                         the free sub-language
js/uml/                          one file per UML diagram kind, plus the shared notation
js/layout/                       layered, columns-and-rows, routing, labels, the layout numbers
js/text/                         the font: widths and outlines
js/render/                       SVG, the PNG drawing, the shapes and arrowheads
js/report.js                     --info, --at, --diff, --json
js/app.js, menu.js, theme.js     the page (menus and themes copied from the siblings)
cli/wombat.js, runtime.js, web.js   the command line, the same js/ files in Node, the local server
examples/, test/, tools/, docs/guide/, docs/plans/
```

The files of `js/` are plain scripts, not ES modules, because modules do not load when the page is opened straight from the disk; `cli/runtime.js` loads them in Node, as in the siblings.

## Risks

1. **Layout quality is the biggest risk.** The layered method is solid for flows and hierarchies. The difficult cases are groups inside groups with lines crossing between them, class diagrams with many associations (not a hierarchy at all), and labels on short lines. The answer: measure from day one, a set of real diagrams in the tests, the hints in the code, and the prototype below as the gate.
2. **Writing our own engine is a lot of code.** The alternative is to copy ELK (the Eclipse Layout Kernel, about 1.5 MB of JavaScript, EPL license) into the page. It is the best open engine there is, but it is a dependency the size of the rest of the project, it knows nothing of UML, and it is harder to make byte for byte stable. The prototype compared the two on the same diagrams, and our own engine was chosen (see "How it turned out" at the end).
3. **Text.** Without the font inside Wombat, the picture would change from machine to machine. With it, there is a rasterizer to write (the Ferret already has a small one for its sheet, `raster.js`, but without letters as curves).
4. **Scope.** UML has 14 diagram kinds. They come in order of use: class, use case, activity, state machine, sequence, component, deployment, then package and object (cheap, on top of class). Communication, composite structure, timing, interaction overview, profile and information flow come later.
5. **Speed.** The ordering step grows fast with big diagrams. A few hundred elements should draw in well under a second; above that, the page calculates in a separate thread (when served), as in the Ferret.

## Suggested path

0. **Prototype with measurements** (in `.claude/prototypes/`, outside git). A tiny `free` reader and the class diagram, the layered engine with groups, orthogonal lines and the font widths, written to SVG. The same 12 to 15 diagrams also go through ELK. Measures: crossings, bends, overlaps, time, and a sheet with both versions side by side. **This is the gate:** you look and decide if our own layout is good enough, or if ELK is the better start. **Done:** our own engine.
1. **The core and free** (0.1.0): the shared language, errors with line and column, `diagram free` complete, the layered engine with groups, SVG, a basic `--check`, the command line, a simple page and the regression tests.
2. **The eyes** (0.2.0): the font inside, the PNG, `--info`, `--at`, `--diff`, `--json` and the layout warnings.
3. **UML structure** (0.3.0): class, object and package, then component and deployment; the shared notation (notes, constraints, stereotypes, frames).
4. **UML behavior as graphs** (0.4.0): use case, activity with swimlanes, state machine with composite states.
5. **The sequence diagram** (0.5.0): the columns-and-rows engine, activations, fragments; the communication diagram on the graph engine.
6. **The studio** (0.6.0): the full page, folder mode, click to line, dragging to write hints.
7. **The conversation and the `wombat` skill** (0.7.0).
8. **The guide**, step by step, and the reference (0.8.0).

Each stage is one version, waits for its own "go ahead", and ends with a "How it turned out" section in its plan.

## What is still open

- **Blocks: `{ }`, indentation, or `end`?** I recommend `{ }`: Claude knows it from PlantUML, Mermaid and D2, and a missing brace is a clear error, while a wrong indentation silently changes what is inside what.
- **Edges: arrows that look like the drawing (`--|>`, `*--`, `..>`) or UML words (`generalization Customer Party`)?** I recommend the arrows, short and visual, with the UML name in every message and in `--info`.
- **Our own PNG and a font inside, or `@napi-rs/canvas` like the Weasel?** I recommend our own: no dependencies, and the same bytes everywhere.
- **Which font?** I recommend Inter (OFL): clear at small sizes, with italic and bold.
- **Letter widths in stage 1.** The layout of stage 1 already needs the width of every word, the same in Node and in the browser, but the plan brings the font only in stage 2. I recommend moving the widths into stage 1: a table of the widths of Inter (regular, italic, bold), made once from the font files by a tool in `tools/`. The letter outlines and the PNG stay in stage 2. Until then, the SVG names Inter, with a common font as the fallback.
- **Must every element be declared in UML?** I recommend yes (a typo becomes an error with "did you mean"); `free` creates boxes on the fly.
- **The file extension:** `.wombat`.
- **The words of the conversation in the file**, since `note` is a UML element. Decided in stage 7: `remark`, `ask`, `version` with `choose`, and `lock`.
- **Bridges, later:** a `.wombat` inside a Weasel film (a diagram that appears in a video), and reading PlantUML files to move old diagrams over.

## How it turned out: stage 0, the prototype

Written on 10/12/2026. The prototype lives in `.claude/prototypes/stage0/`, outside git. It has:

- a small reader for `diagram free` and the UML class diagram;
- our layered engine (635 lines, plus 171 for the network simplex);
- ELK Layered (elkjs 0.9.3), which gets the same boxes and the same lines;
- one renderer for both, so only the layout changes;
- the numbers, a sheet with both versions side by side, and a PNG of each pair.

**One change from the plan:** the text is measured with Segoe UI through the Weasel's canvas, not with a font inside Wombat. That font comes in stage 2. Both engines get the same box sizes, so the comparison is fair.

### The 14 diagrams

Each cell is **ours / ELK**. Lower is better, except for time, where both are fast. Size is the width × height of the picture, in pixels.

| Diagram | What it tests | Crossings | Bends | Line length | Size | Time (ms) |
|---|---|---|---|---|---|---|
| 01-shop | class, 1 package, note | 0 / 0 | 8 / 6 | 1039 / 1103 | 726×714 / 471×896 | 1.8 / 29.1 |
| 02-shapes | class, inheritance tree | 0 / 0 | 12 / 8 | 1154 / 1524 | 476×546 / 590×526 | 0.7 / 14.2 |
| 03-library | class, many associations | 2 / 2 | 26 / 22 | 3524 / 4445 | 544×806 / 738×856 | 5.8 / 35.1 |
| 04-layers | class, 3 packages in layers | 0 / 0 | 14 / 14 | 1717 / 2036 | 555×718 / 613×814 | 1.6 / 25.2 |
| 05-observer | class, two patterns | 3 / 0 | 20 / 18 | 2144 / 2527 | 817×520 / 740×610 | 2.1 / 10.2 |
| 06-commerce | class, 23 classes, 4 packages | 3 / 3 | 42 / 46 | 6419 / 9396 | 1273×756 / 743×1300 | 7.6 / 39.9 |
| 07-pipeline | free, 1 group | 0 / 0 | 4 / 4 | 502 / 575 | 214×474 / 201×544 | 0.3 / 21.5 |
| 08-support | free, left to right | 0 / 0 | 14 / 14 | 1999 / 2458 | 1041×170 / 1110×187 | 0.7 / 30.6 |
| 09-services | free, 2 groups | 3 / 0 | 30 / 38 | 2654 / 5429 | 729×466 / 591×590 | 3.1 / 21.3 |
| 10-orgchart | free, tree | 0 / 0 | 16 / 16 | 1818 / 2748 | 982×272 / 981×268 | 1.6 / 10.1 |
| 11-states | free, many cycles | 0 / 0 | 28 / 22 | 2619 / 5116 | 365×600 / 420×840 | 4.7 / 27.5 |
| 12-cloud | free, groups 4 deep | 0 / 0 | 16 / 16 | 1616 / 2011 | 545×668 / 546×653 | 1.7 / 21.6 |
| 13-dense | free, 18 boxes, 35 lines | 17 / 18 | 66 / 56 | 4626 / 5773 | 370×532 / 472×540 | 14.8 / 22.8 |
| 14-labels | free, long labels | 1 / 0 | 12 / 14 | 2593 / 2844 | 973×336 / 969×452 | 1.1 / 27.5 |
| **All 14** | | **29 / 23** | **308 / 294** | **34424 / 47985** | | |

Neither engine put a box on a box, a line through a box or two lines on top of each other, in any diagram. Labels on something else: 1 in ours, 4 in ELK.

The pictures are in [`proposal/stage0/`](proposal/stage0/): each PNG has ours on the left and ELK on the right, and the `.wombat` file next to it is the code. Three of them say the most:

![04-layers: three packages](proposal/stage0/04-layers.png)

![06-commerce: 23 classes in 4 packages](proposal/stage0/06-commerce.png)

![08-support: a flow from left to right](proposal/stage0/08-support.png)

### What the numbers and the pictures say

- **Shorter lines in all 14**, from 6% to 51% shorter (28% in total).
- **Crossings:** the same in 10 diagrams, fewer in 1, more in 3 (05-observer, 09-services, 14-labels).
- **Bends:** the same in 5, fewer in 3, more in 6. In total, 5% more than ELK.
- **Groups are where ours is clearly better.** Packages stack as layers (04-layers, 06-commerce), and the lines between them stay short. ELK spreads the groups and sends lines around them: 06-commerce is 1300 pixels tall, with lines going around the whole diagram, and 09-services has a line going around the right side.
- **Left to right (08-support):** ELK turned the flow around. The start is in the middle, and "Closed" comes before "Triage". Ours reads from the start to the end.
- **UML conventions:** only ours joins the generalizations to one parent into a single trunk with one triangle. ELK draws a triangle for each line.
- **Time:** ours takes 0.3 to 15 ms, ELK 10 to 40 ms (measured after a first warm-up run). Both are fast enough.
- **Where ELK is better:**
  - 05-observer: 0 crossings against 3. ELK found an order with Logger before WebDisplay. In ours, the composition from Panel to Widget also crosses the shared trunk.
  - 09-services: 0 crossings against 3, but ELK's lines are twice as long.
  - Trees: fewer bends, because ELK puts a child right under its parent more often (02-shapes: Circle under Ellipse).

### What made the difference (for stage 1)

The first version of our engine lost to ELK on bends and on groups. These steps, each measured and checked by eye, closed the gap. They go into the real engine:

1. **Groups stacked as layers.** When all the lines between two groups go one way, the second group starts below the first one. To make that possible, cycles are broken first between groups, and only then between boxes. On 04-layers the lines got 37% shorter. A note does not count, so it stays beside what it describes.
2. **Groups kept tight.** The top and the bottom of each group pull its boxes into as few layers as possible.
3. **Long lines straightened.** A line that crosses several layers has middle points. The coordinate step leaves them anywhere between the two ends, and each one adds a step to the line. Lining them up with one end removes those steps (13-dense went from 78 to 66 bends). A generalization lines them up with the child, so the step happens in the shared trunk.
4. **Whole pixels.** The offset of a label was half a pixel off, and it made tiny 1-pixel steps. Fixing it took 04-layers from 36 to 14 bends.
5. **A better order.** Four starting orders, sweeps with the average and the middle of the neighbors, swaps of two neighbors, and "sifting": each box tries every place in its layer. When two orders are equally good, the boxes go back to the order of the code.
6. **Tracks in a channel.** The horizontal pieces between two layers are ordered pair by pair, by how many lines they cross. A line that arrives at some x never runs above a line that leaves from the same x. Otherwise the two vertical pieces lie on each other and read as one line (03-library had this).
7. **A small box with many lines grows,** so its arrowheads stay apart (Closed in 11-states).

Two bugs found on the way:

- elkjs 0.9.3 ignores the option for absolute coordinates. It gives each box relative to its group and each line relative to its container, so the adapter converts them.
- Our first renderer drew the generalization triangle at the child.

### Still to do in our engine (stage 1)

- Lines end on the outline of the shape (diamond, ellipse, cloud), not on the box around it (08-support).
- Ordering moves that take a box and the middle points of its lines together (05-observer).
- Coordinates that put a child under its parent more often (02-shapes).

### ELK as a dependency

- **Size:** 1.6 MB (`elk.bundled.js`), EPL-2.0 license. Ours is about 800 lines.
- **UML:** ELK knows nothing of it: the shared trunk, the general class above, the notes. Wombat would still write all of that around it.
- **Surprises:** in 0.9.3, the option for absolute coordinates did nothing.
- **Rules:** the page would need an exception to "no dependencies".

### Recommendation

**Our own engine.** It is as good as ELK or better in most of the 14 diagrams, and clearly better with groups. The UML conventions are ours to write, it is small, and it keeps the rules: no dependencies, the same bytes every time. ELK stays useful as a yardstick: the prototype can keep comparing in the next stages.

**Improvised on the side:** `zoom.js` enlarges a piece of an SVG so I can look at the details (where an arrowhead is, whether two lines lie on each other). It belongs to the eyes of stage 2, as an option of the command line.

**Decided on 10/12/2026: our own engine.** ELK stays in the prototype as a yardstick for the next stages. Next comes stage 1, which waits for its own go ahead.

## How it turned out: stage 1, the core and free (0.1.0)

Built on 10/12/2026, with the go ahead for all the stages.

**What is in it:**

- **The shared reader** (`js/core/read.js`, `common.js`): lines, blocks `{ }`, quoted texts, options, labels after ` : `, comments; every error with file, line and column, and "did you mean" (two swapped letters count as one mistake). The first line picks the sub-language.
- **`diagram free`, complete** (`js/free/free.js`): the 14 shapes, lines with heads on either end, dashed lines, chains, texts at the ends, labels, loops, groups inside groups, notes on boxes, styles, and boxes made on the fly.
- **The font widths** (`js/text/inter.js`, made by `tools/font.js` from Inter 4.1): the layout measures every word the same in Node and in the browser. The outlines are already in `js/text/inter-outlines.js`, for the PNG of stage 2.
- **The engine** (`js/layout/`): the prototype, cleaned up, plus the hints. `rank same` (with lines along the layer: straight from side to side, or turning under the boxes), `place … below/above/left of/right of`, `align`, `weight=0`, and the four directions (`up` and `left` mirror `down` and `right`). A hint that contradicts the lines gives a warning and is left out.
- **Lines end on the outline** of the diamond, the ellipse, the cloud, the cylinder and the others (each shape says which points are inside it).
- **The SVG** (`js/render/`), with `data-id` and `data-line` on every part, so the page goes from a click to the line.
- **The command line** (`cli/wombat.js`: `-o`, `--check`, `-q`), the local server (`cli/web.js`, with the folder mode of the Ferret), a simple page, 4 examples and 23 test cases (the free diagrams of stage 0 among them), compared byte for byte.

**The browser and Node give the same SVG**, byte for byte: checked on the 4 examples (the same SHA-256).

**What changed from the prototype:**

- A line with no label spans one layer, not two (only a label needs a layer of its own). Diagrams got shorter, and on the stage 0 corpus the crossings went from 29 to 19 (ELK: 23). The observer (05) and the services (09) went to 0 crossings.
- The name of a group slides along its top to the first place no line passes over.
- Two loops on one box keep apart.

**Still to do** (from stage 0, not done here):

- Ordering moves that take a box and the middle points of its lines together (05-observer).
- Coordinates that put a child under its parent more often (02-shapes).
- With `direction=right`, the label of a line along a layer can sit on a line coming into the box (flat-right has one).

**Improvised on the side:** to look at the SVGs I turned them into PNG with the Weasel's canvas (`@napi-rs/canvas`), in the scratchpad. Stage 2 replaces that with Wombat's own PNG and `--png`.

## How it turned out: stage 2, the eyes (0.2.0)

Built on 10/12/2026.

- **The PNG, drawn by Wombat** (`js/render/raster.js`, `png.js`): it reads the SVG that Wombat wrote and paints it, with the letters drawn from the outlines of Inter. The coverage of each pixel is computed exactly (the method of font-rs), so the edges are smooth. The PNG is compressed by Wombat's own deflate, because the browser's and Node's compressors give different bytes. **The page and the command line give the same PNG**, byte for byte (checked on the 4 examples: the same SHA-256).
- **No sine or cosine anywhere in the drawing:** they may round differently from one browser to another. The circles are written-out points, and the cylinder and the queue are now drawn with cubic curves instead of SVG arcs (their SVG changed; the picture looks the same).
- **The warnings of the layout**, at the line of the code: boxes or groups on each other, a box inside a group not its own, a line over a box, lines on lines, labels on boxes, lines or labels, many crossings, text too small.
- **The commands:** `-o file.png` with `-s` and `--crop` (the `zoom.js` of stage 0 became `--crop` with `-s`), `--info`, `--json`, `--at x,y`, `--at name`, `--diff old.wombat`, and `--text-curves` (the letters of the SVG as curves, in place of embedding the font: lighter, and nothing to install).
- **The page** downloads the PNG (at twice the size).
- **The tests** compare the md5 of each PNG, and the outputs of 11 real commands (`test/commands.txt`).

**A bug found by `--info`:** the title after `diagram free` was skipped (the first line read "free" as a sub-language of two words). The pictures of stage 1 had no title.

**Speed:** the dense case of stage 0 (18 boxes, 35 lines) gives its PNG at twice the size in 0.2 seconds, the command included.

**Still to do:** the crossing warning says how many crossings there are, not between which groups (the proposal's example). That needs groups of boxes that belong together; UML packages (stage 3) will give them.

## How it turned out: stage 3, UML structure (0.3.0)

Built on 10/12/2026.

- **One reader for the five structure diagrams** (`js/uml/structure.js`): class, object, package, component and deployment. UML lets them mix, so an element of another kind is drawn with a warning, not refused. Every name is declared; the lines are read after all the elements, so a declaration may come below the line that uses it.
- **The drawing** (`js/uml/draw.js`): the classifier with its compartments (the template box at the corner, the component and artifact icons), the folder, the 3D node, the ball, the cup, the ball in the cup (an assembly), the diamond of an n-ary association; and the package, the component and the node as groups around their contents.
- **What the layout engine learned:** a line to a group (a package or a node with contents) is laid out to the first box inside it and cut at the group's border; a small symbol (the diamond, the ball) takes all its lines at the middle of its side (`onePort`); an association class goes in the room the engine keeps for a line's label, joined by a dashed line; a port is a square where its line meets the border, and a port with no line goes on the side with the fewest lines.
- **The language:** `#name` is a protected member in UML (only `# ` with a space starts a comment there); a block can follow a ` : ` (`node s1 : Server {`); `+--` (containment) is a new head; `frame=on` on the first line draws the UML frame (`class`, `object`, `pkg`, `cmp`, `dep`).
- **The checks of UML**, each an error that says what to write: one diamond per line, the whole of a composition is `1` or `0..1`, no generalization in a circle, a realization points to an interface, a class implements an interface with `..|>`, multiplicities well formed, enumeration literals are names, parameter directions, dependency keywords on dashed lines, the ends of `<<import>>`, `<<access>>`, `<<merge>>`, `<<deploy>>` and `<<manifest>>`, no association between packages, no multiplicity on links between objects, a component is not deployed on a node directly, an assembly joins what requires to what provides.
- **The warnings caught a real problem at once:** a port with no line sat where an assembly line came in ("the text "api" of a port sits on the line…"). That is why such ports now go to the free side.

**Not drawn yet** (an error says so, with what to write for now): qualifiers; the lines of an association class; delegation from a component's port to a part inside it (the line from an element to the group that holds it). They need the engine to end a line on a group's border from the inside.

## How it turned out: stage 4, UML behavior (0.4.0)

Built on 10/12/2026.

- **One reader for the three graph-like behavior diagrams** (`js/uml/behavior.js`): use case, activity and state machine. They share the way lines, notes, styles and hints are written; each kind has its own elements and checks. The shapes are in `js/uml/draw-behavior.js`.
- **Use cases** go across by default (`direction=right`): the actors that start them on the left, the systems they use on the right. The condition of an `<<extend>>` is a note on the line, placed with the mechanism of the association class (the line keeps its «extend» text, near the line; the note goes farther).
- **Lanes, a new idea in the layout engine:** a partition of an activity, and a region of a composite state, runs the whole height of its parent; lanes keep the order of the code, touch each other, and are not kept compact (the engine had broken the cycles between groups to keep each group short, which put the final node of an activity at the top). A line between two lanes runs in the first one to its middle, then in the other.
- **A line to a composite state** is laid out to its initial state, and one from it leaves from its final state (or its last state): the label of the line then stays outside the state. A history with no line sits beside the initial state of its block, and the initial states of the regions of a state start on one layer.
- **Small things learned by looking:** a decision with all its lines at one corner (as the n-ary diamond of UML) made a line out look like the arrow coming in, so its lines now spread along its sides; the partitions across share one width of header, or their borders do not line up; a line that comes to an actor from below stops under its name.
- **The plan's activity example** named an action `wait`, which is now the word of the time event; the example uses `notify`.
- **The checks**, each an error that says what to write: the lines of use case diagrams (actor to use case, «include» and «extend» between use cases, `at=` names an extension point, generalization of two of a kind), the nodes of an activity (initial, final, decision, merge, fork, join, nodes in partitions), and the transitions of a state machine (initial, final, terminate, fork and join, guards closed, one initial and one history per block, states in regions).

**Not drawn yet:** entry and exit points on the border of their state; a transition from a state to a state inside it; partitions inside partitions; an action with several pins on one side.

## How it turned out: stage 5, UML interactions (0.5.0)

Built on 10/12/2026.

- **The sequence diagram has its own layout** (`js/uml/sequence.js`), as the proposal said: lifelines are columns in the order of the code, messages are rows in the order of the code, time goes down. The columns are as far apart as the texts of the messages between them need. A call with a block gets an activation bar (nested calls shift to the right); `return` answers it and ends the bar. `create` draws the head of a lifeline at its row, `destroy` ends it with an X; lost and found messages end and start at a black dot.
- **A sub-language can now place its diagrams itself** (`place` in `W.languages`), or add to the layered layout (the communication diagram calls it with `plain`, then draws its arrows). The drawing gained `R.marks` (what a sub-language draws on top) and `ownLabel` (a line whose text the sub-language draws); a group can be an `overlay` (a fragment is drawn over the lifelines on purpose, so the checks do not count it as an overlap).
- **Fragments** are frames with UML's operator in the corner. The first picture put the frame's edge on the activation bar of its first lifeline, with the tag over the bar. UML puts the tag left of the first lifeline and the guard right of it, on the same row: Wombat does that now, and keeps the room for the tag between the columns.
- **The communication diagram** (`js/uml/communication.js`) uses the layered engine for the objects and links; after the layout, each group of messages that goes one way along a link gets a small arrow, parallel to the link, with the numbered texts beside it.
- **A type after " : "** (`lifeline cache : Cache <<service>>`) is now read as words, so keywords and options can follow it.
- **The plan's examples** used lifelines and objects that were never declared (`receipt`, `mail`, `bank`); in Wombat every name is declared, so the examples declare them. A sequence diagram is drawn in its `sd` frame unless `frame=off`, as UML draws it.
- **The checks**, each an error that says what to write: the place of `return`, nothing after `destroy` or before `create`, `else` and `and`, empty fragments, the bounds of a loop, what a `ref` covers; the numbers of the communication messages and their links.

**Not drawn yet:** messages that take time, gates, a `return` in each part of an `alt`, a link of an object to itself, and turning a sequence diagram into a communication diagram.

## How it turned out: stage 6, the studio (0.6.0)

Built on 10/12/2026, following the Weasel's studio, as asked.

- **The menus** (File, Edit, View, Help) work as the Weasel's (`js/studio/menu.js`): a click opens, moving the mouse opens the next one, the arrows walk, Esc closes, and the focus stays in the code. Each item has an **icon** (16×16, drawn with lines in the color of the text, so they follow the theme) and its shortcut. The Download button opens the same items as a small menu.
- **The views** Code, Split and Diagram (Alt+1, 2, 3), with a line to drag between code and diagram. The zoom fits the diagram in the view by default (never above 100%), with Ctrl+=, Ctrl+-, Ctrl+1, Ctrl+0 and Ctrl+wheel.
- **Many diagrams in the browser** (`wombat.projects` in the browser's storage): a list above the code, new, open files, examples (opened as a diagram of your own), rename, duplicate, delete, and download all as a `.zip`. The `.zip` is written by Wombat (`js/studio/zip.js`, stored, not compressed: no library), with a fixed date, so the same diagrams give the same bytes. The code that the page of 0.1 to 0.5 kept becomes the first diagram, "My diagram".
- **The themes** Light, Dark and System, as the Weasel's: the theme is set before the page is painted, so it does not flash. Only the studio changes; the diagram is the same white picture.
- **Help:** F1 is the language in one minute, Shift+F1 the shortcuts with a search. The shortcuts are data (`js/studio/keys.js`), and `npm test` checks that every one is in the guide and that every key a menu shows is in the list (`test/keys.js`), as the Weasel does.
- **The code has colors:** a copy of the text with colors lies under the text area, line for line (`js/studio/colors.js`). The editor keeps the undo of the browser: every change the studio makes (comments, moving lines, the hints) goes through it, so Ctrl+Z takes it back.
- **Click to line, and back:** a click on a part goes to its line; the cursor on a line lights up its part in orange.
- **Dragging writes hints:** drop a box beside another and Wombat writes `place a below b` (or above, left of, right of): the nearest box, and the side. It replaces the box's own `place` line, if there is one, and Ctrl+Z takes it back, also in the Diagram view (the code stays in the page with no width, so its undo still works). Only boxes whose names are in the code take part: the first try wrote `place prod above note1`, a name Wombat gives a note and nobody writes. Not in sequence diagrams (`hints: false` on the language), where the order of the code is the order of time.
- **Folder mode** (`npm run web -- --dir diagrams/`): the list is the folder's `.wombat` files; the page saves a change 0.3 seconds after you stop typing, and a file that another program saves appears at once (the disk wins, as one step that Ctrl+Z takes back). Tried with a scratch folder: a file written from the command line showed on the page, and a line typed on the page reached the disk.

**What was checked, and how:** the page in the browser pane (menus, submenus, Dark, F1, Shift+F1 and its search, a drag in Split and in Diagram with its Ctrl+Z, comments, moving lines, a new diagram and a delete, an error with the faded picture), and the `.zip` with `unzip -t`. The browser pane was hidden, and its screenshots showed only a corner of the page; a small viewport (680×510) made the whole page fit, so the narrow layout now starts below 640 pixels instead of 760.

**Not done yet:** find and replace in the code, and a hint for `rank same` (dragging gives `place` only).

## How it turned out: stage 7, the conversation and the `wombat` skill (0.7.0)

Built on 10/12/2026, following the Ferret's conversation (`note`, `ask`, `choose`, `lock`), with the words changed where Wombat needs it.

- **The words:** `remark "text" on a, b` (yours, for Claude; `done="…"` when Claude did it), `ask "question" on a` (Claude's; `answer="…"`), `version name:a { … }` with `choose name a b use=b` (the Ferret's `pattern tema:b`; a diagram has no patterns, so a version is a block of any lines), and `lock`. They are read in `js/core/talk.js`, before any kind of diagram is built, so they work the same in `free` and in every UML kind. They draw nothing, but `choose`: the 62 tests of 0.6.0 gave the same pictures, byte for byte.
- **Where `lock` goes:** the first try read `lock` at the end of the label too (`a -> b : retry lock`). That would have changed the diagrams of today: `w -> db : acquire lock` is a real label in a sequence diagram. So `lock` is the last word before the label or before the `{` of a block (`web -> api lock : orders`), never inside the label, and it is a name, not a lock, after an arrow (`a -> lock`), after a comma, in a line of two words (`node lock`) and in a UML member (`+ static lock : Mutex`). On the first line of a block it locks the lines inside.
- **The command line:** `--notes` splits what is for Claude (open remarks, answered questions) from what waits for the user, with the places of the parts each remark names; `--check` adds one line about the talk; `--use side=a` draws another version without changing the file; `--diff` starts with the locked lines that changed or went away, and `--diff HEAD` compares with the last commit (with git); `--json` has `talk` when the file has one (and only then, so the JSON of the diagrams of today is the same).
- **The page:** a list "Talk with Claude" above the diagram, in Split and in Diagram: the remarks (Looks good deletes the line, Not yet takes `done` out), the questions (Yes, No, Answer…), a button for each version (it writes `use=`). The boxes of the open remarks glow, the numbers of the locked lines have a mark, and a button that would write on a locked line is off. A right click on a box, or Alt+M, writes a remark at the end of the code. Every button goes through the undo of the text area. In folder mode, the address names the file (`#shop/checkout.wombat`), so Claude can send a link to one diagram.
- **The rules of the talk:** Claude marks a remark `done` and never deletes it (the user does, after looking); the question is Claude's line, so Claude deletes it when it has acted on the answer; Claude does not change a locked line without asking.
- **The skills:** `.claude/skills/wombat/SKILL.md` in the repository (the cycle, the language on one page, the talk, the pitfalls), and `~/.claude/skills/wombat/SKILL.md` for other projects, which points to it with the paths changed and asks for suggestions as new plans, as the `ferret` skill does.
- **The guide:** a new chapter, [talking with Claude in the file](../guide/08-talking.md), with `examples/checkout-talk.wombat` (also in the studio's Examples); the reference, the studio chapter, the help of the page and of the command line, and the README.

**What was checked, and how:** the error case `test/cases/errors/talk.wombat` (16 messages) and 7 command cases (`--notes`, `--check`, `--use`, a wrong `--use`, `--diff` with locked lines changed, `--json`). In the browser pane: each button of the list and its Ctrl+Z, a right click on a box, Alt+M on the line of a box, a locked `choose` with its buttons off, and a drag that would change a locked `place` line. That drag found a bug: the page did not see a `place` line that ends in `lock`, and wrote a second one; now it keeps the line and says why. In folder mode, with a scratch folder: Yes on the page reached the disk, and a `done=` written on the disk showed on the page at once.

**Not done yet:** a version of a version (a `version` inside another), and showing two versions side by side on the page (today, one click switches).

## How it turned out: stage 8, the guide (0.8.0)

Built on 10/12/2026, following the Weasel's guide: lessons to read in order, then pages to look things up, and the picture of every example under it.

- **The pictures come from the guide itself.** `tools/guide.js` reads the examples of the chapters (the blocks marked `wombat`). A mark before an example, `<!-- picture: free-shapes -->`, makes `docs/guide/img/free-shapes.svg`, with the letters as curves, so it looks the same on GitHub and on every computer. `<!-- picture: talk-side-a side=a -->` draws another version, as `--use`. `<!-- expect: warning: … -->` says the message the example must give, and `<!-- file: examples/shapes.wombat -->` that the block is that file, letter by letter. `npm run guide` draws the 25 pictures again.
- **`npm test` checks the guide.** Every whole diagram in a chapter gives no message but the ones it expects. Every picture is up to date and shown, and `img/` has no picture that no example makes. Every link leads to a file, and to a heading in it. The reference names every option of the command line and every kind of diagram. A block that starts with `diagram` must be marked (`wombat`, or `text` when it is not a diagram). The first run found 13 whole diagrams that nothing checked. A test with a wrong link, an old picture and an example with a warning gave the three messages.
- **The lessons:** chapters 1 and 2 were written again, step by step, with the picture first. The layout hints are shown before and after, on the same diagram. Chapter 3 has a real warning: three developers who all use the same three tools give 9 crossings, and no hint helps, because when every box of one row connects to every box of the next, the lines must cross. The fix is in what the diagram says (one box for the three). The outputs of `--info`, `--at` and `--diff` are real ones. The ten UML examples of chapters 4 to 6 got their pictures, and chapter 8 the two versions of the checkout.
- **The pages to look things up:** [common problems](../guide/21-problems.md) has the real messages of the usual mistakes, with why and what to do. The [glossary](../guide/22-glossary.md) has 41 words, each with a link to the chapter that teaches it. The guide's README splits the lessons from these pages, and the help of the command line points to them.
- **What the guide changed in Wombat.** Writing the common problems meant running 15 usual mistakes. One message did not say what to do: `a -> b:push` said `"b:push" is not a name`. Now it adds "For a label, put a space on each side of the colon: b : push" (one helper, `W.lang.notName`, for the five places that say it, and the test case `test/cases/errors/label.wombat`). `npm run bump` now also changes the version line of the reference, and its check catches a miss: that line was changed by hand at every stage. No picture of Wombat changed: the tests of 0.7.0 give the same bytes.

**What was checked, and how:** `npm test` (72 cases, and the guide). Every new picture was drawn as PNG and looked at, in sheets side by side; the descriptions under the pictures say what they show.

**Not done yet:** pictures of the studio in chapter 7 (they would be screenshots, not made by Wombat, and would go old with every change to the page), and pictures in the reference.
