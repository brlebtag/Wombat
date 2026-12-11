<!-- diagram: free -->
# Free diagrams

`diagram free` draws any diagram made of boxes and lines: the architecture of an app, the steps of a deploy, a plan, a map of ideas. It has no rules about what may connect to what. You say which boxes there are and how they connect; Wombat places them and draws the lines.

**When to choose it:** when the picture is for people and no standard says how it must look. When a standard matters, use the strict kinds: [UML](../uml/README.md) for software, [the database diagrams](../db/README.md) for data, and [the flowchart or BPMN](../process/README.md) for steps. They draw the same kind of boxes and lines, and they also check the rules of their standard.

## At a glance

<!-- picture: free/glance -->
```wombat
diagram free "A web app" direction=right
style store fill=#fff7e0 stroke=#b8860b

node user "User" shape=person
group cloud "Cloud" {
  node web "Web server" shape=rounded
  node api "API"
  node db "Database" shape=cylinder style=store
  node cache "Cache" shape=cylinder style=store
}
user -> web : HTTPS
web -> api : JSON
api -> db : SQL
api ..> cache : reads first
note "Backed up every night." on db
```

![A person "User" on the left, an arrow labeled HTTPS to a frame "Cloud" with a rounded web server, an API, and two yellow cylinders, Database and Cache; the line to the cache is dashed; a note with a folded corner is tied to the database](../img/free/glance.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=fZBBSwMxEIXv-RWP9LylJy0Lu1Dbg4popRXPyWa2G7omYZKtFPG_S4KLN0_zZniP-WaMVSdWH-iZCHKDT9JQIUgYy9Ql613D9jQkEdN1JMTkmdDbcWwWfd_f0goxsT9Ts9Dr9c1KC-G8IUyRGPItEkvEQQVqAnH0TpzYTwHd6CcDuc1F4ksAJZWXy3fSiMSXvyj7yRkys0sFC7nZP8h5YDTkTiWlVaQ5011H6wwxCndTuGd_p7qBILe5_Ov_FuWOqi1kNe6Px_1BZF21BaPG4-HlWWRZtZmjxuH1qfTLZfu7qAaTMhG95ZiE84kg71R3JoMpgC7EV7j846WEdzBa_AA&name=free-glance)

Every word of this example has its own page:

| Page | What it teaches |
|---|---|
| [Boxes](boxes.md) | `node`, names and texts, every shape |
| [Lines](lines.md) | arrows, plain and dashed lines, every head, texts on a line |
| [Groups, notes and styles](groups-notes-styles.md) | frames around boxes, notes, colors and fonts |
| [Layout](layout.md) | the direction, and the hints that move a box: `rank`, `place`, `align`, `weight` |

## Your first one

<!-- picture: free/first -->
```wombat
diagram free "Deploy"
push -> build -> test -> production
```

![Four boxes one under the other, push, build, test and production, joined by arrows](../img/free/first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFVIK0pNVVBySS3Iya9U4iooLc5Q0LVTSCrNzEkBMUpSi0tAdEFRfkppcklmfh4XAA&name=free-first)

- The **first line** says the kind of diagram, `diagram free`, and then, both optional, the **title** in quotes and the **direction** (see [layout](layout.md#the-direction)).
- The second line is a **chain of lines**. Each name in it becomes a box, with the name as its text.
- `#` starts a **comment**, to the end of the line. Wombat does not draw it.

That is a whole diagram. The rest of this part of the guide adds to it.

## What Wombat checks

A free diagram has no rules of a standard, but Wombat still says when something is wrong, with the file, the line and the column:

- a word that does not start a statement, with the closest one ("Did you mean node?");
- a name used twice, or a name that is not a name (it starts with a letter and has letters, digits, `_`, `.` or `-`);
- an option that does not exist, or a value it does not take (`shape=box3`: "Did you mean shape=box?");
- a hint that cannot be kept (a warning, and the picture follows the lines);
- the problems of the layout, as warnings: two boxes on each other, a line through a box, a text on a line. [Checking a diagram](../start/02-checking.md) shows how to look at them.

## Next

Start with [boxes](boxes.md). When you know the free diagram, the other kinds feel the same: they use the same lines, groups, notes and styles.
