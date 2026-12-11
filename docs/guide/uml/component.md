<!-- diagram: uml component -->
# Component diagrams

A component diagram shows the **replaceable parts** of a system (services, libraries, modules) and how they plug into each other: each component **provides** some interfaces and **requires** others. Use it for the architecture of a program: which part offers what, and which part needs it.

## At a glance

<!-- picture: uml/component-glance -->
```wombat
diagram uml component "Shop"

component Web {
  port http : HTTP
  requires IOrders
}
component Orders <<service>> {
  provides IOrders
  requires IPayments
}
component Bank { provides IPayments }

Web -- Orders : IOrders
Orders -- Bank : IPayments
```

![Three components one under the other: Web with a port, Orders, Bank; each pair joined by a ball and socket, IOrders and IPayments](../img/uml/component-glance.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY67CsJAEEX7-YpL-v2BEFJYaWXAgPWaDGbRfTi7CUjIv4vE6Noe5pw7vdFX0RajvaPzNnjHLqE4DT4URD9y5gtmAoKXhCGlgBL7tm0IEH6MRjjicJSeJdKSeStCVUWWyXRc12tG_GT6zMkzjX5aduk_tNPuhjkTtyssRO_vlNrGym_1A5Ra9TJrvwA&name=uml-component-glance)

## Your first one

<!-- picture: uml/component-first -->
```wombat
diagram uml component "Login"
component App
component Auth
App ..> Auth <<use>>
```

![Two boxes with the component icon at the top right, App and Auth, joined by a dashed arrow «use»](../img/uml/component-first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFUozc1RSM7PLcjPS80rUVDyyU_PzFPiQog4FhQg80pLMrgcCwoU9PTswBwFG5vS4lQ7Oy4A&name=uml-component-first)

`component App` is a box with the component icon (a box with two small tabs) at its top right corner. `..>` is a dependency.

## Provided and required interfaces

<!-- picture: uml/component-interfaces -->
```wombat
diagram uml component "Interfaces"
component Orders {
  provides IOrders
  provides IReports
  requires IPayments
}
```

![The component Orders with two balls on short lines, IOrders and IReports, and a cup on a short line, IPayments](../img/uml/component-interfaces.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VchNCoAgEAbQvacYuo2rohsMOoWQP32jQUR3D2kRveXzgVdwpBY3cjmWnCRVGmyqgoWd6GC-HuEFSpchKshH8KJk3_zVLCWj9oPsLaDfxGeUVNXc5gE&name=uml-component-interfaces)

- `provides IOrders`: an interface the component **offers**, drawn as a **ball** on a short line ("lollipop").
- `requires IPayments`: an interface it **needs**, drawn as a **cup** (a socket).

Several interfaces go on one line, separated by commas: `provides IOrders, IReports`.

## Assemblies: plugging one into another

<!-- picture: uml/component-assembly -->
```wombat
diagram uml component "Assembly"
component Web { requires IOrders }
component Orders { provides IOrders }
Web -- Orders : IOrders
```

![Web above Orders; between them, the ball of Orders fits into the cup of Web, with the name IOrders](../img/uml/component-assembly.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFUozc1RSM7PLcjPS80rUVByLC5OzU3KqVTiQgiGpyYpVCsUpRaWZhalFit4-helpBYVK9QiKYEKVSsUFOWXZaagqAJp19WFKbGCyXABAA&name=uml-component-assembly)

An **assembly** joins a component that requires an interface to one that provides it: `Web -- Orders : IOrders` draws the ball inside the cup. The interface after ` : ` must be required by one end and provided by the other. If it is not, the line is a plain association with that name, and when one end requires or provides that interface, Wombat warns (see [What Wombat checks](#what-wombat-checks)).

## The interface as a box

<!-- picture: uml/component-interface-box -->
```wombat
diagram uml component "Interface boxes"
interface IOrders { + place(cart : Cart) : Order }
component Orders
component Web
Orders ..|> IOrders
Web ..> IOrders <<use>>
```

![The interface IOrders as a box with its operation place; Orders realizes it with a dashed triangle, and Web uses it with a dashed arrow «use»](../img/uml/component-interface-box.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TYzLCoMwEEX38xUXVy1CPkAkm65cuXQ9iVMRTCKTCIW2_17ow7q853LOOPOkHLCFBT6FNUWJBVUXi-iVvcClm-SK5h10vY6iGXfUWBf2cvKsBQ0urOWMBu8fT_rnPsYBDOLomzHmYX9NGsTBmH2jbbcs1tIL&name=uml-component-interface-box)

When the operations of an interface matter, draw it as a box: `interface IOrders { … }`. A component realizes it with `..|>`, and uses it with `..>` and `<<use>>`.

## Ports

<!-- picture: uml/component-ports -->
```wombat
diagram uml component "Ports"
component Browser
component Web {
  port http : HTTP
}
Browser --> Web.http
```

![The component Web with a small square on its border, http : HTTP; an arrow from Browser reaches that square](../img/uml/component-ports.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFUozc1RSM7PLcjPS80rUVAKyC8qKVbiQog4FeWXF6cWIYmEpyYpVHMpKBTkF5UoZJSUFChYKXiEhARw1XJBFSvo6tqBlOmBZLkA&name=uml-component-ports)

`port http : HTTP` is a **port**: a small square on the border, a door through which the component talks. A line reaches a port with `Web.http`.

## Parts and delegation

<!-- picture: uml/component-delegation -->
```wombat
diagram uml component "Delegation"
component Browser
component Web {
  port http : HTTP
  component Search
  component : Cache
}
Browser --> Web.http
Web.http --> Search <<delegate>>
```

![The component Web holds Search and an unnamed :Cache; the arrow from Browser meets the port http on its border, and a «delegate» arrow goes from the port down to Search](../img/uml/component-delegation.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFUozc1RSM7PLcjPS80rUVBySc1JTU8syczPU-JCCDsV5ZcXpxYhiYSnJilUcykoFOQXlShklJQUKFgpeISEBHApIJkWnJpYlJyBImSl4JyYnJHKVcsFNVNBV9cOZJoeyBAuGAMsCtGuYGOTAnFUqp0dFwA&name=uml-component-delegation)

- A component with components in its block holds them, as its **parts**. A part without a name is `component : Cache`, drawn `:Cache`.
- **Delegation** passes what comes in at a port to the part that does the work: `Web.http --> Search <<delegate>>`.

## Classes, artifacts, packages and more

<!-- picture: uml/component-others -->
```wombat
diagram uml component "Around a component"
package shop {
  component Orders {
    class OrderService
  }
}
artifact jar "orders.jar"
datatype Money
enum Status { open, paid }
jar ..> Orders <<manifest>>
Orders ..> Money <<use>>
Orders ..> Status <<use>>
```

![The package shop holds the component Orders, which holds the class OrderService; the artifact orders.jar manifests Orders; Orders uses the data type Money and the enumeration Status](../img/uml/component-others.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY1JCoNAEEX3dYqP6-AJRMgBQhaeoOguTRt7oIeAiHcPGiXJ9r0_aMNDZItiJyhvg3fiMqpr9MVp8JdVFFg9eRCkhw9YCD_5e9QS0w4BNXFKH9RJfBklBKy0EsdselYZI0dUfu_UI8eKNGfOcxDcvJOZxBWLLnMuCQt8EHdBYKOx0lat6_Z8bBrLzvSSctvSwTa976BpSpJ_caye5g0&name=uml-component-others)

A component diagram can also show the classes that realize a component (in its block), the artifact that is its file (`<<manifest>>`), the packages around it, and the data types and enumerations it uses.

## Notes, styles and hints

<!-- picture: uml/component-hints -->
```wombat
diagram uml component "Hints" frame=on
style ext fill=#f4f4f4 stroke=#999
component Shop
component Stock
component Mail style=ext
component Bank style=ext
Shop ..> Stock <<use>>
Shop ..> Mail <<use>>
Shop ..> Bank <<use>>
rank same Mail Bank
place Stock left of Mail
align Shop Bank
note "Outside services are grey." on Mail
```

![The UML frame around Shop, with Stock, Mail and Bank on the row below; Mail and Bank grey, Bank right under Shop; a note tied to Mail](../img/uml/component-hints.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=ZY69CoMwEMd3n-LQ3amLoA6dupQOfYJDLzaY5CQ5i759MWkxUG76f_24UePk0cJqDQxsF3bkBMqbdhJKUB4tdeyKILshoE1AaWO6Sl2OgyCeZ-qqpmmKc_188ZJL4WHO9B21gQjsaJMsuKKbs-DAQF33CQBtuwbq-9OOnD83Qn6uj0S0lMpHViwGB_oyDSkBVjEt0OjJxedT0bEQlI9Vgh4JAvm3HigAeoLJ016XwC4tPw&name=uml-component-hints)

## Everything on one table

| Written | What it is |
|---|---|
| `component C` | a component |
| `component C { provides I }`, `{ requires I }` | a ball, a cup |
| `A -- B : I` | an assembly: A requires I, B provides it |
| `interface I { … }`, `C ..\|> I`, `C ..> I <<use>>` | the interface as a box |
| `component C { port p : T }`, `X --> C.p` | a port, and a line to it |
| `component C { component P }`, `component : P` | parts, named or not |
| `C.p --> P <<delegate>>` | a delegation |
| `class`, `artifact jar "orders.jar"`, `package`, `datatype`, `enum` | other elements around components |

## What Wombat checks

<!-- expect: warning: Shop requires IStock, and Stock does not provide it -->
```wombat
diagram uml component
component Shop {
  requires IStock
}
component Stock
Shop -- Stock : IStock
```

```text
warning: Shop requires IStock, and Stock does not provide it: the line is drawn as a plain association. Add provides IStock to Stock, for a ball in a cup.
```

When the other end provides a name that is close (`IStocks`), the warning names it: "Stock provides IStocks: write the same name on both."

<!-- expect: error: "provides" goes inside a component -->
```wombat
diagram uml component
component Web
provides IOrders
```

```text
error: "provides" goes inside a component: component Web { provides IOrders }
```

And also: `provides`, `requires` and `port` name their interface (`provides IOrders`, with no ` : `), and a line to a port names a port of that component.

Next: [deployment diagrams](deployment.md).
