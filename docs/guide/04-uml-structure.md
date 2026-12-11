# UML: the structure of a system

UML is the common language of software diagrams. Wombat draws it strictly: the shapes, the lines and the heads are UML's (UML 2.5, as [uml-diagrams.org](https://www.uml-diagrams.org/) shows them), and what UML does not allow is an error that says what to write instead.

This chapter covers the five diagrams of the **structure**: what a system is made of.

| First line | Shows |
|---|---|
| `diagram uml class` | classes, interfaces, data types, enumerations, and how they relate |
| `diagram uml object` | objects (instances) and the links between them, at one moment |
| `diagram uml package` | packages and their dependencies |
| `diagram uml component` | components and the interfaces they provide and require |
| `diagram uml deployment` | nodes, devices, execution environments and the artifacts on them |

Three things are the same in all of them:

- **every name is declared** before it is used in a line (`class Order`, `node db`). A name that is not declared is an error, with "did you mean…?". The declaration may come after the line that uses it.
- **`<<keyword>>`** (or `«keyword»`) after a name or a line adds a stereotype: `class Order <<entity>>`, `A ..> B <<use>>`.
- **`frame=on`** on the first line draws the UML frame around the diagram, with its kind and name in the tab: `diagram uml class "Shop" frame=on`.

The rest of the language is the same as in [free diagrams](free/README.md): `note`, `style`, `rank same`, `place`, `align`, `direction=right`.

## Class diagrams

<!-- picture: uml-class -->
```wombat
diagram uml class "Shop"

abstract class Party {
  - id : UUID {readOnly}
  + name : String
}
class Customer {
  + email : String [0..1]
  / age : Integer
  + register(in email : String) : Customer
  static + count : Integer = 0
}
interface Payable { + pay(amount : Money) : Receipt }
enum OrderStatus { open, paid, shipped }
class Order {
  #status : OrderStatus
}

Customer --|> Party
Order ..|> Payable
Customer "1" -- "0..* +orders" Order : places >
```

![A class diagram: Customer under the abstract class Party with a triangle up to it, the association places from Customer to Order, Order with a dashed triangle to the interface Payable, and the enumeration OrderStatus](img/uml-class.svg)

**The elements:** `class`, `abstract class` (its name in italics), `interface`, `datatype`, `primitive`, `enum`. A template has its parameters after the name: `class List<T>` (drawn in the dashed box at the corner).

**The members** go in the block, one per line (or on one line, separated by `;`). Wombat draws them as you write them:

- an attribute: `+ name : Type [multiplicity] = default {properties}`;
- an operation: `+ name(in param : Type) : Return` (the directions are `in`, `out`, `inout`, `return`);
- the visibility is `+` public, `-` private, `#` protected, `~` package. **`#name` with no space is protected; `# ` with a space starts a comment.**
- `/` before a name: derived. `static` before a member: underlined. `abstract` before an operation: in italics.

The attributes go in the first compartment, the operations in the second. An enumeration lists its literals: `enum OrderStatus { open, paid, shipped }`.

**The lines:**

| Written | UML calls it | Drawn |
|---|---|---|
| `A -- B` | association | a line; its name in the middle, `>` at the end of the name for the reading direction |
| `A --> B` | association you can navigate to B | an open arrowhead at B (`x--` marks an end you cannot navigate) |
| `A o-- B` | aggregation (A is the whole) | a hollow diamond at A |
| `A *-- B` | composition (A is the whole) | a filled diamond at A |
| `A --|> B` | generalization (B is the general one) | a hollow triangle at B |
| `A ..|> B` | realization (B is an interface) | dashed, a hollow triangle at B |
| `A ..> B` | dependency | dashed, an open arrowhead at B; add `<<use>>`, `<<create>>`… |
| `A +-- B` | containment (A owns B) | a circle with a cross at A |

**The ends of a line** take a multiplicity and a role, in quotes beside the operator: `Customer "1" -- "0..* +orders" Order`. The multiplicity goes on one side of the line, the role on the other. A multiplicity is `1`, `*`, `0..1`, `1..*` or `2..5`.

**An association class** sits beside its association, joined by a dashed line: `Student "*" -- "*" Course class=Enrollment`.

**An association of three or more classes** is a diamond with a line to each: `association Booking : Room, Guest, Period`.

**A qualifier** is a key that picks the other end: a bank and an account number give one person. It is a small box on the side of the class, and the line leaves from that box:

<!-- picture: uml-qualifiers -->
```wombat
diagram uml class "Bank accounts"
class Bank
class Person
class Account
Bank [account : Number] "*" -- "0..1" Person : holder
Bank [id] -- "1" Account
```

![The class Bank with two small boxes on its bottom border, "account : Number" and "id". From the first, a line goes to Person, with * near the box and 0..1 near Person; from the second, a line to Account](img/uml-qualifiers.svg)

The brackets go right after the class they belong to (`Bank [account : Number] -- …`), or right before it at the other end (`… -- [id] Bank`). A class with qualifiers grows to hold them side by side.

**A generalization set** groups the subclasses of one class and says two things about them: `complete` (every Party is a Person or a Company) or `incomplete`, and `disjoint` (never both) or `overlapping`. **An information flow** is a dependency with `<<flow>>`: the text names what goes from one to the other, beside a small black triangle in the middle of the line.

<!-- picture: uml-generalization-set -->
```wombat
diagram uml class "Parties"
abstract class Party
class Person
class Company
class Shop
class Customer
generalization Party {disjoint, complete} { Person; Company }
Customer ..> Shop <<flow>> : Order, Payment
```

![Person and Company share one triangle up to the abstract class Party, with {disjoint, complete} beside the triangle. A dashed line goes from Customer to Shop, with a black triangle in its middle and the text «flow» Order, Payment](img/uml-generalization-set.svg)

The classes of a set go in its block, on one line (`{ Person; Company }`) or one per line.

**What Wombat checks:** a qualifier is on an association, one at each end at most; a generalization set says `complete` or `incomplete` and `disjoint` or `overlapping` once; only one end of a line has a diamond; the whole of a composition is `1` or `0..1`; a generalization does not go in a circle; a realization points to an interface; a class that implements an interface uses `..|>`, not `--|>`; a multiplicity is well formed; an enumeration lists names; a dependency keyword (`<<use>>`) is on a dashed line. A class with an abstract operation gets a warning until it is written `abstract class`.

**The layout:** the general class goes above, the whole above its parts. Several subclasses of one class share one triangle.

## Object diagrams

<!-- picture: uml-object -->
```wombat
diagram uml object "One order"

object alice : Customer { email = "alice@example.org" }
object order1 : Order {
  total = 30.00
  status = paid
}
object : OrderLine { quantity = 2 }

alice -- order1 : places >
order1 *-- :OrderLine
```

![Three objects: alice : Customer, linked by places to order1 : Order, which owns an :OrderLine (a filled diamond); each shows the values of its attributes](img/uml-object.svg)

An object is `name : Class`, underlined. Without a name (`object : OrderLine`), a line names it `:OrderLine`. The block holds the values: `name = value`.

**Checks:** a link between objects has no multiplicity (a role is fine); objects have no generalization.

## Package diagrams

<!-- picture: uml-package -->
```wombat
diagram uml package "Shop" frame=on

package shop {
  package sales
  package billing
}
package util
package base
model domain "Domain model"
shop +-- domain

sales ..> billing <<import>>
sales ..> util <<access>>
billing ..> base <<merge>>
```

![The frame pkg Shop: the package shop holds sales and billing; sales imports billing and accesses util, billing merges base, and Domain model hangs from shop by a circle with a cross](img/uml-package.svg)

A package with nothing inside is a folder with its name in the middle. A package with a block holds what is inside it, and its name goes on the tab. A `model` has a small triangle.

**The lines:** `..>` with `<<import>>` (public), `<<access>>` (private), `<<merge>>` or `<<use>>`; `+--` for a member drawn outside its owner. A line to a package with contents stops at its border. A dependency from an element to the package that holds it is drawn to the package's border, from inside: `Order ..> sales <<use>>`, with Order inside sales.

**Checks:** `<<import>>` and `<<access>>` go from a package; `<<merge>>` joins two packages; packages are not joined by associations; an element is inside its package's block or joined with `+--`, not both.

## Component diagrams

<!-- picture: uml-component -->
```wombat
diagram uml component "Shop"

component Web {
  port http : HTTP
  requires IOrders
}
component Orders <<service>> {
  provides IOrders
  requires IPayments
}
component Bank { provides IPayments }

Web -- Orders : IOrders
Orders -- Bank : IPayments
```

![Three components one under the other: Web with a port, Orders, Bank; each pair joined by a ball and socket, IOrders and IPayments](img/uml-component.svg)

A component is a box with the component icon. Inside its block:

- `provides IOrders`: an interface it offers, drawn as a ball on a short line;
- `requires IPayments`: an interface it needs, drawn as a cup;
- `port http : HTTP`: a small square on its border. A line can start at a port: `Web.http -- Proxy`.

**Delegation:** a port passes what comes in to a part inside the component, the one that does the work: `Web.http --> Search <<delegate>>`, with Search in the block of Web. The arrow goes from the port, on the border, down to the part. A line from outside to the same port meets it at the same square: `Browser --> Web.http`.

**An assembly** joins a component that requires an interface to one that provides it: `Web -- Orders : IOrders` is drawn as the ball inside the cup. Wombat checks that one end requires the interface and the other provides it.

A component with other components (or classes) in its block holds them, as its parts: `component Shop { component : Search }`. A part without a name is `:Search` (not underlined).

## Deployment diagrams

<!-- picture: uml-deployment -->
```wombat
diagram uml deployment "Shop"

device phone "Phone" <<mobile>>
node server "App server" {
  environment jvm "JVM" {
    artifact shop "shop.war" <<executable>>
  }
}
node db "Database server"
component Orders

phone "*" -- "1" server : HTTPS
server -- db : TCP/IP
shop ..> Orders <<manifest>>
```

![A phone node linked by HTTPS to the App server node, which holds the JVM, which holds the artifact shop.war; the App server is linked to the Database server, and shop.war manifests the component Orders](img/uml-deployment.svg)

A `node`, a `device` and an execution `environment` are 3D boxes; an `artifact` (a file) has the page icon. What is in a node's block is deployed on it. An instance is underlined: `node s1 : Server`.

**The lines:** `--` is a communication path (with multiplicities and a name); `..>` with `<<deploy>>` (from an artifact to a node) or `<<manifest>>` (from an artifact to the component it is the file of).

**Checks:** a node holds nodes, devices, execution environments and artifacts; a component is not deployed directly (an artifact manifests it); `<<deploy>>` goes from an artifact to a node.

## Composite structure diagrams

A composite structure diagram shows what is inside a class while it works: its **parts**, the **connectors** between them, and its **ports**.

<!-- picture: uml-composite -->
```wombat
diagram uml composite "A car"

class Car {
  port ignition : Key
  part engine : Engine
  part gearbox : Gearbox
  part wheels : Wheel [4]
  engine -- gearbox : shaft
  gearbox -- wheels : axle
}
class Driver
Driver --> Car.ignition
Car.ignition --> engine <<delegate>>

collaboration Observer {
  role subject : Subject
  role watcher : Observer [*]
  subject -- watcher : notifies
}
```

![The class Car holds three parts, engine : Engine, gearbox : Gearbox and four wheels, joined by the connectors shaft and axle; the driver comes in through the port ignition on its border, which delegates to the engine. Beside it, the collaboration Observer, a dashed ellipse, with its roles subject and watcher](img/uml-composite.svg)

- `part engine : Engine` is a part: a box with its name and type, not underlined (it is not an object, but the role an object plays inside the class). A multiplicity goes after it: `part wheels : Wheel [4]`.
- In this diagram, the block of a class holds its parts and ports, and the lines between its parts (connectors). Its members go in a class diagram.
- `port ignition : Key` is a square on the border. A line from outside goes to the port (`Driver --> Car.ignition`), and the port **delegates** to the part that does the work (`Car.ignition --> engine <<delegate>>`): the two lines meet at the same square.
- **A collaboration** is a dashed ellipse with its **roles**: the parts that work together for one purpose, as in a design pattern. `role watcher : Observer [*]`.

**Checks:** a part is inside a class or a component, a role inside a collaboration; a multiplicity is well formed.

## Profile diagrams

A profile adds a team's own words to UML: a **stereotype** is a new kind of an element of UML (a **metaclass**), with values of its own (its **tagged values**). A model then uses the profile.

<!-- picture: uml-profile -->
```wombat
diagram uml profile "Persistence"

profile Persistence {
  stereotype Entity {
    table : String
  }
  stereotype Id
  stereotype Column {
    name : String
    length : Integer = 255
  }
  metaclass Class
  metaclass Property
  Entity --> Class : {required}
  Id --> Property
  Column --> Property
}
package shop {
  class Order <<Entity>>
}
shop ..> Persistence <<apply>>
```

![The profile Persistence holds the stereotypes Entity (with table : String), Id and Column (with name and length); Entity extends the metaclass Class, marked {required}, and Id and Column extend Property, each with a line ending in a filled triangle. The package shop, whose class Order is an «Entity», applies the profile with a dashed arrow «apply»](img/uml-profile.svg)

- `profile Persistence { … }` is a package with «profile». Inside: `stereotype Entity { table : String }`, a class with «stereotype», its tagged values in its block; `metaclass Class`, with «metaclass».
- **An extension** goes from a stereotype to the metaclass it extends: `Entity --> Class`, drawn as a solid line with a **filled** triangle. `: {required}` says every element of that metaclass must have the stereotype.
- A package uses the profile with `shop ..> Persistence <<apply>>`, and its elements carry the stereotypes: `class Order <<Entity>>`.

**Checks:** a metaclass is extended by stereotypes only, with the arrow toward the metaclass and no multiplicity; `<<apply>>` goes from a package to a profile.

A line to a group is laid out to the first box declared inside it: declare the boxes at the top of the group first (here the stereotypes), or a text on the line may fall inside the group.

## From PlantUML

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

## Not drawn yet

The lines of an association class (its own lines, to other classes). Wombat says so with an error, and what to write for now.


Next: [UML: what a system does](05-uml-behavior.md), the use cases, activities and state machines.
