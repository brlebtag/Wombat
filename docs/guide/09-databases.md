# Databases: three models

A database keeps its data in tables. To plan a database, or to explain one, people draw it at three levels, from the idea to the tables:

| First line | Level | Shows |
|---|---|---|
| `diagram db conceptual` | the idea | the things you keep data about (entities), how they are related (relationships), and their attributes in ovals, as Peter Chen drew them |
| `diagram db logical` | the design, before you choose a database | the entities with their attributes and keys, and how many of one go with how many of another; the types are optional |
| `diagram db physical` | the database | the tables as the database keeps them: the columns with their types, the keys, the defaults, the indexes |

This chapter draws the same shop at the three levels. It starts with the tables, which most people know, and goes up to the idea.

## A physical model

<!-- file: examples/shop-tables.wombat -->
<!-- picture: db-physical -->
```wombat
diagram db physical "Shop tables"
# The tables of a shop, as the database keeps them. Run: wombat examples/shop-tables.wombat

table customers {
  id          bigint        pk
  email       varchar(255)  unique not null
  name        varchar(100)
  created_at  timestamp     not null default=now()
}
table orders {
  id           bigint         pk
  customer_id  bigint         not null fk=customers.id
  created_at   timestamp      not null
  total        decimal(10,2)  not null default=0
  index (customer_id, created_at)
}
table order_items {
  order_id    bigint  not null fk=orders.id
  product_id  bigint  not null fk=products.id
  quantity    int     not null default=1
  pk (order_id, product_id)
}
table products {
  id           bigint         pk
  category_id  int            fk=categories.id
  name         varchar(200)   not null
  price        decimal(10,2)  not null
}
table categories {
  id         int           pk
  parent_id  int           fk=categories.id
  name       varchar(100)  not null
}
```

![Five tables of a shop, from left to right: customers, orders and order_items on top, categories and products below; each table has a band with its name and a row for each column, and the lines go from row to row with crow's feet at their ends](img/db-physical.svg)

**A table** is `table name { … }`, with its columns inside the block, one per line. The spaces between the words do not matter: line them up if you like.

**A column** is its name, its type, and then its marks:

| Written | Means | Drawn |
|---|---|---|
| `id bigint pk` | the primary key: the column that names each row | `PK`, and the name in bold |
| `email varchar(255) unique` | no two rows have the same value | `UQ` |
| `email varchar(255) not null` | every row has a value here | the type alone |
| `name varchar(100)` | the column can be empty (null): this is the default, as in SQL | a `?` after the type: `varchar(100)?` |
| `customer_id bigint fk=customers.id` | a foreign key: it holds the key of a row of another table | `FK`, and a line to that table |
| `total decimal(10,2) default=0` | the value when none is given | `= 0` after the type |

A type of several words goes in quotes: `amount "double precision"`. So does a default with spaces: `status varchar(20) default="new order"`. A primary key is never empty, so `pk` needs no `not null`.

**Keys of several columns, and indexes,** go on their own line in the block, after the columns:

| Written | Means |
|---|---|
| `pk (order_id, product_id)` | the primary key is the pair: both columns are drawn `PK` |
| `unique (user_id, name)` | no two rows have the same pair (written in small text at the bottom of the table) |
| `index (customer_id, created_at)` | an index, which helps the database find rows fast; `index by_date (created_at)` gives it a name |

## The lines and their ends

In a physical model, you do not write the lines: **each foreign key is a line.** It leaves the row of the column the key points to, and arrives at the row of the foreign key. In the shop, the line from `customers.id` to `orders.customer_id` says "an order belongs to a customer".

The ends of a line say **how many**, in crow's foot notation. The symbol next to the box is the most; the one farther away is the least:

<!-- picture: db-ends -->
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

![Person on the left, joined to four entities: to Passport with a bar and a circle (zero or one), to Heart with two bars (exactly one), to Order with a foot and a circle (zero or more), and to Address with a foot and a bar (one or more)](img/db-ends.svg)

| End | Means | Written (logical model) |
|---|---|---|
| two bars | exactly one | `"1"` |
| a bar and a circle | zero or one | `"0..1"` |
| a foot and a circle | zero or more | `"0..*"` or `"*"` |
| a foot and a bar | one or more | `"1..*"` |

**Wombat picks the ends of a foreign key** from its column:

- At the table with the foreign key: zero or more (a foot), because many orders can have the same customer. When the column is `unique`, or is the whole primary key, it is zero or one: a table that adds to another one, row for row (`user_id bigint pk fk=users.id`).
- At the table it points to: exactly one when the foreign key is `not null`, and zero or one when it can be empty (a product with no category).

**The direction:** from left to right by default. A table that is pointed to comes before the tables that point to it, so the lines go from the key to the foreign keys. `direction=left` turns it around. With `direction=down`, the tables go from the top down, and the lines leave from the bottom of a table and arrive at the top of the next one (not at the rows).

**A table that points to itself** (a category inside another category, a comment that answers another comment) gets a small loop on its side, from one row to the other.

### Schemas, checks and views

A real database has more than tables, and a physical model has a place for each piece:

<!-- file: examples/shop-schemas.wombat -->
<!-- picture: db-schemas -->
```wombat
diagram db physical "A shop with schemas"
# Two schemas, a table outside them, checks and a view. Run: wombat examples/shop-schemas.wombat

schema sales {
  table customers {
    id bigint pk
    email text not null unique
  }
  table orders {
    id bigint pk
    customer_id bigint not null fk=customers.id
    total numeric not null default=0
    check positive_total (total >= 0)
  }
}
schema stock {
  table products {
    id bigint pk
    name text not null
    price numeric not null
    check (price > 0)
  }
}
table order_lines {
  order_id bigint not null fk=sales.orders.id
  product_id bigint not null fk=products.id
  quantity int not null
  pk (order_id, product_id)
  check (quantity > 0)
}
view big_orders from=orders,customers {
  id bigint
  email text
  total numeric
}
note "Orders above 1000." on big_orders
```

![Two dashed boxes, the schemas sales (customers and orders) and stock (products), and the table order_lines outside them. Under the columns of orders, products and order_lines, a small line with their check. The view big_orders has a dashed border, «view» before its name, and dashed arrows to orders and customers](img/db-schemas.svg)

- **A schema** puts tables together, as a folder: `schema sales { table orders { … } }`. It is drawn as a group with its name in the corner. Inside the schema, `orders` is enough; outside it, the full name is `sales.orders`, also in `fk=sales.orders.id` and in the hints. A short name works anywhere while only one schema has it; when two do, Wombat asks for the full name.
- **A check** is a test every row passes: `check (price > 0)`, or with a name, `check positive_total (total >= 0)`. It is written in the block of its table, as in SQL, and drawn under the columns. A check that names no column of its table gets a warning.
- **A view** is a saved query: `view big_orders from=orders,customers { … }`, with the columns it shows. It is drawn like a table, with `«view»` before its name and a dashed border, and a dashed arrow to each table (or view) of `from=`. A view has no `pk`, `fk=`, index or check: those belong to the tables it reads.
- **Names that are SQL words,** such as `order`, `user`, `group`, `key` or `check`, get a warning: most databases accept them only in quotes. Call the table `orders`.

### From SQL, and back

A database that already exists is drawn with one command. `--from-sql` reads the `CREATE TABLE` lines of a SQL file and writes the `.wombat`:

```text
wombat --from-sql schema.sql                 writes schema.wombat next to it
wombat schema.wombat -o schema.png           then draw it, as any diagram
```

- It reads PostgreSQL (also what `pg_dump` writes), MySQL (also `mysqldump`) and SQLite: `CREATE TABLE` with its columns, keys, `unique`, `REFERENCES` and `CHECK`; `ALTER TABLE … ADD CONSTRAINT`; `CREATE INDEX`; `CREATE SCHEMA`; and `CREATE VIEW`, with the columns of its `SELECT` and the tables of its `FROM` and `JOIN`.
- What does not change the picture (functions, triggers, sequences, `INSERT`, `SET`…) is skipped, and one line says how many of each. What it cannot draw (an index on `lower(email)`, a view with `*`) gets a warning with the line and the column in the SQL file.
- The default schema (`public`, `dbo`, `main`) is left out, `integer DEFAULT nextval(…)` is written `serial`, the partitions of a table are left out, and a name with a space becomes `Order_Details`, with a warning.
- It does not write over a `.wombat` that is already there: give `-o` to do it on purpose.
- `--from-dbml shop.dbml` does the same with the language of [dbdiagram.io](https://dbml.dbdiagram.io/docs/): `Table`, `Ref`, `indexes`, `TableGroup` (a group) and a table's `Note`.

The other way, `--to-sql postgres` (or `mysql`, `sqlite`) prints the SQL that creates the tables of a physical diagram, or writes it with `-o shop.sql`:

```text
wombat examples/shop-schemas.wombat --to-sql postgres -o shop.sql
```

The tables come first, then the foreign keys, with `ALTER TABLE`, so their order does not matter (in SQLite, inside the tables). A diagram does not keep the query of a view, so a view is written as a comment for you to finish, with a warning. SQLite has no schemas: `sales.orders` becomes `sales_orders`.

## A logical model

<!-- file: examples/shop-entities.wombat -->
<!-- picture: db-logical -->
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

![Customer, Order, Product and Category from left to right: Order is joined to Customer by its foreign key, to Product by the line "contains", and Category to Product by the line "is in"](img/db-logical.svg)

**An entity** is `entity Name { … }`, with its attributes inside. An attribute is written like a column, but the type is optional: `price` or `price decimal`. The marks are the same: `pk`, `unique`, `not null`, `null`, `fk=Entity.attribute`, `default=`. An entity with no attributes needs no block: `entity Category`.

**A line written by hand** joins two entities that have no foreign key between them, often because many go with many (an order has many products, and a product is in many orders):

```text
Order "0..*" -- "1..*" Product : contains
```

The text at each end says how many of the entity at that end: `1`, `0..1`, `0..*` (or `*`), or `1..*`. Read the line from each side: "an order contains one or more products", and "a product is in zero or more orders". The verb after ` : ` names the relationship.

A logical model has no indexes: they belong to a database, and go in the physical model.

## A conceptual model

The first level says what the shop keeps data about, and how those things are related. It has no types and no tables yet.

<!-- file: examples/shop-concepts.wombat -->
<!-- picture: db-conceptual -->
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

![The shop in Chen's notation, from left to right: Customer, the diamond Places, Order, the double diamond Has, the double rectangle Line, the diamond Contains, Product, the diamond IsIn and Category, each entity with its attributes in ovals around it](img/db-conceptual.svg)

| Written | Drawn | Means |
|---|---|---|
| `entity Customer { … }` | a rectangle | a thing the shop keeps data about |
| `weak entity Line { … }` | a double rectangle | a thing that exists only inside another one: a line of an order |
| `relationship Places` | a diamond | how entities are related: a customer places orders |
| `identifying relationship Has` | a double diamond | the relationship that ties a weak entity to the entity it depends on |

**The attributes** go in the block, one per line, and are drawn in ovals around their entity:

| Written | Drawn | Means |
|---|---|---|
| `id key` | the name underlined | the key: it tells the customers apart |
| `position partial` | a dashed line under the name | the partial key of a weak entity: it tells apart the lines of one order |
| `phone multi` | a double oval | many values: a customer can have several phones |
| `total derived` | a dashed oval | computed from other data: the total of an order |
| `name { first; last }` | the parts in ovals, one step further out | a composite attribute, made of parts (one per line, or with `;` on one line) |

A relationship can have attributes too: `relationship WorksOn { hours }`.

**The lines** join an entity and a relationship, never two entities or two relationships. Write them in the order you read them: `Customer "1" -- Places == "N" Order` reads "a customer places N orders".

- `--` is a single line: **partial** participation. Some customers place no order.
- `==` is a double line: **total** participation. Every order is placed by a customer.
- The text next to an entity is its **cardinality**: `1`, `N`, `M` (or another letter), or `(min,max)` such as `(0,N)`.

**A relationship of an entity with itself** has two lines, each with a role after ` : `. The role is drawn with the cardinality, at the entity. With `(min,max)`, the numbers say how many times each employee takes part: as a manager, from 0 to N times; as a report, 0 or 1 time.

<!-- picture: db-recursive -->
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

![Employee with two lines to the diamond Manages: "(0,N) manager" on one, "(0,1) report" on the other](img/db-recursive.svg)

**A relationship of three entities** (an instructor teaches a course in a room) has three lines, which arrive along the sides of its diamond.

**The attributes inside the box:** with many attributes the ovals take room. `attributes=inside` on the first line lists them in the box of the entity instead: the key underlined, `{phone}` for many values, `/age` for a derived one, and the parts of a composite indented. The attributes of a relationship stay in ovals.

<!-- picture: db-inside -->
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

![Customer and Order as boxes with their attributes listed inside, joined through the diamond Places](img/db-inside.svg)

**The direction:** from left to right by default, with the ovals above and below each entity. With `direction=down`, the ovals go to the left and the right.

## Kinds of an entity: specialization and generalization

Some entities are kinds of another one: a secretary, a technician and an engineer are all employees. Each kind has the attributes of an employee (it **inherits** them), and its own: a secretary also has a typing speed.

- **Specialization** starts from the general entity and finds its kinds: Employee, then Secretary and Engineer.
- **Generalization** starts from the kinds and finds what they share: Car and Truck, then Vehicle.

The picture is the same, so Wombat has one statement with two names: `specialization Employee { … }` or `generalization Vehicle { … }`. The general entity is the **superclass**; the kinds in the block are its **subclasses**. They are entities like the others, declared with `entity`, with their own attributes and relationships.

<!-- file: examples/staff-kinds.wombat -->
<!-- picture: db-kinds -->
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

![Employee at the top. Below it, a circle with d and the text job_type, with lines to Secretary, Technician and Engineer; a second circle with d, joined to Employee by a double line, with lines to Salaried and Hourly; and one line from Employee to Manager. Each line to a kind has a small arc across it](img/db-kinds.svg)

| Written | Drawn | Means |
|---|---|---|
| `disjoint` (the default) | `d` in the circle | an entity is of one kind only |
| `overlapping` | `o` in the circle | an entity can be of several kinds: a person is a student and a professor |
| `partial` (the default) | a single line from the superclass | some entities are of no kind |
| `total` | a double line from the superclass | every entity is of some kind: every employee is salaried or hourly |
| `by=job_type` | the name on the line from the superclass | the attribute of the superclass that says the kind |
| `Secretary "secretary"` | the value at the kind | with `by=`, the value of that attribute for this kind |

- **The small arc** on each line to a kind is the subset sign: it opens toward the superclass. Every secretary is an employee.
- **One kind alone** (`specialization Employee { Manager }`) has no circle: one line, with the arc.
- **A kind of a kind:** a kind can be the superclass of another specialization (Student, then Graduate and Undergraduate). An entity can also be a kind of two superclasses, if they share their key.
- **The attributes of a kind** are its own: it does not repeat those of its superclass. With `attributes=inside`, its box lists only its own.
- **The direction:** a hierarchy reads best from the top down, so write `direction=down` on the first line, as above.

### Union types

Sometimes an entity is one of several others that have nothing in common: the owner of a vehicle is a person, a bank or a company. That is a **union type** (also called a category): `union Owner { Person; Bank; Company }`. The entities it comes from have keys of their own, and an owner is one of them.

<!-- picture: chen-union -->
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

![Person, Bank and Company at the top, their lines joining at a circle with the sign ∪; a double line goes from the circle to Owner, with the subset sign; Owner owns N vehicles](img/chen-union.svg)

- The circle has `∪`, and the subset sign is on the line to the union: every owner is one of the three.
- `total` (a double line) says every person, bank and company is an owner; `partial` (the default) says some are. A union has no `disjoint` nor `overlapping`.
- The union entity needs no key of its own: it has the key of the entity it comes from.

### Aggregation

A relationship can take part in another relationship, as if it were an entity: an employee works on a project, and that work uses a machine. **Aggregation** puts the relationship and its entities in a box, `aggregation Assignment { Employee; WorksOn; Project }`, and the box joins other relationships with its name.

<!-- picture: chen-aggregation -->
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

![The box Assignment holds Employee, WorksOn and Project; a line from the border of the box goes to the relationship Uses, and on to Machine](img/chen-aggregation.svg)

- The block lists one relationship and all its entities, declared outside, one per line.
- The lines of the aggregation end on its border. Its name is used in a line as an entity's would be.

## Groups, notes and styles

They work as in [free diagrams](free/README.md): `group sales "Sales" { … }` around some tables, `note "Kept for 5 years." on orders` beside a table, `style`, and the hints `rank same`, `place` and `align`. A table takes the options `style`, `fill` (the color of the band with its name, or of the rectangle of an entity in a conceptual model), `stroke`, `text` and `line`:

```text
style hr fill=#fdebd0
entity Employee style=hr {
  id pk
}
```

## What Wombat checks

In the physical and the logical model:

- Each table (or entity) has one name, and each column one name in its table.
- `fk=` names a table and a column that exist. If not, it says which name you may have meant: `there is no table "customer". Did you mean customers?`
- A foreign key points to a primary key or to a `unique` column (a warning).
- A foreign key has the type of the column it points to (a warning). Some types have other names in some databases, and count as the same: `int`, `integer`, `int4` and `serial`; `bigint`, `int8` and `bigserial`; `smallint`, `int2` and `smallserial`.
- Every table has a primary key (a warning), and every column of a physical model has a type.
- `pk ( )`, `unique ( )` and `index ( )` name columns of their table.
- A line written by hand has how many at both ends, in a form crow's foot can draw. A line that repeats a foreign key gets a warning; give it a verb if it is another relationship.
- `table` is for the physical model and `entity` for the logical one. A physical model has no lines written by hand, and a logical model has no indexes, checks, views or schemas.
- A short table name that two schemas have is an error: write `sales.orders`. A table name has no dot (put the table in a schema), and a schema is not inside another one.
- A check has its test in brackets, and names a column of its table (a warning). A view says `from=`, reads tables or views that exist (not itself), and has no `pk`, `fk=`, index or check. A foreign key points to a table, not to a view.
- A table, a view, a schema or a column with the name of an SQL word (`order`, `user`, `group`, `select`, `from`, `where`, `table`, `index`, `key`, `check`, `default`, `limit`) gets a warning.

In the conceptual model:

- A line joins an entity and a relationship. Two entities need a relationship between them, and two relationships are never joined.
- A relationship has two lines or more.
- A weak entity has an identifying relationship with the entity it depends on, and `==` on its side: it cannot exist alone. An identifying relationship joins a weak entity.
- A weak entity has a `partial` key, and the other entities a `key` (warnings). A relationship has no key, and a weak entity no key of its own. A key is not `multi` nor `derived`. A composite attribute is a key as a whole, not by one of its parts.
- The cardinality is next to the entity, and is `1`, a letter, `*`, or `(min,max)` with the minimum not above the maximum.
- A specialization joins declared entities, never a relationship; a kind is not a weak entity, not its own superclass, and not twice a kind of the same superclass. No circles: if Engineer is a kind of Employee, Employee is not a kind of Engineer.
- `by=` names an attribute of the superclass, a value after a kind needs `by=`, and two kinds do not have the same value.
- A kind does not repeat an attribute of its superclass (a warning), and gets no "has no key" warning: it has the key of its superclass. An entity that is a kind of two superclasses with different keys is a union type: the warning says to write it with `union`.
- A union comes from two entities or more, and has no `disjoint`, `overlapping` nor `by=`.
- An aggregation holds one relationship and all its entities, each in one aggregation; a warning when it takes part in no relationship.

## Not drawn yet

Reading SQL Server or Oracle files, and the comments of the columns.

## Next

The [reference](reference.md) has every statement, option and command on one page.
