# Machinations diagrams

[Machinations](https://machinations.io/learn/machinations-fundamentals) is a way to draw the economy of a game: where the gold comes from, where it is kept, what spends it, and what changes the speed of all that. It was made by Joris Dormans for his research on game mechanics, and today it is the web tool machinations.io. This plan adds a new kind to Wombat, `diagram machinations`: you write the parts and how they connect, and Wombat places them.

**Wombat draws the diagram; it does not play it.** The tool of machinations.io also runs the diagram step by step. That is a different work (a simulator), left for the last stage, with its own go ahead.

Read for this plan (30/12/2026): the pages of [machinations.io/docs](https://machinations.io/docs) on nodes, connections, triggers, gates, delays, registers, end conditions and labels, and the pictures of their examples. Not read: the original tool of Dormans, whose marks (`*`, `s`, `p`, `&`) are older.

## What it looks like

The shooter of their guide, "How to read a diagram": the player shoots one bullet per step, and reloads 25 when the clip is empty.

```text
diagram machinations "Shooter"
source reload "Reload" auto
pool clip "Ammo clip" start=25
sink shoot "Shoot" auto

reload -> clip : 25
clip -> shoot : 1
clip ..> reload : ==0
```

One line that changes the rate of another line:

```text
diagram machinations "A mine that grows"
source mine "Mine" auto
pool gold "Gold"
converter build "Build a cart" click
pool carts "Carts"
end rich "Rich"

mine -> gold id=dig : 1
gold -> build : 10
build -> carts : 1
carts ..> dig : +1        # each cart adds 1 to the rate of the line "dig"
gold ..> rich : >=100
```

## The words

### The nodes

Each is declared with its word, a name, a text and its options. The text goes below the symbol.

| Word | What it does | The symbol |
|---|---|---|
| `source` | makes resources | a triangle pointing up |
| `sink` | takes resources out (`drain` in older guides) | a triangle pointing down |
| `pool` | keeps resources | a circle, with the number of `start=` inside |
| `gate` | shares resources out, by rule or by chance | a diamond; with `random`, a die inside |
| `converter` | turns some resources into others | a triangle pointing along the flow, with a bar across it |
| `trader` | swaps two kinds of resource between two owners | two wedges, one each way, with a bar across them |
| `delay` | holds each resource for some steps | a circle with an hourglass |
| `queue` | the same, one resource at a time | a circle with an hourglass and a dot before it |
| `register` | a value worked out from others | a square with *fx*; with `click`, an up and a down arrow |
| `end` | stops the game | a square inside a square |

- **When it acts,** one word: `auto` (every step: a bolt), `click` (the player clicks: a pointer), `enable` (once, when it becomes active: a power sign). With no word it is passive, and has no mark: another node makes it act.
- **How it moves,** on a pool: `push` (one chevron to the right). `all` on a pool, a gate or a sink: all or nothing (two chevrons). Pulling what there is, the usual way, has no mark.
- **Colors:** `resource gold fill=…` names a kind of resource, and `of=gold` on a node or a line gives it that color. The usual look (`fill=`, `stroke=`, `style`) works too.
- `group`, `note`, `rank`, `place` and `align` as in the other kinds. It goes to the right by default, as their diagrams do.

### The lines

| Line | What it is |
|---|---|
| `a -> b : 3` | a **resource connection**, a solid arrow: resources move. After the colon, how many |
| `a ..> b : +1` | a **state connection**, a dashed arrow: the state of `a` changes or allows `b` |
| `a ..> dig : +1` | the same, to the line named `id=dig` |

How many, on a solid line: `3`, `D6`, `2D6+1`, `25%`, `all`, and with a time, `5 every 60`. No text means 1, and nothing is written.

What a dashed line says:

| Text | Meaning |
|---|---|
| none, or `failed` | a trigger: `b` acts when `a` acts; `failed`, when `a` tried and could not |
| `>=6`, `<3`, `==0`, `!=0`, `1..5` | `b` is active only while the number of `a` says so |
| `+1`, `-2`, `+1/3` | each change of `a` changes `b` by that much |
| `=` | the value of `b` becomes the value of `a` |
| `+1i` | changes the time of a line (the "every"), not how many |
| `a`, `price` | into a register: the name the value has in the formula |

A text in quotes after it is only a label: `mine -> gold : 3 "Dig"`.

### The checks

Errors: nothing goes into a source; nothing but dashed lines leaves a sink or touches an end; a dashed line to a name that is no node and no line; a text the tables above do not have (`+-1`), with what to write. Warnings: a converter with no way in or no way out; a trader without two ways in and two out; a random gate whose chances add to less than 100% (the rest is lost); `%` mixed with whole numbers on one gate; a passive node that nothing makes act; an `end` no line reaches.

## The hard part: a line that ends on a line

No kind of Wombat has a line that ends in the middle of another one, and here it is the heart of the diagram: the feedback of an economy is a dashed line to a rate.

**The idea: the rate is a small box.** machinations.io itself writes the rate in a pill on the line. So `mine -> gold : 1` becomes, for the layout, `mine -> [1] -> gold`, and the dashed line goes to the pill. The layout then sees only boxes and lines, which it already knows how to place.

**A first try,** with the Wombat of today: the "composite example" of their page on state connections (7 nodes, 3 rates, 4 dashed lines, two of them to a rate) written as a `diagram free`, with the pills by hand. It came out with no crossings, 905×157.

Two things in it were not good, and the prototype has to solve them:

- the dashed line enters the pill on the same side as the solid one, so they look like two flows that meet. It should enter from above or below;
- the solid line bends at the pill (E to F). It should go straight through.

And one it did not show: a dashed line that goes **back** (the carts to the mine), which most real economies have.

## Stages

1. **The prototype** (`.claude/prototypes/machinations/`): five diagrams, written by hand as boxes and pills: the shooter, the composite example, the mine that grows, a loot gate with five chances, and a bigger economy (about 20 nodes, with feedback). Measure crossings, bends, overlaps and time, with a pill on every line against a pill only on the lines something points to. The user looks at the pictures.
2. **The first version:** `source`, `sink`, `pool`, `gate`, `converter` and `end`; `auto`, `click`, `enable`, `push`, `all`; both kinds of line, with a line to a line; the checks. The guide gets a folder `economy/`, with a page; the reference, the help and an example on the page.
3. **The rest:** `trader`, `delay`, `queue`, `register`, `resource` with `of=`.
4. **Playing it** (only if wanted): `wombat game.wombat --play 20` prints a table with the number in each pool at each step. The dice come from a `seed=` written in the file, so the same file still gives the same answer. It needs a plan of its own: the order in which things happen inside a step has to be read with care.

## What is still open

- **The name of the kind.** `diagram machinations`, or `diagram economy`. Recommendation: `machinations`, the name people look for. It is also the name of a product, so the guide says that Wombat is not theirs, and the symbols are drawn anew from their meaning, not copied from their files.
- **A pill on every line, or only where it is needed.** Recommendation: on every line with a text, as the tool does; the prototype says what it costs in width.
- **The look.** Recommendation: the colors of Wombat, plain, with color only from `resource`.
- **Personas** (a node that acts by the chance of a simulated player) and formulas checked in a register. Recommendation: not drawn; a formula is a text.
- **Reading a file of machinations.io.** Not studied. Recommendation: later, if asked.

## Recommendation

Go ahead with the prototype (stage 1). The symbols and the words are simple work; the line that ends on a line decides if the pictures are good, so it comes first.

## How it turned out

**Stage 1, the prototype** (`.claude/prototypes/machinations/`). The five diagrams (the shooter, the composite example, the mine that grows, the loot gate, and a village with 20 nodes and 21 lines, 7 of them dashed) are written in the language of this plan and read by a small reader. Nothing in `js/` changed: the layout has a hook for a kind that adds to it, as BPMN uses for its boundary events, and it was enough.

The idea of the plan works: the rate is a small box, and the dashed line ends on it. What the prototype added:

- **The dashed line turns.** It runs beside the pill and then turns into it, from above or below (from the left or the right, when the diagram goes down). Both sides are tried, one line at a time, and the one with the better numbers stays. Without this, a dashed line that goes back meets the arrow of the solid line, head to head, and cannot be read.
- **Two dashed lines to one rate** run at two distances, and do not touch.
- **The resources go forward.** The solid lines decide the direction first; a dashed line that would close a circle is laid out backwards. So the feedback goes around the flow, not the other way.
- **Solid lines pull more** than dashed ones (8 to 1), so the flow stays straight.
- **A gate lets its lines out at one corner,** and each rate stands in line with its pool.
- **When the diagram goes down,** the texts go to the right of the symbols and the converter points down.

The numbers, with a pill on every rate, or only on the rates that a dashed line changes:

| Diagram | Every rate | Only the changed ones | Crossings (both) |
|---|---|---|---|
| shooter | 351×144 | 271×146 | 0 |
| composite | 698×236 | 649×236 | 0 |
| mine | 492×272 | 415×272 | 0 |
| loot | 420×600 | 345×600 | 0 |
| village | 1286×522 | 1115×522 | 1 |

No line passes over a box, on another line or on a text. The village takes about 25 ms, because each of its four lines to a rate asks for one more layout; the others take 1 to 4 ms. Two runs give the same file.

**A pill on every rate** is still the recommendation. It is 8% to 30% wider, but a number on its line cannot be taken for the text of the dashed line beside it, and it is how the tool draws it.

For stage 2: in a diagram that goes down, the pointer of a `click` converter touches its corner; and the time of a big economy with many lines to rates has to be measured (a limit on the sides it tries, if needed).

**Stage 2, the first version (0.50.0).** `source`, `sink`, `pool`, `gate`, `converter` and `end`, both kinds of line, a dashed line to a line by its `id=`, with a pill on every rate, as the user chose. The code is in `js/machinations/`; the layout did not change, and no picture of the other kinds moved.

What changed from the prototype:

- **The marks have their own room.** A dashed line could pass over the bolt of a node; the box of a node now holds its mark. The pictures got up to 15% wider (the shooter: 351 to 405; the village: 1286 to 1364). The pointer of a converter no longer touches its corner when the diagram goes down.
- **A big economy.** Trying both sides of each dashed line took 20 seconds with 92 nodes and 23 lines to rates. Above a fixed size (lines to rates times all the lines, 600), the side comes from where the source of the line is, with no tries: 1.6 seconds, with 42 crossings instead of 31. Below it nothing changes; the village takes about 33 ms.
- **The pill belongs to its line** in `--info`, `--check` and on the page: the line is `mine -> gold : 1`, and a click on the pill goes to it.
- **Up and left** work too, and are among the test cases.
- **One more warning than planned:** a passive sink, converter or gate fed only by pools that do not push never does anything.

Left for stage 3, as planned: `trader`, `delay`, `queue`, `register`, `resource` with `of=`. Writing one of them now gives a message that it is not drawn yet.

**Stage 3, the rest (0.51.0).** `trader`, `delay`, `queue`, `register` and `resource` with `of=`. No picture of before moved.

What is different from the plan, after reading the pages on these nodes again:

- **`resource gold color=…`, not `fill=…`.** One color is enough: the border and the lines have it, and the inside is a light tint. Without `color=`, Wombat gives the next one of its eight.
- **A legend** under the picture says what each color is; without it, the text of a resource had no place.
- **The lines take the color by themselves,** from the node they leave or the one they go to, so `of=` goes on the nodes and only seldom on a line.
- **After a delay or a queue, the text of the line is a time:** for how many steps it holds each resource. `25%` or `all` there is an error.
- **A register** has `formula=`, written under its name, or `click` with `start=`, drawn with two arrows. Only dashed lines touch it. A formula that does not use one of its values gets a warning; the formula itself is not worked out.
- **One word more than planned:** `multiple`, on a converter or a trader, for all it can do in one step.

Not drawn: the icons of the resources, the limits of a register, the personas.

Stage 4, playing the diagram, has [a plan of its own](play-a-machinations-diagram.md), archived: Wombat makes diagrams, it does not run them.
