// The page of a component test: English words, whatever the default language of the app is.
import words from "../../priv/i18n/en.json"

const script = document.createElement("script")
script.id = "words"
script.type = "application/json"
script.textContent = JSON.stringify(words)
document.head.append(script)
document.documentElement.lang = "en"
