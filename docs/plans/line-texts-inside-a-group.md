# Line texts drawn inside a group, far from their lines

Written from the ToReplyMe project (December 2026), while drawing `diagramas/antigo/deploy-whatsapp.wombat`: a `diagram uml deployment` with `direction=down`, 21 boxes and about 25 lines. Nothing here is built; it is for the session of Wombat itself to weigh.

## What happened

One version of the file had an execution environment `n8n` with five artifacts, and lines that started at the environment itself (`n8n -- postgres : SQL e gatilhos`, `n8n -- realtime : POST /broadcast`, `n8n -- erp : callback de entrega`, `n8n -- whisper : STT`). In the picture, those lines leave the bottom border of `n8n`, but their texts were drawn **inside** the `n8n` box, in its empty middle, far from any line. Reading the picture, "SQL e gatilhos" and "POST /broadcast" seemed to belong to nothing.

`--check` said `texts on things 0` and gave no warning, because the text did not touch a box, only the empty part of a group.

**To see it again:** in `diagramas/antigo/deploy-whatsapp.wombat`, put back five artifacts in the environment `n8n` (recepção, envio, telas, saúde, motor) and start the lines above at `n8n` and not at the artifact.

## What would change in Wombat

- The text of a line goes on a stretch of that line outside every group the line does not belong to (here: below the border of `n8n`, where the line runs).
- `--check` counts a line text that is farther than some pixels from its own line, as `texts away from their line`, and names it.

## What changes in the project

Nothing: the diagram now has one artifact in `n8n` and a note, with 0 crossings.
