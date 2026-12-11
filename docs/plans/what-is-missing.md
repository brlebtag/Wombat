# What is missing

Written on 10/12/2026, at the user's request: a plan for everything Wombat does not draw yet. It brings together the "Not drawn yet" of the guide's chapters and of the reference, the "Later" of the plans, and one tool Claude improvised. For each piece, it says how to write it and draw it, and then puts the pieces in stages, in the order I recommend. Nothing is built yet.

## How Wombat answers today

Most of the missing pieces already have an error that says what to write for now:

```
bank.wombat:4:1 error: qualifiers ([account : Number]) are not drawn yet. Write the line without it for now.
door.wombat:12:5 error: a transition between Open and a state inside it is not drawn yet. Use the initial state of the block: initial -> …
```

When a piece is built, its error goes away, and the item leaves the "Not drawn yet" of its chapter. Every piece acts only when it is written: today's diagrams keep their pictures, byte for byte.

## Big stages and small stages

- **A big stage gets its own plan, with a prototype first,** as the [specialization plan](specialization.md) did. The big ones: SQL in and out, the lines at the border of a group, the timing diagram, and reading PlantUML.
- **A small stage goes straight from this plan.** Before its go ahead, I explain its details again: the words, the picture, the checks.
- **Each stage is one version,** the next one when it is done, with what every stage has: test cases, an error case, the guide, the reference, the help, the skill, and "How it turned out".

## The stages, in the recommended order

### 1. Specialization and generalization

It has [its own plan](specialization.md). *Done: 0.14.0.*

### 2. The rest of a physical model

*Done: 0.16.0 (see "How it turned out").*

A file of `CREATE TABLE` lines has schemas, checks and views. Stage 3 reads that file, and this stage gives Wombat a place for each of them, so nothing is lost.

- **Schemas:** `schema sales { table orders { … } }`. It is drawn as a group, with the name of the schema in its corner. Outside the block, the table is `sales.orders`, also in `fk=sales.orders.id`; inside it, `orders` is enough. If two schemas have a table `orders`, the short name is an error that asks for the full one.
- **Check constraints:** `check (price >= 0)`, or with a name, `check positive_total (total >= 0)`, in the block of the table. They are drawn under the indexes. A check that names no column of its table gets a warning.
- **Views:** `view big_orders from=orders,customers { id bigint; customer text; total numeric }`. A view is drawn like a table, with `«view»` over its name and a dashed border. A dashed arrow goes to each table it reads. `from=` names tables or views, and a view has no `pk`, `fk=` or index (errors).
- **Names that are SQL words:** a warning in the physical model only, from a short list (`order`, `user`, `group`, `select`, `from`, `where`, `table`, `index`, `key`, `check`, `default`, `limit`). For example: `the table "order" has the name of an SQL word, so most databases need it in quotes: call it orders`. This was an open point of the [database plan](database-diagrams.md).
- **A tool for Claude, `--time`:** `--check --time` also says how long reading, the layout and the drawing took. In stage 2 of the database plan, I measured that with a script on the side. The time changes from run to run, so it never goes into a picture or into the references of the tests.

### 3. SQL in and out (its own plan)

*Its plan: [SQL in and out](sql.md). Done: 0.17.0.*

- `wombat --from-sql schema.sql -o shop.wombat` writes a physical diagram from a SQL file. It reads `CREATE SCHEMA`, `CREATE TABLE` (the columns, types, `NOT NULL`, `DEFAULT`, `PRIMARY KEY`, `UNIQUE`, `REFERENCES`, `FOREIGN KEY`, `CHECK`), `CREATE INDEX` and `CREATE VIEW`. What it does not understand gets a warning, with the line and column in the SQL file, and is skipped.
- `wombat shop.wombat --to-sql postgres` writes those lines from a physical diagram.
- `--from-dbml` reads the files of dbdiagram.io.
- The `.wombat` it writes is the source of truth, like any other: the tables in the order of the SQL file, the same file every time.

This is the biggest gain for a real project: an existing database drawn with one command. The prototype tries it on the schemas of real open-source projects.

### 4. Small things in sequence and communication diagrams

The sequence diagram has its own layout, so these do not touch the engine:

- **Messages that take time:** `a ->> b : upload delay=1`. The arrow is slanted, and arrives one row lower; the rows in between can hold other messages.
- **Gates:** a message that comes from outside the frame, or goes out of it: `[ -> a : start()` and `a ->> ] : done`, as PlantUML writes it. They need the frame, so with `frame=off` they are an error.
- **A lifeline that is a part of another** (the engine of a car), drawn as uml-diagrams.org draws it. The details are read in that stage.
- **A `return` in each part of an `alt`:** each part of an `alt`, inside the block of a call, may end with its own `return`.
- **A link of an object to itself** (communication): `a -- a`, a loop on one side of the box, with its messages along the loop.
- **From sequence to communication:** `wombat order.wombat --to-communication -o order-links.wombat` writes the communication diagram of a sequence diagram: one link for each pair of lifelines that talk, and the messages numbered as they nest (1, 1.1, 1.2, 2).

### 5. Small things in class and activity diagrams

- **Qualifiers:** `Bank [account : Number] -- Person`. A small box on the side of Bank, and the line leaves from that box.
- **Generalization sets:** `generalization Party {disjoint, complete} { Person; Company }`. It draws the `--|>` lines with the trunk they already share, and writes `{disjoint, complete}` beside the trunk. It is the same shape as the `specialization` of Chen, with UML's own words (`complete` or `incomplete`, `disjoint` or `overlapping`).
- **Information flows:** `Customer ..> Shop <<flow>> : Order, Payment`. A dashed line, with a small black triangle in its middle and the names of the items beside it. In class, component, use case and deployment diagrams. uml-diagrams.org says they show little, so this is the lowest point of the stage.
- **Several pins on one side of an action:** `action pay "Pay" in=order,card`, the pins spread along the side.

### 6. Lines at the border of a group (its own plan)

Today the engine draws lines between boxes, and a group is only a frame around its boxes. Six missing pieces need the same new thing: a line or a point on the border of a group.

- a line from an element to the group that holds it (in any diagram);
- a transition from a state to a state inside it, and out of it;
- entry and exit points on the border of their state (today they are drawn inside);
- delegation, from the port of a component to a part inside it;
- partitions inside partitions, and a subject inside a subject (the partitions may come sooner, with the lanes of a BPMN pool: see [Flowcharts and BPMN](flowcharts-and-bpmn.md));
- the lines of an association class: a class hung on the middle of a line, with lines of its own.

One piece of engine work removes six errors and opens stages 7 and 8. That is why it gets a prototype: it is the hardest piece of this plan.

### 7. Aggregation and union types (Chen)

- **Aggregation:** `aggregation Assignment { Employee; WorksOn; Project }`. A box around a relationship and its entities, used as an entity in another relationship: `Assignment -- Requires -- Machine`. The line arrives at the border of the box, so this needs stage 6.
- **Union types:** `union Owner { Person; Bank; Company }`. A circle with `∪`, the lines from Person, Bank and Company, and the subset sign on the line to Owner. These are the "Later" of the [specialization plan](specialization.md).

### 8. The composite structure diagram

`diagram uml composite`: what is inside a class. Its parts (`part engine : Engine [4]`), its ports on the border (`port p : Type`), the connectors between the parts, and the delegation from a port to a part. And collaborations: a dashed ellipse with its roles inside. The component diagram already has parts and ports, and stage 6 gives the border.

### 9. The profile diagram

`diagram uml profile`: how a team adds its own words to UML. A stereotype is a class with `«stereotype»` and its tagged values (`stereotype Entity { table : String }`). A metaclass has `«metaclass»` (`metaclass Class`). The extension line goes from a stereotype to a metaclass: a solid line with a **filled** triangle, which gets an arrow of its own (the arrow is chosen in that stage). A package applies a profile with `..> <<apply>>`, which Wombat already draws.

### 10. The interaction overview diagram

`diagram uml overview`: the flow of an activity (initial, decisions, forks, final) whose steps are interactions. A step is a `ref Login` frame, or a small sequence diagram written in place:

```
interaction login {
  user -> shop : login()
}
```

The sequence layout draws each small diagram, and the activity layout places them as boxes. Both layouts exist.

### 11. The timing diagram (its own plan)

`diagram uml timing`: each lifeline is a band across the page, with its states at the side and a line that steps from one state to another along a time axis. Messages go between the bands, and duration constraints (`{t..t+3}`) are written beside them. A first sketch of the words:

```
diagram uml timing "Virus"

lifeline virus : Virus { Dormant, Propagation, Triggering, Execution }
lifeline system : System { Idle, Infected }

at 0   virus is Dormant;  system is Idle
at 10  virus is Propagation
at 25  virus is Triggering; virus ->> system : attack
at 30  system is Infected
```

It needs a layout of its own, as the sequence diagram did. It is the largest of the UML pieces and the least used, so I recommend doing it only if someone needs it.

### 12. Bridges (each with its own plan)

- **Reading PlantUML:** `wombat --from-plantuml old.puml -o old.wombat`, for the class, sequence, activity, state, use case and component diagrams. Each thing it cannot bring over gets a warning, with its line.
- **A Wombat diagram in a Weasel film:** most of the work is in the Weasel (a film that shows a `.wombat`). Wombat's part is small: a way for the Weasel to call Wombat and get the picture. That plan is written in the Weasel.

## The recommended order, and why

1. **Specialization** first: its plan is ready.
2. **The databases (2 and 3):** you started with them, and reading SQL draws a real database with one command. Stage 2 comes before stage 3, so the SQL reader has a place for everything in the file.
3. **The small UML pieces (4 and 5):** each one removes an error message, and none touches the engine.
4. **The border of a group (6):** the hardest piece, but it removes six errors and opens stages 7 and 8.
5. **The new kinds by size:** composite structure (8), profile (9), interaction overview (10). Timing (11) only if someone needs it.
6. **The bridges (12)** last: they depend on other projects.

## What is still open

- **The order.** I recommend the one above. If UML matters more to you than databases now, stages 4 and 5 can come before 2 and 3: they do not depend on each other.
- **What to leave out.** I recommend keeping the timing diagram (11) and the information flows (in 5) only if someone asks for them: they cost a lot (the timing diagram) or show little (the flows).
- **The SQL dialects** (stage 3): I recommend PostgreSQL, MySQL and SQLite, the most used free databases. Others later, if asked.
- **The view's query** (stage 2 and 3): a diagram does not keep the `SELECT` of a view. I recommend that `--to-sql` writes each view as a comment for the user to fill in, with a warning, rather than inventing a query.
- **The words of the gates** (stage 4): I recommend `[ ->` and `-> ]`, as PlantUML writes them: Claude and many users know them already.
- **The words of the timing diagram** (stage 11): only a sketch. Its own plan decides them.

## Sources

- The guide: the "Not drawn yet" of chapters [4](../guide/04-uml-structure.md), [5](../guide/05-uml-behavior.md), [6](../guide/06-uml-interactions.md) and [9](../guide/09-databases.md), and of the [reference](../guide/20-reference.md).
- The plans: the "Later" of the [UML sub-language](uml-language.md), of the [database diagrams](database-diagrams.md) and of [specialization and generalization](specialization.md), and the bridges of [the proposal](proposal.md).
- uml-diagrams.org: [composite structure](https://www.uml-diagrams.org/composite-structure-diagrams.html), [timing](https://www.uml-diagrams.org/timing-diagrams.html), [interaction overview](https://www.uml-diagrams.org/interaction-overview-diagrams.html), [profile](https://www.uml-diagrams.org/profile-diagrams.html) and [information flow](https://www.uml-diagrams.org/information-flow-diagrams.html) diagrams.

## How it turned out

### Stage 2: the rest of a physical model (0.16.0)

As planned, in `js/db/db.js` and `js/db/draw-db.js`:

- **Schemas** are groups with the name in the corner. A table inside `schema sales` has the id `sales.orders` and shows `orders` in its band. A short name is found in the same schema first, then outside the schemas, then in the one schema that has it; two schemas with it give an error that writes the full name. `fk=sales.orders.id` and the notes (`on orders`) use the same rule. A table name with a dot, and a schema inside a schema, are errors.
- **Checks** are read as written, between the brackets (quotes and brackets inside are kept), and drawn in small text under the indexes. A check whose words name no column of its table gets a warning; a check needs no name, and two checks of a table do not share one.
- **Views:** «view» before the name (small, in the same band, so the rows keep their height and the lines still reach them) and a dashed border. Their columns have no "?": a view does not say whether a column can be empty. The dashed arrows go from the view to the tables of `from=`, so the tables come before the views, as the tables pointed to come before their foreign keys. A foreign key to a view is an error.
- **SQL words:** a warning for a table, a view, a schema or a column, from the list of the plan. No test or example had such a name, so no message of before changed.
- **`--time`** goes with `--check` only (an error says so, and a command test checks it). The `run` of Wombat measures the time only when asked, so the pictures stay the same byte for byte.

No picture of before changed. The shop of the guide got a section, "Schemas, checks and views", with its picture.

### Stage 4: small things in sequence and communication diagrams (0.19.0)

- **Messages that take time:** `a ->> b delay=2 : m` (from 1 to 20 rows of 36 pixels). The text goes above the start of the slanted line, and the check of "a text on a line" leaves the slanted line out: it crosses the rows it passes, as UML draws it. Not on a create, a lost or found message, a message to itself or a call with a block (an error says so).
- **Gates:** `[ -> a : m()` and `a ->> ] : m`, as PlantUML writes them. The layout leaves room, and the drawing puts the end of the line on the side of the frame. A call through a gate may have a block, and its `return` goes back to the frame. With `frame=off`, an error.
- **A lifeline that is a part:** uml-diagrams.org follows the grammar of UML, `name[selector] : Type ref Interaction`. So `lifeline store[2] : Store` (the selector) and `… ref StoreInside` (its inside, drawn in another diagram, as a second line of the head). Drawing the parts inside the head is left out.
- **A `return` in each part of an `alt`:** each part keeps its own return; a return after such an `alt` is an error. The activation ends at the last one.
- **A link to itself** in a communication diagram: `a -- a`, the small loop of the layout, with the messages beside it.
- **`--to-communication`:** an object for each lifeline (a selector is left out: the name of a communication object has no brackets), a link for each pair that talks, the messages numbered as they nest, the guards of `alt`, `opt` and `break`, `*` for a loop. Returns are left out; gates, lost and found messages too, with a warning. It does not write over a file, and checks what it wrote.

No picture of before changed.

### Stage 5: small things in class and activity diagrams (0.20.0)

- **Qualifiers:** `Bank [account : Number] -- Person` (also `… -- [id] Bank`). The reader takes the brackets out with spaces (they hold " : ", which would cut the line) and reads the line again, so the columns stay. The first try drew the box on the border after the layout, and two qualifiers on one side fell on each other: the engine spreads the lines of a side at most 28 pixels apart. Now a qualifier is a box of its own in the layout, between the class and the line, so the engine gives it room; then it moves onto the border of the class (the side follows the direction), and the line starts at its outer side. A class with qualifiers grows to hold them side by side.
- **Generalization sets:** `generalization Party {disjoint, complete} { Person; Company }`, in class diagrams. As the label of a line, the constraints pushed one subclass down a row; now they go beside the shared triangle, at the first of four places that touches nothing.
- **Information flows:** `<<flow>>` on a dependency of the structure diagrams: a black triangle in the middle of the line, pointing to the arrowhead, and the items as its text. Not in use case diagrams yet: they have their own reader, and uml-diagrams.org says flows show little.
- **Several pins on one side:** `in=order,card`, and a flow names its pin after a dot, `card -> pay.card`. Two names of pins side by side on one border: the left one goes to the left of its pin.

No picture of before changed.

### Stage 6: lines at the border of a group (0.21.0)

In [its own plan](group-border.md#how-it-turned-out): transitions into and out of a composite state, entry and exit points on the border, delegation from a port, a dependency to the group that holds an element, and partitions, lanes and subjects inside each other. The lines of an association class are left out. No picture of before changed.

### Stage 7: aggregation and union types in Chen (0.23.0)

- **Union types:** `union Owner [total|partial] { Person; Bank; Company }`. The circle of a specialization, with the sign ∪ drawn as a curve (not a letter of the font); the lines from Person, Bank and Company go into it, and the line from it to Owner has the subset sign (a double line when `total`). The union entity gets no "has no key" warning. The old warning about an entity that is a kind of two superclasses with different keys now says to write a union.
- **Aggregation:** `aggregation Assignment { Employee; WorksOn; Project }` is a group around the relationship and its entities, declared outside and moved into it. Its name is used in a line as an entity's; the line ends on the border with the border points of stage 6 (a point in the last layer when the aggregation is written first in the line, in the first layer when it is written last). Checks: one relationship and all its entities, each in one aggregation; a warning when it takes part in no relationship.

No picture of before changed.

### Stage 8: the composite structure diagram (0.24.0)

- **`diagram uml composite`** shares the language of the structure diagrams. A class there holds its parts and ports (`part engine : Engine`, `part wheels : Wheel [4]`, `port ignition : Key`) and the connectors between its parts; its members go in a class diagram, and the error says so.
- **Delegation** from a port to a part uses the border points of stage 6. Two small fixes came with it: the name of a group moves to a side when a line comes through the top border under it, and the name of a port that delegates goes inside the group (going right, outside it fell on the box before).
- **A collaboration** is a dashed ellipse with its roles (`role subject : Subject`). Its padding is fixed (46 at the sides, 30 below), enough for the corners of one or two rows of roles; a large collaboration could poke out of its ellipse.
- **Messages** now name a point on the border after its group or its port (`Driver --> Car.ignition`), not after the inner box; `--info` leaves those points out of its boxes.
- **Not done:** a collaboration use (a dashed ellipse that binds a collaboration to parts), and parts with ports of their own.

No picture of before changed.

### Stage 9: the profile diagram (0.25.0)

- **`diagram uml profile`:** `profile Persistence { … }` (a package with «profile»), `stereotype Entity { table : String }` (a class with «stereotype», its tagged values as attributes), `metaclass Class` (with «metaclass»).
- **The extension** needed no new arrow in the language: `Entity --> Class`, an association from a stereotype to a metaclass, is drawn with a filled triangle at the metaclass (a new end, `triangleFilled`). `: {required}` is its text. A metaclass joins only stereotypes, with the arrow toward it and no multiplicity.
- **`<<apply>>`** is a dependency keyword now, checked: from a package to a profile.
- **Found on the way:** a line to a group is laid out to the first box declared inside it. When that box is deep in the group (in the first try, the metaclass Class, at the bottom), the text of the line falls inside the group. The guide says to declare the boxes of the top first. A real fix would end such lines on the border with the points of stage 6, which moves old pictures: it needs its own plan.

No picture of before changed.

### Stage 10: the interaction overview diagram (0.26.0)

- **`diagram uml overview`** is read by the reader of the activity diagram, with its flow and its rules (`initial`, `final`, `flowfinal`, `decision`, `merge`, `fork`, `join`, guards), and two kinds of step: `ref login "Log in"` (a frame with ref) and `interaction browse "Browse" { … }`.
- **An interaction written in place** is read again as a `diagram uml sequence` of its own: the model keeps its source text, and the block is copied at the same lines, under a diagram line `frame=on` put on the line of `interaction`. So its errors and warnings point at the right lines of the file. Wombat draws it with the sequence layout, and its picture (moved with a `translate`, which the PNG renderer already knew from `--sheet`) is the box of the step; the lines stop at its frame, 8 pixels inside.
- **Not done:** a `ref` that names an interaction of the same file and checks it exists; gates of an inner interaction joined to the flow.

No picture of before changed.

### Stage 11: the timing diagram (0.28.0)

It has [its own plan](timing.md), with "How it turned out". `diagram uml timing`: bands, states, values, messages, durations, destruction and a time axis.

### Stage 12: the bridges (0.29.0, 0.30.0)

- **Reading PlantUML:** [its own plan](plantuml.md), done in 0.29.0.
- **A Wombat diagram in a Weasel film:** [its own plan](weasel-bridge.md). Wombat's part (JSON answers for a program that calls it) is done in 0.30.0; the Weasel's part is a proposal that waits for a go-ahead in the Weasel.
