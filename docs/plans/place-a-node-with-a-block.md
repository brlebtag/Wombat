# `place` next to a node that holds other boxes

Written from the ToReplyMe project (December 2026), while drawing `diagramas/antigo/deploy-front-transversal.wombat`: a `diagram uml deployment` with 21 boxes, 23 lines and 8 groups. Nothing here is built; it is for the session of Wombat itself to weigh.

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
