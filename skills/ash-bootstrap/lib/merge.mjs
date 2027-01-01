// The files of an app that are not merged line by line: versions of packages, words, locks.

const numbers = version => (/\d+(\.\d+)*/.exec(version)?.[0] ?? "0").split(".").map(Number)

/** Of two versions or requirements the one that asks for more; the first when they ask for the same. */
export function newer(one, other) {
  const [a, b] = [numbers(one), numbers(other)]
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0) ? one : other
  }
  return one
}

const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value)
const equal = (one, other) => JSON.stringify(one) === JSON.stringify(other)

/**
 * Key by key. `choose` decides between two texts of a key that both sides have changed, `skip` leaves out a
 * new key. Null when it cannot: the sides differ in something else than a text, or a file is not JSON.
 */
export function mergeJson(before, ours, theirs, { choose, skip }) {
  const notes = []
  let stuck = false
  const merge = (base, app, next, path) => {
    const done = { ...app }
    for (const key of new Set([...Object.keys(base), ...Object.keys(next)])) {
      const [was, has, is] = [base[key], app[key], next[key]]
      const name = [...path, key].join(".")
      if (equal(was, is) || equal(has, is)) continue
      if (isObject(is) && isObject(has) && !Object.keys(is).includes("other")) done[key] = merge(isObject(was) ? was : {}, has, is, [...path, key])
      else if (has === undefined) {
        if (was === undefined && !skip(name)) {
          done[key] = is
          notes.push(`+ ${key}`)
        }
      } else if (equal(was, has)) {
        if (is === undefined) delete done[key]
        else done[key] = is
        notes.push(is === undefined ? `- ${key}` : typeof is === "string" ? `${key} ${is}` : key)
      } else if (is === undefined) notes.push(`${key} stays, the starter has dropped it`)
      else if (path.at(-1) === "scripts") stuck = true
      else if (typeof is === "string" && typeof has === "string") {
        done[key] = choose(has, is)
        if (done[key] !== has) notes.push(`${key} ${is}`)
      } else if (typeof choose(has, is) !== typeof has) stuck = true
    }
    // npm sorts the packages by name
    return path.length && /ependencies$/.test(path.at(-1)) ? Object.fromEntries(Object.entries(done).sort(([a], [b]) => (a < b ? -1 : 1))) : done
  }
  try {
    const [base, app, next] = [before || "{}", ours, theirs].map(text => JSON.parse(text))
    const done = merge(base, app, next, [])
    return stuck ? null : { text: JSON.stringify(done, null, 2) + "\n", notes: notes.length > 12 ? [`${notes.length} keys`] : notes }
  } catch {
    return null
  }
}

/** The list of deps/0 in mix.exs: where it lies, and its entries with the comments above each. */
function depsOf(text) {
  const head = /defp? deps(\(\))? do\n\s*\[\n/.exec(text)
  if (!head) return null
  const begin = head.index + head[0].length
  const entries = []
  let at = begin
  for (;;) {
    const lead = /^(\s*(#.*)?\n|[ \t]+(?=[{\]])|,)*/.exec(text.slice(at))[0]
    at += lead.length
    if (text[at] !== "{") return text[at] === "]" ? { begin, end: at, entries, tail: lead } : null
    let depth = 0
    let end = at
    for (let quoted = false; end < text.length; end++) {
      if (text[end] === '"' && text[end - 1] !== "\\") quoted = !quoted
      if (quoted) continue
      if ("{[(".includes(text[end])) depth++
      if ("}])".includes(text[end]) && --depth === 0) break
    }
    const tuple = text.slice(at, end + 1)
    entries.push({ name: /^\{:(\w+)/.exec(tuple)?.[1], lead: lead.replace(/^,/, "").replace(/^\n/, ""), tuple })
    at = end + 1
  }
}

/**
 * The packages of mix.exs by name. The three texts come back with one and the same list in each, so that
 * only the rest of the file is left to merge line by line. Null when a list is not one of plain entries.
 */
export function mergeDeps(before, ours, theirs, history) {
  const [base, app, next] = [before, ours, theirs].map(depsOf)
  if (!base || !app || !next) return null
  const notes = []
  const flat = tuple => tuple.replace(/\s+/g, " ")
  const find = (list, name) => list.entries.find(entry => entry.name === name)
  // every form in which the starter has ever had a package: an app that has one of them has not changed it
  const had = new Set(history.flatMap(text => depsOf(text)?.entries ?? []).map(entry => flat(entry.tuple)))
  const entries = []
  for (const entry of app.entries) {
    const [was, is] = [find(base, entry.name), find(next, entry.name)]
    const left = (was && flat(was.tuple) === flat(entry.tuple)) || had.has(flat(entry.tuple))
    if (!is) {
      if (was && left) notes.push(`- ${entry.name}`)
      else entries.push(entry)
      continue
    }
    const lead = was && entry.lead === was.lead ? is.lead : entry.lead
    if (flat(is.tuple) === flat(entry.tuple) || (was && flat(was.tuple) === flat(is.tuple))) {
      entries.push({ ...entry, lead })
    } else if (left) {
      notes.push(`${entry.name} ${versionOf(is.tuple)}`)
      entries.push({ ...is, lead })
    } else {
      const [has, wants] = [versionOf(entry.tuple), versionOf(is.tuple)]
      const plain = /^"/.test(has) && /^"/.test(wants)
      if (plain && newer(has, wants) === wants && has !== wants) {
        notes.push(`${entry.name} ${wants}, its options are the app's`)
        entries.push({ ...entry, tuple: entry.tuple.replace(has, wants) })
      } else {
        notes.push(`${entry.name} stays ${has}, the starter has ${wants}`)
        entries.push(entry)
      }
    }
  }
  for (const [i, is] of next.entries.entries()) {
    if (find(app, is.name) || find(base, is.name)) continue
    const after = next.entries.slice(0, i).reverse().map(one => entries.findIndex(entry => entry.name === one.name)).find(at => at >= 0) ?? -1
    entries.splice(after + 1, 0, is)
    notes.push(`+ ${is.name}`)
  }
  const list = entries.map(entry => entry.lead + entry.tuple).join(",\n") + "\n    "
  const put = (text, { begin, end }) => text.slice(0, begin) + list + text.slice(end)
  return { texts: [put(before, base), put(ours, app), put(theirs, next)], notes }
}

const versionOf = tuple => /(?:ref|tag|branch): ("[^"]+")/.exec(tuple)?.[1] ?? /^\{:\w+,\s*("[^"]+")/.exec(tuple)?.[1] ?? "?"

/**
 * mix.lock by package: the newer version from Hex; of a commit, the starter's when the app has one of the
 * starter's. It is where "mix deps.get" begins, which then checks it against mix.exs and drops nothing newer.
 */
export function mergeLock(before, ours, theirs, history) {
  const parse = text => new Map([...text.matchAll(/^ {2}"([\w-]+)": (.*?),?$/gm)].map(([, name, entry]) => [name, entry]))
  const [base, app, next] = [before, ours, theirs].map(parse)
  const had = new Set(history.flatMap(text => [...parse(text).values()]))
  const version = entry => /^\{:hex, :\w+, "([^"]+)"/.exec(entry)?.[1]
  const done = new Map(app)
  for (const [name, is] of next) {
    const has = app.get(name)
    if (!has) done.set(name, is)
    else if (version(has) && version(is) ? newer(version(has), version(is)) !== version(has) : has === base.get(name) || had.has(has)) done.set(name, is)
  }
  return `%{\n${[...done].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, entry]) => `  "${name}": ${entry},\n`).join("")}}\n`
}
