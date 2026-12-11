# SQL in and out

Stage 3 of [What is missing](what-is-missing.md). Most people who want a picture of a database already have the database. Today they write the `.wombat` by hand, table by table. With this plan, one command draws it:

```text
wombat --from-sql schema.sql             writes schema.wombat next to it
wombat --from-dbml shop.dbml -o shop.wombat
wombat shop.wombat --to-sql postgres     prints the CREATE TABLE lines (mysql and sqlite too)
```

## What changes in Wombat

### Reading SQL: `--from-sql`

A new file, `js/db/sql.js`, reads a SQL file and writes a `diagram db physical`. It reads:

| SQL | Becomes |
|---|---|
| `CREATE SCHEMA sales` | `schema sales { … }` (only when it has tables) |
| `CREATE TABLE sales.orders ( … )` | `table orders { … }` inside `schema sales` |
| a column: `total numeric(10,2) NOT NULL DEFAULT 0` | `total numeric(10,2) not null default=0` |
| `PRIMARY KEY`, on a column or as `PRIMARY KEY (a, b)` | `pk`, or `pk (a, b)` |
| `UNIQUE`, on a column or as `UNIQUE (a, b)` | `unique`, or `unique (a, b)` |
| `REFERENCES customers (id)`, `FOREIGN KEY (a) REFERENCES …` | `fk=customers.id` on the column (each column of a key of several) |
| `CHECK (total >= 0)`, with or without `CONSTRAINT name` | `check name (total >= 0)` |
| `CREATE [UNIQUE] INDEX name ON orders (a, b)`, MySQL's `KEY name (a)` | `index name (a, b)`, or `unique` |
| `ALTER TABLE … ADD CONSTRAINT …` (how `pg_dump` writes the keys) | the same as inside the table |
| `CREATE [MATERIALIZED] VIEW v AS SELECT a, b FROM t JOIN u …` | `view v from=t,u { a type; b type }` (the types of the columns found in the tables) |

- **Three dialects:** PostgreSQL (with what `pg_dump` writes), MySQL (with what `mysqldump` writes: back quotes, `ENGINE=`, `KEY`) and SQLite. They are close enough to be read by one reader. `--from-sql` does not ask which one.
- **What does not change the picture is skipped quietly:** `SET`, `INSERT`, `COMMENT`, `GRANT`, functions, triggers, sequences, types, `OWNER TO`… One line at the end says how many statements were skipped, and of which kinds.
- **What it does not understand gets a warning,** with the line and the column in the SQL file, and is skipped: an index on an expression (`lower(email)`), an `EXCLUDE` constraint, `CREATE TABLE … AS SELECT`, a view with `*`.
- **The default schema is left out:** `public` (PostgreSQL), `dbo` (SQL Server) and `main` (SQLite). `public.orders` is `orders`.
- **A serial key:** PostgreSQL writes `id integer DEFAULT nextval('orders_id_seq'::regclass)`. That becomes `id serial`, as a person would write it. The same for `bigint` (`bigserial`) and `smallint`. `GENERATED … AS IDENTITY`, `AUTO_INCREMENT` and `AUTOINCREMENT` are left out of the picture.
- **Types:** as written, in lower case, with two short names: `character varying(45)` is `varchar(45)`, and `timestamp without time zone` is `timestamp`. A type of several words keeps its quotes: `"double precision"`.
- **Names that Wombat does not accept** (`"Order Details"`, with a space) become `Order_Details`, with a warning.
- **The file it writes** has the title of the SQL file, a comment that says where it came from, the schemas in the order they appear, and the tables in the order of the SQL file. The same SQL gives the same `.wombat`, byte for byte.
- **Views:** a diagram has no place for the query. Only the columns and the tables of `FROM` and `JOIN` are kept.

### Reading DBML: `--from-dbml`

[DBML](https://dbml.dbdiagram.io/docs/) is the language of dbdiagram.io. `Table`, its columns and settings (`[pk, not null, unique, default: 0, ref: > users.id]`), `indexes { … }`, `Ref: posts.user_id > users.id` (also `<` and `-`), `Enum` (its name is the type), `TableGroup` (a group), a table `Note` (a note on the table) and `Project` (the title). A many-to-many `<>` has no column to hold it: a warning, and a line to add by hand.

### Writing SQL: `--to-sql postgres|mysql|sqlite`

From a physical diagram, the lines that create it, printed (or `-o shop.sql`):

- the schemas first, then each table with its columns, keys, `unique` and checks, then the indexes;
- the foreign keys at the end, with `ALTER TABLE … ADD FOREIGN KEY`, so the order of the tables does not matter (SQLite has no `ALTER TABLE … ADD CONSTRAINT`: there they go inside the table);
- names that are SQL words in quotes (`"order"`; MySQL: `` `order` ``);
- SQLite has no schemas: `sales.orders` becomes `sales_orders`, with a warning;
- a view is written as a comment with its columns and tables, and a warning: the diagram does not have its query, and Wombat does not invent one.

A logical or conceptual model gets an error: `--to-sql` needs the tables of a physical model.

### The checks of the round trip

`npm test` reads the SQL that `--to-sql` writes for the shop of the guide, and checks that it gives the same diagram back.

## The stages

0. **The prototype:** the reader, on the sample databases of three real projects (PostgreSQL's Pagila, MySQL's Sakila, SQLite's Chinook), and the pictures for the user to look at. The numbers: tables read, lines, warnings, time, and how the layout copes with 15 to 25 tables.
1. **`--from-sql`, `--to-sql` and `--from-dbml`,** with test files of the three dialects, an error case, the round trip, the guide (a section of the database chapter, the reference, the command line help, the skill), and the README.

## What is still open

- **The page.** A "File › Import SQL" on the page would use the same `js/db/sql.js`. I recommend leaving it for later: the command line is where the SQL files are, and Claude uses it.
- **Other dialects** (SQL Server, Oracle): only if someone asks. Their `CREATE TABLE` is close, so many files may already work.
- **The comments of the columns** (`COMMENT ON COLUMN`): skipped for now. They could become notes, but a note per column would fill the picture.

## Sources

- PostgreSQL, [CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html); MySQL, [CREATE TABLE](https://dev.mysql.com/doc/refman/8.0/en/create-table.html); SQLite, [CREATE TABLE](https://www.sqlite.org/lang_createtable.html).
- DBML, [the language](https://dbml.dbdiagram.io/docs/).
- The sample databases: [Pagila](https://github.com/devrimgunduz/pagila), [Sakila](https://dev.mysql.com/doc/sakila/en/), [Chinook](https://github.com/lerocha/chinook-database).

## How it turned out

### Stage 0: the prototype

The reader on three sample databases (in `.claude/prototypes/sql/`):

| Database | Read in | Drawn | Warnings | Size of the picture |
|---|---|---|---|---|
| Pagila (PostgreSQL, `pg_dump`) | 32 ms | 16 tables, 8 views | 3 | 2316×1920, 51 crossings |
| Sakila (MySQL) | 8 ms | 16 tables, 7 views | 2 | 3782×1552, 74 crossings |
| Chinook (SQLite) | 80 ms (it has 15 000 lines of `INSERT`) | 11 tables | 0 | 1245×758, 1 crossing |

What the samples taught:

- `pg_dump` writes the partitions of a table as tables, then `ALTER TABLE … ATTACH PARTITION`: Pagila had 55 of them. They are left out (one line says how many).
- `pg_dump` also writes `ALTER TABLE` for sequences and views (`OWNER TO`): that is quiet now, and only an `ALTER TABLE … ADD` of an unknown table gets a warning.
- Sakila starts with `USE sakila`, and its views say `sakila.film`: the database of `USE` counts as a default schema.
- A column named `fulltext` (Pagila) is not MySQL's `FULLTEXT KEY`: `KEY`, `INDEX`, `FULLTEXT` and `SPATIAL` start an index only when a list of names follows.
- An index with an operator class (`embedding vector_cosine_ops`) is an index on the column.
- The views make a big picture busy: each one has dashed arrows to all its tables, and most of the crossings of Pagila and Sakila are theirs. They are kept, because they are part of the database; an option to leave them out can come if someone asks.
- In Pagila, the foreign keys of `payment` are on its partitions, so `payment` has no lines. That is what the file says.

### Stage 1: `--from-sql`, `--from-dbml`, `--to-sql` (0.17.0)

As planned, in `js/db/sql.js` (loaded by the command line; the page can use it later):

- The reader splits the file into statements itself, with the strings, the comments, `$$` bodies of PostgreSQL, the `DELIMITER` lines and the `/*!50001 … */` comments of MySQL. A `;` inside a function or a trigger does not cut it.
- An expression (a check, a default) loses the brackets around all of it and MySQL's back quotes: `CHECK ((\`total\` >= 0))` is `check (total >= 0)`. The casts of PostgreSQL are left out of the defaults (`'new'::order_state` is `'new'`).
- A column with no type (SQLite) is `any`. A view whose columns are not known (`SELECT *`) is drawn with no columns: a view no longer needs columns, nor types for them.
- `--from-sql` checks the diagram it wrote, and says how many tables and views it has, and whether the diagram has warnings (the SQL words, for example). It does not write over a `.wombat` that is there, unless `-o` names it.
- `--to-sql` writes `PRIMARY KEY (…)` at the end of each table, the foreign keys with `ALTER TABLE` (inside the table in SQLite), names that are SQL words or have capitals (PostgreSQL) in quotes, and a view as a comment.
- The round trip is a test: the SQL that `--to-sql postgres` writes for the shop of the guide is read back by `--from-sql`, and gives the same tables, keys and checks (the view and the note have no SQL).
- Test files for each dialect and for DBML are in `test/sql/`, with a file of the things that are skipped (`problems.sql`); 13 command tests.
