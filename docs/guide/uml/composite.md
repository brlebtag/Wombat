<!-- diagram: uml composite -->
# Composite structure diagrams

A composite structure diagram shows **what is inside** a class or a component while it works: its **parts**, the **connectors** between them, and the **ports** through which it talks to the outside. It also shows **collaborations**: a few roles that work together for one purpose, as in a design pattern.

## At a glance

<!-- picture: uml/composite-glance -->
```wombat
diagram uml composite "A car"

class Car {
  port ignition : Key
  part engine : Engine
  part gearbox : Gearbox
  part wheels : Wheel [4]
  engine -- gearbox : shaft
  gearbox -- wheels : axle
}
class Driver
Driver --> Car.ignition
Car.ignition --> engine <<delegate>>

collaboration Observer {
  role subject : Subject
  role watcher : Observer [*]
  subject -- watcher : notifies
}
```

![The class Car holds three parts, engine, gearbox and four wheels, joined by the connectors shaft and axle; the driver comes in through the port ignition, which delegates to the engine. Beside it, the collaboration Observer, a dashed ellipse, with its roles subject and watcher](../img/uml/composite-glance.svg)

## Your first one

<!-- picture: uml/composite-first -->
```wombat
diagram uml composite "A lamp"
class Lamp {
  part bulb : Bulb
  part switch : Switch
  switch -- bulb : wire
}
```

![The class Lamp holds two parts, switch : Switch and bulb : Bulb, joined by the connector wire](../img/uml/composite-first.svg)

- In this diagram, the block of a class holds its **parts** and the lines between them. (Its attributes and operations go in a [class diagram](class.md).)
- `part bulb : Bulb` is a part: a box with its name and type, **not underlined**. It is not one object, but the role an object plays inside the lamp.
- `switch -- bulb : wire` is a **connector**: how two parts are joined inside this lamp.

## Multiplicity of a part

<!-- picture: uml/composite-multiplicity -->
```wombat
diagram uml composite "A bike"
class Bike {
  part frame : Frame
  part wheels : Wheel [2]
  frame -- wheels
}
```

![The class Bike holds frame : Frame and wheels : Wheel with 2 in its corner](../img/uml/composite-multiplicity.svg)

How many objects play a part goes after it, in brackets: `[2]`, `[0..1]`, `[*]`.

## Ports and delegation

<!-- picture: uml/composite-ports -->
```wombat
diagram uml composite "Ports"
class Driver
class Car {
  port ignition : Key
  part engine : Engine
}
Driver --> Car.ignition
Car.ignition --> engine <<delegate>>
```

![The class Car with a port ignition on its border; the arrow from Driver meets the port, and a «delegate» arrow goes from the port to the part engine](../img/uml/composite-ports.svg)

`port ignition : Key` is a square on the border. A line from outside goes to the port, and the port **delegates** to the part that does the work. The two lines meet at the same square.

## Components inside

<!-- picture: uml/composite-component -->
```wombat
diagram uml composite "A service"
interface IAudit
component Shop {
  provides IOrders
  requires IPayments
  port api : REST
  part web : WebApp
  part store : OrderStore
  web -- store
}
Shop.api --> web <<delegate>>
Shop ..> IAudit <<use>>
```

![The component Shop with a ball IOrders and a cup IPayments, and a port api; inside, the parts web and store joined by a connector; the port delegates to web. Shop uses the interface IAudit, drawn as a box, with a dashed arrow «use»](../img/uml/composite-component.svg)

A component has parts too, and its block also takes `provides`, `requires` and `port`, as in a [component diagram](component.md).

## Collaborations

<!-- picture: uml/composite-collaboration -->
```wombat
diagram uml composite "A pattern"
collaboration Observer {
  role subject : Subject
  role watcher : Observer [*]
  subject -- watcher : notifies
}
```

![A dashed ellipse named Observer, holding the roles subject : Subject and watcher : Observer with * , joined by notifies](../img/uml/composite-collaboration.svg)

A **collaboration** is a dashed ellipse with its **roles**: the parts that work together for one purpose. `role watcher : Observer [*]`: any number of watchers.

## Notes, styles and hints

<!-- picture: uml/composite-hints -->
```wombat
diagram uml composite "Hints" frame=on
style hot fill=#fde2e1
class Pump {
  part motor : Motor style=hot
  part valve : Valve
  part sensor : Sensor
  motor -- valve
  motor -- sensor
}
rank same valve sensor
place sensor right of valve
align motor valve
note "Runs at 3000 rpm." on motor
```

![The UML frame around Pump, whose part motor is light red, with valve right under it and sensor beside valve; a note tied to motor](../img/uml/composite-hints.svg)

## Everything on one table

| Written | What it is |
|---|---|
| `class C { part p : T }` | a part |
| `part p : T [4]` | a part with a multiplicity |
| `p -- q : name` | a connector between parts |
| `port x : T`, `A --> C.x`, `C.x --> p <<delegate>>` | a port, a line to it, a delegation |
| `component C { provides I; requires J; part p : T }` | a component with parts |
| `interface I` | an interface beside them |
| `collaboration C { role r : T }` | a collaboration and its roles |

## What Wombat checks

<!-- expect: error: a part is inside a class or a component -->
```wombat
diagram uml composite
part engine : Engine
```

```text
error: a part is inside a class or a component: class Car { part engine : Engine }
```

<!-- expect: error: a part cannot be inside the collaboration C -->
```wombat
diagram uml composite
collaboration C {
  part x : X
}
```

```text
error: a part cannot be inside the collaboration C: a collaboration holds its roles (role subject : Subject).
```

And also: a multiplicity is well formed.

Next: [profile diagrams](profile.md).
