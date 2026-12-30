<p align="center"><img src="docs/logo.svg" width="140" alt="Wombat logo: a wombat face on a dark seal, with a small orange diagram of two boxes joined by an arrow"></p>

# Wombat
Diagrams with code, laid out for you

Wombat is a language for diagrams. You declare the parts and how they connect, one line at a time; Wombat picks the shapes, places everything and draws the lines, with the best layout it can find. It is a sibling of [Weasel](https://github.com/brlebtag/Weasel) (drawing with code) and [Ferret](https://github.com/brlebtag/Ferret) (music with code).

**[Open the studio online →](https://brlebtag.github.io/Wombat/)** It runs in your browser, with nothing to install.

**[Read the guide →](docs/guide/README.md)** Step by step, from your first diagram to UML, with the picture of every example. Also: [the reference](docs/guide/reference.md) (everything on one page), [common problems](docs/guide/problems.md) and [the glossary](docs/guide/glossary.md).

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

- **Sub-languages:** `diagram free` for any diagram, with any shape and any line; `diagram uml class` (or `usecase`, `sequence`, `activity`, `state`, `component`, `deployment`…) for strict UML, following [uml-diagrams.org](https://www.uml-diagrams.org/). In UML, breaking a rule is an error that says how to fix it. `diagram db physical`, `diagram db logical` and `diagram db conceptual` for a database at three levels, from its tables to its idea.
- **Automatic layout:** no coordinates. Hints like `direction=right` or `rank same Order Invoice`, when you want them.
- **The same picture everywhere:** a web page that opens with no installs, and a command line, give the same SVG and PNG, byte for byte.
- **Checks for Claude:** `--check`, `--info`, `--at` and `--diff` let Claude check a diagram before a person looks at it, and `--sheet` puts pictures side by side (before and after, or every version).
- **Talking in the file:** your remarks for Claude (`remark "Too crowded" on pay`), Claude's questions (`ask`), versions to compare (`version`, `choose`) and what you approved (`lock`), all in the `.wombat` file, with buttons on the page and `--notes` for Claude. The [`wombat` skill](.claude/skills/wombat/SKILL.md) teaches Claude the whole cycle.

**Status:** version 0.54.0 has `diagram free`, the UML structure diagrams (with qualifiers, generalization sets, information flows, delegation from a port and lines to the group that holds an element: `uml class`, `uml object`, `uml package`, `uml component`, `uml deployment`, `uml composite` with parts, ports and collaborations, `uml profile` with stereotypes and extensions), the behavior diagrams (`uml usecase`, `uml activity`, `uml state`, with nested subjects and partitions, entry and exit points on the border and lines into a composite state) and the interactions (`uml sequence` with gates and messages that take time, `uml communication`, and `--to-communication` from one to the other; `uml overview`, the interaction overview, with small sequence diagrams as its steps; `uml timing`, states along a time axis; `--from-plantuml` brings PlantUML diagrams over), the database diagrams (`db physical` with schemas, checks and views, read from SQL with `--from-sql` and written back with `--to-sql`, `db logical` in crow's foot, `db conceptual` in Chen's notation, with specialization and generalization, union types and aggregation), flowcharts (`flowchart`, with the symbols of ISO 5807 and lanes, also inside lanes, or written like code with `if`, `else`, `while`, `repeat` and `for`), business processes in BPMN 2.0 (`bpmn`, with pools, lanes, messages, boundary events, sub-processes drawn open, and the colors of Bizagi with `colors=bizagi`), the economy of a game (`machinations`, with sources, pools, sinks, gates, converters, traders, delays, queues and registers, a color for each resource, and dashed lines that change the rate of another line), the layout engine, SVG and PNG (drawn by Wombat itself), the checks for Claude (`--check`, `--info`, `--at`, `--diff`, `--json`, `--sheet`) and the studio: the page, with menus, the views Code, Split and Diagram, many diagrams kept in the browser, themes, help, and folder mode for working with Claude; and the conversation in the file (`remark`, `ask`, `version`, `choose`, `lock`, `--notes`, `--use`, `--diff HEAD`), with the `wombat` skill for Claude; and [the guide](docs/guide/README.md), step by step, with the picture of every example, common problems and a glossary. Read [the guide](docs/guide/README.md), [the proposal](docs/plans/proposal.md), [the UML sub-language](docs/plans/uml-language.md) and [the database diagrams](docs/plans/database-diagrams.md).

## Try it

Open the studio at <https://brlebtag.github.io/Wombat/>, or open `index.html` from this folder in a browser: write on the left, the diagram appears on the right. Or, with [Node](https://nodejs.org/) 18 or newer and nothing else:

```
node cli/wombat.js examples/deploy.wombat            # writes examples/deploy.svg
node cli/wombat.js examples/deploy.wombat -o d.png   # the PNG, drawn by Wombat (-s 2: twice as big)
node cli/wombat.js examples/deploy.wombat --check    # errors, warnings and the layout numbers
npm run web                                          # the studio at http://localhost:5321
npm run web -- --dir diagrams/                       # the studio on the .wombat files of a folder
```

A free diagram:

```
diagram free "Deploy"
node dev "Developer" shape=person
node repo "Git" shape=cylinder
dev -> repo : push
repo -> build -> test
test -> prod : green
```

The page online is the same `index.html`, served by GitHub Pages: there is no server behind it, and your diagrams stay in your browser. To publish your own copy (a fork, for example): on GitHub, **Settings › Pages**, **Deploy from a branch**, the branch `master` and the folder `/ (root)`. The empty file `.nojekyll` tells GitHub to publish the files as they are.

## License

[MIT](LICENSE). The logo was drawn in Weasel: [`docs/logo.weasel`](docs/logo.weasel).
