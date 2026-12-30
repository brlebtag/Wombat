# Line texts drawn inside a group, far from their lines

Written from the ToReplyMe project (December 2026), while drawing `diagramas/antigo/deploy-whatsapp.wombat`: a `diagram uml deployment` with `direction=down`, 21 boxes and about 25 lines.

## What happened

One version of the file had an execution environment `n8n` with five artifacts, and lines that started at the environment itself (`n8n -- postgres : SQL e gatilhos`, `n8n -- realtime : POST /broadcast`, `n8n -- erp : callback de entrega`, `n8n -- whisper : STT`). In the picture, those lines leave the bottom border of `n8n`, but their texts were drawn **inside** the `n8n` box, in its empty middle, far from any line. Reading the picture, "SQL e gatilhos" and "POST /broadcast" seemed to belong to nothing.

`--check` said `texts on things 0` and gave no warning, because the text did not touch a box, only the empty part of a group.

**To see it again:** in `diagramas/antigo/deploy-whatsapp.wombat`, put back five artifacts in the environment `n8n` (recepção, envio, telas, saúde, motor) and start the lines above at `n8n` and not at the artifact.

## What would change in Wombat

- The text of a line goes on a stretch of that line outside every group the line does not belong to (here: below the border of `n8n`, where the line runs).
- `--check` counts a line text that is farther than some pixels from its own line, as `texts away from their line`, and names it.

## What changes in the project

Nothing: the diagram now has one artifact in `n8n` and a note, with 0 crossings.

## How it turned out (0.53.0)

- **The cause:** a line to a group is laid out to a box inside it, then cut at the border. When its text was on the part that was cut, the text stayed behind.
- Now such a text goes beside the part of the line that is seen, as near its middle as it can, where it touches no box, line, border, group name or other text. In the WhatsApp diagram of this note, all the texts are beside their lines.
- The same was happening in Wombat's own examples: "rejection" in `order-process` was alone inside the pool Customer, and "start" and "resume" in `uml-state-border` were inside the state, away from the arrows. Six pictures of the tests changed, all for this reason.
- `--check` warns about a text more than 40 pixels away from its line, by name. The line of numbers did not get a new count: the warning already says which text and how far.
