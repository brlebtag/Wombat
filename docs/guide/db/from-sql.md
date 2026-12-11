# From SQL, and back

A database that already exists is drawn with one command, and a physical diagram writes the SQL that creates its tables.

## From SQL

`--from-sql` reads the `CREATE TABLE` lines of a SQL file and writes a `.wombat` [physical model](physical.md):

```text
wombat --from-sql shop.sql                 writes shop.wombat next to it
wombat shop.wombat -o shop.png             then draw it, as any diagram
```

For example, this file:

```text
CREATE TABLE customers (
  id bigint PRIMARY KEY,
  email varchar(255) NOT NULL UNIQUE
);
CREATE TABLE orders (
  id bigint PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id),
  total numeric(10,2) NOT NULL DEFAULT 0,
  CHECK (total >= 0)
);
CREATE INDEX orders_by_customer ON orders (customer_id);
CREATE FUNCTION f() RETURNS int AS $$ SELECT 1 $$ LANGUAGE sql;
```

prints `shop.sql: skipped (nothing to draw): CREATE FUNCTION` and writes:

<!-- picture: db/from-sql -->
```wombat
diagram db physical "shop"
# From shop.sql by wombat --from-sql (2 tables).

table customers {
  id bigint pk
  email varchar(255) unique not null
}

table orders {
  id bigint pk
  customer_id bigint not null fk=customers.id
  total numeric(10,2) not null default=0
  index orders_by_customer (customer_id)
  check (total >= 0)
}
```

![The tables customers and orders, joined from customers.id to orders.customer_id; under the columns of orders, its index and its check](../img/db/from-sql.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=dY5JTsQwEEX3PsVXs7ElEoVIvQxLrhGVh3SseEh7ACLUd0cBQrNhV_X1673Sli6JPLTEOm_ZKnI45TmuJ_aAlxQ99qXNVwe54S16SQVNM6Xomz3kPQpJZ7JoGfuaoGou0ZuU8cEAqyHtxYaCdWGA8WQdXimpmRLvz2eBGuy1GoRYEKpz7HaAYtL_UA7FeM-Pc0zL8PtBazUDSizkEKo3ySr-1D324l7XZqLqytDtlqDN-492lNt4cMD_CMXun41awL_BzwM6wW7sEw&name=db-from-sql)

- It reads PostgreSQL (also what `pg_dump` writes), MySQL (also `mysqldump`) and SQLite: `CREATE TABLE` with its columns, keys, `unique`, `REFERENCES` and `CHECK`; `ALTER TABLE … ADD CONSTRAINT`; `CREATE INDEX`; `CREATE SCHEMA`; and `CREATE VIEW`, with the columns of its `SELECT` and the tables of its `FROM` and `JOIN`.
- What does not change the picture (functions, triggers, sequences, `INSERT`, `SET`…) is skipped, and one line says how many of each. What it cannot draw (an index on `lower(email)`, a view with `*`) gets a warning with the line and the column in the SQL file.
- The default schema (`public`, `dbo`, `main`) is left out, `integer DEFAULT nextval(…)` is written `serial`, the partitions of a table are left out, and a name with a space becomes `Order_Details`, with a warning.
- It does not write over a `.wombat` that is already there: give `-o` to do it on purpose.

## From DBML

`--from-dbml shop.dbml` does the same with the language of [dbdiagram.io](https://dbml.dbdiagram.io/docs/): `Table`, `Ref`, `indexes`, `TableGroup` (a group) and a table's `Note`.

## Back to SQL

`--to-sql postgres` (or `mysql`, `sqlite`) prints the SQL that creates the tables of a physical diagram, or writes it with `-o`:

```text
wombat shop.wombat --to-sql postgres -o shop.sql
```

For the diagram above, it writes:

```text
CREATE TABLE customers (
  id bigint,
  email varchar(255) NOT NULL UNIQUE,
  PRIMARY KEY (id)
);

CREATE TABLE orders (
  id bigint,
  customer_id bigint NOT NULL,
  total numeric(10,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  CHECK (total >= 0)
);
CREATE INDEX orders_by_customer ON orders (customer_id);

ALTER TABLE orders ADD FOREIGN KEY (customer_id) REFERENCES customers (id);
```

- The tables come first, then the foreign keys, with `ALTER TABLE`, so their order does not matter (in SQLite, inside the tables).
- A diagram does not keep the query of a view, so a view is written as a comment for you to finish, with a warning.
- SQLite has no schemas: `sales.orders` becomes `sales_orders`.

## Not read yet

SQL Server and Oracle files, and the comments of the columns.
