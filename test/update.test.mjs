// onefire update on apps made from old versions of the starter, out of the history of this repository:
//   node --test test/
// Files alone (--files-only), so a few seconds and no network. It needs the whole history, not a shallow clone.
import assert from "node:assert/strict"
import { execFile, execFileSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { after, describe, test } from "node:test"
import { mergeDeps, mergeJson, mergeLock, newer } from "../skills/ash-bootstrap/lib/merge.mjs"
import { render } from "../skills/ash-bootstrap/lib/starter.mjs"

const onefire = join(import.meta.dirname, "..")
const STARTER = "skills/ash-bootstrap/starter"
const RULES = "skills/ash-bootstrap/templates/claude/CLAUDE.md"
/** 0.5.0, and the last one with gettext. */
const OLD = "c46a9a9"
const OLDER = "9c07117"

const work = mkdtempSync(join(tmpdir(), "onefire-test-"))
after(() => rmSync(work, { recursive: true }))
const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_AUTHOR_NAME: "test",
  GIT_AUTHOR_EMAIL: "test@localhost",
  GIT_COMMITTER_NAME: "test",
  GIT_COMMITTER_EMAIL: "test@localhost",
}
const git = (cwd, ...words) => execFileSync("git", words, { cwd, env, encoding: "utf8", maxBuffer: 1 << 28 }).trimEnd()
const values = { app: "demo_shop", module: "DemoShop", port: "4020", vite: "5193", lang: "ru", oneLang: false }
const starterNow = (path, v = values) => render(path, execFileSync("git", ["show", `HEAD:${STARTER}/${path}`], { cwd: onefire }), v).toString()

/** An app as new-app of that time left it; `edit` is what its people did since. */
function appOf(name, commit, edit = {}, v = values) {
  const root = join(work, name, v.app)
  mkdirSync(root, { recursive: true })
  const tar = execFileSync("git", ["archive", `${commit}:${STARTER}`], { cwd: onefire, maxBuffer: 1 << 28 })
  execFileSync("tar", ["x", "-C", root], { input: tar })
  writeFileSync(join(root, "CLAUDE.md"), execFileSync("git", ["show", `${commit}:${RULES}`], { cwd: onefire }))
  execFileSync("node", [join(onefire, "skills/ash-bootstrap/lib/starter.mjs"), root, JSON.stringify(v)])
  change(root, { "config/dev.exs": text => text.replace(/secret_key_base: "[^"]+/, 'secret_key_base: "the-secret-of-this-app') })
  git(root, "init", "-q")
  save(root, "🔥 initial commit from the ash-bootstrap starter")
  change(root, edit)
  if (Object.keys(edit).length) save(root, "work")
  return root
}
function change(root, edit) {
  for (const [path, how] of Object.entries(edit)) {
    const at = join(root, path)
    if (how === null) rmSync(at)
    else {
      mkdirSync(dirname(at), { recursive: true })
      writeFileSync(at, typeof how === "string" ? how : how(readFileSync(at, "utf8")))
    }
  }
}
function save(root, words) {
  git(root, "add", "-A")
  git(root, "commit", "-qm", words)
}
async function update(root, ...words) {
  const done = await new Promise(end =>
    execFile(join(onefire, "bin/onefire"), ["update", ...words], { cwd: root, env, encoding: "utf8" }, (error, stdout, stderr) =>
      end({ status: error ? error.code : 0, stdout, stderr }),
    ),
  )
  const copy = /^the branch \S+: (.*)$/m.exec(done.stdout)?.[1]
  return { code: done.status, said: done.stdout + done.stderr, copy, read: path => readFileSync(join(copy, path), "utf8") }
}
/** What lies in the folder of an app, git's own state of it with it. */
const state = root => [git(root, "rev-parse", "HEAD"), git(root, "status", "--porcelain"), git(root, "branch"), git(root, "worktree", "list")].join("\n")
const lineOf = (text, path) => text.split("\n").find(line => line.startsWith(`  ${path}`))
const section = (said, name) => (said.split(new RegExp(`\\n${name} \\d+\\n`))[1] ?? "").split("\n\n")[0]

describe("onefire update", { concurrency: 6 }, () => {
  test("untouched, changed and deleted: each comes out as it should", async () => {
    const root = appOf("three", OLD, {
      "bin/phones": null,
      "docs/ui.md": text => "Ours first.\n" + text,
      "lib/demo_shop/notes.ex": "defmodule DemoShop.Notes do\nend\n",
    })
    const before = state(root)
    const plan = await update(root, "--plan")
    assert.equal(plan.code, 0, plan.said)
    assert.equal(state(root), before, "the plan changes nothing")

    const done = await update(root, "--files-only")
    assert.equal(done.code, 0, done.said)
    assert.equal(git(root, "status", "--porcelain"), "", "the folder of the app is as it was")
    assert.equal(git(root, "rev-parse", "HEAD"), before.split("\n")[0])

    assert.equal(done.read("bin/gate"), starterNow("bin/gate"))
    assert.ok(section(done.said, "replaced").includes("bin/gate"))
    assert.equal(done.read("docs/ui.md"), "Ours first.\n" + starterNow("docs/ui.md"))
    assert.ok(section(done.said, "merged").includes("docs/ui.md"))
    assert.ok(!existsSync(join(done.copy, "bin/phones")))
    assert.match(lineOf(done.said, "bin/phones"), /deleted in the app/)
    // new in the starter since, and the app's own
    assert.equal(done.read(".githooks/pre-commit"), starterNow(".githooks/pre-commit"))
    assert.ok(existsSync(join(done.copy, "lib/demo_shop/notes.ex")))

    // what is the app's
    assert.match(done.read("config/dev.exs"), /secret_key_base: "the-secret-of-this-app"/)
    assert.match(done.read("config/runtime.exs"), /"PORT", "4020"/)
    assert.match(done.read("bin/walk"), /"4020"/)
    assert.match(done.read("config/config.exs"), /default_lang: "ru"/)
  })

  test("again, at once: nothing to update, and no file changes", async () => {
    const root = appOf("again", OLD)
    const { copy, code } = await update(root, "--files-only")
    assert.equal(code, 0)
    save(copy, "the update")
    for (const folder of [copy, root]) {
      const before = state(folder)
      const again = await update(folder)
      assert.equal(again.code, 0, again.said)
      assert.match(again.said, /^nothing to update/)
      assert.equal(state(folder), before)
    }
    git(root, "merge", "-q", "--ff-only", git(copy, "branch", "--show-current"))
    assert.match((await update(root)).said, /^nothing to update/)
  })

  test("the next update begins where the last one ended", async () => {
    const root = appOf("next", OLD, { "bin/gate": text => text + "// ours\n" })
    const stamp = git(onefire, "log", "-1", "--format=%H", "ecb9aac", "--", STARTER, RULES)
    // as an update to ecb9aac would have left it
    change(root, {
      ".onefire": stamp + "\n",
      "bin/gate": render("bin/gate", execFileSync("git", ["show", `ecb9aac:${STARTER}/bin/gate`], { cwd: onefire }), values).toString() + "// ours\n",
    })
    save(root, "an update")
    const done = await update(root, "--files-only")
    assert.match(done.said, new RegExp(`from ${stamp.slice(0, 7)}`))
    assert.equal(done.read("bin/gate"), starterNow("bin/gate") + "// ours\n")
  })

  test("a file the app put back to an older version is not replaced by the next update", async () => {
    const root = appOf("refused", OLD)
    const stamp = git(onefire, "log", "-1", "--format=%H", "dc20c85", "--", STARTER, RULES)
    // brought to dc20c85, where bin/walk is newer than in OLD or the same; bin/phones of OLD was kept
    change(root, { ".onefire": stamp + "\n" })
    save(root, "an update that left the old files")
    const done = await update(root, "--files-only")
    assert.ok(!section(done.said, "replaced").includes("bin/phones"), done.said)
  })

  test("a conflict is a conflict of git: no commit before it is mended", async () => {
    const root = appOf("conflict", OLD, { "bin/test-partitioned": text => text.replace(/^rm -rf "\$out".*$/m, 'rm -rf "$out" ours') })
    const done = await update(root)
    assert.equal(done.code, 1)
    assert.match(section(done.said, "CONFLICT"), /bin\/test-partitioned: 1 place/)
    assert.match(done.read("bin/test-partitioned"), /^<<<<<<< the app\n.*ours$/m)
    assert.match(git(done.copy, "status", "--porcelain", "--", "bin/test-partitioned"), /^UU/)
    assert.throws(() => git(done.copy, "commit", "-qm", "hide it"))
    assert.match((await update(done.copy, "--continue")).said, /not mended[^]*bin\/test-partitioned/)
    git(done.copy, "add", "-A")
    assert.match((await update(done.copy, "--continue")).said, /not mended[^]*bin\/test-partitioned/, "added with its marks")
  })

  test("dropped by the starter: an untouched file goes, a changed one stays", async () => {
    const root = appOf("dropped", OLDER, { "priv/gettext/errors.pot": text => text + "# ours\n" }, { ...values, lang: "en" })
    const done = await update(root, "--files-only")
    assert.ok(!existsSync(join(done.copy, "lib/demo_shop_web/gettext.ex")))
    assert.ok(existsSync(join(done.copy, "priv/gettext/errors.pot")))
    assert.match(lineOf(done.said, "priv/gettext/errors.pot"), /dropped/)
  })

  test("the first page, the demo and the README do not come back", async () => {
    const demo = ["lib/demo_shop_web/live/vue_demo_live.ex", "assets/vue/VueDemo.vue", "assets/vue/VueDemo.test.ts"]
    const root = appOf("own", OLDER, {
      ...Object.fromEntries(demo.map(path => [path, null])),
      "README.md": "# The shop\n",
      "lib/demo_shop_web/controllers/page_html/home.html.heex": "<h1>The shop</h1>\n",
    }, { ...values, lang: "en" })
    const done = await update(root, "--files-only")
    assert.equal(done.read("README.md"), "# The shop\n")
    assert.equal(done.read("lib/demo_shop_web/controllers/page_html/home.html.heex"), "<h1>The shop</h1>\n")
    for (const path of demo) assert.ok(!existsSync(join(done.copy, path)), path)
    assert.ok(!/README|home\.html|[Vv]ue_?[Dd]emo/.test(section(done.said, "CONFLICT")))
  })

  test("a file carried over by hand since is where the app stands", async () => {
    const later = path => render(path, execFileSync("git", ["show", `dc20c85:${STARTER}/${path}`], { cwd: onefire }), values).toString()
    const root = appOf("carried", OLD, { "bin/walk": later("bin/walk"), "bin/gate": later("bin/gate") })
    const done = await update(root, "--files-only")
    assert.equal(done.code, 0, done.said)
    assert.equal(done.read("bin/walk"), starterNow("bin/walk"))
    assert.equal(done.read("bin/gate"), starterNow("bin/gate"))
  })

  test("another port and one language since: no conflict beside them", async () => {
    const root = appOf("values", OLD, {
      "config/config.exs": text => text.replace("langs: :all", 'langs: ["ru"]\n\nconfig :demo_shop, ours: true'),
      "config/runtime.exs": text => text.replace('"4020"', '"4111"'),
    })
    const done = await update(root, "--files-only")
    assert.equal(done.code, 0, done.said)
    assert.match(done.read("config/config.exs"), /langs: \["ru"\]\n\nconfig :demo_shop, ours: true/)
    assert.match(done.read("bin/walk"), /"4020"/, "the app left it there")
  })

  test("an app that has another name since", async () => {
    const root = appOf("renamed", OLD)
    const renamed = { ...values, app: "corner", module: "Corner" }
    for (const path of git(root, "ls-files").split("\n")) {
      if (path === "AGENTS.md" || path === ".agents/skills" || path.endsWith(".woff2") || path.endsWith(".ico")) continue
      const to = path.replaceAll("demo_shop", "corner")
      const text = readFileSync(join(root, path), "utf8").replaceAll("DemoShop", "Corner").replaceAll("demo_shop", "corner").replaceAll("DEMO_SHOP", "CORNER")
      change(root, { [path]: null, [to]: text })
    }
    save(root, "another name")
    const done = await update(root, "--files-only")
    assert.equal(done.code, 0, done.said)
    assert.equal(done.read("dev/mix/tasks/corner.test_db.ex"), starterNow("dev/mix/tasks/app_template.test_db.ex", renamed))
    assert.equal(git(done.copy, "ls-files", "-c", "-o", "--", "*demo_shop*"), "")
    assert.ok(!/demo_shop/.test(done.said.split("\nthe branch")[0]))
  })

  test("migrations: none is changed, one the app has under another number is not added", async () => {
    const old = "priv/repo/migrations/20261125072604_add_oban.exs"
    const root = appOf("migrations", OLD, {
      [old]: text => text + "# ran like this\n",
      "priv/repo/migrations/20261223080000_add_once_marks.exs": null,
      "priv/repo/migrations/20270101000000_add_once_marks.exs": "# ours\n",
    })
    const done = await update(root, "--files-only")
    assert.match(done.read(old), /ran like this/)
    assert.equal(git(done.copy, "ls-files", "-o", "-c", "--", "priv/repo/migrations/*add_once_marks.exs").split("\n").length, 1)
  })

  test("packages: the newer version, the app's own, the options of the app", async () => {
    const mix = (...deps) => `defmodule A do\n  defp deps do\n    [\n${deps.map(dep => `      ${dep}`).join(",\n")}\n    ]\n  end\nend\n`
    const before = mix('{:ash, "~> 3.0"}', '{:req, "~> 0.5"}', '{:jason, "~> 1.2"}', '{:gettext, "~> 1.0"}', '{:dns, "~> 0.2"}')
    const ours = mix('{:ash, "~> 3.0"}', '{:own, "~> 9.0"}', '{:req, "~> 0.7"}', '{:jason, "~> 1.3", only: :dev}', '{:gettext, "~> 1.0"}')
    const theirs = mix('{:ash, "~> 3.4"}', '# why\n      {:tidewave, "~> 0.9"}', '{:req, "~> 0.6"}', '{:jason, "~> 1.4"}', '{:dns, "~> 0.3"}')
    const { texts } = mergeDeps(before, ours, theirs, [before])
    assert.equal(texts[1], mix('{:ash, "~> 3.4"}', '# why\n      {:tidewave, "~> 0.9"}', '{:own, "~> 9.0"}', '{:req, "~> 0.7"}', '{:jason, "~> 1.4", only: :dev}'))
    assert.equal(texts[0], texts[1])

    const json = (...packages) => JSON.stringify({ dependencies: Object.fromEntries(packages) })
    const done = mergeJson(json(["a", "^1.0.0"], ["b", "^1.0.0"]), json(["a", "^3.0.0"], ["b", "^1.0.0"], ["own", "1"]), json(["a", "^2.0.0"], ["b", "^1.1.0"], ["c", "1"]), {
      choose: newer,
      skip: () => false,
    })
    assert.deepEqual(JSON.parse(done.text).dependencies, { a: "^3.0.0", b: "^1.1.0", c: "1", own: "1" })

    const lock = (...versions) => `%{\n${versions.map(([name, version]) => `  "${name}": {:hex, :${name}, "${version}", "x"},\n`).join("")}}\n`
    assert.equal(
      mergeLock(lock(["a", "1.9.0"], ["b", "1.0.0"]), lock(["a", "1.10.0"], ["b", "1.0.0"], ["own", "1.0.0"]), lock(["a", "1.9.5"], ["b", "1.1.0"]), []),
      lock(["a", "1.10.0"], ["b", "1.1.0"], ["own", "1.0.0"]),
    )
  })

  test("words: new keys come, the texts of the app stay", async () => {
    const done = mergeJson('{"a": "A", "b": "B"}', '{"a": "Ours", "b": "B"}', '{"a": "A2", "b": "B2", "c": "C", "demo.x": "X"}', {
      choose: ours => ours,
      skip: key => key.startsWith("demo."),
    })
    assert.deepEqual(JSON.parse(done.text), { a: "Ours", b: "B2", c: "C" })
  })
})
