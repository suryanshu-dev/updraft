import { RAW } from './prompts.js'

export const TOP_KM = 102 // six perfect answers; space starts at 100 km
export const ROUNDS = 6
export const LEVELS = ['Sky', 'Kite', 'Cloud Nine', 'Jet Stream', 'Rocket'] // common to rare
const MAX_KM = TOP_KM / ROUNDS

export const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(a|an|the|some|my) (?=.)/, '')
const single = s => s.replace(/ies$/, 'y').replace(/(ch|sh|x|ss|o)es$/, '$1').replace(/([^su])s$/, '$1')
const tidy = s => single(plain(s)).replace(/ /g, '')

export const PROMPTS = RAW.trim().split('\n').map(line => {
  const [ask, list] = line.split(' | ')
  const names = [], keys = new Map()
  for (const entry of list.split(', ')) {
    const forms = entry.split('/')
    if (keys.has(tidy(forms[0]))) continue
    for (const f of forms) if (!keys.has(tidy(f))) keys.set(tidy(f), names.length)
    names.push(forms[0])
  }
  return { ask, names, keys }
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

// Returns the place of the typed answer in the prompt's list, or -1. Small typos pass if they point to one answer only.
export function match(prompt, text) {
  const t = tidy(text)
  if (!t) return -1
  if (prompt.keys.has(t)) return prompt.keys.get(t)
  const most = t.length >= 9 ? 2 : t.length >= 5 ? 1 : 0
  if (!most) return -1
  const hits = new Set([...prompt.keys].filter(([k]) => k.length >= 5 && close(t, k, most)).map(([, i]) => i))
  return hits.size === 1 ? [...hits][0] : -1
}

export function lift(prompt, i) {
  const f = i / (prompt.names.length - 1)
  // The curve makes each step towards rare worth more than the one before.
  return { km: Math.round((1 + (MAX_KM - 1) * f ** 1.4) * 10) / 10, level: Math.min(4, Math.floor(f * 5)) }
}

export function deal(seen = [], random = Math.random) {
  const fresh = PROMPTS.filter(p => !seen.includes(p.ask)), pool = fresh.length >= ROUNDS ? fresh : [...PROMPTS]
  return Array.from({ length: ROUNDS }, () => pool.splice(Math.floor(random() * pool.length), 1)[0])
}
