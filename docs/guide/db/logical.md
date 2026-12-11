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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=ZVHLTsMwELz7K0bpDbWhvUbi1A8AARLnbbxtVrXXwQ9KhPh3lFZpU-GTPTszO7u2QodIHnYHFw7SkkP11oUerFmycKrMAu8dI5FnpLESlOH4ix1K3yB3fOWC1I6ARBx5SEtoQB56TjVeizY4Bb-jDP4m3ztOj6PdahLXl6oxZ2DAtqQcPEf8GEAsxtMfDcCexAFF5bMwNGRocc4ASp7N76R_jvZePOktZb48Z9p26nYFsT8-TRlqsTfjlxhsafO_XGP7e9M-Sssz5GqxpcyHEIeZx8xixjcLfEjuQskg7ENkOei42yUITnT8liGhCyd40gHjcqntwGrNZf5qXdcPFVYrVJvzbUrfoA2aSTSZCZpx13W9qW4xG0iCqPkD&name=db-logical-glance)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VcyxDYAgEEbh_qb4wwBu4AY6xOGhuQiHIVgY4-4WhIL-e0-Uj8IJ4hHzoRtHuEV94fI4Cla1PlhD8qHgJUAF10mAcQqwXGF3jPR1uWS2waWWdon9nNttUiFAuA6bHw&name=db-logical-first)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TU5JCgIxELz3K4p5gR_w4A88-IFO0oZmsoyZDjiIfxdiBOtWKxWUY-OM4JBqVM8Jy8Wsqesm-0JSTO3AtdXQveFFgK9BMLCtBBTOk5o8DSjVUHpKBGxN_dfLtcjxbzluc6cXfXShUZxDM7Nb9esQgty5Jzuf6P17dONIHw&name=db-logical-attributes)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bY67CsJAEEX7fMVlSiFL0qazS6e_MGaHGNhH2FnR_XvBvEAtD5y5c-zEY2IPe4OL4zSwA_XxCc-hUFVJyFMuuErSGHZi1TmmvHEvfMAlWUkbnK1Nolot96CWUNegxpiW9hl0uLOCM3zUjBjk229p-bGa8uIhu_LPbIw50dKADrPjQRQcCsLD3yT9DH_0tfLocMJryBs&name=db-logical-ends)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVISVLIyU_PTE7MUVAKLilNSc0rKVbiSs0rySypVIAKKFQrZKYoFGQr1MIknPNLi4pTkcRhKpUM9PS0lBR0dRWUDMEsqEorhZLE7NRiLgA&name=db-logical-many)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=ZZC7agMxEEX7-YqL0gVs7NbgKgTSxYV_QLsar5WdlcRIxizG_x72mZBUQveceUjO20ZtB1dBYuNrKzAfPpRsKJdeGFfFxYscXy6OK7ejRuMtIXFMwjCn8TR4EMCh-NLjvUsSe2aM9cerjhDwDqkl4Pmjntl2_-iTZnrS-MV1wWOCWMGbeA6_83Wk2W23rwabDczeTO0PuEdtM3yg8T6AgU_mMuMAvYVMc-fF2f9xojrWTGpDi2w7XtFUR0lszct6FUu8LwZZ8U2YNlqiEAvDfAZGGeLECp4fsjWIYf1J-gY&name=db-logical-hints)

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
