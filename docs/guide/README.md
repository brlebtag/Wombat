# The Wombat guide

Wombat draws diagrams from text. You write the parts and how they connect; Wombat places them and draws the lines. This guide teaches it from the start, for someone who has never written a diagram in code. Every step has an example and, under it, the picture it makes, and a link **▶ Open in the studio** that opens the example on the page, to change it and see the picture change.

![A deploy flow drawn by Wombat: a developer pushes to Git, then build, test and production](img/start/first-right.svg)

## Start here (read these in order)

Four short lessons for everyone, whatever diagram you want to draw.

| | Lesson | What you learn |
|---|---|---|
| 1 | [Your first diagram](start/01-first-diagram.md) | five lines and a picture, names and shapes, the direction, and how to read a message |
| 2 | [Checking a diagram](start/02-checking.md) | the warnings and the numbers of the layout, the PNG, and `--info`, `--at`, `--diff` to point at a problem |
| 3 | [The studio](start/03-the-studio.md) | the page: your diagrams in the browser, the views, the themes, folder mode and the shortcuts |
| 4 | [Talking with Claude in the file](start/04-talking.md) | remarks, questions, versions and locks, on the page and on the command line |

## The kinds of diagram

The first line of a file says the kind: `diagram free`, `diagram uml class`, `diagram db physical`… Wombat has six families of diagrams, its **sub-languages**. Pick the one you need; each kind of diagram has its own page.

| Sub-language | For | The diagrams |
|---|---|---|
| **Free** | any boxes and lines: an architecture, a plan, a mind map | [diagram free](free/README.md) |
| **UML: structure** | what a system is made of | [class](uml/class.md), [object](uml/object.md), [package](uml/package.md), [component](uml/component.md), [deployment](uml/deployment.md), [composite structure](uml/composite.md), [profile](uml/profile.md) |
| **UML: behavior** | what a system does | [use case](uml/usecase.md), [activity](uml/activity.md), [state machine](uml/state.md) |
| **UML: interactions** | who talks to whom, and when | [sequence](uml/sequence.md), [communication](uml/communication.md), [interaction overview](uml/overview.md), [timing](uml/timing.md); [from PlantUML](uml/from-plantuml.md) |
| **Databases** | the data of a system, at three levels | [physical](db/physical.md), [logical](db/logical.md), [conceptual (Chen)](db/conceptual.md); [from SQL](db/from-sql.md) |
| **Processes** | the steps of a task or a business | [flowchart](process/flowchart.md), [BPMN](process/bpmn.md) |
| **Game economies** | how the resources of a game move | [Machinations](economy/machinations.md) |

## To look things up

| Page | What it has |
|---|---|
| [The reference](reference.md) | every statement, option and command on one page |
| [Common problems](problems.md) | the usual messages, why they come, and what to do |
| [Glossary](glossary.md) | the words of this guide, each with the chapter that teaches it |

## Two places, one picture

- **The page (the studio):** open it online at <https://brlebtag.github.io/Wombat/>, or open `index.html` (straight from the disk, or with `npm run web`); write on the left, see the diagram on the right.
- **The command line:** `node cli/wombat.js diagram.wombat` writes `diagram.svg` next to it (`-o diagram.png` for a PNG). It needs Node 18 or newer, and nothing else.

Both run the same code, and give the same picture, byte for byte.

## For people changing the guide

The pictures of the guide are made by Wombat from the examples in the pages: `npm run guide` draws them again (into `img/` and its folders, with the letters as curves) and writes the link "▶ Open in the studio" under each one, with the code of the example in it, and `npm test` checks that every example gives no message it does not expect, that every picture and every link "▶ Open in the studio" is up to date, that every link leads somewhere, and that the reference names every option of the command line. An example gets its picture with `<!-- picture: uml/class-members -->` on the line before it, and `![what it shows](../img/uml/class-members.svg)` after it (the path from the page). A page about one kind of diagram starts with `<!-- diagram: uml class -->`, and then `npm test` checks that every statement of that kind has an example on it; [`tools/guide.js`](../../tools/guide.js) explains the other marks.
