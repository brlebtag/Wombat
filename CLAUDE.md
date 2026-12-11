# Wombat

A diagram language with automatic layout: you declare the parts and how they connect, and Wombat places them and draws the lines. A web page (HTML, CSS and plain JavaScript, no dependencies, no build) and a command line (Node 18+, no dependencies) run the same files of `js/`, so the picture is the same, byte for byte. It has sub-languages: `diagram free` (any shape, any line) and `diagram uml …` (strict UML, following [uml-diagrams.org](https://www.uml-diagrams.org/)). It is a sibling of the Weasel (drawing with code) and the Ferret (music with code), and follows their rules.

**Status:** being built, stage by stage (see [the plans](docs/plans/README.md)). The guide is in [`docs/guide/`](docs/guide/README.md). `npm test` runs the checks; `node cli/wombat.js file.wombat --check` checks a diagram. A change to a button of the page that writes in the code gets a step in `test/page.html`, run in the browser pane through `npm run web` (`http://localhost:5321/test/page.html`).

## How the work goes

- **Every new idea becomes a plan** in [`docs/plans/`](docs/plans/README.md): what changes in Wombat, the recommendations and what is still open. The plan gets a line in "Still open" in the folder's README, which moves to "Done" when all its stages are done.
- **Nothing starts without the user's "go ahead".** The proposal is explained again first, and each stage of a plan waits for its own "go ahead".
- **First a prototype, with measurements,** when the idea is uncertain (in `.claude/prototypes/`, which git ignores). The result goes back into the plan. The user looks at the diagrams and decides; the numbers (crossings, bends, overlaps, time) only point where to look.
- **Each stage is a version:** `package.json` and the `?v=` of `index.html` change together (`npm run bump 0.x.y`, not `version`, which is an npm command). The commit is `Wombat 0.x.y: what changed`, with the detail in the body; a new plan is `Plans: plan name`. At the end of each stage, the plan gets a "How it turned out" section.
- **The guide follows every change:** the reference, the chapter that teaches the subject, the command line help, the page help and the README. The examples of the guide are checked by `npm test`, and `npm run guide` draws their pictures again and writes the link "▶ Open in the studio" under each one.
- **Claude suggests what would help it.** A check done by eye that a command could do, a tool improvised on the side, a limit worked around: tell the user what happened and where, and the suggestion becomes a plan.

## Code rules

- **The `.wombat` code is the source of truth.** What the page does becomes text in the code.
- **Everything is deterministic:** the same file gives the same SVG and PNG, byte for byte. No `Math.random`, no clock, no installed fonts: the text is measured with the font inside Wombat. Ties in the layout are broken by the order of the declarations.
- **What exists does not change.** A new option acts only when it is written; today's diagrams keep their picture. If a layout change moves existing diagrams on purpose, the commit says what changed and why.
- **The page gets no dependencies** and must open straight from `index.html` and from GitHub Pages. The files of `js/` are plain scripts, not ES modules.
- **Error and warning messages** in plain English, with file, line and column, saying what to do.

## Writing

English everywhere: the language, the guide, the README, the plans, the messages and the commits. Simple English, for beginners: short sentences, the common word instead of the technical one when it exists, and an example. The user talks with Claude in Portuguese; what goes into the repository is in English.
