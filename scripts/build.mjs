// Bundles everything into one file, so the game opens with a double-click and needs no server.
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const root = new URL('..', import.meta.url).pathname
const { outputFiles } = await build({ absWorkingDir: root, entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, outdir: 'dist', format: 'iife', target: 'es2022', loader: { '.woff2': 'dataurl', '.webp': 'dataurl' } })
const out = ext => outputFiles.find(f => f.path.endsWith(ext)).text
for (const dir of ['dist', 'docs']) mkdirSync(root + dir, { recursive: true })
const html = readFileSync(`${root}src/index.html`, 'utf8').replace('/*css*/', () => out('.css')).replace('/*js*/', () => out('.js').replaceAll('</script', '<\\/script'))
writeFileSync(`${root}dist/updraft.html`, html)
writeFileSync(`${root}docs/index.html`, html) // GitHub Pages serves this copy
console.log(`dist/updraft.html ${(html.length / 1e6).toFixed(1)} MB`)
