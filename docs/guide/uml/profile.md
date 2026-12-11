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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VZC9bsMwDIR3PcUhezIUyGI4XoIOnhqgT6BajCJUf6XowQj87oV_AkQLAX68Iw80TlvWAWPwyJzuzhMON-LiilAc6KDUC79RPBVQhJiSTJnwGcXJtFJA9I8nNPgWdtEqYK7Fvan7a_JjiLs56lB5AU_RygMN-ihkiXHBx_m8rw0kevC6FFyXWpEbp0wsk8Ir3_HYbTo0eDL9jY7JLGt6s87eHHuois4q6-FXW0J5pLwG3i59sSFG225nuk7NalWcTl31tbbVOftF8A8&name=uml-profile-glance)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYlBCoAgFAX3_xQP916hTUdo4VrtFYKmqC0iunsEthmYmTXYvdqEM0WUmrcQCWXolPxm6HAL0Dorc78KsfhKHgIkduujbQ3zR8FY0Hoa6ZEX&name=uml-profile-first)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=Rc2xCsJAEATQ_r5iSJ9GSBOIhdrYCfoDq27Og727sLdXBMm_i5FgOY8Z5hnIK0XUKJg0j0EYzY18adwWT2SEtwOKsXK2eWIcs9SYVgUSRUaPq2lIfhXh5O2FHudk7FkxYNd1v3IVobt8B4echSlhwEhS2AGLAyIbPYRKwUXzxGqzw_bXtvu_Lu4D&name=uml-profile-tags)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NYwxCoAwEAT7e8Vinw9YCOIPxA8cySnBBOMlKUT8u4jaTDED4zwvyhE1BiTdZh8EzSh79SquoV_11fmCk4BcRGUrRxJMynYVR0CUwjZwzhgeEv4GY7rXocWp3_eii24&name=uml-profile-required)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY6xCoMwGIT3_ymO7PoE4Yfi2s2hc6p_NZCYkKSDiO9ejLZ0Obj7uONGa6ZkPN7eIabwsk6gbjG6VdHXP-SJjYBcJEkoaxT0QxJZCPBSzOBMzugOJVwITcNXtJMPozjkOUSofg5R1bmzdg-TXaD1WWP-gc6k8p_vVAfalushrc3xkpk-&name=uml-profile-apply)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PY1NCsIwEIX3OcXDdXuBLgSt7hSk2gOEdJRA88NkIoTSu0uL7eYx72P43mD1h7VDdiMih7cdCYdXiZQOauv34KlgUkASYgpSIuHB1tCwUiAuBQ1OLmQvKzKZmbwpaND-TwXMCnAk2ow6JbRLKmyuuj7uaNCi151dGdk6K_ZLaMnL8kM-u12OCde-q9A_LxXO3Q2zmtUP&name=uml-profile-types)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VZC9TgQxDIT7PMVoqQ8J-qWhgRpx1NbeZC8isVeJ0emEeHd0PznYxpJnvhlL3iWZqxR8lYylWkyZGF6SehsQqxSOpqH5MRPKA2LKebyjRIkPofPvr_gOQHNWmh8X4m2qpOKcG5WHtfuRdjN95Ra6TFlaw_NprhUriynVA3rxZvN0A69tZ-lG_oQq-okmhRfwn7dkmfi3o6Z577B4bZScZu2HLpKaE8OWtSVTPJ5Y37P_636A9UD4BQ&name=uml-profile-hints)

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

Next: the [behavior diagrams](README.md): use cases, activities and state machines.
