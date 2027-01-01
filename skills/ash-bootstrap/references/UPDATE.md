# After `onefire update`

The command has made a worktree with a branch beside the app. All of this happens there; the folder of the app and its databases stay as they are. `onefire update --help` has the options.

## Conflicts

Each conflict shows three sides: `the app`, `the starter before`, `the starter now`. What changed between the last two is the news; carry that news into the app's side.

- **The app's own version of the same thing** (its components, its gate, its way to refuse) stays. Take from the news what it lacks: a fixed bug, a new check.
- **A part the app does without** (words by language, the design kit, screens on `ash_live_vue`): delete its new files in this branch. They stay deleted in every later update. Put the files that were moved onto that part back with `git checkout HEAD -- <file>`. Then `mix.exs`, `config/` and the router name only what is there.
- **`CLAUDE.md`**: the rules come from the starter, the facts from the app. A rule that is not true of this app is rewritten to what is.
- **The look** (`assets/css/looks`) is the app's and is never touched, while the parts of the kit ask for new tokens: `npx vitest run assets/css` names the missing ones. Take their values from the starter's sample, or what the part had before; code that writes colours over the look gives them too.
- **`removed`** files were the starter's and untouched, but the app's code may still call them: `git grep` the module of each.

Done when `git grep -n '^<<<<<<<'` finds nothing and every file is in `git add`. Then `onefire update --continue` builds and commits.

## Red checks

`mix precommit` in the worktree. New checks find old bugs, so decide for each red one which it is:

- **A bug**: mend the app, in a commit of its own. `AtOnce` naming an act that gets through more often at once than in turn, or an edit that is lost in silence, is a bug until you can name why not. Rights, money, migrations and races get one review by someone who did not write the change.
- **Red before the update too**: run the same check on the commit under it. Mend it in the same commit as the bugs and say in the report that the main branch has it. A test that falls only on a busy machine is a race: read what else runs by the clock before blaming the load.
- **Right as it is**: an exception beside the check, with a reason about this product. "Each person answers for themselves, the last answer counts" is one (`last_wins:`); "the test fails" is none.
- **Nothing to check** (records in memory, a screen without acts): `unchecked:` in `config/test.exs` with that reason, in place of a test that is green whatever the code does.

`AtOnce` of `ash_live_vue` at `1ac671d` raises `BadMapError` on an act with three optional inputs: give it `last_wins: %{}`, a map.

A new screen for `Rights`: `RIGHTS=update mix test <file>` writes the table. Read every `yes` in it before the commit: the test only keeps what the table says.

Done when `mix precommit` is green and leaves nothing to commit.

## The merge

Keep the commit that `.onefire` names reachable in Onefire: the next update starts from it. After the merge, in the folder of the app, run the line that the command printed. A live app needs its release and its migrations as well: list for the owner the new files of `priv/repo/migrations`.
