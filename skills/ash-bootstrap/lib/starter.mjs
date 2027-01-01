// What a file of the starter becomes in an app: its name, its language, its ports. bin/new-app makes an
// app with it, bin/update-app compares an app with the starter through it, so the two cannot disagree.
//
//   node starter.mjs <folder> '{"app": "shop", "module": "Shop", "port": "4000", "vite": "5173", "lang": "en", "oneLang": false}'
//                    a fresh copy of the starter in <folder> becomes the app
import { lstatSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from "node:fs"
import { join } from "node:path"

/** Of a line of the starter: [the files, what is replaced, with what]. */
const VALUES = [
  [/^config\/config\.exs$/, /default_lang: "en"/, v => `default_lang: "${v.lang}"`],
  [/^config\/config\.exs$/, /langs: :all$/m, v => (v.oneLang ? `langs: ["${v.lang}"]` : "langs: :all")],
  // the keys of t in the browser are those of the default language
  [/^assets\/lib\/i18n\.ts$/, /i18n\/en\.json"/g, v => `i18n/${v.lang}.json"`],
  [/^config\/runtime\.exs$/, /System\.get_env\("PORT", "4000"\)/g, v => `System.get_env("PORT", "${v.port}")`],
  [/^config\/dev\.exs$/, /System\.get_env\("VITE_PORT", "5173"\)/g, v => `System.get_env("VITE_PORT", "${v.vite}")`],
  [/^assets\/vite\.config\.mjs$/, /VITE_PORT \?\? 5173/g, v => `VITE_PORT ?? ${v.vite}`],
  [/^assets\/vite\.config\.mjs$/, /(?<!VITE_)PORT \?\? 4000/g, v => `PORT ?? ${v.port}`],
  [/^bin\/(shot\.mjs|walk|phones)$/, /"4000"/g, v => `"${v.port}"`],
  [/^bin\/(shot\.mjs|walk|phones)$/, /else 4000/g, v => `else ${v.port}`],
  // rift copies take ports above the main checkout's; up runs the main one on its ports
  [/^\.rift\.toml$/, /PORT=4010 VITE_PORT=5183/g, v => `PORT=${+v.port + 10} VITE_PORT=${+v.vite + 10}`],
  [/^\.up\.toml$/, /^port = 4000$/m, v => `port = ${v.port}`],
  [/^\.up\.toml$/, /VITE_PORT:-5173/g, v => `VITE_PORT:-${v.vite}`],
  [/^\.up\.toml$/, /ports 4000 and Vite 5173/g, v => `ports ${v.port} and Vite ${v.vite}`],
]

export const isText = bytes => !bytes.includes(0)

export const renderPath = (path, v) => path.replaceAll("app_template", v.app)

/** The bytes of the starter's file `path` as the app `v` has them. */
export function render(path, bytes, v) {
  if (!isText(bytes)) return bytes
  let text = bytes.toString("utf8")
  for (const [files, line, value] of VALUES) if (files.test(path)) text = text.replace(line, () => value(v))
  // a mix task is called by the name of the app, whatever its modules are called
  const tasks = v.app.replace(/(^|_)([a-z0-9])/g, (_, _line, letter) => letter.toUpperCase())
  return Buffer.from(
    text.replaceAll("Mix.Tasks.AppTemplate", `Mix.Tasks.${tasks}`).replaceAll("AppTemplate", v.module).replaceAll("app_template", v.app).replaceAll("APP_TEMPLATE", v.app.toUpperCase()),
  )
}

if (realpathSync(process.argv[1]) === import.meta.filename) {
  const [root, values] = process.argv.slice(2)
  const v = JSON.parse(values)
  const walk = folder => {
    for (const name of readdirSync(join(root, folder))) {
      const path = folder ? `${folder}/${name}` : name
      const at = join(root, path)
      const stat = lstatSync(at)
      // a symlink keeps its target: AGENTS.md -> CLAUDE.md
      if (stat.isDirectory()) walk(path)
      else if (stat.isFile()) {
        const before = readFileSync(at)
        const after = render(path, before, v)
        if (!after.equals(before)) writeFileSync(at, after)
      }
      if (name.includes("app_template")) renameSync(at, join(root, folder, renderPath(name, v)))
    }
  }
  walk("")
}
