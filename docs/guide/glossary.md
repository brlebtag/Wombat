# Glossary

The words of this guide, in the order of the alphabet, with the chapter that teaches each one.

| Word | What it means |
|---|---|
| **align** | a hint: `align a b c` puts these boxes on one line across the layers. [Free diagrams](free/layout.md#hints) |
| **ask** | a question of Claude's, in the file: `ask "…" on a`. You answer with `answer="…"`. [Talking](start/04-talking.md#a-question-claude-to-you) |
| **aggregation** | in a conceptual model, a box around a relationship and its entities, used as an entity in another relationship: `aggregation Assignment { Employee; WorksOn; Project }`. (In UML, an aggregation is a line with a hollow diamond.) [Databases](09-databases.md#aggregation) |
| **attribute** | a value an entity keeps: `price not null` in a logical model, an oval in a conceptual one. [Databases](09-databases.md#a-logical-model) |
| **BPMN** | Business Process Model and Notation: the standard drawing of how a business works, with events, tasks, gateways, pools and messages: `diagram bpmn`. [Flowcharts](10-flowcharts.md#business-processes-in-bpmn) |
| **boundary event** | in BPMN, an event on the border of a task: `event late "48 hours" timer on=pack`. When it happens, the path leaves the task by the event's line. [Flowcharts](10-flowcharts.md#business-processes-in-bpmn) |
| **bend** | a corner of a line. `--check` counts them. [Checking](start/02-checking.md#the-numbers) |
| **block** | the lines between `{` (at the end of a line) and `}` (alone on its line): the boxes of a group, the members of a class. [Free diagrams](free/groups-notes-styles.md#groups) |
| **box** | a part of the diagram, drawn as a shape: `node api "API"`. In UML, a class, a component, a state… [Your first diagram](start/01-first-diagram.md) |
| **cardinality** | in a conceptual model, the text next to an entity on a line: how many times it takes part, `1`, `N` or `(0,N)`. [Databases](09-databases.md#a-conceptual-model) |
| **chain** | several lines in one: `a -> b -> c`. [Your first diagram](start/01-first-diagram.md#five-lines) |
| **check constraint** | a test every row of a table passes: `check (price > 0)`, in the block of the table. [Databases](09-databases.md#schemas-checks-and-views) |
| **choose** | which version of some lines is drawn: `choose side a b use=b`. [Talking](start/04-talking.md#versions-two-ways-side-by-side) |
| **collaboration** | in a composite structure diagram, a dashed ellipse with the roles that work together for one purpose: `collaboration Observer { role subject : Subject }`. [UML structure](04-uml-structure.md#composite-structure-diagrams) |
| **column** | a row of a table, in a physical model: its name, its type and its marks: `email varchar(255) unique`. [Databases](09-databases.md#a-physical-model) |
| **comment** | the rest of a line after `#` (with a space after it, in UML): for people, not for Wombat. [Your first diagram](start/01-first-diagram.md#when-something-is-wrong) |
| **crossing** | two lines that cross. `--check` counts them, and many crossings give a warning. [Checking](start/02-checking.md) |
| **crow's foot** | the symbols at the ends of a line in a database diagram: a bar is one, a circle zero, the foot many. [Databases](09-databases.md#the-lines-and-their-ends) |
| **DBML** | the language of dbdiagram.io for the tables of a database. `wombat --from-dbml shop.dbml` reads it. [Databases](09-databases.md#from-sql-and-back) |
| **delegation** | in a component diagram, the arrow from a port of a component to the part inside it that does the work: `Web.http --> Search <<delegate>>`. [UML structure](04-uml-structure.md#component-diagrams) |
| **diagram line** | the first line of a file: `diagram free "Title" direction=right`. [The reference](reference.md#the-first-line) |
| **decision** | in a flowchart, a question drawn as a diamond, with a line for each answer: `more -> add : yes`. [Flowcharts](10-flowcharts.md) |
| **direction** | where the main flow goes: `down` (the default), `right`, `up` or `left`. [Your first diagram](start/01-first-diagram.md#left-to-right) |
| **disjoint** | in a specialization, an entity is of one kind only: `d` in the circle. The other way is **overlapping** (`o`). [Databases](09-databases.md#kinds-of-an-entity-specialization-and-generalization) |
| **done** | Claude's mark on a remark it did: `done="what I did"`. [Talking](start/04-talking.md#a-remark-you-to-claude) |
| **end texts** | texts at the two ends of a line: `a "1" -- "0..*" b`. [Free diagrams](free/lines.md) |
| **entry point** | in a state machine, a small circle on the border of a composite state, where a transition comes in: `entrypoint resume` in the block of the state. An **exit point** (`exitpoint x`) has an X. [UML behavior](05-uml-behavior.md#state-machine-diagrams) |
| **entity** | a thing a database keeps data about: `entity Customer { … }`, in a logical or a conceptual model. [Databases](09-databases.md#a-logical-model) |
| **event sub-process** | in BPMN, a sub-process drawn dotted that no line goes into: it runs when its start event happens. `subprocess help "Help" event { start asked "Question" message … }`. [Flowcharts](10-flowcharts.md#a-sub-process-drawn-open) |
| **flowchart** | the steps of an algorithm or a process, in order, with the symbols of ISO 5807: `diagram flowchart`. [Flowcharts](10-flowcharts.md) |
| **error** | something Wombat does not understand, or a rule broken. With an error there is no picture. [Common problems](problems.md) |
| **folder mode** | the studio on the `.wombat` files of a folder (`npm run web -- --dir folder`): what you change goes to the disk, and what Claude saves appears on the page. [The studio](start/03-the-studio.md#folder-mode-working-with-claude) |
| **foreign key** | a column that holds the key of a row of another table: `customer_id bigint fk=customers.id`. Each one is a line. [Databases](09-databases.md#the-lines-and-their-ends) |
| **fragment** | in a sequence diagram, a frame around some messages: `loop`, `alt`, `opt`, `par`… [UML interactions](06-uml-interactions.md) |
| **frame** | the UML frame around a whole diagram, with its kind and name in a tab: `frame=on`. [UML structure](04-uml-structure.md) |
| **gate** | in a sequence diagram, a message from outside the frame or out of it: `[ -> web : start()`, `web ->> ] : done`. [UML interactions](06-uml-interactions.md#time-gates-and-parts) |
| **generalization** | in a conceptual model, finding what some entities share: Car and Truck are kinds of Vehicle. Drawn as a specialization. (In UML, the line `--|>`.) [Databases](09-databases.md#kinds-of-an-entity-specialization-and-generalization) |
| **generalization set** | in a class diagram, the subclasses of one class, and whether they cover it (`complete`) and can overlap (`overlapping`): `generalization Party {disjoint, complete} { Person; Company }`. [UML structure](04-uml-structure.md#class-diagrams) |
| **group** | a frame around some boxes: `group back "Back end" { … }`. [Free diagrams](free/groups-notes-styles.md#groups) |
| **head** | the end of a line: an arrow `>`, a triangle `\|>`, a diamond `*` or `o`, a cross `x`. [Free diagrams](free/lines.md) |
| **hint** | a line that says where you want a box, without coordinates: `rank same`, `place`, `align`, `weight=`. [Free diagrams](free/layout.md#hints) |
| **interaction overview** | a diagram whose steps are interactions, joined by the flow of an activity: `diagram uml overview`, with `ref` frames and small sequence diagrams written in place. [UML interactions](06-uml-interactions.md#interaction-overview-diagrams) |
| **label** | the text of a line, after ` : `: `a -> b : push`. [Your first diagram](start/01-first-diagram.md#five-lines) |
| **layer** | a row of boxes (a column, with `direction=right`). Lines go from one layer to the next. [Free diagrams](free/layout.md#hints) |
| **lifeline** | in a sequence diagram, a part that takes part in the talk, with its dashed line down: `lifeline web : WebShop`. [UML interactions](06-uml-interactions.md) |
| **line** | a connection between two boxes: `a -> b`. [Free diagrams](free/lines.md) |
| **lock** | the last word of a line you approved: Claude asks before changing it. [Talking](start/04-talking.md#lock-what-you-approved) |
| **message flow** | in BPMN, a dashed line from one pool to another, for what they send each other: `Customer ..> received`. [Flowcharts](10-flowcharts.md#business-processes-in-bpmn) |
| **metaclass** | in a profile diagram, an element of UML itself (Class, Property) that a stereotype extends: `metaclass Class`. [UML structure](04-uml-structure.md#profile-diagrams) |
| **name** | how the code calls a box: `api` in `node api "Public API"`. Letters, digits, `_`, `.` and `-`, starting with a letter. [Free diagrams](free/boxes.md) |
| **node** | the statement that declares a box: `node api "API" shape=hexagon`. (In a UML deployment diagram, a node is also a computer or a device.) [Free diagrams](free/boxes.md) |
| **note** | a box with a folded corner, part of the picture: `note "…" on prod`. Not a message to Claude: that is a remark. [Free diagrams](free/groups-notes-styles.md#notes) |
| **option** | `name=value` on a statement, with no spaces around `=`: `shape=cloud`, `fill=#eef`. [The reference](reference.md) |
| **part** | in a composite structure diagram, a box inside a class for the role an object plays there: `part engine : Engine`. [UML structure](04-uml-structure.md#composite-structure-diagrams) |
| **participation** | in a conceptual model, whether every one of an entity takes part in a relationship: total (`==`, a double line) or partial (`--`). [Databases](09-databases.md#a-conceptual-model) |
| **pool** | in BPMN, a participant of a process (a company, a customer), drawn as a band: `pool Shop { … }`. A pool with nothing inside is drawn closed. [Flowcharts](10-flowcharts.md#business-processes-in-bpmn) |
| **place** | a hint: `place a below b` (or `above`, `left of`, `right of`). [Free diagrams](free/layout.md#hints) |
| **primary key** | the column (or columns) that names each row of a table: `id bigint pk`, `pk (a, b)`. [Databases](09-databases.md#a-physical-model) |
| **profile** | a package of stereotypes that adds a team's own words to UML: `profile Persistence { … }`, used with `..> <<apply>>`. [UML structure](04-uml-structure.md#profile-diagrams) |
| **qualifier** | in a class diagram, a key on the side of a class that picks the other end of an association: `Bank [account : Number] -- Person`. [UML structure](04-uml-structure.md#class-diagrams) |
| **rank same** | a hint: these boxes on the same layer. [Free diagrams](free/layout.md#hints) |
| **relationship** | in a conceptual model, how entities are related, drawn as a diamond: `relationship Places`. [Databases](09-databases.md#a-conceptual-model) |
| **remark** | your note to Claude, in the file: `remark "…" on a, b`. It draws nothing. [Talking](start/04-talking.md#a-remark-you-to-claude) |
| **schema** | in a database, a set of tables with a name, as a folder: `schema sales { table orders { … } }`, and the table is `sales.orders`. [Databases](09-databases.md#schemas-checks-and-views) |
| **shape** | how a box looks: `box`, `rounded`, `cylinder`, `cloud`, `person`… [Free diagrams](free/boxes.md) |
| **sheet** | one picture with several others side by side, the name of each under it: `--sheet -o compare.png`. [Checking](start/02-checking.md#side-by-side---sheet) |
| **specialization** | in a conceptual model, the kinds of an entity: `specialization Employee { Secretary; Engineer }`, a circle between the superclass and its subclasses. [Databases](09-databases.md#kinds-of-an-entity-specialization-and-generalization) |
| **stereotype** | a UML keyword in guillemets: `<<entity>>`, drawn «entity». [UML structure](04-uml-structure.md) |
| **studio** | the page of Wombat (`index.html`): the code, the picture, the menus. [The studio](start/03-the-studio.md) |
| **style** | a name for a set of options: `style warn fill=#fde2e1`, then `style=warn`. [Free diagrams](free/groups-notes-styles.md#styles) |
| **subclass, superclass** | in a specialization, a kind (Secretary) and the general entity it is a kind of (Employee). [Databases](09-databases.md#kinds-of-an-entity-specialization-and-generalization) |
| **swimlane** | in an activity diagram, a column (a partition) for who does the actions; in a flowchart, a `lane`. [UML behavior](05-uml-behavior.md), [Flowcharts](10-flowcharts.md#lanes-who-does-each-step) |
| **table** | where a database keeps its rows: `table orders { … }`, with a column on each line. [Databases](09-databases.md#a-physical-model) |
| **text as curves** | an SVG whose letters are drawn as shapes (`--text-curves`): the same on every computer. [Checking](start/02-checking.md#text-as-curves) |
| **timing diagram** | a diagram of how the state of each part changes over time: `diagram uml timing`, one band per lifeline and a time axis. [UML interactions](06-uml-interactions.md#timing-diagrams) |
| **union type** | in a conceptual model, an entity that is one of several others with keys of their own: `union Owner { Person; Bank; Company }`, a circle with ∪. [Databases](09-databases.md#union-types) |
| **version** | one way to write some lines, to compare with another: `version side:a { … }`. [Talking](start/04-talking.md#versions-two-ways-side-by-side) |
| **view** | in a database, a saved query, shown like a table with a dashed border: `view big_orders from=orders { … }`. [Databases](09-databases.md#schemas-checks-and-views) |
| **warning** | something Wombat understands but that is probably not what you want, or a problem of the picture. The picture is still drawn. [Checking](start/02-checking.md) |
| **weak entity** | an entity that exists only inside another one, drawn as a double rectangle: `weak entity Line`. [Databases](09-databases.md#a-conceptual-model) |
| **weight** | on a line, how hard it pulls its boxes together: `weight=0` lets it go long. [Free diagrams](free/layout.md#hints) |
