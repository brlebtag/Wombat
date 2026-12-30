<!-- diagram: free -->
# Layout

Wombat places every box by itself: it puts the boxes in rows (**layers**) along the flow of the lines, orders each row to keep the lines from crossing, and draws the lines around the boxes. You never give coordinates. This page shows the two ways to change the picture: the **direction**, and the **hints**.

## The direction

The first line may say where the flow goes: `direction=down` (the default), `right`, `up` or `left`.

<!-- picture: free/down -->
```wombat
diagram free "Down" direction=down
idea -> draft -> review -> done
```

![Four boxes in a column, from idea at the top to done at the bottom](../img/free/down.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVByyS_PU1JIySxKTS7JzM-zTckvz-PKTElNVNC1U0gpSkwrATGKUssyU8vBQvl5qVwA&name=free-down)

<!-- picture: free/right -->
```wombat
diagram free "Right" direction=right
idea -> draft -> review -> done
```

![The same four boxes in a row, from idea on the left to done on the right](../img/free/right.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVAKykzPKFFSSMksSk0uyczPsy0CCXBlpqQmKujaKaQUJaaVgBhFqWWZqeVgofy8VC4A&name=free-right)

<!-- picture: free/up -->
```wombat
diagram free "Up" direction=up
idea -> draft -> review -> done
```

![The same four boxes in a column, from idea at the bottom to done at the top](../img/free/up.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVAKLVBSSMksSk0uyczPsy0t4MpMSU1U0LVTSClKTCsBMYpSyzJTy8FC-XmpXAA&name=free-up)

<!-- picture: free/left -->
```wombat
diagram free "Left" direction=left
idea -> draft -> review -> done
```

![The same four boxes in a row, from idea on the right to done on the left](../img/free/left.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVDySU0rUVJIySxKTS7JzM-zzUlNK-HKTElNVNC1U0gpSkwrATGKUssyU8vBQvl5qVwA&name=free-left)

Choose `right` for a flow of steps that reads like a sentence, and `down` for a tree or a stack of layers.

## Hints

When you know better than Wombat, a **hint** says what you want, without coordinates, so it still works when the diagram grows. Here is a diagram without hints:

<!-- picture: free/hints -->
```wombat
diagram free "Orders"
node shop "Shop"
shop -> order -> pay -> ship
order -> stock
pay -> audit
```

![Shop, order, pay and ship one under the other; stock beside pay, audit beside ship](../img/free/hints.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVDyL0pJLSpW4srLT0lVKM7IL1BQCs7IL1DiArN17RTyQQpAjILEShBVnJFZwAUXLC7JT87mgkollqZklnABAA&name=free-hints)

The two stores, `stock` and `audit`, are on different rows. Each hint below changes that picture.

### rank same: on one row

<!-- picture: free/rank -->
```wombat
diagram free "Orders"
node shop "Shop"
shop -> order -> pay -> ship
order -> stock
pay -> audit
rank same stock audit
```

![The same diagram: stock is now on the bottom row, next to ship and audit](../img/free/rank.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PYqxDYAwDAR7T2G5ZwVWoGACixgSRYkjOxRsjwKI6k93HxIfxgV3E0FaLIg5QdUg6FEb0hq1ETw8zajjMKDxNcZjavBL77pl-BKfIXUwrhmdi7zxszc&name=free-rank)

`rank same a b c` puts the boxes on the same layer: the same row, or the same column with `direction=right`. A line between two of them runs along the layer.

### place: on a side of another box

<!-- picture: free/place -->
```wombat
diagram free "Orders"
node shop "Shop"
shop -> order -> pay -> ship
order -> stock
pay -> audit
place audit below ship
```

![The same diagram: audit is now below ship](../img/free/place.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PYuxDYAwDAR7T2G5ZwVWoGACkxgSEbCVBCG2RwFE9ae_fx95ybzhnEWQhuwlF4JdvWAJakhjUCN4uOtR26CB8dWihGjwl6WqW-FTfPhYwRI7eRknSXq-lxs&name=free-place)

`place a below b` puts `a` somewhere below `b`. The four sides:

| Hint | Where `a` goes |
|---|---|
| `place a below b` | on a row below `b` |
| `place a above b` | on a row above `b` |
| `place a left of b` | on the row of `b`, to its left |
| `place a right of b` | on the row of `b`, to its right |

<!-- picture: free/place-sides -->
```wombat
diagram free "Around the API"
node api "API"
web -> api -> db
place cache right of api
place logs left of api
admin -> web
place admin above web
api -> cache
api -> logs
```

![The API in the middle with the cache on its right and the logs on its left, web above it and db below; admin is above web](../img/free/place-sides.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PYw7DoMwEAV7n-LJPVdAokzHFdbe9UcyXmRIuH5kB1K-eZrhTLHRhtBEYJem78o4k2BZX9ZUZQHtGXbMSxymeYBpBjuzF_ICTz4JWo7phIZ-30fReKBI-GPiLdfuXvLIP0ROPzLoHR_NZ_SO-QI&name=free-place-sides)

On the page, dragging a box beside another writes a `place` line for you.

### place with a group

<!-- picture: free/place-group -->
```wombat
diagram free "A shop"
group site "Site" {
  node web "Web"
  node admin "Admin"
}
group office "Office" {
  node mail "Mail"
  node files "Files"
}
node backup "Backup"
web -> admin
mail -> files
place office left of site
place backup below site
```

![Two groups side by side, Office on the left of Site, though Site comes first in the code; Backup is below the group Site](../img/free/place-group.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY47CsMwEER7nWLY3lcwOEW6kCJF6pW1cpbIlvAHFyZ3D5LtkOrBLPNmnXI3cg8_ioAaTK-YyHRjXBImnQX00FkImwGG6ASrWNBTLJ0Bu14HUJNB5nN0o_faCuhe-NfvWQPoxhp-Bq9BJtA1IxtKaLl9Lwl0KSSTd6t6XzNFUtV706TArZyLQfyM6Mvzx-VQWQlx3fMv&name=free-place-group)

`place` and `rank same` also take a group, and it moves whole. In UML, a node, a package or a component with a block is a group too: `place backup below server`.

- `below` and `above` count from the whole group: `backup` goes below everything inside `site`.
- `left of`, `right of` and `rank same` put the first box of the group on the same row as the other. The groups then stand side by side.
- `align` takes single boxes only. A lane or a pool takes no hint: its place is its order in the code.

### align: one line across the layers

<!-- picture: free/align -->
```wombat
diagram free "Aligned"
start -> a -> end
start -> b -> end
start -> c -> end
b -> extra
align start c end
```

![Three paths from start to end through a, b and c; start, c and end are on one straight vertical line](../img/free/align.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVByzMlMz0tNUeIqLkksKlHQtVNIBBGpeSkIkSQMkWSYCESqoqQokSsRZJICREkyWBIA&name=free-align)

`align a b c` puts the boxes on one straight line across the layers (one above the other, or one beside the other with `direction=right`), so the lines between them are straight.

### weight: a line that does not pull

<!-- picture: free/weight -->
```wombat
diagram free "Weight"
web -> api -> db
web -> db weight=0 : direct
```

![web, api and db in a column; the line from web straight to db goes around api](../img/free/weight.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVAKT81MzyhR4ipPTVLQtVNILMgEUSlJMIGUJIVysBJbAwUrhZTMotTkEi4A&name=free-weight)

Every line pulls its two boxes toward each other. `weight=` changes how hard: `0` lets the line go long without pulling, `2` or more pulls harder than the others (1 is the default).

## When a hint cannot be kept

A hint that contradicts the lines, or another hint, cannot be kept. Wombat then draws the picture the lines ask for, and gives a warning with the line of the hint, saying why: for example, `place db above web` when `web -> db` puts `web` above. Remove the hint, or change the line.

## Next

You know the whole free diagram. [Checking a diagram](../start/02-checking.md) shows how to look closer at a picture; the [reference](../reference.md#diagram-free) has all of it on one page.
