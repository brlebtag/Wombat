# Specialization and generalization

Written on 10/12/2026, at the user's request: a plan for specialization and generalization, the "is a" of the extended entity-relationship model (EER). It was in the "Later" list of the [database plan](database-diagrams.md), and in the "Not drawn yet" of the [database chapter](../guide/09-databases.md). This plan proposes how to write it in `diagram db conceptual`, how to draw it, what Wombat checks, and the stages. Nothing is built yet.

## What the sources say

**The idea** (GeeksforGeeks, Wikipedia):

- A **superclass** is a general entity: Employee. A **subclass** is a kind of it: Secretary, Engineer. Every secretary is also an employee.
- A subclass **inherits** the attributes and the relationships of its superclass, and it can have its own. A secretary has the name and the ssn of an employee, and also a typing speed.
- **Specialization** goes from the top down: you start with Employee and find its kinds. **Generalization** goes from the bottom up: you start with Car and Truck, and find what they share, Vehicle. They are the same thing seen from the two ends, and they are drawn the same way.
- Two choices describe each specialization:
  - **Disjoint or overlapping:** can an entity be of one kind only, or of several? An employee is a secretary *or* an engineer (disjoint). A person can be a student *and* a professor (overlapping).
  - **Total or partial:** must every entity of the superclass be of some kind? Every employee is salaried or hourly (total). Some employees are neither secretaries nor engineers (partial).
- A specialization can be **defined by an attribute**: the value of `job_type` says the kind. Or it can be **defined by the user**, with no attribute.
- A subclass can have **two superclasses** (multiple inheritance): an engineering manager is an engineer and a manager.
- A **union type** (or category) is a different idea: an owner is a person, a bank *or* a company, three entities with nothing in common.

**Two ways to draw it:**

| | The triangle | The circle |
|---|---|---|
| Seen in | the GeeksforGeeks pictures of generalization and specialization | the GeeksforGeeks page on EER, Wikipedia (the notation of Elmasri and Navathe) |
| The superclass and its kinds | a triangle with "IS-A", a line from it to each kind | a small circle, a line from it to each kind |
| Disjoint or overlapping | not shown | `d` or `o` in the circle |
| Total or partial | not shown | a double line or a single line from the superclass to the circle |
| A kind | a plain line | a line with the subset sign, a small arc that opens toward the superclass |
| One kind alone | a triangle | no circle: one line from the superclass, with the subset sign |
| Defined by an attribute | not shown | the attribute's name on the line from the superclass, and each value on the line of its kind |
| A union type | not shown | a circle with `∪` |

## The recommendation: the circle

The circle shows the two choices, and the triangle shows neither. It also speaks the language Wombat's Chen already speaks: a double line means "total" in a relationship (every order is placed by a customer) and in a specialization (every employee is salaried or hourly). The two GeeksforGeeks pictures even point the triangle in different directions for specialization and for generalization.

UML has the same two choices for a set of generalizations, with other words: `{disjoint}` or `{overlapping}`, and `{complete}` or `{incomplete}`. Wombat's class diagrams draw `--|>`, but not these sets (see "Later").

## What you write

```
diagram db conceptual "Staff"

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

What it draws:

- Employee, with its ovals. A circle with `d` beside it, joined by a single line with "job_type" written on it. From the circle, a line to Secretary, one to Technician and one to Engineer, each with the subset sign and its value ("secretary").
- A second circle with `d`, joined to Employee by a double line: every employee is salaried or hourly. Lines from it to Salaried and Hourly.
- One line from Employee to Manager, with the subset sign and no circle.
- Manager is an entity like the others: it has a relationship with Project.

**The words:**

| Written | Means |
|---|---|
| `specialization Employee { … }` | the kinds of Employee, one per line in the block (or with `;` on one line) |
| `generalization Vehicle { Car; Truck }` | the same statement: what Car and Truck share is Vehicle. Same picture |
| `disjoint` (the default) | an entity is of one kind only: `d` in the circle |
| `overlapping` | an entity can be of several kinds: `o` in the circle |
| `partial` (the default) | some entities are of no kind: a single line from the superclass |
| `total` | every entity is of some kind: a double line from the superclass |
| `by=job_type` | the attribute of the superclass that says the kind; its name goes on the line from the superclass |
| `Secretary "secretary"` | with `by=`, the value of the attribute for this kind, written on its line |

**The kinds are entities,** declared with `entity`, with their own attributes and their own relationships. They do not repeat the attributes of the superclass. A kind can be the superclass of another specialization (Student, then Graduate and Undergraduate), and an entity can be a kind of two superclasses.

**With `attributes=inside`,** each kind lists only its own attributes, as the textbooks do.

## What Wombat checks

Errors:

- The superclass and each kind are declared entities. A typo gets "did you mean…?", as in the lines.
- A specialization joins entities: a relationship in it is an error.
- A kind is not a weak entity: its rows are told apart by the key of its superclass.
- The superclass is not one of its own kinds, and a kind is not twice in the block, nor in two specializations of the same superclass.
- No circles: if Engineer is a kind of Employee, Employee cannot be a kind of Engineer, even through other entities.
- `disjoint` and `overlapping` together, or `total` and `partial` together: keep one.
- `by=` names an attribute of the superclass. A value after a kind needs `by=`, and two kinds of one specialization do not have the same value.

Warnings:

- A kind repeats an attribute of its superclass: it inherits it already.
- A specialization with one kind says `disjoint` or `overlapping`: with one kind, there is nothing to compare.
- An entity is a kind of two superclasses whose keys are different (Person with `ssn` and Company with `tax_id`). Such an entity is a union type, which Wombat does not draw yet.

What changes in today's checks: a kind gets no "has no key" warning, because it is told apart by the key of its superclass.

Example messages:

```
staff.wombat:21:3 error: there is no entity "Secretery". Did you mean Secretary?
staff.wombat:24:1 error: this specialization closes a circle: Employee is already a kind of Engineer (line 30). An entity cannot be a kind of itself.
staff.wombat:9:3 warning: Secretary is a kind of Employee, and has its attribute "name" already: remove it from Secretary.
```

## The drawing and the layout

- **The circle** is a small node of the layout, about 24 pixels wide, with `d` or `o` inside. It is placed in its own column between the superclass and its kinds, like the diamond of a relationship.
- **The line from the superclass** arrives at the middle of a side of the circle. The lines to the kinds leave from the middle of the opposite side and branch out, like a tree.
- **Total** uses the double line Chen already has.
- **The subset sign** is new: a small arc on the line to a kind, open toward the superclass. The prototype decides where it reads best: in the middle of the line, or near the kind.
- **The values of `by=`** are texts at the end of a line, like the cardinalities, so they get the same care (never on another text, never on a line).
- **The direction:** a hierarchy reads well from the top down. Chen goes right by default, and that stays: what exists does not change. The prototype compares the two directions, and the guide says which one to choose for a large hierarchy.
- **The page and the tools:** a click on a circle goes to its `specialization` line, and `--at` and `--info` name it "the specialization of Employee (line 18)". The page's colors know the new words.

## The stages

0. **The prototype** (in `.claude/prototypes/`, no version): the circle and its lines in the layout of Chen, on four models:
   - the staff above: an attribute, a total specialization and a kind alone;
   - people at a university: Person, overlapping, into Student and Professor; Student, total, into Graduate and Undergraduate (two levels);
   - an engineering manager, a kind of Engineer and of Manager (two superclasses);
   - a specialization in a diagram with many relationships (the company of stage 2, with Employee's kinds).

   Each model going right and going down, and with `attributes=inside`. The numbers: crossings, bends, overlaps, texts on things, time. The pictures side by side with `--sheet`, for the user to choose where the subset sign goes and which direction the guide recommends.
1. **Specialization and generalization** (0.14.0): the statements, the circle, the two choices, `by=` and its values, a kind alone, the checks, `attributes=inside`, the page and the tools. An example, test cases and an error case. The guide: a section in the database chapter, the reference, the problems, the glossary (superclass, subclass, specialization, generalization, disjoint, overlapping), the help of the command line and of the page, the README and the skill. "Not drawn yet" loses the item.

## What is still open

- **The circle or the triangle?** I recommend the circle (above). If someone asks for the triangle, it can come later as an option of the first line.
- **One word or two?** I recommend both, `specialization` and `generalization`, as the same statement: the user writes the word that matches how they think, and the picture is the same. The guide explains the two words once.
- **The defaults:** I recommend `disjoint` and `partial`, the most common case, so `specialization Employee { … }` works with no other word. The other way is to require one of `disjoint` or `overlapping`, which teaches the choice but is one more error for a beginner.
- **A key in a kind:** the textbooks never mark one, but a student number can be a key of its own. I recommend allowing it, with no warning.
- **Union types** (`union Owner { Person; Bank; Company }`): I recommend leaving them for later. They are rarer, and have their own rules (whose key a union has, and total or partial on the other side).

## How it turned out: stage 0, the prototype

Done on 11/12/2026, with the user's go ahead for every stage. The prototype was written straight into `js/db/chen.js` and `js/db/draw-chen.js`, behind the new statement (it acts only when written), with its four models in `.claude/prototypes/isa/`, each going right and going down:

| Model | Going right | Going down |
|---|---|---|
| staff (an attribute, a total specialization, a kind alone) | 714×769, 0 crossings, 1 text on a line | 1320×394, 0 crossings, nothing on anything |
| university (overlapping, two levels) | 689×560, 0 crossings | 879×460, 0 crossings |
| engineering managers (two superclasses) | 528×338, 0 crossings | 515×326, 0 crossings |
| the company, with relationships | 858×646, 0 crossings | 1082×566, 0 crossings |

Each layout takes about 1 ms. The decisions:

- **The subset sign goes near the kind,** 15 pixels before its box, on the last piece of the line. In the middle of the longest piece, it often sat on the trunk the kinds share, where it is not clear which kind it belongs to.
- **Going down reads like the textbooks:** the superclass above, the circle, the kinds in a row. Going right works, but a value of `by=` can sit on the trunk (the staff: "technician"). The default stays `right` (what exists does not change), and the guide says to write `direction=down` for a hierarchy.
- **The circle** is a node of the engine with its lines at the middle of its sides (`onePort`), and the kinds share one trunk from it.

## How it turned out: stage 1 (0.14.0)

Done on 11/12/2026. `specialization` and `generalization` (the same statement), with `disjoint` or `overlapping`, `total` or `partial`, `by=` and the values, and one kind alone as a single line. All the recommendations of "What is still open" were taken: the circle, both words, `disjoint` and `partial` by default, a key allowed in a kind, union types later.

**What changed from the plan:**

- **An entity grows for the lines of its specializations,** as it does for its relationships. Without that, the company going right had two cardinalities on each other.
- **The subset sign is a curve,** not an arc of SVG: the PNG renderer reads only `M`, `L`, `C`, `Q` and `Z`. An arc drew long lines across the PNG.
- **The circle's name in the messages** is the statement's word and a number (`specialization1`), as in "the line specialization1 -- Technician".

**What is in:** the example `staff-kinds`, four cases (`db-isa-staff-down`, `db-isa-university`, `db-isa-lattice`, `db-isa-inside`) and an error case with 18 messages; a section "Kinds of an entity" in the database chapter, with its picture; the reference, the glossary (disjoint, generalization, specialization, subclass and superclass), the help and the skill. The other pictures did not change: the 94 references of before are the same.

## Later

- **Union types** (categories): a circle with `∪`, the lines from the superclasses, and the subset sign on the line to the union.
- **Aggregation:** a relationship, with its entities, used as an entity in another relationship (a box around them).
- **Generalization sets in UML class diagrams:** `{disjoint, complete}` on a group of `--|>` lines.
- **Kinds in the logical model:** today, a logical model draws the tables a specialization becomes (a table for each kind, with a foreign key to the superclass, or one table with a column for the kind). A mark for kinds, as IDEF1X and Barker draw them, can come if someone asks.

## Sources

- GeeksforGeeks, [Generalization, Specialization and Aggregation in ER Model](https://www.geeksforgeeks.org/dbms/generalization-specialization-and-aggregation-in-er-model/): the three ideas, inheritance, and the pictures with the "IS-A" triangle.
- GeeksforGeeks, [Enhanced ER Model](https://www.geeksforgeeks.org/dbms/enhanced-er-model/): superclass and subclass, total or partial, disjoint or overlapping, union types, and the pictures with the circle (`d`, `∪`) and the subset sign.
- Wikipedia, [Enhanced entity–relationship model](https://en.wikipedia.org/wiki/Enhanced_entity%E2%80%93relationship_model): subclasses, specialization defined by an attribute or by the user, multiple inheritance, and the notation of union types.
