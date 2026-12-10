# Your first diagram

Make a file `deploy.wombat` with these lines:

```
diagram free "Deploy"
dev -> repo : push
repo -> build -> test
test -> prod : green
```

- The **first line** says the kind of diagram (`free`) and its title.
- Each other line connects two boxes. `dev -> repo` draws a box `dev`, a box `repo` and an arrow between them. A name you use in a line becomes a box: there is nothing else to declare.
- The text after ` : ` is the **label** of the line.
- `repo -> build -> test` is a **chain**: two lines in one.

Draw it:

```
node cli/wombat.js deploy.wombat
```

Wombat writes `deploy.svg` next to the file. Open it in a browser. Wombat chose where each box goes: the arrows point down, and no two lines cross.

## Better names and shapes

A box can have a longer text and a shape. Declare it with `node`, before or after the lines:

```
diagram free "Deploy"
node dev "Developer" shape=person
node repo "Git" shape=cylinder
node prod "Production" shape=cloud
dev -> repo : push
repo -> build -> test
test -> prod : green
```

`dev` is the name you use in the lines; `"Developer"` is what the picture shows.

## When something is wrong

Change `shape=cylinder` to `shape=cylindr` and draw again:

```
deploy.wombat:3:17 error: shape=cylindr is not known. Did you mean shape=cylinder? Use one of: box, rounded, …
```

Every message says the file, the line and the column, and what to do. With an error there is no picture: fix the line and draw again.

## On the page

Open `index.html` in a browser (or run `npm run web` and go to the address it prints). Write on the left; the picture on the right changes as you type. Click a box to jump to its line in the code. The page keeps your diagrams in this browser; [the studio](07-the-studio.md) tells the rest (the menus, the views, the themes, the shortcuts).

Next: [free diagrams](02-free.md), with groups, notes, styles and the layout hints.
