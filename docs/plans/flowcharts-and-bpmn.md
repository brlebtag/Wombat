# Flowcharts and BPMN

Written on 10/12/2026, at the user's request: Wombat should draw flowcharts and BPMN diagrams. This plan proposes two new kinds of diagram, how to write them, what Wombat checks, how they are laid out, and the stages. Nothing is built yet.

## What the sources say

**Flowcharts** (the quick guide of UVV, from the standards ANSI X3.5 and ISO 5807; Lucid):

- A flowchart shows the steps of an algorithm or a process, joined by arrows that give the order.
- Lucid says most charts need only a few common symbols: start and end, process, decision, input and output, document, connector. The others are for data, storage and manual steps.
- The UVV guide says the rules are not rigid, and that passing the right idea matters more than the exact symbol. It follows ISO 5807 where the two standards disagree.

| Symbol | Shape | Means |
|---|---|---|
| start, end (terminator) | a pill | where the algorithm begins or ends |
| process | a rectangle | an action or a calculation |
| decision | a diamond | a question; one exit for each answer |
| data (input and output) | a parallelogram | data read or written, with no medium said |
| document, documents | a page with a wavy bottom, a stack of them | something people read: a report, a form |
| manual input | a rectangle with a slanted top | data typed by a person |
| manual operation | a trapezoid | a step done by hand |
| display | a rounded screen | data shown on a screen |
| predefined process | a rectangle with double sides | a subroutine, defined in another chart |
| preparation | a hexagon | setting things up before a step |
| delay | a D | waiting |
| database, stored data, internal storage, direct access | a cylinder, a curved box, a box with lines, a cylinder on its side | where data is kept |
| loop start, loop end | a box with the top corners cut, a box with the bottom corners cut | the limits of a loop, with its condition |
| connector, off-page connector | a small circle, a pentagon pointing down | the line goes on somewhere else, on this page or another |
| merge, or, summing junction | a triangle pointing down, a circle with a plus, a circle with an X | paths that come together |
| parallel mode | two parallel lines | steps at the same time |
| comment | an open bracket and a dashed line | a note |
| card, paper tape | | old media; Lucid calls the tape obsolete |

**BPMN** (Business Process Model and Notation, OMG). The OMG page gives version 2.0.2, from January 2014, the current one. It draws the processes of a business: who does what, in which order, and the messages between the people involved. What follows is the notation of the standard as I know it; its details are read again in the specification before each stage.

- **Events** are circles. A start event has a thin border, an intermediate event a double border, an end event a thick border. A sign inside says what happens: an envelope (a message), a clock (a timer), a triangle (a signal), a lightning bolt (an error), a page (a condition), and others. A filled sign throws; an empty one waits.
- **Activities** are rounded rectangles. A task can have a small icon for its kind: a person (user), gears (service), a hand (manual), a script, an envelope (send or receive), a table (business rule). A collapsed sub-process has a `+` at the bottom; a call activity has a thick border. Small signs at the bottom say it repeats: a loop, or three lines for many at once.
- **Gateways** are diamonds where the flow splits or joins: an X or nothing (exclusive: one way), a `+` (parallel: all ways), a circle (inclusive: some ways), a pentagon in circles (the first event decides), an asterisk (complex).
- **Lines:** a sequence flow is solid with a filled arrow (the order). A message flow is dashed, with a small circle at the start and an empty arrow (between participants). An association is dotted (to a note, or to data).
- **Pools and lanes:** a pool is a participant (a company, a customer), drawn as a band with its name at the side. Lanes divide a pool by role. A pool with nothing inside is a "black box": we only see the messages it sends and receives.
- **Data:** a data object is a page with a folded corner; a data store is a cylinder. **Artifacts:** a text annotation (an open bracket) and a group (a dashed rounded rectangle).
- **Boundary events** sit on the border of an activity: a timer of 48 hours on "Wait for payment" starts another path when time runs out. A dashed border means the activity goes on.
- BPMN also has choreography and conversation diagrams, rarely drawn.

## What Wombat has already

- `diagram free` has some of the shapes (`pill`, `diamond`, `document`, `cylinder`, `hexagon`, `circle`) and draws anything, but checks nothing: it does not know that a decision needs an answer on each exit.
- `diagram uml activity` is the nearest relative: decisions, forks, send and accept shapes, and partitions drawn as lanes. Its layout and its lanes are the start of both new kinds.
- The ports of the component diagram already sit on the border of a box: the boundary events of BPMN can use them.
- Missing: the turned text of the name of a pool (the renderer cannot turn text yet), lanes inside lanes (a pool with its lanes; it is also in [What is missing](what-is-missing.md), stage 6), and lines that end at the border of an expanded sub-process (also stage 6 there).

## The proposal: two kinds

| First line | For | Goes |
|---|---|---|
| `diagram flowchart` | an algorithm or a simple process, with the symbols of ISO 5807 | down |
| `diagram bpmn` | a business process, with participants, events and messages, as BPMN 2.0.2 draws it | right |

Two kinds, not one: a flowchart is small and has its own symbols and rules, for a class of programming logic; BPMN has many more elements and stricter rules. Each keeps its own words and its own checks.

## The flowchart

**What you write** (the sum from 1 to n):

```
diagram flowchart "Sum from 1 to n"

start begin "Start"
manual input readN "Read n"
process init "sum = 0, i = 1"
decision more "i <= n?"
process add "sum = sum + i"
process next "i = i + 1"
display show "Show sum"
end finish "End"

begin -> readN -> init -> more
more -> add : yes
add -> next -> more
more -> show : no
show -> finish
```

What it draws: a column from top to bottom, from the pill "Start" to the pill "End". The line "no" leaves the diamond to the side, and the loop goes back up beside the steps.

**The words:** one statement for each symbol of the table above: `start`, `end`, `process`, `decision`, `data`, `document`, `documents`, `manual input`, `manual operation`, `display`, `predefined`, `preparation`, `delay`, `database`, `stored data`, `internal storage`, `direct access`, `loop start`, `loop end`, `connector`, `page`, `merge`, `or`, `junction`, `parallel`. The card and the paper tape are left out: they are old media. A line is `a -> b`, a chain `a -> b -> c`, and the answer of a decision goes after ` : `. `note "Text." on add` is drawn as a comment (an open bracket and a dashed line). `group`, `style`, and the hints work as in `diagram free`.

**Lanes:** `lane Customer { … }`, for the "cross-functional" flowcharts, drawn as the partitions of the activity diagram.

**The new shapes in `free` too:** each new shape is also a `shape=` of `diagram free` (`shape=parallelogram`, `shape=trapezoid`, `shape=delay`…), for who wants the shapes without the rules.

**What Wombat checks:**

- Errors: nothing goes into a start, and nothing leaves an end. A decision has two exits or more, each with its answer, and two exits do not have the same answer.
- Warnings:
  - more than one start (a flowchart begins in one place);
  - a box that the start never reaches;
  - a box from which no end can be reached (a loop with no way out);
  - a box that is not a decision, with two exits ("put a decision between them");
  - a connector whose letter appears only once (it leads nowhere).

## BPMN

**What you write** (an order, in a shop and its customer):

```
diagram bpmn "An order"

pool Shop {
  lane Sales {
    start received "Order received" message
    task check "Check stock" user
    gateway inStock "In stock?"
    task reject "Send rejection" send
    end rejected "Rejected"
  }
  lane Warehouse {
    task pack "Pack the goods" manual
    task ship "Ship" service
    end shipped "Shipped"
  }
}
pool Customer

data order "Order"
event late "48 hours" timer on=pack

received -> check -> inStock
inStock -> pack : yes
inStock -> reject : no
reject -> rejected
pack -> ship -> shipped
late -> reject

Customer ..> received : order
reject ..> Customer : rejection
order ..> check
```

What it draws: two bands, one above the other. Shop has its two lanes, and the flow goes from left to right. Customer is an empty band (a black box). The dashed message lines go between the two bands. A timer sits on the border of "Pack the goods", with its own path to "Send rejection".

**The words:**

| Written | Is |
|---|---|
| `start s "Text"`, then `message`, `timer`, `signal`, `conditional` | a start event, and its sign |
| `event e "Text" timer` (waits), `… message throw` (sends) | an intermediate event |
| `event e "Text" timer on=task`, with `interrupting=no` | a boundary event, on the border of the task |
| `end e "Text"`, then `message`, `error`, `terminate`, `signal`, `escalation`, `compensation` | an end event |
| `task t "Text"`, then `user`, `service`, `manual`, `script`, `send`, `receive`, `rule` | a task and its kind |
| `loop`, `multi`, `multi sequential` after a task | it repeats; many at once; many, one after another |
| `subprocess s "Text"` | a collapsed sub-process (a `+` at the bottom) |
| `call c "Text"` | a call activity (a thick border) |
| `gateway g "Text"`, then `exclusive` (the default), `parallel`, `inclusive`, `event-based`, `complex` | a gateway |
| `pool P { … }`, `pool P` | a participant; with nothing inside, a black box |
| `lane L { … }` | a lane, inside a pool or another lane |
| `data d "Text"`, then `collection`, `input`, `output`; `store s "Text"` | a data object; a data store |
| `a -> b`, `a -> b : yes`, `a -> b [amount > 100]`, `a -> b default` | a sequence flow; with a name; with a condition (a small diamond at the start); the default way (a slash at the start) |
| `a ..> b : text` | a message flow between pools, or a data association with data |
| `note "Text." on a`, `group g "Text" { … }` | a text annotation; a group |

As in the UML diagrams, one line symbol means what BPMN says between those two elements: `..>` between two pools is a message flow, and between data and a task a data association.

**What Wombat checks:**

- Errors:
  - a sequence flow does not cross the border of a pool ("use a message flow: A ..> B");
  - a message flow goes between two pools, never inside one;
  - nothing goes into a start event, and nothing leaves an end event;
  - a boundary event is on an activity, has a way out, and nothing goes into it;
  - after an event-based gateway come events that wait, or receive tasks;
  - a data association joins data with an activity or an event.
- Warnings:
  - a gateway that splits, with one way out;
  - an exclusive or inclusive gateway whose ways have no condition or name, except the default;
  - an element that no start reaches;
  - a pool with a process and no end event.

## The layout

- **The flowchart** goes down, with the layered engine of the other diagrams. The prototype checks that the main path stays a straight column (for example, by giving the first exit of a decision more weight), and that a loop goes back up beside the steps, not through them.
- **BPMN** goes right. Each pool is a band across the picture, in the order of the code; its lanes are bands inside it. This is the layout of the partitions of the activity diagram, with one new thing: lanes inside a pool, which are bands inside a band.
- **The name of a pool,** in the tools, is turned sideways in a strip at the left. The renderer cannot turn text yet, in the SVG or in the PNG. The prototype compares the turned name with a name across the top of the band, which needs no new renderer work.
- **Message flows** go up or down between the bands, and the engine keeps the two pools in their order.
- **Boundary events** use the ports of the component diagram: a small circle on the bottom border of the task, with its path leaving from it.

## The stages

0. **The prototype** (in `.claude/prototypes/`, no version):
   - a sheet with every new shape, for the user to look at;
   - three flowcharts: the sum above (a loop), a chain of decisions (a grade from a score), and a process with documents and two lanes;
   - three BPMN diagrams: the order above, two pools that talk back and forth, and a process with an event-based gateway and a boundary timer.

   The numbers (crossings, bends, overlaps, texts on things, time) and the pictures side by side with `--sheet`, for the user to decide the main path of a flowchart and where the name of a pool goes.
1. **The flowchart:** the symbols, the lines, the lanes, the checks, the new shapes in `free`, the page and the tools. An example, test cases and an error case. A new chapter of the guide, "Flowcharts and business processes", with the reference, the problems, the glossary, the help and the skill.
2. **BPMN, the core:** events, tasks, collapsed sub-processes, call activities, gateways, the three lines, pools (also black boxes) and lanes inside them, data objects and stores, annotations, groups, boundary events; the checks. The lanes inside a pool also give the activity diagram its partitions inside partitions. The second half of the chapter.
3. **BPMN, the expanded sub-process:** a sub-process drawn open, with its own start and end inside, and the event sub-process and the transaction. The flow arrives at the border of the box, so this stage comes after the lines at the border of a group ([What is missing](what-is-missing.md), stage 6).

## What is still open

- **Where these stages go** among the others of [What is missing](what-is-missing.md). I recommend the flowchart right after the specialization: it is small, and it is the diagram of a first programming class. BPMN (stage 2) after the databases.
- **`diagram flowchart` or `diagram flow`?** I recommend `flowchart`: it says what it is, and Mermaid uses the same word.
- **`start` and `end` with no name:** as `initial` and `final` in a state machine, `start` written alone could be the one start of the chart. I recommend it for `start`; `end` keeps a name, because a chart often has several ends.
- **The turned name of a pool:** the prototype decides. If the user prefers the name across the top, the renderer needs no turned text.
- **The flowchart in Portuguese words** (`início`, `processo`, `decisão`), for a class in Brazil? I recommend no: Wombat is in English everywhere, and the texts inside the shapes can be in any language.

## Later

- **A flowchart from steps written like code:** `if`, `else` and `while` blocks that become the shapes and lines by themselves, for a class of programming logic.
- **BPMN files:** `--to-bpmn` writes the `.bpmn` file (BPMN 2.0 XML with its positions), which Camunda and bpmn.io open; `--from-bpmn` reads one and writes the `.wombat`. Its own plan.
- **The other BPMN diagrams:** choreography and conversation.

## Sources

- Abrantes Araújo Silva Filho, [Símbolos em Fluxogramas: Guia Simplificado](https://disciplinas.uvv.br/assets/disciplinas/fundcomp/guia_rapido_fluxograma.pdf) (UVV, 2021): the symbols of ANSI X3.5 and ISO 5807 for data, processing, decisions, loops and connectors, with what each means.
- OMG, [Business Process Model and Notation](https://www.omg.org/spec/BPMN): the standard, version 2.0.2, January 2014.
- Lucid, [Símbolos e notação para fluxogramas](https://lucid.co/pt/diagrama/fluxograma/simbologia): the common symbols and the additional ones, and the advice that most charts need only a few.

## How it turned out

### Stage 0: the prototype

A sheet of the 18 new shapes, and three flowcharts going down (in `.claude/prototypes/flow/`):

| Flowchart | Size | Crossings | Bends | Overlaps, texts on things |
|---|---|---|---|---|
| the sum from 1 to n (a loop) | 285×529 | 0 | 8 | 0 |
| a grade from a score (three decisions in a chain) | 522×665 | 0 | 12 | 0 |
| an invoice (two lanes, a database, a comment) | 651×749 | 0 | 14 | 0 |
| the sum, going right | 785×170 | 0 | 8 | 0 |

Each takes well under a tenth of a second. What the pictures decided:

- **The main path:** with every line of the same weight, the decision put both answers to the sides, and the chain of decisions drifted. Now the first way out of a decision weighs 3 (unless the line says `weight=`): the first answer goes straight down, the others to the side. The grade chart became a clean staircase.
- **The stores of data are not steps:** a database read by a step has no line from the start. The checks of reach (from the start, to an end) leave the stores out, and they may have several lines out.
- **The comment** is an open bracket with a dashed line, the symbol of ISO 5807, not the note of free.
- **`start` and `end` alone:** both may be written with no name (their name is the word). A chart with two ends names them.

### Stage 1: the flowchart (0.15.0)

As the plan says, with the 25 words of the symbols, the lines `a -> b : answer`, the lanes (drawn as the partitions of an activity), `note … on`, groups, styles and hints. The shapes are in `js/flow/draw-flow.js` and are also `shape=` values of `diagram free`; the language is `js/flow/flowchart.js`. The checks: each box declared once with its symbol, with did-you-mean; nothing into a start, nothing out of an end; a decision with two ways out or more, each with its answer, all different; once there is a lane, every box in one. Warnings: two ways out of a box that is not a decision, more than one start, a box the start never reaches, a box with no way to an end, a connector with no partner.

- A connector passes the flow on to the other connector with its text, for the checks of reach.
- Lanes inside lanes give an error ("not drawn yet"): they come with the lanes inside a pool of BPMN.
- The new chapter of the guide is "Flowcharts and business processes" (`docs/guide/10-flowcharts.md`); BPMN will be its second half.
- The message for an unknown `shape=` now lists the new shapes too (one test reference changed for that). No picture of before changed.

### Stage 2: BPMN, the core (0.18.0)

Three diagrams first, in `.claude/prototypes/bpmn/`: the order of this plan going right and going down, and an insurance claim with the other parts (a condition and a default way, a sub-process with a loop, a call, two parallel gateways, an event-based gateway, a store, a group, an annotation).

| Diagram | Size | Crossings | Bends | Overlaps, texts on things | Layout |
|---|---|---|---|---|---|
| the order (two pools, two lanes, a boundary timer) | 1126×548 | 2 | 23 | 0 | 11 ms |
| the order, going down | 932×727 | 2 | 21 | 0 | 6 ms |
| the claim (one process, no pool) | 1732×282 | 0 | 18 | 0 | 8 ms |

The two crossings of the order are the messages: they go from the band of the customer up into the lane Sales, over the lane Warehouse. What the pictures decided:

- **The name of a pool** is written across, in a strip at the left (at the top, when the flow goes down): the renderer has no turned text. The pools and their lanes are bands of the engine's lanes (the same as the partitions of an activity), stretched to the whole width. A pool with nothing inside keeps an empty band: the black box.
- **A boundary event** is laid out under its task (beside it, going down), then moved onto the border: the bottom border, from the right (the right border, from the bottom, going down). Its line leaves straight down (or right). The check of overlaps leaves it out.
- **The text of events, gateways and data** is under the shape. Going down, the lines leave from the bottom, so the text goes at the right side. The name of a gateway goes to the lower left, out of the way of the line that leaves its bottom corner.
- **The condition diamond** only on a line that leaves a task: from a gateway, the condition is the text of the line, as BPMN says.
- **The signs** (the clock, the gear, the pentagon of the event-based gateway) use points written out, not `Math.sin` and `Math.cos`, so every browser draws the same bytes.

The language is `js/bpmn/bpmn.js`, the shapes and bands `js/bpmn/draw-bpmn.js`; two new line ends in `js/render/svg.js` (the slash of a default way, the small circle at the start of a message). Not done here: the lanes inside a pool do not yet give the activity diagram its partitions inside partitions (that comes with stage 3 or the lines at the border of a group).

### Stage 3: BPMN, the sub-process drawn open (0.22.0)

- **`subprocess pay "Payment" { … }`:** with a block, the sub-process is a group of the layout, a large rounded box with its name at the top left. The lines from outside end on its border with the border points of [Lines at the border of a group](group-border.md): a point in its first layer for the line in, one in its last layer for each line out.
- **`start` and `end` with no name** inside the block are its own (`pay.start`), as `initial` in a composite state; the lines of the block find them first.
- **`transaction`** draws a double line; **`event`** an event sub-process, dotted.
- **A boundary event** with `on=` an open sub-process is a border point itself, in its last layer: on the right border going across, on the bottom border going down. Its text goes inside the box, at the left of its circle going across (at the right it fell under the next task), above at the right going down.
- **The checks:** a sequence flow does not cross the border (it goes to the sub-process); a sub-process drawn open has a start inside, with no sign; an event sub-process has a start with a sign, and no line in or out; a warning when there is no end inside.
- **Not done:** the cancel event and compensation of a transaction, a sub-process that starts collapsed and is opened by a click. Going across, a sub-process with a boundary event and two lines out can be taller than its steps need: the points of its last layer stack one under the other.

No picture of before changed.
