# A Wombat diagram in a Weasel film

Stage 12 of [what is missing](what-is-missing.md), the second bridge. The Weasel makes films; a film that explains a system often needs its diagram. The idea: a film names a `.wombat` file, and the Weasel shows its picture, drawn by Wombat, so the diagram in the film is always the one in the code.

## How the Weasel calls its siblings today

The Weasel 1.146.0 plays a Ferret track in a film (`audio trilha "musica/floresta.ferret"`). Its `cli/trilha.js`:

- finds the Ferret: the variable `WEASEL_FERRET`, or a folder `Ferret` next to the Weasel's;
- runs `node ferret.js file.ferret -o x.wav --json -q` and reads one JSON answer: what it wrote, or the error with its file, line and column;
- keeps the result in `.weasel-cache/ferret/<md5>.wav`, where the md5 is the text of the file plus the version of the Ferret: the same music is never made twice, and a changed one is another file.

The same road works for Wombat, so most of the work is in the Weasel, and Wombat's part is small.

## Wombat's part (this plan)

`node cli/wombat.js diagram.wombat -o x.svg --json -q` already writes the picture and prints its numbers as JSON. Two things are missing for a program that calls it:

1. **With `--json`, a diagram with errors also answers in JSON**, on the standard output: `{ "file", "version", "errors": [{ "file", "line", "col", "text" }], "warnings": [...] }`, and the exit code 1. Today the errors go only to the error output, as text, which a program must parse.
2. **The JSON names the picture it wrote:** `"picture": "x.svg"`, with its `width` and `height` (already there).

Both act only when `--json` is written: nothing changes for anyone else. The reference gets a short section, "From another program", with the command and the answer.

## The Weasel's part (its own plan, in the Weasel)

A proposal, to be written in the Weasel's plans (in Portuguese, as the Weasel's are) when you give the go-ahead there:

- `image diagrama "docs/loja.wombat" 40,60 w=600` (or the word the Weasel prefers): a picture made by Wombat, as an SVG, placed like an image.
- `cli/wombat.js` in the Weasel, beside `cli/trilha.js`: the variable `WEASEL_WOMBAT` or a folder `Wombat` next to the Weasel's; the cache `.weasel-cache/wombat/<md5>.svg` (the text plus Wombat's version); an error in the diagram is an error in the film, with the line of the `.wombat`.
- In the editor (the server with `--dir`), `/__dir/wombat` draws it, as `/__dir/ferret` plays the music.

## What is still open

- **The Weasel's word** for it (`image`, `diagram`, or `actor` with a `.wombat`): the Weasel's plan decides.
- **SVG or PNG:** I recommend SVG, which the Weasel can scale without blur; PNG if the Weasel's video path needs pixels.

## Recommendation

Build Wombat's part now (a small version). The Weasel's part waits for your go-ahead in the Weasel, as it changes another project.

## How it turned out (0.30.0)

- **Wombat's part is built:** with `--json`, a diagram with errors answers `{ file, version, errors, warnings }` on the standard output (each error with `file`, `line`, `col`, `text`), exit code 1; with `-o`, the JSON starts with `picture`, the file written. Without `--json`, nothing changed. Tested in `test/commands.txt` (`json-error`, `json-picture`); the reference has "From another program".
- **The Weasel's part** is the proposal above. It waits for a go-ahead in the Weasel.
