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

The card and the paper tape of the old standards are left out: they are media nobody uses now. Each shape is also a shape of [free diagrams](free/README.md): `shape=parallelogram`, `documents`, `slanted`, `trapezoid`, `display`, `subroutine`, `delay`, `stored`, `internal`, `drum`, `loopstart`, `loopend`, `offpage`, `triangle`, `orjunction`, `sumjunction`, `parallel`, `bracket`.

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

A flowchart of several people (a "cross-functional" flowchart) puts the steps of each one in a **lane**: `lane Customer { … }`. The lanes are side by side, in the order of the code, and every box is in one of them. A lane can hold lanes (`lane Shop { lane Desk { … } lane Office { … } }`): its name goes across them, and its boxes go in them.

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

## What Wombat checks in a flowchart

- Each box is declared with its symbol, once. A name used in a line and never declared is an error, with "did you mean…?".
- Nothing goes into a start, and nothing leaves an end.
- A decision has two ways out or more, each with its answer, and two ways out do not have the same answer.
- Warnings:
  - a box that is not a decision with two ways out ("put a decision after it");
  - more than one start;
  - a box the start never reaches, and a box from which no way leads to an end (a loop with no way out). The stores of data (`database`, `stored data`…) hold data, and are not checked;
  - a connector with no partner (no other connector with its text).

## Business processes in BPMN

**BPMN** (Business Process Model and Notation) is the standard way to draw how a business works: who does what, in which order, and what they send to each other. It has more symbols than a flowchart, and stricter rules. Write `diagram bpmn` on the first line. It goes right by default.

<!-- file: examples/order-process.wombat -->
<!-- picture: bpmn-order -->
```wombat
diagram bpmn "An order"
# A shop and its customer in BPMN: two lanes in the pool Shop, the customer drawn closed.
# Run: wombat examples/order-process.wombat

pool Shop {
  lane Sales {
    start received "Order received" message
    data order "Order"
    task check "Check stock" user
    gateway inStock "In stock?"
    task reject "Send rejection" send
    end rejected "Rejected"
  }
  lane Warehouse {
    task pack "Pack the goods" manual
    event late "48 hours" timer on=pack
    task ship "Ship" service
    end shipped "Shipped"
  }
}
pool Customer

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

![The pool Shop has two lanes, Sales and Warehouse. The order arrives from the pool Customer as a message; Sales checks the stock and asks "In stock?"; yes goes to Warehouse, which packs and ships; no sends a rejection back to the customer. A timer of 48 hours on the border of "Pack the goods" also leads to the rejection](img/bpmn-order.svg)

The parts:

- **Events** are circles. `start` (a thin circle) is where the process begins, `end` (a thick circle) where a path stops, and `event` (a double circle) something that happens in the middle. A word after the text says what the event waits for: `message`, `timer`, `signal`, `conditional`; an end can also be `error` or `terminate` (everything stops). `event … throw` sends instead of waiting (its sign is filled).
- **Tasks** are rounded boxes: `task check "Check stock" user`. The kinds draw a small sign at the top left: `user`, `service`, `manual`, `script`, `send`, `receive`, `rule`. `loop` repeats the task, `multi` runs it many times at once, `multi sequential` many times one after another.
- A **sub-process** (`subprocess`) is a task made of other steps, drawn closed with a `+`; with a block, it is drawn open, its steps inside (below). A **call** (`call`) runs a process written somewhere else (a thick border).
- **Gateways** are diamonds where the path splits or joins: `gateway ok "In stock?"` is exclusive (one way out is taken), and `parallel`, `inclusive`, `event-based` and `complex` are the others.
- **Data:** `data order "Order"` (a page; `collection`, `input`, `output`) and `store stock "Stock"` (a cylinder, data that lasts).
- **Pools and lanes:** a `pool` is a participant (a company, a customer), with its own process. Its `lane`s split it by who does each step. A pool with nothing inside is drawn closed, as a band: a "black box" whose inside we do not show.
- **A boundary event** sits on the border of a task: `event late "48 hours" timer on=pack`. When it happens, the path leaves the task by the event's own line. `interrupting=no` draws it dashed: the task goes on.

The lines:

| Line | What it is |
|---|---|
| `a -> b` | a **sequence flow**: b comes after a, in the same pool |
| `a -> b : yes` | with a name, as the answer of a gateway |
| `a -> b [amount > 100]` | with a condition; from a task, a small diamond at the start |
| `a -> b default` | the **default** way, taken when no other one holds (a slash at the start) |
| `a ..> b` | a **message** from one pool to another (a small circle at the start, an open arrow at the end), or **data** in or out of a task |

<!-- picture: bpmn-claim -->
```wombat
diagram bpmn "An insurance claim"

start filed "Claim filed"
task review "Review the claim" user
gateway amount "Amount?"
task auto "Pay at once" service
subprocess assess "Assess the damage" loop
call bill "Billing"
gateway split parallel
task inform "Tell the customer" send
task archive "Archive" script multi
gateway join parallel
gateway wait event-based
event answer "Answer" message
event noAnswer "7 days" timer
end closed "Closed"
end dropped "Dropped" terminate
store claims "Claims"

group pay "Payment" {
  task approve "Approve" rule
}

filed -> review -> amount
amount -> auto [amount < 500]
amount -> assess default
assess -> approve -> bill -> split
auto -> split
split -> inform -> join
split -> archive -> join
join -> wait
wait -> answer -> closed
wait -> noAnswer -> dropped
review ..> claims
note "The customer has 7 days to answer." on wait
```

![A claim is reviewed (saved in the store Claims) and the gateway "Amount?" sends it to "Pay at once" when the amount is under 500, or by default to "Assess the damage", "Approve" in the group Payment and the call Billing. A parallel gateway tells the customer and archives at the same time; an event-based gateway then waits for an answer or 7 days](img/bpmn-claim.svg)

### A sub-process drawn open

A `subprocess` with a block shows its steps inside a large rounded box. Its flow begins at its own `start` (with no sign: the line into the sub-process starts it) and ends at its own `end`. The lines from outside go to its border, and leave from it.

<!-- picture: bpmn-open -->
```wombat
diagram bpmn "Payment"

start received "Order"
subprocess pay "Payment" transaction {
  start
  task card "Charge the card" service
  end paid "Paid"
  start -> card -> paid
}
event late "2 days" timer on=pay
task ship "Ship"
task cancel "Cancel"
end done "Done"
end lost "Cancelled"
subprocess help "Help the customer" event {
  start asked "Question" message
  task answer "Answer"
  end answered "Answered"
  asked -> answer -> answered
}

received -> pay -> ship -> done
late -> cancel -> lost
```

![The order goes into the open sub-process Payment, drawn with a double line (a transaction): inside, its own start, "Charge the card" and the end Paid. From its border the flow goes on to Ship; a timer of 2 days on its border leads to Cancel. Below, the event sub-process "Help the customer", dotted, starts when a question comes](img/bpmn-open.svg)

- `start` and `end` with no name, inside the block, are the sub-process's own.
- `transaction` draws a double line: the steps succeed or are undone together.
- `event` makes an **event sub-process**, dotted: no line goes in or out; it runs when its start event happens (its start has a sign: `message`, `timer`…).
- A boundary event with `on=pay` sits on the border of the open sub-process.

### Colors

With `colors=bizagi` on the first line, each kind of element gets its own color, as Bizagi draws BPMN: a green start, a red end, beige events in the middle, blue tasks and sub-processes, yellow gateways, and grey pools, lanes, data and lines. A reader finds the starts, the ends and the decisions at a glance.

<!-- picture: bpmn-colors-claim -->
```wombat
diagram bpmn "An insurance claim" colors=bizagi

start filed "Claim filed"
task review "Review the claim" user
gateway amount "Amount?"
task auto "Pay at once" service
subprocess assess "Assess the damage" loop
call bill "Billing"
gateway split parallel
task inform "Tell the customer" send
task archive "Archive" script multi
gateway join parallel
gateway wait event-based
event answer "Answer" message
event noAnswer "7 days" timer
end closed "Closed"
end dropped "Dropped" terminate
store claims "Claims"

group pay "Payment" {
  task approve "Approve" rule
}

filed -> review -> amount
amount -> auto [amount < 500]
amount -> assess default
assess -> approve -> bill -> split
auto -> split
split -> inform -> join
split -> archive -> join
join -> wait
wait -> answer -> closed
wait -> noAnswer -> dropped
review ..> claims
note "The customer has 7 days to answer." on wait
```

![The insurance claim in color: the start is a green circle, the tasks are blue rounded boxes, the gateways are yellow diamonds with an olive mark, the events in the middle are beige, the ends are red, and the lines and the store are grey](img/bpmn-colors-claim.svg)

The colors written on an element win over the palette: `task ship "Ship" service fill=#fff4d6 stroke=#c77700` keeps its own. Without `colors=`, the diagram stays black and white (`colors=none`).

## What Wombat checks in BPMN

- A sequence flow (`->`) stays in its pool; between pools, the flow is a message (`..>`). A message goes from one pool to another, never inside one.
- Nothing goes into a start event, nothing leaves an end event, and nothing goes into a boundary event, which needs a way out.
- A boundary event is on a task, a sub-process or a call.
- After an event-based gateway come the events it waits for, or `receive` tasks.
- Data is joined with `..>` to a task or an event. A default way has no condition, and a step has one default way at most.
- Once there is a pool, every step is in one.
- A sequence flow does not cross the border of a sub-process drawn open: it goes to the sub-process, and inside, the flow begins at its start. A sub-process drawn open has a start inside, with no sign; an event sub-process has a start with a sign, and no line in or out.
- Warnings:
  - a gateway with one way in and one way out (it does nothing);
  - a way out of an exclusive or inclusive gateway that does not say when it is taken;
  - a step that no start event reaches;
  - a pool with a process and no end event.

## Not drawn yet

In a flowchart: a flowchart written like code (`if`, `else` and `while` blocks that become the shapes by themselves). In BPMN: the cancel and compensation of a transaction, conversations and choreographies, and the names of pools turned sideways (Wombat writes them across, in a strip at the left).

## Next

The [reference](reference.md) has every statement, option and command on one page.
