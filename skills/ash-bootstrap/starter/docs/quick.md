# Quick work here

What the command `quick` needs to know of this project. It grows by one line when an agent went wrong without it.

**A new app, once,** while `CLAUDE.md` still has `<...>` fields: fill its first line, delete the template comment and the other
fields; set `look: "playground"` in `config/config.exs`. Without `--one-lang` it also gets the owner's language alone:
`default_lang` and `langs: ["ru"]` there, `ru.json` in the import of `assets/lib/i18n.ts`. Then delete this paragraph.

- **Read first,** in one call and by path: "How it is built" in `CLAUDE.md`;
  `.claude/skills/live-vue/references/ash_live_vue/ash_live_vue.md`; the nearest screen, in a new app `/dev/vue_demo`
  (`lib/app_template_web/live/vue_demo_live.ex`, the folder `vue_demo` beside it, `assets/vue/VueDemo.vue`). More on Ash or Phoenix, one topic at a time:
  the `SKILL.md` of `ash-framework` and `phoenix-framework` in `.claude/skills` lists the files.
- **A real resource** differs from the demo: `AshPostgres.DataLayer`; its domain stands in `ash_domains` (`config/config.exs`) and has
  `use Boundary, top_level?: true, deps: [AppTemplate], exports: [...]`; `AppTemplateWeb` names it in its `deps`. Then
  `mix ash.codegen <name>` and `mix ash.migrate`.
- **Words** go into the one file of the owner's language, `priv/i18n/<lang>.json`.
- **Who is there.** The app has a sign-in: its actor and policies, no way past them. It has none and nobody asked for one: whoever has a
  secret link is in. The record found by its random slug is the actor, assigned as `current_user`, the policies compare with
  its id, and `once: true` works; a name a person types is kept in `localStorage`. Asked for: `bin/add-login` of the skill `ash-bootstrap`.
- **Press** with `bin/phones` (bare, it prints its words); the second phone only when several people see the thing. One picture at most.
- **Commit** to the main branch while nobody uses the app, then to a branch of its own. The commit hook takes seconds:
  who calls whom, how long a file is.
- **A service of this machine,** when the owner asks for it: `NATIVE_RUNTIME.md` of the skill `ash-bootstrap`, then `deploy/native/deploy`.
- **Made solid,** it no longer needs `vue_demo`: delete it and its tests if they are still there. The full check is `mix precommit`.
