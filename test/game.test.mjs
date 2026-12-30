import test from 'node:test'
import assert from 'node:assert/strict'
import GROWN from '../src/grown.json' with { type: 'json' }
import { ADULT } from '../scripts/clean.mjs'
import { PROMPTS, match, lift, deal, ROUNDS, TOP_KM } from '../src/game.js'

const p = ask => PROMPTS.find(p => p.ask.includes(ask))
const name = (ask, text) => p(ask).names[match(p(ask), text)] ?? null

test('every listed name matches itself', () => {
  for (const q of PROMPTS) q.names.forEach((n, i) => assert.equal(match(q, n), i, `${q.ask}: ${n}`))
})
test('spelling, plurals, articles and typos', () => {
  for (const [ask, text, want] of [
    ['a fruit', 'Mangoes', 'mango'], ['a fruit', 'strawberries', 'strawberry'], ['a fruit', 'pinapple', 'pineapple'], ['a fruit', 'chiku', 'sapodilla'],
    ['superhero', 'Spider-Man', 'spiderman'], ['Disney', 'The Lion King', 'lion king'], ['Disney', 'WALL·E', 'wall e'], ['currency', 'krone', 'krona'],
    ['a bird', 'an owl', 'owl'], ['a fruit', 'chair', null], ['a fruit', '', null], ['a fruit', '!!', null], ['river', 'nlie', null], ['Shakespeare', "A Midsummer Night's Dream", 'midsummer nights dream'],
    ['a river', 'River Nile', 'nile'], ['a river', 'Yalu', 'yalu'], ['a tree', 'oak tree', 'oak'], ['a bird', 'baby penguin', 'penguin'], ['US state', 'South Virginia', null], ['painter', 'Vincent van Gogh', 'van gogh'], ['a spice', 'dalchini', 'cinnamon'],
    ['cricketer', 'Kohli', 'virat kohli'], ['programming', 'C++', 'c++'], ['programming', 'c', 'c'], ['programming', 'C#', 'c#'], ['a country', 'USA', 'usa'], ['a country', 'the UK', 'uk'], ['with wings', 'sparrow', 'sparrow'], ['a country', 'London', null],
    ['a river', 'chair', null], ['footballer', 'chair', null],
    ['capital city', 'Tokyo', null], ['Disney', 'Shrek', null], ['an insect', 'spider', null],
  ]) assert.equal(name(ask, text), want, text)
})
test('six rarest answers reach the top', () => {
  for (const q of PROMPTS) {
    assert.ok(q.names.length >= 12, q.ask)
    assert.equal(lift(q, 0).km, 1)
    const steps = q.names.map((_, i) => lift(q, i))
    assert.ok(steps.every((s, i) => !i || (s.km >= steps[i - 1].km && s.level >= steps[i - 1].level)), q.ask)
    assert.equal(new Set(steps.map(s => s.level)).size, 5)
    assert.equal(lift(q, q.names.length - 1).km * ROUNDS, TOP_KM)
  }
})
test('a flight has six different prompts and skips recent ones', () => {
  let seen = []
  for (let i = 0; i < 500; i++) {
    const legs = deal(seen).map(q => q.ask)
    assert.equal(new Set(legs).size, ROUNDS)
    assert.ok(legs.every(a => !seen.includes(a)))
    seen = [...legs, ...seen].slice(0, 60)
  }
})
test('answers added by the background job are fit for a family game', () => {
  for (const [q, list] of [...Object.entries(GROWN.questions), ...Object.entries(GROWN.answers)]) for (const name of list.flat()) assert.ok(!ADULT.test(name), `${q}: ${name}`)
})
