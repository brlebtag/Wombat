<!-- diagram: uml class -->
# Class diagrams

A class diagram shows the **types** of a system and how they relate: which classes there are, what each one holds (attributes) and does (operations), and which ones know, own or extend which. It is the most used UML diagram: for the model of a domain (customers, orders, payments), and for the design of a program.

## At a glance

<!-- picture: uml/class-glance -->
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

![Customer under the abstract class Party with a triangle up to it, the association places from Customer to Order, Order with a dashed triangle to the interface Payable, and the enumeration OrderStatus](../img/uml/class-glance.svg)

## Your first one

<!-- picture: uml/class-first -->
```wombat
diagram uml class "Library"
class Book {
  + title : String
  + borrow() : Boolean
}
class Member
Member -- Book : borrows >
```

![Two classes: Book, with the attribute title and the operation borrow, and Member, joined by the association borrows](../img/uml/class-first.svg)

- `class Book { … }` declares a class. Its **block** holds its members, one per line. A class without a block is a box with its name.
- `+ title : String` is an **attribute**, `+ borrow() : Boolean` an **operation**. Wombat puts the attributes in the first compartment and the operations in the second.
- `Member -- Book : borrows >` is an **association**: a member and a book know each other. The `>` after its name says which way to read it ("a member borrows a book").

## The kinds of class

<!-- picture: uml/class-kinds -->
```wombat
diagram uml class "Kinds" direction=right
class Order
abstract class Shape
interface Payable
datatype Money { amount : Decimal; currency : String }
primitive Percent
enum Color { red, green, blue }
class List<T> { + add(item : T) }
```

![Seven boxes: the class Order; the abstract class Shape with its name in italics; «interface» Payable; «dataType» Money with two attributes; «primitive» Percent; «enumeration» Color with its three literals; and the template List with T in a dashed box at its top right corner](../img/uml/class-kinds.svg)

| Written | What it is |
|---|---|
| `class` | a class: things with an identity (two orders with the same values are still two orders) |
| `abstract class` | a class with no objects of its own, only of its subclasses; its name is in italics |
| `interface` | a promise of operations, that classes realize |
| `datatype` | a value without identity: two `Money` of 10 EUR are the same |
| `primitive` | a basic value, with no parts: `Integer`, `Percent` |
| `enum` | a list of names: its **literals** go in the block, separated by commas |
| `class List<T>` | a **template**: its parameters go after the name, between `<` and `>` |

The members can go on one line, separated by `;`, as in `Money`.

## Attributes

<!-- picture: uml/class-attributes -->
```wombat
diagram uml class "Attributes"
class Customer {
  + name : String
  - id : UUID {readOnly}
  # level : Integer = 1
  ~ notes : String [0..*]
  / age : Integer
  static + count : Integer = 0
}
```

![The class Customer with six attributes: a public name, a private id with {readOnly}, a protected level with = 1, a package notes with the multiplicity 0..*, a derived age with a slash, and an underlined static count](../img/uml/class-attributes.svg)

An attribute is `visibility name : Type [multiplicity] = default {properties}`; only the name is required.

- **Visibility:** `+` public, `-` private, `#` protected, `~` package. **`#level` and `# level` are both protected inside a block; but `#` at the start of a line outside a block starts a comment.**
- **Multiplicity:** how many values, in brackets: `[0..1]` (maybe none), `[0..*]` (any number), `[1..*]` (at least one).
- **Default:** `= 1`, the value at the start.
- **Properties:** in braces, `{readOnly}`, `{unique}`, `{ordered}`.
- **`/`** before the name: **derived**, computed from other values (the age from the birth date).
- **`static`** before the member: it belongs to the class, not to each object. It is underlined.

## Operations

<!-- picture: uml/class-operations -->
```wombat
diagram uml class "Operations"
abstract class Shape {
  + area() : Real
  abstract + draw(inout canvas : Canvas)
  + move(in dx : Integer, in dy : Integer)
  static + unit() : Shape
}
```

![The abstract class Shape with four operations: area returns Real, draw in italics with an inout canvas, move with two in parameters, and an underlined static unit](../img/uml/class-operations.svg)

An operation is `visibility name(parameters) : Return`. Each parameter is `direction name : Type`, the direction being `in` (the default), `out`, `inout` or `return`. `abstract` before it: it has no body here, and it is in italics; a class with an abstract operation must be an `abstract class`.

## Associations

<!-- picture: uml/class-associations -->
```wombat
diagram uml class "Associations"
class Customer
class Order
class Address
class Product
Customer "1" -- "0..* +orders" Order : places >
Customer --> Address
Order x--> Product
```

![Customer joined to Order by the association places, with 1 near Customer and 0..* +orders near Order; an arrow from Customer to Address; and from Order to Product, a line with a cross at Order and an arrow at Product](../img/uml/class-associations.svg)

- `--` is an **association**: objects of the two classes know each other. Its name goes after ` : `, with `>` or `<` for the reading direction.
- The **ends** take a multiplicity and a role, in quotes next to the class: `"0..* +orders"` means "an order list called `orders`, of zero or more". The multiplicity goes on one side of the line, the role on the other.
- `-->` is **navigable**: from a customer you can reach the address (not the other way, or it is not said).
- `x-->`: the end with the `x` is **not navigable**: from a product you cannot reach the order.

A multiplicity is `1`, `*`, `0..1`, `1..*` or a range like `2..5`.

## Aggregation and composition

<!-- picture: uml/class-wholes -->
```wombat
diagram uml class "Wholes and parts"
class Order
class OrderLine
class Team
class Player
Order "1" *-- "1..*" OrderLine
Team o-- "0..*" Player
```

![Order above OrderLine, joined by a line with a filled diamond at Order; Team above Player, joined by a line with a hollow diamond at Team](../img/uml/class-wholes.svg)

- `*--` is a **composition**: the order owns its lines; they live and die with it. The filled diamond is at the whole.
- `o--` is an **aggregation**: the team groups players, but a player can exist without it, or move to another team. The hollow diamond is at the whole.

The whole goes above its parts.

## Generalization and realization

<!-- picture: uml/class-generalization -->
```wombat
diagram uml class "Kinds of payment"
abstract class Payment
class Card
class Transfer
interface Refundable
Card --|> Payment
Transfer --|> Payment
Card ..|> Refundable
```

![Card and Transfer below the abstract class Payment, sharing one hollow triangle up to it; a dashed line with a hollow triangle from Card to the interface Refundable](../img/uml/class-generalization.svg)

- `--|>` is a **generalization**: a card **is a** payment. The general class goes above, and the subclasses of one class share one triangle.
- `..|>` is a **realization**: a card **does what** the interface Refundable promises.

## Dependencies

<!-- picture: uml/class-dependencies -->
```wombat
diagram uml class "Dependencies"
class OrderService
class Mailer
class Order
OrderService ..> Mailer <<use>>
OrderService ..> Order <<create>>
```

![OrderService with two dashed arrows: one with «use» to Mailer, one with «create» to Order](../img/uml/class-dependencies.svg)

`..>` is a **dependency**: one class needs the other, without keeping it. A keyword says how: `<<use>>`, `<<create>>`, `<<call>>`, `<<send>>`, `<<instantiate>>`.

## Information flows

<!-- picture: uml/class-flow -->
```wombat
diagram uml class "Flows"
class Customer
class Shop
Customer ..> Shop <<flow>> : Order, Payment
```

![A dashed line from Customer to Shop with a small black triangle in its middle and the text «flow» Order, Payment](../img/uml/class-flow.svg)

An **information flow** says what information goes from one to the other: a dependency with `<<flow>>`, and the things that flow after ` : `.

## Containment

<!-- picture: uml/class-containment -->
```wombat
diagram uml class "Inner classes"
class Map
class Entry
Map +-- Entry
```

![Map above Entry, joined by a line with a circle with a cross at Map](../img/uml/class-containment.svg)

`+--` says that a class is **defined inside** another (an inner class): the circle with a cross is at the owner.

## Association classes

<!-- picture: uml/class-association-class -->
```wombat
diagram uml class "Enrollment"
class Student
class Course
class Enrollment { grade : Integer }
Student "*" -- "*" Course class=Enrollment
```

![Student and Course joined by an association; from its middle, a dashed line goes to the class Enrollment, with the attribute grade](../img/uml/class-association-class.svg)

An **association class** is an association with data of its own: a student and a course have a grade. `class=Enrollment` on the line ties the class to it with a dashed line.

## Associations of three or more

<!-- picture: uml/class-nary -->
```wombat
diagram uml class "Bookings"
class Room
class Guest
class Period
association Booking : Room, Guest, Period
```

![A diamond named Booking with a line to each of Room, Guest and Period](../img/uml/class-nary.svg)

`association Booking : Room, Guest, Period` joins three classes at once: a diamond, with a line to each.

## Qualifiers

<!-- picture: uml/class-qualifiers -->
```wombat
diagram uml class "Bank accounts"
class Bank
class Person
class Account
Bank [account : Number] "*" -- "0..1" Person : holder
Bank [id] -- "1" Account
```

![The class Bank with two small boxes on its bottom border, "account : Number" and "id". From the first, a line goes to Person, with * near the box and 0..1 near Person; from the second, a line to Account](../img/uml/class-qualifiers.svg)

A **qualifier** is a key that picks the other end: a bank and an account number give one person. It is a small box on the side of the class, and the line leaves from it. The brackets go right after the class they belong to (`Bank [account : Number] -- …`), or right before it at the other end (`… -- [id] Bank`).

## Generalization sets

<!-- picture: uml/class-generalization-set -->
```wombat
diagram uml class "Parties"
abstract class Party
class Person
class Company
generalization Party {disjoint, complete} { Person; Company }
```

![Person and Company share one triangle up to the abstract class Party, with {disjoint, complete} beside the triangle](../img/uml/class-generalization-set.svg)

A **generalization set** groups the subclasses of one class and says two things about them:

- `complete` (every party is a person or a company) or `incomplete` (there may be others);
- `disjoint` (never both) or `overlapping` (maybe both).

The subclasses go in the block, on one line separated by `;`, or one per line.

## Packages in a class diagram

<!-- picture: uml/class-packages -->
```wombat
diagram uml class "Two packages"
package sales {
  class Order
  class Customer
}
model billing "Billing" {
  class Invoice
}
Customer -- Order
Invoice --> Order
```

![A package sales holding Order and Customer, and a model Billing (a package with a small triangle) holding Invoice, with an arrow from Invoice to Order](../img/uml/class-packages.svg)

A `package` (or a `model`, a package with a small triangle) groups classes: they go in its block. The [package diagram](package.md) shows packages in more detail.

## Notes, styles and hints

<!-- picture: uml/class-hints -->
```wombat
diagram uml class "Hints" frame=on
style key fill=#fff7e0 stroke=#b8860b
class Order style=key
class Customer
class Invoice
class Shipment
Customer -- Order
Order -- Invoice
Order -- Shipment
rank same Invoice Shipment
place Customer left of Order
align Order Invoice
note "The center of the model." on Order
```

![The UML frame around four classes: Customer to the left of a yellow Order, Invoice right under Order and Shipment beside it on the same row, and a note tied to Order](../img/uml/class-hints.svg)

They work as in [free diagrams](../free/layout.md#hints).

## Everything on one table

| Written | What it is |
|---|---|
| `class A`, `abstract class A`, `interface I`, `datatype D`, `primitive P`, `enum E { a, b }` | the kinds of class |
| `class List<T>` | a template |
| `+ name : Type [0..1] = x {readOnly}` | an attribute (`+ - # ~`, `/`, `static`) |
| `+ op(in p : Type) : Return` | an operation (`in out inout return`, `abstract`, `static`) |
| `A -- B : name >` | an association |
| `A --> B`, `A x--> B` | navigable, not navigable |
| `A "1" -- "0..* +role" B` | multiplicities and roles |
| `A *-- B`, `A o-- B` | composition, aggregation (A is the whole) |
| `A --\|> B`, `A ..\|> I` | generalization, realization |
| `A ..> B <<use>>` | a dependency |
| `A ..> B <<flow>> : X, Y` | an information flow |
| `A +-- B` | containment (B is defined inside A) |
| `A "*" -- "*" B class=C` | an association class |
| `association N : A, B, C` | an association of three or more |
| `A [key : T] -- B` | a qualifier |
| `generalization A {disjoint, complete} { B; C }` | a generalization set |
| `package p { … }`, `model m { … }` | packages |

## What Wombat checks

Each check is an error with its line and column, and says what to write. Some of them:

<!-- expect: error: "Ordr" is not declared. -->
```wombat
diagram uml class
class Order
Ordr -- Order
```

```text
error: "Ordr" is not declared. Did you mean Order? Declare it first, for example: class Ordr
```

<!-- expect: error: Order implements the interface Payable -->
```wombat
diagram uml class
interface Payable
class Order
Order --|> Payable
```

```text
error: Order implements the interface Payable: that is a realization, a dashed line: Order ..|> Payable
```

<!-- expect: error: the whole of a composition is "1" or "0..1" -->
```wombat
diagram uml class
class A
class B
A "*" *-- B
```

```text
error: the whole of a composition is "1" or "0..1" (a part belongs to one whole at a time), not "*". Use o-- (aggregation) if the part is shared.
```

<!-- expect: warning: Shape has an abstract operation -->
```wombat
diagram uml class
class Shape { abstract + area() : Real }
```

```text
warning: Shape has an abstract operation, so it is an abstract class. Write: abstract class Shape
```

And also:

- a generalization does not close a circle (a class cannot be its own ancestor);
- a multiplicity is well formed (`1..x` is not);
- only one end of a line has a diamond;
- a keyword of a dependency (`<<use>>`) is on a dashed line;
- an enumeration lists names (`open paid` is not one);
- a qualifier is on an association, one at each end at most;
- a generalization set says `complete` or `incomplete`, and `disjoint` or `overlapping`, once each.

## Not drawn yet

The lines of an association class to other classes. Wombat says so with an error: draw them to the classes at the ends of the association.

Next: [object diagrams](object.md), the same model at one moment.
