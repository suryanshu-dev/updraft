// Collects well-known answers from Wikidata (CC0, through the QLever mirror) into src/wiki.json, most famous first. Run with `npm run answers`, or add question keys to refresh only those.
// Fame is the number of Wikipedia languages that cover the thing; `min` drops the obscure ones.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const is = (...q) => `VALUES ?c { ${q.map(x => 'wd:' + x).join(' ')} } ?i wdt:P31 ?c.`
const kind = (...q) => `VALUES ?c { ${q.map(x => 'wd:' + x).join(' ')} } ?i wdt:P31/wdt:P279* ?c.`
const sub = q => `?i wdt:P279* wd:${q}.`
const both = (a, b) => `{ ${a} } UNION { ${b} }`
const species = (...q) => `VALUES ?top { ${q.map(x => 'wd:' + x).join(' ')} } ?i wdt:P171* ?top. ?i wdt:P225 ?latin.`
const JOBS = {
  'dog breed': [is('Q39367'), 8], 'a bird': [species('Q5113'), 38], 'sea creature': [species('Q160', 'Q25908', 'Q25371', 'Q128257', 'Q25364'), 30], 'an insect': [species('Q1390'), 28],
  'a sport': [both(is('Q31629', 'Q212434'), sub('Q349')), 18], 'musical instrument': [both(sub('Q34379'), kind('Q34379', 'Q110295396')), 9], 'type of cheese': [both(sub('Q10943'), kind('Q10943')), 5], 'pasta shape': [both(sub('Q178'), kind('Q178')), 4],
  'cold drink': [both(is('Q134768', 'Q147538', 'Q3312129'), 'VALUES ?d { wd:Q134768 wd:Q147538 wd:Q154 wd:Q6097 } ?i wdt:P279* ?d.'), 12], 'a colour': [both(is('Q1075'), sub('Q1075')), 9], 'solar system': [is('Q2199', 'Q2537', 'Q17362350', 'Q61702557', 'Q1194461'), 25],
  'board game': [both(kind('Q131436', 'Q142714'), 'VALUES ?d { wd:Q131436 wd:Q142714 } ?i wdt:P279* ?d.'), 7], 'Greek god': [is('Q22989102', 'Q22988604', 'Q24434794'), 22], 'Disney': ['VALUES ?s { wd:Q1047410 wd:Q127552 wd:Q191224 } ?i wdt:P272 ?s. VALUES ?c { wd:Q11424 wd:Q202866 wd:Q29168811 } ?i wdt:P31 ?c.', 18],
  'a language': [is('Q34770', 'Q1288568', 'Q33742', 'Q436240', 'Q45762'), 28], 'a river': [is('Q4022'), 38], 'mountain or volcano': [is('Q8502', 'Q8072', 'Q169358', 'Q332614'), 24], 'car brand': [is('Q786820', 'Q10429667', 'Q17412622'), 9],
  'painter': ['?i wdt:P106 wd:Q1028181. MINUS { VALUES ?no { wd:Q82955 wd:Q33999 wd:Q177220 wd:Q47064 wd:Q116 wd:Q4964182 } ?i wdt:P106 ?no. }', 40], 'a currency': [is('Q8142', 'Q13479982', 'Q28783456'), 12], 'dance style': [both(is('Q107357104', 'Q28015659'), sub('Q11639')), 7],
}
const file = new URL('../src/wiki.json', import.meta.url), old = existsSync(file) ? JSON.parse(readFileSync(file)) : {}
const wanted = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(JOBS)
async function one(key) {
  const [what, min] = JOBS[key], latin = what.includes('?latin')
  const query = `PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
SELECT ?i ?l ?n ${latin ? '(SAMPLE(?latin) AS ?sci)' : ''} (GROUP_CONCAT(DISTINCT ?a; separator="|") AS ?as) WHERE { ${what} ?i wikibase:sitelinks ?n. FILTER(?n >= ${min}) ?i rdfs:label ?l. FILTER(LANG(?l) = "en") OPTIONAL { ?i skos:altLabel ?a. FILTER(LANG(?a) = "en") } } GROUP BY ?i ?l ?n ORDER BY DESC(?n) LIMIT 1200`
  const r = await fetch('https://qlever.dev/api/wikidata', { method: 'POST', headers: { accept: 'application/sparql-results+json', 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'answer-list-builder/1.0' }, body: new URLSearchParams({ query }), signal: AbortSignal.timeout(25000) })
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`)
  const rows = (await r.json()).results.bindings
  old[key] = rows.filter(b => !latin || b.sci.value.toLowerCase() !== b.l.value.toLowerCase()).map(b => [b.l.value, ...(b.as?.value ?? '').split('|').filter(a => a && a.length > 2 && a.length < 32 && a !== b.sci?.value).slice(0, 8)])
  console.log(key, old[key].length, '|', old[key].slice(0, 6).map(x => x[0]).join(', '), '...', old[key].slice(-4).map(x => x[0]).join(', '))
}
for (const k of wanted) { try { await one(k) } catch (e) { console.log('FAILED', k, e.message) } await new Promise(r => setTimeout(r, 5000)) } // one at a time: the free service limits speed
// Only names a player can type and the game will use: Latin letters, no codes, and up to four other names each.
const good = n => /^[\p{Script=Latin}\p{M} .,'’&·-]{3,33}$/u.test(n) && n !== n.toUpperCase()
for (const k in old) old[k] = old[k].filter(([n]) => good(n)).map(([n, ...also]) => [n, ...also.filter(a => good(a) && a.toLowerCase() !== n.toLowerCase()).slice(0, 4)])
writeFileSync(file, JSON.stringify(old))
