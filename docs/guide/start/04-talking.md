# Talking with Claude in the file

You and Claude work on the same `.wombat` file. Claude reads the numbers (crossings, bends, overlaps), but some things no number can say: "this side is crowded", "I like the first version better", "this part is right, leave it". This chapter shows the lines that carry that talk, in the file itself. They work in every kind of diagram, and they draw nothing, but `choose`, which picks the version that is drawn.

<!-- file: examples/checkout-talk.wombat -->
<!-- picture: start/talk-side-b -->
<!-- picture: start/talk-side-a side=a -->
```wombat
diagram free "Checkout" direction=right
# Talking with Claude in the file: two versions, two locks, a remark and a question
node web "Web shop" lock
node api "API"
version side:a {
  node pay "Payments"
  node bank "Bank" shape=cylinder
}
version side:b {
  node pay "Payments" shape=hexagon
  node bank "Bank"
}
choose side a b use=b
web -> api lock : orders
api -> pay -> bank
remark "The payment side is crowded." on pay, bank
ask "Should the bank go below the payments?" on bank
```

This is [examples/checkout-talk.wombat](../../../examples/checkout-talk.wombat), also in the studio's **File › Examples**.

## A remark: you, to Claude

```wombat
remark "The payment side is crowded." on pay, bank
```

A remark is a note from you to Claude: what should change, or what to look at. After `on` come the parts it is about, boxes or groups, separated by commas. Without `on`, it is about the whole diagram.

In the studio, you do not need to type it: a right click on a box opens **A remark on pay…**, and `Alt+M` makes one on the part of the cursor's line. The remark goes at the end of the code, and the boxes it names glow until Claude is done.

When Claude has done it, Claude writes what it did on the same line:

```wombat
remark "The payment side is crowded." on pay, bank done="put the bank below the payments"
```

**Claude never deletes a remark: you do,** after you look. In the studio, **Looks good** deletes the line. **Not yet** takes `done` out, and the remark goes back to Claude.

## A question: Claude, to you

```wombat
ask "Should the bank go below the payments?" on bank
```

Claude asks only what no number answers, one thing per line, best answered with a yes or a no. In the studio, the question has the buttons **Yes**, **No** and **Answer…**; they write the answer on the line:

```wombat
ask "Should the bank go below the payments?" on bank answer=yes
```

The question is Claude's line: when Claude has acted on the answer, Claude deletes it.

## Versions: two ways, side by side

When there are two good ways to draw a part, Claude can write both and let you choose:

```wombat
version side:a {
  node pay "Payments"
  node bank "Bank" shape=cylinder
}
version side:b {
  node pay "Payments" shape=hexagon
  node bank "Bank"
}
choose side a b use=b
```

- `version side:a { … }` is the version `a` of `side`: a name, a colon, and a letter (or a word). The lines inside the block are ordinary lines of the diagram.
- `choose side a b use=b` lists the versions and says which one is drawn. Without `use=`, the first one is drawn.
- The lines of the other versions are not drawn, and not even read: a mistake in version `a` shows only when `a` is drawn.

In the studio, the list **Talk with Claude** has a button for each version: a click writes `use=` and draws that version. On the command line, `--use side=a` draws the other version without changing the file:

```
node cli/wombat.js examples/checkout-talk.wombat --use side=a -o side-a.png
```

The two versions of the checkout, `a` and then `b` (the one the file draws):

![Version a of the checkout: the payments in a box and the bank as a cylinder](../img/start/talk-side-a.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=dZDBTgMxDETv-YpRuLZ8QKUWQU_cKlGJs7NxN1HSeJtkWSrUf0ebLgckOHrseWPbeuoznXHKzNB7x12QsWpYn7mrXtI2-95V9YAjxeBTj8lXh32k0TJ8QnWMk4-8QZ0EH5yLl1RWrYrShbICIfOZcgAlC8Jl5DKTVRLLmNhAv7NBcTLoZrk3aPDQz4dXrRYoire8IXwpoE0MdIU-0PXMqRb9oxpKAfqFUtAojgbedtfok-Wsbr9R5j_U4nP8Sb2kP8DqpjonUriBQDAYC2-Nmq9Z79ru8yXYQLLlXNSsrHctZ71rKLU8RR9dy5-j7zhf0GWZLNtHDUlzc3W3UAnQb07GaNvj20q9wHCUqSkLqDw1ZzN9Aw&name=start-talk-side-a)

![Version b of the checkout: the payments as a hexagon and the bank in a box](../img/start/talk-side-b.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=dZDBTgMxDETv-YpRuLZ8QKUWQU_cKlGJs7NxN1HSeJtkWSrUf0ebLgckOHrseWPbeuoznXHKzNB7x12QsWpYn7mrXtI2-95V9YAjxeBTj8lXh32k0TJ8QnWMk4-8QZ0EH5yLl1RWrYrShbICIfOZcgAlC8Jl5DKTVRLLmNhAv7NBcTLoZrk3aPDQz4dXrRYoire8IXwpoE0MdIU-0PXMqRb9oxpKAfqFUtAojgbedtfok-Wsbr9R5j_U4nP8Sb2kP8DqpjonUriBQDAYC2-Nmq9Z79ru8yXYQLLlXNSsrHctZ71rKLU8RR9dy5-j7zhf0GWZLNtHDUlzc3W3UAnQb07GaNvj20q9wHCUqSkLqDw1ZzN9Aw&name=start-talk-side-b)

To see every version at once, side by side, with the name of each under it: `--use side=all --sheet -o versions.png` ([checking a diagram](02-checking.md#side-by-side---sheet)).

When you have chosen, the versions that lost can go, and the lines of the winner can leave their block.

## lock: what you approved

```wombat
node web "Web shop" lock
web -> api lock : orders
group back "Back end" lock {
```

`lock` as the last word of a line says: this is right, leave it. On a line with a label, it goes before the `:` (a `lock` inside the label is only text: `w -> db : acquire lock`). On the first line of a block, it locks the lines inside too.

- **Claude does not change a locked line without asking you first.** `--diff` shows, at the top, any locked line that changed or went away.
- **The studio** marks the numbers of the locked lines, turns off the buttons that would write on them, and does not change a locked `place` line when you drag a box.
- The picture does not change: `lock` draws nothing. You can still change a locked line yourself; the lock is a promise of Claude's.

## What Claude runs

`--notes` shows the whole talk, split in what is for Claude and what waits for you:

```
$ node cli/wombat.js examples/checkout-talk.wombat --notes
for Claude (1):
  line 16: remark "The payment side is crowded." on pay (at 280,44, 101×36), bank (at 421,44, 56×36)
waiting for the user (1):
  line 17: ask "Should the bank go below the payments?": no answer yet
versions of side (line 13): a lines 5-8, b (drawn) lines 9-12
locked (change only after asking): lines 3, 14
```

`--check` adds one line when the file has a talk:

```
examples/checkout-talk.wombat: ok (4 boxes, 3 lines) — 493×99, crossings 0, bends 0, …
  the conversation: 1 remark to do, 1 question waiting, 1 choice of versions, 2 locks (--notes)
```

- `--diff HEAD` compares the file with the one in the last commit (with git): after you worked on the page, Claude sees what you changed.
- `--json` has the talk too, in `talk`, for scripts.
- The warnings catch the common slips: a name after `on` that is no part of the diagram (`"pya" is not a part of this diagram. Did you mean pay?`), and a version that is in no `choose`.

## Both at the same time

```
npm run web -- --dir diagrams/
```

In folder mode, the studio shows the `.wombat` files of the folder `diagrams/`. What you write on the page (a remark, an answer, a click on a version) is saved in the file a moment later, and what Claude saves there appears on the page at once. You look and point; Claude writes and checks.

## Next

You know the basics. Now [choose a kind of diagram](../README.md#the-kinds-of-diagram): each one has its page, with every feature, an example and its picture.
