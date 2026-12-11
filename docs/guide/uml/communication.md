<!-- diagram: uml communication -->
# Communication diagrams

A communication diagram shows **the same messages as a sequence diagram, drawn on the links between the objects**. The objects are placed like boxes of a free diagram; each message is a small arrow beside a link, with a **number** that says its order. It shows at a glance who talks to whom; a sequence diagram shows better when.

## At a glance

<!-- file: examples/checkout-communication.wombat -->
<!-- picture: uml/communication-glance -->
```wombat
diagram uml communication "Checkout messages"

actor customer : Customer
object web : WebShop
object orders : OrderService
object bank : PaymentGateway
object mail : MailService

customer -- web
web -- orders
orders -- bank
web -- mail

1 customer -> web : checkout(cart)
1.1 web -> orders : place(cart)
1.1.1 orders -> bank : charge(total)
1.2 [ok] web ->> mail : confirm(order)
1.3 web -> customer : showReceipt()
```

![The objects of the checkout joined by links, with numbered messages beside the links: 1 checkout, 1.1 place, 1.1.1 charge, 1.2 confirm, 1.3 showReceipt](../img/uml/communication-glance.svg)

## Your first one

<!-- picture: uml/communication-first -->
```wombat
diagram uml communication "Login"
actor user : User
object app : App
object db : Database
user -- app
app -- db
1 user -> app : login()
1.1 app -> db : findUser()
```

![The stick figure user linked to app, linked to db; beside the first link, a small arrow 1: login(); beside the second, 1.1: findUser()](../img/uml/communication-first.svg)

- `object app : App` is an object (its name underlined); `actor user : User` is a stick figure.
- `user -- app` is a **link**: the two can send each other messages.
- `1 user -> app : login()` is a **message**: its number first, then who sends it to whom along a link, then its text.

## The numbers

<!-- picture: uml/communication-numbers -->
```wombat
diagram uml communication "Numbers"
object a : Client
object b : Server
object c : Store
object d : Log
a -- b
b -- c
b -- d
1 a -> b : save()
1.1 b -> c : write()
1.2 b ->> d : saved()
2 a -> b : close()
```

![Four objects; the messages are numbered 1 save, 1.1 write, 1.2 saved and 2 close](../img/uml/communication-numbers.svg)

The numbers say the order and the nesting:

- `1`, then `2`: one after the other;
- `1.1`, `1.2`: sent **while doing** message 1, in that order;
- `1.1.1`: sent while doing 1.1.

## At the same time, conditions and repeats

<!-- picture: uml/communication-guards -->
```wombat
diagram uml communication "Guards"
object shop : Shop
object mail : Mail
object sms : SMS
object item : Item
shop -- mail
shop -- sms
shop -- item
1a shop ->> mail : notify()
1b shop ->> sms : notify()
2 [paid] shop -> mail : receipt()
3 *[i=1..n] shop -> item : pack()
```

![Messages 1a and 1b beside two links, sent at the same time; 2 with the guard paid, receipt(); 3 with a star and i=1..n, pack()](../img/uml/communication-guards.svg)

- `1a` and `1b`: two messages sent **at the same time**.
- `2 [paid]`: a **guard** after the number: the message is sent only when it is true.
- `3 *[i=1..n]`: a **repeat**: the message is sent again for each i.

## Calls and signals

The arrow says the kind, as in a sequence diagram: `->` is a call (the sender waits), `->>` a signal (it goes on). The answers are not drawn.

## Messages to itself

<!-- picture: uml/communication-self -->
```wombat
diagram uml communication "Self"
object shop : Shop
object cart : Cart
shop -- cart
cart -- cart
1 shop -> cart : checkout()
1.1 cart -> cart : total()
```

![The link from cart to itself is a small loop on its side, with 1.1 total() beside it](../img/uml/communication-self.svg)

A link of an object to itself (`cart -- cart`) is a small loop on its side, for the messages it sends itself.

## From a sequence diagram

A sequence diagram becomes a communication diagram with one command:

```
wombat checkout.wombat --to-communication -o checkout-links.wombat
```

It makes an object for each lifeline, a link for each pair that talks, and numbers the messages as they nest: the messages in the block of message 1 are 1.1, 1.2… The guard of an `alt` or an `opt` goes before the message (`1.2 [ok]`), and a loop adds `*` (`1.1.2 *[not charged]`). The answers are left out, and so are gates, lost and found messages, with a warning. Without `-o`, it prints the diagram.

## Notes, styles and hints

<!-- picture: uml/communication-hints -->
```wombat
diagram uml communication "Hints" frame=on direction=right
style hot stroke=#c0392b
object a : Client
object b : Server
object c : Cache
object d : DB
a -- b
b -- c style=hot
b -- d
1 a -> b : get()
1.1 b -> c : find()
1.2 b -> d : query()
rank same c d
place d below c
align a b c
note "Hits 90% of the time." on c
```

![The UML frame, left to right: Client, Server and Cache in one row; DB under Cache; the link to the cache is red; a note on the cache](../img/uml/communication-hints.svg)

The objects are placed like a free diagram, so `direction=`, `rank`, `place` and `align` work.

## Everything on one table

| Written | What it is |
|---|---|
| `object a : A`, `actor u : User` | objects, actors |
| `a -- b`, `a -- a` | a link, a link to itself |
| `1 a -> b : m()`, `1.1 b ->> c : s` | messages: a call, a signal |
| `1a`, `1b` | at the same time |
| `2 [g] a -> b : m` | a guard |
| `3 *[i=1..n] a -> b : m` | a repeat |
| `--to-communication` | from a sequence diagram |

## What Wombat checks

<!-- expect: error: a message has its number first -->
```wombat
diagram uml communication
object a : A
object b : B
a -- b
a -> b : x
```

```text
error: a message has its number first: 1 a -> b
```

<!-- expect: error: a message runs along a link, and a and c have none -->
```wombat
diagram uml communication
object a : A
object b : B
object c : C
a -- b
1 a -> c : x
```

```text
error: a message runs along a link, and a and c have none. Add the link: a -- c
```

<!-- expect: error: the number 1 is already used -->
```wombat
diagram uml communication
object a : A
object b : B
a -- b
1 a -> b : x
1 b -> a : y
```

```text
error: the number 1 is already used (line 5). Each message has its own number.
```

Wombat turns a sequence diagram into a communication diagram, not the other way.

Next: [interaction overview diagrams](overview.md).
