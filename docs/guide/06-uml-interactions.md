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

### Time, gates and parts

<!-- picture: uml-sequence-gates -->
```wombat
diagram uml sequence "Upload"
lifeline web : WebShop
lifeline log : Logger
lifeline store[2] : Store ref StoreInside

[ -> web : upload(file) {
  web ->> store delay=2 : save(file)
  web ->> log : saving(file)
  web -> log : check(file) {
    alt [ok] {
      return yes
    } else {
      return no
    }
  }
  web ->> ] : saved
  return done
}
```

![The frame sd Upload: upload(file) comes in from the left side of the frame to web; web sends save(file) to store, a slanted line that arrives two rows lower, while saving(file) and check(file) go to log; an alt answers yes or no; saved leaves through the right side of the frame, and done goes back to the left side](img/uml-sequence-gates.svg)

- **A message that takes time** arrives some rows lower: `web ->> store delay=2 : save(file)`. The line is slanted, and the rows in between hold other messages.
- **A gate** is a message from outside the frame, or out of it: `[ -> web : upload(file)` comes in from the left side, `web ->> ] : saved` leaves by the right side. The answer of a call through a gate (`return done`) goes back to the frame. Gates need the frame: with `frame=off` they are an error.
- **A part chosen among many:** `lifeline store[2] : Store`, with the selector in brackets. **`ref StoreInside`** after the type says that the inside of this lifeline is drawn in another diagram.
- **A return in each part of an `alt`:** in the block of a call, each part of an `alt` may end with its own `return`. Then nothing comes after the `alt` in the block.

**What Wombat checks:** `return` is in the block of a call (`->`, not `->>`), once, at the end (or once in each part of an `alt`); nothing happens on a lifeline after its `destroy`, or before its `create`; `else` is only in `alt` and `and` only in `par`; a fragment holds messages; a loop's minimum is not above its maximum; a `ref` covers the lifelines it uses.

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

**A link of an object to itself** (`cart -- cart`) is a small loop on its side, for the messages an object sends itself: `1.1 cart -> cart : total()`.

**What Wombat checks:** every message has a number, well formed and used once; a message runs along a link (`a -- b`).

### From a sequence diagram

`wombat checkout.wombat --to-communication -o checkout-links.wombat` writes the communication diagram of a sequence diagram: an object for each lifeline, one link for each pair of lifelines that talk, and the messages numbered as they nest. The messages in the block of message 1 are 1.1, 1.2…; the guard of an `alt` or an `opt` goes before the message (`1.2 [ok]`), and a loop adds `*` (`1.1.2 *[not charged]`). Returns are left out (a communication diagram does not draw them), and so are gates, lost and found messages, with a warning. Without `-o`, it prints the diagram.

## Interaction overview diagrams

An interaction overview diagram is the flow of an activity whose steps are interactions: the big picture of a use, with a small sequence diagram for each step.

<!-- picture: uml-overview -->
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

![The flow starts at a black dot and goes to a frame "ref Log in", then to the frame "sd Browse", a small sequence diagram where the user searches the shop and gets products. A decision goes back to Browse when the user keeps looking, or on to "sd Buy", where the user checks out and the shop charges the bank; then the flow ends](img/uml-overview.svg)

- `ref login "Log in"` is a step drawn as a frame with `ref`: an interaction drawn somewhere else.
- `interaction browse "Browse" { … }` is a small sequence diagram written in place, with the words of a sequence diagram (`lifeline`, `actor`, messages, `return`, fragments). It is drawn in its own frame `sd`, and its mistakes are shown at their lines in this file.
- The flow between the steps is the one of an activity diagram: `initial`, `final`, `decision` (with guards), `merge`, `fork` and `join`, and lines `->`.

**What Wombat checks:** the rules of the flow of an activity diagram, and in each interaction the rules of a sequence diagram; an interaction has a block.

## Timing diagrams

A timing diagram shows how the state of each part changes over time. Each lifeline is a band across the page, with its states at the side; its line steps from one state to the next along the time axis at the bottom.

<!-- picture: uml-timing -->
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

![Three bands. The virus steps down from Dormant at 0 to Propagation at 10, Triggering at 25 and Execution at 35, and ends with an X at 45; a measure from 10 to 25 says 5..20. At 25 an arrow "attack" goes down to the system, which goes from Idle to Infected at 30; a dashed arrow "done" goes back from 38 to 42. The load is a row of hexagons, 10% then 95%. The axis at the bottom has a number at each time](img/uml-timing.svg)

- `lifeline virus : Virus { Dormant, Propagation, … }` is a band with its states, top to bottom. It starts in its first state at time 0.
- `lifeline load : Load values` is a lifeline of values, drawn as a row of hexagons with the value inside.
- `at 10 virus is Propagation`: from that time, the lifeline is in that state (or has that value). A time is a number, and the lines may come in any order.
- `at 25 virus ->> system : attack` is a message at that time. `at 38..42` makes it arrive later. `->` is a call, `->>` a signal, `-->` a reply.
- `duration virus 10..25 "{5..20}"` is a duration constraint: a measure under the band, with its text.
- `at 45 destroy virus` ends the lifeline with an X, and `until 50` is where the axis ends (without it, a little after the last time).

Time always goes right: `direction=` is not used. Every time the code uses gets a number on the axis.

**What Wombat checks:** a state the lifeline has ("Did you mean …?"), one change of a lifeline at a time, nothing after its `destroy`, times that are numbers, `T..U` with U after T, and `until` after the last time.

## Not drawn yet

In a sequence diagram: a lifeline drawn with its own parts inside (a decomposition is only named, with `ref`), and the duration and time constraints written beside the messages (`{0..2s}`). Wombat turns a sequence diagram into a communication diagram, not the other way.


Next: [the studio](start/03-the-studio.md), the page where you write and see a diagram.
