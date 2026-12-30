# `place` next to a node that holds other boxes

Written from the ToReplyMe project (December 2026), while drawing `diagramas/antigo/deploy-front-transversal.wombat`: a `diagram uml deployment` with 21 boxes, 23 lines and 8 groups.

## What happened

The box `destino` (a plain node) landed between `/r/<token>` and `Cloudflare`, and its line crossed the line `middleware -- cloudflare`. To move it, I tried:

```
place destino below vercel
place destino left of vercel
place cloudflare below easypanel
```

Each one failed with `error: "vercel" is not an element of this diagram.` `vercel` and `easypanel` are nodes declared with a block (`node vercel "Vercel" <<cloud>> { ... }`). For UML they are elements, nodes like any other, and lines can end at them (`navegador -- vercel` works). The error says the opposite.

The order of the artifacts inside the execution environment did not change the picture: six orders gave the same numbers.

## What would change in Wombat

- `place` and `rank same` accept a node or environment with a block, as they accept a plain node, and move the whole block.
- If that cannot be done, the error should say why ("vercel holds other boxes: place a box inside it, or a box next to it"), without saying that it is not an element.

## What changes in the project

Nothing: the diagram has 2 crossings, and both read well.

## How it turned out (0.52.0)

- `place` and `rank same` take any group: a node or environment with a block, a package, a component, a group of a free diagram. It works in every kind of diagram that has hints.
- `below` and `above` keep the whole block below or above. `left of`, `right of` and `rank same` put the first box of the group on the row of the other, and the block moves whole to its side.
- The three hints of this note were tried again in `deploy-front-transversal.wombat`. `place destino below vercel` and `place cloudflare below easypanel` do what they say. `place destino left of vercel` gets a warning and is left out: the flow goes to the right, and a box inside `vercel` has a line to `destino`.
- What still cannot be done says why: `align` with a group, a hint between a box and the group that holds it, an empty group, a lane or a pool.
- Found on the way: the last step of the layout, which brings two boxes joined by a line closer, could undo a `place left of` with no warning. It no longer does.
- No picture of the tests changed.
