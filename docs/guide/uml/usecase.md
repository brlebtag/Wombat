<!-- diagram: uml usecase -->
# Use case diagrams

A use case diagram shows **who uses a system, and for what**. The **actors** (people, or other systems) stand outside; the **use cases** (the jobs the system does for them) are ellipses inside the **subject**, the system. It is a map of what a system offers, good for the start of a project and for talking with people who do not write code.

## At a glance

<!-- file: examples/shop-usecases.wombat -->
<!-- picture: uml/usecase-glance -->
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

![The subject Shop with the use cases Browse catalog, Check out, Apply coupon and Pay by card; the actor Customer (and Clerk under it) on the left, the system Bank on the right; Apply coupon extends Check out, with its condition in a note](../img/uml/usecase-glance.svg)

## Your first one

<!-- picture: uml/usecase-first -->
```wombat
diagram uml usecase "Library"
actor Member
subject Library {
  usecase borrow "Borrow a book"
  usecase back "Return a book"
}
Member -- borrow
Member -- back
```

![A stick figure Member on the left, joined by lines to two ellipses, Borrow a book and Return a book, inside a rectangle Library](../img/uml/usecase-first.svg)

- `actor Member` is a **stick figure**: someone who uses the system.
- `usecase borrow "Borrow a book"` is an **ellipse**: one job the system does. Name it with a verb: what the actor wants done.
- `subject Library { … }` is the **system**: a rectangle around its use cases. Actors stay outside.
- `Member -- borrow` is an **association**: the actor takes part in the use case.

## Actors

<!-- picture: uml/usecase-actors -->
```wombat
diagram uml usecase "Actors"
actor Customer
actor Admin
actor Bank <<system>> icon=off
subject Shop {
  usecase buy "Buy"
}
Customer -- buy
Admin -- buy
buy -- Bank
```

![The stick figures Customer and Admin on the left, joined to the use case Buy; on the right, Bank drawn as a box with «actor, system»](../img/uml/usecase-actors.svg)

- An actor is a **role**, not a person: one person can be a customer today and an admin tomorrow.
- An actor can be another system: `<<system>>` says so.
- `icon=off` draws a box with «actor» instead of the stick figure.

The actors who start use cases go on the left; the systems the use cases call go on the right.

## Multiplicities

<!-- picture: uml/usecase-multiplicities -->
```wombat
diagram uml usecase "Multiplicities"
actor Customer
usecase buy "Buy a ticket"
usecase refund "Refund a ticket"
Customer "1" -- "0..*" buy
Customer "1" -- "0..1" refund
```

![The actor Customer with two lines: to Buy a ticket, with 1 at the actor and 0..* at the use case; to Refund a ticket, with 1 and 0..1](../img/uml/usecase-multiplicities.svg)

The ends of an association take multiplicities: `Customer "1" -- "0..*" buy` says that one customer buys any number of times, and `"0..1" refund` that a customer asks for a refund once at most.

## Include

<!-- picture: uml/usecase-include -->
```wombat
diagram uml usecase "Include"
actor Customer
subject Shop {
  usecase checkout "Check out"
  usecase pay "Pay"
  usecase login "Log in"
}
Customer -- checkout
checkout ..> pay <<include>>
checkout ..> login <<include>>
```

![Check out with two dashed arrows «include», to Pay and to Log in](../img/uml/usecase-include.svg)

`checkout ..> pay <<include>>`: checking out **always** includes paying. The arrow points at the part that is included. Use it for a step that several use cases share.

## Extend and extension points

<!-- picture: uml/usecase-extend -->
```wombat
diagram uml usecase "Extend"
actor Customer
subject Shop {
  usecase checkout "Check out" {
    point payment "after the cart is confirmed"
  }
  usecase coupon "Apply coupon"
}
Customer -- checkout
coupon ..> checkout <<extend>> at=payment if="the cart has a coupon"
```

![Check out with a compartment that lists the extension point payment; a dashed arrow «extend» from Apply coupon to it, with a note that gives the condition and the point](../img/uml/usecase-extend.svg)

- `coupon ..> checkout <<extend>>`: applying a coupon **sometimes** adds to checking out. The arrow points at the use case that is extended.
- `point payment "…"` in the block of a use case is an **extension point**: a moment where it can be extended. The use case gets a compartment that lists its points.
- `at=payment` names the point, and `if="…"` the condition: both go in a note on the line.

## Generalization

<!-- picture: uml/usecase-generalization -->
```wombat
diagram uml usecase "Kinds"
actor User
actor Admin
subject Site {
  usecase pay "Pay"
  usecase card "Pay by card"
  usecase pix "Pay by Pix"
}
User -- pay
Admin --|> User
card --|> pay
pix --|> pay
```

![Admin under User with a hollow triangle; inside Site, Pay by card and Pay by Pix are kinds of Pay, with a shared triangle](../img/uml/usecase-generalization.svg)

`--|>` between two actors says that one is a kind of the other (an admin can do all a user does). Between two use cases, the same: paying by card is a kind of paying.

## Subjects inside subjects

<!-- picture: uml/usecase-subjects -->
```wombat
diagram uml usecase "Parts of the system"
actor Customer
subject shop "Shop" {
  usecase order "Order"
  subject pay "Payments" {
    usecase card "Pay by card"
  }
}
Customer -- order
order ..> card <<include>>
```

![The rectangle Shop holds the use case Order and a smaller rectangle Payments with Pay by card; Order includes Pay by card](../img/uml/usecase-subjects.svg)

A subject can hold another subject: a part of the system with its own use cases.

## Notes, styles and hints

<!-- picture: uml/usecase-hints -->
```wombat
diagram uml usecase "Hints" frame=on
style main fill=#fff7e0
actor Customer
subject Shop {
  usecase buy "Buy" style=main
  usecase track "Track an order"
  usecase cancel "Cancel an order"
}
Customer -- buy
Customer -- track
Customer -- cancel
rank same track cancel
place cancel below buy
align buy track
note "The main use case." on buy
```

![The UML frame around Customer and the subject Shop; Buy is yellow, with a note; Track and Cancel are placed by the hints](../img/uml/usecase-hints.svg)

## Everything on one table

| Written | What it is |
|---|---|
| `actor A`, `actor B <<system>>`, `icon=off` | an actor: a stick figure, or a box |
| `usecase u "Text"` | a use case |
| `usecase u { point p "…" }` | a use case with an extension point |
| `subject S { … }` | the system around its use cases (subjects nest) |
| `A -- u`, `A "1" -- "0..*" u` | an association |
| `u ..> v <<include>>` | u always includes v |
| `u ..> v <<extend>> at=p if="…"` | u sometimes extends v at its point p |
| `A --\|> B`, `u --\|> v` | generalization between actors, or between use cases |

## What Wombat checks

<!-- expect: error: an association joins an actor and a use case -->
```wombat
diagram uml usecase
usecase a "A"
usecase b "B"
a -- b
```

```text
error: an association joins an actor and a use case, and here both are use cases. Between use cases use <<include>> or <<extend>>; between actors, --|>.
```

<!-- expect: error: at=x: b has no extension point "x". -->
```wombat
diagram uml usecase
usecase a "A"
usecase b "B"
a ..> b <<extend>> at=x
```

```text
error: at=x: b has no extension point "x". Declare it: usecase b { point x "…" }
```

<!-- expect: error: an actor is outside the subject -->
```wombat
diagram uml usecase
subject S {
  actor C
}
```

```text
error: an actor is outside the subject: it uses the system, it is not part of it. Declare C before or after the block of S.
```

And also: `<<include>>` and `<<extend>>` join two use cases with a dashed arrow, and a generalization joins two actors or two use cases.

Next: [activity diagrams](activity.md).
