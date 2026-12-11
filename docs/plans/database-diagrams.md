# Database diagrams

Written on 10/12/2026, at the user's request: Wombat should draw the diagrams of a database, "both the conceptual model and the physical model". This plan proposes three new kinds of diagram, how to write them, what Wombat checks, how they are laid out, and the stages. Nothing is built yet.

## What the sources say

A data model describes a database at three levels of detail (Lucid, Visual Paradigm, GoodData):

| | Conceptual | Logical | Physical |
|---|---|---|---|
| For | the business: what exists | the analyst: the structure, without a database product | the developer: the real tables |
| Entities and relationships | yes | yes | yes, as tables |
| Attributes (columns) | some, or none | yes | yes, with their real names |
| Types | no | optional | yes, with length and nullability |
| Primary and foreign keys | no | yes | yes, with indexes |
| Many-to-many | yes | yes | no: a junction table holds a foreign key to each side |

And two notations (GeeksforGeeks, Lucid):

- **Chen**, for the conceptual model: an entity is a rectangle (a weak entity, a double rectangle), a relationship is a diamond (an identifying relationship, a double diamond), an attribute is an oval connected to its entity. A key attribute is underlined; a multivalued attribute is a double oval; a derived attribute is a dashed oval; a composite attribute is an oval with its parts around it. The cardinality (1:1, 1:N, M:N) is written on the lines; total participation (every entity takes part) is a double line. A weak entity always takes part totally in its identifying relationship.
- **Crow's foot** (Martin, Information Engineering), for the logical and physical models: an entity (or table) is a box with its attributes listed inside; a line joins two boxes, and the symbols at each end say how many: a bar is one, a circle is zero (optional), a crow's foot is many. They pair up: exactly one, zero or one, one or many, zero or many. "The symbol closest to an entity describes how many of that entity can take part."

Visual Paradigm also draws a conceptual model in crow's foot, with the names of the entities only. In Wombat, that is a logical diagram whose entities have no attributes.

## The proposal: three kinds

| First line | Notation | Shows |
|---|---|---|
| `diagram db conceptual` | Chen | entities, weak entities, relationships, attributes as ovals, cardinality and participation |
| `diagram db logical` | crow's foot | entities with their attributes, keys, relationships with their cardinality |
| `diagram db physical` | crow's foot | tables with their columns, types, keys, defaults and indexes; the lines come from the foreign keys |

Shared with the rest of Wombat: every name is declared (a typo is an error with "did you mean…?"), `note`, `style`, `group` (in physical, a schema), `rank same`, `place`, `align`, `direction=right`, the talk (`remark`, `ask`, `version`, `choose`, `lock`), `--check`, `--info`, `--at`, `--diff`, `--sheet`.

## The conceptual model (Chen)

**What you write** (the company of a classic course):

```
diagram db conceptual "Company"

entity Employee {
  ssn key
  name {
    first
    last
  }
  phone multi
  age derived
}
entity Department {
  number key
  name
}
weak entity Dependent {
  name partial
  relation
}
relationship WorksFor {
  since
}
identifying relationship HasDependent

Employee "N" == WorksFor -- "1" Department
Employee "1" -- HasDependent == "N" Dependent
```

- `entity Name { … }`: one attribute per line. After the name: `key` (underlined), `partial` (the partial key of a weak entity: a dashed underline), `multi` (a double oval), `derived` (a dashed oval). A block after an attribute makes it composite (its parts around it). On one line: `entity Course { code key; title }`.
- `weak entity Name`: a double rectangle.
- `relationship Name { … }`: a diamond; its block holds its own attributes (the grade of an enrollment). `identifying relationship Name`: a double diamond.
- **The lines** join an entity and a relationship: `--` is partial participation, `==` total participation (a double line). The end text is the cardinality, drawn as written: `"1"`, `"N"`, `"M"`, or `"(1,N)"` for the (min,max) notation. A chain (`Employee "N" == WorksFor -- "1" Department`) reads like the sentence. A recursive relationship joins the same entity twice, with the role on each line: `Employee -- Supervises : supervisor`.

**What Wombat checks:**
- a line joins an entity and a relationship: never two entities, never two relationships (GeeksforGeeks: relationships never connect straight to each other);
- a relationship has two lines or more;
- a weak entity takes part in an identifying relationship, with `==` on its side; an identifying relationship joins a weak entity;
- a weak entity has a `partial` key; a strong entity has a `key` (a warning: "mark the attribute that identifies it");
- a key is not `multi` nor `derived`;
- a cardinality is `1`, `N`, `M` (or another letter), `*`, or `(min,max)` with min ≤ max.

## The logical model (crow's foot)

**What you write** (the shop of GoodData's example):

```
diagram db logical "Shop"

entity Customer {
  id pk
  name
  email
}
entity Order {
  id pk
  date
  customer fk=Customer.id
}
entity Product {
  id pk
  name
  price
}
Order "0..*" -- "1..*" Product : contains
```

- an attribute is `name`, or `name Type` (the type is optional here), then its marks: `pk`, `fk=Entity.attribute`, `unique`, `null`.
- **The lines come from the foreign keys:** `customer fk=Customer.id` draws a line from Order to Customer, with "zero or many" at Order and "exactly one" at Customer (a `null` foreign key: "zero or one"; a `unique` one: one-to-one).
- **A line can also be written**, with the multiplicities of UML at its ends, which Wombat checks already: `Order "0..*" -- "1..*" Product : contains`. They are drawn as crow's feet: `1` is exactly one, `0..1` zero or one, `*` or `0..*` zero or many, `1..*` one or many. The label is the verb.

**What Wombat checks:** names declared and not repeated in an entity; a foreign key names an entity and an attribute that exist, and that attribute is a `pk` or `unique` (a warning otherwise); an end is one of the four multiplicities that crow's foot can draw (`2..5` is an error that says so); a line written next to a foreign key that already draws it gives a warning.

## The physical model

**What you write:**

```
diagram db physical "Shop" direction=right

table customers {
  id          bigint        pk
  email       varchar(255)  unique not null
  name        varchar(100)
  created_at  timestamp     not null default=now()
}
table orders {
  id           bigint         pk
  customer_id  bigint         not null fk=customers.id
  total        decimal(10,2)  not null default=0
  index (customer_id, created_at)
}
table order_items {
  order_id    bigint   fk=orders.id
  product_id  bigint   fk=products.id
  quantity    int      not null default=1
  pk (order_id, product_id)
}
table products {
  id     bigint         pk
  name   varchar(200)   not null
  price  decimal(10,2)
}
```

- a column is `name type`, then its marks: `pk`, `fk=table.column`, `unique`, `not null`, `default=value`. The type is written as the database writes it (`varchar(255)`, `decimal(10,2)`, `jsonb`): Wombat does not know the dialects, and does not need to.
- `pk (a, b)` for a key of two columns or more; `unique (a, b)`; `index name? (a, b)`.
- **The box:** the name of the table on top; one row per column with a mark (PK, FK, or both), the name and the type, aligned in columns; the indexes at the bottom, in a smaller text. A `not null` column has its type in normal text, a nullable one a `?` after the type (open question).
- **The lines** come from the foreign keys only, from the row of the foreign key to the row of the column it points to (see the layout). The ends as in the logical model.

**What Wombat checks:** everything of the logical model, and: every column has a type; every table has a primary key (a warning); the types of a foreign key and of its column are the same (a warning: `int` against `bigint`); a line with "many" at both ends is an error: "a physical model has no many-to-many: add a junction table, such as order_items, with a foreign key to each side" (Lucid's advice).

## The layout

Two things are new, and both are uncertain, so they start with a prototype:

1. **The attributes of Chen.** In the layered engine, every oval would be a box of its own, and a diagram of ten entities would have fifty ovals in a few long rows. The proposal: lay out the entities and the relationships first, with the room for their attributes reserved, then put the ovals around their entity, on the sides that no line uses, a composite attribute with its parts further out.
2. **The lines of a table start at a row.** With `direction=right`, a foreign key leaves the side of its table at the height of its row, and arrives at the row of the column it points to (as dbdiagram.io and the tools of the databases draw it). The engine spreads the ports along a side today; here they would be fixed. The referenced table comes first (left, or above with `direction=down`), as the general class comes above in UML.

## The stages

0. **The prototype, with measurements** (in `.claude/prototypes/`): the ovals around their entities, on four conceptual diagrams (GeeksforGeeks' student, the bank of "how to draw", the company above, a university with a ternary relationship); and the tables with lines at their rows against lines spread along the side, `direction=right` against `down`, on four schemas (the shop above, GoodData's bank services, Visual Paradigm's appointments, a schema of twelve tables). Numbers (crossings, bends, length, size) and the pictures side by side (`--sheet`). **The gate:** you look and decide.
1. **Logical and physical** (0.12.0): the two kinds, the crow's feet, the boxes with rows, the checks, examples, test cases, a chapter of the guide (`09-databases.md`), the reference and the skill.
2. **Conceptual** (0.13.0): Chen, with its checks, examples, tests and the chapter.

Each stage is one version, waits for its own "go ahead", and ends with a "How it turned out" section here.

## What is still open

- **The first line: `diagram db …`, `diagram er …` or `diagram data …`?** I recommend `db`: short, and it says what it is for. `er` fits Chen but not a physical model.
- **Three kinds, or two?** You asked for the conceptual and the physical. I recommend the logical too: it is the physical without types and indexes, so it costs little, and it is the level the three sources draw the most.
- **Chen for the conceptual model, or crow's foot?** I recommend Chen (GeeksforGeeks teaches it, and it is the only one with attributes of every kind); the conceptual model in crow's foot is `diagram db logical` with names only.
- **The ends: multiplicities (`"0..*" -- "1"`) or Mermaid's crow's foot (`}o--||`)?** I recommend the multiplicities: Wombat reads and checks them already, they are the same in UML, and they are drawn as crow's feet. Mermaid's `{` and `}` would fight with the blocks of Wombat.
- **Nullable by default, as SQL, or `not null` by default?** I recommend SQL's rule (a column can be null unless `not null`; a `pk` never is), so what is written means what `CREATE TABLE` means. The cost: `not null` on many lines.
- **The attributes of Chen inside the box?** GeeksforGeeks says attributes may be written inside the rectangle instead of in ovals. If the ovals take too much room, `attributes=inside` on the first line could list them in the box. I would wait for the prototype.
- **Warn about names that are SQL words** (`order`, `user`, `group`), as Visual Paradigm advises? A short list, as a warning, in physical only. I recommend yes, later.

## Later

- **Specialization and generalization** (the "is a" of EER: a circle with `d` or `o`, total or partial), and aggregation.
- **From SQL and to SQL:** `--from-sql schema.sql` writes a physical diagram from the `CREATE TABLE` lines; `--to-sql` writes them from a physical diagram. And reading DBML (dbdiagram.io).
- **Views and the other objects** of a physical model (GoodData lists stored procedures and views).

## Sources

- GeeksforGeeks, [Introduction of ER Model](https://www.geeksforgeeks.org/dbms/introduction-of-er-model/): the Chen symbols, the kinds of entity, attribute and relationship, cardinality and participation.
- GeeksforGeeks, [Steps to Draw an Entity Relationship Diagram](https://www.geeksforgeeks.org/sql/how-to-draw-entity-relationship-diagrams/): the steps, and the bank example.
- Lucid, [What is an entity relationship diagram](https://lucid.co/diagram/erd/tutorial): the notations (Chen, crow's foot, Bachman, IDEF1X, Barker, UML), how to read crow's foot, the junction table.
- Visual Paradigm, [Conceptual vs Logical vs Physical Data Model](https://online.visual-paradigm.com/knowledge/visual-modeling/conceptual-vs-logical-vs-physical-data-model): what each level shows, and the customer appointment example.
- GoodData, [Physical Data Model vs. Logical Data Model](https://www.gooddata.ai/blog/physical-vs-logical-data-model/): the two levels side by side, and the e-commerce and bank service examples.
