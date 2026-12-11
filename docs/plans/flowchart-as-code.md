# A flowchart written like code

Today a flowchart is written in two parts: the boxes, each with a name, then the lines between them. It is exact, but a student who knows a little code thinks in `if`, `else` and `while`, not in arrows. This plan lets a flowchart be written like a program: the steps in order, and blocks for the questions and the loops. Wombat draws the same symbols of ISO 5807 by itself.

## What it looks like

The example of the guide, "Sum from 1 to n", today:

```wombat
diagram flowchart "Sum from 1 to n"
start
manual input readN "Read n"
process init "sum = 0, i = 1"
decision more "i <= n?"
process add "sum = sum + i"
process next "i = i + 1"
display show "Show sum"
end
start -> readN -> init -> more
more -> add : yes
add -> next -> more
more -> show : no
show -> end
```

Written like code (the proposal):

```text
diagram flowchart "Sum from 1 to n"
start
manual input "Read n"
process "sum = 0, i = 1"
while "i <= n?" {
  process "sum = sum + i"
  process "i = i + 1"
}
display "Show sum"
end
```

**The same picture, byte for byte.** Code mode only writes the same boxes and lines that the long form would. So the long form is the test: each example written like code must give the same SVG as its long form.

## What changes in Wombat

### The steps in order

- **A flowchart is "written like code"** when it has an `if`, a `while`, a `repeat` or a `for`. Then the steps at one level follow one another in the order of the code: each one has an arrow to the next.
- **Names are optional** for the steps: `process "sum = 0"`. A step needs a name only when something points to it (a note, an extra line). Wombat names the others itself (`step3`…), for `--info` and the messages; the messages also say the line in the code.
- **Every symbol works** as a step: `data "Read n"`, `display "Show sum"`, `predefined "Sort the list"`. The stores of data (`database`…) are not steps: they are drawn beside, joined by their own lines, as today.
- **An `end` inside a block** stops that way: nothing follows it (a `return`).

### `if` and `else`

```text
if "n mod 2 = 0?" {
  display "Even"
} else {
  display "Odd"
}
```

- `if "Question?" { … }` draws a decision. The **yes** way goes into the block, straight down; the **no** way goes to the `else` block, or, without one, around to the step after.
- **`else if "Question?" { … }`** chains questions, as the guide's "A grade from a score": each no way leads to the next question.
- **Other answers:** `if "Card?" yes="card" no="cash" { … }` writes other words on the two ways.
- After the blocks, the ways meet at the next step. No merge symbol is drawn: ISO 5807 lets the lines join.

### `while`, `repeat` and `for`

```text
while "i <= n?" { … }          # the question first: the block may never run
repeat { … } until "done?"     # the block first, then the question: it runs once at least
for "i from 1 to n" { … }      # the limits of a loop
```

- **`while`**: a decision, the yes way into the block, and the last step of the block back to the decision. The no way leaves the loop. This is the drawing of the guide's first example.
- **`repeat … until`**: the block, then a decision after it. The yes way of `until` leaves the loop; the no way goes back to the first step of the block.
- **`for`**: the **loop limits** of ISO 5807. `loop start` (its text: "i from 1 to n") above the block and `loop end` below it, with no line back: the two limits say it is a loop.

## Stages

1. **A prototype** (in `.claude/prototypes/`): four examples written both ways (sum, grade with `else if`, an `if` inside a `while`, `repeat` and `for`), and a small reader that turns the code form into the long form. Measure: the same SVG, byte for byte; the time; and how the pictures read. The user looks at them.
2. **`if`, `else`, `else if` and `while`**, the steps in order with optional names, `end` inside a block. The checks and their messages. The guide: a section on `process/flowchart.md`, with pictures; the reference; the help. A version.
3. **`repeat … until` and `for`.** A version.
4. **Lanes** (if the answer below is yes). A version.

## What is still open

- **Lanes.** In code mode, the order of the code is the flow, but a lane is a block too: the steps of one lane are not together in the code. Recommendation: an option on the step, `process "Check the order" lane=Shop`, with the lanes declared first (`lane Customer`, `lane Shop`, without blocks). Or leave lanes to the long form.
- **Mixing both ways.** May a file written like code also have lines (`a -> b`), for a jump (a `break`, a `goto`)? Recommendation: yes, to a step with a name, with no warning; the steps in order stay joined as well.
- **`break` and `continue`.** Recommendation: not in the first version. A named step and a line do the same.
- **`repeat … until`** needs `} until "…"` after a block. The reader already reads `} else {`; `until` is new after `}`. If it is awkward, `repeat until "done?" { … }` says the same.
- **A command to write the long form** from the code form (as `--from-plantuml` writes a `.wombat`), for when the user wants to move one line by hand. Recommendation: later, if asked.

## Recommendation

Go ahead with the prototype (stage 1) first. The rule "the same picture as the long form" keeps the layout as it is: nothing new to place, so today's diagrams do not change, and the code form gets the layout that the guide's flowcharts already have.

## How it turned out

**Stage 1, the prototype** (`.claude/prototypes/flow-code/`). The four examples (the sum, the grade with `else if`, an `if` inside a `while`, `repeat` and `for`) were written both ways. Each gives the same picture as its long form, in 1 to 13 ms. Not byte for byte, though: the SVG marks each box and line with `data-id` and `data-line` (its name and its line in the code), and those differ. So the check compares the SVG without those two marks. The reader is not a separate program: it is a branch of the flowchart's own reader. It makes the boxes and lines in the order the long form would.

Two things came up:
- The first answer of a decision weighs 3, so it goes straight. In `repeat … until`, the first way out is the no back up, which would then pull hardest. So the reader gives its weights itself: 3 to every yes, 1 to the no back up.
- That rule found the first answer by the line number of the code. A line made by the reader shares its line number with others, so it now remembers which line made each edge.

**Stages 2 and 3 (0.48.0), together.** The same reader does `if`, `else if`, `else`, `while`, `repeat … until` and `for`, so they came in one version.
- Names are optional (`step1`, `step2`…), and a second `end` becomes `end2`.
- `if`, `while` and `for` take a name before their text.
- `yes=` and `no=` change the answers; `for … end="next i"` changes the text of the loop end.
- Mixing: the lines `a -> b` and the stores of data stay as in the long form.
- `break` and `continue` are not there; a named step and a line do the same.
- The messages: a question missing, an `else` or an `until` not right after a `}`, a block on one line, a repeat with no `until`, a block on a step. They are in `test/cases/errors/flowchart-code.wombat`.
- `npm test` compares the four pairs of `test/flowcode/`.
- The guide has the section "Written like code" on the flowchart page, with six pictures. The reference, the help of the command line and of the page, and the README were updated.

**Stage 4, lanes (0.49.0).** This follows the recommendation.
- Declare the lanes alone (`lane Customer`), with no block. Then `lane=Customer` on a step puts it there.
- The steps after it stay in that lane until another `lane=`, so a lane is written once where the flow enters it.
- `if`, `while` and `for` take `lane=` too.
- A lane with lanes inside keeps a block that holds only lanes. A group takes the lane of the step before it.
- In the long form the boxes are declared lane by lane, and that order breaks the ties of the layout. So the reader puts the boxes in that order too: lane by lane, and in the order of the code inside a lane. The pair `test/flowcode/lanes` gives the same picture as its long form.
- The mistakes: a lane name with a typo (`Did you mean lane=Shop?`), steps in a lane's block, `lane=` inside a group, and `lane=` with no lane declared.
- The guide has the subsection "Lanes" of "Written like code".

All the stages are done. Still open, as the plan said: `break` and `continue`, and a command that writes the long form.
