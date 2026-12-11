<!-- diagram: flowchart -->
# Flowcharts

A flowchart shows **the steps of an algorithm or a process, in order**: a box for each step, and arrows between them. It is often the first diagram of a programming class. Wombat draws it with the symbols of the standard ISO 5807, and checks what a flowchart needs: an answer on each way out of a question, and a way from the start to the end.

## At a glance

<!-- file: examples/sum-to-n.wombat -->
<!-- picture: process/flowchart-glance -->
```wombat
diagram flowchart "Sum from 1 to n"
# An algorithm of a first programming class: read n, add 1 + 2 + … + n, show the sum.
# Run: wombat examples/sum-to-n.wombat

start
manual input readN "Read n"
process init "sum = 0, i = 1"
decision more "i <= n?"
process add "sum = sum + i"
process next "i = i + 1"
display show "Show sum"
end

start -> readN -> init -> more
more -> add : yes
add -> next -> more
more -> show : no
show -> end
```

![A column from Start to End: Read n, sum = 0 and i = 1, the decision "i <= n?". The answer yes goes down to sum = sum + i and i = i + 1, and back up to the decision; the answer no goes to the side, to Show sum and End](../img/process/flowchart-glance.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=XY8xbsMwDEV3neJDGV2lTUejdtELdEhOwNpyLMCiDFFCkq2n6cF6kkJygABdCIKfn-9zdHSO5DEt4TLMFBP0KXtMMXgckAJYqx0-GLScQ3Rp9ggTCJOLkrDGUNze8RnDQiItoqUR_AQaRxzQ4BUNfr9_0JShzOGCNFtI9nu1wzFzi0vwX5Rgr-TXxcqzZG9SMLzfBKUkUUzKE2da4HjNqVI-oY8VptUaw2BF4NglaMkeHV6e4NDhoNVoBycuMHyIFtrhrQO_P1wl6t1UagP30NheU7F0cGjqMSfrQrftFX0qVbLXyvJ4TwrT3_OZfktk-opWlW_6Cmxxs6JKZ_qN8n-rElpwULUzPQrjDw&name=process-flowchart-glance)

## Your first one

<!-- picture: process/flowchart-first -->
```wombat
diagram flowchart "Make tea"
start
process boil "Boil water"
process pour "Pour on the tea"
end
start -> boil -> pour -> end
```

![Two pills, Start and End, with two rectangles between them, Boil water and Pour on the tea, joined by arrows](../img/process/flowchart-first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PYw5DoAwDAR7XrFyny-koEfiCwYMRBxGjhHfR1EQzTSzs1PixfjAvOszrmwO6ngTuDA12dm8uUxHyRmDph3UFj7sYvSbS28D9YV6wtcvl3OqFwix1iHWbYgo8gU&name=process-flowchart-first)

- **Each box** is written with the word of its symbol, a name for the lines, and its text: `process boil "Boil water"`.
- **`start` and `end`** may be written alone: their name is the word, and their text "Start" and "End".
- **The lines** are arrows: `a -> b`, or a chain `a -> b -> c`.
- **It goes down,** unless the first line says `direction=right`.

## Decisions

<!-- picture: process/flowchart-decision -->
```wombat
diagram flowchart "Even or odd"
start
data read "Read n"
decision even "n mod 2 = 0?"
display yes1 "Even"
display no1 "Odd"
end
start -> read -> even
even -> yes1 : yes
even -> no1 : no
yes1 -> end
no1 -> end
```

![Read n, then the diamond "n mod 2 = 0?": yes goes straight down to Even, no goes to the side to Odd; both go to End](../img/process/flowchart-decision.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RYxBCsJADEX3c4pP9gXrsmBduRa8QWhGHWgTmRksvb2kI7pJwvv5TxI_Mi-4z7ZOT84VdHlHhWWYCIVSOdcgXBk5soBuPpWCxCmVZIro76RYTHDECYczBUnlNfOGLZa-Cf9MrQdd3R1Vmh_d2OzduOvC7uzG1h98_ZDXB6iFPfOCSnD4PT8&name=process-flowchart-decision)

`decision even "n mod 2 = 0?"` is a **diamond**: a question, with a way out for each answer. The answer goes after ` : `: `even -> yes1 : yes`. The **first** answer you write goes straight down; the others go to the side.

## Questions one after another

<!-- picture: process/flowchart-grade -->
```wombat
diagram flowchart "A grade from a score"

start
data read "Read the score"
decision a "score >= 90?"
decision b "score >= 70?"
decision c "score >= 50?"
display showA "Grade A"
display showB "Grade B"
display showC "Grade C"
display fail "Failed"
end done

start -> read -> a
a -> showA : yes
a -> b : no
b -> showB : yes
b -> c : no
c -> showC : yes
c -> fail : no
showA -> done
showB -> done
showC -> done
fail -> done
```

![Read the score, then three decisions one after the other, each with a grade to the side for yes; all the grades and "Failed" go to the one End](../img/process/flowchart-grade.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY9BCoMwEEX3OcUne6GbUirUokK77w3GZNSANSUJSG9fmphWNwnzXjJ_RhsaHD3RT3ZRI7kAWWNwpBm9s08QvLKOpRA-kAtCUyA4Jg35-J5h5PxCszLe2BkEGRGqC86H68Z0G3PaGbUxx2iMf030hh_tUkPe40j1njeZN3veZt7-eU9mgryRmVhLwbOGtjOva6Go0lJFBRL0vVJuiTf7BDqUmK3osmxWGYFKUmXZrjKCGB19alpUKTt12Vbtr4p_cvEB&name=process-flowchart-grade)

A chain of decisions, each with its `no` straight down to the next. A chart with an end that has a name: `end done`.

## Loops

<!-- picture: process/flowchart-loop -->
```wombat
diagram flowchart "Print 1 to n"
start
data read "Read n"
loop start each "i from 1 to n"
data print "Print i"
loop end next "next i"
end
start -> read -> each -> print -> next -> end
```

![Read n, then a box with its top corners cut, "i from 1 to n", Print i, and a box with its bottom corners cut, "next i"](../img/process/flowchart-loop.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PY1BCsMwDATvesWiuw_9gN9Q-gMROY0hkYMqaJ9fYptc9jLMrFZ5uxxY9_ZdNvEAP71a4IFoMKZPiAephMCLKPh1rTHtrZ3oFEWWDVyxejtusStnb81knVIxhZVfgPtWpmI6jpDyuEl5VFOejZSHcwFT-gM&name=process-flowchart-loop)

A loop can be drawn two ways: with a decision and a line back up (as in the example at a glance), or with the **loop limits** of ISO 5807: `loop start` (the top corners cut) and `loop end` (the bottom corners cut), with the steps between them.

## Input and output

<!-- picture: process/flowchart-io -->
```wombat
diagram flowchart "Input and output" direction=right
start
data a "Read a file"
manual input b "Type a name"
display c "Show a message"
document d "Print an invoice"
documents e "Print reports"
end
start -> a -> b -> c -> d -> e -> end
```

![From left to right: a parallelogram, a box with a slanted top, a screen shape, a page with a wavy bottom, a stack of pages](../img/process/flowchart-io.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=Tc5BakMxDIThvU8xaN8jJPvsStsLKJbynuBZNrackNsHpxS6-TY_DCPGW-eC21EfeeceoIu3GWAX1BltBkGsaw6rfuq27ZFGcI8kHAwGfSkLGDc7lFJhn3zA3htX0M-zKRjORSmJjXbwExn0vdcHGEXH4G2lmmdRDwjos5uvAzC_V8v_6oD-5a6t9hiU1OX3ED7O4MV1kRey0Dcu6QU&name=process-flowchart-io)

| Written | Drawn | Means |
|---|---|---|
| `data d "Text"` | a parallelogram | data read or written |
| `manual input m "Text"` | a box with a slanted top | data typed by a person |
| `display s "Text"` | pointed on the left, round on the right | data shown on a screen |
| `document d "Text"`, `documents d "Text"` | a page with a wavy bottom, a stack of them | something people read |

## Other steps

<!-- picture: process/flowchart-steps -->
```wombat
diagram flowchart "Kinds of step" direction=right
start
preparation p "i = 1"
predefined s "Sort the list"
manual operation m "Sign the form"
delay w "Wait 1 day"
end
start -> p -> s -> m -> w -> end
```

![From left to right: a hexagon, a rectangle with double sides, a trapezoid, a D shape](../img/process/flowchart-steps.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=LY05DsMwDAR7vWLBPoUf4HwgpYvUhEXZBHSBYmDk94GSNFMMZrFR-TAuSLld-8nmoIfWONAShksnRDXZXVtdTY_Tw3A2D92ks_H06CDFioWmjZK0SsQAbc0cfgqyDqdQuL44o3X57wpo06N-k9SsUIiS-Y0L9GR1LIj8piA1_k5xu6NPjIkycU3M4AM&name=process-flowchart-steps)

| Written | Drawn | Means |
|---|---|---|
| `process p "Text"` | a rectangle | a step: an action or a calculation |
| `preparation p "Text"` | a hexagon | setting up before a step |
| `predefined p "Text"` | a rectangle with double sides | a step defined somewhere else: a subroutine |
| `manual operation m "Text"` | a trapezoid | a step done by hand |
| `delay d "Text"` | a D | waiting |

## Where data is kept

<!-- picture: process/flowchart-stores -->
```wombat
diagram flowchart "Stores"
start
process save "Save the order"
database db "Orders"
stored data sd "Backup"
internal storage mem "Cache"
direct access disk "Disk"
end
start -> save -> end
db -> save
sd -> save
mem -> save
disk -> save
```

![Save the order with arrows from four stores: a cylinder Orders, a box round on one side Backup, a box with two lines Cache, and a cylinder on its side Disk](../img/process/flowchart-stores.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PY47DsNACET7PcWIPldwkaRP4RPghcQrf9YCklw_WltOg4YHDCOFX8YLnnP95pEtQH1UU6fkwRZps5rVHc4fBfWtxqioJmqUhIMHdoUMoEdj-2E1FbQZXEBXztN7o1TWUFt5Rlvgl2LRBXTjPColKaY5wHn_JsUn0L34RElXObLg0h0xLh0alOEkyeUvm-mpd5uz-QE&name=process-flowchart-stores)

`database`, `stored data`, `internal storage` and `direct access` are where data is kept. They hold data, so Wombat does not ask for a way from them to the end.

## Connectors and pages

<!-- picture: process/flowchart-connectors -->
```wombat
diagram flowchart "Connectors"
start
process a "First half"
connector out "A"
connector in "A"
process b "Second half"
page more "2"
start -> a -> out
in -> b -> more
```

![First half goes into a small circle A; another circle A starts Second half, which ends in a pentagon pointing down, 2](../img/process/flowchart-connectors.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY1RCoNADET_9xRD_v3pAQql4AV6ghijLuhGspFev6wo9OcxDPOYMfPsvGFa7SsLe4DeVopKmFdKNdgj7W6itYJBffYaWHidKMk9hB0Bev03uZzFbQ6gj4qV8VJ3nhWbuYIe1wu6J7jBjki5tDQ0tFX6AQ&name=process-flowchart-connectors)

- `connector c "A"` is a **small circle**: the flow goes on at another connector with the same text. It cuts a long line.
- `page p "2"` is a **pentagon pointing down**: the flow goes on on another page.

## Paths that meet, and parallel steps

<!-- picture: process/flowchart-joins -->
```wombat
diagram flowchart "Joins"
start
decision d "Card?"
process card "Pay by card"
process cash "Pay in cash"
merge m
parallel split
process mail "Mail the receipt"
process log "Log the sale"
or o
junction j
end
start -> d
d -> card : yes
d -> cash : no
card -> m
cash -> m
m -> split
split -> mail
split -> log
mail -> o
log -> o
o -> j -> end
```

![The two payments meet at a triangle; two lines across start Mail the receipt and Log the sale at the same time; they meet at a circle with a plus, then a circle with an X, then End](../img/process/flowchart-joins.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY5BbsQwCEX3nAJ5nwvMIl10V7VSr0Bt6jjCJsKuqty-MtHMdPM_ny_QS4WyUcVv0d-4kQ0Mb1paD9AH2YDEsfSiDROGV7L0EuAwjdw7RrKE4ZNO_Do9_K_6dlWleQhQ2TJjhYOMRFiwH1LG46JSEQwfU8fGaBy5HOP5UTRjeNfsbSfhAGqosP-0OCbfDtzSBY3LignSNGe84cn9nvuGN2wK3iwrVvCdT3XaxeXqWyryTKIZHHVZUWFC-aDT9ikT4g8&name=process-flowchart-joins)

| Written | Drawn | Means |
|---|---|---|
| `merge m` | a triangle | paths that come together |
| `or o` | a circle with a plus | one or more of the paths |
| `junction j` | a circle with an X | all of the paths |
| `parallel p` | two lines across | steps at the same time |

## Lanes: who does each step

<!-- picture: process/flowchart-lanes -->
```wombat
diagram flowchart "An invoice"

lane Customer {
  start
  manual input order "Fill in the order"
  document invoice "Invoice"
  end paid "Paid"
}
lane Shop {
  process check "Check the order"
  decision ok "In stock?"
  database stock "Stock"
  predefined bill "Make the invoice"
  delay wait "Wait for the payment"
  process cancel "Cancel"
  end cancelled "Cancelled"
}

start -> order -> check -> ok
stock -> check
ok -> bill : yes
ok -> cancel : no
cancel -> cancelled
bill -> invoice -> wait -> paid
note "Read from the database." on check
```

![Two lanes, Customer and Shop. The order goes from the customer to the shop, which checks it against the Stock database and asks "In stock?"; yes makes the invoice, which goes back to the customer, no cancels the order](../img/process/flowchart-lanes.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VVBNS8QwEL3nVzzmXn_AHiqyIHgQxD3seTaZ2tA0U5LUZRH_uzRtV71kwpvkfTnPH4lHdEGvtudUQE8RPn6qt0LGBI6C45yLjpLwZYBcOBUDjBxnDvBxmgs0OUmgZx8WBKWXFSIDOLXzKLHsrKCXnR6Q6DCxd6A39o7M96p46nWqalNSKznD9mIH0LGO__RiffYaocPCjFzUDo91w4UvnGWFQKdlUCUVJ52P4nBZHNMrD1JZ_a8zJ4FvuLIvoPNydprqm4lvSxz6646jlQA61rnnWtEgbl8EqQlNrRBNu9XWtFu8BRnM6nYHjdZ79XnATfIGbJIHRDXb_Y4GcaZ-aNp76U27Zmna2reJWgT0LuzQJR1rsr2wB4LGTf4H&name=process-flowchart-lanes)

A flowchart of several people (a "cross-functional" flowchart) puts the steps of each one in a **lane**: `lane Customer { … }`. The lanes are side by side, in the order of the code, and every box is in one of them. A lane can hold lanes: its name goes across them. A **note** is an open bracket, joined by a dashed line.

## Groups, styles and hints

<!-- picture: process/flowchart-hints -->
```wombat
diagram flowchart "Hints"
style io fill=#e8f4ff
start
data read "Read a, b" style=io
group calc "Calculation" {
  process sum "s = a + b"
  process avg "m = s / 2"
}
data show "Show m" style=io
database past "Past results"
end
start -> read -> sum -> avg -> show -> end
past -> sum
rank same past sum
place past right of sum
align read sum avg
```

![Read a, b and Show m in light blue; a frame Calculation around the two calculations; the database Past results beside the sum, with an arrow into it](../img/process/flowchart-hints.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY-xbsMwDER3fcWBGVujQNGhi7106Ri0X0DLkixUsgxRThAU_fdCUoYsB5BHviMXzy5zhA3pqlfOBfTptyKkpNyCgU-wPoTxZN7tm7VKCueiFi6MbHgBfVXlZ8yEtjH6pFxOxw7NQYM-OOgjcPFpI_wqYM9JGxHIEUGCEYwnzPTg8MWBIkYIXvBK6q_nyZquoO-q8SGsejOLwc5SQOeq2cgR6hNmW_rJGKZ-8DC15GFqMbWqwGFCHW2IPqEybz8Qjndwbe2B9b3M3q0FybY-B--2jq9svjj1Dw&name=process-flowchart-hints)

## Written like code

You can also write a flowchart like a small program: the steps one after another, and blocks for the questions and the loops. Wombat draws the same symbols by itself. Here is the example at a glance, written this way:

<!-- picture: process/flowchart-code-sum -->
```wombat
diagram flowchart "Sum from 1 to n"
start
manual input "Read n"
process "sum = 0, i = 1"
while "i <= n?" {
  process "sum = sum + i"
  process "i = i + 1"
}
display "Show sum"
end
```

![The same picture as the example at a glance: Read n, sum = 0 and i = 1, the decision "i <= n?" with yes down to the two steps and back up, and no to Show sum and End](../img/process/flowchart-code-sum.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=XYw7CsMwEAX7PcVjW6eI-4jcIT7BYsnRgn7ogwkhdw_qQprXzMyzKs8qEUfI5-6ldvA2Io6aI1b0jMTUutROUdKQAE1ldPDDiZ2s1Ly71sBtRBhcL1AYrEyn1-DAiptBujPeBPzJcxco_5JZK5b58CGrrQR5gTefz6kzuWTpCw&name=process-flowchart-code-sum)

A file is **written like code** when it has an `if`, a `while`, a `repeat` or a `for`. Then:

- **The steps follow in order:** each one gets an arrow from the step before it.
- **Names are optional.** `process "sum = 0, i = 1"` is enough. Give a name only to a step that something points to (a note, a line). Wombat names the others `step1`, `step2`… for `--info` and the messages.
- **The picture is the same** as the long form, with boxes and lines: the same boxes and lines, in the same order.

### `if`, `else if` and `else`

<!-- picture: process/flowchart-code-grade -->
```wombat
diagram flowchart "A grade from a score"
start
manual input "Read the score"
if "score >= 90?" {
  display "A"
} else if "score >= 70?" {
  display "B"
} else if "score >= 50?" {
  display "C"
} else {
  display "Fail"
}
end
```

![Read the score, then three decisions one after the other; yes goes down to A, B or C, and the last no to Fail; all four go to End](../img/process/flowchart-code-grade.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bcpBCsIwEEbh_ZziZ07gRsSFShU8gDcYmkkbSNIySSkivbsgKJS6ezw-F6QzSfBxmNterIIbdCZO4W1IEJR2MGUqVaxSkjxJRMjjVMEPFYfa69cED_4kziccdxfGiwAXyhjlCW6YFmgsihU8bOD1P9xv4O0HV_suITItpNnRGw&name=process-flowchart-code-grade)

`if "Question?" { … }` draws a decision. The **yes** way goes into the block. The **no** way goes to the `else`, or, with no `else`, on to the step after the block. `} else if "…?" {` asks the next question on the no way. The `}` that closes a block and the `else` go on the same line.

**Other answers, and an end inside a block:** `yes=` and `no=` write other words on the two ways. An `end` inside a block stops that way, so nothing comes after it.

<!-- picture: process/flowchart-code-answers -->
```wombat
diagram flowchart "Pay"
start
if "Card?" yes="card" no="cash" {
  process "Swipe the card"
  end
}
process "Count the cash"
display "Give the change"
end
```

![The decision "Card?": card goes to Swipe the card and an End; cash goes to Count the cash, Give the change and another End](../img/process/flowchart-code-answers.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PcsxCsMwDEbhXaf40T1KhwxdCz2BsJXYkNpGchtM6d1DSuj2hu_FLIvJE_Nat5DEOvgug8m7WKc8gyexeGUM9QsHscgo9ShPjA8BzWpQd_Bjy03Rk-LHCNAS6Ut_MNVX6SfwxBSzt1UG-Jbf55ikLMp0jDs&name=process-flowchart-code-answers)

### `while`, `repeat … until` and `for`

`while "Question?" { … }` asks first: yes runs the block and comes back to the question, no leaves the loop. The block can hold any steps, also an `if`:

<!-- picture: process/flowchart-code-while -->
```wombat
diagram flowchart "Count the even numbers"
start
process "i = 1, count = 0"
while "i <= n?" {
  if "i mod 2 = 0?" {
    process "count = count + 1"
  }
  process "i = i + 1"
}
display "Show count"
end
```

![The question "i <= n?"; yes goes to the question "i mod 2 = 0?", whose yes adds 1 to count; both ways meet at i = i + 1, which goes back up to "i <= n?"; no goes to Show count and End](../img/process/flowchart-code-while.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY0xDsIwFEP3fwrrrzBQZiIGjsAJQvJLIrVJlaSNEOrdUSggJkv2s229vic9oh9iNU6nAr7EORQUJ5BFAsI83iRlplx0KjSlaCRnsIdCt4d50woHpur8IC04KYQz40mA75sxRotjgz4u8Jv59jfdoWMCVvoj2pHfkpWsz9OgH-Cri3UrMUmw9AI&name=process-flowchart-code-while)

`repeat { … } until "Question?"` runs the block first and asks after it: no goes back to the start of the block, yes goes on. It runs once at least. `for "i from 1 to 10" { … }` draws the **loop limits**: `loop start` with its text above the block and `loop end` below it. The loop end shows the same text, or the one in `end="…"`.

<!-- picture: process/flowchart-code-loops -->
```wombat
diagram flowchart "Guess, then print a table"
start
repeat {
  manual input "Read a guess"
} until "guess = secret?"
display "Right!"
for "i from 1 to 10" end="next i" {
  display "Show i × 7"
}
end
```

![Read a guess, then "guess = secret?" with no back up to Read a guess and yes down to Right!; then the loop limits "i from 1 to 10" and "next i" around Show i × 7](../img/process/flowchart-code-loops.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PY0xDsIwDEV3n-LjmYFOTIiRHU5giNtaSpMocVUQ4hwciIshOjC-4b0XTIYqE_qYl9so1cGnWVvbwkdNKNWSQ-ByjcrUXKpT1aLieBIwSZolwlKZHXxWCRAMvwDTC3Nyi-CVcUDTW1U_MgVrJcoDfLZh9A1TnyvY0Nc8oYNndDuGpnDgpHeH8Tr7a5cxLzB83tgzvUhToC8&name=process-flowchart-code-loops)

### Lanes

In a flowchart written like code, a lane has no block: the order of the code is the flow, and the steps of one lane are not together. Declare the lanes first, alone (`lane Customer`), and write `lane=` on a step: that step and the ones after it go in that lane, until another `lane=`. An `if`, a `while` and a `for` take `lane=` too.

<!-- picture: process/flowchart-code-lanes -->
```wombat
diagram flowchart "An order"
lane Customer
lane Shop
start lane=Customer
manual input "Choose the items"
process "Pay"
if "Paid?" lane=Shop {
  process "Pack the order"
  process "Ship it"
  display "Track the parcel" lane=Customer
} else {
  display "Say the card failed" lane=Customer
}
end
```

![Two lanes side by side, Customer and Shop. The customer chooses and pays; the question Paid? is in the Shop lane, whose yes packs and ships, and the customer tracks the parcel; no goes back to the customer, who is told the card failed; both reach End](../img/process/flowchart-code-lanes.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=ZY5dCgIxDITfe4qQe4iIFxDWC4Q2a4P9I-0ii3h36a4ui75lMvNN4oRuShHGkB_WkzbAU4KsjhVNoMRwnmrLkXVVg8_F1NaDXR82N1KaKICkMjXAs8-5MjTPII1jRVM0W64V8EIzGhn7IO6Ia02vhacB2MXsfeE_v-yswUsBaX3npJZAM-BVv_lCajngz3sv4FB5ObExA80LYUkdjCSB3R9mODnzBg&name=process-flowchart-code-lanes)

A lane with lanes inside keeps a block, with only the lanes in it: `lane Shop { lane Desk  lane Office }`, each on its own line. A step in a group stays in the lane of the group.

### Names, notes and lines

A step with a name can get a note, or a line from a store of data. The stores (`database`, `stored data`…) are not steps: they do not join the order, and they keep their own lines. An `if`, a `while` and a `for` take a name before the question: `if check "list[i] = x?" { … }`.

<!-- picture: process/flowchart-code-names -->
```wombat
diagram flowchart "Find x in a list"
start
process "i = 1"
database list "The list"
while more "i <= n?" {
  if check "list[i] = x?" {
    display "Found at i"
    end
  }
  process "i = i + 1"
}
display "Not found"
end
list -> check
note "stops at the first match" on more
```

![The database The list beside the question about item i of the list, with an arrow into it; yes goes to Found at i and an End; a note on "i <= n?" says it stops at the first match](../img/process/flowchart-code-names.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY6xTgQxDAV7f8WT2xMFPXt0V1LRIQqTeInFbrKKje4Qun9HWU5I1G_Gnmzy3mXFvLRzKtIDfLKacYFVCBbzYPKQHrT1ltQdbJhwz5Ql5E1cdwj8XPSGn4stirV1HezDhPrI-CbAZqSi6QM8wBd7xYTLbQOy-bbIF_jUPmuGBIz3QWsm4ErAvwTDYWRc6U98aoF5yEzD2bvujr8_qbZQsEfbfNyOopite2CVSIXR6p5MPw&name=process-flowchart-code-names)

## Everything on one table

| Written | What it is |
|---|---|
| `start`, `end`, `end done "Done"` | where it begins and ends |
| `process`, `preparation`, `predefined`, `manual operation`, `delay` | steps |
| `decision d "Question?"`, `d -> a : yes` | a question and its answers |
| `data`, `manual input`, `display`, `document`, `documents` | input and output |
| `database`, `stored data`, `internal storage`, `direct access` | where data is kept |
| `loop start`, `loop end` | the limits of a loop |
| `connector c "A"`, `page p "2"` | the flow goes on elsewhere |
| `merge`, `or`, `junction`, `parallel` | paths that meet, parallel steps |
| `lane L { … }` | who does each step |
| `note`, `group`, `style`, `rank`, `place`, `align` | as in free diagrams |

Each symbol is also a shape of [free diagrams](../free/boxes.md#the-shapes-of-a-flowchart). The card and the paper tape of the old standards are left out: they are media nobody uses now.

## What Wombat checks

<!-- expect: error: each way out of the decision "d" says its answer -->
```wombat
diagram flowchart
start
decision d "Ok?"
process a "A"
end
start -> d
d -> a
d -> end : no
a -> end
```

```text
error: each way out of the decision "d" says its answer, after " : ": d -> a : yes
```

<!-- expect: error: nothing leaves an end -->
```wombat
diagram flowchart
start
process a "A"
end
start -> a -> end
end -> a
```

```text
error: nothing leaves an end: end is where the flowchart stops. Start the line from the step before it.
```

<!-- expect: warning: "a" has 2 ways out, and it is not a decision -->
```wombat
diagram flowchart
start
process a "A"
process b "B"
end
start -> a
a -> b
a -> end
b -> end
```

```text
warning: "a" has 2 ways out, and it is not a decision: put a decision after it, to say which way to go (decision d "Question?").
```

<!-- expect: warning: the start never reaches "b" -->
```wombat
diagram flowchart
start
process a "A"
process b "B"
end
start -> a -> end
b -> b
```

```text
warning: the start never reaches "b": draw a line into it.
```

And also: each box is declared once; nothing goes into a start; a decision has two ways out or more, with different answers; a warning for more than one start, for a box from which no way leads to an end, and for a connector with no partner.

Next: [BPMN](bpmn.md), for the processes of a business.
