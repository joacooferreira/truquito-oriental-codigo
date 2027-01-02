// Bots: deciden solo con lo que vería una persona en su asiento. No miran cartas ajenas.
// Reparten al azar miles de veces lo que no se ve y juegan esas manos para estimar sus chances; después entra la personalidad.
import { DECK, rank, envidoPts, florPts, hasFlor, team, view, inHand, falta as valeFalta } from './engine.js';
import { zorro, AJ, perdida, muerta } from './zorro.js';
const rnd = Math.random;
export const CARACTER = [
  { osadia: 1.25, freno: -.03, nombre: 'atrevido' }, { osadia: .75, freno: .05, nombre: 'cauto' }, { osadia: 1, freno: 0, nombre: 'zorro' }, { osadia: 1.5, freno: -.05, nombre: 'chamuyero' },
];
function repartir(v, fuerteT, fuerteE) { // manos posibles del resto; si alguien cantó, es más probable que tenga con qué
  const seen = new Set([...v.all, v.muestra]); for (const t of v.tricks) for (const c of t.cards) if (c) seen.add(c);
  const ca = (v.me + 2) % 4, fija = v.mate || []; // de a cuatro cada uno ve las cartas de su compañero, también las personas
  const pool = DECK.filter(c => !seen.has(c) && !fija.includes(c));
  for (let tries = 0; ; tries++) {
    for (let i = pool.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
    let k = 0; const h = v.cnt.map((n, q) => (q === v.me ? v.hand.slice() : q === ca && v.mate ? fija.slice() : pool.slice(k, (k += n))));
    if (tries > 5) return h;
    if (fuerteT !== null && fuerteT !== v.me && rnd() < v.creoT && Math.max(0, ...h[fuerteT].map(c => rank(c, v.muestra))) < v.nv.k.fT) continue;
    if (fuerteE !== null && fuerteE !== v.me && rnd() < v.creoE && envidoPts([...jugadas(v, fuerteE), ...h[fuerteE]], v.muestra) < 25) continue;
    return h;
  }
}
// Cada personaje tiene su manera, y cada pocas manos cambia de ánimo: así no se le saca la ficha.
function genio(s, p, car, aj) {
  const h = k => { let x = (s.game * 73856093) ^ ((s.handNo / 4 | 0) * 19349663) ^ ((p + 1) * 83492791) ^ (k * 2654435761) ^ ((s.score[0] * 7 + s.score[1] * 13 >> 3) * 40503); x = Math.imul(x ^ x >>> 15, 2246822519); x ^= x >>> 13; return (x >>> 0) / 4294967296 * 2 - 1; }, o = car.osadia - 1, J = { ...AJ, ...aj };
  return { ...J, mT: Math.max(-.004, J.mT - o * .008 + h(1) * .006), mE: Math.max(-.003, J.mE - o * .004 + h(2) * .004), esc: Math.max(.03, J.esc + h(3) * .12), br: Math.max(.03, J.br + h(4) * .1) };
}
const jugadas = (v, q) => v.tricks.map(t => t.cards[q]).filter(Boolean);
const gana = (w, mano) => { const [a, b, c] = w; if (a === undefined || b === undefined) return null; if (a === 'x') return b !== 'x' ? b : c === undefined ? null : c === 'x' ? mano : c; if (b === 'x' || b === a) return a; return c === undefined ? null : c === 'x' ? a : c; };
// Juega una mano hasta el final con criterio sencillo. first: carta que se prueba.
export function simular(v, h, first) {
  const n = v.n, m = v.muestra, R = h.map(x => x.map(c => rank(c, m)).sort((a, b) => a - b));
  const wins = v.tricks.filter(t => t.win !== null).map(t => t.win), t0 = v.tricks[v.tricks.length - 1];
  const ido = q => !!v.fuera?.[q], limpia = () => Array.from({ length: n }, (_, q) => (ido(q) ? -1 : 0)); // -1: se fue al mazo
  let cur = t0.win === null ? t0.cards.map((c, q) => (c ? rank(c, m) : ido(q) ? -1 : 0)) : limpia(), lead = t0.lead, p = v.turn, f = first ? rank(first, m) : 0;
  for (let guard = 0; guard < 14; guard++) {
    const mine = R[p]; let i = 0;
    if (f && p === v.me) { i = mine.indexOf(f); f = 0; }
    else {
      const mx = Math.max(...cur), sale = mx <= 0;
      if (sale) i = wins.length === 0 ? (rnd() < .55 ? mine.length - 1 : mine.length >> 1) : mine.length - 1;
      else {
        const compa = cur.some((r, q) => r === mx && team(q) === team(p)) && !cur.some((r, q) => r === mx && team(q) !== team(p));
        const ultimo = cur.filter(r => !r).length === 1;
        if (!(compa && (ultimo || mx >= 13))) { const j = mine.findIndex(r => r > mx); i = j >= 0 ? j : wins.length && mine.includes(mx) ? mine.indexOf(mx) : 0; }
      }
    }
    cur[p] = mine[i]; mine.splice(i, 1);
    if (cur.some(r => !r)) { do p = (p + 1) % n; while (cur[p]); continue; }
    const mx = Math.max(...cur), top = []; for (let k = 0; k < n; k++) { const q = (lead + k) % n; if (cur[q] === mx) top.push(q); }
    const w = top.some(q => team(q) !== team(top[0])) ? 'x' : team(top[0]); wins.push(w);
    const g = gana(wins, team(v.mano)); if (g !== null) return g === team(v.me);
    let l = top[0]; if (w === 'x') for (let k = 0; k < n; k++) { const q = (v.mano + k) % n; if (cur[q] === mx) { l = q; break; } }
    while (ido(l)) l = (l + 1) % n; cur = limpia(); lead = p = l;
  }
  return false;
}
// Los niveles cambian cuánto piensa y miente el bot. Nunca lo que le toca: el reparto es el mismo para todos.
const K = { sube: .6, paso: .08, ans: .07, bT: .72, bE: .74, fT: 10, esc: .55, esc2: .1, ce: .57, ver: .05, mT: .1, mE: .11, mR: 1 }; // criterio base, ajustado jugando bots contra bots
export const NIVELES = {
  tranqui: { t: 'Tranquilo', d: 'Principiante, afloja fácil', N: 16, ru: .8, mien: .45, tonto: .45, cuenta: true, freno: .14, duerme: .6, k: K },
  pillo: { t: 'Pillo', d: 'Promedio, sabe jugar', N: 50, ru: .2, mien: 1, tonto: .04, cuenta: true, freno: .02, k: K },
  zorro: { t: 'Zorro viejo', d: 'Experto, cuenta todo y te corre', N: 300, ru: .03, mien: 1, tonto: 0, freno: 0, lee: true, viejo: true, k: K },
};
function chancesEnvido(v, caller) {
  const N = v.nv.N; let w = 0;
  for (let i = 0; i < N; i++) {
    const h = repartir(v, null, caller); let b = [-1, -1], who = [9, 9];
    for (let k = 0; k < v.n; k++) { const q = (v.mano + k) % v.n; if (v.fuera?.[q]) continue; const e = envidoPts(q === v.me ? v.all : [...jugadas(v, q), ...h[q]], v.muestra), t = team(q); if (e > b[t]) { b[t] = e; who[t] = k; } }
    const t = team(v.me); if (b[t] > b[1 - t] || (b[t] === b[1 - t] && who[t] < who[1 - t])) w++;
  }
  return w / N;
}
function chancesTruco(v, caller, N = v.nv.N) {
  const best = { p: 0, c: null, por: {} }, propio = v.turn === v.me && !v.askTeam;
  if (!propio || !v.hand.length) { let w = 0; for (let i = 0; i < N; i++) if (simular(v, repartir(v, caller, null))) w++; best.p = w / N; return best; }
  const cs = [...new Set(v.hand)].sort((a, b) => rank(a, v.muestra) - rank(b, v.muestra));
  let top = -1; for (const c of cs) { let w = 0; for (let i = 0; i < N; i++) if (simular(v, repartir(v, caller, null), c)) w++; best.por[c] = w / N; if (w / N > top + .025) { top = w / N; best.c = c; } }
  best.p = Math.max(...Object.values(best.por)); return best;
}
// Devuelve { a: acción, duda: 0..1 (cuánto tarda), mentira }
export function decidir(s, p, car0 = CARACTER[2], nivel = 'pillo', orden = null) {
  const v = view(s, p), nv = v.nv = typeof nivel === 'object' ? nivel : NIVELES[nivel] || NIVELES.pillo, k_ = nv.k, car = { osadia: car0.osadia * nv.mien, freno: car0.freno + nv.freno };
  if (nv.lee) { // miente más si los rivales se achican seguido, y menos si quieren todo
    const r = s.st.filter((_, q) => team(q) !== team(p)), q = r.reduce((t, x) => t + x.q, 0), n = r.reduce((t, x) => t + x.nq, 0); car.osadia *= Math.max(.25, Math.min(2.3, (n + .9) / (q + n + 2.1) / .43));
  }
  const L = v.legal, has = a => L.includes(a), o = car.osadia;
  if (!L.length) return null;
  // Lo que se le cree al que cantó depende de cuánto viene cantando en la partida (es información pública).
  const cree = (q, k, base) => { if (q === null || q === undefined) return base; const x = s.st[q], f = (x[k] + .3) / (x.m + 1); return Math.max(.08, Math.min(.85, base * (1.55 - 1.7 * f))); };
  v.creoT = cree(s.truco.by, 'tr', k_.bT); v.creoE = cree(s.env.by, 'env', k_.bE);
  if (nv.viejo && !orden && !(v.ask && (v.ask.k === 'perros' || ['flor', 'cfe', 'cf', 'cfr'].includes(v.ask.k)))) { const z = zorro(s, v, simular, nv.N, genio(s, p, car0, nv.aj)); if (z) return z; }
  const sabe = nv.cuenta && perdida(s, p); // el otro ya sabe que gana: mentirle es regalarle puntos
  const t = team(p), mio = s.score[t], suyo = s.score[1 - t], T = s.cfg.target, falta = T - Math.max(mio, suyo);
  const k = v.ask?.k, R = (a, duda = .3, mentira = false) => ({ a, duda, mentira });
  // --- Le echaron los perros ---
  if (k === 'perros') {
    const { yes, no, flor } = v.ask; let q;
    if (flor) { const f = Math.max(...[p, (p + 2) % s.n].filter(q => team(q) === t).map(q => florPts(s.hands[q], s.muestra))); q = Math.min(1, Math.max(0, (f - 22) / 20)) > .5 || suyo + 3 >= T; }
    else { const e = chancesEnvido(v, null) + (rnd() - .5) * nv.ru; q = e * Math.min(yes, T - mio) - (1 - e) * Math.min(yes, T - suyo) > -no || suyo + no >= T; }
    const w = chancesTruco(v, null).p + (rnd() - .5) * nv.ru, t2 = w > .25 + k_.ans + car.freno || suyo + 1 >= T; // el que los echó está a ciegas: sus cartas valen lo que cualquiera
    return R('p' + (q ? 'q' : 'p') + (t2 ? 'q' : 'p'), .9);
  }
  // --- Flor ---
  if (v.ask && ['flor', 'cfe', 'cf', 'cfr'].includes(k)) {
    const f = florPts(s.hands[p], s.muestra), q = Math.min(1, Math.max(0, (f - 22) / 20)) + (rnd() - .5) * .16 * o, no = v.ask.no, obligado = suyo + no >= T;
    if (k === 'cfr') return R(q > .62 || obligado ? 'quiero' : 'noquiero', .9);
    if (q > .86 && has('cfr') && (falta <= 12 || rnd() < .4)) return R('cfr', .7);
    if (q > .66 && has('cf') && rnd() < .6) return R('cf', .6);
    if (k === 'flor') return q > .52 && has('cfe') && rnd() < .55 ? R('cfe', .5) : R('flor', .3);
    return R(q > (k === 'cf' ? .46 : .36) || obligado ? 'quiero' : 'noquiero', .7);
  }
  // --- Contestar envido ---
  if (v.ask && ['envido', 'real', 'falta'].includes(k)) {
    const e = chancesEnvido(v, s.env.by) + (rnd() - .5) * nv.ru, { yes, no } = v.ask, pierde = Math.min(yes, T - suyo), gano = Math.min(yes, T - mio);
    const vale = e * gano - (1 - e) * pierde, obligado = suyo + no >= T;
    if (has('real') && e > .74 && rnd() < .55) return R(rnd() < .25 ? 'falta' : 'real', .5);
    if (has('envido') && e > .64 && rnd() < .4) return R('envido', .5);
    if (has('real') && e < .3 && rnd() < .055 * o) return R('real', .75, true); // revire de mentira
    if (has('falta') && e > .84 && rnd() < .6) return R('falta', .7);
    return R(vale > -no + car.freno * 4 + (k_.ver - .05) * 8 || obligado ? 'quiero' : 'noquiero', Math.abs(e - .5) < .15 ? .95 : .45);
  }
  const envPuede = has('envido');
  // --- Lo que le pide el compañero: hace caso, salvo que sea un disparate ---
  if (orden === 'toca' && envPuede) { const e = chancesEnvido(v, null); return e > .1 ? R('envido', .1) : { ...ordenNo(), sigue: true }; }
  if (orden === 'grita' && !v.ask) { const a = L.find(a => ['truco', 'retruco', 'vale4'].includes(a)); if (a) return chancesTruco(v, null).p > .1 && !perdida(s, p) ? R(a, .1) : { ...ordenNo(), sigue: true }; }
  if ((orden === 'veni' || orden === 'juga') && !v.ask && v.hand.length) {
    const cs = [...v.hand].sort((a, b) => rank(a, v.muestra) - rank(b, v.muestra)); if (orden === 'veni') return R('carta:' + cs[0], .1);
    const mesa = Math.max(0, ...v.tricks[v.tricks.length - 1].cards.map(c => (c ? rank(c, v.muestra) : 0))), ultimo = v.tricks[v.tricks.length - 1].cards.filter(c => !c).length === 1;
    return R('carta:' + ((ultimo && cs.find(c => rank(c, v.muestra) > mesa)) || cs[cs.length - 1]), .1);
  }
  // --- Contestar truco ---
  if (v.ask) {
    v.askTeam = true;
    if (envPuede) { // el envido está primero
      const e = chancesEnvido(v, null) + (rnd() - .5) * nv.ru;
      if (e > .6) return R(e > .78 && rnd() < .5 ? 'real' : 'envido', .4);
      if (rnd() < .1 * o) return R('envido', .5, true);
    }
    const w = chancesTruco(v, s.truco.by).p + (rnd() - .5) * nv.ru, { yes, no } = v.ask, up = L.find(a => a === 'retruco' || a === 'vale4');
    if (up && w > .7 && rnd() < .7) return R(up, .5);
    if (nv.cuenta && !(suyo + no >= T) && muerta(s, p)) return R('noquiero', .3);
    if (up && w < .3 && !sabe && rnd() < .06 * o) return R(up, .8, true);
    return R(w > (yes - no) / (2 * yes) + k_.ans + car.freno || suyo + no >= T ? 'quiero' : 'noquiero', Math.abs(w - .33) < .13 ? 1 : .5);
  }
  // --- Turno propio ---
  const duerme = () => !!nv.duerme && rnd() < nv.duerme; // el principiante deja pasar manos buenas sin tocar ni gritar
  if (envPuede) {
    const e = chancesEnvido(v, null) + (rnd() - .5) * nv.ru, ultimos = v.cnt.filter(n => n === 3).length <= (v.n === 4 ? 2 : 1); // a los pies les conviene más tocar
    if (e > k_.ce + (v.n === 4 && !ultimos ? .1 : 0) && rnd() > .16 && !duerme()) { // a veces se calla con buenos puntos para que lo canten
      if (e > .82 && (valeFalta(s) <= 6 || rnd() < .12 * o)) return R('falta', .7);
      return R(e > .72 && rnd() < .5 ? 'real' : 'envido', .4);
    }
    if (e < .4 && rnd() < k_.mE * o) return R(rnd() < .3 ? 'real' : 'envido', .6, true);
  }
  const x = chancesTruco(v, s.truco.by !== null && team(s.truco.by) !== t ? s.truco.by : null), up = L.find(a => ['truco', 'retruco', 'vale4'].includes(a));
  if (up) {
    const prim = v.tricks.length === 1, sube = k_.sube + k_.paso * (up === 'truco' ? 0 : up === 'retruco' ? 1 : 2), escondo = x.p > .8 && prim ? k_.esc : k_.esc2;
    if (x.p > sube && rnd() > escondo && !duerme()) return R(up, .5);
    const gane1 = v.tricks[0].win === t, mesa = v.tricks[v.tricks.length - 1].cards, alta = f => Math.max(0, ...mesa.map((c, q) => (c && f(q) ? rank(c, v.muestra) : 0)));
    const pesada = v.tricks[0].win === 1 - t || (alta(q => team(q) !== t) >= 15 && alta(q => team(q) !== t) > alta(q => team(q) === t)); // el otro ganó la primera o tiró una pieza que manda: ahí mentir casi nunca sale
    const chamuyo = (up === 'truco' ? k_.mT : .035 * k_.mR) * o * (gane1 ? 1.7 : 1) * (prim ? .55 : 1) * (pesada ? .2 : 1);
    if (x.p < .42 && !sabe && rnd() < chamuyo) return R(up, .65, true);
  }
  if (rnd() < nv.tonto && x.p < .9) return R('carta:' + v.hand[rnd() * v.hand.length | 0], .4);
  return R('carta:' + (x.c || v.hand[0]), v.tricks.length === 1 ? .35 : .5);
}

const ordenNo = () => ({ a: null });
// Qué le conviene decir a un bot cuando le toca a su compañero.
export function consejo(s, p) {
  const v = view(s, (p + 2) % 4), t = s.tricks[s.tricks.length - 1], mias = inHand(s, p), m = s.muestra;
  // Con flor no se pide que toquen: la va a cantar él, y la flor anula el envido.
  if (v.legal.includes('envido') && envidoPts(s.hands[p], m) >= 28 && !(s.cfg.flor && hasFlor(s.hands[p], m))) return 'toca';
  if (!t.cards[p] && mias.some(c => rank(c, m) >= 13) && v.hand.length > 1) return 'veni';
  return null;
}
// Entre mano y mano, cuando viene perdiendo feo y el rival está por ganar, un bot pillo puede jugársela.
export function quierePerros(s, p, nivel) {
  if (nivel === 'tranqui' || (s.pn ?? null) !== null) return false; const t = team(p), T = s.cfg.target, falta = T - s.score[1 - t], dif = s.score[1 - t] - s.score[t];
  return falta <= 7 && dif >= 8 && rnd() < (nivel === 'zorro' ? .3 : .2);
}
