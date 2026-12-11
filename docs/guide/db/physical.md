<!-- diagram: db physical -->
# Physical models

A physical model shows **the tables as the database keeps them**: each column with its type, the keys, the defaults, the indexes and the checks, and the lines of the foreign keys between the tables. Use it to plan a database, to explain one to a new person on the team, or to draw one that exists ([from its SQL](from-sql.md)).

## At a glance

<!-- file: examples/shop-tables.wombat -->
<!-- picture: db/physical-glance -->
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

![Five tables of a shop, from left to right: customers, orders and order_items on top, categories and products below; each table has a band with its name and a row for each column, and the lines go from row to row with crow's feet at their ends](../img/db/physical-glance.svg)

## Your first one

<!-- picture: db/physical-first -->
```wombat
diagram db physical "Blog"
table authors {
  id    bigint        pk
  name  varchar(100)  not null
}
table posts {
  id         bigint  pk
  author_id  bigint  not null fk=authors.id
  title      text    not null
}
```

![Two tables, authors and posts; a line goes from the row id of authors to the row author_id of posts, with two bars at authors and a crow's foot at posts](../img/db/physical-first.svg)

- `table authors { … }` is a **table**: a band with its name, and a row for each column.
- Each line of the block is a **column**: its name, its type, then its marks. The spaces between the words do not matter: line them up if you like.
- `fk=authors.id` makes `author_id` a **foreign key**: it holds the key of an author. Wombat draws the line for it: you never write the lines of a physical model.

## Columns and their marks

<!-- picture: db/physical-columns -->
```wombat
diagram db physical "Columns"
table users {
  id          bigint        pk
  email       varchar(255)  unique not null
  nickname    varchar(50)
  role        varchar(20)   not null default=reader
  bio         "character varying"
  status      varchar(20)   default="new user"
}
```

![The table users: id marked PK in bold; email marked UQ; nickname with a question mark after its type; role with = reader; bio with the type character varying; status with = new user](../img/db/physical-columns.svg)

| Written | Means | Drawn |
|---|---|---|
| `id bigint pk` | the **primary key**: the column that names each row | `PK`, and the name in bold |
| `email varchar(255) unique` | no two rows have the same value | `UQ` |
| `email varchar(255) not null` | every row has a value here | the type alone |
| `nickname varchar(50)` | the column can be empty (null): the default, as in SQL | a `?` after the type |
| `role varchar(20) default=reader` | the value when none is given | `= reader` after the type |
| `author_id bigint fk=authors.id` | a **foreign key** | `FK`, and a line to that table |

A type of several words goes in quotes: `bio "character varying"`. So does a default with spaces: `default="new user"`. A primary key is never empty, so `pk` needs no `not null`.

## Keys of several columns, and indexes

<!-- picture: db/physical-keys -->
```wombat
diagram db physical "Keys"
table memberships {
  user_id   bigint     not null
  group_id  bigint     not null
  joined    timestamp  not null
  nickname  varchar(50)
  pk (user_id, group_id)
  unique (group_id, nickname)
  index by_date (joined)
}
```

![The table memberships: user_id and group_id both marked PK; under the columns, in small text, the unique pair and the index by_date](../img/db/physical-keys.svg)

These go on their own line in the block, after the columns:

| Written | Means |
|---|---|
| `pk (user_id, group_id)` | the primary key is the pair: both columns are drawn `PK` |
| `unique (group_id, nickname)` | no two rows have the same pair |
| `index (joined)`, `index by_date (joined)` | an index, which helps the database find rows fast, with or without a name |

## The ends of a line: how many

<!-- picture: db/physical-ends -->
```wombat
diagram db physical "How many"
table users {
  id bigint pk
}
table profiles {
  user_id bigint pk fk=users.id
  bio text
}
table posts {
  id bigint pk
  user_id bigint not null fk=users.id
}
table categories {
  id int pk
}
table products {
  id bigint pk
  category_id int fk=categories.id
}
```

![users joined to profiles with a bar and a circle at profiles (zero or one), and to posts with a crow's foot (many) and two bars at users; categories joined to products with a bar and a circle at categories (the key can be empty)](../img/db/physical-ends.svg)

Each line has a symbol at each end, in **crow's foot** notation: the symbol next to the box is the most, the one farther away the least. Wombat picks them from the column:

- **At the table with the foreign key:** zero or more (a foot), as many posts have the same user. When the column is `unique`, or is the whole primary key, zero or one: a table that adds to another, row for row (a profile).
- **At the table it points to:** exactly one (two bars) when the foreign key is `not null`, and zero or one when it can be empty (a product with no category).

The [logical model](logical.md#how-many-at-each-end) shows all four ends side by side.

## A table that points to itself

<!-- picture: db/physical-self -->
```wombat
diagram db physical "Comments"
table comments {
  id         bigint  pk
  parent_id  bigint  fk=comments.id
  body       text    not null
}
```

![The table comments with a small loop on its side, from the row id to the row parent_id](../img/db/physical-self.svg)

A comment that answers another comment: the line is a small loop on the side of the table, from one row to the other.

## The direction

<!-- picture: db/physical-down -->
```wombat
diagram db physical "Top down" direction=down
table authors {
  id bigint pk
}
table posts {
  id bigint pk
  author_id bigint not null fk=authors.id
}
table comments {
  id bigint pk
  post_id bigint not null fk=posts.id
}
```

![authors at the top, posts under it, comments at the bottom; the lines go from the bottom of one table to the top of the next](../img/db/physical-down.svg)

The tables go from left to right by default: a table that is pointed to comes first, and the lines go from row to row. `direction=left` turns it around. With `direction=down`, the tables go from the top down, and the lines leave from the bottom of a table and arrive at the top of the next one (not at the rows).

## Schemas

<!-- picture: db/physical-schemas -->
```wombat
diagram db physical "Schemas"
schema sales {
  table customers {
    id bigint pk
  }
  table orders {
    id bigint pk
    customer_id bigint not null fk=customers.id
  }
}
schema stock {
  table products {
    id bigint pk
  }
}
table order_lines {
  order_id bigint not null fk=sales.orders.id
  product_id bigint not null fk=products.id
  pk (order_id, product_id)
}
```

![Two dashed boxes, sales with customers and orders, and stock with products; the table order_lines outside them, with lines to orders and products](../img/db/physical-schemas.svg)

A **schema** puts tables together, as a folder: `schema sales { table orders { … } }`. It is drawn as a group with its name in the corner. Inside the schema, `orders` is enough; outside it, the full name is `sales.orders`, also in `fk=sales.orders.id`. A short name works anywhere while only one schema has it; when two do, Wombat asks for the full name.

## Checks

<!-- picture: db/physical-checks -->
```wombat
diagram db physical "Checks"
table products {
  id bigint pk
  price numeric not null
  stock int not null default=0
  check (price > 0)
  check enough (stock >= 0)
}
```

![The table products; under its columns, two small lines with its checks: price > 0, and enough: stock >= 0](../img/db/physical-checks.svg)

A **check** is a test every row passes: `check (price > 0)`, or with a name, `check enough (stock >= 0)`. It is written in the block of its table, as in SQL, and drawn under the columns.

## Views

<!-- picture: db/physical-views -->
```wombat
diagram db physical "Views"
table customers {
  id bigint pk
  email text not null
}
table orders {
  id bigint pk
  customer_id bigint not null fk=customers.id
  total numeric not null
}
view big_orders from=orders,customers {
  id bigint
  email text
  total numeric
}
```

![The view big_orders, with a dashed border and «view» before its name, with dashed arrows to the tables orders and customers](../img/db/physical-views.svg)

A **view** is a saved query: `view big_orders from=orders,customers { … }`, with the columns it shows. It is drawn like a table, with `«view»` before its name and a dashed border, and a dashed arrow to each table (or view) of `from=`. A view has no `pk`, `fk=`, index or check: those belong to the tables it reads.

## Groups, notes, styles and hints

<!-- picture: db/physical-hints -->
```wombat
diagram db physical "Hints"
style audit fill=#fdebd0
group sales "Sales" {
  table customers {
    id bigint pk
  }
  table orders {
    id bigint pk
    customer_id bigint not null fk=customers.id
  }
}
table logs style=audit {
  id bigint pk
  order_id bigint fk=orders.id
}
table payments {
  id bigint pk
  order_id bigint not null fk=orders.id
}
rank same logs payments
place logs below payments
align orders payments
note "Kept for 5 years." on logs
```

![A group Sales around customers and orders; the table logs with an orange band and a note, below payments](../img/db/physical-hints.svg)

They work as in [free diagrams](../free/README.md). A table takes the options `style`, `fill` (the color of the band with its name), `stroke`, `text` and `line`.

## Everything on one table

| Written | What it is |
|---|---|
| `table t { … }` | a table |
| `name type`, `pk`, `unique`, `not null`, `default=x`, `fk=t.c` | a column and its marks |
| `"double precision"`, `default="two words"` | words in quotes |
| `pk (a, b)`, `unique (a, b)`, `index name (a, b)` | keys of several columns, indexes |
| `schema s { table t { … } }`, `s.t` | schemas, full names |
| `check (test)`, `check name (test)` | checks |
| `view v from=a,b { … }` | a view |
| `group`, `note`, `style`, `rank`, `place`, `align` | as in free diagrams |

## What Wombat checks

<!-- expect: error: there is no table "customer". -->
```wombat
diagram db physical
table customers {
  id bigint pk
}
table orders {
  id bigint pk
  customer_id bigint fk=customer.id
}
```

```text
error: there is no table "customer". Did you mean customers?
```

<!-- expect: warning: orders.customer_id is bigint, but customers.id is int. -->
```wombat
diagram db physical
table customers {
  id int pk
}
table orders {
  id bigint pk
  customer_id bigint fk=customers.id
}
```

```text
warning: orders.customer_id is bigint, but customers.id is int. A foreign key has the type of the column it points to.
```

<!-- expect: warning: the table "logs" has no primary key -->
```wombat
diagram db physical
table logs {
  msg text
}
```

```text
warning: the table "logs" has no primary key: mark a column pk, or write pk (a, b) for a key of several columns.
```

<!-- expect: warning: the table "order" has the name of an SQL word -->
```wombat
diagram db physical
table order {
  id bigint pk
}
```

```text
warning: the table "order" has the name of an SQL word, so most databases need it in quotes: call it orders
```

<!-- expect: warning: the check (price > 0) names no column of t. -->
```wombat
diagram db physical
table t {
  id bigint pk
  check (price > 0)
}
```

```text
warning: the check (price > 0) names no column of t. A check tests the columns of its table: check (total >= 0)
```

And also:

- each table has one name, and each column one name in its table; every column has a type;
- a foreign key points to a primary key or to a `unique` column (a warning), and to a table, not to a view; types with other names in some databases count as the same (`int`, `integer`, `int4`, `serial`…);
- `pk ( )`, `unique ( )` and `index ( )` name columns of their table;
- a physical model has no lines written by hand, and uses `table`, not `entity`;
- a short table name that two schemas have is an error; a schema is not inside another one;
- a view says `from=`, reads tables or views that exist (not itself), and has no `pk`, `fk=`, index or check.

Next: [the logical model](logical.md), one level up.
