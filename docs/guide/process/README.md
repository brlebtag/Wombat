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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=RY0xDkIhEER7TjHZngv8AgsTE1s9AQG-EJQlLMb82xv5qNXMvs3M-GRvzT6w3vnlom0ddPpaUtJt66o2dkEELgaXQcch0tllUj64JIkLOIPOZccH-mUkpgq6xlT_rIX1WTzoMpRUKH5fgjZzRBtwVjzMqFiwBZlg5hcUVuOpDT4dk8_rDQ&name=process-both-flowchart)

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

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=LY1LCsMwEEP3cwoxe18gixTabrroh_QErj2Ng4kdPC4lty-4Xkk8Cckvdi52xWtbE_j4uN6YtNpSoeB78VKYqtUIF8RF8KmJ1uwi02yrfO2OHMGX9KeH3tewbOBnWLYOirw_yYOnpkySPAR8zkmYFGbsF2ZEjpSbaSMDdtEO-siAlKmFZoRQp83_AA&name=process-both-bpmn)

Both are placed by Wombat, and take [notes](../free/groups-notes-styles.md#notes), [styles](../free/groups-notes-styles.md#styles) and the [layout hints](../free/layout.md#hints) as free diagrams do.
