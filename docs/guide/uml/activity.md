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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VVBBboQwDLznFVbufIFDubeV9og4uIlZXEISJWYlVPXvVUJauhdbtmdGM7aM94Qb7JsDNMIPlgP0W7KUYN7dzG4jL1qpiElYOHgY9ixhowRfCoA9C6ODLJhEQdUIHqJDQ6DfawtFTSuAmT06sMGT-v4neFtCrGKNbBYyK-ihtizBrIVsyXAu57q50HnhCPq2cNTX0gfh-QD9enZZCCw5PApko3QnwFkoKYDw8UlGTo-_wceIbCf9ZPIF_fpsEouMHs5uMNlCUPUR0PXtBV3f4nR9M17rua_MkVuk6To1-yO5TJNqwK5vLotUCd31LUWD_821lrG--gc&name=uml-activity-glance)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PYuxDYAwDAR7pni5zwop6BnCQEAWTiJFBsT2yCBo7ou_m4XXxhl7VvBkcohdoIG3BEtMnRQxYe38qwVjFQX1zpMtNfqPlk5Q73y6RQrrVyPEt_R1JUS8wg0&name=uml-activity-first)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NY2xCsMwDER3f4Xwnl_I1q3QoWPIIBzVEbGlILsN_ftiN1l0x93xtDBGwwzvnABD5Q_XL_i7RhbvWLgyJtcKFSCpZOBvXepKsGMph9ri3UKBS9vodq11JwH_aLdtMQR9S_VXfaAJ-OeqB6AAmal5l8kiQXYvFkzXexjG8_UwNr5u3TTwZBzXOp9RR06UCs2u18MI2fW0u9zkj_4B&name=uml-activity-decision)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PYwxDsIwEAT7e8XJfQo-kEdAQRGlOMVLOOnsoPgIyu8jY0Kz0mpnJ6rMqyR-J2OZXDf1ncMVvu6BNKurGNVhyfxainO4IUf2JzihFJkRKGLSUoGC7Cf8EfULh7uos7CpuyHQQ7PY6eWub86ub9catXwpHiJMN6yI439p1gFWMFIrPwkd&name=uml-activity-loop)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NY1LCsMwDET3OoXQPlfIotBlDiFSq8h2LHDUQm9f_FvNiBm9eSm_K1_4uTLy6fpV_yE9auAkfDuBFnXlDGI1oUDrWMHTREJAOjiFedDK3Pj2GXVPEE0LxlUI7EhPdgLRwnlN4LajgDQZxOE7AubgtmOEMdBtbNJ47bfD_g&name=uml-activity-fork)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RYwxDsIwDEV3n8Ly3it0Y2NjYI5InFq4cZUaUG-PHFQxWU_v-2VJtacVX6tieri8xQ-kS8s7gTRxSQps_YkMoa2hWkW6d_GCvpRAOlUvmx5It9LycIMJWO3D0pLi7rZdrcKgs4_TjAwcJ9rT_J8F_KKxGU9f&name=uml-activity-ends)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=LYw7DgMhDER7TjFyT5WeImfIBRxwEkvLR-DNKrePdqEZjebzkvK7c8aeN3A0_ar9QA9hjE9t5DhGaYbak_SZX1bSWZnWgmeXA3Q_1YTJHayGYSINdEPWspsMckNKQhdOC39Zci8tvLmJ92HCfFh_H9bDB8zhHw&name=uml-activity-signals)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYvLDYMwEETvrmK0d7fgCw1E6WDkmLBiMZG1JnL3UUBc3-elfDdu6JuB2fVQH5BpKXndu0vQqq608Hd7RWZzyLMcWr7wpZxAQqYZPhyQB4eEWSvtXhHTtcV0JjHh8j8&name=uml-activity-call)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYwxDsIwEAR7v2J1vb_gL0BBF1EczgGHHRuZgyi_R5aTZqXVzuys_Gi84LtkcDT9qW2gU5ulfchpUVPOri-1wDgJ6NLTnoLaKXL19pJoo-0qpiLrlQ7vzTGBzhwTubsWzscxfBinPuy-D4P2AYP8Aw&name=uml-activity-objects)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY9dCgIxDITf9xShz9Yb2DOIeoGwjRrsz1K6wt5ekrTgWzL9JjONjK-GGfacANfOX-4HuCsebuHCnTEtItcCtUVq4B74Iehvst1B3ftFx8mt2CK4G2FUTFajZJrQhiMFuJj9pD7hGq3EW59oRk7g7lTs3nhV4ySfXDDNvuCDdfsXNNt-4IOknw3R0KEoI8V8sFAfwC7_AA&name=uml-activity-pins)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYzBCsIwEAXv-xWPvecgeDXgN-gPPGrariSppKvSvxeNPQ7DzM04NRY8SwYHt5f5Br0mllXFqrkxy1csFffF6gF6xiNzS-3Hq-620IcZenE2BzuqjFaZ9xFC7BPpqxD_1TvZNPvpKB1DRO8-&name=uml-activity-weight)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY9BCsIwEEX3OcUn-1whIIIH0BMMaWqHtkmYJoJI7y6NUdvVwMB786ZjugvNKPMEcpkfnJ_QV9-X0GmVSDJnjgHnsuQ4e8FLARw4M00KFYkBtIzQp2VEHwUEaTjQc6BJrTvRbYipSnarklKUXLc_pRu8G6HPdeTBI0rnZXOuB_jCgYLzR_gT8P9jg1bVsmFsDTa2HTH2Cxjbit8&name=uml-activity-partitions)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PY5BTsUwDET3PsXIrEGCfVmz40twASdxW6tu8pUEUG-PQlVWTxrrjSeZLFV2fO0Oid2-rR_gN8u9MeYqu04lU-uHK5qXH8zmPj3MSV_0mSxbN3EaZskQ8HtNWvkKAvgmcWP8FUyj4DpF8K1a7uirwiWo_1sJ_LHanWm2LH49weMrhGQgnIgUBhLFE2ngdKrkDU12RUCku0tURFRb1o4yjwK3ZQwOSJRLV_CnbNogSHI8McZ4-gU&name=uml-activity-hints)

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
