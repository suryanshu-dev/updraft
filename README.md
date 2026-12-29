# Updraft

Name one thing that fits the question. The rarer your answer, the higher your balloon rises. Six perfect answers reach space. Play as often as you like.

The whole game is one file: `docs/index.html`. It needs no server or internet.

```bash
npm install && npm run build   # rebuild docs/index.html (and a copy in dist/)
npm test                       # answer matching, scoring and dealing
```

- `src/prompts.js` and `src/new.js`: the questions and their best-known answers, obvious to rare.
- `src/more.js`: thousands more accepted answers and other names for them. Add missing answers here.
- `src/wiki.json`: well-known names from [Wikidata](https://www.wikidata.org) (CC0), collected by `npm run answers`.
- `src/grown.json`: questions and answers added by `scripts/grow.mjs`, a background job that runs whenever the Mac is awake. It takes facts from Wikidata and everyday things from [Wikipedia](https://en.wikipedia.org) categories (CC BY-SA), using the topics in `scripts/topics.mjs`, and pushes them once an hour. `scripts/grower.sh start|stop|status` controls it.
- `src/game.js`: matching, scoring, dealing. `src/sky.js`: the scene. `src/main.js`: the screens.

Rarity is an estimate, not player data. Typefaces: Alfa Slab One and Zilla Slab (OFL). The artwork is original: `art/render.py` models and renders it in Blender, `art/pack.py` shrinks it into `src/art`.
