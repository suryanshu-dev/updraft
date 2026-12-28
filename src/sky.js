import { TOP_KM } from './game.js'
import balloonArt from './art/balloon.webp'
import landArt from './art/land.webp'
import cloud0 from './art/cloud0.webp'
import cloud1 from './art/cloud1.webp'
import cloud2 from './art/cloud2.webp'
import kiteArt from './art/kite.webp'
import nineArt from './art/nine.webp'
import jetArt from './art/jet.webp'
import rocketArt from './art/rocket.webp'

const pic = src => Object.assign(new Image(), { src })
const ART = { balloon: pic(balloonArt), land: pic(landArt), clouds: [cloud0, cloud1, cloud2].map(pic) }
// Things that drift past: height in km, picture, size, speed across, start.
const PASSERS = [[1.9, pic(kiteArt), 92, .006, .74], [11.6, pic(jetArt), 170, .06, .1], [21, pic(nineArt), 130, .01, .8], [66, pic(rocketArt), 150, .02, .7]]

const INK = '#1d2b4f'
const PX = 74 // screen pixels per kilometre
const TAU = Math.PI * 2
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2

// Sky colour by height in km: morning haze, blue, then black.
const AIR = [[-4, [255, 226, 196]], [2, [250, 219, 196]], [7, [176, 211, 232]], [15, [104, 164, 214]], [28, [52, 105, 176]], [45, [27, 60, 126]], [70, [14, 30, 76]], [92, [8, 15, 42]], [130, [4, 7, 22]]]
const air = km => {
  const i = clamp(AIR.findIndex(a => a[0] >= km), 1, AIR.length - 1), [a, ca] = AIR[i - 1], [b, cb] = AIR[i], t = clamp((km - a) / (b - a), 0, 1)
  return `rgb(${ca.map((c, k) => Math.round(c + (cb[k] - c) * t))})`
}
export const MARKS = [
  [.83, 'Burj Khalifa, the tallest building'], [5.3, 'Everest base camp'], [8.8, 'Top of Mount Everest'], [11, 'Airliners cruise here'], [14, 'Tops of big storm clouds'],
  [18, 'Concorde flew this high'], [24, 'The ozone layer'], [30, 'Weather balloons start to burst'], [41.4, 'Highest parachute jump by a person'], [50, 'The stratosphere ends'],
  [62, 'Too thin for wings or balloons'], [75, 'Shooting stars burn up here'], [83, 'The highest clouds on Earth'], [92, 'The coldest air on Earth'], [100, 'Space begins'],
]
// The same scattered positions on every visit, without a list of numbers.
const scatter = (n, seed) => Array.from({ length: n }, (_, i) => { const r = k => { const v = Math.sin((i + 1) * 127.1 + k * 311.7 + seed) * 43758.5; return v - Math.floor(v) }; return [r(1), r(2), r(3)] })
const CLOUDS = scatter(20, 3), STARS = scatter(170, 9), BIRDS = scatter(7, 5)

export function makeSky(canvas) {
  const ctx = canvas.getContext('2d')
  let w = 0, h = 0, km = 0, burn = 0, run = 0
  const at = { x: .5, y: .45, tall: 300 }
  let want = { ...at }

  const put = (im, x, y, width, turn = 0) => { if (!im.naturalWidth) return; const hh = width * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.drawImage(im, -width / 2, -hh / 2, width, hh); ctx.restore() }
  const across = (x, wide, speed, now) => ((x * (w + wide * 2) + now * speed) % (w + wide * 2)) - wide
  const cloudAt = ([x, y, r], i, km0, now, big, fast) => { const wide = (150 + r * 190) * big, py = (h * at.y - (km0 - km) * PX * fast); if (py > -wide && py < h + wide) put(ART.clouds[i % 3], across(x, wide, .004 + r * .008, now), py + y * 40, wide) }
  const balloon = (x, y, now) => {
    const im = ART.balloon; if (!im.naturalWidth) return
    const wide = at.tall * im.naturalWidth / im.naturalHeight
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(now / 1500) * .028); ctx.drawImage(im, -wide / 2, -at.tall / 2, wide, at.tall)
    if (burn > .02) { // firelight inside the envelope
      ctx.globalCompositeOperation = 'lighter'
      const fy = at.tall * .27, big = at.tall * (.17 + .02 * Math.sin(now / 45)) * burn, g = ctx.createRadialGradient(0, fy, 0, 0, fy - big * .3, big)
      g.addColorStop(0, 'rgba(255,190,80,.8)'); g.addColorStop(.18, 'rgba(255,130,30,.5)'); g.addColorStop(1, 'rgba(255,90,10,0)'); ctx.fillStyle = g; ctx.fillRect(-big, fy - big * 1.3, big * 2, big * 2)
    }
    ctx.restore()
  }

  const draw = now => {
    for (const k in at) at[k] += (want[k] - at[k]) * (calm.matches ? 1 : .09)
    const mid = h * at.y, Y = k => mid - (k - km) * PX, dark = clamp((km - 26) / 34, 0, 1)
    const sky = ctx.createLinearGradient(0, h, 0, 0)
    for (let i = 0; i <= 5; i++) sky.addColorStop(i / 5, air(km + (i / 5 - 1 + at.y) * h / PX))
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h)
    if (dark) for (const [x, y, r] of STARS) { ctx.globalAlpha = dark * (.35 + r * .65) * (.8 + .2 * Math.sin(now / 700 + r * 50)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x * w, ((y * h + km * 9) % h + h) % h, .6 + r * 1.3, 0, TAU); ctx.fill() }
    ctx.globalAlpha = 1
    if (km < 14 && ART.land.naturalWidth) {
      const top = Y(0) + at.tall * .12, k = Math.max(w / 2200, (h * 1.02 - mid - at.tall * .12) / 931)
      ctx.drawImage(ART.land, (w - 2200 * k) / 2, top, 2200 * k, 931 * k)
    }
    CLOUDS.forEach((c, i) => { if (i % 4) cloudAt(c, i, 2.2 + i * .74, now, .8, 1) })
    for (const [k, im, wide, speed, x] of PASSERS) { const y = Y(k); if (y > -wide && y < h + wide) put(im, across(x, wide, speed, now), y + Math.sin(now / 800 + k) * 7, wide * Math.min(1, w / 900 + .35), Math.sin(now / 1100 + k) * .05) }
    for (const [x, y, r] of BIRDS) {
      const px = ((x * (w + 200) + now * .03) % (w + 200)) - 100, py = Y(.9 + y * 4), f = Math.sin(now / 130 + r * 9) * 5
      if (py > -20 && py < h + 20) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px - 11, py - f); ctx.quadraticCurveTo(px - 4, py - 5, px, py); ctx.quadraticCurveTo(px + 4, py - 5, px + 11, py - f); ctx.stroke() }
    }
    // Height scale down the left edge, with a landmark now and then.
    const tone = km < 22 ? INK : '#fff', from = Math.max(0, Math.floor(km - h / PX)), to = km + h / PX
    ctx.fillStyle = tone; ctx.textBaseline = 'middle'
    for (let k = from; k <= to; k++) { ctx.globalAlpha = .35; ctx.fillRect(0, Y(k) - 1, k % 5 ? 10 : 22, 2) }
    ctx.globalAlpha = 1; ctx.font = '600 15px "Zilla Slab", serif'
    const room = Math.max(84, w * at.x - at.tall * .33 - 44)
    for (const [k, text] of MARKS) if (Y(k) > -30 && Y(k) < h + 30) {
      ctx.fillRect(0, Y(k) - 1.5, 30, 3)
      const lines = ['']; for (const word of text.split(' ')) { if (lines.at(-1) && ctx.measureText(`${lines.at(-1)} ${word}`).width > Math.min(170, room)) lines.push(word); else lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word }
      lines.forEach((l, i) => ctx.fillText(l, 38, Y(k) + (i - (lines.length - 1) / 2) * 18))
    }
    balloon(w * at.x, mid + Math.sin(now / 900) * 5, now)
    CLOUDS.forEach((c, i) => { if (i % 4 === 0) cloudAt(c, i, 3.4 + i * .8, now, 1.5, 1.35) }) // near clouds pass in front
  }
  const loop = now => { draw(calm.matches ? 0 : now); requestAnimationFrame(loop) }
  new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0) }).observe(canvas)
  requestAnimationFrame(loop)

  return {
    // Rises (or sinks) to a height, telling `step` the height on the way.
    go(to, ms, step = () => {}) {
      const a = km, start = performance.now(), mine = ++run
      to = clamp(to, 0, TOP_KM)
      return new Promise(done => {
        // A timer, not animation frames, so the game never waits on a hidden tab.
        const tick = setInterval(() => {
          if (mine !== run) { clearInterval(tick); return done() }
          const t = calm.matches ? 1 : clamp((performance.now() - start) / ms, 0, 1)
          km = a + (to - a) * ease(t); burn = to > a ? Math.sin(Math.PI * t) : 0; step(km)
          if (t === 1) { clearInterval(tick); burn = 0; done() }
        }, 16)
      })
    },
    // Where the balloon floats: across (0 to 1), and the free space above and below it in pixels.
    float(x, top, bottom) { want = { x, y: (top + bottom) / 2 / innerHeight, tall: clamp(Math.min(bottom - top - 20, innerWidth * .8), 90, 460) } },
  }
}
