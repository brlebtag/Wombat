# The Wombat guide

Wombat draws diagrams from text. You write the parts and how they connect; Wombat places them and draws the lines.

1. [Your first diagram](01-first-diagram.md): install nothing, write five lines, get a picture.
2. [Free diagrams](02-free.md): every shape, every line, groups, notes, styles and the layout hints.
3. [Checking a diagram](03-checking.md): the warnings, the numbers, the PNG, and `--info`, `--at`, `--diff` to find and point at a problem.
4. [UML: the structure of a system](04-uml-structure.md): class, object, package, component and deployment diagrams.
5. [UML: what a system does](05-uml-behavior.md): use case, activity and state machine diagrams.
6. [UML: who talks to whom](06-uml-interactions.md): sequence and communication diagrams.
7. [The studio](07-the-studio.md): the page, your diagrams in the browser, the views, the themes, folder mode and the shortcuts.
8. [Talking with Claude in the file](08-talking.md): remarks, questions, versions and locks, on the page and on the command line.
9. [The reference](20-reference.md): every statement, option and command on one page.

Wombat runs in two places that give the same picture, byte for byte:

- **the page (the studio):** open `index.html` (straight from the disk, or with `npm run web`), write on the left, see the diagram on the right;
- **the command line:** `node cli/wombat.js diagram.wombat` writes `diagram.svg` next to it (`-o diagram.png` for a PNG). It needs Node 18 or newer, and nothing else.
