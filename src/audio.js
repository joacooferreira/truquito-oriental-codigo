// Música en loop y efectos sintetizados. Nada suena hasta el primer toque: lo exige el navegador.
const TEMAS = ['jazz1', 'jazz2', 'jazz3', 'jazz4'];
let ctx, mus, sfx, src, cola = [], ultimo = '', cargando = false;
export function start(vol) {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    mus = ctx.createGain(); mus.gain.value = 0; mus.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = .5; sfx.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  music(vol);
}
export function music(vol) {
  if (!ctx) return;
  mus.gain.setTargetAtTime(vol * vol * .8, ctx.currentTime, .25);
  if (vol && !src) tema();
}
// Los temas van rotando en orden al azar, sin repetir dos seguidos. Se tiene uno solo en memoria.
async function tema() {
  if (cargando) return; cargando = true;
  if (!cola.length) { cola = TEMAS.map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map(x => x[1]); if (cola[0] === ultimo) cola.push(cola.shift()); }
  const t = cola[0];
  try {
    const b = await fetch('audio/' + t + '.mp3').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(x => ctx.decodeAudioData(x));
    cola.shift(); ultimo = t; src = ctx.createBufferSource(); src.buffer = b; src.connect(mus);
    src.onended = () => { src.disconnect(); src = null; setTimeout(tema, 1200); }; src.start(ctx.currentTime + .3);
  } catch { src = null; setTimeout(() => mus && tema(), 20000); }
  cargando = false;
}
export const pause = on => { if (ctx) on ? ctx.suspend().catch(() => {}) : ctx.resume().catch(() => {}); };
function tone(f, t, d, g, type = 'sine') {
  const o = ctx.createOscillator(), a = ctx.createGain(), n = ctx.currentTime + t;
  o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, n); a.gain.linearRampToValueAtTime(g, n + .008); a.gain.exponentialRampToValueAtTime(.0001, n + d);
  o.connect(a).connect(sfx); o.start(n); o.stop(n + d);
}
function swish(t, d, f, g) {
  const n = ctx.sampleRate * d | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; a.gain.value = g; s.connect(q).connect(a).connect(sfx); s.start(ctx.currentTime + t);
}
const S = {
  carta: () => { swish(0, .09, 1900, 1.1); tone(150, 0, .07, .3); },
  reparto: () => [0, .12, .24].forEach(t => swish(t, .08, 2600, .8)),
  canto: () => { tone(392, 0, .25, .3, 'triangle'); tone(587, .09, .35, .3, 'triangle'); },
  flor: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, i * .09, .5, .22, 'triangle')),
  turno: () => tone(660, 0, .22, .18, 'triangle'),
  bien: () => [523, 659, 784].forEach((f, i) => tone(f, i * .08, .35, .22, 'triangle')),
  mal: () => [330, 262].forEach((f, i) => tone(f, i * .12, .4, .2, 'triangle')),
  gane: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .12, .5, .24, 'triangle')),
  perdi: () => [392, 349, 311, 262].forEach((f, i) => tone(f, i * .2, .5, .2, 'triangle')),
  emo: () => { tone(500, 0, .1, .25); tone(900, .06, .14, .25); },
  chat: () => tone(880, 0, .12, .16),
};
export const play = k => { if (ctx && ctx.state === 'running') S[k](); };
