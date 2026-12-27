import { expect, it, vi } from "vitest"
import ru from "../../priv/i18n/ru.json"

it("takes the form of a counted text from the language of the page", async () => {
  document.documentElement.lang = "ru"
  document.getElementById("words")!.textContent = JSON.stringify(ru)
  vi.resetModules()
  const { t } = await import("./i18n")
  expect([1, 2, 5, 21].map(count => t("demo.left", { count }))).toEqual([
    "Осталось 1 дело",
    "Осталось 2 дела",
    "Осталось 5 дел",
    "Осталось 21 дело",
  ])
})
