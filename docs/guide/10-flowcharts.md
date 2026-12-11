# Flowcharts and business processes

A **flowchart** shows the steps of an algorithm or a process, in order: a box for each step, and arrows between them. It is often the first diagram of a programming class. Wombat draws it with the symbols of the standard ISO 5807, and checks what a flowchart needs: an answer on each way out of a question, and a way from the start to the end.

## A first flowchart

<!-- file: examples/sum-to-n.wombat -->
<!-- picture: flow-sum -->
```wombat
diagram flowchart "Sum from 1 to n"
# An algorithm of a first programming class: read n, add 1 + 2 + … + n, show the sum.
# Run: wombat examples/sum-to-n.wombat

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

![A column from Start to End: Read n, sum = 0 and i = 1, the decision "i <= n?". The answer yes goes down to sum = sum + i and i = i + 1, and back up to the decision; the answer no goes to the side, to Show sum and End](img/flow-sum.svg)

- **Each box** is written with the word of its symbol, a name for the lines, and its text: `process add "sum = sum + i"`.
- **`start` and `end`** may be written alone: their name is the word, and their text "Start" and "End". A chart with two ends gives each a name: `end done "Done"`.
- **The lines** are arrows: `a -> b`, or a chain `a -> b -> c`.
- **A decision** has a way out for each answer, with the answer after ` : `: `more -> add : yes`. The first answer you write goes straight down; the others go to the side.
- **It goes down,** unless the first line says `direction=right`.

## The symbols

| Written | Drawn | Means |
|---|---|---|
| `start`, `end` | a pill | where it begins and ends |
| `process p "Text"` | a rectangle | a step: an action or a calculation |
| `decision d "Question?"` | a diamond | a question, with a way out for each answer |
| `data d "Text"` | a parallelogram | data read or written (input and output) |
| `manual input m "Read n"` | a box with a slanted top | data typed by a person |
| `display s "Show sum"` | a screen: pointed on the left, round on the right | data shown on a screen |
| `document d "Invoice"`, `documents d "Reports"` | a page with a wavy bottom, a stack of them | something people read |
| `manual operation m "Sign"` | a trapezoid | a step done by hand |
| `predefined p "Sort"` | a rectangle with double sides | a step defined somewhere else: a subroutine |
| `preparation p "i = 1"` | a hexagon | setting up before a step |
| `delay d "Wait 1 day"` | a D | waiting |
| `database d "Stock"`, `stored data s`, `internal storage s`, `direct access s` | a cylinder, a box round on one side, a box with two lines, a cylinder on its side | where data is kept |
| `loop start l "i from 1 to n"`, `loop end l2 "next i"` | a box with the top corners cut, with the bottom corners cut | the limits of a loop |
| `connector c "A"` | a small circle | the flow goes on at another connector with the same text |
| `page p "2"` | a pentagon pointing down | the flow goes on on another page |
| `merge m`, `or o`, `junction j` | a triangle, a circle with a plus, a circle with an X | paths that come together |
| `parallel p` | two lines across | steps at the same time |
| `note "Text." on add` | an open bracket, with a dashed line | a comment |

The card and the paper tape of the old standards are left out: they are media nobody uses now. Each shape is also a shape of [free diagrams](02-free.md): `shape=parallelogram`, `documents`, `slanted`, `trapezoid`, `display`, `subroutine`, `delay`, `stored`, `internal`, `drum`, `loopstart`, `loopend`, `offpage`, `triangle`, `orjunction`, `sumjunction`, `parallel`, `bracket`.

## Questions one after another

A chain of decisions, each with its `yes` straight down:

<!-- picture: flow-grade -->
```wombat
diagram flowchart "A grade from a score"

start
data read "Read the score"
decision a "score >= 90?"
decision b "score >= 70?"
decision c "score >= 50?"
display showA "Grade A"
display showB "Grade B"
display showC "Grade C"
display fail "Failed"
end done

start -> read -> a
a -> showA : yes
a -> b : no
b -> showB : yes
b -> c : no
c -> showC : yes
c -> fail : no
showA -> done
showB -> done
showC -> done
fail -> done
```

![Read the score, then three decisions one after the other, each with a grade to the side for yes; all the grades and "Failed" go to the one End](img/flow-grade.svg)

## Lanes: who does each step

A flowchart of several people (a "cross-functional" flowchart) puts the steps of each one in a **lane**: `lane Customer { … }`. The lanes are side by side, in the order of the code, and every box is in one of them.

<!-- picture: flow-lanes -->
```wombat
diagram flowchart "An invoice"

lane Customer {
  start
  manual input order "Fill in the order"
  document invoice "Invoice"
  end paid "Paid"
}
lane Shop {
  process check "Check the order"
  decision ok "In stock?"
  database stock "Stock"
  predefined bill "Make the invoice"
  delay wait "Wait for the payment"
  process cancel "Cancel"
  end cancelled "Cancelled"
}

start -> order -> check -> ok
stock -> check
ok -> bill : yes
ok -> cancel : no
cancel -> cancelled
bill -> invoice -> wait -> paid
note "Read from the database." on check
```

![Two lanes, Customer and Shop. The order goes from the customer to the shop, which checks it against the Stock database and asks "In stock?"; yes makes the invoice, which goes back to the customer, no cancels the order](img/flow-lanes.svg)

## What Wombat checks

- Each box is declared with its symbol, once. A name used in a line and never declared is an error, with "did you mean…?".
- Nothing goes into a start, and nothing leaves an end.
- A decision has two ways out or more, each with its answer, and two ways out do not have the same answer.
- Warnings:
  - a box that is not a decision with two ways out ("put a decision after it");
  - more than one start;
  - a box the start never reaches, and a box from which no way leads to an end (a loop with no way out). The stores of data (`database`, `stored data`…) hold data, and are not checked;
  - a connector with no partner (no other connector with its text).

## Not drawn yet

Lanes inside lanes, and a flowchart written like code (`if`, `else` and `while` blocks that become the shapes by themselves).

## Next

The [reference](20-reference.md) has every statement, option and command on one page.
