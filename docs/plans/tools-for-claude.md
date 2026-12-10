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
