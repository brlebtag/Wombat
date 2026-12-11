# Notes from a deployment diagram in another project

Written from the ToReplyMe project (December 2026, Wombat 0.30.0), while drawing `diagramas/deploy-atual.wombat`: 26 boxes, 19 lines, 16 groups, a `diagram uml deployment` of a system with a dozen containers. Nothing here is built; it is for the session of Wombat itself to weigh.

## What happened

1. **`crossings 1`, but which lines?** `--check` and `--info` both said `crossings 1`. Neither named the two lines, so the only way to find them was to look at the PNG (2660×1328) and search by eye. For Claude, the number points somewhere it cannot read.
2. **One artifact, written as two elements.** In a deployment diagram a communication path goes between nodes, so a line cannot end at an artifact. To draw "the browser talks to `realtime-service`" I wrapped each container in its own execution environment that holds only that artifact, six times:

   ```wombat
   environment nodeRt "Node 20" {
     artifact realtime "realtime-service" <<container>>
   }
   navegador -- nodeRt : WebSocket
   ```

   It is correct UML and it reads well, but the name to use in the lines (`nodeRt`) is not the name of the thing (`realtime`), and the file says the same thing twice for each service.

## What would change in Wombat

**First, the crossings by name** (the most useful for Claude: an answer that reads without the picture):
- `--check` lists the lines that cross, with their lines in the code: `crossing: navegador -- nodeRt (line 79) × site -- vercel (line 80) at 215,640`.
- `--json` gives the same in `numbers.crossings` as a list, not only a count.
- The same for `bends` above a limit, if it helps: which line bends most.

**Second, a shorter environment with one artifact** (less written twice), one of:
- `environment nodeRt "Node 20" artifact=realtime "realtime-service" <<container>>`, which draws the same as today;
- or accepting `navegador -- realtime` when `realtime` is the only artifact of its environment, drawing the line to the environment and saying so in a note of `--check` (not an error).

The first keeps UML strict; the second is shorter but bends the rule. Recommendation: the first.

## What changes in the project

Nothing: the diagram stays as it is. If the short form comes, the file can lose six blocks.

## Still open

- Whether the crossing list belongs in `--check` (always) or only in `--info`.
- Whether the short environment is worth it, or whether a `container` keyword for Docker deployments would be a better word for this case.

## How it turned out

### The crossings by name (0.43.0)

- `W.measure` (`js/check.js`) keeps, beside the count, which two lines cross and the point where they meet.
- `--check` prints one line per crossing, the first ten (then "and N more"): `crossing: inStock -> pack (line 24) × reject ..> Customer (line 31) at 717,320`. `--info` lists them all, and `--json` has `crossings`, a list of `{ lines, at }`. `numbers.crossings` stays a count, so the programs that read it (the Weasel) do not break.
- The answer to the first open question: in `--check`, always, as the plan proposed. It is what Claude reads first.
- The bends by name were left out: no one has needed them yet.
- The output of `--check` and `--json` changed on purpose: 4 references of `test/ref/commands` were written again, with only lines added. No picture changed.

### The short environment (0.44.0)

- **Nothing new was needed.** Wombat already reads a block on one line: `environment rt "Node 20" { artifact realtime "realtime-service" <<container>> }` is the same as the block on three lines. That is the shorter form the plan asked for, and it keeps UML strict.
- **The lines can use the name of the thing.** The note said a line could not end at an artifact. In 0.43.0, `browser -- realtime` is drawn to the artifact inside its environment, with no error (it may have been so in 0.30.0 too: the note's first try was not kept). So the name in the lines can be the name of the service.
- Neither was written in the guide. The deployment page now has "Many containers, written short", with a picture of three containers on a Docker host, and the one-line block in its table.
- The second option of the plan (a line to an artifact drawn to its environment) was not built: lines to the artifact already read well, and the plan recommended against bending the rule.
