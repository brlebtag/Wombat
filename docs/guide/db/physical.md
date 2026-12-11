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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=jZLLbuMwDEX3_oqLdmMDmYxToJsC_YlO9wFtMbEQ61GJniQYzL8P_EoUT9BWO4pX5LmklKZ9IANVwTfnqGtq8fCrcR5CVcvxIXvEe8NTBLcDITbOr0AR0jAUCVUUGQdmP1yZNd46-4KjMxUJ-ETGtxx_9s9-jHXWYy7LhhB1F8UZDhF_MkArXE6l99rKHPlDBrAh3U4XvynUDYX86fm5ADqrPzqGdQLbtW0GWDKMhXZTlkUG1IFJWG1JANGGo5Dxg3B-D8U76lp5te6YF9nfCdYFdY90gTqyzsa2vXIhuLTZHV4vA1hrtWBbwKXuxAnNk4DiWhtq8025eirumCh7Xqv4hDyhWiW9Fha3WtiMPqdYpTZT_HEkI7sPTnW13DhOtVN-Un90ZEXLua88D-c_9E1f9oB8xlglTa7Qc-FvboaE9y6cB840CwwLGdOaJ870I11_XVkWtxvxQdf8xUYuwNceS-RbnoHXU2Ard2g_h00__Q3CPw&name=db-physical-glance)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=Tc5BCsIwEAXQfU7x6Uo3Ug_gxovIpInp0DQJyVQq4t3FNoXM8g-8_w2TyzTDaKTxXXggj-7uo-uUkPYWtMgYc8FHAWwAQLPjIKiXJgUEmi3wojyMlE_Xvj8DIQrC4r36VinFIq2DFtuYvevxfx_5oeA53eqUCxsFCIu3uyF23eY0jT8&name=db-physical-first)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bY_LCsJADEX3-YrLrOxOhC5d-SVpJ7bBmVTnoRTx36WiRcTsEu453HjlIXGE73Ae56w9B7jDFGq07KhwFwQ1S8q4E6Ae63Q6qJXPdj4RIJE1vA9XTv3IabNr2waoppcqsKnAaggEmPYn4yjf2XbbEJCmIPi1bBtgxeHlyDWUfRL2kmgpM63F3EJwXyQt-Kw2OAJy4VLzP-tH5kxur18dPegJ&name=db-physical-columns)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bY1LCsMwDET3PsWQlQNZdNNT9BBBjkWiJnZcf0pD6d2L-wkUquW8GT0rNEZysAZh2pIMtKA58ZYalcksDMfOcEyThIS7Akri2IsFYGQUn1HPrxm-LIsCxriW8Cr85-dVPNc5sjhOmVz44V6G2ZNj4EpxmCjq46FVQJihP-5ul1RQvFwKQ3-zbn9RqXjLN5itt5QZ-m1v1UM9AQ&name=db-physical-keys)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bc5dDoIwEATg955iwgG8Ae_egmx_wE1L27RLlBjvbhQUDTzvzDdrmYZCI6xGvsyVDQU053TFSHFulJAODlN1peKuALbQPHAUZK8e6zmX1HNwS-KV7X5j6H37Bk5sFaA5QdxNtnaqcoDvpJgEcQrhz_sghsQNqbD7Svsf7WSOh9by3K213rebt6w8AQ&name=db-physical-ends)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYtRCoQwDET_c4rBA3gDvzzIkpquG2zTohFWxLuLYOdnmDc8UZ5XzpCA-js2nTihG0vO0XzryDmkiOndOAlQQUvQWc2BuhBQeY3mn-du_LsMTe1VCAhFjtf1-PenrThsT4kuugE&name=db-physical-self)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=dc3BDcIwDAXQe6f46gBs0C24oyQOrdXEjhJXCCF2R4UILuVo-_t9YjdXl0EeZbk3Di5hPGsB6U1GENcYjFWmfR7M-RThNlu0NjwGgAmeZxZDWYdnDxRtdnBG_7z8tqIG2VLCdZ06e2L6QkFzjnJs7SV_pHf_x3kB&name=db-physical-down)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=dY9BDoMgFET3nGLiqk0ab9BT9AAGgeoPCAZw0TTc3USUsig7Pn_-zBtJfPJ8gRyxzp9Aght0LzGrhYeOheOBwI0K-DIg8tEoiC1Etyif_wCSGGkiG7FqBqQidF42VSg2w29jXYTdjMFbP0tKT_JwTYUnOqErntU7uYnYxEmswhkM2bNNnv-nH537XCADnCkN_cVwajVul_ujuryzxHY&name=db-physical-schemas)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PY07DsMgEET7PcXIldP5AnaTk8BCYAUGxKeIotzdQlbSvpk3Y0S5qk4YjeLfTVhFLE9vObSFutLRotRsBveGDwFioMVJ6iiBgFKFLdI4bRVGyh1pxEhA65kDZu8HYexLjdj3jQCeD1hv_cD2-DOb8nAe6z1w7DP70gU&name=db-physical-checks)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=dY5LCoNAEET3fYrCdcgNvEa2MuO0pnE-MtPGhODdQ4jmB-6KglevnJg-mwBnMZ5vRVrjUZ2E51KRGusZ7VQ0Bc4FdwLEwUovUTEOBHAw4qF8VcSkiJP3tKxgym6H2iabT7_R6Ib6bTyKI0CTGo84Bc7SfmsuwvOTb1ZTl1OoX_mw8_rn8v82LfQA&name=db-physical-views)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=jdA9asQwEAXgXqd4aPslTUr3gZQ5QBhbPys8loRGJpiwdw-W114TCKQSvBm-ecgE8oUmmB75tkgYiKHfQqyildSFLWg2ocIF5u7ijO3Ni_IlzRlCbAX6Y300vhVQqWeLYZaaJlukZUAw6IMPsSKPCrgfi6mYP7dwMJ_PSUwVcWaGG7vjyjWYpt7VpnLygla926qv_i-9XT7Bbuy2Miu2Q5mWycYq_wHOzc5SoThCaHrU2kmVmYZH1ltOX88JcfBx_5ojjala6HebK1wqeMViqchVI8WmqB8&name=db-physical-hints)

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
