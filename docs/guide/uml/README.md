# UML

UML (the Unified Modeling Language) is the common language of software diagrams. Wombat draws it strictly: the shapes, the lines and the heads are those of UML 2.5, as [uml-diagrams.org](https://www.uml-diagrams.org/) shows them. When you write something UML does not allow, you get an error that says what to write instead.

The first line says which diagram: `diagram uml class`, `diagram uml sequence`… There are fourteen, in three families.

## What a system is made of: structure

| Diagram | Shows | First line |
|---|---|---|
| [Class](class.md) | classes, interfaces, enumerations, and how they relate | `diagram uml class` |
| [Object](object.md) | objects and their links, at one moment | `diagram uml object` |
| [Package](package.md) | packages and their dependencies | `diagram uml package` |
| [Component](component.md) | components and the interfaces they provide and require | `diagram uml component` |
| [Deployment](deployment.md) | machines, devices and the files deployed on them | `diagram uml deployment` |
| [Composite structure](composite.md) | the parts inside a class while it works | `diagram uml composite` |
| [Profile](profile.md) | new kinds of elements: stereotypes | `diagram uml profile` |

## What a system does: behavior

| Diagram | Shows | First line |
|---|---|---|
| [Use case](../05-uml-behavior.md#use-case-diagrams) | who uses the system, and for what | `diagram uml usecase` |
| [Activity](../05-uml-behavior.md#activity-diagrams) | the steps of a task, with choices and parallel work | `diagram uml activity` |
| [State machine](../05-uml-behavior.md#state-machine-diagrams) | the states of a thing, and what moves it from one to another | `diagram uml state` |

## Who talks to whom: interactions

| Diagram | Shows | First line |
|---|---|---|
| [Sequence](../06-uml-interactions.md#sequence-diagrams) | the messages between parts, in time order | `diagram uml sequence` |
| [Communication](../06-uml-interactions.md#communication-diagrams) | the same messages, numbered, on the links between objects | `diagram uml communication` |
| [Interaction overview](../06-uml-interactions.md#interaction-overview-diagrams) | an activity whose steps are interactions | `diagram uml overview` |
| [Timing](../06-uml-interactions.md#timing-diagrams) | how states change along a time scale | `diagram uml timing` |

An old diagram in PlantUML moves over with one command: [from PlantUML](from-plantuml.md).

## The same in every UML diagram

<!-- picture: uml/common -->
```wombat
diagram uml class "Shop" frame=on
class Order <<entity>>
class Customer
Customer -- Order : places >
note "One customer, many orders." on Order
```

![The UML frame "class Shop" around two classes, Customer and Order, with «entity» above Order's name, the association places, and a note tied to Order](../img/uml/common.svg)

- **Every name is declared.** `class Order`, `actor Customer`, `node db`: a line can only join names declared somewhere in the file (before or after the line). A name that is not declared is an error, with "Did you mean…?".
- **`<<keyword>>`** (or `«keyword»`) after a name or a line adds a **stereotype**: `class Order <<entity>>`, `A ..> B <<use>>`.
- **`frame=on`** on the first line draws the UML frame around the diagram, with its kind and name in the tab at the top left.
- **The rest is as in free diagrams:** [notes](../free/groups-notes-styles.md#notes), [styles](../free/groups-notes-styles.md#styles), `direction=` and the [layout hints](../free/layout.md#hints) (`rank same`, `place`, `align`, `weight=`). The sequence and timing diagrams lay themselves out on a time line, so they take no hints.

Each page has the same order: what the diagram is for, an example at a glance, your first one, one section per feature with its picture, everything on one table, and what Wombat checks.
