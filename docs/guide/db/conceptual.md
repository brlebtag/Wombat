<!-- diagram: db conceptual -->
# Conceptual models

A conceptual model shows **the idea of the data**: the things you keep data about (**entities**), how they are related (**relationships**), and their **attributes**, drawn as Peter Chen drew them in 1976: entities in rectangles, relationships in diamonds, attributes in ovals. It has no types and no tables yet. Use it at the start, to agree on what the data is.

## At a glance

<!-- file: examples/shop-concepts.wombat -->
<!-- picture: db/conceptual-glance -->
```wombat
diagram db conceptual "Shop concepts"
# The shop at the first level: what it keeps data about, and how those things are related. Run: wombat examples/shop-concepts.wombat

entity Customer {
  id     key
  name {
    first
    last
  }
  email
  phone  multi
}
entity Order {
  number  key
  date
  total   derived
}
weak entity Line {
  position  partial
  quantity
}
entity Product {
  code  key
  name
  price
}
entity Category {
  name  key
}
relationship Places
identifying relationship Has
relationship Contains
relationship IsIn

Customer "1" -- Places == "N" Order
Order "1" -- Has == "N" Line
Line "N" == Contains -- "1" Product
Product "N" -- IsIn -- "1" Category
```

![The shop in Chen's notation, from left to right: Customer, the diamond Places, Order, the double diamond Has, the double rectangle Line, the diamond Contains, Product, the diamond IsIn and Category, each entity with its attributes in ovals around it](../img/db/conceptual-glance.svg)

## Your first one

<!-- picture: db/conceptual-first -->
```wombat
diagram db conceptual "Library"
entity Member { id key; name }
entity Book { isbn key; title }
relationship Borrows
Member "1" -- Borrows -- "N" Book
```

![The rectangle Member, the diamond Borrows and the rectangle Book in a row, with 1 near Member and N near Book; each entity has its attributes in ovals, the key underlined](../img/db/conceptual-first.svg)

- `entity Member { … }` is a **rectangle**: a thing you keep data about.
- `relationship Borrows` is a **diamond**: how entities are related.
- `Member "1" -- Borrows -- "N" Book` is two lines through the diamond. Read it in order: "a member borrows N books". The text next to an entity is its **cardinality**.
- The attributes go in the block (one per line, or with `;` on one line), and are drawn in **ovals** around their entity.

## Attributes

<!-- picture: db/conceptual-attributes -->
```wombat
diagram db conceptual "Attributes"
entity Person {
  id     key
  name {
    first
    last
  }
  phone  multi
  age    derived
  email
}
```

![The rectangle Person with ovals around it: id underlined, name with its parts first and last one step further out, phone in a double oval, age in a dashed oval, and email](../img/db/conceptual-attributes.svg)

| Written | Drawn | Means |
|---|---|---|
| `id key` | the name underlined | the **key**: it tells the persons apart |
| `phone multi` | a double oval | **many values**: a person can have several phones |
| `age derived` | a dashed oval | **computed** from other data: from the birth date |
| `name { first; last }` | the parts in ovals, one step further out | a **composite** attribute, made of parts |

## Weak entities

<!-- picture: db/conceptual-weak -->
```wombat
diagram db conceptual "Weak"
entity Order { number key }
weak entity Line {
  position partial
  quantity
}
identifying relationship Has
Order "1" -- Has == "N" Line
```

![Order, the double diamond Has and the double rectangle Line; the line from Has to Line is double; position is underlined with a dashed line](../img/db/conceptual-weak.svg)

- `weak entity Line` is a **double rectangle**: a thing that exists only inside another one, as a line of an order.
- `identifying relationship Has` is a **double diamond**: the relationship that ties it to the entity it depends on.
- `position partial` is its **partial key**, underlined with a dashed line: it tells apart the lines of one order.

## Participation and cardinality

<!-- picture: db/conceptual-participation -->
```wombat
diagram db conceptual "Participation"
entity Customer { id key }
entity Order { number key }
entity Country { code key }
relationship Places
relationship LivesIn
Customer "1" -- Places == "N" Order
Customer "(0,N)" -- LivesIn -- "(1,1)" Country
```

![Customer joined to Places by a single line and Places to Order by a double line; Customer joined through LivesIn to Country, with (0,N) and (1,1)](../img/db/conceptual-participation.svg)

- `--` is a single line: **partial** participation. Some customers place no order.
- `==` is a double line: **total** participation. Every order is placed by a customer.
- The **cardinality** is `1`, `N`, `M` (or another letter), or `(min,max)` such as `(0,N)`: how many times each entity takes part, at least and at most.

## A relationship with itself

<!-- picture: db/conceptual-recursive -->
```wombat
diagram db conceptual "Staff"

entity Employee {
  id  key
  name
}
relationship Manages

Employee "(0,N)" -- Manages : manager
Employee "(0,1)" -- Manages : report
```

![Employee with two lines to the diamond Manages: "(0,N) manager" on one, "(0,1) report" on the other](../img/db/conceptual-recursive.svg)

A relationship of an entity with itself has two lines, each with a **role** after ` : `: as a manager, an employee manages 0 to N others; as a report, they have 0 or 1 manager.

## Three entities, and attributes of a relationship

<!-- picture: db/conceptual-ternary -->
```wombat
diagram db conceptual "Classes"
entity Teacher { id key }
entity Course { code key }
entity Room { number key }
relationship Teaches { hours }
Teacher "N" -- Teaches -- "M" Course
Teaches -- "1" Room
```

![The diamond Teaches with three lines, to Teacher, Course and Room, arriving along its sides; the oval hours on the diamond](../img/db/conceptual-ternary.svg)

- A relationship of three entities (a teacher teaches a course in a room) has three lines, which arrive along the sides of its diamond.
- A relationship can have attributes: `relationship Teaches { hours }`.

## The attributes inside the box

<!-- picture: db/conceptual-inside -->
```wombat
diagram db conceptual "Customers" attributes=inside

entity Customer {
  id  key
  name { first; last }
  phone  multi
  age    derived
}
entity Order { number key; date }
relationship Places

Customer "1" -- Places == "N" Order
```

![Customer and Order as boxes with their attributes listed inside, joined through the diamond Places](../img/db/conceptual-inside.svg)

With many attributes the ovals take room. `attributes=inside` on the first line lists them in the box of the entity: the key underlined, `{phone}` for many values, `/age` for a derived one, and the parts of a composite indented. The attributes of a relationship stay in ovals.

## Specialization: the kinds of an entity

<!-- file: examples/staff-kinds.wombat -->
<!-- picture: db/conceptual-kinds -->
```wombat
diagram db conceptual "Staff kinds" direction=down
# The kinds of an employee: a specialization by an attribute, a total one, and a kind alone.
# Run: wombat examples/staff-kinds.wombat

entity Employee {
  ssn  key
  name
  job_type
}
entity Secretary { typing_speed }
entity Technician { grade }
entity Engineer { eng_type }
entity Salaried { salary }
entity Hourly { pay_scale }
entity Manager
entity Project { number key }
relationship Manages

specialization Employee by=job_type {
  Secretary   "secretary"
  Technician  "technician"
  Engineer    "engineer"
}
specialization Employee total {
  Salaried
  Hourly
}
specialization Employee { Manager }

Manager "1" -- Manages == "N" Project
```

![Employee at the top. Below it, a circle with d and the text job_type, with lines to Secretary, Technician and Engineer; a second circle with d, joined to Employee by a double line, with lines to Salaried and Hourly; and one line from Employee to Manager. Each line to a kind has a small arc across it](../img/db/conceptual-kinds.svg)

Some entities are kinds of another one: a secretary, a technician and an engineer are all employees. Each kind has the attributes of an employee (it **inherits** them), and its own. The general entity is the **superclass**; the kinds in the block are its **subclasses**, declared with `entity`.

| Written | Drawn | Means |
|---|---|---|
| `disjoint` (the default) | `d` in the circle | an entity is of one kind only |
| `overlapping` | `o` in the circle | an entity can be of several kinds |
| `partial` (the default) | a single line from the superclass | some entities are of no kind |
| `total` | a double line from the superclass | every entity is of some kind |
| `by=job_type` | the name on the line from the superclass | the attribute that says the kind |
| `Secretary "secretary"` | the value at the kind | with `by=`, the value of that attribute for this kind |

- **The small arc** on each line to a kind is the subset sign: it opens toward the superclass.
- **One kind alone** (`specialization Employee { Manager }`) has no circle.
- A hierarchy reads best from the top down: write `direction=down`.

## Overlapping kinds, and generalization

<!-- picture: db/conceptual-generalization -->
```wombat
diagram db conceptual "Vehicles" direction=down
entity Vehicle { plate key }
entity Car { seats }
entity Truck { load }
entity Person { id key }
entity Student { course }
entity Teacher { subject }
generalization Vehicle { Car; Truck }
specialization Person overlapping { Student; Teacher }
```

![Vehicle above a circle d with Car and Truck; Person above a circle o with Student and Teacher](../img/db/conceptual-generalization.svg)

- **Specialization** starts from the general entity and finds its kinds; **generalization** starts from the kinds and finds what they share. The picture is the same, so Wombat has one statement with two names: `generalization Vehicle { … }` is the same as `specialization Vehicle { … }`.
- `overlapping` (an `o` in the circle): a person can be both a student and a teacher.

## Union types

<!-- picture: db/conceptual-union -->
```wombat
diagram db conceptual "Owners of vehicles" direction=down

entity Person { ssn key; name }
entity Bank { code key; name }
entity Company { cnpj key; name }
entity Owner
entity Vehicle { plate key }
relationship Owns

union Owner total { Person; Bank; Company }
Owner "1" -- Owns -- "N" Vehicle
```

![Person, Bank and Company at the top, their lines joining at a circle with the sign ∪; a double line goes from the circle to Owner, with the subset sign; Owner owns N vehicles](../img/db/conceptual-union.svg)

A **union type** (also called a category) is an entity that is one of several others that have nothing in common: the owner of a vehicle is a person, a bank or a company.

- The circle has `∪`, and the subset sign is on the line to the union.
- `total` (a double line) says every person, bank and company is an owner; `partial` (the default) says some are. A union has no `disjoint` nor `overlapping`.
- The union entity needs no key of its own: it has the key of the entity it comes from.

## Aggregation

<!-- picture: db/conceptual-aggregation -->
```wombat
diagram db conceptual "Projects and machines"

entity Employee { ssn key; name }
entity Project { number key }
relationship WorksOn { hours }
entity Machine { serial key }
relationship Uses

aggregation Assignment { Employee; WorksOn; Project }
Employee "N" -- WorksOn -- "M" Project
Assignment "N" -- Uses -- "1" Machine
```

![The box Assignment holds Employee, WorksOn and Project; a line from the border of the box goes to the relationship Uses, and on to Machine](../img/db/conceptual-aggregation.svg)

**Aggregation** lets a relationship take part in another relationship, as if it were an entity: an employee works on a project, and that work uses a machine. The block lists one relationship and all its entities; the box joins other relationships with its name, and its lines end on its border.

## Groups, notes, styles and hints

<!-- picture: db/conceptual-hints -->
```wombat
diagram db conceptual "Hints"
style hr fill=#fdebd0
group people "People" {
  entity Employee style=hr { id key }
}
entity Dept { code key }
entity Laptop { serial key }
relationship WorksIn
relationship Uses
Employee "N" -- WorksIn -- "1" Dept
Employee "1" -- Uses -- "1" Laptop
rank same Dept Laptop
place Laptop below Dept
align Employee WorksIn Dept
note "Every employee has a department." on Employee
```

![A group People around Employee, in orange, with a note; Employee, WorksIn and Dept on one line, and Laptop, through Uses, below Dept](../img/db/conceptual-hints.svg)

An entity takes the options `style`, `fill` (the color of its rectangle), `stroke`, `text` and `line`.

## Everything on one table

| Written | What it is |
|---|---|
| `entity E { a key; b; c multi; d derived; e { f; g } }` | an entity and its attributes |
| `weak entity W { p partial }` | a weak entity and its partial key |
| `relationship R`, `relationship R { a }` | a relationship, with attributes |
| `identifying relationship R` | the relationship of a weak entity |
| `A "1" -- R == "N" B` | lines: partial `--`, total `==`, cardinalities |
| `A "(0,N)" -- R : role` | `(min,max)`, a role |
| `attributes=inside` | the attributes in the boxes |
| `specialization E by=a total overlapping { S "v"; T }`, `generalization E { … }` | kinds of an entity |
| `union U total { A; B }` | a union type |
| `aggregation G { A; R; B }` | an aggregation |
| `group`, `note`, `style`, `rank`, `place`, `align` | as in free diagrams |

## What Wombat checks

<!-- expect: error: a line joins an entity and a relationship -->
```wombat
diagram db conceptual
entity A { id key }
entity B { id key }
A -- B
```

```text
error: a line joins an entity and a relationship, and A and B are both entities. Put a relationship between them: A -- WorksFor -- B
```

<!-- expect: error: the weak entity "L" needs an identifying relationship -->
```wombat
diagram db conceptual
entity A { id key }
weak entity L { n partial }
relationship R
A "1" -- R -- "N" L
```

```text
error: the weak entity "L" needs an identifying relationship with the entity it depends on: identifying relationship HasL, then Employee "1" -- HasL == "N" L
```

<!-- expect: error: the relationship "R" has one line. -->
```wombat
diagram db conceptual
entity A { id key }
relationship R
A "1" -- R
```

```text
error: the relationship "R" has one line. A relationship joins two entities or more, or one entity twice with a role on each line: Employee -- R : manager
```

<!-- expect: error: E has no attribute "x". -->
```wombat
diagram db conceptual
entity E { id key; t }
entity S
entity T
specialization E by=x { S; T }
```

```text
error: E has no attribute "x". Did you mean by=t? by= names the attribute of E that says the kind.
```

And also:

- two relationships are never joined; a weak entity has `==` on its side; an identifying relationship joins a weak entity;
- a weak entity has a `partial` key, and the other entities a `key` (warnings); a key is not `multi` nor `derived`;
- the cardinality is next to the entity, and `(min,max)` has the minimum not above the maximum;
- a specialization joins declared entities; a kind is not weak, not its own superclass, and not in a circle of kinds; two kinds do not have the same value of `by=`;
- a kind does not repeat an attribute of its superclass (a warning); an entity that is a kind of two superclasses with different keys is a union type;
- a union comes from two entities or more; an aggregation holds one relationship and all its entities.

Next: [from SQL and back](from-sql.md).
