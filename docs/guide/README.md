# The Wombat guide

Wombat draws diagrams from text. You write the parts and how they connect; Wombat places them and draws the lines. This guide teaches it from the start, for someone who has never written a diagram in code. Every step has an example and, under it, the picture it makes.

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

The first line of a file says the kind: `diagram free`, `diagram uml class`, `diagram db physical`… Wombat has five families of diagrams, its **sub-languages**. Pick the one you need; each kind of diagram has its own page.

| Sub-language | For | The diagrams |
|---|---|---|
| **Free** | any boxes and lines: an architecture, a plan, a mind map | [diagram free](free/README.md) |
| **UML: structure** | what a system is made of | [class](04-uml-structure.md#class-diagrams), [object](04-uml-structure.md#object-diagrams), [package](04-uml-structure.md#package-diagrams), [component](04-uml-structure.md#component-diagrams), [deployment](04-uml-structure.md#deployment-diagrams), [composite structure](04-uml-structure.md#composite-structure-diagrams), [profile](04-uml-structure.md#profile-diagrams) |
| **UML: behavior** | what a system does | [use case](05-uml-behavior.md#use-case-diagrams), [activity](05-uml-behavior.md#activity-diagrams), [state machine](05-uml-behavior.md#state-machine-diagrams) |
| **UML: interactions** | who talks to whom, and when | [sequence](06-uml-interactions.md#sequence-diagrams), [communication](06-uml-interactions.md#communication-diagrams), [interaction overview](06-uml-interactions.md#interaction-overview-diagrams), [timing](06-uml-interactions.md#timing-diagrams); [from PlantUML](04-uml-structure.md#from-plantuml) |
| **Databases** | the data of a system, at three levels | [physical](09-databases.md#a-physical-model), [logical](09-databases.md#a-logical-model), [conceptual (Chen)](09-databases.md#a-conceptual-model); [from SQL](09-databases.md#from-sql-and-back) |
| **Processes** | the steps of a task or a business | [flowchart](10-flowcharts.md#a-first-flowchart), [BPMN](10-flowcharts.md#business-processes-in-bpmn) |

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

The pictures of the guide are made by Wombat from the examples in the pages: `npm run guide` draws them again (into `img/` and its folders, with the letters as curves), and `npm test` checks that every example gives no message it does not expect, that every picture is up to date, that every link leads somewhere, and that the reference names every option of the command line. An example gets its picture with `<!-- picture: uml/class-members -->` on the line before it, and `![what it shows](../img/uml/class-members.svg)` after it (the path from the page). A page about one kind of diagram starts with `<!-- diagram: uml class -->`, and then `npm test` checks that every statement of that kind has an example on it; [`tools/guide.js`](../../tools/guide.js) explains the other marks.
