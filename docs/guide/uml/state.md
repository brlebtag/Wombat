<!-- diagram: uml state -->
# State machine diagrams

A state machine diagram shows **the states of one thing**, and the **events** that move it from one state to the next: an order is open, then paid, then shipped; a door is open, closed or locked. Use it when what a thing does depends on what happened to it before.

## At a glance

<!-- file: examples/order-states.wombat -->
<!-- picture: uml/state-glance -->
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

![The states of an order: Open (with entry and exit), Paid, Cancelled, and the composite state Shipping with Packing and InTransit inside; the transitions have their events, guards and effects](../img/uml/state-glance.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TU8xbsNADNv1CiKTPRjeDdRLp04OmmxFB8GnOkLOsnG-GA2C_L3wJb12o0SRFJ3yEHjEZfRYIkfBrgtOwo5ITaOyR9Wim8XoQW8QNwLEYriiRpBFwiqHOPXnotyIb42o4aehKOn-lO1Z3RMeTjrPakNy-Rey5_6sNhDwK0kzbnATasy8-eOe-Tc7BrZFIyHfVu3fGg1ObE5ct0rIj7yy9eK9OPpSY0-UCqV4dWgw87XgcbpYLPHxAHhBnCL7T9RYxNy79KJzLMqszaZo0CdMya5qc1vKtasWKRoNnHhdJYijHw&name=uml-state-glance)

## Your first one

<!-- picture: uml/state-first -->
```wombat
diagram uml state "Door"
initial -> Closed
state Open
state Closed
Closed -> Open : open
Open -> Closed : close
```

![A black dot leads to the rounded box Closed; arrows open and close go between Closed and Open](../img/uml/state-first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFUozc1RKC5JLElVUHLJzy9S4srMyyzJTMxR0LVTcM7JL05N4YJI-xek5kGZUHEIBVIIklOwUsgHKQGz4ZoVrBSSQQwuAA&name=uml-state-first)

- `state Open` is a **state**: a rounded box.
- `initial -> Closed`: the black dot points to the state the thing starts in.
- `Closed -> Open : open` is a **transition**: when the event `open` happens in the state Closed, the door goes to Open.

## Transitions: trigger, guard and effect

<!-- picture: uml/state-transitions -->
```wombat
diagram uml state "Payment"
initial -> Waiting
state Waiting
state Paid
Waiting -> Paid : pay(amount) [amount = total] / sendReceipt()
Waiting -> Waiting : remind / sendMail()
```

![Waiting goes to Paid on pay(amount), with the guard amount = total and the effect sendReceipt(); a small loop on Waiting, remind / sendMail()](../img/uml/state-transitions.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VYuxCsJAEET7-4oh1V0h9gH9AyHYWIjF4C1h4W4Tkk2Rv5eQCNq9N7zJyn5ixVILZqcLmo5rFfMmqKkrC05XPKiu1oc9-beOmsMxbe3maDFyjazDYp7w3AEX-OAsL5wxi-W7vEVHj-n3_sUWk1S1fLQ3aokpfAA&name=uml-state-transitions)

The text of a transition is `trigger [guard] / effect`, each part optional:

- the **trigger** is the event: `pay(amount)`;
- the **guard** is a condition in brackets, checked when the event comes: `[amount = total]`;
- the **effect** comes after `/`: what is done on the way, `sendReceipt()`.

A transition from a state to itself is a small **loop**.

## What a state does inside

<!-- picture: uml/state-activities -->
```wombat
diagram uml state "Inside a state"
state Playing {
  entry / startMusic()
  do / play()
  exit / stopMusic()
  pause / showMenu()
}
```

![The state Playing with a compartment of four lines: entry / startMusic(), do / play(), exit / stopMusic(), pause / showMenu()](../img/uml/state-activities.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RcoxCoQwEEbhfk7xY6WV57AQ9gqDGXQgJiGZoEH27otabPken1NeM--ou0cxNkE3haJOwG939O6P56ZhxUWABMsN4w2yzbXo0g8EuIgRyXN7Sk61x8T0J4lrkftu8Zgl1H6gL_0A&name=uml-state-activities)

The block of a state holds its **internal activities**, one per line (or on one line, separated by `;`):

- `entry / …` when it comes into the state;
- `do / …` while it is in the state;
- `exit / …` when it leaves;
- `event / …` an event handled inside, without leaving the state.

## Composite states

<!-- picture: uml/state-composite -->
```wombat
diagram uml state "Shipping"
initial -> Paid
state Paid
state Shipping {
  initial -> Packing
  state Packing
  state InTransit
  Packing -> InTransit : handedOver
  InTransit -> final
}
state Delivered
Paid -> Shipping
Shipping -> Delivered
```

![The composite state Shipping holds its own initial dot, Packing, InTransit and a final state; Paid goes into it and it goes on to Delivered](../img/uml/state-composite.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY4xDsIwDEV3n-Krey7AkImFCSS4gEVMapFaVRq6IO6OIkiVbv7-70svKMfME15TwlK4CIbrqPOsFgdS06Kc4DwurIF-QHc2FG8CdvT9qRYJaJN9Ptktsy1aCK2rs-2NA0a2IOG8SiZ0hfN4qHGiz1_hKElXyRKoetW-SdFm53yHfQE&name=uml-state-composite)

A **composite state** has other states in its block. A line to it goes to its own initial state; a line from it (with no trigger) leaves when its inner machine reaches its `final`.

## Lines through the border

<!-- picture: uml/state-border -->
```wombat
diagram uml state "Border"
state Active {
  initial -> Fetching
  state Fetching
  state Saving
  Fetching -> Saving : got
  Saving -> Active : done
}
Active -> Fetching : retry
```

![The composite state Active; the line retry starts on its top border and goes in to Fetching; the line done goes from Saving to its bottom border](../img/uml/state-border.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=ZY1BCoMwEEX3c4qPey-QhWAXXsATDGZIBzSB6VQoxbuLxEChy_c-jx-Vk_GG97bi5eyC7lEsinVUcVxcd8GXAM3qyiv6AZP48tScCHf1J2beK7blyqpEQCpOaNgP7SUglix00M0_TwgwcfvQCQ&name=uml-state-border)

A line between a composite state and a state inside it goes from its border: `Active -> Fetching : retry` leaves the state and comes back in, and `Saving -> Active : done` ends at its border.

## Regions: at the same time

<!-- picture: uml/state-regions -->
```wombat
diagram uml state "Player"
state Active {
  region music {
    initial -> Playing
    state Playing
    state Paused
    Playing -> Paused : pause
  }
  region volume {
    initial -> Normal
    state Normal
    state Muted
    Normal -> Muted : mute
  }
}
```

![The state Active split by a dashed line into two regions: music with Playing and Paused, volume with Normal and Muted](../img/uml/state-regions.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bY3BCcMwDEXvnuKTexfIodABWrqCSIQRWHGxrUAp2b3YDqSQ3qQnnt4s5BMpTANyocIYnoHenAbX19tUZGV8HJDYS1yglmVqAJBFilDA5YqqyeIb7uofQpZ5bmA_NrNRjHjVwQHbEVtjMOVz7RGTUvh5fQJ3K3uqn6rVGEaold7Z3Bc&name=uml-state-regions)

**Regions** split a state into parts that run at the same time, drawn with a dashed line between them: the music can be paused while the volume is muted. In a state with regions, every state is in a region.

## Entry and exit points

<!-- picture: uml/state-points -->
```wombat
diagram uml state "Points"
state Idle
state Error
state Saving {
  entrypoint resume
  exitpoint failed
  state Writing
  resume -> Writing
  Writing -> failed : diskFull
}
Idle -> resume
failed -> Error
```

![The state Saving with a small circle on its top border, resume, and a circle with an X on its bottom border, failed; Idle comes in through resume to Writing, and Writing leaves through failed to Error](../img/uml/state-points.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY6xDsIwDER3f8Wpe3-AoRtIbEgMzJFiIoskRY6LQBX_jqJ4YDs_39kXJSQNBVvJaBaMMV1WqdYmGuM5ZnZ5VF3V9TW8pCbsBHA1_Tx7CMptK9zZW2yge5DMkeDXbyomNRHci3n5Y646HDkcEKU9TlvO9KXepe_8jVvmxZv9AA&name=uml-state-points)

- `entrypoint resume` is a small circle on the top border: a named way in.
- `exitpoint failed` is a circle with an X on the bottom border: a named way out.

A line from outside goes to the point, and the point goes on to a state inside.

## Choices and junctions

<!-- picture: uml/state-choice -->
```wombat
diagram uml state "Grades"
initial -> Exam
state Exam
choice c
state Passed
state Failed
junction j
state Done
Exam -> c : graded
c -> Passed : [score >= 5]
c -> Failed : [else]
Passed -> j
Failed -> j
j -> Done
```

![Exam goes to a diamond; from it, score >= 5 goes to Passed and else to Failed; both meet at a small black dot before Done](../img/uml/state-choice.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=LY29CsMwDIR3PcWRPWOXQDP1Z-1eMghZpDKODbEDefzi2JNO90l3znjdecOxBeTCRTG8d3aaB7JoxThgnPE8eaOGLym_ZKKQ7n04Z3V9ebEFdeSPKMVShO_-I0Wl-l0DBRPW2uNI6t4SMOGbJe2K-Y7b0lDLq0hD1oX66TjDU2eX9nVcJX8&name=uml-state-choice)

- `choice c` is a **diamond**: the guards are checked when the flow arrives, and one way is taken.
- `junction j` is a **small black dot** where transitions meet or split, with no waiting.

## Fork and join

<!-- picture: uml/state-fork -->
```wombat
diagram uml state "Fork"
initial -> Start
state Start
fork f
join j
state Setup {
  region a {
    state Download
    Download -> final
  }
  region b {
    state Install
    Install -> final
  }
}
state Ready
Start -> f
f -> Download
f -> Install
Download -> j
Install -> j
j -> Ready
```

![A thick bar splits Start into Download and Install, in two regions of Setup; a second bar joins them before Ready](../img/uml/state-fork.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY5BDsIwDATvfsWqd77ACSFxhRcYNamcpglKXSGE-vcqSQvtyV7bO95WuEs8YBo8RmU1aK4x9Q1JEBX2OJ3xUE5KdVt7G1MPSy5KgNs2RqcXvgQk00kM4CKwYi_xHXzktow2kelWAnsC5r_zeXDewqjsfZms_dE3rwnuhtsPlYTlgGwuv8dFbbB9Akc7rCOXS2Ut&name=uml-state-fork)

`fork f` splits one transition into states of several regions at once; `join j` waits for all of them.

## History

<!-- picture: uml/state-history -->
```wombat
diagram uml state "Resume"
initial -> Editing
state Editing {
  initial -> Typing
  history
  state Typing
  state Saving
  Typing -> Saving : save
  Help -> history : back
}
state Help
Editing -> Help : help
```

![The composite state Editing with a circle with H inside; Help goes back to the H, so editing resumes in the state it was in](../img/uml/state-history.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY5BCsJADEX3OcWn-15gFt0JrtULRDu0wZlaOmmhFO8uIaO4_O-_fNILDwtnrDmhKGtEc4llzbEhmUSFE9oOp15UpoHcqAkHAX_SbZ_NAUYp-lp2Ql38FR6vvHl0bqeOEFB4iwScY5qN1yUE3PnxpHd9wGr6ftF2rgeMhj8&name=uml-state-history)

- `history` (a circle with **H**) is declared in the block it belongs to, and the line that goes to it is written in that block too (here `Help -> history`, inside Editing). It remembers the last state of its block: going back to it resumes there.
- `deephistory` (a circle with **H\***) remembers the states inside the inner states too.

<!-- picture: uml/state-deephistory -->
```wombat
diagram uml state "Deep history"
initial -> Work
state Work {
  initial -> A
  deephistory
  state A {
    initial -> A1
    state A1
    state A2
    A1 -> A2 : next
  }
  Pause -> deephistory : resume
}
state Pause
Work -> Pause : pause
```

![The state Work with a circle H* inside, and the state A with A1 and A2 inside it; Pause goes back to the H*](../img/uml/state-deephistory.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY69DoMwDIR3P8WJnQHGDEiR-gDdOkfCgqgEovxIrSreHeF6gM13953t0bspuYAaFuTiCqN5MEfMPpctfRvyqy_eLWgHvLb0pj90jvgRcIktASNz1CpBF1oB72gnjuY30YuwnWA9DFb-FAJ2Ap6uZj6DyxkYJM41MO36m1AkH7aDdgyiuAc&name=uml-state-deephistory)

## Final and terminate

<!-- picture: uml/state-terminate -->
```wombat
diagram uml state "Ends"
initial -> Running
state Running
final
terminate
Running -> final : finish
Running -> terminate : crash
```

![Running goes to a dot in a ring on finish, and to an X on crash](../img/uml/state-terminate.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TYu7DcAgDER7T3FKnwUo0mWBbGAFApbABZj9I_JTqtO7d-eFY-WCXjKasQVMq_o2kaiYcMa8YOuqopFu_9Ihypks1CLKFujpx-FScCOlpb_55nDYK7dEJw&name=uml-state-terminate)

- `final` (a dot in a ring): the region or the machine is over.
- `terminate` (an X): the thing that the machine describes stops existing.

## Submachines

<!-- picture: uml/state-submachine -->
```wombat
diagram uml state "Checkout"
initial -> Cart
state Cart
state Pay : PaymentMachine
state Done
Cart -> Pay
Pay -> Done
```

![Cart, then the state Pay : PaymentMachine, then Done](../img/uml/state-submachine.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFUozc1RKC5JLElVUHLOSE3Ozi8tUeLKzMssyUzMUdC1U3BOLCrhgihAYgYkVipYgcjc1LwS38TkjMy8VKiUS35eKhdIKUh3QGIlF0itrh1EHAA&name=uml-state-submachine)

`state Pay : PaymentMachine` is a state that runs another machine, drawn elsewhere.

## Notes, styles and hints

<!-- picture: uml/state-hints -->
```wombat
diagram uml state "Hints" frame=on
style bad fill=#fde2e1
initial -> New
state New
state Active
state Blocked style=bad
state Closed
New -> Active : approve
New -> Blocked : reject
Active -> Closed : close
Blocked -> Closed : close
rank same Active Blocked
place Blocked right of Active
align New Active Closed
note "Can be appealed." on Blocked
```

![The UML frame: New, Active and Closed on one vertical line; Blocked in light red beside Active, with a note](../img/uml/state-hints.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=ZZDBbsIwDIbveYpf5QzSOFYq0saFE-_gJm7n4SZVEkC8PcpIxmE32_H_6Yud0BxpwXVRpEyZ0Z3E59RhirTwELxJ-aGMkRwmUR02k-M9fxjxkoUU2wPOfDev8Lv6tFluXJsvDfbCDr-oYSRX50cNiZ05871gXhH0oHWN4cZt3tI9Iv-wzaYubg8VgB62FKZt_n-J5C9ItDSxBjWrkn0LRpm_M8LU9Ell9uVXLVaNfSiXOpLHyEWXSdntOgT_B34C&name=uml-state-hints)

## Everything on one table

| Written | What it is |
|---|---|
| `state S`, `state S { entry / a(); do / b(); exit / c() }` | a state, its internal activities |
| `A -> B : trigger [guard] / effect` | a transition |
| `state S { initial -> A; state A … }` | a composite state |
| `state S { region r { … } }` | regions |
| `entrypoint e`, `exitpoint x` | points on the border |
| `initial`, `final`, `terminate` | start, end, end of the thing |
| `history`, `deephistory` | resume where it was |
| `choice c`, `junction j`, `fork f`, `join j` | the other pseudostates |
| `state P : Machine` | a submachine |

`initial`, `final`, `terminate`, `history` and `deephistory` need no name: in a line, the word means the one of the block the line is in. The others need a name.

## What Wombat checks

<!-- expect: error: the line out of an initial state has no trigger and no guard -->
```wombat
diagram uml state
initial -> A : go
state A
```

```text
error: the line out of an initial state has no trigger and no guard (only an effect: / doThis()). Remove "go".
```

<!-- expect: error: nothing leaves a final state -->
```wombat
diagram uml state
state A
final
initial -> A
final -> A
```

```text
error: nothing leaves a final state: the region (or the machine) is over.
```

<!-- expect: error: "go [ok": a guard is closed with "]" -->
```wombat
diagram uml state
state A
state B
A -> B : go [ok
```

```text
error: "go [ok": a guard is closed with "]": trigger [guard] / effect
```

And also: nothing leaves a terminate; the lines out of a fork and into a join have no trigger and no guard; a block has one initial state and one history of each kind; in a state with regions, every state is in a region.

Next: the interaction diagrams: [sequence](sequence.md), [communication](communication.md), [interaction overview](overview.md) and [timing](timing.md).
