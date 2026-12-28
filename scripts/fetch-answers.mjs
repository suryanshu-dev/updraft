// Collects well-known answers from Wikidata (CC0, through the QLever mirror) into src/wiki.json, most famous first. Run with `npm run answers`, or add question keys to refresh only those.
// Fame is the number of Wikipedia languages that cover the thing; `min` drops the obscure ones.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const is = (...q) => `VALUES ?c { ${q.map(x => 'wd:' + x).join(' ')} } ?i wdt:P31 ?c.`
const kind = (...q) => `VALUES ?c { ${q.map(x => 'wd:' + x).join(' ')} } ?i wdt:P31/wdt:P279* ?c.`
const sub = q => `?i wdt:P279* wd:${q}.`
const both = (a, b) => `{ ${a} } UNION { ${b} }`
const species = (...q) => `VALUES ?top { ${q.map(x => 'wd:' + x).join(' ')} } ?i wdt:P171* ?top. ?i wdt:P225 ?latin.`
const JOBS = {
  'dog breed': [is('Q39367'), 5], 'a bird': [species('Q5113'), 28], 'sea creature': [species('Q160', 'Q25908', 'Q25371', 'Q128257', 'Q25364'), 18], 'an insect': [species('Q1390'), 14],
  'a sport': [both(is('Q31629', 'Q212434'), sub('Q349')), 18], 'musical instrument': [both(sub('Q34379'), kind('Q34379', 'Q110295396')), 9], 'type of cheese': [both(sub('Q10943'), kind('Q10943')), 3], 'pasta shape': [both(sub('Q178'), kind('Q178')), 4],
  'cold drink': [both(is('Q134768', 'Q147538', 'Q3312129'), 'VALUES ?d { wd:Q134768 wd:Q147538 wd:Q154 wd:Q6097 } ?i wdt:P279* ?d.'), 12], 'a colour': [both(is('Q1075'), sub('Q1075')), 6], 'solar system': [is('Q2199', 'Q2537', 'Q17362350', 'Q61702557', 'Q1194461'), 25],
  'board game': [both(kind('Q131436', 'Q142714'), 'VALUES ?d { wd:Q131436 wd:Q142714 } ?i wdt:P279* ?d.'), 5], 'Greek god': [is('Q22989102', 'Q22988604', 'Q24434794'), 14], 'Disney': ['VALUES ?s { wd:Q1047410 wd:Q127552 wd:Q191224 } ?i wdt:P272 ?s. VALUES ?c { wd:Q11424 wd:Q202866 wd:Q29168811 } ?i wdt:P31 ?c.', 10],
  'a language': [is('Q34770', 'Q1288568', 'Q33742', 'Q436240', 'Q45762'), 22], 'a river': [is('Q4022'), 28], 'mountain or volcano': [is('Q8502', 'Q8072', 'Q169358', 'Q332614'), 18], 'car brand': [is('Q786820', 'Q10429667', 'Q17412622'), 6],
  'painter': ['?i wdt:P106 wd:Q1028181. MINUS { VALUES ?no { wd:Q82955 wd:Q33999 wd:Q177220 wd:Q47064 wd:Q116 wd:Q4964182 } ?i wdt:P106 ?no. }', 40], 'a currency': [is('Q8142', 'Q13479982', 'Q28783456'), 8], 'dance style': [both(is('Q107357104', 'Q28015659'), sub('Q11639')), 7],
  // Proper names and titles, for questions about people, places and works.
  'a country': [is('Q3624078'), 60], 'a city': [is('Q515', 'Q1549591', 'Q200250', 'Q1637706', 'Q5119'), 105], 'city or town in India': ['VALUES ?c { wd:Q515 wd:Q1549591 wd:Q1637706 wd:Q200250 wd:Q3957 wd:Q1115575 } ?i wdt:P31 ?c; wdt:P17 wd:Q668.', 18],
  'a film': [is('Q11424'), 55], 'an Indian film': ['?i wdt:P31 wd:Q11424; wdt:P495 wd:Q668.', 9], 'TV show': [is('Q5398426', 'Q1259759', 'Q581714', 'Q63952888', 'Q15416'), 32], 'video game': [is('Q7889', 'Q7058673'), 24],
  'a singer': ['?i wdt:P106 wd:Q177220.', 48, /singer|rapper|songwriter|vocalist/i], 'a band': [is('Q215380', 'Q5741069', 'Q216337', 'Q641066'), 42], 'an actor': ['VALUES ?j { wd:Q33999 wd:Q10800557 } ?i wdt:P106 ?j.', 48, /^(?!.*porn).*\b(actor|actress)/i], 'footballer': ['?i wdt:P106 wd:Q937857.', 45, /footballer|(football|soccer) player/i], 'cricketer': ['?i wdt:P106 wd:Q12299841.', 9, /cricketer|cricket player/i], 'football club': [is('Q476028'), 42],
  'scientist or inventor': ['VALUES ?j { wd:Q169470 wd:Q593644 wd:Q864503 wd:Q170790 wd:Q11063 wd:Q205375 wd:Q901 } ?i wdt:P106 ?j.', 55, /scientist|inventor|physicist|chemist|biologist|astronomer|mathematician|naturalist|engineer|polymath/i], 'an author': ['VALUES ?j { wd:Q36180 wd:Q6625963 wd:Q49757 } ?i wdt:P106 ?j.', 60, /writer|author|novelist|poet|playwright|dramatist/i], 'US president': ['?i wdt:P39 wd:Q11696.', 80],
   'a dinosaur': ['?i wdt:P171* wd:Q430. MINUS { ?i wdt:P171* wd:Q5113. }', 18], 'cartoon or comic character': [is('Q15711870', 'Q1114461'), 14], 'programming language': [is('Q9143', 'Q12772052', 'Q899523', 'Q651794'), 14], 'type of music': [is('Q188451'), 22],
  'an airline': [is('Q46970'), 22], 'a university': [is('Q3918', 'Q875538', 'Q902104', 'Q15936437', 'Q62078547'), 42], 'an island': [is('Q23442'), 42], 'company or brand': [is('Q4830453', 'Q6881511', 'Q891723', 'Q783794'), 42], 'app or website': [is('Q35127', 'Q3220391', 'Q7397', 'Q620615', 'Q166142', 'Q193424'), 32],
  // Everyday things.
  'gemstone': [both(is('Q12089225'), kind('Q83437')), 22], 'mythical creature': [both(is('Q2239243'), sub('Q2239243')), 8], 'you can wear': [sub('Q11460') + ' MINUS { ?i wdt:P279* wd:Q618779. }', 11], 'a dessert': [both(sub('Q182940'), kind('Q182940')), 8], 'a vehicle': [sub('Q42889'), 18],
  'a fruit': [both(sub('Q3314483'), kind('Q3314483')), 12], 'a vegetable': [both(sub('Q11004'), kind('Q11004')), 12], 'a spice': [both(sub('Q42527'), kind('Q42527')), 10], 'a metal': [both(sub('Q37756'), sub('Q11426')), 12], 'a bone': [both(sub('Q265868'), kind('Q265868')), 12], 'in a kitchen': [both(sub('Q3773693'), kind('Q3773693')), 8], 'household appliance': [sub('Q212920') + ' MINUS { ?i wdt:P279* wd:Q17517. } MINUS { ?i wdt:P279* wd:Q8076. }', 8],
  'are afraid of': [both(is('Q175854'), sub('Q175854')), 6],  'aircraft': [is('Q15056993', 'Q15056995'), 24], 'a superhero': ['?i wdt:P106 wd:Q188784.', 10], 'a toy': [sub('Q11422') + ' MINUS { ?i wdt:P279* wd:Q8076. }', 10],
}
const file = new URL('../src/wiki.json', import.meta.url), old = existsSync(file) ? JSON.parse(readFileSync(file)) : {}
const wanted = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(JOBS)
async function one(key) {
  const [what, min, about] = JOBS[key], latin = what.includes('?latin')
  const query = `PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/> PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
SELECT ?i ?l ?n ${about ? '(SAMPLE(?d) AS ?about)' : ''} ${latin ? '(SAMPLE(?latin) AS ?sci)' : ''} (GROUP_CONCAT(DISTINCT ?a; separator="|") AS ?as) WHERE { ${what} ?i wikibase:sitelinks ?n. FILTER(?n >= ${min}) ?i rdfs:label ?l. FILTER(LANG(?l) = "en") ${about ? '?i schema:description ?d. FILTER(LANG(?d) = "en")' : ''} OPTIONAL { ?i skos:altLabel ?a. FILTER(LANG(?a) = "en") } } GROUP BY ?i ?l ?n ORDER BY DESC(?n) LIMIT 1500`
  const r = await fetch('https://qlever.dev/api/wikidata', { method: 'POST', headers: { accept: 'application/sparql-results+json', 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'answer-list-builder/1.0' }, body: new URLSearchParams({ query }), signal: AbortSignal.timeout(25000) })
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`)
  const rows = (await r.json()).results.bindings
  old[key] = rows.filter(b => (!about || about.test(b.about.value.split(/[,;(]/)[0])) && (!latin || b.sci.value.toLowerCase() !== b.l.value.toLowerCase())).map(b => [b.l.value, ...(b.as?.value ?? '').split('|').filter(a => a && a.length > 2 && a.length < 32 && a !== b.sci?.value).slice(0, 8)])
  console.log(key, old[key].length, '|', old[key].slice(0, 6).map(x => x[0]).join(', '), '...', old[key].slice(-4).map(x => x[0]).join(', '))
}
for (const k of wanted) { try { await one(k) } catch (e) { console.log('FAILED', k, e.message) } await new Promise(r => setTimeout(r, 3000)) } // one at a time: the free service limits speed
// Only names a player can type and the game will use: Latin letters, no codes (titles may have digits), and up to four other names each.
const TITLES = /film|show|game|band|singer|app or|company|football|programming|airline|university|character/
const good = (n, k) => TITLES.test(k) ? /^[\p{Script=Latin}\p{M}\d .,:!?+#/'’&·-]{2,40}$/u.test(n) && !/^\d+$/.test(n) : /^[\p{Script=Latin}\p{M} .,'’&·-]{3,33}$/u.test(n) && n !== n.toUpperCase()
// Unsuitable for a party game, or not an answer.
const DROP = /hitler|nazi|national socialist|rolf harris|savile|kevin spacey|bill cosby|weinstein|putin|stalin|\bsex\b(?! and the city| education| pistols)|dildo|vibrator|vagina|penis|butt plug|erotic|striptease|lap dance|bondage|concentration camp|^anti-|yellow peril|^pedophobia|grand prix|^art$|^(sport|football) in |^wikipedia:|baculum|erotophobia|sexophobi|love egg|genital|koteka/i
const RUDE = /penis|\bsex\b(?! and the city| education| pistols)|foocubus|vibrator|nigg[ae]/i
for (const k in old) old[k] = old[k].filter(([n]) => good(n, k) && !DROP.test(n)).map(([n, ...also]) => [n, ...also.filter(a => good(a, k) && !RUDE.test(a) && a.toLowerCase() !== n.toLowerCase()).slice(0, 4)])
writeFileSync(file, JSON.stringify(old))
