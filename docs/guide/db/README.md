# Database diagrams

A database keeps its data in tables. To plan a database, or to explain one, people draw it at three levels, from the idea to the tables. Wombat draws all three:

| Diagram | Level | Shows | First line |
|---|---|---|---|
| [Conceptual](conceptual.md) | the idea | the things you keep data about (entities), how they are related (relationships), and their attributes in ovals, as Peter Chen drew them | `diagram db conceptual` |
| [Logical](logical.md) | the design, before you choose a database | the entities with their attributes and keys, and how many of one go with how many of another; the types are optional | `diagram db logical` |
| [Physical](physical.md) | the database | the tables as the database keeps them: the columns with their types, the keys, the defaults, the indexes, the checks, the views | `diagram db physical` |

A database that already exists is drawn from its SQL, and a physical diagram writes its SQL: see [from SQL and back](from-sql.md).

## The same shop at three levels

The pages draw the same shop at each level. Here are the three, from the idea to the tables:

<!-- picture: db/levels-conceptual -->
```wombat
diagram db conceptual "Idea"
entity Customer { id key; name }
entity Order { number key; date }
relationship Places
Customer "1" -- Places == "N" Order
```

![Customer and Order as rectangles with their attributes in ovals, joined through the diamond Places](../img/db/levels-conceptual.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=Pcw7DsIwEITh3qcYbZ-CGqVKRQNcYeNdgYUfkb0uIsTdEQnQznz6JfCtcoLM8CV7XaxzBJ1EmZxmC7Zi6s1K0oonguCh6xGZk-L1A5cq25t7mrXuQtg-ompkCyW3e1hwjey1uX-PDoRh-M4YR9CZ9ph7Aw&name=db-levels-conceptual)

<!-- picture: db/levels-logical -->
```wombat
diagram db logical "Design"
entity Customer {
  id pk
  name
}
entity Order {
  number pk
  date not null
  customer not null fk=Customer.id
}
```

![Customer and Order as boxes with their attributes and keys, joined by a line with crow's feet](../img/db/levels-logical.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYyxDcMwDAR7TvHwAN4gVdJnBtqkBcISZchUEQTe3UWi9u5wYpwaF8iCXJOtnDG99LTkE6mHxQfPfkYt2vAlwATHToBzUbpG8m7y997Lou3XCIfCa8B7zgSsYzQYtv0x7rMJXXQD&name=db-levels-logical)

<!-- picture: db/levels-physical -->
```wombat
diagram db physical "Tables"
table customers {
  id bigint pk
  name varchar(100)
}
table orders {
  id bigint pk
  created_at timestamp not null
  customer_id bigint not null fk=customers.id
}
```

![The tables customers and orders with their columns and types, the line going from customers.id to orders.customer_id](../img/db/levels-physical.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=dY47CsMwEAV7neLhKmmCc4DcIr1ZaRV7sX5I64AJvnswOEmV6hXDMI-FxkoRbFGmtYmjgO5ONvjWGd0Xbmmao68NLwMIw8ooSVFmAySKHk-qbqJ6uvb92WyHliv_cVz1pJ4HUqhE35RiQcqKtISw8yM4_LwPxWO-ff9chM1m3g&name=db-levels-physical)

Start with the level you need. Most people know tables, so the [physical model](physical.md) is a good first page.

## The same in every database diagram

- The rest is as in free diagrams: [groups](../free/groups-notes-styles.md#groups), [notes](../free/groups-notes-styles.md#notes), [styles](../free/groups-notes-styles.md#styles), `direction=` and the [layout hints](../free/layout.md#hints) (`rank same`, `place`, `align`).
- The direction is `right` by default: a table that is pointed to comes before the tables that point to it.
- Every page ends with what Wombat checks, with the real messages.
