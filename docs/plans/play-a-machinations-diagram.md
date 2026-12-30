# Playing a Machinations diagram

> **Archived on 30/12/2026.** Wombat makes diagrams, it does not run them. This plan is kept for reference, and nothing in it is done unless the user asks for it by its name.

Today Wombat draws the economy of a game ([Machinations diagrams](machinations.md)). This plan adds the other half: **playing it**, step by step, to see the numbers. How long until the player has 100 gold? Does the ammo ever run out? Is the raid won one time in five, or one in two?

It was stage 4 of the first plan, left for a plan of its own, because the order of things inside a step decides every number.

Read for this plan (30/12/2026), in [machinations.io/docs](https://machinations.io/docs): play modes, trigger modes, pulling and pushing, triggers, gates, state connections, activators, node and formula modifiers, delays and queues, registers, end conditions. Not done: playing a diagram in their tool to compare. The pages leave some cases open, and they are marked below.

## What it looks like

The shooter, with `sink shoot "Shoot" auto`:

```text
$ wombat shooter.wombat --play 27

step  clip
   0    25
   1    24
   2    23
   …
  25     0
  26    25
  27    24
```

(Worked out by hand with the rules below.) In step 26 the clip starts empty, so the reload acts, and there is nothing to shoot. The new bullets can be shot from step 27.

One column for each `pool`, `delay`, `queue` and `register`, in the order of the code. A line says when an `end` stops the game: `step 84: the end "Rich" (gold >=100)`. `--json` gives the same numbers to another program.

## What the player does: the `play` statement

A `click` node waits for a player, and a command line has none. So the clicks are written in the file, like everything else:

```text
play 60 seed=7 {
  click build every 10
  click fight at 1, 4, 9
  set base 120 at 30
}
```

- `play 60`: how many steps, when `--play` has no number.
- `seed=7`: where the dice start. The same file always gives the same numbers; another seed gives another game. Without it, the seed is 1.
- `click … every`, `click … at`: when the player clicks. `click build always` clicks in every step.
- `set`: the value the player gives to a `click` register.

It draws nothing: the picture stays the same, byte for byte. Without a `play`, a `click` node never acts, and the table says so.

## The rules of a step

### What their pages say

- All nodes act **at the same time** in a step.
- `auto` acts in every step; `enable` once, when it becomes active, also at the start; a passive node when a trigger reaches it.
- A **trigger**, a **change** (`+1`) and a value into a rate work **in the next step**.
- A change follows the difference: if `a` goes from 7 to 8, `+1/3` adds a third to `b`, and decimals stay. What `a` has at the start counts as a change in step 1.
- A **gate** passes on what it gets in the same step, also through many gates in a row. Without `random` it keeps the proportions over time; with it, each resource takes a chance. Under 100%, the rest is lost.
- Pulling takes what there is, up to the rate; with `all`, all or nothing.
- A trigger fires when the node got all it asked for; `failed`, when it could not. A node reached by many triggers acts once.
- A **delay** holds each one for its time; a **queue**, one at a time.
- The game stops as soon as one `end` is reached.
- If a source pushes and the pool after it also pulls, the line moves **twice** its rate.

### What Wombat has to decide

| The case | Recommendation |
|---|---|
| Two nodes pull from a pool that has not enough for both | the one declared first takes first, as every tie in Wombat |
| Can a resource that arrived in this step be used in the same step? | no, only in the next one; gates are the exception |
| When is a condition (`>=6`) looked at? | at the start of the step, with the numbers of that moment |
| When is an `end` looked at? | after everything moved, so the last line of the table shows why it stopped |
| A register that uses another register | worked out in the order they need each other; a circle is an error |
| A pool that a change would take below zero | stays at zero, with a warning the first time |
| A rate with decimals (`+1/3` on a rate of 1) | what is left over waits for the next steps: 1.33 moves 1, 1, 2, … |

Each one goes in the guide. **The numbers can differ from those of machinations.io** where their pages say nothing, and the guide has to say this too.

### The dice

`Math.random` is not allowed here. Wombat gets a small generator of its own, with whole numbers only, that starts from the seed. Each line and each gate has its own dice, started from the seed and its name, so a new line in the file does not change the luck of the others.

### Formulas

`formula="base * n"` has to be worked out now. A small reader of our own: `+ - * / %`, parentheses, comparisons, `min`, `max`, `round`, `floor`, `ceil`, `abs` and `if(test, a, b)`. Never the `eval` of JavaScript: a file from somebody else must not run code. Their tool accepts many more functions; a function Wombat does not know is an error that lists the ones it has, only when playing. The drawing still accepts any text.

## Many games at once

One game with dice says little. `--runs 1000` plays the file 1000 times, each with its own seed, and prints what matters:

```text
$ wombat village.wombat --play 200 --runs 1000

end        reached   middle step
Victory      …          …
Defeat       …          …

at the end   lowest   middle   highest
Walls        …        …        …
```

It answers the questions of balance: how often the player loses, and when.

## Checks

These are useful also when only drawing, so they join the warnings of `--check`:

- a line that moves twice: `auto` on a source and on the pool after it;
- a passive source whose only dashed lines are conditions: `>=6` allows it to act, but nothing makes it act. Today Wombat accepts it.

The second one would show in the guide's own example `machinations-states`, if a source there lost its `auto`; the examples have to be checked first.

## Where it lives

- `js/machinations/play.js`: the engine, with no picture and no page in it. It takes the model the reader already makes and gives the numbers of each step.
- `cli/wombat.js`: `--play`, `--runs`, and `--step 12`, which draws the diagram with the numbers of step 12 inside the pools.
- The page: a bar under the diagram with step, play and back; a click on a `click` node acts in the next step. The clicks can be written in the code as a `play` block, as every button of the page does.

## Stages

1. **The prototype** (`.claude/prototypes/play/`): the engine alone, and a table. It is right when it gives what their pages tell step by step: the delay (the first soldier arrives in step 6), the queue (steps 6 and 11), the hourglass, the change of a rate (`+3`, when the pool grows by 2, takes a rate of 1 to 7). Then the shooter, the mine, the loot and the village. Measure the time of 1000 games of the village.
2. **`--play`:** the `play` statement, the table, `--json`, `--step`, the formulas and the two checks; a page in the guide.
3. **`--runs`:** many games and the summary.
4. **The page:** the bar, the clicks, the numbers in the pools.

## What is still open

- **Where the clicks are written:** in the file (`play { … }`) or in the command (`--click build@5`). Recommendation: the file; the command stays short, and the page can write it.
- **Comparing with machinations.io.** The user could play two or three diagrams there and send the numbers. Not needed to begin, but it is the only way to be sure of the open cases.
- **A chart of the numbers over time.** Recommendation: not now. `--json` gives the numbers to who wants to draw them.
- **The simulated players** (*personas*). Recommendation: no.

## Recommendation

Go ahead with stage 1 only. The commands and the page are simple work; whether the numbers are right is not, and their published examples give a way to know before anything enters Wombat.
