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

(Written when the stage is done.)
