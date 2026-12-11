# End texts beside round shapes

What is left of stage 2 of [Three limits](three-limits.md). In a cramped use case diagram, when two lines end close together on one ellipse, a text at the end of a line (a multiplicity) can still be counted "on the box". The second prototype of that stage (`.claude/prototypes/end-texts/usecase2.wombat`) keeps 2 such warnings.

## What was found

Two causes, and they add up:

1. **An ellipse counts as its whole rectangle.** `W.draw.solid` (`js/render/shapes.js`) gives the parts of a shape that texts and lines must not touch. For most shapes it is the box itself. The ellipse and the circle know their real curve (their `inside` test), but `solid` still gives the whole rectangle. So a text in the empty corner, outside the curve, is "on the box": the warning can be false, and the search for a free place gives up places that are good.
2. **Two lines arrive close together.** Lines that end on the same side of a box are 14 points apart (`edgeSep` in `js/layout/layered.js`), and the layers are 40 points apart (`rankSep`). A text "0..*" is about 26 points wide, so between two lines that end close, and with a short last piece, there is truly no room.

## Stage 1: the real curve of round shapes

**The change.** `solid` of an ellipse and of a circle gives a few thin rectangles that follow the curve (for example 8 horizontal strips), not the whole box. The checks (texts on things, lines through boxes) and the placement of the end texts then see the real shape.

**What moves.** The warnings that were false go away. The end texts do not move in today's pictures: a text that hit nothing still hits nothing. Other users of `solid` (the lines through boxes, the place of the line labels) may see less of a round box. The prototype says if any picture moves.

**Measure.** In `.claude/prototypes/`: the texts on things and the lines through boxes of the two use case prototypes, of every use case, BPMN (events are circles) and free diagram with `shape=ellipse` or `circle` in `test/ref` and the guide, before and after; and which pictures change, byte for byte.

## Stage 2: more room where a text still does not fit

Only if stage 1 is not enough.

**The change.** After the layout and the end texts, if an end text still hits something, Wombat lays the diagram out once more with more room: a larger `edgeSep` at the side of the box where the lines crowd (or, more simply, a larger `rankSep` for the whole diagram), then places the end texts again. It keeps the second layout only if it has fewer texts on things.

**What moves.** Nothing in today's pictures: none of them has a text on a box, so none gets the second layout. Only diagrams that warn today change, and they change to stop warning.

**Cost.** A second layout costs time, only for diagrams that need it. The prototype measures it.

**Open.**

- More room for the whole diagram, or only where the lines crowd? Recommendation: first try the whole diagram (simple, and the picture stays balanced). Try only the crowded side if the diagram grows too much.
- Should `--check` say that Wombat made room (a note, not a warning)? Recommendation: no. The picture is the answer, and the numbers of `--check` already show its size.

## Recommendation

Stage 1 first, with its prototype: it is small, it fixes false warnings for every round shape, and it may be enough. Stage 2 only if the prototypes still warn after it.

## How it turned out

### Stage 1: the real curve of round shapes (0.42.0)

- `W.draw.oval(b)` in `js/render/shapes.js` gives a round shape as 8 horizontal strips, each as wide as the curve where it is widest in that strip. It is the `solid` of the free `ellipse` and `circle`, of the UML use case, and of the BPMN events.
- **Measured** on the prototypes of `.claude/prototypes/end-texts/`: texts on things 1 → 0 and 2 → 0 in the two use cases; 0 → 0 in the class, deployment and free diagrams. The pictures, enlarged, show every text clear of the curve.
- **No picture changed:** the 182 reference diagrams and the 237 pictures of the guide are the same. Only warnings that were false go away.

### Stage 2: not needed

The plan said stage 2 only if the prototypes still warned after stage 1. They do not, so it was not built: a second layout would have had no diagram to act on. If a cramped diagram is found that still warns, it is the example to start from.
