# Tools for Claude

While building stages 6 to 8, Claude wrote small tools on the side, outside the repository, to do by command what it was doing by eye. This plan proposes to bring three of them into Wombat. Nothing here changes a diagram.

## 1. A sheet: several pictures side by side

**What happened:** to look at the pictures of the guide, and at a diagram before and after a hint, Claude drew each one as PNG and joined them with a script of its own (`sheet.js`, in the scratch folder), about ten times in stages 7 and 8. Looking at two pictures side by side is how a change is judged; one at a time, the eye forgets the first.

**Proposal:** `--sheet` writes one PNG with the pictures side by side, the name of each under it.

```
node cli/wombat.js before.wombat after.wombat --sheet -o compare.png
node cli/wombat.js checkout.wombat --use side=all --sheet -o versions.png
node cli/wombat.js docs/guide/*.md --sheet -o guide.png
```

- several files: one picture each, in the order given;
- `--use side=all`: one picture for each version of `side` (the Weasel has `--vary variant=all`);
- a chapter of the guide (`.md`): the pictures of its examples.

**Recommendation:** yes, first of the three. It is a few lines over the PNG Wombat already draws, and it would also help the user (the studio could offer **Download all versions**).

## 2. The expected messages of an error case

**What happened:** every error case in `test/cases/errors/` lists its messages in `# expect:` lines at the top. Writing them by hand is slow and easy to get wrong (the line numbers move when the expect lines are added). Claude wrote `expect.js` to write them from what Wombat says now, and used it in every stage from 3 to 8.

**Proposal:** `node tools/expect.js test/cases/errors/x.wombat` (and `npm run test:expect`) writes the `# expect:` lines. The messages are then read, one by one, before the commit: the tool writes what Wombat says, not what it should say.

**Recommendation:** yes. It is small, and the danger (accepting a wrong message) is the same as with `npm run test:update` today, which is used the same way.

## 3. Checks of the page

**What happened:** the buttons of the studio (the talk list, the right click, the drag that writes `place`, folder mode) were checked by hand in the browser pane. Claude replaced `window.prompt` with a stand-in and sent made-up events to press the buttons, and had to change the size of the pane to take pictures of it while hidden. Each stage checked the new buttons, but nothing checks the old ones again.

**Proposal:** `test/page.html`, a page with no dependencies that opens the studio in a frame, runs a list of steps (type this code, click this button, press this key) and says which steps did not give the code expected. Any browser can open it; Claude opens it in the browser pane and reads the result.

**Open:** it does not run in `npm test` (Node has no browser, and the page gets no dependencies). Is a check that someone must open by hand worth keeping up to date? I recommend a small start: the buttons that write in the code (the talk list, the hints by dragging), where a mistake changes the user's file.

## Order

1, then 2, each as its own version, after its "go ahead". 3 waits for a decision on the open question.

## How it turned out: 1, the sheet (0.9.0)

Built on 10/12/2026.

- **`--sheet -o compare.png`** (or `.svg`) puts the pictures side by side, left to right in the order given, the name of each under it, on a gray background; a row ends at 1600 pixels (or the widest picture). It takes `.wombat` files, the `.svg` pictures that Wombat wrote, and a chapter of the guide (`.md`), for the pictures it shows. `--use side=all` draws every version of `side` (with two names, every pair). `-s`, `--crop` and `--text-curves` work as for one picture.
- **One SVG, no new drawing:** `js/render/sheet.js` (`W.sheet`) puts the SVG of each picture into the sheet as it is, moved to a whole pixel, so the PNG of the sheet has the same pixels as the PNG of each picture. The page could use it for **Download all versions**; it does not yet.
- **The messages:** `--sheet` without `-o`, with `--check` or `--info`, `--use side=all` without `--sheet`, a file without that `choose`, an `.svg` that Wombat did not write, a chapter that shows no picture: each says what to do. A file with errors prints them and stays off the sheet; the others are drawn.
- **The tests:** 7 command cases. A command case that writes into `test/out/` (`-o test/out/x.svg`) now has its file compared too: the SVG byte for byte, the PNG by its md5. The file is removed when it is the same, so `test/out/` keeps only what changed. The check of the guide from 0.8.0 found the first gap at once: the reference did not name `--sheet` yet.
- **The guide:** a section "Side by side: --sheet" in [checking a diagram](../guide/03-checking.md), a line in the versions of [talking](../guide/08-talking.md), the reference, the glossary, the help of the command line, the skill and the README.

**Not done yet:** a picture of a sheet in the guide (the pictures of the guide come from its examples; a sheet would need a new mark), and the button on the page.

## How it turned out: 2, the expected messages (0.10.0)

Built on 10/12/2026.

- **`npm run test:expect -- test/cases/errors/x.wombat`** (`tools/expect.js`) writes the `# expect:` lines of a case from what Wombat says now. It puts them where they were (or on line 2, after the diagram line; on line 1 when there is none). It names the file the way `test/regress.js` does, and it counts the lines it adds, so the line numbers are those of the file as written.
- **It prints every message:** `+` for a new one, `-` for one that went away, and nothing for the rest. The old line numbers are moved by as many lines as the expect lines grew or shrank, so a message that only moved down is not shown as new.
- **When a case fails,** `npm test` now ends with the command that writes its lines: `if the messages of now are right: npm run test:expect -- test/cases/errors/x.wombat`.
- **Checked on the 20 cases that have expect lines:** the tool put them back in the same places, with the same line numbers, and found every message the same. Only the length of the lines changed (they are cut at the first space after 90 letters), and the 79 tests passed with them. The cases in git keep their old lines; there is no reason to change them.

The danger is the one of `npm run test:update`: accepting a wrong message. So the tool prints them all, and the reference says to read them before the commit.

## How it turned out: 3, the checks of the page (0.11.0)

Built on 10/12/2026, as a small start, after the user's "go ahead" for one.

- **`test/page.html`**, opened through `npm run web` (`http://localhost:5321/test/page.html`), loads the studio in a frame and runs 12 steps. Each step starts from a small diagram, presses one thing, and compares the whole code after it with the code it should be. The steps: Looks good, Ctrl+Z after it, Not yet, Yes, No (before a `# comment`), Answer…, a version button, a locked `choose`, a drag that writes `place`, a drag that changes it and keeps its comment, a locked `place` line, and a right click with its remark. The page says "12 ok" at the top and in its title, so Claude reads one line.
- **The events are made up, and say so:** a drag is a pointer down, four moves and a pointer up; `prompt` is replaced for the step that needs it, and put back. A step is a few lines (`{ name, code, act, want }`), so a new button gets a new step.
- **Your diagrams are safe:** the diagrams of that address go aside before the run and come back at the end (also when a step fails, and after a run that did not finish, the next run puts them back first). It does not run from the disk (it cannot look inside the studio), nor with `--dir`, where it would write into your files.
- **Checked:** 12 ok in about 11 seconds. With the lock check of `writeHint` taken out on purpose, step 11 failed and showed the locked line replaced (and its `lock` gone); with it back, 12 ok. The two keys of the diagrams were the same, byte for byte, after each run. Through a server with `--dir`, the page refused to run, and the file of the folder did not change.

**Still open:** it does not run in `npm test` (Node has no browser, and the page gets no dependencies). The steps cover the buttons that write in the code; the menus, the views and the themes have no step yet.
