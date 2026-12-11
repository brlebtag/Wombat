<!-- diagram: uml activity -->
# Activity diagrams

An activity diagram shows **the steps of a job**, in order: where it starts, the choices on the way, the steps that run at the same time, and who does each step. It is UML's flowchart, for a business process as well as for an algorithm.

## At a glance

<!-- file: examples/shop-activity.wombat -->
<!-- picture: uml/activity-glance -->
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

![Three swimlanes, Customer, Shop and Bank: Place order, Check stock, a decision that goes to Charge card when in stock and to Notify the delay otherwise, the object Order (paid), Ship, a merge and the end](../img/uml/activity-glance.svg)

## Your first one

<!-- picture: uml/activity-first -->
```wombat
diagram uml activity "Make tea"
initial
action boil "Boil water"
action brew "Brew tea"
final
initial -> boil -> brew -> final
```

![A black dot, then two rounded boxes, Boil water and Brew tea, then a dot in a ring, joined by arrows](../img/uml/activity-first.svg)

- `initial` is a **black dot**: where the activity starts.
- `action boil "Boil water"` is a **rounded box**: one step.
- `final` is a **dot in a ring**: where the activity ends.
- `->` is a **flow**: the order of the steps. `initial` and `final` need no name: a line can use the words themselves.

## Decisions and merges

<!-- picture: uml/activity-decision -->
```wombat
diagram uml activity "Login"
initial
action enter "Enter the password"
decision ok
action open "Open the account"
action warn "Show an error"
merge m
final
initial -> enter -> ok
ok -> open [right]
ok -> warn [else]
open -> m
warn -> m
m -> final
```

![After Enter the password, a diamond with two flows, right to Open the account and else to Show an error; they meet at a second diamond before the end](../img/uml/activity-decision.svg)

- `decision ok` is a **diamond** where the flow takes one of several ways. Each way has a **guard** in brackets after its target: `ok -> open [right]`. `[else]` is the way taken when no other guard is true.
- `merge m` is a diamond where the ways meet again.

## Loops

<!-- picture: uml/activity-loop -->
```wombat
diagram uml activity "Retry"
initial
action post "Send the message"
decision sent
action wait1 "Wait a little"
final
initial -> post -> sent
sent -> final [delivered]
sent -> wait1 [else]
wait1 -> post
```

![Send the message, then a decision: delivered goes to the end, else goes to Wait a little, which flows back up to Send the message](../img/uml/activity-loop.svg)

A loop is a flow back to an earlier step. Wombat draws it going around the side.

## Fork and join: at the same time

<!-- picture: uml/activity-fork -->
```wombat
diagram uml activity "Breakfast"
initial
fork f
action coffee "Make coffee"
action toast "Make toast"
join j
action eat "Eat"
final
initial -> f
f -> coffee
f -> toast
coffee -> j
toast -> j
j -> eat -> final
```

![A thick bar splits the flow into Make coffee and Make toast, side by side; a second thick bar waits for both before Eat](../img/uml/activity-fork.svg)

- `fork f` is a **thick bar** that starts several flows at the same time.
- `join j` is a thick bar that **waits for all** of them before it goes on.

## Two kinds of end

<!-- picture: uml/activity-ends -->
```wombat
diagram uml activity "Ends"
initial
fork f
action log "Write the log"
action reply "Send the reply"
flowfinal stopLog
final
initial -> f
f -> log -> stopLog
f -> reply -> final
```

![After a fork, Write the log ends at a circle with an X, and Send the reply ends at a dot in a ring](../img/uml/activity-ends.svg)

- `final` (a dot in a ring) ends the **whole activity**, all flows.
- `flowfinal` (a circle with an X) ends **only its flow**; the others go on.

## Signals and time

<!-- picture: uml/activity-signals -->
```wombat
diagram uml activity "Tea shop"
accept order "Tea ordered"
action brew "Brew tea"
wait steep "3 minutes"
send ready "Tea ready"
final
order -> brew -> steep -> ready -> final
```

![A box with a notch, Tea ordered; then Brew tea; an hourglass, 3 minutes; a pentagon that points out, Tea ready; and the end](../img/uml/activity-signals.svg)

| Written | Drawn | What it does |
|---|---|---|
| `accept a "Tea ordered"` | a box with a notch | waits for a signal; an activity can start there, without `initial` |
| `wait w "3 minutes"` | an hourglass | waits for a time |
| `send s "Tea ready"` | a pentagon that points out | sends a signal |

## Calling another activity

<!-- picture: uml/activity-call -->
```wombat
diagram uml activity "Checkout"
initial
action cart "Review the cart"
call pay "Pay"
final
initial -> cart -> pay -> final
```

![Review the cart, then Pay with a small rake (a fork icon) at its bottom right, then the end](../img/uml/activity-call.svg)

`call pay "Pay"` is a step that is a whole activity of its own: it has a small **rake** in its corner.

## Objects

<!-- picture: uml/activity-objects -->
```wombat
diagram uml activity "Orders"
initial
action take "Take the order"
object order "Order [new]"
action pack "Pack"
final
initial -> take -> order -> pack -> final
```

![Take the order flows into a plain box Order with new in brackets, which flows into Pack](../img/uml/activity-objects.svg)

`object order "Order [new]"` is a **thing** that the steps pass along: a plain box, with its state in brackets.

## Pins

<!-- picture: uml/activity-pins -->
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

![Two actions, "Take the order" and "Read the card", each with an output pin; their flows go to the two input pins order and card on the top of "Pay", whose output pin receipt goes to "Send the receipt"](../img/uml/activity-pins.svg)

- A **pin** is a small square on an action, for what goes in (`in=`) or comes out (`out=`).
- Several on one side: `in=order,card`. A flow names the pin after a dot, `card -> pay.card`; without a dot it uses the first one.

## Weights

<!-- picture: uml/activity-weight -->
```wombat
diagram uml activity "Teams"
initial
action join1 "A player joins"
action match "Start a match"
final
initial -> join1
join1 -> match weight=4
match -> final
```

![A player joins flows into Start a match, with {weight=4} on the flow](../img/uml/activity-weight.svg)

`weight=4` says how many tokens the flow takes at once: the match starts when four players have joined.

## Partitions (swimlanes)

<!-- picture: uml/activity-partitions -->
```wombat
diagram uml activity "Refund"
partition Customer {
  initial
  action ask "Ask for a refund"
  final
}
partition Shop {
  partition Support {
    action check "Check the order"
  }
  partition Finance {
    action refund "Refund"
  }
}
initial -> ask -> check -> refund -> final
```

![Lanes Customer and Shop; Shop has two lanes inside, Support and Finance, with its name across their top; the flow goes from lane to lane](../img/uml/activity-partitions.svg)

- `partition Shop { … }` is a **lane**: who does the steps inside it. The lanes run the whole height, side by side, in the order of the code (rows, with `direction=right`).
- When there are partitions, every node is in one.
- A partition can hold partitions: its name goes across the top of them.

## Notes, styles and hints

<!-- picture: uml/activity-hints -->
```wombat
diagram uml activity "Hints" frame=on
style slow fill=#fde2e1
initial
action a "Order"
action b "Pack" style=slow
action c "Print the label"
action d "Ship"
final
initial -> a
a -> b
a -> c
b -> d
c -> d
d -> final
rank same b c
place c right of b
align a b d
note "Takes a day." on b
```

![The UML frame: Order, then Pack in light red with a note and Print the label beside it, then Ship, all three of Order, Pack and Ship on one vertical line](../img/uml/activity-hints.svg)

## Everything on one table

| Written | What it is |
|---|---|
| `initial`, `final`, `flowfinal` | start, end of all, end of one flow |
| `action a "Text"`, `call c "Text"` | a step; a step that is an activity |
| `object o "Thing [state]"` | an object |
| `decision d`, `merge m` | a choice, and where the ways meet |
| `fork f`, `join j` | flows at the same time, and the wait for all |
| `send s "…"`, `accept a "…"`, `wait w "…"` | signals and time |
| `a -> b`, `d -> b [guard]`, `[else]` | flows, guards |
| `action a in=x,y out=z`, `b -> a.y` | pins |
| `a -> b weight=4` | a weight |
| `partition P { … }` | a lane (lanes nest) |

## What Wombat checks

<!-- expect: error: every line out of the decision d has a guard -->
```wombat
diagram uml activity
initial
decision d
action a
action b
initial -> d
d -> a [x]
d -> b
```

```text
error: every line out of the decision d has a guard: d -> target [condition] (or [else]).
```

<!-- expect: error: b is outside the partitions -->
```wombat
diagram uml activity
partition P {
  action a
}
action b
a -> b
```

```text
error: b is outside the partitions: put it inside one of them (P).
```

And also: nothing comes into an initial node and nothing leaves a final node; only one flow out of a decision is `[else]`; a decision has one flow in and a merge one flow out; a fork has one flow in and a join one flow out.

Next: [state machine diagrams](state.md).
