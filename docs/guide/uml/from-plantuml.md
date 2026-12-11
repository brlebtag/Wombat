# From PlantUML

An old diagram written in [PlantUML](https://plantuml.com/) moves over with one command:

```
wombat --from-plantuml checkout.puml                 writes checkout.wombat next to it
wombat --from-plantuml checkout.puml -o new.wombat   or where you say
```

Wombat finds the kind of diagram from what the file uses: a **sequence**, **class**, **use case**, **activity** (the new syntax, with `start`, `:Action;` and `if (…) then`), **state** or **component** diagram. The new file is checked as soon as it is written, and each line that cannot come over is left out with a warning at its line: `skinparam`, colors, `autonumber`, dividers (`==`, `...`), gates and lost messages, notes outside a sequence diagram.

For example, this PlantUML:

```text
@startuml
title Checkout
actor Customer as c
participant "Web Shop" as web
participant Orders
database Bank
c -> web : checkout(cart)
activate web
web -> Orders : place(cart)
loop 1..3 times
  Orders -> Bank : charge(total)
  Bank --> Orders : result
end
alt result ok
  Orders ->> Bank : log()
else failed
  Orders -> Orders : cancel()
end
note right of Orders : the order is kept
Orders --> web : order
web --> c : page
== later ==
@enduml
```

becomes:

```wombat
diagram uml sequence "Checkout"

actor c "Customer"
lifeline web "Web Shop"
lifeline Orders
lifeline Bank

c -> web : checkout(cart) {
  web -> Orders : place(cart) {
    loop [1..3 times] {
      Orders -> Bank : charge(total) {
        return result
      }
    }
    alt [result ok] {
      Orders ->> Bank : log()
    } else [failed] {
      Orders -> Orders : cancel()
    }
    note "the order is kept" on Orders
    return order
  }
  return page
}
```

A few things change on the way:

- In a sequence diagram, a reply (`-->`) that answers an open call becomes `return` in the block of that call, so the messages in between nest inside it. `activate` and `deactivate` are not needed: Wombat draws the activations from the blocks. A `group` keeps its messages, without the frame.
- In a class diagram, the arrows are the same as Wombat's; a generalization written from the parent (`A <|-- B`) is turned around (`B --|> A`), and the direction words (`-up->`) are dropped, as Wombat lays out by itself. Java members (`int count`, `int age()`) are written the UML way (`count : int`, `age() : int`).
- A name with spaces gets a short name, and keeps its text: `participant "Web Shop" as web` becomes `lifeline web "Web Shop"`.
- In a component diagram, a plain line to an interface means the component provides it, an arrow means it requires it, and two components joined by one interface become an assembly.

What each kind of diagram can do once it is in Wombat is on its page: [sequence](../06-uml-interactions.md#sequence-diagrams), [class](class.md), [use case](../05-uml-behavior.md#use-case-diagrams), [activity](../05-uml-behavior.md#activity-diagrams), [state machine](../05-uml-behavior.md#state-machine-diagrams) and [component](component.md).
