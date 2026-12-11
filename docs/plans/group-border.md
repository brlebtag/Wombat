# Lines at the border of a group

Stage 6 of [What is missing](what-is-missing.md). Today the engine draws lines between boxes, and a group is only a frame around its boxes. Six pieces of UML need the same new thing, a line or a point **on the border** of a group:

1. a line from an element to the group that holds it (a class to its package, in any structure diagram);
2. a transition from a state to a state inside it, and out of it;
3. entry and exit points on the border of their state (today they are drawn inside);
4. delegation, from the port of a component to a part inside it;
5. partitions inside partitions (activity), lanes inside lanes (flowchart), and a subject inside a subject (use case);
6. the lines of an association class: a class hung on the middle of a line, with lines of its own.

Each of them is an error today ("not drawn yet").

## What the sources say

- **uml-diagrams.org, state machines:** an entry point is a small circle on the border of a composite state, an exit point a small circle with an X, also on the border. A transition to an entry point comes from outside; from the entry point a transition goes to a state inside. A transition from a composite state (its border) to a state inside it is "local" or "external", drawn from the border.
- **uml-diagrams.org, components:** a delegation connector goes from a port on the border of a component to the part inside that does the work, an arrow with «delegate».
- **uml-diagrams.org, activities:** partitions may be nested: a partition holds sub-partitions, side by side inside it, with its name across all of them.

## The idea: a point on the border, placed as a box first

Wombat already does this twice: the boundary event of BPMN (laid out under its task, then moved onto the border) and the qualifier of UML (a box of its own in the layout, then moved onto the border of its class). The border of a group works the same way:

- **A border point** is a small box (10×10) inside the group, for the layout only. The engine gets a new mark on a box: `first` (in the first layer of its group) or `last` (in the last layer). Two rules in the network simplex keep it there: every other box of the group is at or below a `first` box, at or above a `last` one. So no box of the group stands between it and the border.
- **After the layout**, the point moves onto the border of the group, at the same x (the same y, across): the top border for `first`, the bottom border for `last`. The line that ended at the box now ends on the border, straight, because nothing stands between.
- **What is drawn there** depends on the piece: nothing (the line simply reaches the border), a small circle (an entry point), a circle with an X (an exit point), or the square of a port.

| Piece | The border point | Drawn |
|---|---|---|
| 1. `Order --> sales` (Order is in the package sales) | `last` in sales | the line ends at the bottom border |
| 2. `Active -> Active.Idle` (a state inside) | `first` in Active | the line starts at the top border |
| 2. `Active.Done -> Active` | `last` in Active | the line ends at the bottom border |
| 3. `entrypoint e` in a state | `first` in its state | a circle on the top border |
| 3. `exitpoint x` in a state | `last` in its state | a circle with an X on the bottom border |
| 4. `Web.http -> Search <<delegate>>` (Search is inside Web) | `first` in Web | the port's square on the top border |

Going right, `first` is the left border and `last` the right one.

- **5, the nested bands,** need no border point: the BPMN pool (0.18.0) already lays out lanes inside a pool, by giving the engine every band as a lane and drawing the header of the outer band over its lanes. Partitions inside partitions and lanes inside lanes use the same thing. A subject inside a subject is an ordinary group inside a group: only its error goes.
- **6, the lines of an association class,** are different: the class is not a box of the layout, it hangs beside the middle of its line. Its own lines would need a second layout after the first. **I recommend leaving 6 out** of this stage: it is rare, and it would touch the engine for one case. It stays an error that says what to write instead.

## The checks

- A line between an element and the group that holds it is allowed in the diagrams where UML allows it: a dependency or a containment in structure diagrams, a transition in a state machine, a delegation from a port. An association to the package that holds the class stays an error (UML: packages have no associations).
- An entry point is the target of a transition from outside its state, and the source of one to a state inside; an exit point the other way round. A warning when one is not used.

## The prototype

In `.claude/prototypes/border/`: a state machine with a transition into a state inside and out of it, with entry and exit points; a component with two ports delegating to two parts; a class with a dependency to its own package; nested partitions. The numbers (crossings, lines through boxes, bends) and the pictures, down and right. The prototype says whether the two rules of `first` and `last` are enough, or whether a border point also needs its own column.

## The stages

1. **The engine and the state machine:** `first` and `last` in the engine, the border points in `js/layout/place.js`; transitions into and out of a composite state; entry and exit points on the border.
2. **The rest:** delegation from a port; a line to the group that holds the element; partitions in partitions, lanes in lanes, a subject in a subject. Each with its case, its error case and the guide.

Both stages fit in one version (0.21.0), if the prototype gives no surprise.

## What is still open

- **Leaving out 6** (the lines of an association class): I recommend it, above.
- **The words of entry and exit points** stay `entrypoint e` and `exitpoint x`, inside the block of their state, as today: only where they are drawn changes. A diagram of before that has them moves them onto the border: the commit says so.

## How it turned out

Version 0.21.0, both stages in one.

- **The engine** got one new mark on a box, `edge: 'first'` or `'last'`. In the network simplex, every other box of its group (and every group inside it) is at or below a `first` box, at or above a `last` one. The two rules were enough: the prototype gave no line through a box and no crossing, down and right. The border point needed no column of its own.
- **The border point** is an invisible box (`borderPoint`, 2×2). After the layout, `onBorder` in `js/layout/place.js` moves it onto the nearer border of its group across the layers, and the end of each of its lines with it; a line that does not reach it straight gets one bend, so it still leaves the border straight.
- **State machines:** `Active -> Fetching` starts at the top border of Active, `Saving -> Active` ends at its bottom border (going right: left and right). Entry and exit points are `first` and `last` boxes themselves, so they sit on the border. Diagrams of before with entry or exit points would move them onto the border; none of the examples or cases had one, so no picture changed.
- **Delegation:** `Web.http --> Search <<delegate>>` gives one border point per port, shared with the lines from outside to the same port (`Browser --> Web.http`): one square, one name. Only a dependency (`..>`) or a delegation from a port goes from inside to the border; an association to the package that holds the class stays an error.
- **Nested bands:** partitions in partitions and lanes in lanes, as the BPMN pool does: a band with bands inside has no padding of its own, its header runs across them, and a band with none inside takes the rows of headers its neighbors take with theirs, each row as large as its largest name. A node beside the inner bands is an error ("put it in one of them"). A subject inside a subject only lost its error.
- **Left out:** the lines of an association class, as the plan recommended. It stays an error.
- **Not done from the plan:** the warning for an entry or exit point that no line uses.

No picture of before changed.
