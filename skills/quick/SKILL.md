---
name: quick
description: From an idea to a page the owner can press, in minutes, with no interview, tests or reviews. In an empty place it makes the app first; in an Onefire project it adds the feature.
argument-hint: "[what to build]"
disable-model-invocation: true
---

# Quick

The owner trades reliability for speed and takes the risk: a rough thing in 5 minutes is worth more to them than the same thing in 45. They find what is broken by pressing it. Your measure is the minutes from the request to the link.

It holds for this task and the remarks on it, until the owner says **"make it solid"** (in any language) or gives a new task without the command. It stands above the project's `CLAUDE.md` on the gate, tests, `docs/product/`, samples of screens, looks to choose from, copies and reviews. The architecture stays: it is what lets the demo become a product. The hooks stay too: a red one says what to mend.

1. **Read the project's `docs/quick.md`:** what to copy, how to press it, where to commit, what to leave alone. It goes before this file. An older app without one: the architecture in its `CLAUDE.md`, and the nearest code like yours. An empty place: `<skills-root>/ash-bootstrap/bin/new-app <path/app_name> --lang <en|ru> --one-lang` in the language the owner speaks, about 20 seconds, the first one on a machine a few minutes; name it yourself, go into it, and read that page there. `<skills-root>` is the parent of the directory of this file.
2. **Write it yourself, in one go.** Decide what is unclear the simplest way and name it at the end. A sign-in, roles and policies that the project has are used as they are.
3. **Press the main action once.** It works: hand it over. It fails: mend that and press again. Two mends did not help: cut a side piece out and hand over the rest; when it is the main action itself that fails, stop and show the error.
4. **Hand over:** the commit, the link, up to three lines on what to press, one line on what you cut and decided. What the owner says next is one batch and the same round.

**Ask first:** data that people have entered, in the dev database too; a reset of any database; money, secrets, access for strangers, a deploy, a push.

**"Make it solid"** ends the mode: write tests for the main action and for who may do what, run the project's full check once and mend what is red. A new app that grows into a product goes on with `/new-ash-project`.
