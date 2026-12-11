<!-- diagram: uml profile -->
# Profile diagrams

A profile adds a team's **own words** to UML. A **stereotype** is a new kind of an element of UML (a **metaclass**: Class, Property, Component…), with values of its own (its **tagged values**). A model then **applies** the profile, and its elements carry the stereotypes: `class Order <<Entity>>`. Use it when your team says "entity", "service" or "screen", and wants UML to say it too.

## At a glance

<!-- picture: uml/profile-glance -->
```wombat
diagram uml profile "Persistence"

profile Persistence {
  stereotype Entity {
    table : String
  }
  stereotype Id
  stereotype Column {
    name : String
    length : Integer = 255
  }
  metaclass Class
  metaclass Property
  Entity --> Class : {required}
  Id --> Property
  Column --> Property
}
package shop {
  class Order <<Entity>>
}
shop ..> Persistence <<apply>>
```

![The profile Persistence holds the stereotypes Entity, Id and Column; Entity extends the metaclass Class, marked {required}, and Id and Column extend Property, each with a line ending in a filled triangle. The package shop, whose class Order is an «Entity», applies the profile with a dashed arrow «apply»](../img/uml/profile-glance.svg)

## Your first one

<!-- picture: uml/profile-first -->
```wombat
diagram uml profile "Web"
profile Web {
  stereotype Screen
  metaclass Class
  Screen --> Class
}
```

![The profile Web holding the stereotype Screen with a line ending in a filled triangle to the metaclass Class](../img/uml/profile-first.svg)

- `profile Web { … }` is a package with «profile».
- `stereotype Screen` is a class with «stereotype»: a new kind of element.
- `metaclass Class` is the element of UML it extends, with «metaclass».
- `Screen --> Class` is an **extension**: a solid line with a **filled** triangle at the metaclass. Every class may now be a `<<Screen>>`.

## Tagged values

<!-- picture: uml/profile-tags -->
```wombat
diagram uml profile "Tags"
profile Data {
  stereotype Column {
    name : String
    length : Integer = 255
    nullable : Boolean = false
  }
  metaclass Property
  Column --> Property
}
```

![The stereotype Column with three tagged values, name, length = 255 and nullable = false, extending the metaclass Property](../img/uml/profile-tags.svg)

The block of a stereotype holds its **tagged values**, written as attributes: each element with `<<Column>>` gets a name, a length and a nullable.

## Required extensions

<!-- picture: uml/profile-required -->
```wombat
diagram uml profile "Required"
profile Audit {
  stereotype Tracked
  metaclass Class
  Tracked --> Class : {required}
}
```

![The stereotype Tracked extending the metaclass Class, with {required} on the line](../img/uml/profile-required.svg)

`: {required}` on the extension says every element of that metaclass must have the stereotype: in a model with this profile, every class is `<<Tracked>>`.

## Applying a profile

<!-- picture: uml/profile-apply -->
```wombat
diagram uml profile "Apply"
profile Web {
  stereotype Screen
  metaclass Class
  Screen --> Class
}
model shop "Shop" {
  class Login <<Screen>>
  class Cart <<Screen>>
}
shop ..> Web <<apply>>
```

![The model Shop holding the classes Login and Cart, both «Screen», with a dashed arrow «apply» to the profile Web](../img/uml/profile-apply.svg)

A package or a model uses a profile with `..>` and `<<apply>>`. Its elements carry the stereotypes as keywords.

## What else a profile holds

<!-- picture: uml/profile-types -->
```wombat
diagram uml profile "Types"
profile Money {
  stereotype Priced {
    price : Amount
    currency : Currency
  }
  metaclass Class
  Priced --> Class
  datatype Amount
  primitive Cents
  enum Currency { EUR, USD, BRL }
}
```

![The profile Money holding the stereotype Priced, which extends Class, and the types its tagged values use: the data type Amount, the primitive Cents and the enumeration Currency](../img/uml/profile-types.svg)

The types of the tagged values can be declared in the profile: `datatype`, `primitive` and `enum`.

## Notes, styles and hints

<!-- picture: uml/profile-hints -->
```wombat
diagram uml profile "Hints" frame=on
style new fill=#eafaf1
profile UI {
  stereotype Screen style=new
  stereotype Widget style=new
  metaclass Class
  metaclass Component
  Screen --> Class
  Widget --> Component
}
rank same Class Component
place Component right of Class
align Screen Class
note "Version 2 of the profile." on Screen
```

![The UML frame around the profile UI: two green stereotypes, Screen above Class and Widget above Component, and a note tied to Screen](../img/uml/profile-hints.svg)

A line to a group is laid out to the first box declared inside it: declare the boxes at the top of the group first (here the stereotypes), or a text on the line may fall inside the group.

## Everything on one table

| Written | What it is |
|---|---|
| `profile P { … }` | a profile |
| `stereotype S { tag : Type = x }` | a stereotype and its tagged values |
| `metaclass Class` | an element of UML that stereotypes extend |
| `S --> Class`, `S --> Class : {required}` | an extension; required |
| `package p { class A <<S>> }`, `model m { … }` | a model that uses the stereotypes |
| `p ..> P <<apply>>` | the package applies the profile |
| `class`, `datatype`, `primitive`, `enum` | the types of the tagged values |

## What Wombat checks

<!-- expect: error: an extension goes from the stereotype to the metaclass -->
```wombat
diagram uml profile
profile P {
  stereotype S
  metaclass Class
  Class --> S
}
```

```text
error: an extension goes from the stereotype to the metaclass, with an arrow: S --> Class
```

<!-- expect: error: «apply» goes from a package to the profile it uses -->
```wombat
diagram uml profile
profile P
package shop
P ..> shop <<apply>>
```

```text
error: «apply» goes from a package to the profile it uses: P ..> Persistence <<apply>>
```

And also: a metaclass is extended by stereotypes only, with no multiplicity.

Next: the [behavior diagrams](../05-uml-behavior.md): use cases, activities and state machines.
