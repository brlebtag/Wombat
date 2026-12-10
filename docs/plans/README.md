# Plans

Every new idea becomes a plan here: what changes in Wombat, the recommendations and what is still open. Nothing starts without the "go ahead". At the end of each stage, the plan says how it turned out.

## Still open

- [The proposal](proposal.md): why a diagram language with automatic layout, the sub-languages (`free` and `uml`), the layout engines and how to measure "the best layout", the eyes for Claude (`--check`, PNG, `--info`, `--at`, `--diff`), the page, the risks and the eight stages. Written on 10/12/2026. The prototype (stage 0) is done: our own layout and ELK on the same 14 diagrams, with the numbers and the pictures side by side. Our engine is as good or better in most of them and clearly better with groups. Decided: our own engine. All the stages got their go ahead on 10/12/2026. Stages 1 (the core and `free`, 0.1.0), 2 (the eyes: PNG, `--info`, `--at`, `--diff`, 0.2.0), 3 (UML structure: class, object, package, component, deployment, 0.3.0), 4 (UML behavior: use case, activity, state machine, 0.4.0), 5 (UML interactions: sequence and communication, 0.5.0), 6 (the studio, 0.6.0), 7 (the conversation in the file and the `wombat` skill, 0.7.0) and 8 (the guide, step by step, with the pictures checked by `npm test`, 0.8.0) are done: all eight stages.
- [The UML sub-language](uml-language.md): the notation of each UML diagram kind, from uml-diagrams.org, and a first draft of how to write it in Wombat, with the rules Wombat checks and the layout of each kind. Part of the proposal; the words are a draft until stage 3.
