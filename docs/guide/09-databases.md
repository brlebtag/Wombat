# Databases: tables and entities

A database keeps its data in tables. To plan a database, or to explain one, people draw it: a box for each table, a row for each column, and lines for the links between the tables. Wombat draws two kinds of these diagrams:

| First line | Shows | For |
|---|---|---|
| `diagram db physical` | the tables as the database keeps them: the columns with their types, the keys, the defaults, the indexes | the people who build or use the database |
| `diagram db logical` | the entities and their attributes, the keys, and how many of one go with how many of another; the types are optional | the design, before you choose a database |

A third kind, the conceptual model (entities, relationships and attributes in ovals, as Peter Chen drew them), will come in a later version.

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

## Groups, notes and styles

They work as in [free diagrams](02-free.md): `group sales "Sales" { … }` around some tables, `note "Kept for 5 years." on orders` beside a table, `style`, and the hints `rank same`, `place` and `align`. A table takes the options `style`, `fill` (the color of the band with its name), `stroke`, `text` and `line`:

```text
style hr fill=#fdebd0
entity Employee style=hr {
  id pk
}
```

## What Wombat checks

- Each table (or entity) has one name, and each column one name in its table.
- `fk=` names a table and a column that exist. If not, it says which name you may have meant: `there is no table "customer". Did you mean customers?`
- A foreign key points to a primary key or to a `unique` column (a warning).
- A foreign key has the type of the column it points to (a warning). Some types have other names in some databases, and count as the same: `int`, `integer`, `int4` and `serial`; `bigint`, `int8` and `bigserial`; `smallint`, `int2` and `smallserial`.
- Every table has a primary key (a warning), and every column of a physical model has a type.
- `pk ( )`, `unique ( )` and `index ( )` name columns of their table.
- A line written by hand has how many at both ends, in a form crow's foot can draw. A line that repeats a foreign key gets a warning; give it a verb if it is another relationship.
- `table` is for the physical model and `entity` for the logical one. A physical model has no lines written by hand, and a logical model has no indexes.

## Not drawn yet

The conceptual model (Chen's notation, with relationships as diamonds) is the next step. Wombat does not draw views, schemas (`sales.orders`) or check constraints yet, and it does not read or write SQL.

## Next

The [reference](20-reference.md) has every statement, option and command on one page.
