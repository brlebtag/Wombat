# A guide by sub-language and by diagram

Today the guide has 10 lessons and 3 pages to look things up. It grew with Wombat, and now it teaches 20 kinds of diagram in 5 chapters: chapter 4 alone has 7 diagrams, and most diagrams have one example and one picture. A reader who wants "everything about the state machine" has to read a long chapter, and some features are only in the reference, with no example and no picture.

This plan reorganizes the guide: **one folder for each sub-language, one page for each diagram**, and on each page **every feature, with an example and its picture**, explained for beginners.

## The new layout

```
docs/guide/
  README.md                 the map: where to start, and every diagram with a small picture
  start/                    the lessons, in order (for everyone)
    01-first-diagram.md       five lines and a picture
    02-checking.md            warnings, numbers, PNG, --info, --at, --diff, --sheet
    03-the-studio.md          the page
    04-talking.md             remarks, questions, versions and locks
  free/                     diagram free
    README.md                 what it is for, and the map of its pages
    boxes.md                  every shape, names and texts
    lines.md                  every line, heads, texts, weights
    groups-notes-styles.md    groups, notes, styles, colors
    layout.md                 direction, rank, place, align
  uml/                      diagram uml …
    README.md                 what UML is, the three families, what every UML diagram shares (frame, notes, <<keywords>>, styles)
    class.md  object.md  package.md  component.md  deployment.md  composite.md  profile.md
    usecase.md  activity.md  state.md
    sequence.md  communication.md  overview.md  timing.md
    from-plantuml.md
  db/                       diagram db …
    README.md                 the three models and how they relate
    physical.md  logical.md  conceptual.md
    from-sql.md               --from-sql, --from-dbml, --to-sql
  process/                  flowcharts and business processes
    flowchart.md  bpmn.md
  reference.md  problems.md  glossary.md
  img/
```

## Every diagram page, the same way

So a reader always knows where to look:

1. **What it is for:** two or three sentences, and when to choose it instead of another diagram.
2. **At a glance:** one full example and its picture, before any detail.
3. **Your first one:** the smallest example that works, line by line.
4. **One section per feature**, from the most used to the least: a short explanation in plain words, a small example (only what the feature needs), and its picture. For example, the class diagram gets: classes; attributes (visibility, type, multiplicity, default, static, derived, read only); operations and parameters; abstract classes; interfaces, enumerations and data types; associations (name, reading direction, multiplicities, role names, navigability); aggregation and composition; generalization and generalization sets; realization and dependency; qualifiers; information flows; packages; notes; styles and the frame.
5. **All of it on one table:** each statement and option of the diagram, what it draws, a link to its section.
6. **What Wombat checks,** each rule with the message it gives (a real one, from `npm test`).
7. **Not drawn yet,** and **Next:** the diagrams near this one.

The words stay the guide's: short sentences, the common word, an example for each idea. A word of UML (lifeline, guard, multiplicity) is explained where it first appears, and is in the glossary.

## The pictures

Every feature gets its picture, small (an example of 3 to 6 lines makes a picture of about 10 to 30 KB). I count about 200 new pictures, so `docs/guide/img/` grows by some MB. To keep it in order, the pictures go into folders like the pages (`img/uml/class-members.svg`).

## The tools

- **`tools/guide.js` reads the folders,** and checks, as today: every example, every picture, every link and heading, and the reference.
- **A new check (I suggest it, it would help me):** every statement and option that the reference lists for a diagram appears in at least one example of that diagram's page. Then "every feature, with an example" is checked by `npm test`, not by eye, and a new feature without an example in the guide fails the check.
- **The links from outside the guide** follow: the command line help, the page's Help menu, the shortcuts (`js/studio/keys.js`, `test/keys.js`), the skill, the README, the plans. The old chapter files stay for a while as one line, "This chapter moved to …", so links from outside (GitHub, old notes) still lead somewhere.

## The stages

Each stage is a version, and `npm test` passes at the end of each one.

1. **The frame:** the folders, the tool reading them, the new check (reporting, not failing, until the pages are written), the README map, the start lessons moved, the old files pointing to the new ones, the outside links.
2. **Free diagrams** (4 pages).
3. **UML structure:** class, object, package, component, deployment, composite, profile, and the UML README.
4. **UML behavior:** use case, activity, state.
5. **UML interactions:** sequence, communication, overview, timing, and from PlantUML.
6. **Databases:** physical, logical, conceptual, from SQL.
7. **Processes:** flowchart, BPMN.
8. **The finish:** the new check now fails on a missing feature; the reference, the glossary and the problems point to the new pages.

## What is still open

- **The start lessons:** I recommend keeping them as they are (they work), only moved, with the free diagram taught in its own folder.
- **The reference:** I recommend keeping one page with everything (Claude and people use it to look up), with each row linking to the section of the diagram page.
- **The size of the pictures:** about 200 small SVGs. If the repository should stay small, the pictures of the smaller features could share one picture per section.
- **The page's Help:** it shows the language in one minute and the shortcuts. I recommend that it links to the diagram page of the kind on the first line.

## Recommendation

Do it in the 8 stages above, starting with the frame, so every page is written once in its final place.

## How it turned out

### Stage 1: the frame (0.31.0)

- **The folders:** `start/` holds the four lessons (first diagram, checking, the studio, talking), renamed in their new order; `reference.md`, `problems.md` and `glossary.md` lost their numbers. The old files are one line, "This page moved", with the link. The pictures of the lessons are in `img/start/`.
- **`tools/guide.js`** reads the folders, resolves links and pictures from the page's folder, and accepts pictures in folders (`<!-- picture: uml/class-members -->`).
- **The new check:** each language says the words that start its statements (`words` in `W.languages`). A page marked `<!-- diagram: uml class -->` must have, in its examples of that kind, a line starting with each word, and each option of the first line (`frame=`, `colors=`, `attributes=`). Today it reports the kinds with no page yet ("0 of 20"); stage 8 makes a missing page an error.
- **The guide's README** is a map: the four lessons, then the five sub-languages with each kind of diagram (for now, links to the sections of the old chapters; each stage points them to the new pages).
- **The links from outside** follow: the help, the shortcuts test, `tools/bump.js`, the README, the skill (in the repository and the one in `~/.claude/skills`).

### Stage 2: free diagrams (0.32.0)

- **`docs/guide/free/`**: a README (what it is for, an example at a glance, the first one, what Wombat checks) and four pages: boxes, lines, groups-notes-styles, layout. 32 pictures, in `img/free/`.
- New examples for what the old chapter only listed: the box without a `node` line, texts on several lines, the 18 flowchart shapes, each option of a box and of a line, every body (solid, dashed, with and without a head), the `+` head, chains, colors, a colored group, the four directions side by side, the four sides of `place`, `align` and `weight=0`.
- **The check adds up the pages of one kind:** the free diagram has five pages, all marked `<!-- diagram: free -->`; every statement word (`node`, `group`, `style`, `note`, `rank`, `place`, `align`) has an example among them. "1 of 20" kinds now.
- `02-free.md` is a pointer, and the glossary, problems, reference, the other chapters and the skill link to the new pages.

### Stage 3: UML structure (0.33.0)

- **`docs/guide/uml/`**: a README (the three families, the rules every UML diagram shares) and one page per structure diagram: class, object, package, component, deployment, composite, profile, plus from-plantuml (moved now, since it was in the same chapter). 62 pictures in `img/uml/`.
- **"What Wombat checks"** shows real messages: each wrong example is in the page with `<!-- expect: … -->`, so `npm test` fails if a message changes and the page does not.
- New examples for what the old chapter only named: the kinds of class side by side, each part of an attribute and of an operation, navigability and `x-->`, `+--`, dependencies with keywords, packages in a class diagram, objects without a name, `<<instanceOf>>`, every package dependency, models, artifacts and instances in deployment, the multiplicity of a part, components with parts, tagged values, `{required}`, the types of a profile, and notes, styles and hints on every page.
- **Found while writing:** the old chapter said Wombat checks that one end of an assembly requires the interface and the other provides it. It does not: `Web -- Orders : IOrders` without a matching `requires` and `provides` is a plain association named IOrders (valid UML). The page now says so. A warning there could help; it is not in this stage.
- Three examples of the first draft broke rules (an artifact without a name, two unnamed objects of one class); the guide check caught them.
- `04-uml-structure.md` is a pointer; every link to it goes to the new pages.

### Stage 4: UML behavior (0.34.0)

- **`uml/usecase.md`, `uml/activity.md`, `uml/state.md`**, with 37 pictures: every node and pseudostate on its own (flowfinal, send, accept, wait, call, objects, pins, weights, nested partitions; choice, junction, fork and join, regions, entry and exit points, history and deep history, terminate, submachines), and the real messages of the checks.
- **Found while writing:**
  - A history state is reached by a line written **inside** its block (`Help -> history` in the block of Editing). The old chapter did not say so; the page does now.
  - The end texts of a short line between an actor and a use case (`Player "2..4" -- "*" play`) fall on the boxes, with a warning, in a small diagram. The example in the bigger diagram at a glance does not have the problem, so the page points to it. A layout fix would move existing pictures: it is left for a plan of its own.
  - `send` is a word of the language (the send signal node): an action cannot be named `send`. The check caught it in a first draft.
- `05-uml-behavior.md` is a pointer; every link to it goes to the new pages.

### Stage 5: UML interactions and PlantUML (0.35.0)

- **`uml/sequence.md`, `uml/communication.md`, `uml/overview.md`, `uml/timing.md`**, with 35 pictures: every message kind, create and destroy, lost and found, each of the twelve fragment operators, nested fragments, `ref`, notes, `delay=`, gates, parts and `frame=off`; the numbers, guards and repeats of communication; the flow of an overview with in-place interactions; states, values, messages that take time, durations and `destroy` on a time line. `from-plantuml.md` moved in stage 3.
- **Found while writing:** a lifeline with a selector (`lifeline store[2] : Store`) is called `store` in the lines, not `store[2]`; the page says so.
- All 15 UML kinds now have their statement words covered ("15 of 20").
- `06-uml-interactions.md` is a pointer; every link to it goes to the new pages.

### Stage 6: databases (0.36.0)

- **`docs/guide/db/`**: a README (the three levels, the same shop drawn at each one), `physical.md`, `logical.md`, `conceptual.md` and `from-sql.md`, with 34 pictures: each column mark, keys of several columns and indexes, the ends of a foreign key (with `unique`, a whole primary key and an empty key), a table that points to itself, `direction=down`, schemas, checks and views on their own; attributes with and without types, many to many; every kind of attribute, weak entities, participation and `(min,max)`, three entities, `attributes=inside`, `overlapping` and `generalization`, unions and aggregations; and groups, notes, styles and hints on each model.
- **`from-sql.md`** shows a real run of `--from-sql` (its output is the example, checked and drawn) and of `--to-sql postgres`.
- The first draft of the conceptual hints example put hints that pulled against each other; the picture was redone with two entities that share a column.
- `09-databases.md` is a pointer; every link to it goes to the new pages.

### Stage 7: flowcharts and BPMN (0.37.0)

- **`docs/guide/process/`**: a README (when to choose each, the same steps in both), `flowchart.md` and `bpmn.md`, with 27 pictures: each group of flowchart symbols on its own (input and output, steps, stores, loop limits, connectors and pages, the joins and `parallel`), decisions and chains of them, lanes and hints; every kind of BPMN event, task and repeat, closed and open sub-processes, transactions and event sub-processes, each gateway, the event-based wait, conditions and the default way, interrupting and non-interrupting boundary events, every kind of data, pools with lanes, closed pools and messages, groups, and `colors=bizagi`.
- **Found while writing:** two boundary events on the same task are drawn on each other (a warning says so). The page shows them on two examples; a layout fix is left for a plan of its own.
- **Every kind of diagram now has its page: "20 of 20".**
- `10-flowcharts.md` is a pointer; every link to it goes to the new pages.

### Stage 8: the finish (0.38.0)

- **The coverage check is strict:** `npm run guide` fails when a kind of diagram has no page marked `<!-- diagram: … -->`, or when a statement or a first-line option of a kind has no example there. Today: 20 of 20.
- **The reference links each section to its pages** (free, the seven structure diagrams, behavior, interactions, databases, flowcharts and BPMN). The glossary and the problems page already point to the new pages, since the stages rewrote their links.
- **The guide now:** 50 pages (4 lessons, 5 sub-language folders, 22 pages of a diagram, the reference, the glossary and the problems; the old chapters are pointers), 237 pictures, every one drawn and checked by `npm test`.
- **Found along the way, for plans of their own:**
  - an assembly between two components is not checked: without a matching `requires` and `provides`, the line is drawn as a plain association, with no warning;
  - in a small use case diagram, the multiplicity texts at the ends can fall on the boxes (a warning says so);
  - two boundary events on the same BPMN task are drawn on each other (a warning says so).
