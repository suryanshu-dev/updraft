import { MORE } from './more.js'
import { RAW } from './prompts.js'
import WIKI from './wiki.json' with { type: 'json' }

export const TOP_KM = 102 // six perfect answers; space starts at 100 km
export const ROUNDS = 6
export const LEVELS = ['Sky', 'Kite', 'Cloud Nine', 'Jet Stream', 'Rocket'] // common to rare
const MAX_KM = TOP_KM / ROUNDS

export const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(a|an|the|some|my) (?=.)/, '')
const single = s => s.replace(/ies$/, 'y').replace(/(ch|sh|x|ss|o)es$/, '$1').replace(/([^su])s$/, '$1')
const tidy = s => single(plain(s)).replace(/ /g, '')

// Words people add or leave out, such as "river Nile" or "oak tree". The question's own words are added to these.
const EXTRA = 'mount mt mountain lake river tree flower dance dancing music breed dog bird fish shark cheese pasta sauce card game board movie film god goddess car motors plant spice powder flavour flavor ice cream colour color language juice drink bone gland machine electric fear being'.split(' ')
const EXACT = /state|capital|play$|film|god|solar|river|mountain|painter|superhero|brand|currency|language|element|bone|breed|board game/
const core = (s, extra) => { const all = plain(s).split(' '), left = all.filter(w => !extra.has(single(w))); return left.length && left.length < all.length ? tidy(left.join(' ')) : '' }

const more = MORE.trim().split('\n').map(l => l.split(' | '))
const spread = (list, from, to) => list.map((forms, i) => [forms, from + (to - from) * i / Math.max(1, list.length - 1)])
const parse = list => (list ?? '').split(', ').filter(Boolean).map(e => e.split('/'))

function build(ask, list) {
  const [, common, rare] = more.find(m => ask.includes(m[0])) ?? []
  const wiki = Object.entries(WIKI).find(([k]) => ask.includes(k))?.[1] ?? []
  const extra = new Set([...plain(ask).split(' '), ...EXTRA].map(single)), topic = new Set(plain(ask).split(' ').map(single))
  const names = [], rarity = [], keys = new Map(), grown = common || wiki.length, surname = ask.includes('painter')
  const add = ([forms, f], grouped, synonyms) => {
    const k = tidy(forms[0]), words = plain(forms[0]).split(' '), known = [k, ...(grouped ? [core(forms[0], extra)] : []), ...(synonyms ? forms.map(tidy) : []), ...(surname ? [words.slice(-2).join(''), words.at(-1)] : [])].find(x => keys.has(x))
    const at = known === undefined ? names.push(forms[0]) - 1 : keys.get(known)
    if (known === undefined) rarity.push(f)
    for (const x of [k, ...forms.map(tidy)]) if (x && !keys.has(x)) keys.set(x, at)
  }
  // Rarity runs from 0 (obvious) to 1. It is an estimate: list order by hand, fame on Wikipedia for the rest.
  spread(parse(list), 0, grown ? .85 : 1).forEach(e => add(e))
  spread(parse(common), .2, .55).forEach(e => add(e, true))
  spread(parse(rare), .7, 1).forEach(e => add(e, true))
  // Skips the topic itself ("bird"), codes with digits and very long titles.
  const usable = wiki.filter(([n]) => n.length < 34 && !/[\d(:]/.test(n) && !plain(n).split(' ').every(w => topic.has(single(w))))
  spread(usable.map(([n, ...also]) => [n, ...also.filter(a => a !== a.toUpperCase())]), .4, .95).forEach(e => add(e, true, true))
  const order = names.map((_, i) => i).sort((a, b) => rarity[a] - rarity[b]), place = []
  order.forEach((old, now) => { place[old] = now })
  for (const [k, i] of keys) keys.set(k, place[i])
  const top = rarity[order.at(-1)], short = new Map()
  for (const [k, i] of [...keys]) { const c = core(names[order[i]], extra); if (c && !keys.has(c) && !short.has(c) && k === tidy(names[order[i]])) short.set(c, i) }
  return { extra, short, keys, names: order.map(i => names[i]), rarity: order.map(i => rarity[i] / top) }
}

// Each list is built when its question first comes up, so the page opens fast on phones.
export const PROMPTS = RAW.trim().split('\n').map(line => {
  const [ask, list] = line.split(' | ')
  let made
  const p = { ask }
  for (const k of ['extra', 'short', 'keys', 'names', 'rarity']) Object.defineProperty(p, k, { get: () => (made ??= build(ask, list))[k] })
  return p
})

// True when b is a with at most `most` letters added, dropped, changed or two neighbours swapped.
function close(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return false
  let old = [], row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], old[j - 2] + 1)
    }
    old = row; row = next
  }
  return row[b.length] <= most
}

// Returns the place of the typed answer in the prompt's list, or -1. A small typo counts as the closest answer, the most common one if several are as close.
export function match(prompt, text) {
  const t = tidy(text), c = core(text, prompt.extra)
  if (!t) return -1
  for (const [map, k] of [[prompt.keys, t], [prompt.keys, c], [prompt.short, t], [prompt.short, c]]) if (k && map.has(k)) return map.get(k)
  // "White dove" counts as a dove, except where a name means one exact thing ("south Virginia").
  const end = tidy(plain(text).split(' ').at(-1))
  if (end !== t && !EXACT.test(prompt.ask) && prompt.keys.has(end)) return prompt.keys.get(end)
  for (let most = 1; most <= (t.length >= 9 ? 2 : t.length >= 5 ? 1 : 0); most++) {
    let best = -1
    for (const [k, i] of prompt.keys) if (k.length >= 5 && (best < 0 || i < best) && close(t, k, most)) best = i
    if (best >= 0) return best
  }
  return -1
}

export function lift(prompt, i) {
  const f = prompt.rarity[i]
  // The curve makes each step towards rare worth more than the one before.
  return { km: Math.round((1 + (MAX_KM - 1) * f ** 1.4) * 10) / 10, level: Math.min(4, Math.floor(f * 5)) }
}

export function deal(seen = [], random = Math.random) {
  const fresh = PROMPTS.filter(p => !seen.includes(p.ask)), pool = fresh.length >= ROUNDS ? fresh : [...PROMPTS]
  return Array.from({ length: ROUNDS }, () => pool.splice(Math.floor(random() * pool.length), 1)[0])
}
