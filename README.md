# Updraft

Name one thing that fits the question. The rarer your answer, the higher your balloon rises. Six perfect answers reach space. Play as often as you like.

The whole game is one file: `docs/index.html`. It needs no server or internet.

```bash
npm install && npm run build   # rebuild docs/index.html (and a copy in dist/)
npm test                       # answer matching, scoring and dealing
```

- `src/prompts.js`: the questions and accepted answers, obvious to rare. Add or fix answers here.
- `src/game.js`: matching, scoring, dealing. `src/sky.js`: the scene. `src/main.js`: the screens.

Rarity is an estimate, not player data. Typefaces: Alfa Slab One and Zilla Slab (OFL). The artwork is original: `art/render.py` models and renders it in Blender, `art/pack.py` shrinks it into `src/art`.
