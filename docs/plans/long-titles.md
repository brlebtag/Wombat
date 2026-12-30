# A title wider than its picture

Found while writing the test of 0.54.0: a small diagram with a long title loses the end of the title.

## What happens

```wombat
diagram free "Each line arrives where the other one leaves"
a -> d
a -> c
b -> d
b -> c
```

The picture is 174 pixels wide, as the boxes ask. The title needs 143 pixels more, and they are cut: the picture shows "Each line arrives wh". `--check` says ok, with no warning.

With `frame=on` (UML) this does not happen: the frame already grows to hold the name of the diagram.

**How common it is:** 419 diagrams with a title were measured (the tests, the examples, the guide and the ToReplyMe project). None is cut today. It takes a small diagram with a long title, which is what someone writes on the first day.

## What would change in Wombat

When the title does not fit, the picture grows to the right until it holds the title and the usual margin of 16 pixels. The boxes stay where they are, at the left, as in a UML frame. The change is in `js/render/svg.js`, so the SVG, the PNG, the page and `--sheet` all get it.

**A picture where the title fits does not change.** In five pictures of the guide the title ends inside the right margin, 4 to 14 pixels from the edge. They stay as they are: nothing is cut there.

## What was left out

- **Breaking the title into two lines.** It moves the whole diagram down, and a very narrow diagram would need three or four lines.
- **Smaller letters.** Titles of two diagrams side by side would have two sizes.
- **Only a warning.** The author would have to shorten a good title for a problem Wombat can solve alone.

## The stage

One small version:

1. The picture grows, with a test of a long title in a small diagram, and one with `direction=right`.
2. No other picture of the tests or of the guide may change.

## How it turned out (0.55.0)

- The picture grows as planned, and the diagram stays at the left, under the start of the title.
- The example of this plan is now 334 pixels wide in place of 174, and the whole title is seen.
- No other picture of the tests, the examples or the guide changed.
