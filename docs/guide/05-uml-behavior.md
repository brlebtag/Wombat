# UML: what a system does

The [previous chapter](04-uml-structure.md) drew what a system is made of. This one draws what it does, with three UML diagrams:

| First line | Shows |
|---|---|
| `diagram uml usecase` | who uses the system (the actors) and for what (the use cases) |
| `diagram uml activity` | the steps of a job, in order, with the choices and what runs at the same time |
| `diagram uml state` | the states of one thing, and the events that move it from one state to the next |

What the structure diagrams have is here too: every name is declared, `<<keyword>>` adds a stereotype, `frame=on` draws the UML frame, and `note`, `style`, `rank same`, `place` and `align` work as in [free diagrams](free/README.md).

## Use case diagrams

<!-- file: examples/shop-usecases.wombat -->
<!-- picture: uml-usecase -->
```wombat
diagram uml usecase "Online shop"

actor Customer
actor Clerk
actor Bank <<system>>

subject Shop {
  usecase browse "Browse catalog"
  usecase checkout "Check out" {
    point payment "after the cart is confirmed"
  }
  usecase pay "Pay by card"
  usecase coupon "Apply coupon"
}

Customer -- browse
Customer "1" -- "0..*" checkout
checkout ..> pay <<include>>
coupon ..> checkout <<extend>> at=payment if="the cart has a coupon"
pay -- Bank
Clerk --|> Customer
```

![The subject Shop with the use cases Browse catalog, Check out, Apply coupon and Pay by card; the actor Customer (and Clerk under it) on the left, the system Bank on the right; Apply coupon extends Check out, with its condition in a note](img/uml-usecase.svg)

- **`actor`** is a stick figure (`icon=off` draws a box with «actor» instead). An actor is a person or another system that uses this one.
- **`usecase`** is an ellipse: something an actor does with the system. Its block lists its **extension points**: `point payment "after the cart is confirmed"`.
- **`subject`** is the system: a rectangle around its use cases. Actors stay outside it. A subject can hold another subject, a part of the system: `subject shop { subject pay "Payments" { … } }`.

**The lines:**

| Written | Means |
|---|---|
| `Customer -- browse` | the actor takes part in the use case (multiplicities at the ends: `"1" -- "0..*"`) |
| `checkout ..> pay <<include>>` | checking out always includes paying |
| `coupon ..> checkout <<extend>>` | applying a coupon sometimes extends checking out; `at=` names the extension point, `if=` the condition (drawn in a note on the line) |
| `Clerk --|> Customer` | a clerk is a kind of customer (between two actors, or two use cases) |

**What Wombat checks:** an association joins an actor and a use case; `<<include>>` and `<<extend>>` join two use cases, with a dashed arrow; `at=` names a point of the extended use case; a generalization joins two actors or two use cases; actors are not inside the subject.

**The layout** goes across: the actors that start the use cases on the left, the systems they use on the right.

## Activity diagrams

<!-- file: examples/shop-activity.wombat -->
<!-- picture: uml-activity -->
```wombat
diagram uml activity "Order fulfilment"

partition Customer {
  initial start
  action place "Place order"
  final done
}
partition Shop {
  action check "Check stock"
  decision stock
  action ship "Ship"
  action notify "Notify the delay"
  merge after
  object order "Order [paid]"
}
partition Bank {
  action charge "Charge card"
}

start -> place -> check -> stock
stock -> charge [in stock]
stock -> notify [else]
charge -> order -> ship -> after
notify -> after
after -> done
```

![Three swimlanes, Customer, Shop and Bank: Place order, Check stock, a decision that goes to Charge card when in stock and to Notify the delay otherwise, the object Order (paid), Ship, a merge and the end](img/uml-activity.svg)

**The nodes:**

| Written | Drawn | What it is |
|---|---|---|
| `initial` | a black dot | where the activity starts |
| `final` | a dot in a ring | where the whole activity ends |
| `flowfinal` | a circle with an X | where one flow ends (the others go on) |
| `action place "Place order"` | a rounded box | one step; `call` instead of `action` adds the rake (the step is a whole activity) |
| `object order "Order [paid]"` | a box | a thing the steps pass along, in a state |
| `decision d`, `merge m` | a diamond | a choice between flows, and the place where they meet again |
| `fork f`, `join j` | a thick bar | flows that start at the same time, and the place that waits for all of them |
| `send s "Tea ready"` | a pentagon that points out | sends a signal |
| `accept a "Tea ordered"` | a box with a notch | waits for a signal |
| `wait w "3 minutes"` | an hourglass | waits for a time |

An action can have **pins**, small squares for what goes in and what comes out: `action boil "Boil water" out=water` and `call brew "Brew tea" in=water`. The flows into an action with `in=` end at its pin; the flows out of an action with `out=` start at its pin.

**Several pins on one side:** `in=order,card`. A flow names the pin it goes to after a dot, `card -> pay.card` (or leaves from, `pay.receipt -> …`); a flow that names no pin uses the first one.

<!-- picture: uml-activity-pins -->
```wombat
diagram uml activity "Pay"
initial
action order "Take the order" out=order
action card "Read the card" out=card
action pay "Pay" in=order,card out=receipt
action mail "Send the receipt" in=receipt
final
initial -> order
initial -> card
order -> pay.order
card -> pay.card
pay -> mail -> final
```

![Two actions, "Take the order" and "Read the card", each with an output pin; their flows go to the two input pins order and card on the top of "Pay", whose output pin receipt goes to "Send the receipt"](img/uml-activity-pins.svg)

**The lines** are arrows, `->`. A **guard** goes after the target, in brackets: `stock -> charge [in stock]`. `[else]` is the flow taken when no other guard is true. `weight=3` says how many tokens the flow takes at once.

**Partitions** are lanes: `partition Bank { … }`. They run the whole height of the picture (rows, with `direction=right`), side by side, in the order of the code. When there are partitions, every node is in one.

A partition can hold partitions: `partition Shop { partition Sales { … } partition Stock { … } }`. Its name goes across the top of its partitions (at the left, with `direction=right`), and its nodes go in them, not beside them.

**What Wombat checks:** nothing comes into an initial node and nothing leaves a final node; every flow out of a decision has a guard, and only one is `[else]`; a decision has one flow in and a merge one flow out; a fork has one flow in and a join one flow out.

## State machine diagrams

<!-- file: examples/order-states.wombat -->
<!-- picture: uml-state -->
```wombat
diagram uml state "Order"

initial -> Open
state Open {
  entry / reserveStock()
  exit / log()
}
state Paid
state Shipping {
  initial -> Packing
  state Packing { do / pack() }
  state InTransit
  Packing -> InTransit : handedOver
}
state Cancelled
final

Open -> Paid : pay(amount) [amount = total] / sendReceipt()
Open -> Cancelled : cancel
Paid -> Shipping
Shipping -> final : delivered
```

![The states of an order: Open (with entry and exit), Paid, Cancelled, and the composite state Shipping with Packing and InTransit inside; the transitions have their events, guards and effects](img/uml-state.svg)

**A state** is a rounded box. Its block holds its **internal activities**, one per line, with a `/`: `entry / reserveStock()` (when it comes into the state), `do / pack()` (while it is in the state), `exit / log()` (when it leaves), or an event that is handled inside (`refresh / reload()`). On one line: `state Packing { do / pack() }`, several separated by `;`.

**A composite state** has other states in its block. A line to it goes to its initial state; a line from it leaves when it is done. **Regions** split it into parts that run at the same time, drawn with a dashed line between them:

```
state Active {
  region music {
    initial -> Playing
    state Playing
  }
  region volume {
    initial -> Normal
    state Normal
  }
}
```

**A line between a composite state and a state inside it** goes from its border: `Active -> Fetching : retry` starts at the top border of Active (a transition that leaves the state and comes back in), and `Saving -> Active : done` ends at its bottom border.

**Entry and exit points** go in the block of their state, and are drawn on its border: `entrypoint resume` on the top border (where the lines come in), `exitpoint failed`, a circle with an X, on the bottom border. A line from outside goes to the entry point, and the entry point goes on to a state inside: `Idle -> resume`, `resume -> Saving`.

**A transition** is an arrow, with UML's `trigger [guard] / effect` after ` : `: `Open -> Paid : pay(amount) [amount = total] / sendReceipt()`. A transition from a state to itself is a small loop.

**The pseudostates:**

| Written | Drawn |
|---|---|
| `initial`, `final`, `terminate` | a black dot, a dot in a ring, an X |
| `history`, `deephistory` | a circle with H, H* |
| `choice c` | a diamond |
| `junction j` | a small black dot |
| `fork f`, `join j` | a thick bar |
| `entrypoint e`, `exitpoint x` | a small circle on the border of its state (with an X for the exit) |

`initial`, `final`, `terminate`, `history` and `deephistory` need no name: in a line, `initial` is the initial state of the block the line is written in. The others need a name, for the lines to use.

**A submachine** is a state that runs another machine: `state Pay : PaymentMachine`.

**What Wombat checks:** nothing comes into an initial state, and the line out of it has no trigger and no guard; nothing leaves a final state or a terminate; the lines out of a fork and into a join have no trigger and no guard; a guard is closed with `]`; a block has one initial state and one history of each kind; in a state with regions, every state is in a region.


Next: [UML: who talks to whom](06-uml-interactions.md), the sequence and communication diagrams.
