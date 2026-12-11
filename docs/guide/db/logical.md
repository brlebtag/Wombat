<!-- diagram: db logical -->
# Logical models

A logical model shows **the design of the data, before you choose a database**: the entities with their attributes and keys, and how many of one go with how many of another. The types are optional, and there are no indexes: those belong to a database, in the [physical model](physical.md).

## At a glance

<!-- file: examples/shop-entities.wombat -->
<!-- picture: db/logical-glance -->
```wombat
diagram db logical "Shop entities"
# The same shop one level up: the entities and their keys, no types. Run: wombat examples/shop-entities.wombat

entity Customer {
  id     pk
  email  unique not null
  name
}
entity Order {
  id        pk
  date      not null
  customer  not null fk=Customer.id
}
entity Product {
  id     pk
  name   not null
  price  not null
}
entity Category {
  id    pk
  name  not null
}

# Without a foreign key, a line says how many at each end
Order "0..*" -- "1..*" Product : contains
Product "0..*" -- "0..1" Category : is in
```

![Customer, Order, Product and Category from left to right: Order is joined to Customer by its foreign key, to Product by the line "contains", and Category to Product by the line "is in"](../img/db/logical-glance.svg)

## Your first one

<!-- picture: db/logical-first -->
```wombat
diagram db logical "Library"
entity Member {
  id pk
  name not null
}
entity Loan {
  id pk
  member not null fk=Member.id
  date not null
}
```

![Two boxes, Member and Loan, joined by a line with two bars at Member and a crow's foot at Loan](../img/db/logical-first.svg)

- `entity Member { … }` is an **entity**: a box with its attributes.
- An attribute is written like a column, but **the type is optional**: `name` or `name text`. The marks are the same: `pk`, `unique`, `not null`, `null`, `fk=Entity.attribute`, `default=`.
- `member not null fk=Member.id` is a foreign key: Wombat draws its line, with the ends it implies, as in a physical model.

## Attributes, with and without types

<!-- picture: db/logical-attributes -->
```wombat
diagram db logical "Attributes"
entity Product {
  code      pk
  name      text  not null
  price     money not null
  barcode   unique
  note      null
  stock     default=0
}
entity Tag
```

![The entity Product with its attributes, some with a type and some without; code marked PK, barcode UQ; beside it, Tag, a box with only its name](../img/db/logical-attributes.svg)

An entity with no attributes needs no block: `entity Tag`.

## How many at each end

<!-- picture: db/logical-ends -->
```wombat
diagram db logical "How many"

entity Person
entity Passport
entity Heart
entity Order
entity Address
Person "1" -- "0..1" Passport : has at most one
Person "1" -- "1" Heart : has exactly one
Person "1" -- "0..*" Order : places any number
Person "1" -- "1..*" Address : has at least one
```

![Person on the left, joined to four entities: to Passport with a bar and a circle (zero or one), to Heart with two bars (exactly one), to Order with a foot and a circle (zero or more), and to Address with a foot and a bar (one or more)](../img/db/logical-ends.svg)

A **line written by hand** joins two entities that have no foreign key between them. The text at each end says how many of the entity at that end, and is drawn in crow's foot notation:

| End | Means | Written |
|---|---|---|
| two bars | exactly one | `"1"` |
| a bar and a circle | zero or one | `"0..1"` |
| a foot and a circle | zero or more | `"0..*"` or `"*"` |
| a foot and a bar | one or more | `"1..*"` |

## Many to many

<!-- picture: db/logical-many -->
```wombat
diagram db logical "Students"
entity Student { id pk }
entity Course { id pk }
Student "0..*" -- "1..*" Course : takes
```

![Student and Course joined by a line with a crow's foot at each end and the verb takes](../img/db/logical-many.svg)

Read the line from each side: "a student takes one or more courses", and "a course is taken by zero or more students". The verb after ` : ` names the relationship. In the physical model, a line like this becomes a table of its own (`enrollments`, with two foreign keys).

## Groups, notes, styles and hints

<!-- picture: db/logical-hints -->
```wombat
diagram db logical "Hints"
style hr fill=#fdebd0
group people "People" {
  entity Employee style=hr {
    id pk
  }
  entity Team {
    id pk
  }
}
entity Project { id pk }
entity Client { id pk }
Employee "0..*" -- "1" Team : works in
Team "1" -- "0..*" Project : runs
Client "1" -- "1..*" Project : orders
rank same Project Client
place Client below Project
align Team Project
note "One team per employee." on Employee
```

![A group People around Employee, in orange, and Team; Project and Client beside them; a note on Employee](../img/db/logical-hints.svg)

## Everything on one table

| Written | What it is |
|---|---|
| `entity E { … }`, `entity E` | an entity |
| `name`, `name type`, `pk`, `unique`, `not null`, `null`, `default=x`, `fk=E.a` | attributes and their marks |
| `A "0..*" -- "1" B : verb` | a line written by hand |
| `group`, `note`, `style`, `rank`, `place`, `align` | as in free diagrams |

## What Wombat checks

<!-- expect: error: write how many at each end -->
```wombat
diagram db logical
entity A { id pk }
entity B { id pk }
A -- B
```

```text
error: write how many at each end, in quotes, around --: Order "0..*" -- "1" Customer (1, 0..1, 0..* or 1..*)
```

<!-- expect: error: an index belongs to the physical model -->
```wombat
diagram db logical
entity A {
  id pk
  index (id)
}
```

```text
error: an index belongs to the physical model (diagram db physical). Remove it here.
```

And also: `fk=` names an entity and an attribute that exist ("Did you mean…?"); every entity has a primary key (a warning); a line that repeats a foreign key gets a warning (give it a verb if it is another relationship); a logical model uses `entity`, not `table`, and has no indexes, checks, views or schemas.

Next: [the conceptual model](conceptual.md), the idea.
