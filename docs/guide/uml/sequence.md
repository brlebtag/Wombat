<!-- diagram: uml sequence -->
# Sequence diagrams

A sequence diagram shows **the messages between parts of a system, in the order of time**. Each part is a column (a **lifeline**); time goes down; each message is an arrow from one column to another. Use it to explain one use of the system step by step: who calls whom, who answers, what repeats, and what happens when something fails.

## At a glance

<!-- file: examples/checkout-sequence.wombat -->
<!-- picture: uml/sequence-glance -->
```wombat
diagram uml sequence "Checkout"

actor customer : Customer
lifeline web : WebShop
lifeline orders : OrderService
lifeline receipt : Receipt
lifeline bank : PaymentGateway
lifeline mail : MailService

customer -> web : checkout(cart) {
  web -> orders : place(cart) {
    create orders -> receipt : Receipt(order)
    loop 1..3 [not charged] {
      orders -> bank : charge(total) {
        return result
      }
    }
    alt [result.ok] {
      orders ->> mail : sendConfirmation()
    } else {
      orders -> orders : cancel()
    }
    destroy receipt
    return order
  }
  return page
}
ref Login(customer) over=customer,web
```

![The frame sd Checkout: lifelines from customer to mail, the messages in order of time, a created receipt that is destroyed, a loop and an alt fragment, and a ref to Login](../img/uml/sequence-glance.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bZFPa8MwDMXv_hSPnhJYC2O3wHLpYZeNjfWwQ9lBcdTW1LEzRWkpo999LH8L20XIes_yT3LpaC9Uoa08Gv5qOVjGYn1ge4ytLowhq1Fg20ZjxYIM6yE13u3Yu8A4c4EMH1xsDrGey1FKlgYZXn-TDcvJWZ5lYcuuVmR477NZKigckeGNLhUHfSLlM11muSLnkeGFnB-7mglwmQ88dpghsSSa4tugE5b5DFZ7snyjA1aYdEJf5n8pk05LO7ePscb9avWAbYgKeyDZc_k59MJNm2Gi3pFoVPLpZAOEtZUA4ab1OlSvZo7kFdteXcXjPw_k41IaDuU6hp2TitTFkPSkV7Bv-B-waReWgmU_2rtYcqMSL-MOzA1pd830xqFU057N1Qjv8Bz3LiTjl6SIJ5bH8Xh35sL8AA&name=uml-sequence-glance)

## Your first one

<!-- picture: uml/sequence-first -->
```wombat
diagram uml sequence "Login"
actor user : User
lifeline app : App
lifeline db : Database
user -> app : login(name, password) {
  app -> db : findUser(name) {
    return user
  }
  return welcome
}
```

![The frame sd Login with three columns, user, app and db. login goes from user to app; while app works on it (a thin bar), it calls findUser on db, which answers user with a dashed arrow; then app answers welcome](../img/uml/sequence-first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RY69CoNAEIT7fYrBKoH4AhZCIGXaPMDqrXJwf9nzsBDfPXiGpJ2Zb2aM5VnZo3iHLO8iYRQ0zzjb0BCPS1SULIoOryxKzk7ibBBwSuhwT-kvmQEdHrzwwFmoUm3_Dbqj8BLYyw2Jc16jmis2QvXb_oQnG8wxU4OnDagsRUN9QcBOP2UVN0YvtNMH&name=uml-sequence-first)

- `lifeline app : App` is a **column**: a box with `name : Type` and a dashed line down. `actor user : User` is a stick figure. The columns follow the order of the code.
- `user -> app : login(…)` is a **call**: the user sends a message and waits.
- The **block** `{ … }` after a call is the time app works on it: Wombat draws a thin **activation bar** on app's line for those rows. The messages app sends meanwhile go in the block.
- `return welcome` is the **answer**: a dashed arrow back to the caller. It goes last in the block of its call.

**Time goes down, in the order of the code.** Wombat does not move the messages, so a sequence diagram has no `direction=`, `rank`, `place` or `align`.

## Lifelines

<!-- picture: uml/sequence-lifelines -->
```wombat
diagram uml sequence "Lifelines"
actor customer : Customer
lifeline web : WebShop
lifeline :Server
customer -> web : open()
web -> :Server : get()
```

![Three columns: a stick figure customer : Customer, a box web : WebShop, and a box :Server with only a type](../img/uml/sequence-lifelines.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=Rcs9DsIwFAPg_Z3C6tQOvUCGLqxsHZjTYEqk_JSXBK6PkAJstvX56u2uNqLFgMJHY3LEcPY3Bp9YBrGuZoVrpeZIhcGpRwkd4cUNBhdu6z0f_9ms1CdVft956TQfTOMknzIvXweDnXWc5A0&name=uml-sequence-lifelines)

| Written | Drawn |
|---|---|
| `lifeline web : WebShop` | a box with name and type |
| `lifeline :Server` | a box with only the type: any server |
| `actor customer : Customer` | a stick figure |

Lifelines are declared outside the blocks, before or after the messages.

## Calls, signals and answers

<!-- picture: uml/sequence-messages -->
```wombat
diagram uml sequence "Kinds of message"
lifeline a : Client
lifeline b : Server
a -> b : get() {
  return data
}
a ->> b : notify()
a -> a : check()
```

![A solid arrow with a filled head, get(), and a dashed arrow back, data; a solid arrow with an open head, notify(); a small loop on a, check()](../img/uml/sequence-messages.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RYwxDgIhFER7TjHZCgovsIWNpaUn-MKAPwIbgTUxxrsbdwvLN3nzgkpqUrCWjM7HyuqJ6aw1dCwRhb1L4mSyRmathGDGKSvr-G9XzLiwPdmM4HDcOHFYh7cBGsfaKoIMMZ9N2I26DI0v6_bPr-tv9HfrzBc&name=uml-sequence-messages)

| Written | What it is | Drawn |
|---|---|---|
| `a -> b : get()` | a **call**: a waits for the answer | solid line, filled head |
| `return data` | the **answer** to the call whose block it is in | dashed line back, open head |
| `a ->> b : notify()` | a **signal**: a goes on without waiting | solid line, open head |
| `a -> a : check()` | a message to itself | a small loop |

## Creating and destroying

<!-- picture: uml/sequence-create -->
```wombat
diagram uml sequence "A session"
lifeline app : App
lifeline s : Session
app -> app : login() {
  create app -> s : Session(user)
  app -> s : use()
  destroy s
}
```

![The box s : Session starts lower, at the row where app creates it with a dashed arrow; after use(), its lifeline ends with an X](../img/uml/sequence-create.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TYs9CoQwEIX7OcXDKhZewELwDHuCoG9lICYxYwpZ9u6LKKzt9zOrX4pfUdcA41YZJ6IZYTTTFBsJ-mbQSPic0WPM-Y8MPV5XKKfuhrsKadHoWnwEmAr9fu3d8FxcNZZW8FTV6E400_aSDph85Qc&name=uml-sequence-create)

- `create app -> s : Session(user)`: app creates s. The box of s is drawn at this row, not at the top.
- `destroy s`: s ends. Its line stops with an **X**, and nothing can happen on it later.

## Lost and found messages

<!-- picture: uml/sequence-lost-found -->
```wombat
diagram uml sequence "Lost and found"
lifeline sensor : Sensor
lifeline hub : Hub
* ->> sensor : wake
sensor ->> hub : reading
hub ->> * : log
```

![wake comes to sensor from a black dot; reading goes from sensor to hub; log leaves hub and ends at a black dot](../img/uml/sequence-lost-found.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RYoxDoMwEAT7e8WK0hIfcEGdgo4XHPHhWJizYueU70cmSHQ7OxMSx8oH7Mho8jbRp2CYS_uANWArpmGgnDbJSQVNtJUKj-Uct3jZCo-HreQwTtMdfnkXuqiLf1iFQ9JInfrr4JFLpB8&name=uml-sequence-lost-found)

- `* ->> sensor : wake` is a **found** message: it comes from somewhere we do not show (a black dot).
- `hub ->> * : log` is a **lost** message: nobody we show gets it.

## Fragments: alt, opt and loop

<!-- picture: uml/sequence-alt -->
```wombat
diagram uml sequence "Payment"
lifeline shop : Shop
lifeline bank : Bank
alt [card] {
  shop -> bank : chargeCard()
} else [transfer] {
  shop -> bank : requestTransfer()
} else {
  shop -> shop : askAgain()
}
opt [gift] {
  shop -> shop : wrap()
}
loop 1..3 [not confirmed] {
  shop -> bank : confirm()
}
```

![Three frames: alt with three parts split by dashed lines, card, transfer and else; opt with gift; loop 1..3 with not confirmed](../img/uml/sequence-alt.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=dc4xCsJAEIXhfk_xsNJCQewsBPUCgnbBYkwmyZLN7Dq7QUS8uyQqWmg78z34C0uVUouudYh87lhyxmhH15YljYyzJTsrjFj7gCX2tQ-f44mkwRIbksaQS8hy0uKIm8HTT1dvktekFW9Ji_HE3MEuMrKkJLFk_bnQPiamw8t8Zt_2VUWxWVdkpUfGh4SssmU6_qIXpTAw533AfDZbIBOfkHsprbb8J__5HYYP&name=uml-sequence-alt)

A **fragment** is a frame around some rows, with its operator in the corner:

- `alt [g] { … } else [h] { … } else { … }`: **one** of the parts, the first whose guard is true. `else` without a guard is the part taken when none is true.
- `opt [g] { … }`: the part **only if** the guard is true.
- `loop 1..3 [g] { … }`: the part **again and again**, at least 1 and at most 3 times; `loop [g]` alone repeats while the guard is true.

## Fragments: par and break

<!-- picture: uml/sequence-par -->
```wombat
diagram uml sequence "In parallel"
lifeline app : App
lifeline mail : Mail
lifeline sms : SMS
par {
  app ->> mail : send()
} and {
  app ->> sms : send()
}
break [no network] {
  app -> app : retryLater()
}
```

![A frame par with two parts split by a dashed line, the mail and the SMS sent at the same time; a frame break with no network](../img/uml/sequence-par.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY4xCsJAEEX7PcUnlRZeIEXAUjBVSrEY3VGWzE7W2Q0i4t2FaIi2778H3we6GkWMUZD5NrKeGdVOkchIhKVyEi4sQRmUEmpsU1pQpCCo0VKQBeaYUaNrO5fI8HSYyk3TzHpm9au1e4HU_-2fcp7dyZh6HHSAcrkP1h9_7O8d42KPPRW2KXkD&name=uml-sequence-par)

- `par { … } and { … }`: the parts run **at the same time**.
- `break [g] { … }`: when the guard is true, the part runs and the rest of the enclosing fragment (or of the diagram) is skipped.

## The other operators

<!-- picture: uml/sequence-operators -->
```wombat
diagram uml sequence "Operators"
lifeline a : A
lifeline b : B
critical {
  a -> b : lock()
}
neg {
  a -> b : delete()
}
assert {
  a -> b : save()
}
strict {
  a -> b : first()
  a -> b : second()
}
seq {
  a -> b : one()
}
ignore ping {
  a -> b : work()
}
consider work, done {
  a -> b : done()
}
```

![Seven frames, one under the other, with critical, neg, assert, strict, seq, ignore ping and consider work, done in their corners](../img/uml/sequence-operators.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=XY5BCsJADEX3c4rQVQt6gS4EvYBniDNpCU6TNhl1Id5d6CDSLvPfz-clxtFwgseUwWl5kESC5jqTYVHzJmQeKLMQIPRw_p836OESonHhiBneAQDheFrzrPHeduEThMYtSZSp0MrQnaxsseOzQi_GcQcHNi9tt-lTVEn1g5ZtXaVO8ShqBDPLzuWlVi2jinMiW5MDJBXaWf-2vg&name=uml-sequence-operators)

| Operator | Means |
|---|---|
| `critical` | nothing else may happen in between: the part is atomic |
| `neg` | the part must **not** happen: it is a wrong trace |
| `assert` | the part is the only right thing at this point |
| `strict` | the messages happen in exactly this order, across lifelines |
| `seq` | the order on each lifeline holds, but not across them (the default) |
| `ignore m1, m2` | the messages m1 and m2 may also happen here, and do not count |
| `consider m1, m2` | only the messages m1 and m2 count here |

## Fragments inside fragments

<!-- picture: uml/sequence-nested -->
```wombat
diagram uml sequence "Nested"
lifeline app : App
lifeline api : API
loop [more pages] {
  app -> api : getPage() {
    alt [ok] {
      return page
    } else {
      return error
    }
  }
}
```

![A loop frame holding the call getPage, and inside the call an alt with two answers, page and error](../img/uml/sequence-nested.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=XYu7DsIwFEP3fIXVCQZ-gAGJkQV1rzpcURNF5MVNOlX9d9TQATF48Dn25MSqBMzBo_A9Mz6I7s5SOXXGuye9i4TkjDOuOf8it6H-ZnxKGUNISmSxLCMWg3Y5XfaZZe3F8nBsChBfMaTXuFdAWWeN7d_ICvrCf03VpF9vtqzmAw&name=uml-sequence-nested)

Fragments go inside fragments and inside calls. In the block of a call, each part of an `alt` may end with its own `return`; then nothing comes after the `alt` in that block.

## References

<!-- picture: uml/sequence-ref -->
```wombat
diagram uml sequence "Buy"
actor user : User
lifeline shop : Shop
lifeline bank : Bank
ref Login(user) over=user,shop
user -> shop : buy() {
  shop -> bank : pay()
  return ok
}
ref Delivery(shop)
```

![A frame ref Login over user and shop, then the call buy, then a frame ref Delivery over shop](../img/uml/sequence-ref.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RYxBCoMwEEX3c4qPKwP1AkJdSJfdlR4g2qkGY2InRgildy-xSHefx3_vYfQgekacLQK_IrueUbQxFaT71QtiYEGNe2Aha55sjWOE0S-ocRv98oeddhNqtNpNJPzE1Q_GldlX8BvLOc9TVmmPVs3R6WIqFd6EH6iao7XoVCoChNcoDn6iz56-sDUbSyrzX9EX&name=uml-sequence-ref)

`ref Login(user)` is a frame that stands for **another sequence diagram**, drawn somewhere else. It covers the lifelines named in its parentheses, or the ones given with `over=user,shop`.

## Notes

<!-- picture: uml/sequence-notes -->
```wombat
diagram uml sequence "Notes"
lifeline app : App
lifeline cache : Cache
app -> cache : get(key) {
  note "Kept for 5 minutes." on cache
  return value
}
```

![The call get(key); beside the cache's lifeline, at that row, a note: Kept for 5 minutes.](../img/uml/sequence-notes.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RYsxCgIxFAX7f4pHKi20s9lCEEvBO4T4dg0mPzH7I4h4d1kErQaGmUv0U_MZPSfMvHdqINy5GGcnKY5MUQlfKwYcav2r4MOVGHBcKEuw2f_kRFvd-FzjJYAWI9yJ1TCWhh1y1G6ctw5Fv4sAjdab4uFTp7zlAw&name=uml-sequence-notes)

`note "…" on cache` puts a note beside the lifeline, at its row.

## Messages that take time

<!-- picture: uml/sequence-delay -->
```wombat
diagram uml sequence "Slow"
lifeline web : Web
lifeline store : Store
lifeline log : Log
web ->> store delay=2 : save(file)
web ->> log : saving(file)
web ->> log : saved(file)
```

![save(file) is a slanted line that arrives at store two rows lower; meanwhile saving and saved go to log](../img/uml/sequence-delay.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=dYsxCoNAFER7TzFYxSJNyoV4gnQWqb_uuHz47qIbFW8vEolVqoH33niVMMmAeTBkjjNjR5SNpbUsTHuaRmJlC4c32wvlT5oIh-bYC1sKcHilUByfe12foafJ9nzAIcvCW6_G6pd8T1kWjeGfoj_NDg&name=uml-sequence-delay)

`delay=2` makes the message arrive two rows later. The line is slanted, and the rows in between hold other messages.

## Gates

<!-- picture: uml/sequence-gates -->
```wombat
diagram uml sequence "Upload"
lifeline web : WebShop
lifeline log : Logger
[ -> web : upload(file) {
  web ->> log : saving(file)
  web ->> ] : saved
  return done
}
```

![upload(file) comes in from the left side of the frame to web; saved leaves through the right side; done goes back to the left side](../img/uml/sequence-gates.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TYu9DoIwFIX3-xQnTDrwAgx9AjdjHIxDoYfa5NJioToQ390ESHT9flywPtsBZVBMfBbGjqguoybrKtHQU0Mk3mzR4Mr2_EjjD2vyaHBK3jPLDbXZw7L-hz4oj1gEK66N2YfJvkL0m_6T903RCZA5lxzhUqR85As&name=uml-sequence-gates)

A **gate** is a point on the frame, for a message from outside the diagram or out of it: `[ -> web` comes in from the left side, `web ->> ]` leaves by the right side. The answer of a call through a gate goes back to the frame. Gates need the frame.

## Parts and decomposition

<!-- picture: uml/sequence-parts -->
```wombat
diagram uml sequence "Stores"
lifeline web : WebShop
lifeline store[2] : Store ref StoreInside
web -> store : save(file)
```

![The column store with the selector 2, of type Store, with ref StoreInside under its name; save(file) goes to it from web](../img/uml/sequence-parts.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFUozc1RKE4tLE3NS05VUAouyS9KLVbiyslMS83JzEtVKE9NUrBSCE9NCs7IL0AIF4PURRvFKlgpgLUoFKWmQVieecWZKalcIH26dhB1ClYKxYllqRppmTmpmlwA&name=uml-sequence-parts)

- `store[2]`: one part **chosen among many**, with the selector in brackets. The lines call it by its name, `store`.
- `ref StoreInside` after the type: the inside of this lifeline is drawn in another sequence diagram.

## Styles and the frame

<!-- picture: uml/sequence-style -->
```wombat
diagram uml sequence "No frame" frame=off
style warn stroke=#c0392b text=#c0392b
lifeline app : App
lifeline db : DB
app -> db : query() {
  return rows
}
app -> db style=warn : dropTable()
```

![No frame around the diagram; the second message, dropTable(), is red](../img/uml/sequence-style.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=TY3LCsIwFET3-YqhbtqFILqyUEFx7cofSJsbKebVm4RaxH8XW0RXw5kZOKqXN5YW2RpEGjK5jlBcPDRLS8USjddaxDQZwijZISb2d2pW3Wa337ZI9EhfEKbXZHpHkCGgxjGEX6Va1DifxGdaHxYcMvFUVngKgClldmA_RvH6e83qZlbXUOzDVbaGykq8AQ&name=uml-sequence-style)

UML draws a sequence diagram in its frame, `sd` and its name: Wombat does too, and `frame=off` leaves it out. A `style` is declared at the top, and a message takes it with `style=`.

## Everything on one table

| Written | What it is |
|---|---|
| `lifeline a : A`, `lifeline :A`, `actor a : A` | the columns |
| `a -> b : m() { … return x }` | a call, its activation and answer |
| `a ->> b : m`, `a -> a : m` | a signal, a message to itself |
| `create a -> b : B()`, `destroy b` | creating and ending a lifeline |
| `* ->> a : m`, `a ->> * : m` | found and lost messages |
| `alt [g] { } else [h] { }`, `opt`, `loop 1..3 [g]` | choices and repeats |
| `par { } and { }`, `break [g]` | parallel parts, a way out |
| `critical`, `neg`, `assert`, `strict`, `seq`, `ignore m`, `consider m` | the other operators |
| `ref Name(a) over=a,b` | another diagram, by reference |
| `note "…" on a` | a note on a lifeline |
| `a ->> b delay=2 : m` | a message that takes time |
| `[ -> a : m`, `a ->> ] : m` | gates |
| `lifeline s[2] : S ref Inside` | a part, a decomposition |
| `style`, `frame=off` | styles, no frame |

## What Wombat checks

<!-- expect: error: "return" answers a call -->
```wombat
diagram uml sequence
lifeline a
lifeline b
a -> b : x
return y
```

```text
error: "return" answers a call: write it in the block of the call, a -> b : get() { … return value }
```

<!-- expect: error: an asynchronous message (->>) has no answer -->
```wombat
diagram uml sequence
lifeline a
lifeline b
a ->> b : x {
  return y
}
```

```text
error: an asynchronous message (->>) has no answer. Use a call (->) to have one: a -> b : …
```

<!-- expect: error: b was destroyed (line 4) -->
```wombat
diagram uml sequence
lifeline a
lifeline b
destroy b
a -> b : x
```

```text
error: b was destroyed (line 4): nothing happens on its lifeline after that.
```

<!-- expect: error: "else" is for alt. -->
```wombat
diagram uml sequence
lifeline a
lifeline b
opt [x] {
  a -> b : x
} else {
  a -> b : y
}
```

```text
error: "else" is for alt. Start another fragment after the "}" of this opt.
```

<!-- expect: error: a sequence diagram keeps the order of the code -->
```wombat
diagram uml sequence
lifeline a
lifeline b
rank same a b
```

```text
error: a sequence diagram keeps the order of the code: "rank" does not apply. Move the lines instead.
```

And also: `return` is once, at the end of its block (or once in each part of an `alt`); nothing happens on a lifeline before its `create`; `and` is only in `par`; a fragment holds messages; a loop's minimum is not above its maximum; a `ref` covers the lifelines it uses; gates need the frame.

## Not drawn yet

A lifeline drawn with its own parts inside (a decomposition is only named, with `ref`), and the duration and time constraints written beside the messages (`{0..2s}`). For the time of each state, see [timing diagrams](timing.md).

Next: [communication diagrams](communication.md), the same messages on the links between objects.
