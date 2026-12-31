// Puerta de entrada de datos. Nada de lo que escribió otro jugador, de lo que baja de la nube o de lo que quedó guardado en el navegador
// llega al resto del juego sin pasar por acá. Se acepta solo lo conocido (cartas, personajes, cantos, premios, números en rango);
// los únicos textos libres son nombres, chat y frases, que se recortan y siempre se muestran como texto.
import { DECK } from './engine.js';
import { PJS } from './pjs.js';
import { PREMIOS } from './top.js';
import { MESAS, MAZOS, LUGARES, BORDADOS } from './gustos.js';

const tiene = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), CARTAS = new Set(DECK), MODO = ['1g', '1b', '2g', '2b'], NIVEL = ['tranqui', 'pillo', 'zorro'], PUNTOS = [20, 30, 40], TIEMPO = [0, 15, 30, 60], QUIEN = ['atras', 'siempre', 'no'], FALTA = ['buenas', 'todo'];
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x), ent = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, num = (x, tope = 1e9) => (Number.isFinite(x) ? Math.max(0, Math.min(tope, x)) : 0), elige = (l, x, d) => (l.includes(x) ? x : d);
export const esCarta = c => CARTAS.has(c);
export const personaje = (k, d = 'zorro') => (PJS.includes(k) ? k : d);
// Sin caracteres de control ni de los que dan vuelta el texto.
// Se sacan los caracteres que no se ven: con ellos un nombre parece igual a otro, o vacío. El que une emojis queda solo si hay alguno. Y los acentos que se apilan, hasta dos.
const NOVEN = /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b\u200c\u200e\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0\ufff0-\uffff]|[\u{e0000}-\u{e0fff}]/gu;
export const texto = (t, n) => { if (typeof t !== 'string') return ''; let x = t.slice(0, 4 * n + 200).replace(NOVEN, '').replace(/(\p{M}{2})\p{M}+/gu, '$1'); if (!/\p{Extended_Pictographic}/u.test(x)) x = x.replace(/[\u200d\ufe00-\ufe0f]/g, ''); return x.slice(0, n).replace(/[\ud800-\udbff]$/, ''); };
export const codigo = c => (typeof c === 'string' && /^[a-z0-9]{4,12}$/.test(c) ? c : null);
export const id = i => (typeof i === 'string' && /^[a-z0-9]{8}$/.test(i) ? i : null);
// El cartel de un bar, en cinco letras: forma, dibujo, los dos colores y cómo se pinta el fondo (src/cartel.js).
export const cartel = e => (typeof e === 'string' && /^[a-f][a-x][a-l][a-l][a-f]$/.test(e) ? e : null);
export const llave = k => (typeof k === 'string' && /^[a-z0-9]{20}$/.test(k) ? k : null);
const leer = (s, max) => { if (typeof s !== 'string' || s.length > max) return null; try { return JSON.parse(s); } catch { return null; } };
const mal = q => { throw Error('dato raro: ' + q); }, pide = (ok, q) => { if (!ok) mal(q); };
const prueba = f => { try { return f(); } catch (e) { console.warn(e.message); return null; } };

export function perfil(s) {
  const x = leer(s, 400); if (!obj(x)) return null;
  return { k: personaje(x.k), n: texto(x.n, 14), r: ent(x.r, 0, 1e6) ? x.r : 0, m: tiene(MAZOS, x.m) ? x.m : 'azul', c: tiene(MESAS, x.c) ? x.c : 'verde', ...(id(x.i) ? { i: x.i } : {}) };
}
function salita(x) {
  pide(obj(x) && MODO.includes(x.modo) && Array.isArray(x.seats) && x.seats.length <= 4, 'sala');
  const seats = x.seats.map(z => { if (z === null) return null; pide(obj(z), 'asiento'); if (ent(z.s, 0, 3)) return { s: z.s }; pide(PJS.includes(z.b), 'bot'); return { b: z.b }; });
  return { target: elige(PUNTOS, x.target, 40), flor: x.flor !== false, time: elige(TIEMPO, x.time, 30), perros: elige(QUIEN, x.perros, 'atras'), falta: elige(FALTA, x.falta, 'buenas'), modo: x.modo, nivel: elige(NIVEL, x.nivel, 'pillo'), ...(NIVEL.includes(x.lv) ? { lv: x.lv } : {}), k: ent(x.k, 1, 1e6) ? x.k : 1, ...(x.go ? { go: true } : {}), ...(ent(x.g, 1, 1e6) ? { g: x.g } : {}), ...(x.bar === 1 ? { bar: 1 } : {}), ...(x.azar === 1 ? { azar: 1, otra: (Array.isArray(x.otra) ? x.otra : []).filter(z => ent(z, 0, 3)).slice(0, 4) } : {}), seats }; // bar: se armó desde un bar y no suma luces · g: número de la última partida, así la próxima en la misma sala no repite el suyo en el historial
}
export const sala = s => prueba(() => salita(leer(s, 2000)));
export function opciones(x) { x = obj(x) ? x : {}; return { target: elige(PUNTOS, x.target, 40), flor: x.flor !== false, perros: elige(QUIEN, x.perros, 'atras'), falta: elige(FALTA, x.falta, 'buenas'), time: elige(TIEMPO, x.time, 30), modo: elige(MODO, x.modo, '1g'), nivel: elige(NIVEL, x.nivel, 'pillo') }; }
export function ajustes(x) {
  x = obj(x) ? x : {}; const o = {}; for (const k of ['anim', 'musica', 'efectos', 'vibrar', 'reacciones', 'labia', 'dichos']) if (typeof x[k] === 'boolean') o[k] = x[k];
  if (Number.isFinite(x.volumen)) o.volumen = num(x.volumen, 100); if (['auto', 'celu', 'pc'].includes(x.vista)) o.vista = x.vista;
  if (x.lugar === 'rambla') x = { ...x, lugar: 'faro' }; // los lugares de antes de la 4.8.1 ya no están: la Rambla pasa al Faro, y los demás al de siempre
  for (const [k, l] of [['mesa', MESAS], ['mazo', MAZOS], ['lugar', LUGARES], ['bordado', BORDADOS]]) if (tiene(l, x[k])) o[k] = x[k];
  return o;
}
export function chat(s) { const x = leer(s, 1500); return obj(x) && ent(x.p, 0, 3) && typeof x.t === 'string' ? { p: x.p, t: texto(x.t, 200) } : null; }
export function accion(s) { const x = leer(s, 120); if (!obj(x)) return {}; if (typeof x.s === 'string') return { s: x.s.slice(0, 8) }; if ([1, 2, 3].includes(x.l)) return { l: x.l }; return typeof x.a === 'string' && Number.isInteger(x.v) ? { a: x.a.slice(0, 12), v: x.v } : {}; }
export const reaccion = s => { const m = /^([0-4]):\d{1,16}$/.exec(typeof s === 'string' ? s : ''); return m ? +m[1] : null; };

// ---------- La mesa ----------
// Primero se recorre todo: solo números, sí o no, y palabras de esta lista. Después se mira que cada parte tenga la forma que el juego espera.
const CANTOS = ['envido', 'real', 'falta', 'truco', 'retruco', 'vale4', 'flor', 'cfe', 'cf', 'cfr'], ACTOS = [...CANTOS, 'quiero', 'noquiero', 'mazo', 'perros', 'levantar', 'pqq', 'pqp', 'ppq', 'ppp'];
const EVENTOS = ['carta', 'pts', 'tanto', 'tarde', 'dice', 'emo', 'enley', 'apunto', 'florquiero', 'achico', ...ACTOS];
const PALABRAS = new Set([...DECK, ...DECK.map(c => 'carta:' + c), ...EVENTOS, ...QUIEN, 'x', 'todo', 'play', 'end', 'over', 'cartas', 'tiempo', 'mano', 'dicho', 'flor2']);
function recorre(x, hondo = 0) {
  if (x === null || typeof x === 'boolean') return; if (typeof x === 'number') return pide(Number.isFinite(x) && Math.abs(x) < 1e13, 'número');
  if (typeof x === 'string') return pide(PALABRAS.has(x), 'texto');
  pide(hondo < 7, 'hondo'); const l = Array.isArray(x) ? x : Object.entries(x).map(([k, v]) => { pide(/^[A-Za-z0-9]{1,10}$/.test(k) && k !== 'prototype', 'nombre'); return v; });
  pide(l.length <= 60, 'largo'); for (const v of l) recorre(v, hondo + 1);
}
const cartas = (l, max, vacia) => Array.isArray(l) && l.length <= max && l.every(c => esCarta(c) || (vacia && c === null));
function eventos(l, n, tope = 20) {
  pide(Array.isArray(l) && l.length <= tope, 'avisos'); return l.map(e => { pide(obj(e) && ent(e.id, 0, 1e9) && EVENTOS.includes(e.k) && ent(e.p, 0, n - 1), 'aviso'); const y = { ...e }, { t, ...z } = e; recorre(z);
    if (e.k === 'dice') y.t = texto(e.t, 60); else pide(!('t' in e), 'aviso'); if (e.k === 'carta') pide(esCarta(e.c), 'carta'); if (e.k === 'emo') pide(ent(e.n, 0, 4), 'gesto'); if (e.k === 'pts') pide(ent(e.p, 0, 1) && ent(e.n, 0, 40), 'puntos'); if (e.k === 'tanto') pide(e.n === null || ent(e.n, 0, 60), 'tanto'); return y; });
}
const bazas = (l, n) => pide(Array.isArray(l) && l.length >= 1 && l.length <= 3 && l.every(t => obj(t) && cartas(t.cards, n, true) && t.cards.length === n && [null, 0, 1, 'x'].includes(t.win) && (t.top === null || t.top === undefined || ent(t.top, 0, n - 1)) && (t.lead === undefined || ent(t.lead, 0, n - 1))), 'bazas');
const mentira = (z, n) => pide(z === null || z === undefined || (obj(z) && ent(z.p, 0, n - 1) && (z.q === undefined || ent(z.q, 0, n - 1)) && CANTOS.includes(z.k) && ent(z.gain, 0, 40) && ent(z.n, 0, 1e6) && esCarta(z.muestra) && Array.isArray(z.hands) && z.hands.length === n && z.hands.every(h => cartas(h, 3)) && (z.pts === null || z.pts === undefined || (Array.isArray(z.pts) && z.pts.length === n && z.pts.every(p => ent(p, 0, 60))))), 'mentira');
const reglas = (c, n) => pide(obj(c) && PUNTOS.includes(c.target) && typeof c.flor === 'boolean' && (c.time === undefined || TIEMPO.includes(c.time)) && (c.n === undefined || c.n === n), 'reglas');
const marca = (l, tope) => pide(Array.isArray(l) && l.length === 2 && l.every(p => ent(p, 0, tope)), 'tanteador');

// Lo que ve un jugador o un mirón.
export const vista = s => prueba(() => {
  const x = leer(s, 20000); pide(obj(x), 'mesa'); const n = x.n; pide(n === 2 || n === 4, 'jugadores');
  const v = { ...x, ev: eventos(x.ev, n), sum: null }, pr = x.sum, q = i => ent(i, 0, n - 1); recorre({ ...v, ev: null });
  reglas(v.cfg, n); marca(v.score, v.cfg.target); bazas(v.tricks, n); pide(['play', 'end', 'over'].includes(v.phase) && ent(v.v, 0, 1e9) && ent(v.game, 0, 1e6) && ent(v.handNo, 0, 1e6), 'momento');
  pide(q(v.me) && q(v.mano) && q(v.turn) && (v.word === null || q(v.word)) && esCarta(v.muestra), 'lugares');
  pide(cartas(v.hand, 3, true) && cartas(v.all, 3) && (v.mate === null || cartas(v.mate, 3, true)), 'mano'); pide(Array.isArray(v.cnt) && v.cnt.length === n && v.cnt.every(c => ent(c, 0, 3)), 'cuántas');
  pide(Array.isArray(v.legal) && v.legal.every(a => ACTOS.includes(a) || a.startsWith?.('carta:')), 'jugadas'); pide(obj(v.shown) && Object.entries(v.shown).every(([k, h]) => /^[0-3]$/.test(k) && cartas(h, 3)), 'mostradas');
  pide(v.ask === null || (obj(v.ask) && [...CANTOS, 'perros'].includes(v.ask.k) && (v.ask.yes === 'todo' || ent(v.ask.yes, 0, 60)) && ent(v.ask.no, 0, 60)), 'pregunta'); pide(v.pts === null || ent(v.pts, 0, 60), 'puntos'); pide(ent(v.truco, 1, 4), 'truco');
  pide(v.end === null || (obj(v.end) && ent(v.end.win, 0, 1)), 'final'); pide(v.phase !== 'end' || v.end, 'final'); pide(v.phase !== 'over' || ent(v.winner, 0, 1), 'ganador'); pide(v.left === null || v.left === undefined || (v.left >= 0 && v.left <= 120), 'reloj'); pide(((v.pn ?? null) === null || q(v.pn)) && ((v.pq ?? null) === null || q(v.pq)), 'perros');
  if (v.phase === 'over') {
    pide(obj(pr) && Array.isArray(pr.premios) && pr.premios.length === n, 'premios'); mentira(pr.lie, n); recorre(pr.lie ?? null);
    v.sum = { premios: pr.premios.map(l => { pide(Array.isArray(l) && l.length <= 3, 'premios'); return l.filter(p => obj(p) && tiene(PREMIOS, p.t)).map(p => ({ t: p.t, d: texto(p.d, 120) })); }), lie: pr.lie ?? null, st: Array.isArray(pr.st) ? pr.st.slice(0, 4).map(numeros) : [] };
  }
  return v;
});
const numeros = l => (Array.isArray(l) ? l.slice(0, 12).map(z => num(z, 1e6)) : []);
// La partida guardada de quien creó la sala. Tolera las de versiones anteriores, a las que les faltan partes.
export const guardada = s => { const x = leer(s, 30000); if (!obj(x)) return { L: null, state: null };
  const L = prueba(() => (x.L ? salita(x.L) : null)), state = x.state ? prueba(() => {
    const e = x.state; pide(obj(e), 'partida'); const n = e.n === 4 ? 4 : 2, y = { ...e, ev: eventos(e.ev || [], n, 400) }; recorre({ ...y, ev: null }); reglas(y.cfg, y.n); marca(y.score, y.cfg.target); bazas(y.tricks, n); mentira(y.lie, n);
    pide(Array.isArray(y.hands) && y.hands.length === n && y.hands.every(h => cartas(h, 3) && h.length === 3) && esCarta(y.muestra) && ['play', 'end', 'over'].includes(y.phase) && ent(y.mano, 0, n - 1) && ent(y.turn, 0, n - 1) && Array.isArray(y.st) && y.st.length === n && y.st.every(obj) && Array.isArray(y.warn) && obj(y.truco) && obj(y.env) && obj(y.flor), 'partida'); return y; }) : null;
  return { L, state, ...(obj(x.cfg) ? { cfg: opciones(x.cfg) } : {}) }; };

// ---------- Historial ----------
// Nadie pierde nada: se corrige solo el campo que está mal y la partida, el premio y los totales se quedan.
const otro = a => (Array.isArray(a) && typeof a[0] === 'string' && /^(x[0-3]|[a-z0-9]{8})$/.test(a[0]) ? [a[0], texto(a[1], 14) || 'Sin nombre', personaje(a[2])] : null);
const titulo = t => typeof t === 'string' && (tiene(PREMIOS, t) || /^[\p{L}\p{N} ,.'¿?¡!-]{1,40}$/u.test(t)) && t !== '__proto__'; // también los de versiones viejas, que siguen contando
const premios = l => (Array.isArray(l) ? l.filter(titulo) : []);
const huella = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
function partida(p, piso) { // piso: hasta dónde llega lo ya sumado; una fecha rota queda justo después, así la partida se sigue contando
  if (!obj(p)) return null; const i = typeof p.i === 'string' && /^[\w.-]{1,40}$/.test(p.i) ? p.i : 'r.' + huella(JSON.stringify(p)); // sin un nombre válido se le arma uno, siempre el mismo
  const r = (Array.isArray(p.r) ? p.r : []).map(otro).filter(Boolean).slice(0, 2);
  return { i, t: Number.isFinite(p.t) && p.t > 0 && p.t < 1e13 ? p.t : piso + 1, o: elige(MODO, p.o, '1g'), g: p.g ? 1 : 0, a: num(p.a, 40), b: num(p.b, 40), r, c: otro(p.c), ...(Array.isArray(p.st) ? { st: numeros(p.st) } : {}), pm: premios(p.pm), ...(NIVEL.includes(p.lv) ? { lv: p.lv } : {}), ...(p.bar === 1 ? { bar: 1 } : {}), ...(p.inv === 1 ? { inv: 1 } : {}), ...(p.max === 1 ? { max: 1 } : {}), ...([1, 2, 3].includes(p.nl) ? { nl: p.nl } : {}) };
}
function sumado(v) {
  if (!obj(v)) return undefined; const o = {}; for (const k of ['h', 't', 'g', 'hum', 'ht', 'rec', 'va']) o[k] = num(v[k], k === 'h' ? 1e13 : 1e6); o.s = numeros(v.s); o.pm = {}; for (const t in obj(v.pm) ? v.pm : {}) if (titulo(t)) o.pm[t] = num(v.pm[t], 1e6); if (Number.isFinite(v.x) && Math.round(v.x)) o.x = Math.max(-1e6, Math.min(1e6, Math.round(v.x))); if (Number.isInteger(v.p) && v.p >= 2000 && v.p <= 4039 && v.p % 100 < Math.floor(v.p / 100)) o.p = v.p; return o;
}
// Orden fijo de campos, así comparar dos copias alcanza para saber si había algo que limpiar.
export function historial(x) {
  if (!obj(x)) return null; const v = sumado(x.v), l = obj(x.lie) ? { s: num(x.lie.s, 1e4), t: texto(x.lie.t, 160), a: texto(x.lie.a, 20) } : null;
  return { ...(id(x.i) ? { i: x.i } : {}), ...(v ? { v } : {}), m: (Array.isArray(x.m) ? x.m : []).map(p => partida(p, v?.h || 0)).filter(Boolean), lie: l, ...(typeof x.n === 'string' ? { n: texto(x.n, 14) } : {}), ...('k' in x ? { k: PJS.includes(x.k) ? x.k : null } : {}) };
}
export const nube = s => historial(leer(s, 1e6));
