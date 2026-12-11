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

0. **The prototype, with measurements** (in `.claude/prototypes/`): the ovals around their entities, on four conceptual diagrams (GeeksforGeeks' student, the bank of "how to draw", the company above, a university with a ternary relationship); and the tables with lines at their rows against lines spread along the side, `direction=right` against `down`, on four schemas (the shop above, GoodData's bank services, Visual Paradigm's appointments, a schema of twelve tables). Numbers (crossings, bends, length, size) and the pictures side by side (`--sheet`). **The gate:** you look and decide. *Done: see "How it turned out: stage 0" below.*
1. **Logical and physical** (0.12.0): the two kinds, the crow's feet, the boxes with rows, the checks, examples, test cases, a chapter of the guide (`09-databases.md`), the reference and the skill. *Done: see "How it turned out: stage 1" below.*
2. **Conceptual** (0.13.0): Chen, with its checks, examples, tests and the chapter. *Done: see "How it turned out: stage 2" below.*

Each stage is one version, waits for its own "go ahead", and ends with a "How it turned out" section here.

## What is still open

- **The first line: `diagram db …`, `diagram er …` or `diagram data …`?** *Decided in stage 1: `db`.* I recommended `db`: short, and it says what it is for. `er` fits Chen but not a physical model.
- **Three kinds, or two?** You asked for the conceptual and the physical. I recommend the logical too: it is the physical without types and indexes, so it costs little, and it is the level the three sources draw the most.
- **Chen for the conceptual model, or crow's foot?** *Decided in stage 2: Chen.* I recommended Chen (GeeksforGeeks teaches it, and it is the only one with attributes of every kind); the conceptual model in crow's foot is `diagram db logical` with names only.
- **The ends: multiplicities (`"0..*" -- "1"`) or Mermaid's crow's foot (`}o--||`)?** *Decided in stage 1: the multiplicities.* I recommended the multiplicities: Wombat reads and checks them already, they are the same in UML, and they are drawn as crow's feet. Mermaid's `{` and `}` would fight with the blocks of Wombat.
- **Nullable by default, as SQL, or `not null` by default?** *Decided in stage 1: SQL's rule, in both models.* I recommended SQL's rule (a column can be null unless `not null`; a `pk` never is), so what is written means what `CREATE TABLE` means. The cost: `not null` on many lines.
- **The attributes of Chen inside the box?** *Done in stage 2, as the option `attributes=inside`.* GeeksforGeeks says attributes may be written inside the rectangle instead of in ovals. If the ovals take too much room, `attributes=inside` on the first line could list them in the box. *The prototype says yes, as an option:* it is the smallest picture (the students in 133×462 against 395×368), at the cost of the Chen look.
- **Which direction by default?** *From the prototype:* `right` for the three kinds. The tables then show which row each line comes from, and Chen reads like the sentence (Student — EnrolledIn — Course). `down` stays possible.
- **Warn about names that are SQL words** (`order`, `user`, `group`), as Visual Paradigm advises? A short list, as a warning, in physical only. I recommend yes, later.

## How it turned out: stage 0, the prototype

Done on 10/12/2026, in `.claude/prototypes/db/` (git ignores it): a reader of the proposed syntax, a copy of the layered engine with two additions, the drawing (tables, crow's feet, entities, diamonds, ovals) and the measures. Eight samples, each drawn in every variant, side by side with `W.sheet`: four schemas (the shop with a table that points to itself, GoodData's bank services, the appointments of a clinic with a one-to-one table, a community of twelve tables) and four Chen models (GeeksforGeeks' students, the bank of "how to draw", the company above, a university with a ternary relationship).

**The two additions to the engine** (both act only when given, so today's diagrams keep their picture):
- a line can have a **fixed point on a side** of a box (`portAt`), instead of the place the engine spreads it to;
- a box can **spread its lines over a part of its side** (`portW`): the entity in the middle of its ovals.

### The tables

| Variant | What it is |
|---|---|
| spread-down | today's engine, from top to bottom: the lines spread along the top and bottom of the tables |
| spread-right | today's engine, from left to right: the lines spread along the sides |
| rows-right | from left to right, and each line leaves the row of the column it points to and arrives at the row of its foreign key |

| Schema | spread-down | spread-right | rows-right |
|---|---|---|---|
| shop (5 tables) | 501×514, 0 crossings | 788×332, 0, ends 11 px off their row on average | 788×324, 0, on the row |
| bank services (6) | 753×554, 0 | 859×386, 0, 9 px off | 859×386, 0, on the row |
| appointments (6) | 661×474, 0 | 709×446, 0, 12 px off | 709×446, 1, on the row |
| community (12) | 1066×594, 3 | 762×674, 3, 23 px off, up to 90 | 762×680, 6, on the row |

- **rows-right reads best:** you see which column each line comes from, as dbdiagram.io and the database tools draw it. The size is the same as spread-right. In spread-right, an end is up to 90 pixels away from its row: the 8 lines of `users.id` leave from 8 places along the side of `users`.
- The cost: a few more crossings in the big schema (6 against 3), and lines a little longer (518 against 484 in the shop).
- I tried an ordering that counts the rows when it orders the tables. It gave 5 crossings once, but it is fragile: a small change brought 6 back. I would keep it, and measure it again in stage 1 on more schemas.
- **Down** makes taller pictures with longer lines (843 against 610 for the bank). It stays possible, with the lines spread along the top and bottom (the rows are across the box, so a line cannot reach one).
- **Found on the way:**
  - lines that leave one row with different ends ("exactly one" toward a `not null` key, "zero or one" toward a nullable one) need two points 10 pixels apart, or the symbols land on top of each other. Lines with the same end share their point, as the 8 lines of `users.id` do;
  - a table with fixed rows must not grow, as the engine makes a busy box do: otherwise the rows move by a few pixels;
  - the channel between two columns of tables needs 64 pixels, so the symbols at both ends have room;
  - a table that points to itself gets a loop on its right side, from one row to the other.

### Chen

| Variant | What it is |
|---|---|
| ring-down, ring-right | the ovals around their entity, on the two sides that the lines do not use (left and right when the diagram goes down, above and below when it goes right) |
| nodes-down | every oval a box of the engine, below its entity: the naive way |
| inside-down | the attributes listed in the entity's box (key underlined, `{multi}`, `/derived`, the parts of a composite indented) |

| Model | ring-down | ring-right | nodes-down | inside-down |
|---|---|---|---|---|
| students | 395×368, lines 541 | 648×230, 616 | 684×328, 1914 | 133×462, 80 |
| bank | 690×654, 2291 | 1052×420, 2249 | 1053×664, 4948 | 381×800, 1496 |
| company | 1193×520, 3649 | 881×684, 3236 | 1246×540, 6196 | 1108×656, 3144 |
| university | 748×556, 1724 | 854×466, 1759 | 812×568, 2765 | 316×652, 1117 |

No crossings, no overlaps and no line through a shape in any of them. Each layout takes less than 20 ms.

- **The ring is the Chen of the books.** `ring-right` reads like the sentence: Student — EnrolledIn — Course from left to right, the ovals above and below.
- **The nodes way loses:** the lines are 1.6 to 3.5 times longer, the pictures up to 50% bigger, and an entity's ovals end up far from it.
- **inside** is the smallest, but it is not Chen any more. It is worth having as an option, `attributes=inside`, for a big model. It costs little, since it is the box of the tables without types.
- **What made the ring work:**
  - **The lines follow the order they are written in.** In `Student -- EnrolledIn -- Course`, the line goes from Student to the diamond and from the diamond to Course, so the three are in a row. At first, every line went from the entity to the diamond. Then the diamond came after both entities, and the bank had 8 crossings. Now it has none.
  - **The ovals go to the two sides in their order,** about half of the room on each side (the key first), and not half the number: a composite attribute with four parts takes the room of four.
  - **An entity grows with its lines** (18 pixels each), so the cardinalities do not pile up: Employee has 7 lines.
  - **A diamond with two lines** takes them at its corners. **With three or more** (a ternary relationship), they arrive along its sides. At one corner, the double line of total participation could not be told from the others.
  - The double line is a thick line with a white line inside. The channels need 12 pixels between lines, or two double lines touch.

**The pictures:** `out/sheet-*.png` (one sheet per sample, every variant side by side) and `out/numbers.md`.

### What this means for the stages

- **Stage 1 (logical and physical):** `rows-right` with the two additions to the engine. `direction=right` by default for the database diagrams; `direction=down` also works, with the lines spread along the top and bottom. In the logical model, a line written by hand (`Order "0..*" -- "1..*" Product`) has no column, so it arrives at the row of the name, at the top of the box.
- **Stage 2 (conceptual):** the ring. `direction=right` by default, `direction=down` also works, and `attributes=inside` as an option.

## How it turned out: stage 1, logical and physical (0.12.0)

Done on 10/12/2026. `diagram db physical` and `diagram db logical` are in `js/db/db.js` (the reading, the checks, the lines and the layout) and `js/db/draw-db.js` (the box of a table); the four crow's feet are line ends in `js/render/svg.js`, next to the UML ones. The two additions to the engine (`portAt` and `portW`, in `js/layout/layered.js`) act only when a database diagram gives them: the 79 references of before did not change.

**The four schemas of the prototype, now in Wombat** (`--check`):

| Schema | Prototype (rows-right) | Stage 1 |
|---|---|---|
| shop (5 tables) | 788×324, 0 crossings | 788×334, 0 crossings, 4 bends |
| bank services (6) | 859×386, 0 | 859×396, 0, 6 bends |
| appointments (6) | 709×446, 1 | 709×456, 1, 6 bends |
| community (12) | 762×680, 6 | 766×690, 6, 28 bends |

The pictures are 10 pixels taller: the tables have a small margin at the bottom, so the last row does not touch the border. The layout takes 1.5 ms for the shop and 5 ms for the twelve tables. No overlaps, no line through a table, no texts on things.

**What changed from the prototype:**

- **Two ends at one row** with different symbols are 12 pixels apart, not 10. A foot is 12 pixels tall, so at 10 the feet of "zero or more" and "one or more" touched (seen on the band of an entity in the logical shop).
- **A loop goes on the side where it crosses fewer lines.** On the right side, the loop of `Employee.manager` crossed two lines that leave the band; on the left it crosses none. When both sides cross as many, the loop stays on the side the lines leave from.
- **A line written from an entity to itself** (`Department "0..1" -- "0..1" Department : merges into`) has both ends on the band: they are 14 pixels apart, so the two symbols do not land on each other.
- **The ordering that counts the rows** is in, as the prototype had it. The 12 tables still have 6 crossings (3 with the lines spread along the side). The warning of many crossings now suggests `direction=down` for a diagram that already goes right; before, it always said `direction=right`.
- **"diagram db" alone** says which word is missing (`physical, logical`); so does `diagram uml` alone (the ten kinds).

**What is in:** tables and entities, columns with a type (or none, in logical), the marks `pk`, `unique`, `not null`, `null`, `fk=`, `default=`; `pk (a, b)`, `unique (a, b)`, `index [name] (a, b)`; a line for each foreign key, with its ends from the column; lines written by hand in logical; groups, notes, styles and the hints; the checks of the plan, each with a message that says what to write. Two examples (`shop-tables`, `shop-entities`), five cases and two error cases with 26 messages, and the chapter `09-databases.md`.

**Not done, still open:** the warning for names that are SQL words (`order`, `user`); a type with spaces is written in quotes (`"double precision"`), as the first word after the name is always the type.

## How it turned out: stage 2, conceptual (0.13.0)

Done on 10/12/2026. `diagram db conceptual` is in `js/db/chen.js` (the reading, the rules of Chen, the layout) and `js/db/draw-chen.js` (the entities, the diamonds and the ovals around them). The ring of the prototype is in, with `attributes=inside` as an option.

**The four models of the prototype, now in Wombat** (`--check`; the prototype's sizes are of `ring-right`):

| Model | Prototype | Stage 2 |
|---|---|---|
| students | 648×230 | 648×240, 0 crossings |
| bank | 1052×420 | 1052×430, 0 crossings |
| company | 881×684 | 1109×682, 0 crossings |
| university | 854×466 | 854×472, 0 crossings |

No overlaps, no line through a shape, no texts on things. Each layout takes about 3 ms. The others are 6 to 10 pixels taller than in the prototype.

**What changed from the prototype:**

- **A role goes with the cardinality, at the entity** (`Employee "N" -- Supervises : supervisee` draws "N supervisee"). In the middle of the line, the engine kept room for it between the entity and the diamond, and the second line of a relationship of an entity with itself bent around that room. Left to right, the gap between two columns now fits the widest text at an end: the company, which has two roles, is 228 pixels wider. Without a role or a `(min,max)`, the gap stays at 40 pixels.
- **A relationship of an entity with itself** spreads its two lines along the diamond's side. At one corner, as the prototype drew it, the two lines met before the diamond.
- **An entity with no ovals** (`attributes=inside`, or no attributes) keeps 16 pixels on the two sides its lines arrive at. Without them, the engine bends a line 12 pixels after the box, and a cardinality sat on its own line's bend. With `attributes=inside`, the entity also grows 18 pixels for each line, as it does with ovals.
- **A cardinality never goes on another one.** The texts at the ends of the lines are placed where they hit the least; a text on another text counted 3, against 2 for a text on a line, so two cardinalities could still land on each other. The engine takes a new option, `textOnText`, which Chen sets to 9; the other diagrams keep 3.
- **A shape can say what it really draws** (`solid`, in `js/render/shapes.js`): for an entity, the rectangle and the ovals, not the room around them. The checks (a text on a box, a line through a box) and the placing of the texts at the ends use it; without it, every cardinality "sat on its box". The size of the picture comes from what is drawn too, so an entity with its ovals on one side leaves no empty band on the other. The other shapes say nothing, and nothing changed for them: the 88 references of before are the same.
- **The double line** of total participation is a line of Wombat's SVG (`double`), a thick line with a white one inside.
- `--at` and `--info` named the lines of the tables "orders undefined customers"; now "orders -- customers" (a line with no symbol of its own shows `--`).

**What is in:** entities, weak entities, relationships with their attributes, identifying relationships; attributes with `key`, `partial`, `multi`, `derived`, and composite ones with a block; lines with `--` and `==`, chains, cardinalities (`1`, a letter, `*`, a number, `(min,max)`) and roles; groups, notes, styles and the hints; `direction=` and `attributes=inside`; the checks of the plan. The example `shop-concepts` (the shop of stage 1, one level up), four cases (the company, the bank going down, the university with a relationship of three entities, the company with the attributes inside, a group, a note and a style) and an error case with 25 messages; the chapter has three more pictures.

**Still open, for later:** the "is a" of the extended model and aggregation (in "Later" below); the warning for names that are SQL words.

## Later

- **Specialization and generalization** (the "is a" of EER: a circle with `d` or `o`, total or partial): now a plan of its own, [Specialization and generalization](specialization.md). And aggregation.
- **From SQL and to SQL:** `--from-sql schema.sql` writes a physical diagram from the `CREATE TABLE` lines; `--to-sql` writes them from a physical diagram. And reading DBML (dbdiagram.io).
- **Views and the other objects** of a physical model (GoodData lists stored procedures and views).

## Sources

- GeeksforGeeks, [Introduction of ER Model](https://www.geeksforgeeks.org/dbms/introduction-of-er-model/): the Chen symbols, the kinds of entity, attribute and relationship, cardinality and participation.
- GeeksforGeeks, [Steps to Draw an Entity Relationship Diagram](https://www.geeksforgeeks.org/sql/how-to-draw-entity-relationship-diagrams/): the steps, and the bank example.
- Lucid, [What is an entity relationship diagram](https://lucid.co/diagram/erd/tutorial): the notations (Chen, crow's foot, Bachman, IDEF1X, Barker, UML), how to read crow's foot, the junction table.
- Visual Paradigm, [Conceptual vs Logical vs Physical Data Model](https://online.visual-paradigm.com/knowledge/visual-modeling/conceptual-vs-logical-vs-physical-data-model): what each level shows, and the customer appointment example.
- GoodData, [Physical Data Model vs. Logical Data Model](https://www.gooddata.ai/blog/physical-vs-logical-data-model/): the two levels side by side, and the e-commerce and bank service examples.
