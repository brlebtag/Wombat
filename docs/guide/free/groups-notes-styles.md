<!-- diagram: free -->
# Groups, notes and styles

A **group** draws a frame around boxes that belong together. A **note** is a remark on the diagram. A **style** gives a name to a set of colors and fonts, so you write them once.

## Groups

<!-- picture: free/group -->
```wombat
diagram free "A group"
group ci "CI server" {
  node build "Build"
  node test "Test"
}
push -> build -> test -> deploy
```

![A dashed frame CI server around the boxes Build and Test; push comes in from above and deploy is below](../img/free/group.svg)

- `group ci "CI server" { … }`: the group has a **name** (`ci`), a **text** in quotes (optional) and a **block** between `{` and `}`.
- The `{` ends the line of the group, and the `}` is alone on its line.
- The boxes declared inside the block (their `node` lines) are in the group.
- A box that is only used by a line goes into the group where that line is written: writing `build -> test` inside the block puts both boxes in it.

## Groups inside groups

<!-- picture: free/groups -->
```wombat
diagram free "Groups"
node user "User" shape=person
group cloud "Cloud" {
  group front "Front" {
    node web "Web server"
  }
  node db "Database" shape=cylinder
}
user -> web : HTTPS
web -> db : SQL
```

![A person outside, and a frame Cloud with a frame Front inside it; the web server is in Front, the database in Cloud](../img/free/groups.svg)

Groups go inside groups, as deep as you like. Lines join **boxes**, not groups: write `web -> db`, not `front -> db`.

## The options of a group

A group takes the options of a box, except its shape: `fill`, `stroke`, `text`, `line`, `size`, `bold`, `italic`, `style`.

<!-- picture: free/group-options -->
```wombat
diagram free "A colored group"
group prod "Production" fill=#eafaf1 stroke=#27ae60 text=#1e8449 {
  node app "App"
  node db "Database" shape=cylinder
}
app -> db
```

![A green frame Production with a light green inside, around App and Database](../img/free/group-options.svg)

## Notes

<!-- picture: free/notes -->
```wombat
diagram free "Notes"
node prod "Production" shape=cloud
build -> test -> prod
note "Under one hour." on prod
note "Read me first."
```

![A note with a folded corner tied to the cloud by a dashed line, and a note alone](../img/free/notes.svg)

- `note "Text."` is a box with a folded corner, with the text in it.
- `on prod` ties it to a box with a dashed line. Without `on`, the note stands alone.
- `note n1 "Text." on prod` gives the note a name (`n1`), to use it in a [hint](layout.md).
- A note takes the options of a group (`fill`, `stroke`, `text`…).

## Styles

<!-- picture: free/styles -->
```wombat
diagram free "Styles"
style warn fill=#fde2e1 stroke=#c0392b
node prod "Production" style=warn
node db "Database" shape=cylinder fill=lightyellow bold=true
api -> prod stroke=red line=2 : hot path
api -> db
```

![The production box in light red with a red border, the database in light yellow with bold text, and a thick red line to production](../img/free/styles.svg)

- `style warn fill=#fde2e1 stroke=#c0392b` declares a style named `warn`. Declare styles at the top level, not inside a group.
- `style=warn` on a box, a group, a note or a line uses it.
- An option written on the element itself wins over its style: `node x style=warn fill=white` is white, with the red border of `warn`.

| Option | What it changes | Values |
|---|---|---|
| `fill` | the inside | a color |
| `stroke` | the border, or the line | a color |
| `text` | the text | a color |
| `line` | the width of the border or the line | 0.5 to 8 |
| `size` | the size of the text | 8 to 40 |
| `bold`, `italic` | the text | `true` or `false` (also `yes`, `no`) |

## Colors

A color is written in one of three ways:

- `#rgb`: three hexadecimal digits, `#f80` (orange);
- `#rrggbb`: six digits, `#ff8800`;
- a name of the web: `red`, `lightblue`, `darkgreen`, `whitesmoke`…

<!-- picture: free/colors -->
```wombat
diagram free "Colors" direction=right
node a "#f80" fill=#f80
node b "#3498db" fill=#3498db text=white
node c "lightblue" fill=lightblue
node d "darkgreen" fill=darkgreen text=white
a -> b -> c -> d
```

![Four boxes filled orange, blue, light blue and dark green, each with its color written in it](../img/free/colors.svg)

## Next

[Layout](layout.md): the direction, and how to move a box when Wombat's place is not the one you want.
