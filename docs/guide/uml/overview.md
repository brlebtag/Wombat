<!-- diagram: uml overview -->
# Interaction overview diagrams

An interaction overview diagram is **the flow of an activity whose steps are interactions**: the big picture of one use of the system, with a small sequence diagram (or a reference to one) for each step. Use it when one sequence diagram would be too long: each step stays small, and the flow shows how they connect.

## At a glance

<!-- picture: uml/overview-glance -->
```wombat
diagram uml overview "Shopping"

initial
ref login "Log in"
interaction browse "Browse" {
  actor user : User
  lifeline shop : Shop
  user -> shop : search(text) {
    return products
  }
}
decision more
interaction buy "Buy" {
  actor user : User
  lifeline shop : Shop
  lifeline bank : Bank
  user -> shop : checkout() {
    shop -> bank : charge(total)
  }
}
final

initial -> login -> browse -> more
more -> browse [keep looking]
more -> buy [found]
buy -> final
```

![The flow starts at a black dot and goes to a frame "ref Log in", then to the frame "sd Browse", a small sequence diagram where the user searches the shop and gets products. A decision goes back to Browse when the user keeps looking, or on to "sd Buy", where the user checks out and the shop charges the bank; then the flow ends](../img/uml/overview-glance.svg)

## Your first one

<!-- picture: uml/overview-first -->
```wombat
diagram uml overview "Sign up"
initial
ref form "Fill in the form"
ref mail "Confirm the e-mail"
final
initial -> form -> mail -> final
```

![A black dot, two frames with ref in the corner, Fill in the form and Confirm the e-mail, and the end](../img/uml/overview-first.svg)

- `ref form "Fill in the form"` is a step drawn as a frame with **ref**: an interaction drawn somewhere else, by its name.
- The flow is the flow of an [activity diagram](activity.md): `initial`, `final` and arrows `->`.

## Interactions in place

<!-- picture: uml/overview-interaction -->
```wombat
diagram uml overview "Search"
initial
interaction find "Find" {
  actor user : User
  lifeline shop : Shop
  user -> shop : search(text) {
    return products
  }
}
final
initial -> find -> final
```

![A frame sd Find holding a small sequence diagram: the user calls search on the shop, which answers products](../img/uml/overview-interaction.svg)

`interaction find "Find" { … }` is a small sequence diagram written in place, in its own frame `sd`. Its block takes the words of a [sequence diagram](sequence.md): `lifeline`, `actor`, messages, `return` and fragments. Its mistakes are shown at their lines in this file.

## Decisions, merges, forks and joins

<!-- picture: uml/overview-flow -->
```wombat
diagram uml overview "Order"
initial
ref pick "Pick items"
decision member
ref login "Log in"
merge m
fork f
ref pay "Pay"
ref ship "Book the shipping"
join j
final
initial -> pick -> member
member -> login [has an account]
member -> m [guest]
login -> m
m -> f
f -> pay
f -> ship
pay -> j
ship -> j
j -> final
```

![After Pick items, a decision goes through Log in or straight to a merge; a fork starts Pay and Book the shipping at the same time, and a join waits for both before the end](../img/uml/overview-flow.svg)

The flow between the steps takes everything of the flow of an activity: `decision` (with a guard on each way out), `merge`, `fork`, `join`.

## Two kinds of end

<!-- picture: uml/overview-ends -->
```wombat
diagram uml overview "Ends"
initial
fork f
ref log "Write the audit"
ref reply "Answer the user"
flowfinal stop
final
initial -> f
f -> log -> stop
f -> reply -> final
```

![After a fork, Write the audit ends at a circle with an X, and Answer the user at a dot in a ring](../img/uml/overview-ends.svg)

`final` ends the whole flow; `flowfinal` ends only its own way.

## Notes, styles and hints

<!-- picture: uml/overview-hints -->
```wombat
diagram uml overview "Hints" frame=on
style slow fill=#fde2e1
initial
ref a "Ask"
ref b "Check" style=slow
ref c "Log"
ref d "Answer"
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

![Ask, then Check in light red with a note and Log beside it, then Answer; Ask, Check and Answer on one vertical line](../img/uml/overview-hints.svg)

## Everything on one table

| Written | What it is |
|---|---|
| `ref r "Name"` | an interaction drawn elsewhere |
| `interaction i "Name" { … }` | a sequence diagram in place |
| `initial`, `final`, `flowfinal` | start and ends |
| `decision d`, `merge m`, `fork f`, `join j` | the flow |
| `a -> b`, `d -> b [guard]` | the lines, guards |

## What Wombat checks

<!-- expect: error: an interaction lists its messages in a block -->
```wombat
diagram uml overview
initial
interaction x "X"
final
initial -> x -> final
```

```text
error: an interaction lists its messages in a block, as a sequence diagram: interaction x "X" { user -> shop : login() }
```

<!-- expect: error: "b" is not declared. -->
```wombat
diagram uml overview
initial
interaction x "X" {
  lifeline a
  a -> b : go
}
final
initial -> x -> final
```

```text
error: "b" is not declared. Did you mean a? Declare it at the top: lifeline b : Type
```

And also: the rules of the flow of an [activity diagram](activity.md#what-wombat-checks), and in each interaction the rules of a [sequence diagram](sequence.md#what-wombat-checks).

Next: [timing diagrams](timing.md).
