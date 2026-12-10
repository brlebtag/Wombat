<p align="center"><img src="docs/logo.svg" width="140" alt="Wombat logo: a wombat face on a dark seal, with a small orange diagram of two boxes joined by an arrow"></p>

# Wombat
Diagrams with code, laid out for you

Wombat is a language for diagrams. You declare the parts and how they connect, one line at a time; Wombat picks the shapes, places everything and draws the lines, with the best layout it can find. It is a sibling of [Weasel](https://github.com/brlebtag/Weasel) (drawing with code) and [Ferret](https://github.com/brlebtag/Ferret) (music with code).

```
diagram uml class "Shop"

abstract class Party {
  + name : String
}
class Customer {
  + email : String [0..1]
}
class Order {
  + total() : Money {query}
}
class OrderLine

Customer --|> Party
Customer "1" -- "0..* +orders" Order : places >
Order "1" *-- "1..*" OrderLine
```

- **Sub-languages:** `diagram free` for any diagram, with any shape and any line; `diagram uml class` (or `usecase`, `sequence`, `activity`, `state`, `component`, `deployment`…) for strict UML, following [uml-diagrams.org](https://www.uml-diagrams.org/). In UML, breaking a rule is an error that says how to fix it.
- **Automatic layout:** no coordinates. Hints like `direction=right` or `rank same Order Invoice`, when you want them.
- **The same picture everywhere:** a web page that opens with no installs, and a command line, give the same SVG and PNG, byte for byte.
- **Checks for Claude:** `--check`, `--info`, `--at` and `--diff` let Claude check a diagram before a person looks at it.

**Status:** a proposal; nothing is built yet. Read [the proposal](docs/plans/proposal.md) and [the UML sub-language](docs/plans/uml-language.md).

## License

[MIT](LICENSE). The logo was drawn in Weasel: [`docs/logo.weasel`](docs/logo.weasel).
