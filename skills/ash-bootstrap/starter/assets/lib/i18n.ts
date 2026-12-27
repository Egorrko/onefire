import type words from "../../priv/i18n/en.json"

/** The words of the page in the language of the person: `t("close")`, `t("demo.left", { count: 5 })`.
    The page carries those of its own language alone (root.html.heex); the files are `priv/i18n/<lang>.json`,
    and a key that they do not have is a type error. See `AppTemplate.I18n`. */
type Words = typeof words
type Params = Record<string, string | number>
type Text = string | Partial<Record<Intl.LDMLPluralRule, string>>

const own = JSON.parse(document.getElementById("words")?.textContent || "{}") as Record<string, Text>
const rules = new Intl.PluralRules(document.documentElement.lang || "en")

export function t<K extends keyof Words>(
  key: K,
  // a counted text takes its form from `count`
  ...[params = {}]: Words[K] extends object ? [params: Params & { count: number }] : [params?: Params]
): string {
  const found = own[key] ?? key
  const text = typeof found === "string" ? found : (found[rules.select(Number(params.count))] ?? found.other ?? key)
  return text.replace(/%\{(\w+)\}/g, (all, name: string) => String(params[name] ?? all))
}
