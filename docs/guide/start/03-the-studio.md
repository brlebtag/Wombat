# The studio

The studio is the page of Wombat: the code on one side, the diagram on the other, drawn again a moment after each change. Open it online at <https://brlebtag.github.io/Wombat/>, open `index.html` straight from the disk, or run `npm run web` and go to `http://localhost:5321`. It needs no installs, and from the disk no internet either.

## The screen

- **At the top:** the menus (File, Edit, View, Help), the three views (Code, Split, Diagram) and **Download**.
- **On the left:** the list of your diagrams, the code with colors, and under it the messages (errors and warnings). A click on a message goes to its line.
- **On the right:** the diagram. With errors, the last good picture stays, faded, until you fix them. Above it, when the file has a conversation with Claude, the list **Talk with Claude** (see below).
- **At the bottom:** the problems (a click goes to the next one), the numbers of the layout (crossings, bends…), the line and column of the cursor, and the zoom.

## Your diagrams, in this browser

The page keeps many diagrams in this browser. The list above the code shows them; its buttons make a new one, rename it, delete it, and download all of them as a `.zip`.

- **File › New diagram** (`Alt+N`) starts with two boxes and a line.
- **File › Open files** (`Ctrl+O`) reads `.wombat` files from the disk: each one becomes a diagram of the list.
- **File › Examples** opens an example as a diagram of your own, to change as you like.
- **A link with a diagram** opens it too. The address carries the code after a `#` (`…/Wombat/#code=…&name=…`), so it is not sent to any server. The diagram comes in beside yours, with the name of the link. If you open the same link again, it only shows that diagram. If you changed it, the link's diagram comes in again with a new name (`start-first 2`), and yours stays. In folder mode the page only says that the link opens on the page without a folder.
- **File › Copy a link to this diagram** makes such a link for the diagram on the screen and puts it on the clipboard, to send to someone. On the command line, `wombat file.wombat --link` prints the same link.
- **File › Download all as .zip** keeps a copy of all of them. Do it now and then: another browser, or a private window, does not see the diagrams of this one, and cleaning the browser's data deletes them.

The code you wrote on the page before version 0.6.0 is the first diagram of the list, "My diagram".

## The three views

**Code** (`Alt+1`) shows only the code, **Split** (`Alt+2`) the code and the diagram side by side, **Diagram** (`Alt+3`) only the diagram. In Split, drag the line between them to give one more room; a double click puts it back.

The zoom is at the bottom right, and in the View menu. **Fit** (`Ctrl+0`) makes the whole diagram fit in the view, never bigger than its real size; `Ctrl+1` shows it at its real size; `Ctrl+=` and `Ctrl+-` zoom in and out, and so does `Ctrl+wheel` on the diagram.

## From the diagram to the code, and back

- **A click on a part** of the diagram goes to its line in the code.
- **The cursor on a line** lights up, in orange, the part that the line draws.
- **Dragging a box** beside another one writes a hint in the code. While you drag, a small label says the hint, for example `place api below db`: the nearest box, and the side you are on. When you let go, the line goes at the end of the code (or in place of the box's own `place` line, if it has one), and the diagram is drawn again. `Ctrl+Z` takes it back, also in the Diagram view.

Dragging works with the boxes whose names are in the code (not with the notes that have no name), and not in sequence diagrams, where the order of the code is the order of time. A `place` line with `lock` at the end stays as it is: the page says so, and writes nothing.

## The themes

**View › Theme** has **Light** (the default), **Dark**, and **System**, which follows the computer. The theme changes only the studio: the diagram is the same picture in every theme, as on the command line.

## Folder mode: working with Claude

```
npm run web -- --dir diagrams/
```

The list then shows the `.wombat` files of the folder `diagrams/` (and of the folders inside it), and the name of the folder appears at the top. What you change on the page is saved in the file a moment later. What another program saves there, as Claude writing a diagram, appears on the page at once: the diagram is drawn again, and `Ctrl+Z` takes the change back if you do not want it. A new file in the folder joins the list.

So Claude writes and checks through the code (`--check`), and you look and correct through the page. The server answers only this computer.

## Talk with Claude

When the file has `remark`, `ask`, `choose` or `lock` lines (the chapter [talking with Claude](04-talking.md) explains them), a list appears above the diagram. The ▾ at its left folds it.

- **For Claude:** your remarks that Claude has not done yet, and the answers Claude has not read. The boxes they name glow in the diagram.
- **Done:** a remark that Claude did, with what it did. **Looks good** deletes the line; **Not yet** takes `done` out, and the remark goes back to Claude.
- **Question:** a question of Claude's. **Yes**, **No** or **Answer…** write `answer=` on its line.
- **Versions:** a button for each version; a click writes `use=` on the `choose` line, and the diagram shows that version.

A click on a line of the list goes to its line in the code; the mouse over it lights up its boxes. Every button writes in the code, and `Ctrl+Z` takes it back. A button that would write on a locked line is off, and the numbers of the locked lines have a mark at their left.

**A remark for Claude:** a right click on a box (or a group) opens **A remark on …**; `Alt+M` (Edit › A remark for Claude…) makes one on the part of the cursor's line; the **Remark…** button makes one on the whole diagram. The remark goes at the end of the code.

## Help

`F1` opens **the language in one minute**: the statements on one page. `Shift+F1` (or `Ctrl+?`) opens the list of shortcuts, with a search. `Esc` closes them.

## The shortcuts

| Keys | What they do |
|---|---|
| `F1` | the language in one minute |
| `Shift+F1`, `Ctrl+?` | the list of shortcuts |
| `Esc` | closes the panels and the menus; while dragging, puts the box back |
| `Alt+N` | a new diagram (in folder mode, a new file in the folder) |
| `Ctrl+O` | opens `.wombat` files from the disk |
| `Alt+PageUp`, `Alt+PageDown` | the diagram before or after in the list |
| `Ctrl+S` | downloads the picture as SVG |
| `Ctrl+Shift+S` | downloads the picture as PNG, at twice the size (the same bytes as `-o file.png -s 2`) |
| `Alt+1`, `Alt+2`, `Alt+3` | the views Code, Split and Diagram |
| `Ctrl+=`, `Ctrl+-` | zoom in, zoom out |
| `Ctrl+1` | the real size (100%) |
| `Ctrl+0` | fits the diagram in the view |
| `Ctrl+wheel` | zooms, on the diagram |
| `Ctrl+Z` | undoes |
| `Ctrl+Y`, `Ctrl+Shift+Z` | redoes |
| `Tab` | two spaces; with lines selected, moves them right |
| `Shift+Tab` | moves the lines left |
| `Enter` | a new line with the same indent (two more spaces after a `{`) |
| `Ctrl+/` | turns the lines into comments (`#`), or back |
| `Ctrl+D` | copies the line (or the selected lines) below |
| `Alt+Up`, `Alt+Down` | moves the line (or the selected lines) up or down |
| `Ctrl+A` | selects all the code |
| `Ctrl+G` | goes to a line, by its number |
| `F8`, `Shift+F8` | the next or the previous error or warning |
| `Alt+M` | a remark for Claude, on the part of the cursor's line |
| `Click` | on a part of the diagram: goes to its line |
| `Drag a box` | beside another box: writes a hint |
| `Right-click a box` | a remark for Claude on that box |

On a Mac, `⌘` takes the place of `Ctrl`, and `⌥` of `Alt`.

Next: [talking with Claude in the file](04-talking.md).
