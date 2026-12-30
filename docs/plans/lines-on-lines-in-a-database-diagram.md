# Two fk lines drawn on top of each other

Written from the ToReplyMe project (December 2026), while drawing `diagramas/novo/der-conta-acesso.wombat`: a `diagram db physical` with `direction=down`, 23 boxes and 25 lines.

## What happened

With one order of the tables, `--check` warned:

```
warning: the lines tenants_users -- tenants (line 74) and user_source_access -- users run on top of each other for 8 pixels: they read as one.
```

The warning was right, and it named the lines. But the layout made the overlap by itself, with no `place`, `rank` or `align` in the file. `users` and `tenants` are in the same row, and both send lines down through the same corridor: the line from `tenants` ends its horizontal run in the column where a line leaves `users`.

What I tried:
- moving `user_source_access`, `tenants_users`, `one_time_tokens` or `tenants` in the file: the overlap stayed;
- `place user_source_access below tenants_users` (it was already on a lower row): same numbers;
- moving `instances` and `tenant_widgets` to before `access_tokens`: the overlap went away, with 3 crossings in place of 2. The diagram uses this order.

**To see it again:** in `diagramas/novo/der-conta-acesso.wombat`, move the blocks `table instances` and `table tenant_widgets` back to right after `tenant_relationships`.

## What would change in Wombat

- The router gives another track (or another end point) to one of the two lines when they would share a stretch, as a last step after the corridors are filled.
- Or the warning gives a hint, as the one for crossings does: "change the order of the boxes in the row".

Recommendation: the first. The order that solves it was found by trial.

## What changes in the project

Nothing: the diagram is already clean.

## How it turned out (0.54.0)

- **The cause:** the tracks of a corridor were put in order by swapping neighbors only. Two lines that needed to change places, with other lines between them, never did.
- Now, as the last step, one of the two moves to any track that ends the overlap with the fewest crossings. In the diagram of this note, with the old order of the tables, the overlap is gone, with 3 crossings in place of 2 (the overlap was hiding one).
- **It was not only for big diagrams.** Four boxes were enough: `a -> d`, `a -> c`, `b -> d`, `b -> c`. There, each line arrives in the column where the other one leaves, and no order of the tracks solves it. In that case the end of one line moves 6 pixels on its box.
- Measured on 2500 random diagrams with groups: 42 overlaps before, 0 now. The crossings went from 3497 to 3545, about 1 in 70: most overlaps were hiding one.
- It acts only where two lines would be on top of each other. No picture of the tests changed.
