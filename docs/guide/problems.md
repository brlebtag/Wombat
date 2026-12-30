# Common problems

What you see, why, and what to do. Every message of Wombat says the file, the line and the column (`shop.wombat:2:6`: line 2, the 6th letter); go there first. On the page, a click on the message does it.

## The first line

```
shop.wombat:1:1 error: the first line must say the kind of diagram, for example: diagram free   (or: diagram uml class, diagram uml object, diagram uml package)
```

The file must start with `diagram` and the kind (comments and empty lines may come first). Add a line such as `diagram free "My diagram"` at the top.

```
shop.wombat:1:9 error: "flow" is not a kind of diagram Wombat knows. Known: free, uml class, uml object, uml package, uml component, uml deployment, uml usecase, uml activity, uml state, uml sequence, uml communication, db physical, db logical, db conceptual, flowchart, bpmn, machinations.
```

Use one of the kinds of the list. For the steps of an algorithm, `diagram flowchart`; for a business process, `diagram bpmn`; for the economy of a game, `diagram machinations`; for any shapes, `diagram free`.

## Texts, labels and blocks

```
shop.wombat:2:8 error: this text has no closing quote ("). Add one at the end of the text.
```

A text in quotes runs to the next `"`. A quote inside a text is written `\"`.

```
shop.wombat:2:6 error: "b:push" is not a name. A name starts with a letter and has letters, digits, _ . or -. For a label, put a space on each side of the colon: b : push
```

A label comes after ` : `, a colon with a space on each side: `a -> b : push`. Without the spaces, the colon is part of the name.

```
shop.wombat:2:1 error: this block is never closed. Add a line with "}" after its last line.
shop.wombat:3:1 error: this "}" closes nothing. Remove it, or look for a missing "{" above.
shop.wombat:2:13 error: a "{" must end the line (a block) or be closed on the same line. Move what follows to the next line.
```

A block opens with `{` at the **end** of a line, and closes with `}` **alone** on its line:

```
group back "Back end" {
  node api "API"
}
```

## Names and options

```
shop.wombat:3:11 error: "Custmer" is not declared. Declare it first, for example: class Custmer
```

In UML, every name is declared (`class Customer`) before a line uses it. The message often says "Did you mean…?": it is usually a typo. In `diagram free`, a name used in a line becomes a box, so a typo makes a new box instead: look at the picture.

```
shop.wombat:3:7 error: "c" is not an element of this diagram. Did you mean a?
```

A hint (`place`, `rank same`, `align`) names boxes that exist. `place` and `rank same` also take a group.

```
shop.wombat:2:12 error: a node has no option "colour". It accepts: shape, style, fill, stroke, text, line, size, bold, italic.
shop.wombat:2:22 error: "reddish" is not a color. Write #rgb, #rrggbb or a name such as red, blue, gray.
shop.wombat:1:14 error: direction=across is not known. Use: down, right, up, left.
```

An option is `name=value`, with no spaces around `=`. The message lists what the element accepts. The [reference](reference.md) has every option.

## UML

```
shop.wombat:2:1 error: "#the" looks like a member: members go inside the block of a class: class Order { #the shop }
```

In UML, `#name` is a protected member, so a comment needs a space after the `#`: `# the shop`.

```
shop.wombat:5:1 error: a sequence diagram keeps the order of the code: "place" does not apply. Move the lines instead.
```

In a sequence diagram, the order of the lines is the order of time, from the top down. Move the lines in the code to change the picture.

A UML rule broken (an arrow that UML does not allow between two elements, two initial states in one block…) is an error that says what to write instead. The chapters [4](uml/README.md), [5](uml/README.md) and [6](uml/README.md) say "What Wombat checks" for each kind of diagram, and end with "Not drawn yet".

## Databases

```
shop.wombat:1:9 error: "diagram db" needs one more word: physical, logical, conceptual. For example: diagram db physical
```

A database diagram says which model it is: `diagram db physical` for the tables, `diagram db logical` for the entities, `diagram db conceptual` for the idea, in Chen's notation.

```
shop.wombat:12:1 error: in a physical model, the lines come from the foreign keys. Add a column that points to the other table: customer_id bigint not null fk=customers.id
```

In a physical model, every line is a foreign key. Remove the line, and write `fk=table.column` on the column that holds the key of the other table.

```
shop.wombat:7:18 error: "precision" is not a mark of a column. A type of several words goes in quotes: "double precision". …
```

After the name, the first word is the type; the words after it are marks. Put a type of several words in quotes.

```
shop.wombat:14:23 warning: orders.total_id points to customers.name, which is not a key. …
```

A foreign key holds the key of a row of the other table, so it points to that table's `pk`, or to a column marked `unique`.

```
company.wombat:29:10 error: a line joins an entity and a relationship, and Employee and Department are both entities. Put a relationship between them: Employee -- WorksFor -- Department
```

In Chen's notation, two entities are always joined through a relationship (a diamond): declare it, `relationship WorksFor`, and write the line through it. The [database chapter](db/physical.md#what-wombat-checks) lists every check.

```
wombat: "schema.wombat" is already there, and Wombat does not write over a diagram. Give the name: -o schema.wombat (to write over it) or -o another.wombat
```

`--from-sql` keeps the diagram you may have changed by hand. To read the SQL again over it, say so with `-o schema.wombat`; to compare first, write `-o new.wombat` and use `--diff`.

```
schema.sql:66:1 warning: the index customers_lower_email of customers is on an expression (lower((email)::text)), which a diagram does not show: it is skipped.
```

`--from-sql` reads what a diagram can show; the rest is skipped, each with its warning. The diagram is still written: the warnings say what is missing from it.

## Flowcharts

```
sum.wombat:14:1 error: each way out of the decision "more" says its answer, after " : ": more -> add : yes
```

A decision is a question, and each line that leaves it is one answer. Write the answer after ` : `, and give each line its own answer.

```
sum.wombat:7:9 warning: from "next", no way leads to an end: a loop with no way out, or a line missing.
```

The flow can go round and round but never reach `end`. Usually a decision in the loop has lost the line of its other answer: `more -> show : no`. The [flowchart chapter](process/flowchart.md#what-wombat-checks) lists every check.

```
order.wombat:24:7 error: a sequence flow stays in its pool, and check (Shop) and pay (Bank) are in two pools. Between pools, send a message: check ..> pay
```

In BPMN, each pool has its own process, and `->` only joins steps of the same pool. What goes from one pool to another is a message: write `..>`. The other way round, a `..>` between two steps of the same pool is an error too. The [BPMN checks](process/bpmn.md#what-wombat-checks) list them all.

## The picture is drawn, but…

- **…it gets a warning** (crossings, a line over a box, a label on a line): [checking a diagram](start/02-checking.md) shows what each warning means and how to look closer.
- **…a box is not where you want it:** add a hint, `rank same`, `place` or `align` ([free diagrams](free/layout.md#hints)); on the page, drag the box beside another one. Or try another `direction=` on the first line.
- **…many lines cross:** when every box of one group connects to every box of another, the lines must cross wherever the boxes go. Say it once, with one box for the group ([checking a diagram](start/02-checking.md#the-warnings-of-the-layout)).
- **…the text looks different in another program:** the SVG names the font Inter; a computer without it uses another font. `--text-curves` draws the letters as curves, the same everywhere. The PNG is always the same.
- **…the page shows a faded picture:** the code has an error. The faded picture is the last one without errors; the message is under the code.

## The page

- **My diagrams are gone.** The page keeps them in the browser you used, and only there: another browser, a private window, or another address (the page online, `index.html` from the disk and `npm run web` each have their own) has its own list. **File › Download all as .zip** keeps a copy on the disk.
- **Folder mode does not show my files.** Open the address that `npm run web -- --dir folder` prints (`http://localhost:5321`), not the file `index.html`: the page reads the folder through that small server.

## Talking with Claude

```
shop.wombat:20:55 warning: "pya" is not a part of this diagram. Did you mean pay? Write the name of a box or a group after "on".
shop.wombat:8:1 warning: the version side:c is not in its choose (line 11), so it is not drawn.
```

A remark or a question names parts that exist; a version is drawn only through its `choose`. See [talking with Claude in the file](start/04-talking.md).
