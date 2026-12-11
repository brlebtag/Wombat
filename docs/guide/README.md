# The Wombat guide

Wombat draws diagrams from text. You write the parts and how they connect; Wombat places them and draws the lines. This guide teaches it from the start, for someone who has never written a diagram in code. Every step has an example and, under it, the picture it makes.

![A deploy flow drawn by Wombat: a developer pushes to Git, then build, test and production](img/first-right.svg)

## The lessons (read them in order)

Each chapter uses only what the chapters before it taught.

| | Chapter | What you learn |
|---|---|---|
| 1 | [Your first diagram](01-first-diagram.md) | five lines and a picture, names and shapes, the direction, and how to read a message |
| 2 | [Free diagrams](02-free.md) | every shape and every line, groups, notes, styles, and the hints that move a box |
| 3 | [Checking a diagram](03-checking.md) | the warnings and the numbers of the layout, the PNG, and `--info`, `--at`, `--diff` to point at a problem |
| 4 | [UML: the structure of a system](04-uml-structure.md) | class, object, package, component and deployment diagrams |
| 5 | [UML: what a system does](05-uml-behavior.md) | use case, activity and state machine diagrams |
| 6 | [UML: who talks to whom](06-uml-interactions.md) | sequence and communication diagrams |
| 7 | [The studio](07-the-studio.md) | the page: your diagrams in the browser, the views, the themes, folder mode and the shortcuts |
| 8 | [Talking with Claude in the file](08-talking.md) | remarks, questions, versions and locks, on the page and on the command line |
| 9 | [Databases: three models](09-databases.md) | the same shop as tables (physical), as entities (logical) and as an idea in Chen's notation (conceptual): keys, crow's feet, diamonds and ovals |
| 10 | [Flowcharts and business processes](10-flowcharts.md) | the steps of an algorithm: start, process, decision, data, documents, lanes; business processes in BPMN: events, tasks, gateways, pools and messages; and what Wombat checks |

Chapters 4 to 6, 9 and 10 can be read in any order, after the first three.

## To look things up

| Page | What it has |
|---|---|
| [The reference](20-reference.md) | every statement, option and command on one page |
| [Common problems](21-problems.md) | the usual messages, why they come, and what to do |
| [Glossary](22-glossary.md) | the words of this guide, each with the chapter that teaches it |

## Two places, one picture

- **The page (the studio):** open it online at <https://brlebtag.github.io/Wombat/>, or open `index.html` (straight from the disk, or with `npm run web`); write on the left, see the diagram on the right.
- **The command line:** `node cli/wombat.js diagram.wombat` writes `diagram.svg` next to it (`-o diagram.png` for a PNG). It needs Node 18 or newer, and nothing else.

Both run the same code, and give the same picture, byte for byte.

## For people changing the guide

The pictures of the guide are made by Wombat from the examples in the chapters: `npm run guide` draws them again (into `img/`, with the letters as curves), and `npm test` checks that every example gives no message it does not expect, that every picture is up to date, that every link leads somewhere, and that the reference names every option of the command line. An example gets its picture with `<!-- picture: name -->` on the line before it, and `![what it shows](img/name.svg)` after it; [`tools/guide.js`](../../tools/guide.js) explains the other marks.
