# Reference

Everything Wombat 0.54.0 reads and does, on one page. The chapters teach it: [first diagram](start/01-first-diagram.md), [free diagrams](free/README.md), [checking a diagram](start/02-checking.md), [UML: the structure](uml/README.md), [UML: the behavior](uml/README.md), [UML: the interactions](uml/README.md), [the studio](start/03-the-studio.md), [talking with Claude in the file](start/04-talking.md), [databases](db/README.md). When something goes wrong: [common problems](problems.md); the words: [the glossary](glossary.md).

## The file

- Text, UTF-8, extension `.wombat`. One statement per line.
- `#` starts a comment (outside quotes), to the end of the line.
- Texts go in double quotes: `"Public API"`. Inside them: `\"` a quote, `\\` a backslash, `\n` a new line.
- Options are `name=value`, with no spaces around `=`; a value with spaces goes in quotes: `name="two words"`.
- A label comes after ` : ` (a colon with a space on each side) and runs to the end of the line.
- A block opens with `{` at the end of a line and closes with `}` alone on its line.

## The first line

```text
diagram <kind> ["Title"] [direction=down|right|up|left] [frame=on]   (frame: UML only)
```

| Kind | What it draws |
|---|---|
| `free` | any shape, any line |
| `uml class` | classes, interfaces, data types, enumerations and their relationships |
| `uml object` | objects and links |
| `uml package` | packages and their dependencies |
| `uml component` | components, provided and required interfaces, ports, assemblies |
| `uml deployment` | nodes, devices, execution environments, artifacts |
| `uml composite` | what is inside a class: parts, ports, connectors, delegation; collaborations and their roles |
| `uml profile` | profiles, stereotypes with their tagged values, metaclasses, extensions |
| `uml usecase` | actors, use cases, the subject (goes across) |
| `uml activity` | actions, decisions, forks, partitions |
| `uml state` | states, transitions, pseudostates, regions |
| `uml sequence` | lifelines, messages in the order of time, fragments (its own layout; always down; in the frame `sd` unless `frame=off`) |
| `uml communication` | objects, links, numbered messages along the links |
| `uml overview` | an interaction overview: the flow of an activity whose steps are `ref` frames and small sequence diagrams |
| `uml timing` | a timing diagram: one band per lifeline, its states, and a line that steps along a time axis |
| `db conceptual` | entities, weak entities, relationships (diamonds), attributes in ovals, in Chen's notation (goes right by default; `attributes=inside` lists the attributes in the box) |
| `db physical` | the tables of a database: columns with types, keys, defaults, indexes; a line for each foreign key (goes right by default) |
| `db logical` | entities and attributes (types optional), keys, and lines written by hand with how many at each end (goes right by default) |
| `flowchart` | the steps of an algorithm or a process, with the symbols of ISO 5807: start, process, decision, data, documents…; lanes (goes down by default) |
| `bpmn` | business processes in BPMN 2.0: events, tasks, gateways, data, pools and lanes, messages between pools (goes right by default) |
| `machinations` | the economy of a game: sources, pools, sinks, gates, converters, and the lines that move resources or change something (goes right by default) |

## diagram free

Any boxes and lines ([the chapter](free/README.md): [boxes](free/boxes.md), [lines](free/lines.md), [groups, notes and styles](free/groups-notes-styles.md), [layout](free/layout.md)).

| Statement | Example |
|---|---|
| a box | `node api "Public API" shape=hexagon fill=#eef style=main` |
| a group | `group ci "CI" { … }` |
| a note | `note "Text." on api`, `note n1 "Text."` |
| a style | `style main fill=#eef stroke=#336 bold=true` |
| a line | `a -> b`, `a -> b -> c : label`, `a "1" -- "0..*" b` |
| same layer | `rank same a b c` |
| a relative place | `place a below b`, `place a above b`, `place a left of b`, `place a right of b` (in `place` and `rank same`, `a` and `b` are boxes or groups, also a UML node with a block; a group moves whole) |
| one line across the layers | `align a b c` |

**Shapes:** `box`, `rounded`, `pill`, `ellipse`, `circle`, `diamond`, `hexagon`, `cylinder`, `cloud`, `document`, `person`, `queue`, `folder`, `note`.

**Lines:** a body of dashes (`--`, solid) or dots (`..`, dashed), with an optional head on each end.

| Head | Left end | Right end | Goes |
|---|---|---|---|
| arrow | `<` | `>` | down the flow |
| triangle | `<\|` | `\|>` | up |
| filled diamond | `*` | `*` | up |
| diamond | `o` | `o` | up |
| cross | `x` | `x` | — |
| circle with a cross (UML containment) | `+` | `+` | up |

**Options of a box:** `shape`, `style`, `fill`, `stroke`, `text`, `line`, `size`, `bold`, `italic`.
**Options of a group or a note:** `style`, `fill`, `stroke`, `text`, `line`, `size`, `bold`, `italic`.
**Options of a line:** `style`, `stroke`, `text`, `line`, `size`, `bold`, `italic`, `weight` (a number, 0 or more; 1 is the default).

| Option | Values |
|---|---|
| `fill`, `stroke`, `text` | `#rgb`, `#rrggbb`, or a color name |
| `line` | 0.5 to 8 |
| `size` | 8 to 40 (the text of a box is 13) |
| `bold`, `italic` | `true`, `false` (also `yes`, `no`) |

## The command line

```
node cli/wombat.js <file.wombat> [more files] [options]
```

| Option | What it does |
|---|---|
| (none) | writes `file.svg` next to each file |
| `-o`, `--out <file>` | writes the picture there: `.svg` or `.png` (one file only) |
| `-s`, `--scale <n>` | the PNG at n times the size, 0.25 to 8 (1 is the size of the SVG) |
| `--crop <x,y,w,h>` | only that piece of the PNG, in pixels of the SVG |
| `--text-curves` | the SVG draws the letters as curves (the same everywhere, without Inter installed) |
| `--check` | prints the errors, the warnings and the layout numbers; writes nothing |
| `--from-sql` | reads SQL files (PostgreSQL, MySQL, SQLite) and writes a `diagram db physical` of each, next to it or at `-o x.wombat`; never over a `.wombat` that is there without `-o` |
| `--from-dbml` | the same from a DBML file (dbdiagram.io) |
| `--from-plantuml` | reads PlantUML files (sequence, class, use case, activity, state, component) and writes the `.wombat` of each, next to it or at `-o x.wombat`, with a warning for each line it leaves out ([the chapter](uml/from-plantuml.md)) |
| `--to-communication` | prints the communication diagram of a sequence diagram (a link for each pair of lifelines that talk, the messages numbered as they nest); `-o links.wombat` writes it |
| `--to-sql <database>` | prints the SQL that creates the tables of a physical diagram: `postgres`, `mysql` or `sqlite`; `-o shop.sql` writes it |
| `--time` | with `--check`: how long reading, the layout and the drawing took, in ms (it changes from run to run, so it is never in a picture) |
| `--info` | the boxes, groups and lines with their places (pixels of the SVG, 0,0 at the top left) and their lines in the code; the numbers; the warnings |
| `--json` | the same as `--info`, as JSON (with `talk`, the conversation, when the file has one). With `-o`, it also names the `picture` written; with errors, it answers `errors` and `warnings` in JSON (see "From another program") |
| `--at <x,y>` | what is at that point: boxes, lines, labels, groups, each with its line in the code |
| `--at <name>` | where a box or group is, its lines, what is close to it and what passes over it |
| `--diff <old.wombat>` | boxes and lines added or removed, the boxes that moved (by their centers), and the numbers before and after; first, the locked lines that changed or went away |
| `--diff HEAD` | the same, against the file in the last commit (it needs git, and the file in a commit) |
| `--notes` | the conversation: what is for Claude (open remarks, answers), what waits for the user (questions, remarks done), the versions and the locked lines |
| `--link` | prints a link that opens the diagram on the page; the code goes in the link, after the `#`, and no server keeps it. It is printed also when the file has errors, to show someone the problem |
| `--use <name=version>` | draws another version than the `choose` line says, without changing the file (`--use side=a`; more than one: `--use side=a,tidy=b`). With `--sheet`, `--use side=all` draws every version of `side` |
| `--sheet` | one picture (`-o sheet.png` or `.svg`) with the others side by side, the name of each under it: the `.wombat` files given, the `.svg` pictures that Wombat wrote, and the pictures a chapter of the guide shows (`start/02-checking.md`). Rows of up to 1600 pixels |
| `-q`, `--quiet` | prints only errors and warnings |
| `-h`, `--help` | the help |
| `-v`, `--version` | the version |

Messages look like `shop.wombat:12:5 error: …`. The exit code is 0 when all is well, 1 when a file has errors, 2 when the command is wrong.

**From another program** (the Weasel, a script): `node cli/wombat.js diagram.wombat -o x.svg --json -q` writes the picture and prints one JSON answer on the standard output. When all is well: `{ "picture": "x.svg", "width": …, "height": …, "version": …, … }`. When the diagram has errors: `{ "file", "version", "errors": [{ "file", "line", "col", "text" }], "warnings": […] }`, and the exit code 1. Every warning, in both answers, is `{ "file", "line", "col", "text" }`, the same as an error (it also has `message`, the same text, for older programs). The same text always gives the same picture, so a program can keep it, named by the text and the version.

## diagram uml …

The seven structure diagrams share one language ([the chapter](uml/README.md): [class](uml/class.md), [object](uml/object.md), [package](uml/package.md), [component](uml/component.md), [deployment](uml/deployment.md), [composite structure](uml/composite.md), [profile](uml/profile.md)). Every name is declared; a declaration may come after the line that uses it.

| Element | Written | Block |
|---|---|---|
| class | `class Order`, `abstract class Party`, `class List<T>` | members |
| interface, data type, primitive | `interface Payable`, `datatype Money`, `primitive Amount` | members |
| enumeration | `enum Status { open, paid }` | literals |
| object | `object alice : Customer`, `object : Order` (used as `:Order`) | slots: `email = "a@x.org"` |
| package, model | `package sales`, `model domain "Domain model"` | other elements |
| component | `component Web`, `component : Search` (a part) | `provides I`, `requires I`, `port p : Type`, other elements |
| node, device, execution environment | `node server "App server"`, `device phone`, `environment jvm`, `node s1 : Server` | nodes and artifacts |
| artifact | `artifact shop "shop.war"` | — |
| part (composite) | `part engine : Engine`, `part wheels : Wheel [4]`, inside a class or a component | — |
| collaboration, role | `collaboration Observer`, `role subject : Subject [*]` inside it | roles |
| profile, stereotype, metaclass | `profile Persistence`, `stereotype Entity`, `metaclass Class` | profile: elements; stereotype: its tagged values, as attributes |
| n-ary association | `association Booking : Room, Guest, Period` | — |
| note | `note "Text." on Order` | — |

**A member:** `[static] [abstract] visibility [/]name(params) : Type [multiplicity] = default {properties}`; the visibility is `+` `-` `#` `~` (`#name` is protected; `# ` with a space starts a comment). One per line, or separated by `;` on one line.

**Stereotypes:** `<<entity>>` or `«entity»` after a name, or on a line.

| Line | UML | Where |
|---|---|---|
| `A -- B`, `A --> B`, `A x-- B` | association (navigable, not navigable) | classes, objects (a link), components (a connector), nodes (a communication path) |
| `A o-- B`, `A *-- B` | aggregation, composition (A is the whole) | classes, objects |
| `A --|> B` | generalization | classifiers |
| `Entity --> Class` | extension: a filled triangle at the metaclass (`: {required}`) | from a stereotype to a metaclass |
| `A ..|> B` | realization (B: an interface or a component) | classifiers |
| `A ..> B <<keyword>>` | dependency: `use`, `create`, `call`, `send`, `instantiate`, `derive`, `refine`, `trace`, `import`, `access`, `merge`, `deploy`, `manifest`… | all |
| `A +-- B` | containment (A owns B) | packages, classes |
| `A -- B : I` | assembly, when one requires I and the other provides it (a warning when only one end has I) | components |
| `Web.http -- X` | a line from a port | components |
| `Web.http --> Search <<delegate>>` | delegation: from a port to a part inside the component, from the border | components |
| `Order ..> sales <<use>>` | a dependency from an element to the package (or group) that holds it, to its border | all |
| `A "1" -- "0..* +role {ordered}" B` | multiplicity and role at the ends | associations |
| `A -- B class=C` | association class | classes |
| `Bank [account : Number] -- Person`, `A -- [id] Bank` | a qualifier: a box on the side of the class, where the line leaves | associations |
| `A ..> B <<flow>> : Order, Payment` | an information flow: a black triangle in the middle, the items beside it | all |
| `generalization Party {disjoint, complete} { Person; Company }` | a generalization set: the lines `--|>` share the triangle, the constraints beside it (`complete`/`incomplete`, `disjoint`/`overlapping`) | classes |

**Checks:** one diamond per line; the whole of a composition is `1` or `0..1`; no generalization in a circle; a realization points to an interface or a component; a class implements an interface with `..|>`; a multiplicity is well formed (`1`, `*`, `0..1`, `1..*`, `2..5`); an enumeration lists names; the directions of parameters are `in`, `out`, `inout`, `return`; a dependency keyword is on a dashed line; `<<import>>` and `<<access>>` go from a package, `<<merge>>` joins packages, `<<deploy>>` goes from an artifact to a node, `<<manifest>>` from an artifact; packages are not joined by associations; links between objects have no multiplicity; a node holds nodes and artifacts, not components; an assembly joins a component that requires the interface to one that provides it. An element that belongs to another kind of diagram is a warning; a class with an abstract operation that is not `abstract class` is a warning.

**Not drawn yet:** the lines of an association class.

## diagram uml usecase, activity, state

The three behavior diagrams ([use case](uml/usecase.md), [activity](uml/activity.md), [state machine](uml/state.md)). Every name is declared, except `initial`, `final`, `terminate`, `history` and `deephistory` in a state machine: written alone, each is the one of its block.

| Diagram | Elements | Block |
|---|---|---|
| use case | `actor A` (`icon=off`: a box), `usecase u "Text"`, `subject S` | use case: `point p "Text"`; subject: use cases |
| activity | `initial`, `final`, `flowfinal f`, `action a "Text"` (`in=pin`, `out=pin`; several: `in=order,card`, and a flow to one of them: `a -> pay.card`), `call a "Text"`, `object o "Order [paid]"`, `decision d`, `merge m`, `fork f`, `join j`, `send s "Text"`, `accept a "Text"`, `wait w "3 minutes"`, `partition P` | partition: nodes |
| state | `state S`, `state S : Machine` (submachine), `region r`, `initial`, `final`, `terminate`, `choice c`, `junction j`, `fork f`, `join j`, `history`, `deephistory`, `entrypoint e`, `exitpoint x` | state: `entry / a()`, `do / b()`, `exit / c()`, `event [guard] / effect`, states, regions; `{ do / a(); exit / b() }` on one line |

| Line | Diagram | Means |
|---|---|---|
| `A -- u`, `A "1" -- "0..*" u`, `A --> u` | use case | an actor in a use case |
| `u1 ..> u2 <<include>>` | use case | u1 always includes u2 |
| `u1 ..> u2 <<extend>> at=point if="condition"` | use case | u1 may extend u2 (the condition in a note on the line) |
| `A --|> B` | use case | generalization (two actors, or two use cases) |
| `a -> b`, `d -> b [guard]`, `d -> c [else]`, `a -> b weight=3` | activity | a flow |
| `s1 -> s2 : trigger [guard] / effect` | state | a transition (`s -> s`: a loop) |

**Checks:** use case: an association joins an actor and a use case; `<<include>>` and `<<extend>>` join two use cases with a dashed arrow; `at=` names a point of the extended use case; actors are outside the subject. Activity: nothing into an initial node, nothing out of a final node; every flow out of a decision has a guard, at most one `[else]`; one flow into a decision, a fork; one flow out of a merge, a join; with partitions, every node is in one. State: nothing into an initial state, and its line has no trigger and no guard; nothing out of a final state or a terminate; no trigger and no guard out of a fork or into a join; one initial state and one history of each kind per block; with regions, every state is in a region.

**Inside and on the border:** a line between a composite state and a state inside it goes from its border (`Active -> Fetching`, `Saving -> Active`); entry and exit points are drawn on the border of their state; a partition can hold partitions, and a subject a subject.

## diagram uml sequence, communication

The two interaction diagrams ([sequence](uml/sequence.md), [communication](uml/communication.md); also [interaction overview](uml/overview.md) and [timing](uml/timing.md)).

| Sequence | Means |
|---|---|
| `lifeline web : WebShop`, `lifeline :Server`, `actor customer : Customer` | a column (declared outside the blocks; <<keywords>> and options after the type) |
| `a -> b : call(x)`, with `{ … }` | a call; the block is the activation of b |
| `a ->> b : signal` | an asynchronous message |
| `return value` | the answer, last in the block of a call |
| `create a -> b : B()`, `destroy b` | b starts at this row; b ends here |
| `a -> a : m()`, `a ->> * : m`, `* ->> a : m` | to itself; lost; found |
| `alt [g] { } else [h] { }`, `opt [g] { }`, `loop 1..3 [g] { }`, `par { } and { }`, `break [g] { }`, `critical`, `neg`, `assert`, `strict`, `seq`, `ignore m1, m2 { }`, `consider m1, m2 { }` | fragments |
| `ref Name(args) [over=a,b]` | a reference to another interaction, over the lifelines it uses |
| `note "Text." on a` | a note beside a lifeline, at this row |
| `a ->> b delay=2 : m` | a message that takes time: it arrives 2 rows lower (1 to 20) |
| `[ -> a : m()`, `a ->> ] : m` | a gate: from the left side of the frame, or to its right side (not with `frame=off`) |
| `lifeline engine[2] : Engine`, `… ref EngineStart` | a part chosen with a selector; its inside, drawn in another diagram |

| Communication | Means |
|---|---|
| `object web : WebShop`, `actor customer : Customer` | an object |
| `a -- b` | a link (`a -- a`: a link of an object to itself) |
| `1.2 [guard] a -> b : text`, `2a a ->> b : text`, `3*[i=1..n] a -> b : text` | a numbered message along the link of a and b |

**Checks:** sequence: `return` in the block of a call, once, last (or once in each part of an `alt`); a gate needs the frame; `delay=` only on a message between two lifelines with no block; nothing after a `destroy` or before a `create`; `else` only in `alt`, `and` only in `par`; a fragment holds messages; a loop's minimum is not above its maximum; a `ref` covers the lifelines it uses; no `direction`, `rank`, `place` or `align`. Communication: every message has a number (`1`, `2.1`, `2a`), used once; it runs along a link.

**Interaction overview** (`diagram uml overview`): `ref login "Log in"` (a frame with ref), `interaction browse "Browse" { … }` (a sequence diagram written in place, its own frame sd), and the nodes and lines of an activity: `initial`, `final`, `flowfinal`, `decision`, `merge`, `fork`, `join`, `a -> b [guard]`.

**Timing** (`diagram uml timing`, [the chapter](uml/timing.md)): `lifeline virus : Virus { Dormant, Active }` (or `: Load values`, a row of hexagons), `at 10 virus is Active`, `at 25 a ->> b : text` (`at 25..27`: it arrives at 27; `->`, `->>`, `-->`), `duration virus 10..25 "{5..20}"`, `at 45 destroy virus`, `until 50`. Checks: the state is one of the lifeline's, one change at a time, nothing after `destroy`, times are numbers, `T..U` in order, `until` after the last time; no `direction`.

**Not drawn yet:** a lifeline drawn with its parts inside; duration and time constraints beside the messages of a sequence diagram; in a timing diagram, a time constraint on one moment and the compact form with all lifelines in one band.

**The crossings by name:** `--check` names the lines that cross (the first ten: `crossing: a -> b (line 4) × c -> d (line 9) at 120,80`), `--info` all of them, and `--json` gives them as `crossings`, a list of `{ lines, at }`.

**The layout numbers** of `--check`: crossings (pieces of lines that cross), bends (corners of the lines), length (of all the lines, in pixels), overlaps (boxes on boxes, boxes in a group not theirs), lines through boxes, lines on lines (two lines on the same track), texts on things (labels on boxes, lines or other labels).

**The warnings of the layout** (on the page and on the command line, also without `--check`): boxes or groups on each other, a box inside a group not its own, a line over a box, two lines on top of each other, a label on a box, a line or another label, a label more than 40 pixels away from its line, many crossings (at least 4, and more than a third of the lines), text smaller than 9, and letters the font inside Wombat does not have.

## diagram db physical, logical

The tables and the entities of a database ([the chapter](db/README.md): [physical](db/physical.md), [logical](db/logical.md), [from SQL](db/from-sql.md)), in crow's foot notation. They go from left to right unless the first line says `direction=`.

| Statement | Example |
|---|---|
| a table (physical) | `table orders { … }`, with its columns inside, one per line |
| an entity (logical) | `entity Order { … }`, or `entity Order` with no attributes |
| a column | `name type marks`: `customer_id bigint not null fk=customers.id`; a type of several words in quotes: `"double precision"` |
| an attribute | the same, the type optional: `customer not null fk=Customer.id` |
| a key of several columns | `pk (order_id, product_id)` |
| unique together | `unique (user_id, name)` |
| an index (physical) | `index (customer_id, created_at)`, `index by_date (created_at)` |
| a check (physical) | `check (price > 0)`, `check positive_total (total >= 0)`, in the block of the table |
| a schema (physical) | `schema sales { table orders { … } }`: the table is `sales.orders` (`orders` inside the schema, or anywhere while one schema has it) |
| a view (physical) | `view big_orders from=orders,customers { id bigint; total numeric }`: a dashed box, with a dashed arrow to each table it reads |
| a line (logical) | `Order "0..*" -- "1..*" Product : contains` |
| a group, a note, a style, the hints | as in `diagram free`: `group sales "Sales" { … }`, `note "Text." on orders` |

**The marks of a column:** `pk` (the primary key, never empty), `unique`, `not null`, `null` (the default: the column can be empty, drawn with `?` after the type), `fk=table.column` or `fk=schema.table.column` (a foreign key: a line to that table), `default=value` (drawn as `= value`).

**The ends of a line:** `1` two bars (exactly one), `0..1` a bar and a circle (zero or one), `0..*` or `*` a foot and a circle (zero or more), `1..*` a foot and a bar (one or more). A foreign key's line has zero or more at the table of the key (zero or one when the column is `unique` or the whole `pk`), and exactly one at the table it points to (zero or one when the column can be empty).

**Options of a table or an entity:** `style`, `fill` (the band with the name), `stroke`, `text`, `line`. **Of a line:** `style`, `stroke`, `text`, `line`.

**Checks:** names used once; `fk=` names a table and a column that exist; a foreign key points to a `pk` or a `unique` column (warning) and has its type (warning; `int` = `integer` = `int4` = `serial`, `bigint` = `int8` = `bigserial`, `smallint` = `int2` = `smallserial`); every table has a primary key (warning); every physical column has a type; `pk ( )`, `unique ( )` and `index ( )` name columns of their table; a line written by hand has how many at both ends, and one that repeats a foreign key gets a warning; `table` only in physical, `entity` only in logical; no lines written in physical, no indexes, checks, views or schemas in logical; a short name that two schemas have needs the full one; a check names a column of its table (warning); a view has `from=` with tables or views that exist, and no `pk`, `fk=`, index or check; a foreign key points to a table, not a view; names that are SQL words (`order`, `user`, `group`, `select`, `from`, `where`, `table`, `index`, `key`, `check`, `default`, `limit`) get a warning.

**From SQL and to SQL:** `--from-sql`, `--from-dbml` and `--to-sql` ([the chapter](db/from-sql.md)).

## diagram db conceptual

The idea of a database, in Peter Chen's notation ([the chapter](db/conceptual.md)). From left to right unless the first line says `direction=`; `attributes=inside` (or `attributes=ovals`, the default) on the first line.

| Statement | Example |
|---|---|
| an entity | `entity Customer { … }`, or `entity Category` with no attributes |
| a weak entity (a double rectangle) | `weak entity Line { … }` |
| a relationship (a diamond) | `relationship Places`, `relationship WorksOn { hours }` |
| an identifying relationship (a double diamond) | `identifying relationship Has` |
| a specialization (a circle with `d` or `o`) | `specialization Employee disjoint total by=job_type { Secretary "secretary"; Engineer }`, or `generalization Vehicle { Car; Truck }` (the same) |
| an attribute | `name`, then its marks: `id key`; a composite one with its parts in a block: `name { first; last }` |
| a line | `Customer "1" -- Places == "N" Order`, `Employee "(0,N)" -- Manages : manager` |
| a group, a note, a style, the hints | as in `diagram free` |

**The marks of an attribute:** `key` (underlined), `partial` (the key of a weak entity: a dashed line under it), `multi` (many values: a double oval), `derived` (computed: a dashed oval).

**The lines:** `--` partial participation (a single line), `==` total participation (a double line). The text next to an entity is its cardinality: `1`, `N`, `M` or another letter, `*`, a number, or `(min,max)`. A role after ` : ` is drawn with the cardinality, at the entity.

**Options of an entity or a relationship:** `style`, `fill`, `stroke`, `text`, `line`. **Of a line:** `style`, `stroke`, `text`, `line`.

**Checks:** a line joins an entity and a relationship; a relationship has two lines or more; a weak entity has an identifying relationship, with `==` on its side, and an identifying relationship joins a weak entity; a weak entity has a `partial` key and the other entities a `key` (warnings); no key on a relationship, no `key` on a weak entity, no `partial` on the others; a key is not `multi` nor `derived`; only a whole composite attribute is a key, and a part has no parts; the cardinality is next to the entity, in one of the forms above, with min not above max.

**A specialization:** `disjoint` (the default, `d`) or `overlapping` (`o`); `partial` (the default, a single line) or `total` (a double line); `by=` the attribute of the superclass that says the kind, with each value after its kind. One kind alone has no circle. Its lines take `style`, `stroke`, `text`, `line`. Checks: declared entities, no relationship, no weak entity as a kind, no circles, a kind once per superclass, `by=` an attribute of the superclass, different values; warnings for an inherited attribute written again, `disjoint` with one kind, and two superclasses with different keys.

**A union type:** `union Owner [total|partial] { Person; Bank; Company }`: a circle with ∪, the subset sign on the line to Owner; two entities or more. **An aggregation:** `aggregation Assignment { Employee; WorksOn; Project }`: a box around one relationship and its entities, used in a line as an entity (`Assignment -- Uses -- Machine`), the line ending on its border.

## diagram flowchart

The steps of an algorithm or a process ([the chapter](process/flowchart.md)). It goes down unless the first line says `direction=`.

| Statement | Example |
|---|---|
| a box: the word of its symbol, a name, its text | `process add "sum = sum + i"`, `decision more "i <= n?"` |
| a start, an end (the name may be left out) | `start`, `end`, `end done "Done"` |
| a line (an arrow) | `a -> b`, `a -> b -> c` |
| an answer of a decision | `more -> add : yes` |
| a lane | `lane Customer "The customer" { … }` (once there is a lane, every box goes in one) |
| a comment | `note "i counts the turns." on add` |
| a group, a style, the hints | as in `diagram free` |
| written like code: a question, with its blocks | `if "x > 0?" { … } else if "x < 0?" { … } else { … }`, `if "Card?" yes="card" no="cash" { … }` |
| a loop that asks first | `while "i <= n?" { … }` |
| a loop that asks after | `repeat { … } until "Done?"` |
| the limits of a loop | `for "i from 1 to n" { … }`, `for "i from 1 to n" end="next i" { … }` |
| lanes, written like code | `lane Customer` (no block), then `start lane=Customer`: the steps after it stay in that lane until another `lane=` |

**The words of the symbols:** `start`, `end`, `process`, `decision`, `data`, `document`, `documents`, `manual input`, `manual operation`, `display`, `predefined`, `preparation`, `delay`, `database`, `stored data`, `internal storage`, `direct access`, `loop start`, `loop end`, `connector`, `page`, `merge`, `or`, `junction`, `parallel`.

**Options of a box, a lane or a note:** `style`, `fill`, `stroke`, `text`, `line`, `size`, `bold`, `italic`. **Of a line:** the same, and `weight` (the first answer of a decision weighs 3, so it goes straight).

**Checks:** each box declared once, with its symbol; nothing into a start, nothing out of an end; a decision with two ways out or more, each with its answer, all different. Warnings: two ways out of a box that is not a decision, more than one start, a box the start never reaches, a box with no way to an end (the stores of data are not checked), a connector with no partner.

**Lanes inside lanes:** `lane Shop { lane Desk { … } lane Office { … } }`; the boxes go in the inner lanes.

**Written like code** ([the section](process/flowchart.md#written-like-code)): a file with an `if`, a `while`, a `repeat` or a `for`. The steps follow in the order of the code, each with an arrow from the step before; names are optional (Wombat names the others `step1`, `step2`…); an `end` inside a block stops that way; the `}` and the `else` or `until` after it go on one line. `if`, `while` and `for` take a name before their text (`if check "x?" { … }`). The stores of data and the lines `a -> b` stay as in the long form. The picture is the one of the long form, with the same boxes and lines.

## diagram bpmn

A business process in BPMN 2.0 ([the chapter](process/bpmn.md)). It goes right unless the first line says `direction=`. `colors=bizagi` on the first line gives each kind of element its color, as Bizagi draws BPMN ([colors](process/bpmn.md#colors)); the colors written on an element win (`colors=none`, the default: black and white).

| Statement | Example |
|---|---|
| an event (the name of a start or an end may be left out) | `start received "Order received" message`, `event late "48 hours" timer`, `event sent "Sent" message throw`, `end done "Done" terminate` |
| a boundary event, on the border of a task | `event late "48 hours" timer on=pack`, `… interrupting=no` |
| a task, a sub-process, a call | `task check "Check stock" user loop`, `subprocess pay "Payment"`, `call bill "Billing"` |
| a sub-process drawn open | `subprocess pay "Payment" { start … end }`; `transaction` (a double line), `event` (an event sub-process, dotted) |
| a gateway | `gateway ok "In stock?"` (exclusive), `gateway split parallel` |
| data, a store | `data order "Order" collection`, `store stock "Stock"` |
| a pool and its lanes | `pool Shop { lane Sales { … } }`; `pool Customer` alone is drawn closed |
| a sequence flow | `a -> b`, `a -> b : yes`, `a -> b [amount > 100]`, `a -> b default` |
| a message, data in or out | `Customer ..> received : order`, `order ..> check` |
| a group, an annotation | `group pay "Payment" { … }`, `note "Within 48 hours." on ship` |
| a style, the hints | as in `diagram free` |

**Signs of the events:** a start: `message`, `timer`, `signal`, `conditional`. An event: those, and `error`, `escalation`, `compensation`, `link`; `throw` sends it. An end: `message`, `error`, `terminate`, `signal`, `escalation`, `compensation`.

**Kinds of tasks:** `user`, `service`, `manual`, `script`, `send`, `receive`, `rule`; and `loop`, `multi`, `multi sequential` (also on a sub-process or a call). **Gateways:** `exclusive`, `parallel`, `inclusive`, `event-based`, `complex`. **Data:** `collection`, `input`, `output`.

**Options** of every element, pool, lane, group and note: `style`, `fill`, `stroke`, `text`, `line`, `size`, `bold`, `italic`. **Of a line:** the same, and `weight`.

**Checks:** a sequence flow stays in its pool; a message goes between two pools; data joins a task or an event with `..>`; nothing into a start or a boundary event, nothing out of an end; a boundary event is on a task, a sub-process or a call, and has a way out; after an event-based gateway, events or receive tasks; one default way at most; once there is a pool, every step is in one; a sequence flow does not cross the border of a sub-process drawn open, which has a start inside with no sign (an event sub-process: a start with a sign, and no line in or out). Warnings: a gateway with one way in and one out, a way out of an exclusive or inclusive gateway with no name, condition or default, a step no start event reaches, a pool with a process and no end event.

**Not drawn yet:** the cancel and compensation of a transaction, conversations, choreographies; the names of pools turned sideways.

## diagram machinations

The economy of a game ([the chapter](economy/machinations.md)). It goes right unless the first line says `direction=`. Wombat draws it; it does not play it.

| Statement | Example |
|---|---|
| what makes resources, keeps them, takes them out | `source mine "Mine" auto`, `pool gold "Gold" start=10`, `sink rent "Rent" auto` |
| what shares them out, turns them into others | `gate roll "Roll" random`, `converter build "Build a cart" click` |
| what swaps two resources | `trader deal "Trade" click` (two lines in, two out) |
| what holds resources for some steps | `delay camp "Camp"`, `queue dock "One crane" auto`; how long is on the line out: `camp -> army : 5` |
| a value worked out, or set by the player | `register cost "Cost" formula="base * n"`, `register base "Base" click start=100` |
| a kind of resource | `resource gold "Gold" color=#b7791f`, then `of=gold` on a node or a line |
| what stops the game | `end win "Victory"` |
| resources that move, with their rate | `mine -> gold : 3`, `a -> b -> c` |
| a name for a line | `mine -> gold id=dig : 1` |
| a line that changes or allows something | `carts ..> dig : +1` (a line), `gold ..> win : >=100` (a node) |
| a group, a note, a style, the hints | as in `diagram free` |

**When a node acts:** `auto` (every step), `click` (the player), `enable` (once, at the start), or nothing (passive). **How:** `push` (a pool sends, instead of taking), `all` (a pool, a gate, a sink: all or nothing), `multiple` (a converter, a trader: all it can in one step), `random` (a gate: by chance).

**Rates,** after ` : ` on `->`: `3`, `D6`, `2D6+1`, `25%`, `all`, `5 every 60`; nothing is 1. **On `..>`:** nothing or `failed` (makes it act), `>=6`, `<3`, `==0`, `!=0`, `1..5` (allows it), `+1`, `-2`, `+1/3`, `+5%` (changes it), `=` (the same value), `+1i` (changes the `every` of a line), and into a register a name for the value (`: n`). A text in quotes at the end is a caption: `: 3 "Dig"`.

**Options of a node, a group or a note:** `style`, `fill`, `stroke`, `text`, `line`, `size`, `bold`, `italic`; of a pool or a `click` register, also `start`; of a register, `formula`; of a node that holds or makes resources, `of`. **Of a line:** `id` (a solid line), `of`, `style`, `stroke`, `text`, `line`, `bold`, `italic`, `weight` (a solid line weighs 8, a dashed one 1).

**Checks:** nothing goes into a source; no resource leaves a sink; an end has only dashed lines into it, with a condition or a trigger; each text is one of those above. Warnings: a source, a sink, a converter or a gate that nothing makes act; a converter with no way in or out; chances of a random gate under 100%; chances mixed with parts; an end no line reaches; a trader without two lines in and two out; a delay or a queue with no way in or out; a register with no value, or whose formula does not use one; a resource nothing is made of.

**Colors:** `resource` without `color=` takes the next color of Wombat. A solid line has the color of its `of=`, or of the node it leaves, or of the one it goes to. A legend under the picture names the kinds in use.

## The conversation in the file

Lines that you and Claude use to talk about the diagram, in the file itself. They work in every kind of diagram, and they draw nothing, but `choose`, which picks the version that is drawn.

```wombat
# Two versions of the payment side, two locks, a remark and a question
diagram free "Checkout" direction=right
node web "Web shop" lock
node api "API"
version side:a {
  node pay "Payments"
  node bank "Bank" shape=cylinder
}
version side:b {
  node pay "Payments" shape=hexagon
  node bank "Bank"
}
choose side a b use=b
web -> api lock : orders
api -> pay -> bank
remark "The payment side is crowded." on pay, bank
ask "Should the bank go below the payments?" on bank answer="yes"
```

| Line | What it is |
|---|---|
| `remark "text" on a, b` | a remark of yours, for Claude, on those parts (boxes or groups; without `on`, the whole diagram) |
| `… done="what I did"` | Claude did it (or only `done`). You look: delete the line if it is good, or take `done` out, and it goes back to Claude |
| `ask "question" on a` | a question of Claude's, about what no number answers |
| `… answer="yes"` | your answer (the page writes it with Yes, No or Answer…). Claude deletes the question when it has acted on the answer |
| `version name:a { … }` | a version of some lines: `name`, a colon and a letter (or a word), and the lines inside the block |
| `choose name a b use=b` | the versions of `name`, and the one that is drawn (without `use=`, the first). The others are not drawn |
| `lock` | the last word of a line (before its `:` label, or before the `{` of its block): you approved it. Claude does not change it without asking; on a block, the lines inside are locked too |

- `lock` is never read inside a label: `w -> db : acquire lock` is a text. It is a name, not a lock, after a line (`a -> lock`), after a comma, in a line of two words (`node lock`) and in a UML member (`+ static lock : Mutex`).
- A version in no `choose`, and a name after `on` that is no part of the diagram, give a warning. Two versions with the same letter, a `choose` of a version that does not exist, and a `use=` that is not in the list are errors.
- The lines of a version that is not drawn are not read: check each version with `--use`.
- On the page, the list "Talk with Claude" is above the picture: the remarks, the questions with Yes and No, and a button for each version. The boxes of the open remarks glow, and the numbers of the locked lines have a mark. A button that would write on a locked line is off.

## The page (the studio)

The chapter [the studio](start/03-the-studio.md) has all of it, with every shortcut.

- The studio is online at <https://brlebtag.github.io/Wombat/> (GitHub Pages, the branch `master` as it is). `index.html` opens straight from the disk; `npm run web` serves it at `http://localhost:5321` (`-- --port 8080` for another port).
- The menus File, Edit, View and Help; the views Code, Split and Diagram (Alt+1, Alt+2, Alt+3); the themes Light, Dark and System (View › Theme).
- Many diagrams kept in this browser: new, open files, examples, rename, duplicate, delete, download all as a `.zip`.
- The picture is drawn again as you type; with errors, the last good picture stays, faded, and the messages are listed under the code (a click goes to the line).
- A click on a part of the picture goes to its line; the cursor on a line lights up its part; dragging a box beside another writes `place a below b` (or above, left of, right of) in the code.
- **Download**: the picture as SVG (Ctrl+S) or PNG (Ctrl+Shift+S, at twice the size: the same bytes as `-o file.png -s 2`), the code, or all as a `.zip`.
- The talk with Claude: the list above the picture (remarks, questions, versions); a right click on a box, or Alt+M, writes a `remark` at the end of the code. See [talking with Claude](start/04-talking.md).
- F1: the language in one minute; Shift+F1: the shortcuts.
- `npm run web -- --dir diagrams/`: folder mode. The list is the `.wombat` files of the folder; what you change is saved there, and what another program saves there appears on the page at once.

## The same picture everywhere

Wombat measures text with the widths of the Inter font, carried inside it (`js/text/inter.js`), never with the fonts of the computer, and draws the PNG with the outlines of its letters (`js/text/inter-outlines.js`). The page and the command line run the same files of `js/`, so the SVG and the PNG are the same, byte for byte. The SVG names Inter, with common fonts after it for computers that do not have Inter (or `--text-curves`).

## For people changing Wombat

| Command | What it does |
|---|---|
| `npm test` | the version, the examples file, the shortcuts in the guide, the guide (its examples, pictures, links, and the options in this reference) and the regression tests (the SVG byte for byte, the md5 of the PNG, the numbers, the messages, and the outputs of `test/commands.txt`) |
| `npm run guide` | draws the pictures of the guide again, from its examples (`docs/guide/img/`), and writes the link "▶ Open in the studio" under each one |
| `npm run web`, then `http://localhost:5321/test/page.html` | the checks of the page: the buttons that write in the code (the list Talk with Claude, dragging a box, the right click) pressed one by one in the studio, with the code after each one compared. Not in `npm test` (it needs a browser). Your diagrams of that address are kept aside while it runs; with `--dir`, it does not run |
| `npm run test:expect -- test/cases/errors/x.wombat` | writes the lines `# expect:` of a test case from what Wombat says now, and prints each message (`+` new, `-` gone): read them before the commit |
| `npm run test:update` | writes the test references again (after looking at the pictures that changed, in `test/out/`) |
| `npm run examples` | writes `js/examples.js` from `examples/*.wombat` |
| `npm run bump 0.2.0` | the version in `package.json`, `index.html`, `js/wombat.js` and the first line of this reference |
| `node tools/font.js <folder>` | writes the font tables from the Inter `.ttf` files |
