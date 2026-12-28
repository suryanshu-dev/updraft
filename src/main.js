import { deal, match, lift, LEVELS, ROUNDS, TOP_KM } from './game.js'
import { makeSky, MARKS } from './sky.js'
import { sound } from './sound.js'
import './style.css'
import titleArt from './art/title.webp'
import skyArt from './art/sky.webp'
import kiteArt from './art/kite.webp'
import nineArt from './art/nine.webp'
import jetArt from './art/jet.webp'
import rocketArt from './art/rocket.webp'

const BADGES = [skyArt, kiteArt, nineArt, jetArt, rocketArt] // same order as LEVELS

const SECONDS = 25
const $ = id => document.getElementById(id)
const km = n => `${(Math.round(n * 10) / 10).toFixed(1)} km`
const cap = s => s.replace(/(^| )(?!(?:of|the|and|in|on|a|with|du|au|to|for) )[a-z]/g, c => c.toUpperCase()).replace(/^./, c => c.toUpperCase())

// Storage can be blocked (private windows); the game still works without it.
const load = () => { try { const s = JSON.parse(localStorage.getItem('updraft')); return { best: +s.best || 0, seen: Array.isArray(s.seen) ? s.seen : [] } } catch { return { best: 0, seen: [] } } }
const save = () => { try { localStorage.setItem('updraft', JSON.stringify(stats)) } catch {} }
const stats = load()
const sky = makeSky($('sky'))

let legs = [], turn = 0, log = [], phase = 'home', clock = 0
const height = () => log.reduce((s, a) => s + a.km, 0)

const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids.filter(k => k != null)); return n }
const button = (text, act) => { const b = el('button', 'main', text); b.type = 'button'; b.onclick = act; return b }
const image = (src, alt = '') => { const i = new Image(); i.src = src; i.alt = alt; return i }
const show = (...nodes) => { $('ui').replaceChildren(...nodes.filter(Boolean)); settle() }
// Floats the balloon in whatever space the cards leave free.
function settle() {
  const [a, b] = $('ui').children, box = a.getBoundingClientRect()
  if (b) sky.float(.5, box.bottom, b.getBoundingClientRect().top)
  else if (a.classList.contains('ask')) sky.float(.5, box.bottom, innerHeight * .92)
  else if (innerWidth > 760) sky.float(.3, innerHeight * .12, innerHeight * .88)
  else sky.float(.5, 0, box.top)
}
const tell = text => { $('live').textContent = text }

function gauge() {
  const steps = el('span', 'steps')
  for (let i = 0; i < ROUNDS; i++) steps.append(el('i', log[i] ? (log[i].km ? 'done' : 'lost') : i === turn ? 'now' : ''))
  const read = el('b', '', km(height())); read.id = 'height'
  return el('p', 'gauge', steps, read)
}

function home() {
  const name = image(titleArt, 'Updraft')
  name.onload = settle
  show(el('h1', '', name),
    el('div', 'begin card', el('h2', '', 'Name one thing that fits. The rarer your answer, the higher you rise.'), button('Lift off', start), el('p', '', `${ROUNDS} questions, ${SECONDS} seconds each. ${stats.best ? `Best ${km(stats.best)}.` : 'Can you reach space?'}`)))
}

async function start() {
  legs = deal(stats.seen); stats.seen = [...legs.map(p => p.ask), ...stats.seen].slice(0, 60); save()
  turn = 0; log = []; sky.go(0, 900)
  ask()
}

function ask() {
  phase = 'ask'
  const prompt = legs[turn]
  const q = el('h2', '', prompt.ask), left = el('b', 'left', String(SECONDS)), bar = el('div', 'bar', el('i'))
  left.setAttribute('role', 'timer'); left.setAttribute('aria-label', 'Seconds left')
  const input = el('input'); input.autocomplete = 'off'; input.spellcheck = false; input.maxLength = 60; input.placeholder = 'Type one answer'; input.setAttribute('aria-label', prompt.ask); input.setAttribute('autocapitalize', 'off'); input.enterKeyHint = 'go'
  const go = el('button', 'main', 'Rise'), note = el('p', 'note'), form = el('form', 'dock', input, go)
  note.hidden = true
  form.onsubmit = e => {
    e.preventDefault()
    if (phase !== 'ask' || !input.value.trim()) return
    const i = match(prompt, input.value)
    if (i >= 0) return land(i)
    // An unlisted answer costs only time, because the list cannot hold everything.
    note.textContent = `“${input.value.trim()}” isn’t on my list. Try another.`; note.hidden = false; tell(note.textContent)
    form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); sound.no(); input.select()
  }
  show(el('section', 'ask card', gauge(), el('div', 'line', q, left), bar), el('div', 'low', note, form))
  input.focus({ preventScroll: true }); tell(prompt.ask)

  const ends = performance.now() + SECONDS * 1000
  let last = SECONDS
  clearInterval(clock)
  clock = setInterval(() => {
    const ms = Math.max(0, ends - performance.now()), s = Math.ceil(ms / 1000)
    bar.firstChild.style.scale = `${ms / SECONDS / 1000} 1`; left.textContent = s
    bar.parentNode.classList.toggle('late', s <= 8)
    if (s < last && s > 0 && s <= 5) sound.tick()
    if (s < last && s === 8) tell('8 seconds left')
    last = s
    if (!ms) { const i = match(prompt, input.value); land(i) } // a good answer still in the box counts
  }, 100)
}

async function land(i) {
  if (phase !== 'ask') return
  phase = 'rise'; clearInterval(clock)
  const prompt = legs[turn], hit = i >= 0, gain = hit ? lift(prompt, i) : { km: 0, level: -1 }, was = height()
  log.push({ prompt, i, ...gain })
  const top = el('section', 'ask card', gauge(), el('h2', '', prompt.ask))
  show(top); $('height').textContent = km(was)
  if (hit) { sound.rise(); await sky.go(height(), 1000 + gain.km * 70, h => { $('height').textContent = km(h) }) }
  $('height').textContent = km(height())
  hit ? sound.win(gain.level) : sound.miss()
  phase = 'told'
  const rare = prompt.names.at(-1), last = turn + 1 === ROUNDS
  const next = button(last ? 'See your flight' : 'Next question', () => { turn++; last ? finish() : ask() })
  const all = el('details', '', el('summary', '', `See all ${prompt.names.length} answers`), el('ol', 'all', ...prompt.names.map((n, k) => el('li', k === i ? 'mine' : '', el('span', '', cap(n)), el('em', '', km(lift(prompt, k).km)))).reverse()))
  const ladder = el('ol', 'ladder', ...LEVELS.map((name, k) => { const li = el('li', k === gain.level ? 'here' : k < gain.level ? 'under' : '', image(BADGES[k]), name); li.style.setProperty('--k', k); return li }).reverse())
  ladder.setAttribute('aria-label', hit ? `Rating: ${LEVELS[gain.level]}` : 'No rating')
  const card = el('section', `told card ${hit ? '' : 'miss'}`, el('div', 'score', ladder, el('div', '',
    el('p', 'gain', hit ? `+${km(gain.km)}` : 'Time’s up'),
    el('p', 'what', hit ? cap(prompt.names[i]) : 'No lift this time'),
    el('p', 'dim', i === prompt.names.length - 1 ? 'The rarest answer on the list!' : `Rarest: ${cap(rare)}`))), next, all)
  show(top, el('div', 'low', card))
  next.focus({ preventScroll: true })
  tell(hit ? `${prompt.names[i]}. ${LEVELS[gain.level]}. Up ${km(gain.km)}, now at ${km(height())}. Rarest was ${rare}.` : `Time’s up. Rarest was ${rare}.`)
}

function finish() {
  phase = 'end'
  const sum = Math.round(height() * 10) / 10, record = sum > stats.best, passed = MARKS.filter(m => m[0] <= sum).at(-1)
  if (record) { stats.best = sum; save() }
  const again = button('Fly again', start)
  show(el('section', 'end card',
    el('p', 'dim', record ? 'Your highest flight yet' : `Best ${km(stats.best)}`),
    el('h2', 'sum', km(sum)),
    el('p', '', sum >= 100 ? 'You made it to space!' : passed ? `Last thing you passed: ${passed[1][0].toLowerCase() === 't' ? passed[1][0].toLowerCase() + passed[1].slice(1) : passed[1]}.` : 'You barely left the grass.'),
    again,
    el('ol', 'log', ...log.map(a => el('li', '', el('p', 'row', el('b', '', a.i < 0 ? 'No answer' : cap(a.prompt.names[a.i])), el('em', '', a.i < 0 ? km(0) : `${LEVELS[a.level]}, ${km(a.km)}`)), el('p', 'dim', `${a.prompt.ask}. ${a.i === a.prompt.names.length - 1 ? 'The rarest!' : `Rarest: ${cap(a.prompt.names.at(-1))}.`}`))))))
  again.focus({ preventScroll: true }); tell(`Flight over at ${km(sum)}.`)
}

const mute = $('mute'), label = () => { mute.setAttribute('aria-pressed', sound.quiet); mute.classList.toggle('off', sound.quiet) }
mute.onclick = () => { sound.toggle(); label(); sound.tick() }
addEventListener('resize', () => $('ui').firstChild && settle())
label(); home()
