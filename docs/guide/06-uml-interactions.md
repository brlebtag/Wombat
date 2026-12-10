# UML: who talks to whom

Two UML diagrams show the messages that parts of a system send each other:

| First line | Shows |
|---|---|
| `diagram uml sequence` | the messages in the order of time, going down: who calls whom, who answers, what repeats |
| `diagram uml communication` | the same messages, numbered, on the links between the objects |

## Sequence diagrams

<!-- file: examples/checkout-sequence.wombat -->
<!-- picture: uml-sequence -->
```wombat
diagram uml sequence "Checkout"

actor customer : Customer
lifeline web : WebShop
lifeline orders : OrderService
lifeline receipt : Receipt
lifeline bank : PaymentGateway
lifeline mail : MailService

customer -> web : checkout(cart) {
  web -> orders : place(cart) {
    create orders -> receipt : Receipt(order)
    loop 1..3 [not charged] {
      orders -> bank : charge(total) {
        return result
      }
    }
    alt [result.ok] {
      orders ->> mail : sendConfirmation()
    } else {
      orders -> orders : cancel()
    }
    destroy receipt
    return order
  }
  return page
}
ref Login(customer) over=customer,web
```

![The frame sd Checkout: lifelines from customer to mail, the messages in order of time, a created receipt that is destroyed, a loop and an alt fragment, and a ref to Login](img/uml-sequence.svg)

**The lifelines** are the columns, in the order of the code: `lifeline web : WebShop` (a box with `name : Type`), `actor customer : Customer` (a stick figure), `lifeline :Server` (no name, only the type). A lifeline is declared outside the blocks; the columns follow the order of the declarations.

**Time goes down:** each message is a row, in the order of the code. Wombat does not move them: the order of the code is the order of time. That is why a sequence diagram has no `direction=`, `rank`, `place` or `align`.

**The messages:**

| Written | UML | Drawn |
|---|---|---|
| `a -> b : call(x)` | a call: a waits for the answer | a solid line, a filled head |
| `a ->> b : signal` | an asynchronous message: a goes on | a solid line, an open head |
| `return value` | the answer to the call whose block it is in | a dashed line back, an open head |
| `create a -> b : B()` | a creates b | a dashed line to the head of b, drawn at this row |
| `destroy b` | b ends | an X; its lifeline stops |
| `a -> a : check()` | a message to itself | a small loop |
| `a ->> * : log` | a lost message (nobody gets it) | the line ends at a black dot |
| `* ->> a : wake` | a found message (from nobody we know) | the line starts at a black dot |

**A call with a block** `{ … }` is the time the called lifeline works on it: Wombat draws an **activation bar** on it for the rows of the block. The messages it sends meanwhile go in the block. `return` goes last in the block.

**Fragments** are frames around some rows, with UML's operator in the corner:

| Written | Means |
|---|---|
| `alt [g] { … } else [h] { … }` | one of the parts, the first whose guard is true |
| `opt [g] { … }` | the part, only if the guard is true |
| `loop 1..3 [g] { … }` | the part again and again (at least 1, at most 3 times; `loop` alone: as long as the guard is true) |
| `par { … } and { … }` | the parts at the same time |
| `break [g] { … }` | the part, and then the rest of the enclosing fragment is skipped |
| `critical`, `neg`, `assert`, `strict`, `seq` | the other operators of UML |
| `ignore m1, m2 { … }`, `consider m1, m2 { … }` | the messages that do not count, or the only ones that count |

**`ref Login(customer)`** is a frame that stands for another sequence diagram. It covers the lifelines named in its parentheses, or the ones in `over=customer,web`.

**`note "Text." on cache`** puts a note beside the lifeline, at this row.

UML draws a sequence diagram in its frame, `sd` and the name: Wombat does too (`frame=off` leaves it out).

**What Wombat checks:** `return` is in the block of a call (`->`, not `->>`), once, at the end; nothing happens on a lifeline after its `destroy`, or before its `create`; `else` is only in `alt` and `and` only in `par`; a fragment holds messages; a loop's minimum is not above its maximum; a `ref` covers the lifelines it uses.

## Communication diagrams

<!-- file: examples/checkout-communication.wombat -->
<!-- picture: uml-communication -->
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

![The objects of the checkout joined by links, with numbered messages beside the links: 1 checkout, 1.1 place, 1.1.1 charge, 1.2 confirm, 1.3 showReceipt](img/uml-communication.svg)

The objects and their **links** (`a -- b`) are placed like a free diagram (`direction=right` works). Each **message** runs along a link, and is drawn as a small arrow beside the link with its number and text.

**The numbers** say the order: `1`, then `1.1` (sent while doing 1), then `1.1.1`, then `1.2`, then `2`. `2a` and `2b` run at the same time. After the number, a guard in brackets (`1.2 [ok]`) says when the message is sent, and `*[i=1..n]` says it repeats.

**What Wombat checks:** every message has a number, well formed and used once; a message runs along a link (`a -- b`).

## Not drawn yet

In a sequence diagram: messages that take time (slanted lines), gates on the frame, a lifeline that is a part of another, and a `return` in each part of an `alt`. In a communication diagram: a message from an object to itself. Wombat cannot yet turn a sequence diagram into a communication diagram.


Next: [the studio](07-the-studio.md), the page where you write and see a diagram.
