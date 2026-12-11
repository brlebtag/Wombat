<!-- diagram: uml timing -->
# Timing diagrams

A timing diagram shows **how the state of each part changes over time**. Each lifeline is a band across the page, with its states at the side; its line steps from one state to the next along the time axis at the bottom. Use it when the exact times matter: a protocol, a device, a timeout.

## At a glance

<!-- picture: uml/timing-glance -->
```wombat
diagram uml timing "A virus"

lifeline virus : Virus { Dormant, Propagation, Triggering, Execution }
lifeline system : System { Idle, Infected }
lifeline load : Load values

at 0 load is 10%
at 10 virus is Propagation
at 25 virus is Triggering
at 25 virus ->> system : attack
at 30 system is Infected
at 30 load is 95%
at 35 virus is Execution
at 38..42 system --> virus : done
duration virus 10..25 "{5..20}"
at 45 destroy virus
until 50
```

![Three bands. The virus steps down from Dormant at 0 to Propagation at 10, Triggering at 25 and Execution at 35, and ends with an X at 45; a measure from 10 to 25 says 5..20. At 25 an arrow "attack" goes down to the system, which goes from Idle to Infected at 30; a dashed arrow "done" goes back from 38 to 42. The load is a row of hexagons, 10% then 95%. The axis at the bottom has a number at each time](../img/uml/timing-glance.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VZBLa8MwEITv-hWLoTdbyE4ErQ-GQnsI9FBo6V1EilgqS0WP0GDy34v87mnFfMvMrCQK7UUPqTcQsUeroXiGK_oUCkIMXpRBqyYBWvga5wAvzvfCxhLevfsRWkR0toRPj1orj1aX8PqrzinLcN9swi1E1UMLH9NjgJM0qoSTvahzVHK_a5yQ0MJbHldhkgqEiAhsAhigZg9ZqNncDsO-TUYN39DW7R-pum5rJWIU5-_MD2xRMaztZrDkP_Ex_7ALWY8ewSOlx2bxqapu_UXprCIy-bHorNaM0oZDMXBKG3YvssORg1QheneblkiyEQ1wRv4A&name=uml-timing-glance)

## Your first one

<!-- picture: uml/timing-first -->
```wombat
diagram uml timing "A lamp"
lifeline lamp : Lamp { Off, On }
at 5 lamp is On
at 12 lamp is Off
until 15
```

![One band, Lamp, with the states Off and On at its side; the line starts at Off, steps down to On at 5 and back up to Off at 12; the axis shows 0, 5, 12 and 15](../img/uml/timing-first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RYmxCoAwDAX3fsWjs0uFLm7uQr-hYCOBJIi2k_jvUh2cjrtbOW9HVjQVVFa2DX6GZN29E6YibOVVTFg6LiSiAclwu1wRv8knknUP4x-IXLPKghDdAw&name=uml-timing-first)

- `lifeline lamp : Lamp { Off, On }` is a **band** with its states, from top to bottom. It starts in its **first** state at time 0.
- `at 5 lamp is On`: from time 5, the lamp is On. A time is a number, and the lines may come in any order.
- `until 15`: where the axis ends. Without it, it ends a little after the last time.

Every time the code uses gets a number on the axis. Time always goes right, so `direction=` is not used.

## Lifelines of values

<!-- picture: uml/timing-values -->
```wombat
diagram uml timing "Speed"
lifeline speed : Speed values
at 0 speed is 0
at 3 speed is 30
at 8 speed is 50
at 12 speed is 0
until 14
```

![A row of hexagons along the time axis, with 0, 30, 50 and 0 inside them](../img/uml/timing-values.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TctbCoAgFIThd1cxuALtAtE2WoHgSQ4cJVJbfyiBPf7fMJ5duF1EjYLCkVOAPi4ir5XwScKJkFtjR3c8Tipl5QrMt3CGaT2PnjtsA9YOdvpfaiossIt6AQ&name=uml-timing-values)

`lifeline speed : Speed values` has **values** instead of a list of states: it is drawn as a row of hexagons, each with its value inside. Any text is a value.

## Messages

<!-- picture: uml/timing-messages -->
```wombat
diagram uml timing "Request"
lifeline client : Client { Idle, Waiting }
lifeline server : Server { Idle, Busy }
at 2 client is Waiting
at 2 client -> server : request
at 2 server is Busy
at 6..7 server --> client : reply
at 6 server is Idle
at 7 client is Idle
until 9
```

![At 2, an arrow request goes from the client band to the server band; the server is Busy from 2 to 6; a dashed arrow reply goes back, leaving at 6 and arriving at 7](../img/uml/timing-messages.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY49C8JAEET7_IohtUlhYTBFCq1stbA-zBoW9g69D0Ek_10u53GxW97OPGZkNVmlEbTAs2YzoT7TM5DzdSV8J2FDuAmT8ehxTMcHp1Fog6tiHytziTqyL7LocUlHjh6Ce2OulMc269hlwR9uhiKxaUr6_yi7RRbZrm27jJtmKDstPSQlVq04JLJuNWBhwXgW7Ksv&name=uml-timing-messages)

- `at 2 client -> server : request` is a message at that time. `->` is a call, `->>` a signal, `-->` a reply.
- `at 6..7` makes a message **take time**: it leaves at 6 and arrives at 7, so the arrow is slanted.

## Durations

<!-- picture: uml/timing-duration -->
```wombat
diagram uml timing "Timeout"
lifeline conn : Connection { Open, Waiting, Closed }
at 4 conn is Waiting
at 10 conn is Closed
duration conn 4..10 "{max 6 s}"
until 12
```

![The connection goes to Waiting at 4 and to Closed at 10; under its band, a measure from 4 to 10 says max 6 s](../img/uml/timing-duration.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PcxNCoMwEAXgfU7xyFrEFOmiWw_QTaHrYKZhIJkUMwFBvHup0m6_9xPYx8VntJygnFki7IMzlabWJH5RYiHMRQQ3TEWEZuUi2HB_k3R4elaW2GFKpVLAbrxiPAdcf_EX3fDXs2tCW_xxdvjY926A3bJfcUXdrWminOAu5gM&name=uml-timing-duration)

`duration conn 4..10 "{max 6 s}"` is a **duration constraint**: a measure under the band, from one time to another, with its text.

## The end of a lifeline

<!-- picture: uml/timing-destroy -->
```wombat
diagram uml timing "A job"
lifeline job : Job { Queued, Running, Done }
at 3 job is Running
at 9 job is Done
at 11 destroy job
until 14
```

![The job goes from Queued to Running at 3 and to Done at 9; at 11 its line ends with an X](../img/uml/timing-destroy.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYq9CoMwEMf3PMUfZ5dgl7oJnbrVN4jkDFeSC2huKOK7yxUcfx-RQ9pCgZaMxoUloZvwrUvnMq-UWcgII951wYGPklLsMasIS-rxqkI4XWgY_iPvdzP3vJ1tJrxHpL1t9WfFqTTO8A93AQ&name=uml-timing-destroy)

`at 11 destroy job` ends the lifeline with an X. Nothing can happen to it after that.

## Everything on one table

| Written | What it is |
|---|---|
| `lifeline x : T { S1, S2 }` | a band with its states (it starts in S1) |
| `lifeline x : T values` | a band of values |
| `at 10 x is S` | from 10, x is in S |
| `at 10 a -> b : m`, `->>`, `-->` | a message at 10 |
| `at 10..12 a ->> b : m` | a message that takes time |
| `duration x 10..25 "{5..20}"` | a duration constraint |
| `at 45 destroy x` | the end of a lifeline |
| `until 50` | where the axis ends |

A timing diagram takes no notes, styles or hints: it places everything by its times.

## The frame

<!-- picture: uml/timing-frame -->
```wombat
diagram uml timing "A lamp" frame=off
lifeline lamp : Lamp { Off, On }
at 5 lamp is On
until 10
```

![The band of the lamp without the frame around it](../img/uml/timing-frame.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=JckxCoAwDAXQvaf4dHbQwUVwcBd6hoCNBJIo2k7i3UWd3vAWofUgQzVFERNfESco2R7BB1keN-agwlnF8xcYML9cSMwNkuMOVND_KSeSh-pFFF0bHg&name=uml-timing-frame)

Like a sequence diagram, a timing diagram is drawn in the UML frame `sd` with its name; `frame=off` leaves it out.

## What Wombat checks

<!-- expect: error: v has no state "C". -->
```wombat
diagram uml timing
lifeline v : V { A, B }
at 10 v is C
```

```text
error: v has no state "C". Did you mean A? Its states: A, B.
```

<!-- expect: error: v already changes at 10 -->
```wombat
diagram uml timing
lifeline v : V { A, B }
at 10 v is B
at 10 v is A
```

```text
error: v already changes at 10 (line 3): one change at a time.
```

<!-- expect: error: 10..5: the end comes before the start. -->
```wombat
diagram uml timing
lifeline v : V { A, B }
at 10..5 v ->> v : x
```

```text
error: 10..5: the end comes before the start. Write 5..10
```

<!-- expect: error: v is destroyed at 10 -->
```wombat
diagram uml timing
lifeline v : V { A, B }
at 10 destroy v
at 20 v is B
```

```text
error: v is destroyed at 10 (line 3): nothing happens to it after that.
```

And also: times are numbers, and `until` comes after the last time.

Next: [from PlantUML](from-plantuml.md), to bring old diagrams over.
