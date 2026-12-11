# Reading PlantUML

Stage 12 of [what is missing](what-is-missing.md), the first bridge. Many projects keep old diagrams in PlantUML (`.puml`). `wombat --from-plantuml old.puml` writes `old.wombat` next to it (or at `-o`), so an old diagram moves over with one command, and then gets Wombat's layout and checks.

## What it reads

The text between `@startuml` and `@enduml` (all of it, when they are missing). The kind of diagram is found from what the file uses, in this order: a sequence (`participant`, `->` with `:`, `alt`, `activate`), an activity (`start`, `:action;`, `if (…) then`), a state (`[*]`, `state`), a use case (`usecase`, `(Text)`), a component (`component`, `[Name]`, `interface`), a class (`class`, `interface`, `enum`, the other arrows).

| PlantUML | Wombat |
|---|---|
| **Sequence:** `participant`, `boundary`, `control`, `entity`, `database`, `collections`, `queue` (and `as`) | `lifeline` (`actor` stays `actor`) |
| `a -> b : text`, `a ->> b`, `a --> b` (a reply) | `a -> b : text`, `a ->> b`; a reply that closes a call becomes `return text` in the block of that call |
| `alt`, `else`, `opt`, `loop`, `par`, `break`, `critical`, `group`, `end` | the fragments, with their guard in `[ ]`; Wombat has no `group`: its frame is dropped and its messages kept, with a warning |
| `create`, `destroy`, `ref over a, b : Text`, `note over a : text` | `create`, `destroy`, `ref Text over=a,b`, `note "text" on a` |
| **Class:** `class`, `abstract class`, `interface`, `enum`, members in `{ }` | the same, members as UML writes them (`+ name : Type`) |
| `A <|-- B`, `A *-- B`, `A "1" o-- "*" B : text`, `-up->`, `.>` | the same arrows; the head is turned to Wombat's side (`B --|> A`), the direction words are dropped (Wombat lays out), `.>` becomes `..>` |
| **Use case:** `actor`, `usecase (Text) as U`, `(Text)`, `:Actor:`, `rectangle Shop { }` | `actor`, `usecase U "Text"`, `subject Shop { }`; `-->` between an actor and a use case becomes `--`; `.> : <<include>>` stays |
| **Activity** (the new syntax): `start`, `stop`, `end`, `:Text;`, `if (c) then (yes) … elseif … else (no) … endif`, `while (c) is (yes) … endwhile (no)`, `repeat … repeat while (c)`, `fork … fork again … end fork`, `|Lane|` | `initial`, `final`, `action`, `decision` and `merge` with guards, `fork` and `join`, `partition` |
| **State:** `[*] --> A`, `A --> B : event`, `state A { … }`, `state "Text" as A`, `A : entry / x`, `<<choice>>`, `<<fork>>`, `<<join>>` | `initial -> A`, `A -> B : event`, the state with its block and its activities, `final`, `choice`, `fork`, `join` |
| **Component:** `component`, `[Name]`, `interface`, `() I`, `package`, `node`, `database` | `component`; an interface used by a line becomes `provides` or `requires`; `package` and `node` hold their components |

**What it cannot bring over** gets a warning with its line, and the line is left out: `skinparam`, `!include`, colors, `hide`, `autonumber`, `activate` (Wombat draws activations from the blocks), dividers (`==`, `...`, `|||`), and anything it does not know.

## The checks

The `.wombat` is checked as soon as it is written, as `--from-sql` does: its errors and warnings are printed.

## What is still open

- **The kinds:** these six. Object, deployment, timing and the others later, if asked.
- **The page:** a menu item "Open a PlantUML file" could come later; for now, the command line.

## Recommendation

Build it as written, in `js/uml/plantuml.js` (a plain script, so the page can use it later), with test cases for each kind.

## How it turned out (0.29.0)

- **Built as written,** in `js/uml/plantuml.js` (a plain script, loaded by the page too, for a menu item later), with `--from-plantuml` in the command line, beside `--from-sql`.
- **The sequence diagram** keeps a stack of open calls: a reply that answers one closes it and becomes its `return`; calls nobody answered give their messages back to the level above. A fragment goes inside the calls that are open around it.
- **The activity diagram** is built as a flow with its open ends: an `if` ends in a merge, a `while` and a `repeat` come back to a merge (the one an `endif` just made, when the loop follows it), a `fork` ends in a join. A flow that stops at a join or a merge gets a final node. A decision keeps its question as its text.
- **Test:** a sample of each kind, and a sequence diagram with the things that are left out, in `test/plantuml/`; the `.wombat` written is compared in `test/commands.txt`.
- **Not done:** the old activity syntax (`(*) --> "A"`), which gets a warning; notes outside a sequence diagram; object, deployment and timing diagrams.
