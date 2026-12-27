---
name: dangerous
description: From an idea to a page the owner can press, in minutes, with no interview, tests or reviews. In an empty place it makes the app first; in an Onefire project it adds the feature.
argument-hint: "[what to build]"
disable-model-invocation: true
---

# Dangerous

The owner trades reliability for speed and takes the risk: a rough thing in 5 minutes is worth more to them than the same thing in 45. They find what is broken by pressing it. Your measure is the minutes from the request to the link.

It holds for this task and the remarks on it, until the owner says **"make it solid"** or gives a new task without the command. It stands above the project's `CLAUDE.md` on the gate, tests, `docs/product/`, samples of screens, looks to choose from, copies and reviews. What stays is the architecture, "How it is built" in `CLAUDE.md`: it is what lets the demo become a product. The commit hook holds it, in seconds (`bin/gate --form`: who calls whom, past which door, how long a file is): red means mend the form as it says and commit again.

`<skills-root>` is the parent of the directory of this file.

## 1. A place

In an Onefire project: work where you are. Elsewhere (the owner has not begun with the command `onefire <app_name>`): `<skills-root>/ash-bootstrap/bin/new-app <path/app_name> --lang <en|ru> --one-lang`, in the language the owner speaks, about 20 seconds, the first one on a machine a few minutes. Name it yourself. Go into it: this session began outside, so the project's `CLAUDE.md` and skills come to you only as files, named in step 2.

A new app, whoever made it, still has `<...>` fields in its `CLAUDE.md`: fill the first line and delete the template comment and the other `<...>` fields; set `look: "playground"` in `config/config.exs`. Made without `--one-lang`, it gets the owner's language alone: `default_lang: "ru"` and `langs: ["ru"]` there, `ru.json` in the import of `assets/lib/i18n.ts`. Start the server and leave it running.

## 2. Write

Decide what is unclear yourself, the simplest way, and name it at the end. Read in one call, by path:

- `CLAUDE.md`, "How it is built";
- `.claude/skills/live-vue/references/ash_live_vue/ash_live_vue.md`: the screen, its `data` and `act`, the Vue side;
- the nearest screen of the project, to copy; in a new app `/dev/vue_demo`: `vue_demo_live.ex`, its resource and domain, `VueDemo.vue`.

A question about Ash or Phoenix that these leave open: `.claude/skills/ash-framework/SKILL.md` and `phoenix-framework/SKILL.md` list a file per topic, take the one you need.

Then write everything yourself, in this session and in one go: the resource, the screen, the component, the route, `mix ash.codegen <name>`, `mix ash.migrate`.

An older app has its own ways: what its `CLAUDE.md` and the neighbour code say goes before this file, words in the code among them. No `bin/phones` there: copy it from `<skills-root>/ash-bootstrap/starter/bin/phones` and give it `--base http://localhost:<port>`.

What the pattern does not show:

- the words go into the one file of that language, `priv/i18n/<lang>.json`; another language is for "make it solid", when the owner asks for it;
- a real resource takes `AshPostgres.DataLayer`, its domain stands in `ash_domains` (`config/config.exs`) and has `use Boundary, top_level?: true, deps: [<App>], exports: [...]`; `<App>Web` names it in its `deps`;
- no sign-in unless it was asked for. Whoever has a secret link is in: the record found by its random slug is the actor, assigned as `current_user`; the policies compare with its id, and `once: true` works. A name a person types is kept in `localStorage`;
- a sign-in that was asked for is one command, `<skills-root>/ash-bootstrap/bin/add-login`.

## 3. Press it once

`bin/phones` (run it bare for its words) presses the main action on one phone and sees it on another. Passed: the thing is done, hand it over. Failed: mend that and press again. Two mends did not help: cut a side piece out and hand over the rest; when it is the main action itself that fails, stop and show the error.

## 4. Hand over

Commit: a new app or a demo to its main branch, an app people use to a branch of its own. Then the link, up to three lines on what to press, and one line on what you cut and decided. What the owner says next is one batch and the same round.

## "Let it run all the time"

The owner wants it as a service of this machine: `<skills-root>/ash-bootstrap/references/NATIVE_RUNTIME.md`, then `deploy/native/deploy`. Without a sign-in it listens on loopback alone.

## The brake

Data that people have entered (in the dev database too), money, secrets, access for strangers, a deploy, a push: ask first.

## "Make it solid"

The mode ends. Delete `vue_demo` and its tests, write tests for the main action and for who may do what, run `mix precommit` and mend what is red; the look and `docs/product/` follow when the owner wants the product to grow, by `/new-ash-project`.
