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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VVHNboMwDL7nKSwfJ4G2O4209gFWaU9ggilZIYkSRxva-u5TGNDuFNv59P3YnaVLpAnyNEJObCgx4JsbrWNIgw-oFBnxEU45iZ84bu3I8brWR3JXaJo0J-FJa6VSbj_YCLwPPsC3gp25jf6zCBz_XkNCo7_gA8IMbK4-C-CpVOCz4EIBELx1AoHmiZ0AUi8cQYZCEwVsAuNdb-PEXSG8PZAGmgHPNEM7F3D3T9Dn4B3gawjjvHaobkptgaGqVt_3Eb5gGeNzXT_h7lnt5utaL6JNY50Zc8daq1WofO24puEvYddpDSSHLZrtD7jnGigB7b4KaVUtG1fLCaCqfvT9OL8&name=uml-usecase-glance)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TYwxCsNADAR7vWJR70-4Tpr8QJJFcC4Xge6OEEL-nsLGuFrY2Z1llXtKxahPjOYmzcGXVVPywyTWI3H1qp7Uhj7cOnaKL-G4aGTGGzxvKdCIwueBWAHfvI98HfhHmxrTtBvOhVihPw&name=uml-usecase-first)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PY1NDoMgFIT37xQT9tzAmmiP0BMgYost0PB4C2J69wajruYnk29mb57ZBEj4QNhZww5qsCVlVmSa4i5cUnD5iMMcfDz8aOIbXceViwt9D29TvKVlIZZpdbbg8UpfbISLPUmFGqUq-tEJhtatp518hjbUen-gPw&name=uml-usecase-actors)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bYwxDsIwEAR7v2K1JVIi8oVQ0_AD4xzRCZsg-67I7yMEgYZqihnNpHGuscBLhjdJsQl49mz6zJrUVBpDTLZUnLzZUqSGvbv6Co6-IsI03cX4VVVu_pjAy5u_YJ-AA9F14LHvD3yt_qqBn1XYAA&name=uml-usecase-multiplicities)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY5BCsIwEEX3OcVn9u0JSjddCS4ETxDTIY02mdJkFkW8u2ixxN3wH__9GYP1q43QOEMzO5sZdEpu1pHJWFdkxaC5SOTVZL3d2RVcJ1nwNDgabmL3EC2g4XNBtFCFF7uBLnars1l8SKCzeIRE5mV-K2iaw2cOcdv2X03Xhf25vv-Hu6_Gbw&name=uml-usecase-include)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY9RCgIxDET_e4oh_-4JdEEWT-AJYjfrVm1T2hQU8e6i6OrfBCYzb8bAx8IRLV7QqniuAtpdTdJIjr1pwdCqaZTiajucxBv2s2bcHZYHP4s_azPQ8FLQZvQ2AFlDMmS-RUkG4smkwGaB52IIFV7TFEqUkRzw-A_VljWBtjlfbp-L3MN9cbBaLcXuY-66_gezXst7R9-DbfNFCNOGlv6ZK3jJfgI&name=uml-usecase-extend)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY7NCsIwEITv-xTD3vMKgmcvBfEBtkmQFVNLfqBB--6SKKG3_WaYmXUq9ygBJTxRkreSPPiii0tMYvMr4pZ8_J9nF3ShVOaHtxlXzR5vwsitUsGTVD5oVqLrIuba4Wiuug1v0o1pp7YGY1oX9TkY8zn9nuhdHZvbwgO-&name=uml-usecase-generalization)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RY1BDoMwDATvfsUqd3gB4tIHtFJfEBK3UBGCYucQIf5eQUR7WlnrmfWTfScbkMOMLOysMMzDJhXEF3RkSBHlYMg6jQm3LBoDJ5I8fNgpZIwrzHOMq8FG-Eli8pxg7kcYAq7_1ZZjoAReVCryh5xN_mwxlPM4yJ12umbRNNVM1d-2fYW6blrcnD33PX0B&name=uml-usecase-subjects)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VZC5DgIxDET7fMXI1CA6qm2goYcf8AYHAjlQDqEV4t8RWZajGtkevbF9sHxM7FG9Q82iOQtoa0PJBJPYSxeDymVwAs82wFjnupkxZiVLxbrEhE3NJXpJKtf-LLpgd4pX3BU-wL4OoHUdCI3UvUg_45JYX0D7JhwQ00ES_Rg0By0OtBn1a3moKRzz-Svmr27cv84IUonDBZn9FP1uXx3rT1gvLt4akp09hnbDCAyxCGh_en-ktgWzLAix2dQT&name=uml-usecase-hints)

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
