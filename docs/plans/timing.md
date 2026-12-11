# The timing diagram

Stage 11 of [what is missing](what-is-missing.md). A timing diagram shows how the state of each part changes over time: one band per lifeline, its states at the side, and a line that steps from one state to the next along a time axis. Messages go from one band to another, and a duration constraint says how long something may take ([uml-diagrams.org](https://www.uml-diagrams.org/timing-diagrams.html)).

## The words

```
diagram uml timing "A virus"

lifeline virus : Virus { Dormant, Propagation, Triggering, Execution }
lifeline system : System { Idle, Infected }
lifeline load : Load values

at 0 load is 10%
at 10 virus is Propagation
at 25 virus ->> system : attack
at 30 system is Infected
at 30 load is 95%
duration virus 10..25 "{5..20}"
at 45 destroy virus
until 50
```

- **`lifeline name : Type { State, State… }`**: a band with its states, top to bottom. It starts in its first state at time 0.
- **`lifeline name : Type values`**: a value lifeline, drawn as a row of hexagons, with the value written inside each one.
- **`at T name is State`**: from time T, the lifeline is in that state (or has that value). Times are numbers (`12`, `2.5`); the lines may come in any order.
- **`at T a -> b : text`**: a message at time T, drawn from the line of a to the line of b. `at T..U` makes it arrive at U (it takes time). `->` is a call (filled head), `->>` a signal (open head), `-->` a reply (dashed).
- **`duration name T..U "text"`**: a duration constraint: a measure with two heads under the band, from T to U, with its text.
- **`at T destroy name`**: the lifeline ends with an X.
- **`until T`**: where the time axis ends. Without it, a little after the last time.

## The picture

- The bands are stacked top to bottom, in the order of the code, inside one frame. At the left of each band: its name, then its states, each on its own level.
- The time axis is at the bottom, with a tick and a number at every time the code uses.
- The width of a unit of time is chosen so the closest two times are at least 40 pixels apart, and each message text fits.
- `direction=` does not apply: time goes right.

## The checks

- A state that the lifeline does not have ("Did you mean …?"), a lifeline or a message end that is not declared.
- Two changes of one lifeline at the same time; anything after its `destroy`.
- A time that is not a number; `T..U` with U before T; a message or a duration on a value lifeline, which is fine, but a state list on one is not.

## What is still open

- **The ruler:** numbers only. A unit (`ms`, `s`) can come later as a diagram option.
- **Time constraints on a single moment** (`{t..t+3}` beside an event) and the compact form with all lifelines in one band: later, if asked.

## Recommendation

Build it as written, with its own layout (like the sequence diagram) and its own drawing, in a new file `js/uml/timing.js`.

## How it turned out (0.28.0)

- **Built as written,** in `js/uml/timing.js`, with its own layout and drawing: each lifeline is a group of kind `uml-timeline` (its band, name, states and line), the messages are lines between two points, and the measures and the axis are drawn on top.
- **The width of a unit of time** is the largest of: 40 pixels between the two closest times, 360 pixels for the whole axis, and room for the text of each message that takes time; at most 1600 pixels for the whole axis (then a number that would touch the one before is left out).
- **A band with a duration** gets 26 pixels more at the bottom, for the measure and its text.
- **Not done:** the ruler's unit, a time constraint on one moment, the compact form, as the plan said.

No picture of before changed.
