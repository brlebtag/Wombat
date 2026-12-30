<!-- diagram: machinations -->
# Machinations diagrams

A Machinations diagram shows **the economy of a game**: what makes a resource, where it is kept, what spends it, and what makes it come faster or slower. With it you can see the loops of a game before you write it: the gold buys carts, the carts dig more gold.

The notation comes from the game designer Joris Dormans, in the book *Game Mechanics: Advanced Game Design* (with Ernest Adams). **Machinations** is also the name of a product, [machinations.io](https://machinations.io), which draws these diagrams and plays them. Wombat is not theirs: it has its own drawings of the symbols, made from what each one means. And Wombat **draws** the economy; it does not play it.

## At a glance

<!-- file: examples/game-mine.wombat -->
<!-- picture: economy/machinations-glance -->
```wombat
diagram machinations "A mine that grows"
# The economy of a small game: gold buys carts, and each cart digs more gold.
# Run: wombat examples/game-mine.wombat

source mine "Mine" auto
pool gold "Gold"
converter build "Build a cart" click
pool carts "Carts"
end rich "Rich"

mine -> gold id=dig : 1
gold -> build : 10
build -> carts : 1

# the dashed lines change or allow something
carts ..> dig : +1
gold ..> rich : >=100
```

![From left to right: the source Mine, with a bolt; a line with the rate 1; the pool Gold; the rate 10; the converter Build a cart, with a pointer; the rate 1; the pool Carts. A dashed line with +1 goes back from Carts to the first rate, and another, with >=100, goes from Gold to the end Rich](../img/economy/machinations-glance.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=LY7BbgMhDETvfMWIHNtsk-tKWantoadeov6AAy6gAo6AbZq_rxZysj22540N5AolJDI-ZGpBcoV-RQqZ0Tw1uCK3qtUOX57BRrKkO-QbhJooRjhKPMNJtLis9wpDpdVnULZgMr7PsMFVJCncDye1w3nNM26SLtTAf5SukevL5rXf0NPYKFVlLYZHHP0ZMmvQ2kRdReKA6g-JVisj-ZdL44LLGjb5rRfqfA0Tg_kZXz0g9PtWtOJsUYLx0OdgvFaqo_bLMA_2ZIPDjKPq83552M84HtRo98vDcrtSOzTPsFQ9W8SQucJ4yo4hBRSj3FAlcfMhOzX-pmnBoDw9MJvSQ81YTsfDQf0D&name=economy-machinations-glance)

Read it so: the mine gives 1 gold in each step. A click of the player turns 10 gold into a cart. Each cart adds 1 to what the mine gives. With 100 gold, the game ends.

It goes from left to right (`direction=down` on the first line turns it).

## Your first one

<!-- picture: economy/machinations-first -->
```wombat
diagram machinations "Ammo"
source reload "Reload" auto
pool clip "Ammo clip" start=25
sink shoot "Shoot" click
reload -> clip : 25
clip -> shoot : 1
clip ..> reload : ==0
```

![The source Reload, the pool Ammo clip with the number 25 inside, and the sink Shoot, joined by the rates 25 and 1; a dashed line with ==0 goes back from the clip to Reload](../img/economy/machinations-first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NY1BCsMgFET3nmL4-4Q2kI2g0Cu0J_iY0EjUH9Tcv0TT1QzDm5nF8zdzRGS3-cTVSyqgV4xCqsiZ3Yq8BuEF9G5K4LOKOkQCXPBHh5sllMq5mmlWxacdZROpoM8ldBFuV_fYYHtZY5pVc4O9eY1nT8bR_r81jHmoHw&name=economy-machinations-first)

There are two parts, as in every diagram of Wombat:

1. **The nodes**: the word of the symbol, a name for the lines, and the text in quotes.
2. **The lines**: `->` moves resources; `..>` moves nothing, it changes or allows something.

## The nodes

<!-- picture: economy/machinations-nodes -->
```wombat
diagram machinations
source farm "Source" auto
pool food "Pool" start=10
gate share "Gate" auto
converter cook "Converter" auto
sink eat "Sink" auto
pool meals "Pool"
end win "End"
farm -> food -> share
share -> cook
share -> eat
cook -> meals
meals ..> win : >=20
```

![One symbol of each kind: a source is a triangle up, a pool a circle, a gate a diamond, a converter a triangle with a bar, a sink a triangle down, an end a filled square in a square](../img/economy/machinations-nodes.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY5BCoNADEX3OUXIXmm7LDibUroteIKgUQd1UmZie_3CjNIuHyHv_d7zGHnFlbvJBzavIUHSLXaCA8cVqc1AyJspvFQXHFR7pKfqQpiMozXnE4xsgmniKEgPtuOh0_CWaBKxU52Rbgfv9-TDjMKG1Pow_1dW4SXtGZDQ48cHpHvoCfKwypUhlStZKPHK5dKPhA1yu3LFCcVc1y4rr-iaywm-&name=economy-machinations-nodes)

| Word | What it is | For example |
|---|---|---|
| `source` | makes resources, from nothing | a mine, a farm, the daily prize |
| `pool` | keeps resources; `start=10` is how many it has at first | gold, food, the lives of the player |
| `sink` | takes resources out of the game | food that is eaten, a tax, ammo that is shot |
| `gate` | keeps nothing: it shares out what comes in | a roll of the dice, a loot box |
| `converter` | takes some resources and gives others | a smith, a shop, a kitchen |
| `end` | stops the game | victory, defeat |

A sink is also called a *drain* in the books; here, it is `sink`.

## When a node acts

A game goes in **steps**. In each step, a node acts or waits. One word after the text says when, and the sign goes at the top right:

<!-- picture: economy/machinations-when -->
```wombat
diagram machinations
source rain "Every step" auto
source chest "The player clicks" click
source gift "Once, at the start" enable
pool water "Water"
pool gold "Gold"
pool gems "Gems"
rain -> water
chest -> gold
gift -> gems
```

![Three sources with their signs: a bolt for auto, a pointer for click, a power sign for enable](../img/economy/machinations-when.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NU45DsIwEOz9itHW5AvpUEoaJOrFWWILH5F3AeX3KLFSjebSzBx5aZyR2YdY2GIt6rR-mhc0jgV0_UrboCYrgT9WT9cHUQPdg2BNvEmDT9G_lTqesSW-DHQrXi5ggwWBGjcjSOFnErfWmvBjkwZ67EBdWmqaQVNN8ylIVtAkWckd14ax91y_MoxHxx2LO5Gs7g8&name=economy-machinations-when)

| Word | When |
|---|---|
| `auto` | in every step |
| `click` | when the player clicks on it |
| `enable` | once, when the game starts |
| nothing | it is passive: it waits for a line that makes it act, or for what others push into it |

## How a node moves resources

A pool **pulls**: when it acts, it takes from the nodes before it. Two words change this, with small arrows at the bottom left:

<!-- picture: economy/machinations-how -->
```wombat
diagram machinations
pool bag "Pushes" start=9 auto push
pool box "Pushes all or nothing" start=9 auto push all
sink shop "Pulls all or nothing" auto all
pool wallet "Wallet" start=5
pool one "One"
pool two "Two"
bag -> one : 3
box -> two : 3
wallet -> shop : 3
```

![A pool with one small arrow to the right (push), a pool with two (push all), and a sink with two small arrows to the left (all)](../img/economy/machinations-how.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bY6xDsIwDET3fIXlvRNiAIn-AgxIzC5ETYRrV3Wq8vnIaTvBZJ3vnX2vTP1EAwz0TFmoZBULoypDRz3gbbYUDcEKTeVyApqLwjhb2hj97AwQM-gEoiVl6f9EnAiW5Q2WdPQc82-s4k7WBwsxxwL4qHM_elxNlQh4lYirLIsC3hfF4NWbtvpnOARv2bTVd7ndbNq1h6--&name=economy-machinations-how)

- `push`, on a pool: it sends to the nodes after it, and does not take.
- `all`, on a pool, a gate or a sink: all or nothing. With 2 coins and a price of 3, it takes nothing, instead of 2.

## Lines that move resources

`a -> b` moves resources from `a` to `b`. After ` : ` comes the **rate**: how many go in each step. It is written in a small box on the line.

<!-- picture: economy/machinations-rates -->
```wombat
diagram machinations
source a "Source" auto
pool one "One"
pool three "Three"
pool dice "A die"
pool some "A chance"
pool slow "Once in a while"
a -> one
a -> three : 3
a -> dice : 2D6+1
a -> some : 25%
a -> slow : 5 every 60
```

![Five lines from one source: no text, 3, 2D6+1, 25% and 5 every 60, each to its own pool](../img/economy/machinations-rates.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=PY1BCsIwEEX3OcVnwJUIWqmLLATBvQu9wJAOJtBmJG0t3l6SVFfz31u86QI_Ew8Y2PkQeQoaRzPqnJyAQfeyCDxPal6qPTQK6BaFKk4-iYAe-ayqC05AF3ThZ0YdinGeo_vLXpdccoIQwVh86IUMY3fOT-qoeYtjxZK2aK6n7aGakrZo2s3KuWrRQt6SPjjtzRc&name=economy-machinations-rates)

| Rate | What it says |
|---|---|
| nothing | 1 |
| `3` | three |
| `D6`, `2D6+1` | what the dice give |
| `25%` | a chance |
| `all` | everything there is |
| `5 every 60` | five, once in 60 steps |

A text in quotes is a caption, and changes nothing: `mine -> gold : 3 "Dig"`.

`a -> b -> c : 2` is two lines; the rate is of the last one.

## Lines that change or allow

`a ..> b` is dashed: nothing moves along it. It looks at how many `a` has, and does something to `b`. The text says what:

<!-- picture: economy/machinations-states -->
```wombat
diagram machinations
source mine "Mine" auto
pool gold "Gold"
source guard "Guards" auto
pool army "Army"
source party "Party"
pool fun "Fun"
end over "Rich"
mine -> gold : 2
guard -> army : 1
party -> fun : 1
gold ..> guard : >=10
army ..> party
gold ..> over : >=100
```

![The pool Gold allows the source Guards with >=10 and the end Rich with >=100; the pool Army makes the source Party act, with a dashed line with no text](../img/economy/machinations-states.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=Tc49CsMwDAXgXacQ2hOSjoEaurRTofQGInYTQ2wFOy7k9sV2_ybB4-M9actTYIeOx9l63qz4CFFSGA066w3S1XpDyGkTWEUWnGTRSBdZNH3glDjkLJ_4bzm4HekU3P61K4dtR7rlQ1U9kkc6J09gvEZ5moB0t-NMUD5oVN0c8AB1qVG1ecAeal-jSksOim1b9f5qQHXsOyg-p8X_UFmrpoMX&name=economy-machinations-states)

| Text | What it says |
|---|---|
| nothing | when `a` acts, `b` acts too |
| `failed` | when `a` tried and could not, `b` acts |
| `>=6`, `<3`, `==0`, `!=0`, `1..5` | `b` works only while the number of `a` is so |
| `+1`, `-2`, `+1/3`, `+5%` | for each one in `a`, `b` changes by so much |
| `=` | `b` has the same value as `a` |
| `+1i` | changes how often a line moves (its `every`), not how many |

To ask if it is equal, write two signs, `==3`: one alone, `=`, copies the value.

## A line that changes a line

This is the heart of an economy: the more you have, the faster it comes. Give the solid line a name with `id=`, and point the dashed one to that name:

<!-- picture: economy/machinations-line -->
```wombat
diagram machinations "Interest"
source bank "Bank" auto
pool gold "Gold" start=100
sink rent "Rent" auto
pool rooms "Rooms" start=2
bank -> gold id=pay : 1 every 10
gold -> rent id=cost : 3
gold ..> pay : +1%
rooms ..> cost : +2
```

![A dashed line with +1% goes from Gold back to the rate of the line from Bank, and one with +2 goes from Rooms to the rate of the line to Rent](../img/economy/machinations-line.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY3BCoMwEETv-Yoh0JMoam-CHnopvfoHWxNsULOSrAX_vmha6GlgZ98b42gMtGCh4eU8iWMfoR9ebLBRtIq8hcHiSX6CvpGfNGgTVivzjJFnA33n2WhEoSBtVZYqOj8hWC_QvfXyDwTmJUL3R_yQWp3yvEs6Z9qVdjSoYN827KhKdRZ5l6TOtANHQYNrKoqiQ0Ky6qLSxHH7fmW1-gA&name=economy-machinations-line)

The dashed line stops at the small box of the rate. A line with a name and no rate shows its 1, so there is something to change.

A loop like the first one makes the rich richer; one with `-1` holds a player back. A good game has some of each.

## Gates and chances

A gate shares out what comes in. The rates of its lines are parts (`1`, `2`) or chances (`20%`, `80%`), not both. `random` draws a die in it: chance decides.

<!-- picture: economy/machinations-gate -->
```wombat
diagram machinations "Loot"
source box "Loot box" click
gate roll "Rarity" random
pool epic "Epic"
pool rare "Rare"
pool common "Common"
box -> roll : 1
roll -> epic : 5%
roll -> rare : 20%
roll -> common : 75%
```

![A click on Loot box sends 1 to a gate with a die, and from it 5% go to Epic, 20% to Rare and 75% to Common](../img/economy/machinations-gate.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RY3BCsIwEETv-YploceCCkXIoRfx5sk_WLehLibZso2gfy9NRE8zPIY3k9BslCAR3yVTEc0r4EW1oFv1aRzgpq9GtobAUfjhZioBTGMEvJJJeSMY5UmTW1QjhEUY8LwIYwNGFuo0fAFrSpoBTzXRbS_92JQe9q6WfmwmD0P3I1Xl4bD7o6_Mw3Ho3Ac&name=economy-machinations-gate)

## Groups, notes, styles and hints

They are the same as in a [free diagram](../free/groups-notes-styles.md).

<!-- picture: economy/machinations-group -->
```wombat
diagram machinations "Two parts"
style main fill=#fff4d6 stroke=#8a6d1f
group city "The city" {
  source tax "Tax" auto
  pool gold "Gold" style=main
}
group camp "The camp" {
  converter train "Train" click
  pool army "Army"
}
tax -> gold : 2
gold -> train : 5
train -> army : 1
note "Only the player trains." on train
```

![The group The city with Tax and Gold, the group The camp with Train and Army, and a note on Train](../img/economy/machinations-group.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NY5BasMwEEX3OsVnsnYhpQ3F4EBXXXbjCwyybItIGiHJbUTJ3YvteDVv89-bwfKU2MOznm3gYiVkUP8riJxKJpVLdQaebcBonetO4zi-DRfkkuRmutMHX4bzqKYkS4S2pYL62WxE-FNAliVpg8J3UM93Ai9FFBBFHCZxA-hL3EDYSt1aUo_Dxz4-fezj7tMSfkwqJqGk9Svq10PQzurb4eXkK-gz-UrqodZ2c91jLV7VBs31KWjxrnZqrvuwxVkFKQb0HVxFmQ2i43ok8wtBws7qHw&name=economy-machinations-group)

When a node is not where you want it, `rank same a b`, `place a below b` and `align a b c` say so ([layout](../free/layout.md)):

<!-- picture: economy/machinations-hints -->
```wombat
diagram machinations
source wood "Wood" auto
source iron "Iron" auto
converter forge "Forge" auto
pool swords "Swords"
pool shields "Shields"
rank same swords shields
place shields below swords
align wood forge swords
wood -> forge : 2
iron -> forge : 1
forge -> swords
forge -> shields
```

![Wood, Forge and Swords in one straight line; Iron and Shields below it](../img/economy/machinations-hints.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY6xDsIwDET3fIXlvQOMDB2RmBmYTWLaiDSunJb-PiJxgcnn5zv5QqRBaYKJ_BgzLVFycUVW9QybSAC8iQQEWhfZeVTJgBeVbNxLfrEurPAQHRjw_Bl2nEUSlE00FMBrnWhwjJwqbQKdUn5CoYn3gFncnMjzN3DnJJtZHKU45Na1fTdeSdcbPMHR1d5_5OCa6vo989vt7xs&name=economy-machinations-hints)

## A bigger one

<!-- file: examples/game-village.wombat -->
<!-- picture: economy/machinations-village -->
```wombat
diagram machinations "A village"
# A bigger economy: wood, stone and food, villagers and soldiers, and a raid every 10 steps.
# Run: wombat examples/game-village.wombat

source forest "Forest" auto
source quarry "Quarry" auto
source farm "Farm" auto
pool wood "Wood" start=20
pool stone "Stone"
pool food "Food" start=10
sink eat "Meals" auto
converter hut "Build a hut" click
converter wall "Build a wall" click
converter train "Train a soldier" click
pool huts "Huts"
pool walls "Walls"
pool people "Villagers" start=3
pool army "Soldiers"
source raid "Raid" auto
gate fight "Fight" random
pool lost "Raids lost"
sink won "Raids won"
end over "Defeat"
end victory "Victory"

forest -> wood id=chop : 2
quarry -> stone id=dig : 1
farm -> food id=harvest : 3
food -> eat id=meals : 3
wood -> hut : 10
hut -> huts : 1
stone -> wall : 15
wall -> walls : 1
people -> train : 1
food -> train : 5
train -> army : 1
raid -> fight : 1 every 10
fight -> won id=chance : 20%
fight -> lost : 80%

huts ..> people : +2
people ..> chop : +1
people ..> meals : +1
walls ..> chance : +5%
army ..> chance : +10%
lost ..> over : >=3
walls ..> victory : >=10
```

![A village: wood makes huts, huts bring villagers, villagers cut more wood and eat food; stone makes walls; villagers and food make soldiers; a raid comes every 10 steps, and walls and soldiers raise the chance to win it](../img/economy/machinations-village.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=ZZPBbtswDIbvegpCRU6pMztBgMFADHQYgl12WDu0Z9aibaG2lElysrz9IEpeU_RE6idNUf8HK429wwkmbAdtMGhrPMgHOOtxxJ6kuIMHeNV9Tw6otcZO1xou1qp78MEaAjQKOj7nT5xnzdtRaXL-nk8IDrUCOpO7QlWCD3TyG3EHj7OJ86ZXDEB_cTqN5L_0OFGRx21SUQhvZ9cSdNaRDyCPHCXgHOxS-zOjc1eQvzh-rHXoJpBHdFPWT9aO_BKQL9YqCT6gC4dtmSrpdfIpBpmkjpuPN81VKbw2b0AYQP4kHH0e3lpzJhfIwTAHkN9mPUYThjlIaEfdvt10XHAc31vi6XNPcKgNyN8ccDF36ePthjl4kD_m4PO6cZIH-RJDlk5kTyOBfF5QLQ_ZpTq66QryKaOTi3fMTj6iVvl5PQaCTvdDBBGDBIdG2SmNGW0kFPs95zK5dLFmUS_WSEFGgT2TA_mdOsKQlLNug40Un1MihcjMiybx0urQDvYENWxFRl40GZhWB6V7qKESTLxoEjatDgO6cxxTw06wVjQMTqvDFNFx4ZILEVsNVSliks6ep6Zr4ioRWw3VXnCWldSUfS6aDI7XyZMXZS9SVjTJ9tjDRseV2doaqv9_jEgSW2CSA2haih6Uq_ciO1_D13IlBK-82TQL9RrW22WzKGcP19WtuDixrkR6TurMd633K8HLflSrciX45igz0Rqaw-5mwgI16lUp_gE&name=economy-machinations-village)

## What Wombat checks

<!-- expect: error: no resource goes into a source -->
```wombat
diagram machinations
source mine "Mine" auto
pool gold "Gold"
gold -> mine : 1
```

```text
error: no resource goes into a source: mine makes them. Use a pool to keep them.
```

<!-- expect: warning: the chances out of the gate "roll" add up to 60% -->
```wombat
diagram machinations
source box "Box" click
gate roll "Roll" random
pool rare "Rare"
pool common "Common"
box -> roll
roll -> rare : 10%
roll -> common : 50%
```

```text
warning: the chances out of the gate "roll" add up to 60%: the other 40% of the resources are lost. Make them 100%, or add a line to a sink.
```

And also: only dashed lines leave a sink or touch an end; a dashed line ends on a node or on a line with that name; a text that is not a rate, a change or a condition gets a message that says what to write. Warnings: a source, a converter, a sink or a gate that nothing makes act; a converter with no way in or out; a gate that mixes parts and chances; an `end` no line reaches.

**Not drawn yet:** traders, delays, queues, registers, and resources with their own colors.

Back to [the guide](../README.md).
