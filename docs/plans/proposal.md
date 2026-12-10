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

The same page as the siblings, in English:

- the code on one side and the diagram on the other, redrawn as you type; three views (**Code**, **Split**, **Diagram**) with dividers you can drag;
- menus (File, Edit, View, Help), the themes Dark, Light and System, examples, and many diagrams kept in the browser, with a `.zip` of all;
- **click a box and the cursor goes to its line;** put the cursor on a line and its box lights up;
- download SVG and PNG; F1 is the language in one minute, Shift+F1 the shortcuts;
- **folder mode:** `npm run web -- --dir diagrams/` opens the `.wombat` files of a folder. What you change on the page goes to the disk, and what Claude writes appears on the page at once. Claude writes and checks through the code; you look and correct through the page;
- later, **dragging a box writes a hint** (`place`, `rank same`) in the code, with one Ctrl+Z for the whole gesture.

## Working together in the file

The Ferret's conversation in the file (`note`, `ask`, `choose`, `lock`) carries over, with one change: in UML, `note` is already an element of the diagram (the box with the folded corner). So the conversation needs other words; for example `remark` for your comments to Claude. It comes in a later stage, with a `wombat` skill for Claude, like the `ferret` and `weasel` skills.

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
2. **Writing our own engine is a lot of code.** The alternative is to copy ELK (the Eclipse Layout Kernel, about 1.5 MB of JavaScript, EPL license) into the page. It is the best open engine there is, but it is a dependency the size of the rest of the project, it knows nothing of UML, and it is harder to make byte for byte stable. The prototype compares the two on the same diagrams.
3. **Text.** Without the font inside Wombat, the picture would change from machine to machine. With it, there is a rasterizer to write (the Ferret already has a small one for its sheet, `raster.js`, but without letters as curves).
4. **Scope.** UML has 14 diagram kinds. They come in order of use: class, use case, activity, state machine, sequence, component, deployment, then package and object (cheap, on top of class). Communication, composite structure, timing, interaction overview, profile and information flow come later.
5. **Speed.** The ordering step grows fast with big diagrams. A few hundred elements should draw in well under a second; above that, the page calculates in a separate thread (when served), as in the Ferret.

## Suggested path

0. **Prototype with measurements** (in `.claude/prototypes/`, outside git). A tiny `free` reader and the class diagram, the layered engine with groups, orthogonal lines and the font widths, written to SVG. The same 12 to 15 diagrams also go through ELK. Measures: crossings, bends, overlaps, time, and a sheet with both versions side by side. **This is the gate:** you look and decide if our own layout is good enough, or if ELK is the better start.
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
- **Our own layout engine, or ELK?** I recommend our own, decided by the prototype.
- **Our own PNG and a font inside, or `@napi-rs/canvas` like the Weasel?** I recommend our own: no dependencies, and the same bytes everywhere.
- **Which font?** I recommend Inter (OFL): clear at small sizes, with italic and bold.
- **Must every element be declared in UML?** I recommend yes (a typo becomes an error with "did you mean"); `free` creates boxes on the fly.
- **The file extension:** `.wombat`.
- **The words of the conversation in the file**, since `note` is a UML element: `remark`, `ask`, `choose`, `lock`?
- **Bridges, later:** a `.wombat` inside a Weasel film (a diagram that appears in a video), and reading PlantUML files to move old diagrams over.
