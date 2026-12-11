# Three limits found while writing the guide

While writing the guide by diagram ([its plan](guide-by-diagram.md), 0.31.0 to 0.38.0), three limits came up. Each one was worked around in the guide; this plan fixes them in Wombat. Each is a stage of its own, and each waits for its own go-ahead.

## Stage 1: a warning for an assembly that does not join

**Today.** In a component diagram, `Shop -- Stock : IStock` is drawn as an assembly (a ball in a cup) only when one side `requires IStock` and the other `provides IStock`. If they do not match (a typo, or the `provides` missing), the line is drawn as a plain association with the text "IStock", and nothing says so. The old chapter said assemblies were checked; they were not. The lookup is `assembly(a, b, name)` in `js/uml/structure.js`.

**The change.** A warning, when a line between two components (or parts) has a text that is the name of an interface one of them requires or provides, and no assembly can be made:

```text
warning: Shop requires IStock, and Stock does not provide it: the line is drawn as a plain association. Add provides IStock to Stock, for a ball in a cup.
```

Also when the name is close to one (did you mean IStock?).

**What stays.** Only a warning: no picture changes. A line whose text names no interface stays as it is, with no warning.

**Open.** Should a line `Shop -- Stock : IStock` where neither side mentions `IStock` warn too? Recommendation: no, it is a plain association with a name.

## Stage 2: the end texts of a small use case diagram

**Today.** In a small use case diagram (an actor and one use case, with `"1" -- "0..*"`), the multiplicity texts at the ends of the line can fall on the boxes; `--check` warns "the text … falls on …". The guide shows the multiplicity only in its larger example.

**The change.** When an end text would fall on a box, the layout looks for a free place near the end first: the other side of the line, then a little further along it. The same search already exists for the texts in the middle of a line; this one is for the ends. It may help every UML kind with end texts (class, deployment), not only use cases.

**What stays.** A prototype first, in `.claude/prototypes/`, with the number of "texts on things" across `test/ref` and the examples of the guide, before and after. Pictures that move must move only where a text was on a box; the commit says which ones changed.

**Open.** Only the end texts that hit something move, or all of them for the same rule? Recommendation: only the ones that hit, so that today's good pictures stay the same.

## Stage 3: two boundary events on one BPMN task

**Today.** `event late "48 hours" timer on=pack` puts the event on the bottom border of `pack`, through a `place … below` hint in `js/bpmn/bpmn.js`. A second boundary event on the same task gets the same place: the two circles are on each other, with the warning "the boxes … are on each other". The guide shows them in two examples.

**The change.** The boundary events of one task share its bottom border, side by side, in the order of the code: the first at the right, the next to its left (as BPMN tools draw them). Past what the border holds, they go on the top border. Their lines leave downward, each from its own circle.

**What stays.** A task with one boundary event keeps its picture. The guide then gets one example with both timers (`bpmn.md`, "Boundary events").

**Open.** What if the task is narrow and has three events or more? Recommendation: the task grows wide enough, as a box grows for its text.

## Recommendation

Stage 1 first: it is small, changes no picture, and catches a real mistake. Then stage 3 (a clear rule, few diagrams). Stage 2 last, with its prototype, as it can move existing pictures.

## How it turned out

### Stage 1: the assembly warning (0.39.0)

- `missedAssembly` in `js/uml/structure.js` runs on a plain line with a name, when no assembly was made. If one end requires or provides that name, it warns, with the fix: add the matching `provides` or `requires`, or, when the other end has a close name (`IStocks`), write the same name on both.
- It works when the components are declared after the line, as the rest of the language does.
- A line whose name is no interface of either end stays quiet, as recommended.
- No picture changed. The component page shows the warning in "What Wombat checks", and the reference says it.

### Stage 3: boundary events side by side (0.40.0)

- Wombat already put the boundary events of one task in a row, but only 6 points apart: the circles nearly touched, and their texts and boxes were on each other (the warning "the boxes … are on each other").
- Now each event is far enough from the one before it for its text: `boundaryStep` in `js/bpmn/bpmn.js`. Across, the first one written is at the right; going down, at the bottom of the right border.
- **The task grows** to hold them (`growBpmn`, through a new hook of the layout, `grow`, called in `js/layout/place.js` right after the boxes are measured). A task with one boundary event keeps its size: no picture in `test/ref` or the guide changed.
- The guide shows both timers on one task again (`process/bpmn.md`, "Boundary events").

### Stage 2: end texts that fall on a box (0.41.0)

- **The prototype** (`.claude/prototypes/end-texts/`: two use case diagrams, a class, a deployment and a free diagram, all with end texts on short lines) counted the texts on things before and after: use cases 4 → 1 and 4 → 2; class, deployment and free 0 → 0.
- **The change,** in `endLabels` of `js/layout/place.js`: only when both usual places of an end text hit something, it tries places further along the last piece of the line (up to 40 points, never past its other end), then a little further out from the line (4 to 12 points). It keeps the first place that hits less. A text that hit nothing stays where it was.
- **No picture changed:** the 182 reference diagrams and the 236 pictures of the guide are the same, as none of them had a text on a box.
- The small use case example the guide had to drop now draws with no warning, and is back on `uml/usecase.md` ("Multiplicities").
- **Still a limit:** when two lines end close together on an ellipse in a cramped diagram, a text can still touch its corner (the second prototype keeps 2). More room between the layers would fix it, but would move existing pictures; left for later.

- **Next:** [End texts beside round shapes](round-shapes-and-end-texts.md) takes what is left.
