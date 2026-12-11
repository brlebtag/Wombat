<!-- diagram: bpmn -->
# BPMN

**BPMN** (Business Process Model and Notation) is the standard way to draw **how a business works**: who does what, in which order, and what they send to each other. It has more symbols than a flowchart, and stricter rules. Wombat draws BPMN 2.0, left to right by default, and checks its rules.

## At a glance

<!-- file: examples/order-process.wombat -->
<!-- picture: process/bpmn-glance -->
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

![The pool Shop has two lanes, Sales and Warehouse. The order arrives from the pool Customer as a message; Sales checks the stock and asks "In stock?"; yes goes to Warehouse, which packs and ships; no sends a rejection back to the customer. A timer of 48 hours on the border of "Pack the goods" also leads to the rejection](../img/process/bpmn-glance.svg)

## Your first one

<!-- picture: process/bpmn-first -->
```wombat
diagram bpmn "Leave request"
start asked "Request sent"
task review "Review the request"
gateway ok "Approved?"
task book "Book the days"
task tell "Tell the employee"
end done "Done"
asked -> review -> ok
ok -> book : yes
ok -> tell : no
book -> tell -> done
```

![A thin circle, the rounded box Review the request, a diamond Approved?, Book the days for yes, Tell the employee, and a thick circle](../img/process/bpmn-first.svg)

- `start` is a **thin circle**: where the process begins. `end` is a **thick circle**: where a path stops.
- `task review "…"` is a **rounded box**: one piece of work.
- `gateway ok "Approved?"` is a **diamond** where the path splits: one way out is taken, named after ` : `.
- `->` is a **sequence flow**: the order of the steps.

## Events

<!-- picture: process/bpmn-events -->
```wombat
diagram bpmn "Events" direction=down
start s1 "Start" 
start s2 "Message" message
start s3 "Timer" timer
start s4 "Signal" signal
start s5 "Condition" conditional
event e1 "Wait for a message" message
event e2 "Send a message" message throw
event e3 "Wait 2 days" timer
end x1 "End"
end x2 "Error" error
end x3 "Terminate" terminate
end x4 "Send a message" message
s1 -> e1 -> x1
s2 -> e2 -> x2
s3 -> e3 -> x3
s4 -> x4
s5 -> x4
```

![Starts as thin circles, with no sign, an envelope, a clock, a triangle and a page; events in the middle as double circles, the one that sends with a filled envelope; ends as thick circles, plain, with a lightning, filled black, and with a filled envelope](../img/process/bpmn-events.svg)

| Written | Drawn |
|---|---|
| `start` | a thin circle: where the process begins |
| `event` | a double circle: something that happens in the middle |
| `end` | a thick circle: where a path stops |

A word after the text says what the event **waits for**: `message`, `timer`, `signal`, `conditional`. An end can also be `error` or `terminate` (everything stops, a filled circle). `throw` makes an event **send** instead of waiting: its sign is filled. An end with a sign always sends.

## Tasks

<!-- picture: process/bpmn-tasks -->
```wombat
diagram bpmn "Tasks"
start
task a "Plain"
task b "User" user
task c "Service" service
task d "Manual" manual
task e "Script" script
task f "Send" send
task g "Receive" receive
task h "Rule" rule
end
start -> a -> b -> c -> d -> e -> f -> g -> h -> end
```

![Eight rounded boxes in a row, each with a small sign at its top left: none, a person, gears, a hand, a page with lines, a filled envelope, an empty envelope, a table](../img/process/bpmn-tasks.svg)

| Written | Done by |
|---|---|
| `task t "…"` | not said |
| `user` | a person, with a program |
| `service` | a program alone |
| `manual` | a person, without a program |
| `script` | a script that the engine runs |
| `send`, `receive` | sending or waiting for a message |
| `rule` | a business rule engine |

## Repeats

<!-- picture: process/bpmn-repeats -->
```wombat
diagram bpmn "Repeats"
start
task a "Call until answered" loop
task b "Mail every customer" multi
task c "Sign each page" multi sequential
end
start -> a -> b -> c -> end
```

![Three tasks with a mark at the bottom: a round arrow, three vertical bars, three horizontal bars](../img/process/bpmn-repeats.svg)

- `loop`: the task repeats while a condition holds (a round arrow).
- `multi`: many copies at once (three vertical bars).
- `multi sequential`: many copies, one after another (three horizontal bars).

## Sub-processes and calls

<!-- picture: process/bpmn-subprocess -->
```wombat
diagram bpmn "Sub-processes"
start
subprocess check "Check the order"
call bill "Billing"
end
start -> check -> bill -> end
```

![Check the order with a small plus at the bottom, and Billing with a thick border](../img/process/bpmn-subprocess.svg)

- `subprocess` is a task made of other steps, drawn **closed** with a `+`.
- `call` runs a process written somewhere else: a **thick border**.

## A sub-process drawn open

<!-- picture: process/bpmn-open -->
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

![The order goes into the open sub-process Payment, drawn with a double line (a transaction): inside, its own start, "Charge the card" and the end Paid. From its border the flow goes on to Ship; a timer of 2 days on its border leads to Cancel. Below, the event sub-process "Help the customer", dotted, starts when a question comes](../img/process/bpmn-open.svg)

- A `subprocess` with a block shows its steps inside a large rounded box. Its flow begins at its own `start` (no name, no sign: the line into the sub-process starts it) and ends at its own `end`. The lines from outside go to its border, and leave from it.
- `transaction` draws a **double line**: the steps succeed or are undone together.
- `event` makes an **event sub-process**, dotted: no line goes in or out; it runs when its start event happens (its start has a sign).

## Gateways

<!-- picture: process/bpmn-gateways -->
```wombat
diagram bpmn "Gateways"
start
gateway x "Card?"
task card "Charge the card"
task cash "Take cash"
gateway m1
gateway p parallel
task mail "Mail"
task sms "SMS"
gateway p2 parallel
gateway i inclusive
task gift "Wrap"
task note1 "Add a card"
gateway i2 inclusive
end
start -> x
x -> card : yes
x -> cash : no
card -> m1
cash -> m1
m1 -> p
p -> mail -> p2
p -> sms -> p2
p2 -> i
i -> gift [gift]
i -> note1 [message]
gift -> i2
note1 -> i2
i2 -> end
```

![An exclusive gateway (an empty diamond) with yes and no; a parallel gateway (a plus) that starts Mail and SMS at the same time; an inclusive gateway (a circle) whose ways are taken when their conditions hold](../img/process/bpmn-gateways.svg)

| Written | Drawn | Means |
|---|---|---|
| `gateway g "Q?"` | an empty diamond | **exclusive**: one way out is taken |
| `gateway g parallel` | a plus | all ways at once; as a join, waits for all |
| `gateway g inclusive` | a circle | each way whose condition holds |
| `gateway g event-based` | a pentagon in a circle | the first event that happens decides |
| `gateway g complex` | an asterisk | a rule of its own |

The same gateway kind usually closes what it opened: a parallel split, then a parallel join.

## Waiting for the first event

<!-- picture: process/bpmn-event-based -->
```wombat
diagram bpmn "Answer or timeout"
start
task ask "Ask the customer" send
gateway wait event-based
event answer "Answer" message
event timeout "7 days" timer
task go "Go on"
end dropped "Dropped"
end
start -> ask -> wait
wait -> answer -> go -> end
wait -> timeout -> dropped
```

![After Ask the customer, an event-based gateway leads to a message event Answer and a timer event 7 days; the first that happens decides the way](../img/process/bpmn-event-based.svg)

After an **event-based** gateway come the events it waits for (or `receive` tasks): the first one that happens wins.

## Conditions and the default way

<!-- picture: process/bpmn-conditions -->
```wombat
diagram bpmn "Conditions"
start
task review "Review the claim"
task auto "Pay at once"
task assess "Assess the damage"
end
start -> review
review -> auto [amount < 500]
review -> assess default
auto -> end
assess -> end
```

![From Review the claim, one flow with a small diamond at its start and the condition amount < 500, and one with a slash at its start, the default way](../img/process/bpmn-conditions.svg)

| Line | What it is |
|---|---|
| `a -> b` | a sequence flow |
| `a -> b : yes` | with a name, as the answer of a gateway |
| `a -> b [amount < 500]` | with a condition; from a task, a small diamond at its start |
| `a -> b default` | the **default** way, taken when no other one holds: a slash at its start |

## Boundary events

<!-- picture: process/bpmn-boundary -->
```wombat
diagram bpmn "A timer that stops the task"
start
task pack "Pack the goods"
event late "48 hours" timer on=pack
task ship "Ship"
task cancel "Cancel"
end
end cancelled "Cancelled"
start -> pack -> ship -> end
late -> cancel -> cancelled
```

![The task Pack the goods with a timer on its border, 48 hours, leading to Cancel](../img/process/bpmn-boundary.svg)

A **boundary event** sits on the border of a task, a sub-process or a call: `event late "48 hours" timer on=pack`. When it happens, the task stops, and the path leaves by the event's own line.

<!-- picture: process/bpmn-boundary-on -->
```wombat
diagram bpmn "A timer that does not stop the task"
start
task pack "Pack the goods"
event remind "24 hours" timer on=pack interrupting=no
task ship "Ship"
task mail "Remind the warehouse"
end
end reminded "Reminded"
start -> pack -> ship -> end
remind -> mail -> reminded
```

![The same task with a dashed timer, 24 hours, leading to Remind the warehouse while the packing goes on](../img/process/bpmn-boundary-on.svg)

`interrupting=no` draws it **dashed**: the task goes on, and the event's path runs beside it.

## Data

<!-- picture: process/bpmn-data -->
```wombat
diagram bpmn "Data"
start
data order "Order"
data items "Items" collection
data form "Form" input
data receipt "Receipt" output
store db "Orders"
task check "Check the order"
end
start -> check -> end
order ..> check
items ..> check
form ..> check
check ..> receipt
check ..> db
```

![The task Check the order with dotted lines from four pages (Order, Items with three bars, Form with an arrow, Receipt with a filled arrow) and to the cylinder Orders](../img/process/bpmn-data.svg)

- `data order "Order"` is a page: data the process uses. `collection` (three bars), `input` (an arrow), `output` (a filled arrow).
- `store db "Orders"` is a cylinder: data that lasts after the process.
- Data is joined to a task or an event with a **dotted line**, `..>`.

## Pools, lanes and messages

<!-- picture: process/bpmn-pools -->
```wombat
diagram bpmn "Two companies"
pool Shop {
  lane Sales {
    start got "Order" message
    task confirm "Confirm"
  }
  lane Warehouse {
    task ship "Ship"
    end sent "Sent"
  }
}
pool Carrier {
  start pick "Pickup" message
  task deliver "Deliver"
  end delivered "Delivered"
}
pool Customer
got -> confirm -> ship -> sent
pick -> deliver -> delivered
Customer ..> got : order
ship ..> pick : pickup
deliver ..> Customer : parcel
```

![The pool Shop with the lanes Sales and Warehouse, the pool Carrier with its own process, and the closed pool Customer as a band; dashed messages go between the pools](../img/process/bpmn-pools.svg)

- A `pool` is a **participant** (a company, a customer) with its own process. Its `lane`s split it by who does each step.
- A pool with nothing inside is drawn **closed**, as a band: a "black box" whose inside we do not show.
- Between pools, the flow is a **message**: `a ..> b`, dashed, with a small circle at its start and an open arrow at its end.
- Once there is a pool, every step is in one.

## Groups, notes, styles and hints

<!-- picture: process/bpmn-hints -->
```wombat
diagram bpmn "Hints"
style slow fill=#fde2e1
start
task a "Receive"
task b "Check" style=slow
task c "Log"
task d "Answer"
end
start -> a
a -> b
a -> c
b -> d
c -> d
d -> end
group checks "Checks" {
  task e "Audit"
}
d -> e
rank same b c
place c below b
align a b d
note "Takes a day." on b
```

![Receive, Check in light red with a note, Log below it, Answer, and the task Audit inside a dashed group Checks](../img/process/bpmn-hints.svg)

A **group** is a dashed rounded frame that only marks some steps; it changes nothing in the flow.

## Colors

<!-- picture: process/bpmn-colors -->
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

![The insurance claim in color: the start is a green circle, the tasks are blue rounded boxes, the gateways are yellow diamonds with an olive mark, the events in the middle are beige, the ends are red, and the lines and the store are grey](../img/process/bpmn-colors.svg)

With `colors=bizagi` on the first line, each kind of element gets its own color, as Bizagi draws BPMN: a green start, a red end, beige events in the middle, blue tasks and sub-processes, yellow gateways, and grey pools, lanes, data and lines. The colors written on an element win over the palette. Without `colors=`, the diagram stays black and white (`colors=none`).

## Everything on one table

| Written | What it is |
|---|---|
| `start s "…" message`, `event e "…" timer throw`, `end x "…" error` | events and their kinds |
| `task t "…" user`, `loop`, `multi`, `multi sequential` | tasks, their kinds and repeats |
| `subprocess p "…"`, `subprocess p "…" transaction { … }`, `subprocess p "…" event { … }`, `call c "…"` | sub-processes and calls |
| `gateway g`, `parallel`, `inclusive`, `event-based`, `complex` | gateways |
| `event e "…" timer on=t interrupting=no` | a boundary event |
| `data d "…" collection`, `input`, `output`, `store s "…"` | data |
| `pool P { lane L { … } }`, `pool P` | pools, lanes, a closed pool |
| `a -> b : name`, `[condition]`, `default` | sequence flows |
| `a ..> b` | messages, and data in or out |
| `group`, `note`, `style`, `rank`, `place`, `align`, `colors=bizagi` | the rest |

## What Wombat checks

<!-- expect: error: a sequence flow stays in its pool -->
<!-- expect: warning: no start event reaches e -->
<!-- expect: warning: the pool A has a process and no end event -->
```wombat
diagram bpmn
pool A {
  start s
  task t "T"
}
pool B {
  end e
}
s -> t -> e
```

```text
error: a sequence flow stays in its pool, and t (A) and e (B) are in two pools. Between pools, send a message: t ..> e
```

<!-- expect: error: s and t are both in the pool A -->
```wombat
diagram bpmn
pool A {
  start s
  task t "T"
  end e
}
s -> t -> e
s ..> t
```

```text
error: s and t are both in the pool A: inside a pool, the flow is a sequence flow, s -> t. A message (..>) goes to another pool.
```

<!-- expect: error: a boundary event sits on the border of a task -->
```wombat
diagram bpmn
start s
task t "T"
end e
s -> t -> e
event x "X" timer on=s
```

```text
error: a boundary event sits on the border of a task, a sub-process or a call, and s is a start.
```

<!-- expect: warning: a way out of the exclusive gateway g says when it is taken -->
```wombat
diagram bpmn
start s
gateway g
task a "A"
task b "B"
end e
s -> g
g -> a
g -> b : yes
a -> e
b -> e
```

```text
warning: a way out of the exclusive gateway g says when it is taken: a name (g -> a : yes), a condition ([amount > 100]) or default.
```

And also:

- nothing goes into a start event, nothing leaves an end event, and nothing goes into a boundary event, which needs a way out;
- after an event-based gateway come events or `receive` tasks;
- data is joined with `..>` to a task or an event; a default way has no condition, and a step has one default way at most;
- once there is a pool, every step is in one;
- a sequence flow does not cross the border of an open sub-process; an open sub-process has a start inside with no sign; an event sub-process has a start with a sign, and no line in or out;
- warnings: a gateway with one way in and one way out, a step that no start reaches, a pool with a process and no end event.

## Not drawn yet

The cancel and compensation of a transaction, conversations and choreographies, and the names of pools turned sideways (Wombat writes them across, in a strip at the left).
