---
name: wombat
description: Draw, check and fix diagrams with Wombat, the diagram language with automatic layout of this repository (.wombat files - diagram free, diagram uml class, sequence, activity, state, component…), and talk with the user in the file (remark, ask, version, choose, lock, --notes, --diff HEAD). Use whenever you create or change a .wombat file, draw an architecture, a flow or a UML diagram, check how a diagram came out, or answer what the user pointed at in a diagram. Not for changing Wombat itself (js/, cli/) - for that, follow CLAUDE.md.
---

# Drawing with Wombat

Wombat is a diagram language with automatic layout. You write the parts and how they connect; Wombat places them and draws the lines. There are no coordinates: when a box is not where it should be, you add a hint, not a position. The command line turns a `.wombat` file into an SVG or a PNG, and into text and numbers to check it.

**You can read the PNG; the user decides.** Check with the numbers and the picture first, and only then ask the user to look. What they think comes back through the file itself (see "The talk with the user").

## The cycle: write, check, look, ask

From the root of the repository:

```bash
node cli/wombat.js d.wombat --check              # errors, warnings and the layout numbers (writes nothing)
node cli/wombat.js d.wombat -o look.png -s 2     # the PNG, twice as big: READ it with the Read tool
node cli/wombat.js d.wombat -o c.png -s 3 --crop 200,0,300,200   # a closer look at one piece (pixels of the SVG)
node cli/wombat.js d.wombat --info               # every box, group and line with its place and its line in the code
node cli/wombat.js d.wombat --at api             # where api is, its lines, what is close to it or passes over it
node cli/wombat.js d.wombat --at 120,80          # what is at that point, with the line of the code that drew it
node cli/wombat.js d.wombat --diff before.wombat # what changed: boxes and lines, what moved, the numbers
node cli/wombat.js d.wombat --diff HEAD          # what changed since the last commit (what the user did)
node cli/wombat.js d.wombat --notes              # the talk: what the user asked for and answered
node cli/wombat.js d.wombat --link               # a link that opens the diagram on the page: give it to the user
node cli/wombat.js d.wombat --use side=a -o a.png   # another version, without changing the file
node cli/wombat.js before.wombat d.wombat --sheet -o compare.png   # the pictures side by side, to look at them together
node cli/wombat.js d.wombat --use side=all --sheet -o v.png       # every version of side, side by side
node cli/wombat.js d.wombat --json               # the same as --info (and the talk), as JSON
node cli/wombat.js d.wombat                      # writes d.svg next to the file (-o d.png for a PNG)
```

1. **`--check` with no errors and no warnings**, or each warning understood. Every message has the file, the line, the column and what to do. The layout warnings (boxes on boxes, a line over a box, a label on a line, many crossings) come without `--check` too.
2. **Draw the PNG and read it.** Look for what no number catches: a label far from its line, a group that reads badly, a flow that goes back and forth.
3. **Changed a detail? Check that only it changed:** copy the file first (outside the folder of the diagrams) and run `--diff before.wombat`. "moved: none of the 6 boxes" and "numbers: the same" mean the picture is the same.
4. **Then ask the user to look,** with the link of the page (below) and what to look at.

The numbers (crossings, bends, overlaps) only point where to look; `--check` names the lines that cross (with their lines in the code), so the crossing can be found without the picture. A diagram with 2 crossings can read better than one with none: the user decides.

## The language on one page

```wombat
diagram free "Deploy" direction=right
# One statement per line; "#" starts a comment
style warn fill=#fde2e1 stroke=#c0392b
node dev "Developer" shape=person
node repo "Git" shape=cylinder
group ci "CI" {
  node build "Build" shape=rounded
  node test "Test" shape=diamond
}
node prod "Production" shape=cloud style=warn
dev -> repo : push
repo -> build -> test
test -> prod : green
test ..> dev : red
note "Under one hour." on prod
rank same build test
```

- **The first line** says the kind: `diagram free`, or `diagram uml class` (also `object`, `package`, `component`, `deployment`, `usecase`, `activity`, `state`, `sequence`, `communication`), then a title in quotes and `direction=down|right|up|left`. `frame=on` draws the UML frame. `diagram db physical` (tables) and `diagram db logical` (entities) draw a database in crow's foot, `diagram db conceptual` in Chen's notation, all from left to right.
- **Texts** go in double quotes. **Options** are `name=value`, with no spaces around `=`. **A label** comes after ` : ` (a space on each side) and runs to the end of the line. **A block** opens with `{` at the end of a line and closes with `}` alone on its line.
- **Free:** any shape (`box`, `rounded`, `pill`, `ellipse`, `circle`, `diamond`, `hexagon`, `cylinder`, `cloud`, `document`, `person`, `queue`, `folder`, `note`) and any line: dashes (`--`, solid) or dots (`..`, dashed), with heads `<` `>` (arrow), `<|` `|>` (triangle), `*` (filled diamond), `o` (diamond), `x`, `+`. A line can make its boxes: `a -> b` works without `node`.
- **UML** follows [uml-diagrams.org](https://www.uml-diagrams.org/), strictly: every element is declared first, and breaking a rule of UML is an error that says how to fix it. In UML, `#name` is a protected member: a comment needs `#` and a space. Classes also take qualifiers (`Bank [account : Number] -- Person`), generalization sets (`generalization Party {disjoint, complete} { Person; Company }`) and information flows (`A ..> B <<flow>> : Order`); an activity action takes several pins (`in=order,card`, a flow to one: `x -> pay.card`). Lines at the border of a group: `Active -> Fetching` (a composite state to a state inside, from its border), `entrypoint`/`exitpoint` on the border of their state, `Web.http --> Search <<delegate>>` (a port to a part inside), `Order ..> sales <<use>>` (to the package that holds it); partitions, lanes and subjects nest. `diagram uml composite`: `class Car { port p : Key; part engine : Engine; part wheels : Wheel [4] }`, connectors between parts, `Car.p --> engine <<delegate>>`; `collaboration Observer { role subject : Subject }`. `diagram uml profile`: `profile P { stereotype Entity { table : String }; metaclass Class }`, the extension `Entity --> Class` (filled triangle), `shop ..> P <<apply>>`. `diagram uml overview`: the flow of an activity (`initial`, `decision`, `final`, `a -> b [guard]`) whose steps are `ref login "Log in"` or `interaction buy "Buy" { lifeline … ; messages }`, a small sequence diagram drawn in place. From a program: `wombat d.wombat -o d.svg --json -q` prints one JSON answer (the picture, or the errors with file, line and col). `wombat --from-plantuml old.puml [-o new.wombat]` brings a PlantUML sequence, class, use case, activity, state or component diagram over (then read its warnings and look at the picture). `diagram uml timing`: `lifeline v : Virus { Dormant, Active }` (or `: Load values`), `at 10 v is Active`, `at 25 a ->> b : text` (`at 25..27` arrives later), `duration v 10..25 "{5..20}"`, `at 45 destroy v`, `until 50`; time goes right.
- **Databases** (crow's foot, from left to right): `diagram db physical` has `table orders { … }` with a column per line, `name type marks`: `customer_id bigint not null fk=customers.id` (each `fk=` is a line, drawn from row to row), `pk`, `unique`, `not null`, `default=now()`, and the lines `pk (a, b)`, `unique (a, b)`, `index (a, b)`. A column can be empty unless `not null`. `diagram db logical` has `entity Order { … }` (types optional) and lines written by hand: `Order "0..*" -- "1..*" Product : contains` (ends `1`, `0..1`, `0..*`, `1..*`). `diagram db conceptual` (Chen) has `entity Customer { id key; phone multi; age derived; name { first; last } }`, `weak entity Line { position partial }`, `relationship Places`, `identifying relationship Has`, and lines through the diamonds: `Customer "1" -- Places == "N" Order` (`==` total participation, a double line; the text next to an entity is its cardinality; a role after ` : `). `attributes=inside` on the first line lists the attributes in the box. The kinds of an entity: `specialization Employee disjoint total by=job_type { Secretary "secretary"; Engineer }` (or `generalization`; `overlapping`, `partial`), a circle with `d`/`o` and the subset sign; prefer `direction=down` for a hierarchy. `union Owner { Person; Bank }` (a union type, ∪); `aggregation Assignment { Employee; WorksOn; Project }`, then `Assignment -- Uses -- Machine`.
- **More of a physical model:** `schema sales { table orders { … } }` (the table is `sales.orders`, also in `fk=sales.orders.id`), `check (total >= 0)` in the block of a table, `view big_orders from=orders,customers { id bigint; … }` (no pk, fk or index). Names that are SQL words (`order`, `user`, `key`…) get a warning. An existing database: `wombat --from-sql schema.sql` writes `schema.wombat` (PostgreSQL, MySQL, SQLite; `--from-dbml` for dbdiagram.io); `wombat shop.wombat --to-sql postgres` prints the CREATE TABLE lines. `--check --time` says how long reading, the layout and the drawing took.
- **Flowcharts** (down): `diagram flowchart`, each box with the word of its symbol, a name and its text: `start`, `process add "sum = sum + i"`, `decision more "i <= n?"`, `data`, `document`, `manual input`, `display`, `predefined`, `database`, `loop start`, `connector`, `end` (start and end may go without a name). Lines `a -> b -> c`; each way out of a decision has its answer, `more -> add : yes` (the first one goes straight down). `lane Shop { … }` puts the steps of each one side by side; `note "…" on add` is a comment. Checks: an answer on each exit of a decision, nothing into a start or out of an end, every step reached and able to reach an end.
- **BPMN** (right): `diagram bpmn`. Events `start received "Order received" message`, `event late "48 hours" timer` (`throw` sends; `on=task` puts it on the task's border, `interrupting=no`), `end done "Done" terminate`; `task check "Check stock" user` (`service`, `manual`, `script`, `send`, `receive`, `rule`; `loop`, `multi`, `multi sequential`), `subprocess` (with a block, drawn open: `subprocess pay "Payment" transaction { start … end }`, `event` for an event sub-process), `call`; `gateway ok "In stock?"` (exclusive; `parallel`, `inclusive`, `event-based`, `complex`); `data`, `store`; `pool Shop { lane Sales { … } }` (an empty `pool Customer` is drawn closed); `diagram bpmn "T" colors=bizagi` colors each kind as Bizagi (an element's own `fill=` wins); `group`, `note "…" on t`. Lines: `a -> b : yes`, `a -> b [amount > 100]`, `a -> b default` (sequence, inside a pool); `a ..> b` (a message between pools, or data in or out of a task). Checks: no sequence flow across pools, no message inside one, the start, end and boundary rules, event-based targets.
- **Machinations**, the economy of a game (right): `diagram machinations`. Nodes `source mine "Mine" auto`, `pool gold "Gold" start=10`, `sink`, `gate roll "Roll" random`, `converter build "Build" click`, `end win "Victory"`; `auto`, `click`, `enable` say when it acts (nothing: passive), `push` (a pool) and `all` how. Solid lines move resources, with a rate: `mine -> gold id=dig : 1` (`D6`, `25%`, `all`, `5 every 60`). Dashed lines change or allow, to a node or to a line by its `id=`: `carts ..> dig : +1`, `gold ..> win : >=100`, `==0`, `=`, `failed`. Also `trader` (two lines in, two out), `delay` and `queue` (the line out says how many steps: `camp -> army : 5`), `register cost "Cost" formula="base * n"` (a dashed line in gives a name: `level ..> cost : n`; `click start=100`: the player sets it), `multiple` on a converter. Colors: `resource gold "Gold"`, then `of=gold` on nodes; the lines take it, and a legend is drawn. A caption goes in quotes after the value. It draws, it does not play.
- **Hints**, when a box is not where it should be: `rank same a b c` (the same layer), `place a below b` (also `above`, `left of`, `right of`; both take a group or a UML node with a block, which moves whole), `align a b c` (one line across the layers), and `weight=3` on a line, which pulls its boxes closer than the other lines do (`weight=0`: the line may go long). Not in sequence diagrams: there, the order of the code is the order of time.

The chapters teach each kind: `docs/guide/free/` (boxes, lines, groups-notes-styles, layout), `uml/` (class, object, package, component, deployment, composite, profile, from-plantuml), `uml/usecase.md`, `uml/activity.md`, `uml/state.md`, `uml/sequence.md`, `uml/communication.md`, `uml/overview.md`, `uml/timing.md`, `db/` (physical, logical, conceptual, from-sql), `process/flowchart.md`, `process/bpmn.md`, `economy/machinations.md`. The reference, `docs/guide/reference.md`, has every statement and option.

## The talk with the user

The user looks at the page and writes in the same file. The talk stays in the code, in lines that draw nothing (but `choose`):

```text
remark "The payment side is crowded." on pay, bank          the user points at some parts
remark "…" on pay, bank done="put the bank below pay"      you did it
ask "Should the bank go below the payments?" on bank       you ask
ask "…" on bank answer=yes                                 they answered
version side:a { … }  version side:b { … }                 two ways, for them to choose
choose side a b use=b                                      the one drawn
node web "Web shop" lock                                   what they approved
web -> api lock : orders                                   (lock goes before the ":" of a label)
```

**Start with `--notes`.** It splits what is **for you** (the open remarks and the answered questions) from what **waits for the user**, and gives the place of each part a remark names.

**To do a remark:**
1. Look at the parts (`--notes` gives their places; `--at pay` gives more).
2. Change the code, check (`--check`, the PNG), and see with `--diff before.wombat` that what changed is what should.
3. Mark it: `done="put the bank below the payments"`, short, saying what changed. **Do not delete the remark:** the user deletes it after looking (the page has **Looks good** and **Not yet**). If they take `done` out, it is yours again.

**To ask (`ask`):** only what no number answers, after `--check` and the PNG are clean. One question per line, best answered with yes or no, about a few parts (`on`). The page has **Yes**, **No** and **Answer…**; the answer comes in `answer=`. When you have acted on the answer, delete the question: it is your line.

**To offer versions:** put the lines that change in `version side:a { … }` and `version side:b { … }`, and write `choose side a b`. Check each version: `--use side=a --check` (the lines of a version that is not drawn are not even read), and look at them together: `--use side=all --sheet -o versions.png`. The user switches on the page with a click, and the choice stays in `use=`. The versions that lost go only when the user says so.

**`lock` is the user's.** Do not change a locked line (or the lines inside a locked block) without asking first. `--diff` says at the top "attention: … locked lines were changed or removed" when you did.

**After the user worked on the page:** `--diff HEAD` shows what they changed since the last commit, if the file is in git (commit only when the user asks).

**New talk lines go at the end of the file**, as the page does.

## Working live with the user

- `npm run web -- --dir diagrams/` opens the studio with the `.wombat` files of that folder. What you save appears on the page at once; what they change goes to the disk a moment later.
- **Read the file again from the disk before you change it:** the user may have changed it on the page.
- A link straight to one file: `http://localhost:5321/#shop/checkout.wombat` (the path inside the folder). Send it, with what to look at.
- On the page: a right click on a box (or `Alt+M`) writes a remark; the list **Talk with Claude**, above the diagram, has the buttons.

## Numbers for a program: `--json`

`--json` gives the same as `--info` in one JSON object: `boxes`, `lines`, `groups` (each with its place and its line in the code), `numbers`, `warnings` (each `{ file, line, col, text }`, as the errors), and `talk` when the file has a conversation (`remarks`, `questions`, `versions`, `locked`). Use it to compare numbers before and after, instead of reading the text.

## Pitfalls

- **` : ` needs spaces:** `a -> b : push`. `a -> b:push` is not a label.
- **`lock` is the last word before the label**, never inside it: `w -> db : acquire lock` is only text.
- **`note` is a part of the diagram** (the box with the folded corner), not a message to the user: talk with `remark` and `ask`.
- **A `{` ends its line, a `}` starts its line.** A one-line block is `{ a, b }` only where the statement allows it.
- **UML is strict:** an undeclared name is an error with "did you mean". Declare it, do not rename the user's elements.
- **Sequence diagrams take no hints:** move the line in the code to change the order. A message that takes time: `a ->> b delay=2 : m` (slanted, two rows lower); gates on the frame: `[ -> a : start()`, `a ->> ] : done`; a part: `lifeline engine[2] : Engine ref EngineStart`; one `return` in each part of an `alt`. `wombat seq.wombat --to-communication -o links.wombat` writes its communication diagram (where `a -- a` is a link to itself).
- **Do not change `js/` or `cli/` from here:** that is work on Wombat itself, with a plan and a "go ahead" (see `CLAUDE.md`).

## Where to look

| What | Where |
|---|---|
| every statement, option and command | `docs/guide/reference.md` |
| the talk in the file (`remark`, `ask`, `version`, `choose`, `lock`) | `docs/guide/start/04-talking.md` |
| checking a diagram (`--check`, `--info`, `--at`, `--diff`) | `docs/guide/start/02-checking.md` |
| the studio, folder mode and the shortcuts | `docs/guide/start/03-the-studio.md` |
| whole diagrams | `examples/*.wombat` (`deploy`, `web-app`, `checkout-talk`, the UML ones) |
| a message you do not understand | `docs/guide/problems.md` |
| a word you do not know | `docs/guide/glossary.md` |
| what comes next | `docs/plans/` |
