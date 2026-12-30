// Adds one batch of questions or answers from Wikidata or Wikipedia, then exits. launchd starts it again a minute later (see grower.sh).
// A batch that breaks the tests is undone. Once an hour the new data is pushed to GitHub, which updates the online game.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { ABOUT, ADULT, DROP, good, RUDE } from './clean.mjs'
import { EVERYDAY, TOPICS } from './topics.mjs'
import { match, plain, PROMPTS, tidy } from '../src/game.js'

const root = new URL('..', import.meta.url).pathname
const GROWN = `${root}src/grown.json`, WIKI = `${root}src/wiki.json`, STATE = `${root}.grow/state.json`
const DATA = ['src/grown.json', 'src/wiki.json', 'docs/index.html'] // the only files it commits
const MINUTE = 6e4, now = Date.now()
const load = (f, none) => existsSync(f) ? JSON.parse(readFileSync(f)) : none
const save = (f, text) => { writeFileSync(`${f}.tmp`, text); renameSync(`${f}.tmp`, f) }
const pick = list => list[Math.floor(Math.random() * list.length)]
const log = text => console.log(`${new Date().toLocaleString('sv')} ${text}`)
const run = (cmd, args, env) => String(execFileSync(cmd, args, { cwd: root, stdio: 'pipe', timeout: 2 * MINUTE, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...env } })).trimEnd()
const pause = seconds => new Promise(r => setTimeout(r, seconds * 1000))
const git = (...args) => run('git', args)
const rebuild = () => { run(process.execPath, ['scripts/build.mjs']); state.built = Date.now(); log(`game rebuilt, ${(statSync(`${root}docs/index.html`).size / 1e6).toFixed(1)} MB`) }

mkdirSync(`${root}.grow`, { recursive: true })
const grown = load(GROWN), state = { depth: {}, tried: [], built: 0, rest: 0, restMirror: 0, restWikipedia: 0, published: 0, ...load(STATE, {}) }

// A new question: a kind of thing whose members Wikidata lists, most famous first.
async function topic({ q, word, where, person, min = 10 }) {
  const query = `PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/> PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
SELECT ?i ?l ?n (SAMPLE(?d) AS ?about) (GROUP_CONCAT(DISTINCT ?a; separator="|") AS ?as) WHERE { ${where} ?i wikibase:sitelinks ?n. FILTER(?n >= ${min}) ?i rdfs:label ?l. FILTER(LANG(?l) = "en") OPTIONAL { ?i schema:description ?d. FILTER(LANG(?d) = "en") } OPTIONAL { ?i skos:altLabel ?a. FILTER(LANG(?a) = "en") } } GROUP BY ?i ?l ?n ORDER BY DESC(?n) LIMIT 500`
  const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { 'user-agent': 'answer-list-builder/1.0', accept: 'application/sparql-results+json', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query }), signal: AbortSignal.timeout(65000) })
  if (!r.ok) throw new Error(`Wikidata ${r.status}`)
  const own = new Set(plain(word).split(' ').map(tidy)), seen = new Set()
  const names = (await r.json()).results.bindings
    .filter(b => !person || (b.about?.value ?? '').split(/[,;(]/)[0].toLowerCase().includes(word)) // known for this, not only once did it
    .map(b => [b.l.value, ...(b.as?.value ?? '').split('|')])
    .filter(([n]) => good(n, q) && !DROP.test(n) && !ADULT.test(n) && tidy(n) && !plain(n).split(' ').every(w => own.has(tidy(w))) && !seen.has(tidy(n)) && seen.add(tidy(n)))
    .map(([n, ...also]) => [n, ...also.filter(a => a.length > 2 && good(a, q) && !RUDE.test(a) && !ADULT.test(a) && a.toLowerCase() !== n.toLowerCase()).slice(0, 4)])
  state.tried.push(q)
  if (names.length < 30) return void log(`skipped "${q}": only ${names.length} well-known answers`)
  grown.questions[q] = names
  save(GROWN, JSON.stringify(grown, null, 1))
  return `new question "${q}" with ${names.length} answers: ${names.slice(0, 10).map(n => n[0]).join(', ')}`
}

// Answers to an everyday question from Wikipedia categories, most read pages first.
const BRAND = /company|brand|manufacturer|film|book|song|album|band|novel|series|magazine|surname/i
async function everyday({ q, categories }) {
  const pages = new Map(), game = PROMPTS.find(p => p.ask === q)
  for (const c of categories) for (let more = {}, i = 0; more && i < 12; i++, await pause(3)) {
    const params = { action: 'query', generator: 'categorymembers', gcmtitle: `Category:${c}`, gcmtype: 'page', gcmlimit: 500, prop: 'pageviews|redirects', pvipdays: 7, rdlimit: 500, rdnamespace: 0, format: 'json', formatversion: 2, ...more }
    const get = () => fetch(`https://en.wikipedia.org/w/api.php?${new URLSearchParams(params)}`, { headers: { 'user-agent': 'answer-list-builder/1.0' }, signal: AbortSignal.timeout(20000) })
    let r = await get()
    // When asked to slow down, wait and go on from here instead of dropping the whole question.
    for (let t = 1; r.status === 429 && t <= 3; t++) { await pause(Math.min(120, Number(r.headers.get('retry-after')) || 20 * t)); r = await get() }
    if (!r.ok) throw new Error(`Wikipedia ${r.status}`)
    const { query, continue: next } = await r.json()
    for (const p of query?.pages ?? []) {
      const page = pages.get(p.title) ?? pages.set(p.title, { views: 0, also: new Set() }).get(p.title)
      if (p.pageviews) page.views = Object.values(p.pageviews).reduce((s, n) => s + (n ?? 0), 0)
      for (const x of p.redirects ?? []) page.also.add(x.title)
    }
    more = next
  }
  const own = new Set([q, ...categories].flatMap(c => plain(c).split(' ').map(tidy))), seen = new Set()
  // A capital inside a title means a brand, a person or a work, not an everyday thing.
  const usable = n => good(n, q) && !DROP.test(n) && !RUDE.test(n) && !ADULT.test(n) && !/.[A-Z]/.test(n) && tidy(n)
  const names = [...pages].sort((a, b) => b[1].views - a[1].views)
    .filter(([title]) => !ABOUT.test(title) && !BRAND.test(title.match(/\(.*\)/)?.[0] ?? '') && !/^(lists?|history|outline|glossary|types|index|timeline) /i.test(title))
    .map(([title, { also }]) => [title.replace(/ \(.*\)$/, ''), ...also])
    .filter(([n]) => usable(n) && !plain(n).split(' ').every(w => own.has(tidy(w))) && !(game && match(game, n) >= 0) && !seen.has(tidy(n)) && seen.add(tidy(n)))
    .map(([n, ...also]) => [n, ...also.filter(a => a.length > 2 && usable(a) && !seen.has(tidy(a)) && seen.add(tidy(a))).slice(0, 4)])
  state.tried.push(q)
  if (!game && names.length < 30) return void log(`skipped "${q}": only ${names.length} answers`)
  if (!names.length) return
  if (game) (grown.answers[q] ??= []).push(...names)
  else grown.questions[q] = names
  save(GROWN, JSON.stringify(grown, null, 1))
  return `${game ? 'more answers for' : 'new question'} "${q}", ${names.length} from Wikipedia: ${names.slice(0, 10).map(n => n[0]).join(', ')}`
}

// Less famous names for a question that already uses Wikidata.
function deeper(key) {
  const count = () => load(WIKI)[key].length, before = count(), fame = Math.round(((state.depth[key] ?? 1) - .15) * 100) / 100
  const out = run(process.execPath, ['scripts/fetch-answers.mjs', key], { FAME: fame })
  if (out.includes('FAILED')) throw new Error(`Wikidata mirror: ${out.slice(0, 120)}`)
  state.depth[key] = fame
  return count() > before && `${count() - before} more names for "${key}"`
}

// Pushes only the data files, and only when nothing of yours would go out with them.
function publish() {
  if (git('branch', '--show-current') !== 'main') return log('not pushed: another branch is checked out')
  const edits = git('status', '--porcelain', '--', 'src', 'scripts', 'test', 'package.json', 'package-lock.json').split('\n').filter(l => l && !DATA.includes(l.slice(3)))
  if (edits.length) return log(`not pushed: uncommitted edits in ${edits.map(l => l.slice(3)).join(', ')}`)
  git('fetch', '-q', 'origin', 'main')
  if (git('log', '--format=%s', 'origin/main..HEAD').split('\n').some(s => s && !s.startsWith('Grow: '))) return log('not pushed: you have commits that are not on GitHub yet')
  if (git('log', '--format=%h', 'HEAD..origin/main')) return log('not pushed: GitHub has newer commits, run git pull')
  if (git('status', '--porcelain', '--', ...DATA)) {
    rebuild()
    git('commit', '-q', '-m', `Grow: ${PROMPTS.length} questions, ${PROMPTS.reduce((s, p) => s + p.names.length, 0)} answers`, '--', ...DATA)
  }
  if (!git('log', '--format=%h', 'origin/main..HEAD')) return
  git('push', '-q', 'origin', 'HEAD:main')
  log('pushed to GitHub, the online game updates in a minute or two')
}

if (process.argv[2] === 'publish' || now - state.published > 60 * MINUTE) {
  state.published = now
  try { publish() } catch (e) { log(`not pushed: ${(String(e.stderr ?? '') || e.message).slice(0, 300)}`) }
}

const has = q => state.tried.includes(q)
const topics = TOPICS.filter(t => !has(t.q) && !PROMPTS.some(p => p.ask === t.q)), daily = EVERYDAY.filter(t => !has(t.q))
const keys = Object.keys(load(WIKI)).filter(k => (state.depth[k] ?? 1) > .55)
// Each source rests on its own: the free services allow only so much an hour.
const ready = [
  ...(now >= state.rest && topics.length ? [['rest', () => topic(pick(topics))]] : []),
  ...(now >= state.restMirror && keys.length ? [['restMirror', () => deeper(pick(keys))]] : []),
  ...(now >= state.restWikipedia && daily.length ? [['restWikipedia', () => everyday(pick(daily))]] : []),
]
if (ready.length && process.argv[2] !== 'publish') {
  const before = { [GROWN]: readFileSync(GROWN, 'utf8'), [WIKI]: readFileSync(WIKI, 'utf8') }, [source, work] = pick(ready)
  state[source] = now + 3 * MINUTE
  try {
    const add = await work()
    if (add) {
      try { run(process.execPath, ['--test']) } catch (e) {
        for (const f in before) save(f, before[f])
        throw new Error(`undone, tests failed: ${add}`)
      }
      log(add)
      if (now - state.built > 15 * MINUTE) rebuild()
    }
  } catch (e) {
    if (/^Wiki/.test(e.message)) state[source] = now + (source === 'restMirror' ? 30 : 10) * MINUTE
    log(`failed: ${e.message.slice(0, 300)}`)
  }
} else if (!topics.length && !keys.length && !daily.length && now - (state.told ?? 0) > 1440 * MINUTE) { state.told = now; log('every topic is done: add more to scripts/topics.mjs') }
save(STATE, JSON.stringify(state))
