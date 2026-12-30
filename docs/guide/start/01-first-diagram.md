# Your first diagram

Wombat draws diagrams from text. You write the parts and how they connect, one per line; Wombat places them and draws the lines. You never say where a box goes.

You need nothing to install. Choose one of the two ways:

- **The page (the studio):** open `index.html` in a browser. Write on the left; the picture on the right changes as you type.
- **The command line:** with [Node](https://nodejs.org/) 18 or newer, `node cli/wombat.js file.wombat` writes the picture next to the file.

Both give the same picture, to the last byte.

## Five lines

Make a file `deploy.wombat` (or clear the code on the page) and write:

<!-- picture: start/first -->
```wombat
diagram free "Deploy"
dev -> repo : push
repo -> build -> test
test -> prod : green
```

![Five boxes, dev, repo, build, test and prod, one under the other, joined by arrows down](../img/start/first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=HccxDoAgDEbhvaf4w84FGJi8CKYVSVCaAibe3uDy8j0uKVu6cJgI3CZa2-uI5YGPMNGGAJ39pN8-Yp-l8sKQPmhljVpjBGQTuekD&name=start-first)

- The **first line** says the kind of diagram (`free`) and its title, in quotes. When the title is wider than the diagram, the picture grows to hold it.
- Each other line connects boxes. `dev -> repo` draws a box `dev`, a box `repo` and an arrow from one to the other. A name you use in a line becomes a box: there is nothing else to declare.
- The text after ` : ` (a colon with a space on each side) is the **label** of the line.
- `repo -> build -> test` is a **chain**: two lines in one.

On the command line:

```
node cli/wombat.js deploy.wombat
```

Wombat writes `deploy.svg` next to the file; open it in a browser. For a PNG: `node cli/wombat.js deploy.wombat -o deploy.png`.

Wombat chose where each box goes: the arrows point down, and no two lines cross.

## Better names and shapes

A box can have a longer text and a shape. Declare it with `node`, before or after the lines:

<!-- picture: start/first-shapes -->
```wombat
diagram free "Deploy"
node dev "Developer" shape=person
node repo "Git" shape=cylinder
node prod "Production" shape=cloud
dev -> repo : push
repo -> build -> test
test -> prod : green
```

![The same diagram: a person for the developer, a cylinder for Git, a cloud for production](../img/start/first-shapes.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PYxNCsMgEIX3nmJwnwsEmlWh217BZl4TwTrDqIHcvhhpN4_3x8cxbBY-9DaA_B2a5PQuC4MYR28OJFGYp7IHxU1hRfJ4GFTIP2L9jeuZYmbYmNWEyT9NuK01Sv6_kjR2HT8tgzGTtrK7y08LvVpM3E1Fqa5LDxdups2A7L4&name=start-first-shapes)

`dev` is the name you use in the lines; `"Developer"` is what the picture shows. `shape=person` is an **option**: a name, `=`, and a value, with no spaces around the `=`.

## Left to right

`direction=right` on the first line turns the flow:

<!-- picture: start/first-right -->
```wombat
diagram free "Deploy" direction=right
node dev "Developer" shape=person
node repo "Git" shape=cylinder
node prod "Production" shape=cloud
dev -> repo : push
repo -> build -> test
test -> prod : green
```

![The same diagram, from left to right](../img/start/first-right.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PYxBCsMwDATvfoXwPR8IpKdCr_1CGm0TgWsJ2Q7k98UJ7WXZZYdhmVefP_R2gOIdlvSIxOJYqmieXNathqwMYuyd2JHU4JHKNhsmgxfNF-EwpfiQ-juXI0lm-HWbK1N8unI75X8qaePQ9cPtcoxkrWzh7MONXk0S91JRaujRx6kbaXUghy8&name=start-first-right)

The other directions are `down` (the default), `up` and `left`.

## When something is wrong

Change `shape=cylinder` to `shape=cylindr` and draw again:

```
deploy.wombat:3:17 error: shape=cylindr is not known. Did you mean shape=cylinder? Use one of: box, rounded, pill, ellipse, circle, diamond, hexagon, cylinder, cloud, document, person, queue, folder, note, parallelogram, documents, slanted, trapezoid, display, subroutine, delay, stored, internal, drum, loopstart, loopend, offpage, triangle, orjunction, sumjunction, parallel, bracket.
```

Every message says the file, the line and the column (`3:17`: line 3, the 17th letter), and what to do. With an error there is no picture: fix the line and draw again. On the page, the line gets a red mark, the message is under the code (a click goes to the line), and the last good picture stays, faded.

`#` starts a **comment**: the rest of the line is for people, not for Wombat.

## On the page

Open `index.html` in a browser (or run `npm run web` and go to `http://localhost:5321`). Click a box to jump to its line in the code; put the cursor on a line, and its part of the picture lights up. The page keeps your diagrams in this browser. [The studio](03-the-studio.md) tells the rest: the menus, the views, the themes, the shortcuts.

Next: [checking a diagram](02-checking.md), to see what Wombat says about a picture and to point at a part of it.
