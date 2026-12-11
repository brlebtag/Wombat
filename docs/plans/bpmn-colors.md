# BPMN colors, like Bizagi

Today a BPMN diagram is black and white: every event, task and gateway has the same ink. Many people know BPMN from Bizagi Modeler, where each kind of element has its own color: a green start, a red end, blue tasks, yellow gateways. The colors help a reader find the starts, the ends and the decisions at a glance.

This plan adds a palette for BPMN, written on the first line:

```
diagram bpmn "An order" colors=bizagi
```

## What the sources say

Bizagi's [guide to BPMN](https://www.bizagi.com/en/blog/guide-to-bpmn) draws its pictures as SVG files, so the colors can be read exactly from them. (Bizagi's help site, which would describe the colors of the Modeler itself, asks for a login: these are the colors of Bizagi's own pictures of BPMN.)

| Element | Fill | Line | Width |
|---|---|---|---|
| start event | `#effccc` pale green | `#62a516` green | 3 |
| intermediate event (and a boundary event) | `#fdfdfa` off-white | `#c4c09b` beige | 3 |
| end event | `#f8dadb` pale pink | `#9b1302` dark red | 3 |
| task, sub-process, call | `#fafaff` near white | `#217ba3` blue | 3 (a call: thicker) |
| gateway | `#fffde2` pale yellow | `#a8a51a` olive (its mark too) | 3 |
| pool and lane | none; the name strips `#f1f1f1` (pool) and `#f6f6f6` (lane) | `#8b8b8b` grey | 1.5 |
| sequence flow | — | `#8b8b8b` grey, its arrowhead filled grey | 1.5 |
| texts under the shapes | — | `#595959` grey | — |

The sign inside an event (a letter, a clock) takes the color of its line. Bizagi's pictures have no data objects, stores, messages, groups or notes. For these, I propose colors in the same family:

| Element | Proposal |
|---|---|
| data object, data store | fill `#fafaff`, line `#8b8b8b` (grey, as they are not steps) |
| message flow | dashed `#8b8b8b` |
| group, note | line `#8b8b8b` |

## What changes in Wombat

- **A diagram option, `colors=bizagi`**, for `diagram bpmn` only. Without it, nothing changes: today's diagrams keep their picture.
- **Each element's own options win:** `task check "Check" fill=#ffeecc` keeps its fill, with the palette on the rest. A `style` works as today.
- **The palette is a table** in `js/bpmn/draw-bpmn.js`, by kind of element, so another palette can come later with one more table (`colors=…`).
- **The lines are thicker** (3 instead of 1.2) on events, tasks and gateways, as in Bizagi: the shapes grow by nothing, the line is drawn inside them.
- **The page:** a choice in the menu of the BPMN example? I recommend no button: the option is written in the code, as `frame=on` is.
- **The guide:** a paragraph and a picture in the BPMN part of chapter 10; the reference, the CLI and page help, the skill.

## The prototype

The order process and the insurance claim of chapter 10, with `colors=bizagi`, down and right, next to Bizagi's pictures. The user looks at them and decides, among other things, whether the lines of 3 pixels are too heavy at Wombat's sizes (Bizagi's symbols are larger).

## What is still open

- **The name:** `colors=bizagi` says where the colors come from. A neutral name (`colors=classic`, `colors=soft`) avoids using a company's name in the language. I recommend `colors=bizagi`, as people know the look by that name, unless you prefer a neutral one.
- **The width of the lines:** 3 as Bizagi, or 2, lighter at Wombat's sizes. The prototype decides.
- **The colors of data, stores, messages, groups and notes,** which Bizagi's pictures do not show: the grey proposed above.
- **The other diagrams:** the flowchart could have a palette too (a green start, a red end). Later, if asked.

## Sources

- Bizagi, [A guide to BPMN](https://www.bizagi.com/en/blog/guide-to-bpmn), and the SVG pictures it embeds (the symbols, the events, the activities, the gateways and the loan request): the colors above.

## How it turned out (0.27.0)

- **`colors=bizagi`** on the first line of `diagram bpmn` (`colors=none` is the default). In `js/bpmn/bpmn.js`, at the end of the build, `colorsOf` fills the look of each element from the table `BIZAGI`, where the code left it empty: the element's own options and its style win. The drawing did not change, except the pools and lanes, which paint the strip of their name, and the width of the line of a pool and an open sub-process, which now follows the look.
- **The colors** are the ones of the table above. The open questions were decided this way:
  - **the name:** `bizagi`, as people know the look by that name;
  - **the width of the lines:** 2 on starts, tasks and gateways, and 1.6 on the double ring of an event in the middle: 3 pixels, as in Bizagi's pictures, were too heavy at Wombat's sizes, and the two rings of an event ran together;
  - **data, stores, notes, groups and messages:** grey, as proposed.
- **Not done:** the dashed lines between lanes of Bizagi's pictures (the lanes keep a solid grey line); a palette for the flowchart.

No picture of before changed.
