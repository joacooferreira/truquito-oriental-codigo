// Motor del truco uruguayo 1 contra 1. No toca pantalla ni red: recibe un estado y una acción.
// Una carta es un texto: palo + número. Palos: e espadas, b bastos, o oros, c copas. Ej: "e1".
export const SUITS = ['e', 'b', 'o', 'c'];
export const NUMS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
export const DECK = SUITS.flatMap(s => NUMS.map(n => s + n));
const suit = c => c[0];
const num = c => +c.slice(1);

// ---------- Azar ----------
// Entero uniforme en [0, n) con el generador criptográfico; descarta el sobrante para no sesgar.
export function randInt(n) {
  const lim = Math.floor(0x100000000 / n) * n, b = new Uint32Array(1);
  do crypto.getRandomValues(b); while (b[0] >= lim);
  return b[0] % n;
}
export function shuffled() {
  const d = DECK.slice();
  for (let i = d.length - 1; i > 0; i--) { const j = randInt(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

// ---------- Valor de las cartas ----------
const PIEZA_ENV = { 2: 30, 4: 29, 5: 28, 11: 27, 10: 27 };
const PIEZA_RANK = { 2: 19, 4: 18, 5: 17, 11: 16, 10: 15 };
const COMUN = [4, 5, 6, 7, 10, 11, 12, 1, 2, 3]; // de menor a mayor
const MATAS = { e1: 14, b1: 13, e7: 12, o7: 11 };

// Número de pieza que representa la carta, o 0. Si la muestra es pieza, el 12 de su palo la reemplaza.
export function pieza(c, m) {
  if (suit(c) !== suit(m)) return 0;
  const n = num(c);
  if (PIEZA_ENV[n]) return n;
  return n === 12 && PIEZA_ENV[num(m)] ? num(m) : 0;
}
export function rank(c, m) {
  const p = pieza(c, m);
  return p ? PIEZA_RANK[p] : MATAS[c] || COMUN.indexOf(num(c)) + 1;
}
const face = c => (num(c) >= 10 ? 0 : num(c));

export function hasFlor(h, m) {
  const ps = h.filter(c => pieza(c, m)), rest = h.filter(c => !pieza(c, m));
  if (ps.length >= 2) return true;
  if (ps.length === 1) return suit(rest[0]) === suit(rest[1]);
  return suit(h[0]) === suit(h[1]) && suit(h[1]) === suit(h[2]);
}
export function florPts(h, m) {
  const ps = h.map(c => PIEZA_ENV[pieza(c, m)] || 0).filter(Boolean).sort((a, b) => b - a);
  const rest = h.filter(c => !pieza(c, m)).reduce((t, c) => t + face(c), 0);
  if (!ps.length) return rest + 20;
  return ps[0] + ps.slice(1).reduce((t, v) => t + (v % 10), 0) + rest;
}
export function envidoPts(h, m) {
  const ps = h.map(c => PIEZA_ENV[pieza(c, m)] || 0).filter(Boolean).sort((a, b) => b - a);
  const rest = h.filter(c => !pieza(c, m));
  if (ps.length) return ps[0] + Math.max(0, ...ps.slice(1).map(v => v % 10), ...rest.map(face));
  let best = Math.max(...h.map(face));
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++)
    if (suit(h[i]) === suit(h[j])) best = Math.max(best, 20 + face(h[i]) + face(h[j]));
  return best;
}

// Qué tan buenas son tres cartas para el truco: pesan las dos mejores.
const fuerza = (h, m) => { const r = h.map(c => rank(c, m)).sort((a, b) => b - a); return (r[0] * 2 + (r[1] || 0) * 2 + (r[2] || 0)) / 5; };

// ---------- Partida ----------
// Equipo de cada asiento: 0 y 2 contra 1 y 3. De a dos, cada jugador es su propio equipo.
export const team = p => p % 2;
const order = (s, from = s.mano) => Array.from({ length: s.n }, (_, i) => (from + i) % s.n);
const mates = (s, t) => order(s).filter(p => team(p) === t);
const activo = (s, p) => !s.fuera?.[p];
const pie = (s, t) => mates(s, t).at(-1); // el último de cada equipo
const TRUCO_NAME = { 2: 'truco', 3: 'retruco', 4: 'vale4' };

export function newMatch(cfg, v = 0) {
  const n = cfg.n === 4 ? 4 : 2, each = f => Array.from({ length: n }, (_, i) => f(i));
  const s = { v, cfg: { target: cfg.target, flor: cfg.flor, time: cfg.time ?? 30, n, perros: cfg.perros || 'atras', ...(cfg.falta === 'buenas' ? { fb: true } : {}) }, n, bots: each(i => !!cfg.bots?.[i]), score: [0, 0], warn: each(() => 0),
    st: each(() => ({ m: 0, fz: 0, env: 0, envM: 0, tr: 0, trM: 0, q: 0, nq: 0, fl: 0, alto: 0, pz: 0, bz: 0, caza: 0, pd: 0, ew: 0, me: 0, mz: 0, tg: 0, ult: 0, viv: 0, per: 0, solo: 0 })), lie: null, abajo: [0, 0], racha: [0, 0, 0, 0], // abajo: máxima desventaja; racha: seguidas y récord por equipo
    handNo: 0, mano: randInt(n), evId: 0, game: (cfg.game || 0) + 1 };
  return deal(s);
}
export function deal(s, deck = shuffled()) {
  s = structuredClone(s);
  s.v++; s.handNo++; s.mano = (s.mano + 1) % s.n; s.phase = 'play';
  const a = s.mano;
  s.hands = []; order(s).forEach((p, i) => { s.hands[p] = [deck[i], deck[i + s.n], deck[i + 2 * s.n]]; });
  s.muestra = deck[3 * s.n];
  s.tricks = [nuevaBaza(s, a)];
  s.turn = a;
  s.truco = { val: 1, by: null, pend: null };       // val: lo que vale la mano; by: último que gritó
  s.env = { closed: false, calls: [], by: null, pend: false, res: null };
  s.flor = { sung: s.hands.map(() => false), pend: null, res: null };
  s.fuera = s.hands.map(() => false); // de a cuatro, quien se fue solo al mazo
  s.per = s.pn === undefined || s.pn === null ? null : { by: s.pn, paso: 'tanto' }; s.pn = null; s.baja = false; // perros echados antes de repartir
  s.ev = []; s.end = null; s.winner = null;
  for (const p of order(s)) { s.st[p].m++; s.st[p].fz += fuerza(s.hands[p], s.muestra); s.st[p].pz += s.hands[p].filter(c => pieza(c, s.muestra)).length; }
  return auto(s);
}
const nuevaBaza = (s, lead) => ({ cards: Array(s.n).fill(null), win: null, lead, top: null });
// La flor es obligatoria: se canta sola apenas ese jugador tiene la palabra, o si alguien quiere jugar el envido.
function auto(s) {
  if (s.per?.paso === 'tanto') return s;
  while (s.phase === 'play' && !s.flor.pend) {
    if (!s.env.pend && !s.truco.pend && !activo(s, s.turn)) { seguir(s, s.turn); continue; } // le tocaba a uno que se fue mientras había algo cantado
    const p = s.env.pend ? order(s).find(q => mustFlor(s, q)) : s.truco.pend ? order(s).find(q => mustFlor(s, q)) : // la flor está primero: sale apenas gritan truco, la tenga quien la tenga
      mustFlor(s, s.turn) ? s.turn : undefined;
    if (p === undefined) break;
    s = step(s, p, 'flor');
  }
  return s;
}

const played = (s, p) => s.tricks.some(t => t.cards[p]);
export const inHand = (s, p) => !activo(s, p) ? [] : s.hands[p].filter(c => !s.tricks.some(t => t.cards[p] === c));
const mustFlor = (s, p) => s.cfg.flor && activo(s, p) && !s.flor.sung[p] && !played(s, p) && s.tricks.length === 1 && hasFlor(s.hands[p], s.muestra);

// Quién tiene la palabra: primero flor, después envido, después truco, y si no hay nada, el turno.
// De a cuatro contesta cualquiera del otro equipo; se le pregunta primero a una persona y no a un bot.
const conFlor = (s, t) => mates(s, t).filter(p => s.cfg.flor && hasFlor(s.hands[p], s.muestra));
export function word(s) {
  if (s.phase !== 'play') return null;
  const by = s.per?.paso === 'tanto' ? s.per.by : s.flor.pend ? s.flor.pend.by : s.env.pend ? s.env.by : s.truco.pend ? s.truco.by : null;
  if (by === null) return s.turn;
  let c = order(s, (by + 1) % s.n).filter(p => team(p) !== team(by) && activo(s, p));
  if (s.flor.pend) c = c.filter(p => hasFlor(s.hands[p], s.muestra));
  return c.find(p => !s.bots[p]) ?? c[0];
}
const canAnswer = (s, p) => { const w = word(s); return w === p || (w !== null && activo(s, p) && (s.per?.paso === 'tanto' ? true : s.flor.pend ? hasFlor(s.hands[p], s.muestra) : s.env.pend || s.truco.pend) && team(p) === team(w)); };
// Falta envido. Con cfg.fb (hasta las buenas): si el que va adelante está en malas, vale lo que le falta para entrar en buenas; si ya está en buenas, lo que le falta para ganar.
// Sin eso siempre es lo que le falta para ganar; así siguen también las partidas empezadas antes de que existiera la opción.
export const falta = s => { const m = Math.max(...s.score), T = s.cfg.target; return s.cfg.fb && m < T / 2 ? T / 2 - m : T - m; };
// Puntos en juego en el envido: [si se quiere, si no se quiere]
export function envStake(s, calls = s.env.calls) {
  const sum = a => a.reduce((t, c) => t + (c === 'envido' ? 2 : 3), 0);
  const last = calls[calls.length - 1], antes = sum(calls.slice(0, -1));
  return [last === 'falta' ? Math.max(falta(s), antes) : sum(calls), Math.max(1, antes)]; // la falta nunca vale menos que lo ya querido
}
const envRaises = calls => {
  const last = calls[calls.length - 1];
  if (!last || last === 'envido') return ['envido', 'real', 'falta'];
  return last === 'real' ? ['falta'] : [];
};
const FLOR_VAL = { flor: 3, cfe: 5, cf: 6 };

// Los perros se echan entre mano y mano, antes de que se reparta. cfg.perros: 'atras' (el equipo que va perdiendo, con el rival ya en buenas),
// 'siempre' (cualquiera; si los dos quieren, va el que pierde y, si están iguales, el equipo del que va a ser mano) o 'no'.
const puedePerros = (s, p) => {
  const m = team(p), a = s.score[m], b = s.score[1 - m], modo = s.cfg.perros || 'atras', ya = s.pn ?? null;
  if (s.phase !== 'end' || modo === 'no') return false;
  if (modo === 'atras') return ya === null && a < b && b >= s.cfg.target / 2;
  return ya === null || (team(ya) !== m && (a < b || (a === b && team((s.mano + 1) % s.n) === m)));
};
// Los perros quedan tirados: al terminar la mano, el que los echó dice si siguen o los levanta (si es que todavía los puede echar). Devuelve quién tiene que contestar.
export const sigue = s => (s.phase === 'end' && s.per && !s.baja && (s.pn ?? null) === null && puedePerros(s, s.per.by) ? s.per.by : null);
// Las cuatro maneras de contestar los perros: primero el tanto, después el truco, todo de una vez.
export const PERROS = { pqq: [1, 1], pqp: [1, 0], ppq: [0, 1], ppp: [0, 0] };
export function legal(s, p) {
  if (s.phase === 'end') return puedePerros(s, p) ? ['perros', ...(sigue(s) === p ? ['levantar'] : [])] : [];
  if (!canAnswer(s, p)) return [];
  if (s.per?.paso === 'tanto') return Object.keys(PERROS);
  if (s.flor.pend) {
    const k = s.flor.pend.call;
    if (k === 'flor') return ['flor', 'cfe', 'cf', 'cfr']; // "la mía es flor", y si el otro también la dice se cuentan al final, o se sube
    return ['quiero', 'noquiero', ...(k === 'cfe' ? ['cf', 'cfr'] : k === 'cf' ? ['cfr'] : [])];
  }
  if (s.env.pend) return ['quiero', 'noquiero', ...envRaises(s.env.calls), 'mazo'];
  const env = !s.env.closed && !played(s, p) && s.tricks.length === 1 ? ['envido', 'real', 'falta'] : [];
  if (s.truco.pend) return ['quiero', 'noquiero', ...(s.truco.pend < 4 ? [TRUCO_NAME[s.truco.pend + 1]] : []), ...env, 'mazo'];
  const raise = s.truco.val < 4 && (s.truco.by === null || team(s.truco.by) !== team(p)) ? [TRUCO_NAME[s.truco.val + 1]] : [];
  return [...inHand(s, p).map(c => 'carta:' + c), ...raise, ...env, 'mazo'];
}

export const say = (s, p, k, x) => s.ev.push({ id: ++s.evId, p, k, ...(x || {}) });
function points(s, p, n, why) { // p es el equipo
  n = Math.min(n, s.cfg.target - s.score[p]);
  s.score[p] += n;
  say(s, p, 'pts', { n, why }); s.abajo[1 - p] = Math.max(s.abajo[1 - p], s.score[p] - s.score[1 - p]);
  if (s.score[p] >= s.cfg.target) { s.phase = 'over'; s.winner = p; }
}
function endHand(s, p, why) {
  if (s.phase !== 'play') return;
  s.end = { win: p, why };
  if (s.flor.fin) { s.flor.fin = false; settleFlor(s, 3); if (s.phase !== 'play') return; } // flor contra flor: se cuentan recién ahora
  points(s, p, s.truco.val, 'mano'); s.racha[p]++; s.racha[1 - p] = 0; s.racha[2 + p] = Math.max(s.racha[2 + p], s.racha[p]);
  if (s.truco.val > 1 && why === 'cartas') { const z = s.tricks.filter(t => t.top !== null && team(t.top) === p).at(-1); if (z) s.st[z.top].tg++; }
  if (s.fuera?.some(Boolean)) for (const q of mates(s, p)) if (activo(s, q) && mates(s, p).some(z => !activo(s, z))) s.st[q].solo = (s.st[q].solo || 0) + 1;
  if (s.per && team(s.per.by) === p) s.st[s.per.by].per = (s.st[s.per.by].per || 0) + 1;
  if (s.phase === 'play') s.phase = 'end';
}
// Empieza el mano y se sigue por turno. Habla solo quien supera lo último que dijo el otro equipo (a igual tanto gana el más cercano al mano);
// el compañero del que va ganando se calla. Cuando nadie del equipo que pierde puede superar, dice "son buenas". Se descubre solo el último que habló.
function cantar(s, quien, pts, x) { // x: datos de más para el aviso
  const lugar = p => (p - s.mano + s.n) % s.n, supera = (p, b) => pts[p] > pts[b] || (pts[p] === pts[b] && lugar(p) < lugar(b));
  let best = quien[0]; say(s, best, 'tanto', { n: pts[best], ...x });
  for (;;) {
    const desde = order(s, (best + 1) % s.n), p = desde.find(q => quien.includes(q) && team(q) !== team(best) && supera(q, best)); if (p === undefined) break;
    best = p; say(s, p, 'tanto', { n: pts[p], ...x });
  }
  const l = order(s, (best + 1) % s.n).filter(q => quien.includes(q) && team(q) !== team(best)).at(-1); if (l !== undefined) say(s, l, 'tanto', { n: null, ...x });
  return best;
}
const manoPrimero = s => order(s);
function settleFlor(s, val) {
  const pts = s.hands.map(h => florPts(h, s.muestra)), q = manoPrimero(s).filter(p => hasFlor(s.hands[p], s.muestra)), w = cantar(s, q, pts, { f: 1 });
  s.flor.pend = null; s.flor.res = { win: team(w), show: val === 'todo' ? q : [w] };
  points(s, team(w), val === 'todo' ? s.cfg.target : val === 3 ? 3 * conFlor(s, team(w)).length : val, 'flor');
}
function settleEnv(s) {
  const pts = s.hands.map(h => envidoPts(h, s.muestra)), w = cantar(s, manoPrimero(s).filter(p => activo(s, p)), pts), [val] = envStake(s);
  s.env.pend = false; s.env.closed = true; s.env.res = { win: team(w), show: [w] };
  s.st[w].ew++; s.st[w].me = Math.max(s.st[w].me, pts[w]);
  points(s, team(w), val, 'envido');
}
// Ganador de la mano según las bazas jugadas; null si falta jugar. 'x' es parda.
export function handWinner(wins, mano) { // mano: equipo del mano
  const [a, b, c] = wins;
  if (a === undefined || b === undefined) return null;
  if (a === 'x') {
    if (b !== 'x') return b;
    return c === undefined ? null : c === 'x' ? mano : c;
  }
  if (b === 'x' || b === a) return a;
  return c === undefined ? null : c === 'x' ? a : c;
}

// Se venció el tiempo: advertencia, y a la tercera gana el otro.
export function timeOut(s0, p) {
  if (word(s0) !== p) return null;
  const s = structuredClone(s0), o = 1 - team(p);
  say(s, p, 'tarde', { n: ++s.warn[p] });
  if (s.warn[p] >= 3) { s.v++; s.phase = 'over'; s.winner = o; s.end = { win: o, why: 'tiempo' }; }
  return s;
}
// Lleva la cuenta de cantos y mentiras para los premios del final.
function anotar(s, p, act) {
  const st = s.st[p], rival = order(s).filter(q => team(q) !== team(p)), best = q => { const t = s.tricks.at(-1), c = t.win === null && t.cards[q]; return Math.max(0, ...inHand(s, q).map(c => rank(c, s.muestra)), c ? rank(c, s.muestra) : 0); }; // lo mejor que tiene: también cuenta la que ya puso en la mesa y todavía no se definió
  if (['envido', 'real', 'falta'].includes(act)) { st.env++; if (envidoPts(s.hands[p], s.muestra) < 25) st.envM++; }
  if (['truco', 'retruco', 'vale4'].includes(act)) { st.tr++; if (best(p) < 10 && s.tricks[0].win !== team(p)) st.trM++; }
  if (act === 'vale4' || act === 'falta' || act === 'cfr') st.alto++;
  if (act === 'quiero') st.q++;
  if (act === 'noquiero' || act === 'mazo') st.nq++;
  if (act === 'mazo') st.mz++;
  if (act === 'flor' || act === 'cfe' || act === 'cf' || act === 'cfr') { if (!s.flor.sung[p]) st.fl++; return; }
  if ((act !== 'noquiero' && act !== 'mazo') || s.flor.pend) return;
  // El que se achicó tenía mejores cartas: mentira que funcionó.
  let gap = 0, k = null, gain = 0, pts = null, o = null;
  const mio = q => Math.max(...mates(s, team(p)).filter(z => activo(s, z)).map(q));
  if (s.env.pend) {
    o = s.env.by; pts = s.hands.map(h => envidoPts(h, s.muestra)); gap = mio(q => pts[q]) - Math.max(...rival.map(q => pts[q])); k = s.env.calls.at(-1); gain = envStake(s)[1];
    if (pts[o] >= 28) gap = 0;
  } else if (s.truco.pend) { o = s.truco.by; gap = (mio(best) - Math.max(...rival.map(best))) * 1.5; k = TRUCO_NAME[s.truco.pend]; gain = s.truco.val; if (best(o) >= 11 || s.tricks[0].win === team(o)) gap = 0; }
  if (gap <= 0) return;
  s.st[o].viv = (s.st[o].viv || 0) + 1; // viveza: lo corrió teniendo menos
  const sc = gap + gain * 5;
  if (!s.lie || sc > s.lie.sc) s.lie = { sc, p: o, q: s.n === 4 && !(pts ? pts[p] > pts[o] : best(p) > best(o)) ? mates(s, team(p)).find(q => q !== p) : p, k, gain, n: s.handNo, hands: s.hands, muestra: s.muestra, pts };
}
export function premios(s) {
  const fz = s.st.map(x => x.fz / x.m), c = s.st.map(x => x.env + x.tr), mm = s.st.map(x => x.envM + x.trM);
  const c0 = s.st.map((x, p) => {
    const rv = s.st.map((_, q) => q).filter(q => team(q) !== team(p)), r = [], f = { p: fz[p], o: rv.reduce((t, q) => t + fz[q], 0) / rv.length }, mo = Math.max(...rv.map(q => mm[q]));
    const add = (w, t, d) => r.push({ w, t, d });
    if (mm[p] >= 2 && mm[p] / c[p] >= .3) add(60 + 40 * mm[p] / c[p] + (mm[p] > mo ? 10 : 0), 'Mentiroso', `Mintió ${mm[p]} de las ${c[p]} veces que tocó o gritó`);
    if (c[p] >= 3 && !mm[p]) add(88, 'Siempre dice la verdad', `Tocó o gritó ${c[p]} veces y nunca mintió`);
    if (f.o - f.p > .7 && x.m >= 3) add(55 + 12 * (f.o - f.p) + (s.winner === team(p) ? 0 : 10), 'Tuvo mala suerte', 'Le tocaron peores cartas casi toda la partida');
    if (f.p - f.o > .7 && x.m >= 3) add(50 + 12 * (f.p - f.o), 'Vino con todas', 'Le tocaron mejores cartas casi toda la partida');
    if (x.fl >= 2) add(56 + 6 * x.fl, 'Florista', `Cantó flor ${x.fl} veces`);
    if (x.nq >= 3 && x.nq > x.q) add(52 + 25 * x.nq / (x.nq + x.q), 'Se achica fácil', `No quiso ${x.nq} veces`);
    if (x.q >= 3 && x.q > x.nq * 3) add(66, 'Quiere todo', `Quiso ${x.q} de ${x.q + x.nq} veces`);
    if (x.alto) add(58 + 4 * x.alto, 'Sin miedo', x.alto === 1 ? 'Jugó fuerte una vez: falta, vale cuatro o contraflor al resto' : `Jugó fuerte ${x.alto} veces: falta, vale cuatro o contraflor al resto`);
    if (s.warn[p]) add(54 + 14 * s.warn[p], 'Se durmió', s.warn[p] === 1 ? 'Recibió una advertencia por tiempo' : `Recibió ${s.warn[p]} advertencias por tiempo`);
    if (c[p] <= 1 && x.m >= 6) add(64, 'Calladito', `Tocó o gritó ${c[p] ? 'una vez' : '0 veces'} en ${x.m} manos`);
    const g = s.winner === team(p), dif = Math.abs(s.score[0] - s.score[1]), T = s.cfg.target, veces = (n, a, b) => (n === 1 ? a : b.replace('#', n));
    if (g && s.abajo[team(p)] >= 8) add(84 + s.abajo[team(p)], 'La remontada', `Estuvo ${s.abajo[team(p)]} puntos abajo y lo dio vuelta`);
    if (!g && s.abajo[1 - team(p)] >= 10) add(76, 'Se le escapó', `Llegó a ir ${s.abajo[1 - team(p)]} puntos arriba`);
    if (g && dif >= T * .6) add(72, 'Sin piedad', `Ganó por ${dif}`);
    if (!g && dif <= 3 && s.end?.why !== 'tiempo') add(80, 'Por un pelito', dif === 1 ? 'Le faltó un punto' : `Le faltaron ${dif} puntos`);
    if (x.caza >= 2) add(66 + 7 * x.caza, 'Cazador de piezas', `Mató ${x.caza} piezas del rival`);
    if (x.pz >= 5 && x.pz / x.m > .75) add(60 + 14 * x.pz / x.m, 'Amigo de la muestra', `Le tocaron ${x.pz} piezas en ${x.m} manos`);
    if (x.m >= 7 && !x.pz) add(82, 'La muestra lo odia', `Ni una pieza en ${x.m} manos`);
    if (x.ew >= 3) add(58 + 6 * x.ew, 'Rey del envido', `Ganó ${x.ew} envidos queridos`);
    if (x.me >= 34) add(70 + (x.me - 34) * 5, 'Cantó y calló a todos', `Ganó un envido cantando ${x.me}`);
    if (x.pd >= 3) add(56 + 7 * x.pd, 'Empardador', `Empardó ${x.pd} vueltas`);
    if (x.mz >= 3) add(60 + 6 * x.mz, 'Vive en el mazo', `Se fue al mazo ${x.mz} veces`);
    if (x.tg >= 3) add(60 + 6 * x.tg, 'Mano de hierro', `Definió ${x.tg} trucos queridos`);
    if (x.ult >= 4) add(58 + 4 * x.ult, 'Pecho frío', `Ganó la tercera ${x.ult} veces`);
    if (s.racha[2 + team(p)] >= 5) add(56 + 5 * s.racha[2 + team(p)], 'En racha', `Ganó ${s.racha[2 + team(p)]} manos seguidas`);
    if (x.m >= 6 && x.bz / x.m > 1.3 * 2 / s.n) add(62, 'Barrendero', `Ganó ${x.bz} vueltas`);
    if (c[p] >= 10) add(64, 'Bocón', `Tocó o gritó ${c[p]} veces`);
    if (x.m >= 6 && c[p] && x.nq === 0) add(70, 'Nunca se achica', 'No dijo "no quiero" en toda la partida');
    if (x.viv >= 2) add(74 + 6 * x.viv, 'Más vivo que el hambre', `Corrió ${x.viv} veces a quien tenía mejores cartas`);
    if (x.per) add(96 + 6 * x.per, 'Soltó los perros', x.per === 1 ? 'Echó los perros y ganó la mano' : `Echó los perros y ganó ${x.per} manos`);
    if (x.solo) add(84 + 8 * x.solo, 'Lobo solitario', x.solo === 1 ? 'Ganó una mano después de quedarse solo' : `Ganó ${x.solo} manos después de quedarse solo`);
    add(2, g ? 'Mano prolija' : 'Buen perdedor', `Jugó ${x.m} ${x.m === 1 ? 'mano' : 'manos'}`);
    return r;
  });
  // Un poco de azar fijo por partida para que varíen, y sin repetir título entre jugadores.
  const h = t => { let n = s.game * 7919 + s.handNo * 31; for (const ch of t) n = (n * 33 + ch.charCodeAt(0)) % 9973; return n % 16; };
  const all = c0.flatMap((r, p) => r.map(y => ({ ...y, p, w: y.w > 2 ? y.w + h(y.t) : y.w }))).sort((a, b) => b.w - a.w), out = c0.map(() => []), usado = new Set();
  for (const y of all) if (out[y.p].length < 2 && !usado.has(y.t) && y.w > 2) { usado.add(y.t); out[y.p].push({ t: y.t, d: y.d }); }
  for (const y of all) if (y.w <= 2 && !out[y.p].length) out[y.p].push({ t: y.t, d: y.d });
  return out;
}

export function apply(s, p, act) {
  return legal(s, p).includes(act) ? auto(step(s, p, act)) : null;
}
// Pasa el turno al siguiente que falta tirar; si ya tiraron todos los que siguen, se define la baza.
function seguir(s, p) {
  const t = s.tricks[s.tricks.length - 1], q = order(s, (p + 1) % s.n).find(z => activo(s, z) && !t.cards[z]);
  if (q !== undefined) { s.turn = q; if (t.cards.every(c => !c)) t.lead = q; return s; }
  const r = t.cards.map(x => (x ? rank(x, s.muestra) : -1)), max = Math.max(...r), top = order(s, t.lead).filter(q => r[q] === max);
  t.win = top.some(q => team(q) !== team(top[0])) ? 'x' : team(top[0]);
  t.top = t.win === 'x' ? null : top[0];
  if (t.top !== null) { s.st[t.top].bz++; if (r.some((x, q) => team(q) !== team(t.top) && x >= 15)) s.st[t.top].caza++; if (s.tricks.length === 3) s.st[t.top].ult++; } else for (const q of order(s)) if (r[q] === max) s.st[q].pd++;
  s.env.closed = true;
  const w = handWinner(s.tricks.map(x => x.win), team(s.mano));
  if (w !== null) endHand(s, w, 'cartas');
  else { s.turn = order(s, t.win === 'x' ? s.mano : top[0]).find(q => activo(s, q)); s.tricks.push(nuevaBaza(s, s.turn)); } // después de una parda sale el mano; si no, quien ganó la baza
  return s;
}
function step(s0, p, act) {
  let s = structuredClone(s0), mi = team(p), o = 1 - mi;
  s.v++;
  if (act === 'perros') { s.pn = p; say(s, p, 'perros'); return s; }
  if (act === 'levantar') { s.baja = true; return s; }
  if (!act.startsWith('carta') && !PERROS[act]) anotar(s, p, act);
  if (act.startsWith('carta:')) {
    const c = act.slice(6), t = s.tricks[s.tricks.length - 1];
    t.cards[p] = c; say(s, p, 'carta', { c, r: rank(c, s.muestra) });
    return seguir(s, p);
  }
  if (s.per?.paso === 'tanto') return contestarPerros(s, p, act);
  if (act === 'mazo') {
    if (s.n === 4 && p !== pie(s, mi)) { // si no es el pie se va solo y el compañero sigue
      s.fuera ??= [false, false, false, false]; s.fuera[p] = true; say(s, p, 'mazo', { solo: 1 });
      return s.env.pend || s.truco.pend ? s : seguir(s, p);
    }
    say(s, p, 'mazo');
    if (s.env.pend) { const n = envStake(s)[1]; s.env.pend = false; s.env.closed = true; points(s, o, n, 'envido'); }
    // Si el otro equipo tiene flor y todavía no le había tocado hablar, la canta igual: son 3 por la flor, más la mano, y el envido no corre.
    const f = order(s, p).find(q => team(q) === o && mustFlor(s, q)); if (f !== undefined) { s = step(s, f, 'flor'); if (s.phase !== 'play') return s; }
    // Irse de entrada, con el envido todavía por cantar y sin que nadie haya tirado ni gritado, es no querer el envido y no querer el truco: 1 y 1.
    if (!s.env.closed && !s.truco.pend && s.tricks.length === 1 && s.tricks[0].cards.every(c => !c)) { s.env.closed = true; points(s, o, 1, 'envido'); }
    s.truco.pend = null;
    endHand(s, o, 'mazo');
    return s;
  }
  // --- Flor ---
  if (act === 'flor') {
    s.env.closed = true; s.env.pend = false; s.env.calls = [];
    const f = s.flor.pend;
    for (const q of order(s, p)) if (team(q) === mi && hasFlor(s.hands[q], s.muestra) && (!s.flor.sung[q] || (f && q === p))) { if (!s.flor.sung[q] && q !== p) s.st[q].fl++; s.flor.sung[q] = true; say(s, q, 'flor', f ? { m: 1 } : {}); }
    // "La mía es flor" tiene que ser de los dos lados: la primera vez le devuelve la palabra al otro, que la acepta o la sube. Recién con la segunda no se dice nada más hasta el final de la mano.
    if (f?.mia) { s.flor.pend = null; s.flor.fin = true; }
    else if (f) s.flor.pend = { by: p, call: 'flor', prev: 3, mia: 1 };
    else if (conFlor(s, o).length) s.flor.pend = { by: p, call: 'flor', prev: 3 };
    else { const q = conFlor(s, mi); s.flor.res = { win: mi, show: q }; points(s, mi, 3 * q.length, 'flor'); }
    return s;
  }
  if (act === 'cfe' || act === 'cf' || act === 'cfr') {
    for (const q of conFlor(s, mi)) if (!s.flor.sung[q]) { s.flor.sung[q] = true; if (q !== p) s.st[q].fl++; }
    s.flor.pend = { by: p, call: act, prev: FLOR_VAL[s.flor.pend.call] };
    say(s, p, act);
    return s;
  }
  if (s.flor.pend) { // quiero / no quiero sobre la flor
    const f = s.flor.pend;
    say(s, p, act === 'quiero' ? 'florquiero' : 'achico');
    if (act === 'quiero') settleFlor(s, f.call === 'cfr' ? 'todo' : FLOR_VAL[f.call]);
    else { s.flor.pend = null; const t = team(f.by), q = conFlor(s, t); s.flor.res = { win: t, show: [f.by] }; points(s, t, f.prev === 3 ? 3 * q.length : f.prev, 'flor'); }
    return s;
  }
  // --- Envido ---
  if (act === 'envido' || act === 'real' || act === 'falta') {
    s.env.calls.push(act); s.env.by = p; s.env.pend = true;
    say(s, p, act, { rev: s.env.calls.length > 1 });
    return s;
  }
  if (s.env.pend) {
    say(s, p, act);
    if (act === 'quiero') settleEnv(s);
    else { const n = envStake(s)[1]; s.env.pend = false; s.env.closed = true; points(s, team(s.env.by), n, 'envido'); }
    return s;
  }
  // --- Truco ---
  if (act === 'quiero') {
    say(s, p, 'quiero'); s.truco.val = s.truco.pend; s.truco.pend = null; s.env.closed = true;
    return s;
  }
  if (act === 'noquiero') {
    say(s, p, 'noquiero'); s.truco.pend = null; endHand(s, o, 'noquiero');
    return s;
  }
  if (s.truco.pend) { s.truco.val = s.truco.pend; s.env.closed = true; } // retrucar es querer y subir
  s.truco.pend = s.truco.val + 1; s.truco.by = p;
  say(s, p, act);
  return s;
}

// Perros: contraflor al resto, falta envido y truco, todo junto y sin mirar. El rival ve sus cartas, dice si está en ley (tiene flor) o a punto (no tiene)
// y contesta el tanto y el truco de una sola vez. Recién ahí el que los echó mira las suyas y se cobra en orden: flor o falta envido, y después el truco.
// Con flor en los dos equipos vale la contraflor al resto; con flor en uno solo, la cobra ese; sin flor, vale la falta envido.
function contestarPerros(s, p, act) {
  const mi = team(p), o = 1 - mi, rf = conFlor(s, mi), cf = conFlor(s, o), [q, t2] = PERROS[act], st = s.st[p], el = cf[0] ?? s.per.by;
  s.env.closed = true; st.q += q + t2; st.nq += 2 - q - t2; s.per.paso = 'dicho';
  say(s, p, rf.length ? 'enley' : 'apunto', { r: act }); say(s, el, cf.length ? 'enley' : 'apunto');
  for (const z of [...rf, ...cf]) { s.flor.sung[z] = true; s.st[z].fl++; }
  const una = f => { const t = team(f[0]); for (const z of f) say(s, z, 'flor'); s.flor.res = { win: t, show: f }; points(s, t, 3 * f.length, 'flor'); };
  if (rf.length && cf.length) { if (q) settleFlor(s, 'todo'); else una(cf); }
  else if (rf.length || cf.length) una(rf.length ? rf : cf);
  else { s.env.calls = ['falta']; s.env.by = s.per.by; if (q) settleEnv(s); else points(s, o, 1, 'envido'); }
  if (s.phase !== 'play') return s;
  s.truco.by = s.per.by;
  if (t2) s.truco.val = 2; else endHand(s, o, 'noquiero');
  return s;
}
// El equipo que echó los perros no ve sus cartas hasta que le contestan.
const ciego = (s, p) => s.phase === 'play' && s.per?.paso === 'tanto' && team(s.per.by) === team(p);

// Lo único que ve cada jugador. Las cartas del rival nunca salen de acá, salvo las que se muestran al final.
export function view(s, p) {
  const done = s.phase !== 'play', shown = {};
  if (done) for (const r of [s.env.res, s.flor.res]) if (r) for (const w of r.show) if (w !== p) shown[w] = s.hands[w];
  const w = word(s);
  let ask = null;
  if (canAnswer(s, p)) {
    if (s.per?.paso === 'tanto') { const f = conFlor(s, team(p)).length; ask = { k: 'perros', flor: f > 0, yes: f ? 'todo' : falta(s), no: f ? 3 : 1, mias: 3 * f }; }
    else if (s.flor.pend) {
      const f = s.flor.pend;
      ask = { k: f.call, yes: f.call === 'cfr' ? 'todo' : FLOR_VAL[f.call], no: f.prev, ...(f.mia ? { mia: 1 } : {}) }; // mia: el otro ya dijo la mía es flor
    } else if (s.env.pend) { const [y, n] = envStake(s); ask = { k: s.env.calls[s.env.calls.length - 1], yes: y, no: n }; }
    else if (s.truco.pend) ask = { k: TRUCO_NAME[s.truco.pend], yes: s.truco.pend, no: s.truco.val };
  }
  const flor = s.cfg.flor && hasFlor(s.hands[p], s.muestra), cg = ciego(s, p);
  const v = {
    v: s.v, me: p, game: s.game, cfg: s.cfg, handNo: s.handNo, phase: s.phase, score: s.score, mano: s.mano, muestra: s.muestra,
    hand: inHand(s, p), all: s.hands[p], mate: s.n === 4 && !done ? inHand(s, (p + 2) % 4) : null, n: s.n, bots: s.bots, cnt: s.hands.map((_, q) => inHand(s, q).length), tricks: s.tricks, word: w, turn: s.turn,
    legal: legal(s, p).filter(a => a !== 'levantar'), ask, // “levantar” viaja en pq: una pestaña vieja no conoce esa jugada
    truco: s.truco.val, trucoBy: s.truco.by, ev: s.ev.slice(-20), end: s.end, winner: s.winner,
    pts: flor ? florPts(s.hands[p], s.muestra) : envidoPts(s.hands[p], s.muestra), flor,
    shown, warn: s.warn, sung: s.flor.sung, sum: s.phase === 'over' ? { premios: premios(s), lie: s.lie, st: s.st.map(x => [x.env + x.tr, x.envM + x.trM, x.ew, x.me, x.fl, x.viv || 0, x.per || 0, x.pz, x.m]) } : null,
    fuera: s.fuera || [], pie: s.n === 4 && pie(s, team(p)) === p, per: s.per ? { by: s.per.by, paso: s.per.paso } : null, pn: s.pn ?? null, pq: sigue(s), baja: !!s.baja, florFin: !!s.flor.fin, ciego: cg,
  };
  return cg ? { ...v, hand: v.hand.map(() => null), all: [], mate: v.mate && v.mate.map(() => null), pts: null, flor: false } : v;
}

// Lo que ve quien solo mira: la mesa, sin cartas en mano ni puntos de nadie.
export function mirar(s) {
  const v = view(s, 0), sh = {};
  if (s.phase !== 'play') for (const r of [s.env.res, s.flor.res]) if (r) for (const w of r.show) sh[w] = s.hands[w];
  return { ...v, mira: true, hand: Array(v.cnt[0]).fill(null), all: [], mate: null, legal: [], ask: null, pts: 0, flor: false, ciego: false, shown: sh };
}
