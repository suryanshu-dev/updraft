// Short tones made in the browser, so there are no sound files to load.
let audio = null, quiet = false
try { quiet = localStorage.getItem('updraft-quiet') === '1' } catch {}

function tone(hz, at, long, { to = hz, type = 'triangle', loud = .16 } = {}) {
  if (quiet) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    const t = audio.currentTime + at, osc = audio.createOscillator(), gain = audio.createGain()
    osc.type = type; osc.frequency.setValueAtTime(hz, t); osc.frequency.exponentialRampToValueAtTime(to, t + long)
    gain.gain.setValueAtTime(.0001, t); gain.gain.exponentialRampToValueAtTime(loud, t + .012); gain.gain.exponentialRampToValueAtTime(.0001, t + long)
    osc.connect(gain).connect(audio.destination); osc.start(t); osc.stop(t + long + .02)
  } catch {} // no audio device: play on in silence
}
export const sound = {
  rise: () => { tone(180, 0, 1.8, { to: 620, type: 'sine', loud: .09 }); tone(90, 0, .7, { to: 70, type: 'sawtooth', loud: .03 }) },
  tick: () => tone(900, 0, .05, { type: 'square', loud: .035 }),
  no: () => tone(190, 0, .14, { to: 150 }),
  miss: () => { tone(330, 0, .25, { to: 220 }); tone(220, .2, .4, { to: 120 }) },
  // Rarer answers play more notes of the same rising chord.
  win: level => [523, 659, 784, 1047, 1319, 1568].slice(0, level + 2).forEach((hz, i) => tone(hz, i * .085, .3)),
  get quiet() { return quiet },
  toggle() { quiet = !quiet; try { localStorage.setItem('updraft-quiet', quiet ? '1' : '0') } catch {} },
}
