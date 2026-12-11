<!-- diagram: uml package -->
# Package diagrams

A package diagram shows how a system is **divided**: the packages (folders of model elements, or modules of code), what is inside each one, and which ones depend on which. Use it to see the big parts of a program, and to keep the dependencies going one way.

## At a glance

<!-- picture: uml/package-glance -->
```wombat
diagram uml package "Shop" frame=on

package shop {
  package sales
  package billing
}
package util
package base
model domain "Domain model"
shop +-- domain

sales ..> billing <<import>>
sales ..> util <<access>>
billing ..> base <<merge>>
```

![The frame pkg Shop: the package shop holds sales and billing; sales imports billing and accesses util, billing merges base, and Domain model hangs from shop by a circle with a cross](../img/uml/package-glance.svg)

## Your first one

<!-- picture: uml/package-first -->
```wombat
diagram uml package "Layers"
package web
package domain
package data
web ..> domain <<import>>
domain ..> data <<import>>
```

![Three folders, web, domain and data, one under the other, joined by dashed arrows «import»](../img/uml/package-first.svg)

- `package web` is a package, drawn as a folder with its name in the middle.
- `web ..> domain <<import>>` says that `web` uses the public elements of `domain`, by their short names.

## Packages with contents

<!-- picture: uml/package-contents -->
```wombat
diagram uml package "Contents"
package sales {
  class Order
  interface Payable
  enum Status { open, paid }
  datatype Money
  primitive Percent
  component Checkout
  artifact jar "sales.jar"
  package reports
}
```

![A package sales with its name on the tab, holding Order, «interface» Payable, the enumeration Status, «dataType» Money, «primitive» Percent, the component Checkout, the artifact sales.jar and the package reports](../img/uml/package-contents.svg)

A package with a block holds what is inside it, and its name moves to the tab. It can hold classes, interfaces, enumerations, data types, primitives, components, artifacts and other packages.

## Models

<!-- picture: uml/package-model -->
```wombat
diagram uml package "Models"
model analysis "Analysis model"
model design "Design model" {
  package core
}
design ..> analysis <<trace>>
```

![Two packages with a small triangle: the model Design model holding core, with a dashed arrow «trace» to the model Analysis model](../img/uml/package-model.svg)

A `model` is a package that describes the whole system from one point of view: it has a small triangle beside its name.

## The dependencies

<!-- picture: uml/package-dependencies -->
```wombat
diagram uml package "Dependencies" direction=right
package app
package lib
package secret
package base
package ext
package tools
app ..> lib <<import>>
app ..> secret <<access>>
base ..> ext <<merge>>
app ..> tools <<use>>
```

![Dashed arrows from app: «import» to lib, «access» to secret, «use» to tools; and from base to ext, «merge»](../img/uml/package-dependencies.svg)

| Written | Means |
|---|---|
| `a ..> b <<import>>` | `a` uses the elements of `b` by their short names, and passes them on (public import) |
| `a ..> b <<access>>` | the same, but private: what imports `a` does not see `b` |
| `a ..> b <<merge>>` | `a` gets everything `b` has, merged into its own elements |
| `a ..> b <<use>>` | `a` needs `b`, in any way |

## Containment

<!-- picture: uml/package-containment -->
```wombat
diagram uml package "Containment"
package shop
package sales
package billing
shop +-- sales
shop +-- billing
```

![The package shop with two lines down to sales and billing, each with a circle with a cross at shop](../img/uml/package-containment.svg)

`+--` draws a member **outside** its owner, joined by a circle with a cross: the same as writing it in the block, when the block would be too crowded.

## A dependency into the package that holds it

<!-- picture: uml/package-inside -->
```wombat
diagram uml package "From inside"
package sales {
  class Order
}
package rules
Order ..> rules <<use>>
Order ..> sales <<use>>
```

![The package sales holding Order; from Order, a dashed arrow «use» goes out to rules, and one goes to the border of sales, from inside](../img/uml/package-inside.svg)

A line to a package with contents stops at its border. A dependency from an element to the package that holds it is drawn to the border, from inside.

## Notes, styles and hints

<!-- picture: uml/package-hints -->
```wombat
diagram uml package "Hints"
style core fill=#eafaf1 stroke=#27ae60
package app
package core style=core
package db
package log
app ..> core <<import>>
app ..> log <<use>>
core ..> db <<import>>
rank same db log
place log right of db
align app core db
note "No package imports app." on app
```

![app, a green core and db in a straight column; log beside db on the same row; a note tied to app](../img/uml/package-hints.svg)

## Everything on one table

| Written | What it is |
|---|---|
| `package p` | an empty package: a folder with the name in the middle |
| `package p { … }` | a package with contents; the name on the tab |
| `model m "Name"` | a model: a package with a small triangle |
| `a ..> b <<import>>`, `<<access>>`, `<<merge>>`, `<<use>>` | the dependencies |
| `a +-- b` | containment, drawn outside |
| `class`, `interface`, `enum`, `datatype`, `primitive`, `component`, `artifact` | what a package can hold |

## What Wombat checks

<!-- expect: error: packages are joined by dependencies -->
```wombat
diagram uml package
package a
package b
a -- b
```

```text
error: packages are joined by dependencies (..> with <<import>>, <<access>>, <<merge>>) and by containment (+--), not by associations.
```

<!-- expect: error: «import» goes from a package -->
```wombat
diagram uml package
class X
package a
X ..> a <<import>>
```

```text
error: «import» goes from a package (that imports) to a package or an element, and X is a class.
```

And also: `<<merge>>` joins two packages, and an element is in its package's block or joined to it with `+--`, not both.

Next: [component diagrams](component.md).
