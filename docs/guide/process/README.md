# Process diagrams

Two diagrams show **the steps of a task, in order**:

| Diagram | For | First line |
|---|---|---|
| [Flowchart](flowchart.md) | the steps of an algorithm or a simple process, with the symbols of ISO 5807: the first diagram of many programming classes | `diagram flowchart` |
| [BPMN](bpmn.md) | how a business works: who does what, in which order, and what they send to each other, with the standard BPMN 2.0 | `diagram bpmn` |

Choose the flowchart for one person or one program; choose BPMN when several people or companies take part, when messages, timers or errors matter, or when the diagram is for a business team.

The same steps, in both:

<!-- picture: process/both-flowchart -->
```wombat
diagram flowchart "Flowchart"
start
process check "Check stock"
decision ok "In stock?"
process ship "Ship"
process refund "Refund"
end
start -> check -> ok
ok -> ship : yes
ok -> refund : no
ship -> end
refund -> end
```

![A flowchart from Start to End: Check stock, the decision In stock?, then Ship for yes and Refund for no](../img/process/both-flowchart.svg)

<!-- picture: process/both-bpmn -->
```wombat
diagram bpmn "BPMN"
start s "Order"
task check "Check stock"
gateway ok "In stock?"
task ship "Ship"
task refund "Refund"
end e "Done"
s -> check -> ok
ok -> ship : yes
ok -> refund : no
ship -> e
refund -> e
```

![The same steps in BPMN, left to right: a thin circle, Check stock, a diamond, Ship and Refund, and a thick circle](../img/process/both-bpmn.svg)

Both are placed by Wombat, and take [notes](../free/groups-notes-styles.md#notes), [styles](../free/groups-notes-styles.md#styles) and the [layout hints](../free/layout.md#hints) as free diagrams do.
