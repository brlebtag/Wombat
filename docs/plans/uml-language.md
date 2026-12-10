# The UML sub-language

Part of the [proposal](proposal.md). This is the notation of each UML diagram kind, taken from [uml-diagrams.org](https://www.uml-diagrams.org/) (UML 2.5), and a first draft of how each thing is written in Wombat. It is a draft: the words can change before stage 3, the rules cannot (they are UML's).

How to read it: for each kind, **what you write**, **what Wombat draws**, **what Wombat checks** (the rules that make it a strict sub-language) and **how it is laid out**.

## The kinds, in order

| Kind | First line | UML frame | Engine | Stage |
|---|---|---|---|---|
| Class | `diagram uml class` | `class` | layered | 3 |
| Object | `diagram uml object` | `object` | layered | 3 |
| Package | `diagram uml package` | `pkg` | layered | 3 |
| Component | `diagram uml component` | `cmp` | layered, with ports | 3 |
| Deployment | `diagram uml deployment` | `dep` | layered, with nesting | 3 |
| Use case | `diagram uml usecase` | `uc` | layered, actors on the sides | 4 |
| Activity | `diagram uml activity` | `act` | layered, with swimlanes | 4 |
| State machine | `diagram uml state` | `stm` | layered, with regions | 4 |
| Sequence | `diagram uml sequence` | `sd` | columns and rows | 5 |
| Communication | `diagram uml communication` | `sd` | layered | 5 |
| Composite structure, timing, interaction overview, profile, information flow | | | | later |

## Shared by every kind

| Thing | Written | Drawn |
|---|---|---|
| Stereotype or keyword | `<<entity>>` (or `«entity»`) after the name; several: `<<entity, auditable>>` | `«entity»` above the name |
| Constraint | `{readOnly}` inside a label; `{xor}` as an option on two edges | the text in braces, on the element or on a dashed line between two edges |
| Note | `note "text" on Order` or `note n1 "text"` and `n1 .. Order` | a box with a folded corner, a dashed line to what it explains |
| Visibility | `+` public, `-` private, `#` protected, `~` package | the same signs |
| Multiplicity | `[0..1]` in a member; `"1..*"` at the end of a line | `1..*` near the end of the line |
| Frame | `frame=on` in the diagram line | a rectangle with the tab `class Shop`, `uc Shop`, `sd Checkout`… |
| Colors | `style name fill=… stroke=…` and `style=name` | only colors and line widths change; the shapes and the heads stay UML's |

**Checks shared by every kind:** every name must be declared (with "did you mean…?"); a line kind exists only if this diagram kind allows it; `<<…>>` keywords that change meaning (`<<include>>`, `<<extend>>`, `<<import>>`, `<<deploy>>`…) are checked against where they are used; an element that belongs to another kind (an actor in a class diagram) is a warning, not an error, because UML allows mixing.

## Class diagram

**What you write:**

```
diagram uml class "Shop"

abstract class Party {
  - id : UUID {readOnly}
  + name : String
}
class Customer {
  + email : String [0..1]
  / age : Integer                      # "/" is a derived attribute
  + register(in email : String) : Customer
  static + count : Integer = 0
}
interface Payable { + pay(amount : Money) : Receipt }
datatype Money {
  amount : Decimal
  currency : String
}
enum OrderStatus { open, paid, shipped }
class List<T> { … }                    # a template: T goes in the dashed box at the corner
class Bank

Customer --|> Party
Order ..|> Payable
Customer "1" -- "0..* +orders" Order : places >
Order "1" *-- "1..* +lines {ordered}" OrderLine
Library o-- Book
Bank [account : Number] -- "0..1" Person      # a qualifier
Student "*" -- "*" Course class=Enrollment    # an association class
association Booking : Room, Guest, Period     # an n-ary association (the big diamond)
Order ..> Clock <<use>>
```

**Members**, as UML writes them:
- attribute: `visibility [/]name : Type [multiplicity] = default {properties}`;
- operation: `visibility name(direction param : Type = default, …) : Return {properties}`, with `in`, `out`, `inout`;
- `static` underlines the member; `abstract` (on a class or an operation) makes the name italic; `...` as the last line says there is more.

**Lines:**

| Written | UML name | Drawn |
|---|---|---|
| `A -- B` | association | solid line; name in the middle, a small triangle for `>` (the reading direction); role names and multiplicities at the ends |
| `A --> B` | association, navigable toward B | open arrowhead at B (`x--` marks an end as not navigable) |
| `A o-- B` | shared aggregation | hollow diamond at A (the whole) |
| `A *-- B` | composition | filled diamond at A (the whole) |
| `A --|> B` | generalization | hollow triangle at B (the general one) |
| `A ..|> B` | interface realization | dashed, hollow triangle at B |
| `A ..> B` | dependency (`<<use>>`, `<<create>>`, `<<call>>`, `<<send>>`, `<<instantiate>>`, `<<derive>>`, `<<refine>>`, `<<trace>>`) | dashed, open arrowhead at B, the keyword in the middle |

**Checks:** only one end of a line can have a diamond; a composition's whole end is `1` or `0..1`; generalization cannot make a cycle; realization points to an `interface`; an enum's literals are names only; a multiplicity is well formed (`0..1`, `1..*`, `*`, `2`, `2..5`), with lower ≤ upper.

**Layout:** generalization and realization decide the layers, with the general one **above**; composition puts the whole above its parts; associations follow with less weight. Several subclasses of one class share one triangle (the "tree" style) by default; `tree=off` gives one arrow each.

## Object diagram

```
diagram uml object
object alice : Customer { email = "a@x.org" }
object : Order { total = 30 }        # an anonymous object
alice -- order1 : places
```

Drawn as boxes with the name **underlined** (`alice : Customer`), the values in a compartment, links as solid lines. **Checks:** a link has no multiplicity; when the classes are known (an `include` of the class diagram, later), the link must match an association.

## Package diagram

```
diagram uml package
package shop {
  package sales
  package billing
}
model "Shop model" { … }               # a model: the package with a small triangle
sales ..> billing <<import>>
sales ..> util <<access>>
sales ..> base <<merge>>
```

Drawn as the folder shape, the name on the tab when it has contents. Lines: `<<import>>` (public), `<<access>>` (private), `<<merge>>`, `<<use>>`, all dashed with an open arrowhead; `pkg +-- member` draws the circle with the cross (the member outside the box). **Checks:** `<<import>>`, `<<access>>` and `<<merge>>` connect packages (or a package and an element, for import); a package cannot contain itself.

## Component diagram

```
diagram uml component
component Web {
  port http : HTTP
  requires IOrders
}
component Orders <<service>> {
  provides IOrders
  requires IPayments
  class OrderRepository                # white box: what realizes it, inside
}
component Bank { provides IPayments }

Web -- Orders : IOrders                # assembly: drawn as ball and socket
Orders -- Bank : IPayments
Shop.api -- Orders.api                 # delegation: from an outer port to an inner one
```

Drawn as a box with the small component icon; ports as small squares on the border; `provides` as a ball, `requires` as a socket. **Checks:** an assembly links a component that requires the interface to one that provides it; a delegation goes from a port of the outer component to a port or part inside it; a ball-and-socket only on a port with a single interface.

## Deployment diagram

```
diagram uml deployment
device phone "Phone" <<mobile>>
node server "App server" {
  environment jvm "JVM" <<container>> {
    artifact shop "shop.war" <<executable>>
  }
}
node db "Database server"

phone -- server : HTTPS
server -- db : TCP/IP
shop ..> Orders <<manifest>>
```

Drawn as 3D boxes for nodes, devices and execution environments, the document icon for artifacts, and an instance underlined (`s1 : Server`). Lines: communication path (solid, with a name and multiplicities), `<<deploy>>` (dashed arrow from the artifact to the target, or the artifact drawn inside the node), `<<manifest>>`. **Checks:** a node's parts are nodes; an artifact is not deployed onto an artifact; a component is not deployed directly (it is manifested by an artifact).

## Use case diagram

```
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

Drawn as stick figures (a box with `«actor»` when `icon=off`), ellipses for use cases, the extension points in a compartment of the ellipse, the subject as a rectangle with the name at the top left, and the condition of an `<<extend>>` in a note on the line. **Checks:** `<<include>>` and `<<extend>>` only between use cases; `at=` must name a point of the extended use case; associations are binary and connect an actor to a use case; generalization only actor to actor or use case to use case; actors cannot be inside the subject.

**Layout:** the subject is a group; the main actors on its left, secondary ones (other systems) on its right; parents above children.

## Activity diagram

```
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
  action wait "Notify the delay"
  merge after
  object order "Order [paid]"
}
partition Bank {
  action charge "Charge card"
}

start -> place -> check -> stock
stock -> charge [in stock]
stock -> wait [else]
charge -> order -> ship -> after
wait -> after
after -> done
```

Nodes: `initial` (solid dot), `final` (bull's eye), `flowfinal` (circle with an X), `action` (rounded box; `call` adds the rake), `decision` and `merge` (diamond), `fork` and `join` (thick bar), `object` (box, the state in brackets), `send` (convex pentagon), `accept` (concave pentagon), `wait "every hour"` (hourglass), pins as `action place "Place order" in=cart out=order`. Lines: `->` for control and object flow, `[guard]` after the target, `weight=`. **Checks:** a decision has one line in and guarded lines out, at most one `[else]`; a fork has one line in, a join one line out; the initial node has no line in; a final node has no line out.

**Layout:** top to bottom (`direction=right` for the other way); partitions are columns (rows with `direction=right`), and every node stays in its column; fork and join bars across the branches they open and close.

## State machine diagram

```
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

Transitions follow UML's `trigger [guard] / effect`. States are rounded boxes with an internal compartment (`entry`, `do`, `exit`, and internal transitions); a composite state holds its states, and `region` splits it with dashed lines; `state Pay : PaymentMachine` is a submachine. Pseudostates: `initial`, `final`, `terminate` (X), `choice` (diamond), `junction` (small dot), `fork` and `join` (bars), `history` (H), `deephistory` (H*), `entrypoint` and `exitpoint` (small circles on the border). **Checks:** one initial per region; the line out of an initial has no trigger and no guard; fork and join have no guards or triggers; at most one history of each kind per composite state; nothing leaves a final state.

**Layout:** from the initial state to the final one, top to bottom; composite states as groups, regions stacked or side by side; a transition to the same state is a small loop.

## Sequence diagram

```
diagram uml sequence "Checkout"

actor customer : Customer
lifeline web : WebShop
lifeline orders : OrderService
lifeline bank : PaymentGateway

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
ref Login(customer)
```

| Written | UML | Drawn |
|---|---|---|
| `a -> b : m(x)` | synchronous call | solid line, filled arrowhead; with a block `{ }`, an activation bar on b for the length of the block |
| `a ->> b : m` | asynchronous message | solid line, open arrowhead |
| `return v` | reply | dashed line, open arrowhead, back to the caller |
| `create a -> b : B()` | create message | dashed line to the head of b, drawn at this height |
| `destroy b` | destruction | a big X; b ends here |
| `a ->> * : ping` / `* ->> a : wake` | lost / found message | a small filled dot at the end / at the start |

Fragments are blocks with UML's operators: `alt [g] { } else [g] { }`, `opt [g]`, `loop min..max [g]`, `par { } and { }`, `break [g]`, `critical`, `neg`, `assert`, `strict`, `seq`, `ignore {m1, m2}`, `consider {m1, m2}`, and `ref Name(args)`. **Checks:** `return` only inside a call block, and only once; nothing on a lifeline after its `destroy`; `else` only in `alt`; a loop's minimum is not above its maximum; a `ref` covers the lifelines it uses.

**Layout:** lifelines are columns in the order they are declared (`order=auto` lets Wombat shorten the messages); each message is a row, in text order; time goes down. Fragments span the columns they touch.

## Communication diagram

```
diagram uml communication
object web : WebShop
object orders : OrderService
web -- orders
1 web -> orders : place(cart)
1.1 orders -> bank : charge(total)
2 [ok] web -> mail : confirm()
```

Objects with links, and numbered messages as small arrows along the links. The numbers follow UML (`2.1` after `2`, `2a` and `2b` at the same time, `*[i=1..n]` for repetition). **Checks:** a message runs along a declared link; the numbers are unique and well formed. Later, Wombat can turn a sequence diagram into this one.

## Later

- **Composite structure:** parts inside a class (`part engine : Engine [4]`), ports, connectors, and collaborations as dashed ellipses.
- **Timing:** lifelines as horizontal bands on a time axis, the state as a step line; its own engine.
- **Interaction overview:** an activity whose nodes are `ref` frames and small sequence diagrams.
- **Profile:** `<<stereotype>>`, `<<metaclass>>`, and the extension line (solid, **filled** triangle), which gets its own arrow then.
- **Information flow:** the dashed `<<flow>>` line with the item names.

## Sources

The pages read on uml-diagrams.org, in December 2026: the diagram overview; the class, interface, data type, operation, property, multiplicity, visibility, nested classifier, association, aggregation, composition, generalization, dependency, abstraction, realization, constraint and template pages; object; the package overview and reference, model, element import, package import and package merge; component, component realization and port; composite structure, part, connector, collaboration and collaboration use; the deployment overview and artifact; profile, stereotype, metaclass, extension and profile application; information flow; the use case diagram, use case, actor, subject, include, extend and actor association pages; activity diagrams, actions, objects and controls; state machine and protocol state machine diagrams; sequence diagrams, interaction, message and combined fragment; communication, timing and interaction overview diagrams.

Where the site was silent (the qualifier, the note, the short frame headings other than `dep`), the notation is the UML 2.5 specification's.
