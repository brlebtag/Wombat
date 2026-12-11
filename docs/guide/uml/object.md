<!-- diagram: uml object -->
# Object diagrams

An object diagram is a **snapshot**: the objects that exist at one moment, the values they hold, and the links between them. A class diagram says "a customer places orders"; an object diagram says "Alice placed order 1, which has two lines". Use it to explain a class diagram with a real example, or to show the data of a test.

## At a glance

<!-- picture: uml/object-glance -->
```wombat
diagram uml object "One order"

object alice : Customer { email = "alice@example.org" }
object order1 : Order {
  total = 30.00
  status = paid
}
object : OrderLine { quantity = 2 }

alice -- order1 : places >
order1 *-- :OrderLine
```

![Three objects: alice : Customer, linked by places to order1 : Order, which owns an :OrderLine (a filled diamond); each shows the values of its attributes](../img/uml/object-glance.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RY7NCsIwEITv-xRDjkKk6q1QEbwKfYa1XUokaWp-QCl9d2mt9TbM8M1Ma7gL7JCdhb8_pElQdS_woZWgiFaPrWkEJa45Ju8kYIQ4NhYV1JJd5MVusLL3oVOYftxSc0CJehYYCUg-8cydin1REBATpxxRYWDT0kauyM30ghHPzH0y6Y0KR0xE3z9a_wcGy41EnGl1dlqj3CroAw&name=uml-object-glance)

## Your first one

<!-- picture: uml/object-first -->
```wombat
diagram uml object "A loan"
object book : Book { title = "Dune" }
object ana : Member
ana -- book : borrows >
```

![Two objects, ana : Member and book : Book with title = "Dune", joined by the link borrows](../img/uml/object-first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYtBCoAgFAX3nuLh3gsIBUXbDvGtT1jqB1NaRHePIFfDwMzqacsUUWOAuJ2XAj0gCCWtfnciByzGDzeKL4HRQU81scbTKkoEi5mj46w-MaadTnKW60SvXg&name=uml-object-first)

- `object book : Book` is an object named `book`, of the class `Book`. Its name and class are **underlined**: that is how UML tells an object from a class.
- The block holds its **values**: `title = "Dune"`, one per line, or several on one line separated by `;`.
- `ana -- book` is a **link**: one instance of an association of the class diagram.

## Objects without a name

<!-- picture: uml/object-anonymous -->
```wombat
diagram uml object "Anonymous"
object cart : Cart
object : Product { name = "Pen" }
object ink : Product { name = "Ink" }
cart -- :Product
cart -- ink
```

![The object cart : Cart linked to an object :Product, Pen, and to ink : Product](../img/uml/object-anonymous.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bcyxCoAgFEbhvaf4ce8FhIZoavMVbiZh5hVMh4jePQptaj18nNnSEskj-w1hWo1OED0HPnzIu2hK0hQTJAaKqSYJFcOcdcIJJm_QQSjDAlcVlt2vGtk96n22LWQRX7Dsmhs&name=uml-object-anonymous)

`object : Product` is an object of the class Product whose name does not matter. A line names it `:Product`. Two objects without a name of the same class would be the same `:Product` to a line, so Wombat asks to name one of them.

## Links

<!-- picture: uml/object-links -->
```wombat
diagram uml object "Links"
object shop : Shop
object o1 : Order
object o2 : Order
object line1 : OrderLine
shop -- "+orders" o1
shop -- o2
o1 *-- line1
```

![shop : Shop linked to two orders, the first link with the role +orders at o1; o1 owns line1 : OrderLine with a filled diamond](../img/uml/object-links.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=Xcw9DoAgFAPgnVM0jBoGGDmDiYMnUCGKCo-A3t_4x-DYL22N66fUexx-Aw2LHXfwxoU1c_bGPFOERjdT_IgkNNpkbCqi_rK5YEutccGy-0gI8JouyxwkC5JiJFEJ8QzZCQ&name=uml-object-links)

A link takes the lines of the class diagram: `--`, `-->`, `*--`, `o--`, and a name after ` : `. Its ends take a **role** (`"+orders"`), but no multiplicity: at one moment, there is exactly one object at each end.

## Classes and packages

<!-- picture: uml/object-classes -->
```wombat
diagram uml object "Instance of"
class Order
package today {
  object o1 : Order
}
o1 ..> Order <<instanceOf>>
```

![A package today holding the object o1 : Order, with a dashed arrow «instanceOf» to the class Order](../img/uml/object-classes.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYw7CoAwEAX7PcXDAwTSiqS38gxrPuInriSxEPHuFsZyYGbczFPiiDNukHHxtqDp91x4tx4SGrIb54whOZ_oYLvy5FHE8YWb8Cei0VbnIdFQynyIrpvrbQjG0As&name=uml-object-classes)

A class can stand beside its objects, joined by `..>` with `<<instanceOf>>`, and a `package` can group objects.

## Notes, styles and hints

<!-- picture: uml/object-hints -->
```wombat
diagram uml object "Hints" frame=on
style now fill=#e8f4ff
object a : Node style=now
object b : Node
object c : Node
a -- b
a -- c
rank same b c
place c right of b
align a b
note "The current node." on a
```

![The UML frame around three objects: a : Node, light blue, with b right under it and c beside b, and a note tied to a](../img/uml/object-hints.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYqxDsIwDAX3fMVTmMvEgJC6MzHxA47rtIHERmmqir9HQDudTndDorFSwVIyLDyEG_w1aZs9YqUivamb2zsL1FbElHN_kHM8xei2nXDBzQbBb-vV1r2ErezOuxO6DuEPdpX0iZmKIIDdKxMLGDWNU4PF75fTqCAEp9YE_j4JeKlVtEFtkKOHKch9AA&name=uml-object-hints)

## Everything on one table

| Written | What it is |
|---|---|
| `object name : Class` | an object |
| `object : Class` | an object without a name; lines call it `:Class` |
| `{ attribute = value }` | its values |
| `a -- b : name >`, `a --> b`, `a *-- b`, `a o-- b` | links |
| `a -- "+role" b` | a role at an end |
| `class C`, `package p { … }` | classes and packages beside the objects |

## What Wombat checks

<!-- expect: error: "1": a link between objects has no multiplicity. -->
```wombat
diagram uml object
object a : A
object b : B
a "1" -- b
```

```text
error: "1": a link between objects has no multiplicity. Write the role only, or nothing.
```

<!-- expect: error: objects have no generalization -->
```wombat
diagram uml object
object a : A
object b : B
a --|> b
```

```text
error: objects have no generalization: generalize their classes, in a class diagram.
```

Next: [package diagrams](package.md).
