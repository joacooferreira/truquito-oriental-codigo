// La cabeza del Zorro viejo. No mira cartas ajenas: junta lo que vio cualquiera en la mesa (quién cantó, quién se calló, qué puntos se dijeron, qué se tiró),
// repasa todas las manos que el otro puede tener, y elige lo que más lo acerca a ganar la partida, no la mano.
// Antes de mentir se pone en el lugar del otro: si el otro, con lo que tiene y lo que ve, ya sabe que gana, no hay mentira que valga.
import { DECK, rank, envidoPts, florPts, hasFlor, pieza, team, envStake, view } from './engine.js';
import { gana, gana4 } from './final.js';
const rnd = Math.random, sig = x => 1 / (1 + Math.exp(-x)), tope = (x, a, b) => Math.max(a, Math.min(b, x));
// Chance de ganar la partida según lo que le falta a cada uno. Cerca del final cambia todo: con el otro a un punto, achicarse es perder.
const llega = (a, b) => (a <= 0 ? 1 : b <= 0 ? 0 : sig(1.02 * (b - a) / Math.sqrt(a + b)));
// Ajustado jugando miles de partidas. q2, q3 y q4: con cuánta chance quiere una persona el truco, el retruco y el vale cuatro; sq: cuánto varía de una a otra.
export const AJ = { q2: .36, q3: .43, q4: .5, sq: .075, cT: 10, zE: 25.8, zR: 27.8, zF: 30.2, mT: .008, mE: .003, esc: .15, br: .12, ca: .45, op: .008, nb: .3, ch: .4, pi: .5, p4: .72 };

function historia(s, v) { // qué mostró cada uno en esta mano
  const n = s.n, d = Array.from({ length: n }, () => ({ pts: null, menos: null, env: null, quisoE: false, noE: false, tr: [], quisoT: [], calla: false, sinFlor: false, flor: false, cf: 0, ya: 0 })), max = { q: null, n: -1 }; let abierto = null;
  for (let q = 0; q < n; q++) d[q].flor = !!s.flor.sung[q];
  const cuando = p => { let min = 9; for (let q = 0; q < n; q++) if (q !== p && !s.fuera?.[q]) min = Math.min(min, d[q].ya); return d[p].ya - (d[p].ya > min ? 1 : 0); }; // desde qué carta contaba al hablar: la que está en la mesa sin definir también pesa
  for (const e of s.ev) { const x = d[e.p]; if (!x) continue;
    if (e.k === 'carta') x.ya++;
    else if (e.k === 'envido' || e.k === 'real' || e.k === 'falta') { x.env = e.k; abierto = 'e'; }
    else if (e.k === 'truco' || e.k === 'retruco' || e.k === 'vale4') { x.tr.push(cuando(e.p)); abierto = 't'; }
    else if (e.k === 'cfe' || e.k === 'cf' || e.k === 'cfr') x.cf = { cfe: 1, cf: 2, cfr: 3 }[e.k];
    else if (e.k === 'quiero') { if (abierto === 'e') x.quisoE = true; else x.quisoT.push(cuando(e.p)); abierto = null; }
    else if (e.k === 'noquiero') { if (abierto === 'e') x.noE = true; abierto = null; }
    else if (e.k === 'tanto' && !e.f) { if (e.n === null) x.menos = max; else { x.pts = e.n; if (e.n > max.n) { max.n = e.n; max.q = e.p; } } }
  }
  const alguien = s.ev.some(e => ['envido', 'real', 'falta', 'flor'].includes(e.k)), perros = !!s.per;
  for (let q = 0; q < n; q++) { const tiro = s.tricks[0].cards[q]; if (!d[q].flor && s.cfg.flor && (tiro || d[q].env || d[q].tr.length || d[q].quisoT.length)) d[q].sinFlor = true; if (tiro && !alguien && !perros) d[q].calla = true; if (perros && q % 2 === s.per.by % 2) d[q].tr = []; } // los perros se echan sin mirar
  return d;
}
const jugadas = (s, q) => s.tricks.map(t => t.cards[q]).filter(Boolean);
// Cuánto cree que tiene para el truco quien ve esas cartas y cómo viene la mano para él.
function animo(rs, va) { let a = 0, b = 0; for (const r of rs) if (r > a) { b = a; a = r; } else if (r > b) b = r; return a + .16 * b + va; }
const viene = (s, q, hasta) => { let va = 0; const w = hasta > 0 ? s.tricks[0].win : null; if (w !== null && w !== 'x') va = w === team(q) ? 1.9 : -.8; return va; };

// Cada carta en números, para repasar miles de manos en un suspiro.
const PV = { 2: 30, 4: 29, 5: 28, 11: 27, 10: 27 };
function ficha(c, m) { const n = +c.slice(1); return { c, r: rank(c, m), p: PV[pieza(c, m)] || 0, f: n >= 10 ? 0 : n, s: c.charCodeAt(0) }; }
const envido3 = (a, b, c) => {
  let P = a.p, x = b, y = c; if (b.p > P) { P = b.p; x = a; y = c; } if (c.p > P) { P = c.p; x = a; y = b; }
  if (P) { const k = x.p ? x.p % 10 : x.f, l = y.p ? y.p % 10 : y.f; return P + (k > l ? k : l); }
  let z = a.f > b.f ? a.f : b.f; if (c.f > z) z = c.f; if (a.s === b.s && 20 + a.f + b.f > z) z = 20 + a.f + b.f; if (a.s === c.s && 20 + a.f + c.f > z) z = 20 + a.f + c.f; if (b.s === c.s && 20 + b.f + c.f > z) z = 20 + b.f + c.f; return z;
};
const flor3 = (a, b, c) => { const k = (a.p ? 1 : 0) + (b.p ? 1 : 0) + (c.p ? 1 : 0); return k >= 2 || (k === 1 ? (a.p ? b.s === c.s : b.p ? a.s === c.s : a.s === b.s) : a.s === b.s && b.s === c.s); };

// Todas las manos que puede tener un asiento, cada una con cuánto encaja con lo que ese asiento mostró. fr: cuánto miente (0, nunca).
function posibles(s, v, q, pool, x, fr) {
  const m = v.muestra, k = v.cnt[q], jug = jugadas(s, q).map(c => ficha(c, m)), L = pool.length, l = [], ult = s.tricks[s.tricks.length - 1], tres = jug.length + k === 3, luzQ = (q - s.mano + s.n) % s.n;
  // Qué se puede leer de las cartas que tiró: si pudo matar y no mató, lo más probable es que no pudiera; si mató con una grande, que no tuviera una más chica que alcanzara.
  const pases = []; if (s.n === 2) for (let t = 0, i = 0; t < s.tricks.length; t++) { const T = s.tricks[t], mia = T.cards[q], otra = T.cards[1 - q]; if (!mia) continue; i++; if (otra && T.lead !== q) pases.push([t, i, rank(mia, m), rank(otra, m)]); }
  const peso = (h) => {
    let w = 1, E = 0; const A = jug.concat(h);
    if (tres) {
      const f = flor3(A[0], A[1], A[2]); if (x.flor !== f && (x.flor || x.sinFlor)) return null;
      if (!x.flor) { E = envido3(A[0], A[1], A[2]);
        if (x.pts !== null) { if (E !== x.pts) return null; }
        else { if (x.menos !== null && (E > x.menos.n || (E === x.menos.n && luzQ < (x.menos.q - s.mano + s.n) % s.n))) return null;
          if (x.env) w *= fr.e + (1 - fr.e) * sig((E - (x.env === 'envido' ? 26 : x.env === 'real' ? 28 : 30)) * 1.1);
          if (x.quisoE) w *= sig((E - 25.5) * 1.1); if (x.noE) w *= 1 - .93 * sig((E - 26) * 1.1); if (x.calla && E >= 27) w *= AJ.ca; } }
    }
    const cuando = (ya, u, d, fl) => { const rs = []; for (let i = ya; i < A.length; i++) rs.push(A[i].r); return fl + (1 - fl) * sig((animo(rs, viene(s, q, ya)) - u) / d); }; // con lo que tenía en ese momento, incluida la que ya estaba en la mesa
    x.tr.forEach((ya, i) => { w *= cuando(ya, AJ.cT + i * .8, .9, fr.t * (i ? .5 : 1)); }); for (const ya of x.quisoT) w *= cuando(ya, 9.8, .9, .06);
    for (const [t, i, mia, otra] of pases) { let menor = false, mata = false; for (let j = i; j < A.length; j++) { if (A[j].r > otra) { mata = true; if (A[j].r < mia) menor = true; } } if (mia <= otra && mata) w *= t ? .12 : AJ.nb; else if (mia > otra && menor) w *= AJ.ch; }
    return w > 1e-5 ? { h, w, E } : null;
  };
  const pon = h => { const z = peso(h); if (z) l.push(z); };
  if (k === 0) pon([]); else if (k === 1) for (let a = 0; a < L; a++) pon([pool[a]]); else if (k === 2) for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++) pon([pool[a], pool[b]]);
  else for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++) for (let c = b + 1; c < L; c++) pon([pool[a], pool[b], pool[c]]);
  return l;
}
function sortear(l, N) { // N manos según su peso, repartidas parejo
  let T = 0; for (const x of l) T += x.w; const out = []; if (!l.length) return out; let u = rnd() * T / N, a = 0, i = 0;
  for (let k = 0; k < N; k++, u += T / N) { while (i < l.length - 1 && a + l[i].w < u) a += l[i++].w; out.push(l[i]); } return out;
}
const frecuencia = x => ({ e: tope(((x.env + .5) / (x.m + 2) - .24) * .55, .03, .45), t: tope(((x.tr + .5) / (x.m + 2) - .26) * .55, .03, .45) });
const SIN = { pts: null, menos: null, env: null, quisoE: false, noE: false, tr: [], quisoT: [], calla: false, sinFlor: false, flor: false, cf: 0, ya: 0 };
export function imaginar(s, v, N) {
  const n = s.n, me = v.me, ca = n === 4 ? (me + 2) % 4 : -1, d = historia(s, v), m = v.muestra, visto = new Set([...v.all, m]);
  for (const t of s.tricks) for (const c of t.cards) if (c) visto.add(c); if (v.mate) for (const c of v.mate) visto.add(c);
  const pool = DECK.filter(c => !visto.has(c)).map(c => ficha(c, m)), otros = []; for (let q = 0; q < n; q++) if (q !== me && q !== ca) otros.push(q);
  const de = q => { let l = posibles(s, v, q, pool, d[q], frecuencia(s.st[q])); if (!l.length) l = posibles(s, v, q, pool, { ...SIN, flor: d[q].flor }, { e: 1, t: 1 }); return l; }, out = [];
  const arma = (...hs) => { const h = [], E = []; h[me] = v.hand; if (ca >= 0) h[ca] = v.mate || []; otros.forEach((q, i) => { h[q] = hs[i].h.map(x => x.c); h[q].r = hs[i].h.map(x => x.r); E[q] = hs[i].E; }); return { h, w: 1, E }; };
  if (n === 2) for (const x of sortear(de(otros[0]), N)) out.push(arma(x));
  else { const a = de(otros[0]), b = de(otros[1]); for (let t = 0; out.length < N && t < 14; t++) { const A = sortear(a, N), B = sortear(b, N); for (let i = B.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [B[i], B[j]] = [B[j], B[i]]; } for (let i = 0; i < A.length && out.length < N; i++) { const S = A[i].h; if (!B[i].h.some(c => S.includes(c))) out.push(arma(A[i], B[i])); } } }
  return { l: out, d, otros, pool };
}
const media = (l, f) => { let a = 0; for (let i = 0; i < l.length; i++) a += f(l[i], i); return l.length ? a / l.length : 0; };
const W = w => (w === null || w === undefined ? 0 : w === 'x' ? 3 : 0), bits = n => (1 << n) - 1;

// Juega lo que queda de la mano sabiendo todas las cartas, desde el lado del equipo t. first: la carta que se prueba.
function resolver(s, v, simula) {
  const m = v.muestra, me = v.me, t = team(me), T = s.tricks, u = T[T.length - 1], R = v.hand.map(c => rank(c, m)), mesa = u.cards.map((c, q) => (c ? rank(c, m) : s.fuera?.[q] ? -1 : 0)), antes = T.slice(0, -1).map(x => x.win);
  if (s.n === 2) { const o = 1 - me, w = i => (antes[i] === undefined ? 0 : W(antes[i]) || (antes[i] === t ? 1 : 2)), w0 = w(0), w1 = w(1), mano = s.mano === me, turno = v.turn === me;
    return { exacto: true, con: (mia, otra, first) => { if (first) { const i = v.hand.indexOf(first), am = bits(3) & ~(1 << i) & bits(mia.length); return gana(mia, am, otra, bits(otra.length), mia[i], mesa[o], w0, w1, false, mano); } return gana(mia, bits(mia.length), otra, bits(otra.length), mesa[me], mesa[o], w0, w1, turno, mano); }, R };
  }
  if (antes.length || Math.max(...v.cnt) < 3 && v.cnt.reduce((a, b) => a + b) <= 8) return { exacto: true, mesa, juega: (hs, first) => { const M = mesa.slice(), H = hs.slice(); let p = v.turn; if (first) { H[me] = H[me].slice(); H[me].splice(v.hand.indexOf(first), 1); M[me] = rank(first, m); p = (me + 1) % 4; } return gana4(H, M, antes, u.lead, p, s.mano, t); }, R };
  return { exacto: false, R };
}

// Devuelve { a, duda, mentira } como los demás bots. simula(v, h, carta): juega lo que queda de la mano con criterio sencillo; solo se usa en la primera baza de a cuatro.
export function zorro(s, v, simula, N = 240, J = AJ) {
  if (s.n === 4) { J = { ...J, zE: J.zE + 1, zR: J.zR + .8, zF: J.zF + .8 }; N = Math.min(N, 200); } // de a cuatro hay dos que pueden tener
  const p = v.me, t = team(p), T = s.cfg.target, mio = T - s.score[t], suyo = T - s.score[1 - t], U = x => (x >= 0 ? llega(mio - x, suyo) : llega(mio, suyo + x)), U0 = U(0);
  const { l, otros, d, pool } = imaginar(s, v, N), L = v.legal, has = a => L.includes(a), m = v.muestra, ca = s.n === 4 ? (p + 2) % 4 : -1;
  // Cuánto se achican: con quien quiere todo no se miente, y al que se asusta se lo corre.
  const q = otros.reduce((a, x) => a + s.st[x].q, 0), nq = otros.reduce((a, x) => a + s.st[x].nq, 0), corre = tope(((nq + 1.5) / (q + nq + 3) - .5) * 3, -1.5, 1.5);
  const luz = q => (q - s.mano + s.n) % s.n, k = v.ask?.k;
  if (k === 'flor' || k === 'cfe' || k === 'cf' || k === 'cfr') return conFlor(s, v, { l, d, otros, pool, U, has, luz, ca, corre });
  const miE = v.flor ? -1 : envidoPts(v.all, m), caE = ca >= 0 && v.mate ? (() => { const c = [...jugadas(s, ca), ...v.mate]; return c.length === 3 && !hasFlor(c, m) ? envidoPts(c, m) : -1; })() : -1;
  let yo = miE, yoL = luz(p); if (caE > yo || (caE === yo && luz(ca) < yoL)) { yo = caE; yoL = luz(ca); }
  const rivE = x => { let e = -1, z = 9; for (const o of otros) { const k = x.E[o] ?? 0; if (s.fuera?.[o]) continue; if (k > e || (k === e && luz(o) < z)) { e = k; z = luz(o); } } return [e, z]; }, ganoE = x => { const [e, z] = rivE(x); return yo > e || (yo === e && yoL < z); };
  // --- Envido: contestar, subir o cantarlo ---
  const cantaE = (a, si, no) => { const z = (a === 'envido' ? J.zE : a === 'real' ? J.zR : J.zF + tope((si - 5) * .3, 0, 3.4)) + corre * .7; // una falta por media partida no la quiere cualquiera
    return media(l, x => { const ac = sig((rivE(x)[0] - z) * 1.1); return (1 - ac) * U(no) + ac * (ganoE(x) ? U(si) : U(-si)); }); };
  const suben = calls => ['envido', 'real', 'falta'].filter(x => has(x) && !(x === 'falta' && envStake(s, [...calls, x])[0] > 8 && rnd() > (calls.length ? .4 : .12))).map(a => { const [si, no] = envStake(s, [...calls, a]); return { a, u: cantaE(a, si, no) }; }).sort((a, b) => b.u - a.u)[0]; // la falta por muchos puntos, solo de a ratos: el que la toca siempre que tiene se vende solo
  const pGE = has('envido') || (v.ask && ['envido', 'real', 'falta'].includes(k)) ? media(l, x => (ganoE(x) ? 1 : 0)) : 0;
  if (v.ask && ['envido', 'real', 'falta'].includes(k)) {
    const { yes, no } = v.ask, a = pGE * U(yes) + (1 - pGE) * U(-yes), b = U(-no), c = suben(s.env.calls);
    if (c && c.u > Math.max(a, b) + J.mE * 1.5) return { a: c.a, duda: .6, mentira: pGE < .4 };
    return { a: a >= b ? 'quiero' : 'noquiero', duda: Math.abs(a - b) < .01 ? .95 : .4 };
  }
  if (has('envido') && miE >= 0) {
    const c = suben([]), ya = v.ask || otros.every(o => s.tricks[0].cards[o]); // si todavía pueden cantarlo ellos, callarse también vale algo
    const nada = ya ? U0 : (() => { const f = l.filter(x => rivE(x)[0] >= 27); if (!f.length) return U0; const g = media(f, x => (ganoE(x) ? 1 : 0)), u = Math.max(U(-1), g * U(2) + (1 - g) * U(-2)), pr = f.length / l.length * .7; return pr * u + (1 - pr) * U0; })();
    if (c.u > nada + J.mE && (ya || pGE < .8 || rnd() > J.br)) return { a: c.a, duda: .4, mentira: pGE < .4 };
  }
  // --- Truco ---
  const val = s.truco.val, up = L.find(a => a === 'truco' || a === 'retruco' || a === 'vale4'), Z = resolver(s, v, simula);
  const manos = h => h.map((x, q) => x.r || x.map(c => rank(c, m)));
  const juega = (x, c) => (Z.con ? Z.con(Z.R, x.h[otros[0]].r, c) : Z.juega ? Z.juega(manos(x.h), c) : simula(v, x.h, c));
  // Lo que cree el otro: qué chance tiene de ganar la mano mirando sus cartas, la mesa y las manos que yo podría tener.
  const cree = creencia(s, v, { Z, otros, d, ca, t, manos });
  const quiere = (x, sube) => { const c = x.cree ??= cree(x); const y = c > .985 ? 1 : c < .015 ? 0 : sig((c - (sube === 2 ? J.q2 : sube === 3 ? J.q3 : J.q4) - corre * .07) / J.sq); const p = sube === 4 ? J.p4 : J.pi; return sube > 2 && c >= .015 ? p + (1 - p) * y : y; }; // el que ya gritó una vez rara vez se baja, y por un punto más casi nunca
  const revira = (x, sube) => (sube >= 4 ? 0 : .5 * sig(((x.cree ??= cree(x)) - .85) / .04));
  // Cantar hasta «sube»: si se achica, se cobra lo que valía; si quiere, se juega; y si revira, se elige entre aguantar o irse.
  const cantar = (g, sube) => { const no = U(sube - 1); let a = 0, rw = 0, rg = 0; l.forEach((x, i) => { const ac = quiere(x, sube), rr = ac * revira(x, sube); rw += rr; rg += rr * g[i]; a += (1 - ac) * no + (ac - rr) * (g[i] ? U(sube) : U(-sube)); });
    if (rw > 0) { const z = rg / rw; a += rw * Math.max(U(-sube), z * U(sube + 1) + (1 - z) * U(-sube - 1)); } return a / l.length; };
  if (v.ask) {
    v.askTeam = true; const g = l.map(x => (juega(x, null) ? 1 : 0)), gg = media(g, x => x), pend = v.ask.yes, si = gg * U(pend) + (1 - gg) * U(-pend) + (gg > .03 ? J.op : 0), no = U(-val);
    if (up) { const r = cantar(g, pend + 1); if (r > Math.max(si, no) + J.mT * 2) return { a: up, duda: .6, mentira: gg < .35 }; }
    return { a: si >= no ? 'quiero' : 'noquiero', duda: Math.abs(si - no) < .012 ? 1 : .5 };
  }
  if (!v.hand.length) return null;
  const cs = [...new Set(v.hand)].sort((a, b) => rank(a, m) - rank(b, m)); let me = null; const parda = s.tricks.length > 1 && s.tricks[0].win === 'x' && s.tricks[s.tricks.length - 1].cards.every(c => !c); // después de una parda, el que sale pone la más alta: guardarla no sirve
  for (const c of parda ? cs.slice(-1) : cs) { const g = l.map(x => (juega(x, c) ? 1 : 0)), u = media(g, x => x); if (!me || u > me.u + .012) me = { c, u, g }; }
  if (up) {
    const nada = me.u * U(val) + (1 - me.u) * U(-val), r = cantar(me.g, val + 1), prim = s.tricks.length === 1;
    if (r > nada + J.mT && !(prim && me.u > .6 && rnd() < J.esc)) return { a: up, duda: .55, mentira: me.u < .4 };
  }
  return { a: 'carta:' + me.c, duda: v.tricks.length === 1 ? .35 : .5 };
}

// Para saber si el otro se achica hay que mirar la mano desde su silla: él ve sus cartas y la mesa, y se imagina las mías con lo que yo mostré.
function creencia(s, v, { Z, otros, d, ca, t, manos }) {
  const m = v.muestra, me = v.me, visto = new Set([m]); for (const x of s.tricks) for (const c of x.cards) if (c) visto.add(c);
  const pool = DECK.filter(c => !visto.has(c)).map(c => ficha(c, m)), memo = new Map(), u = s.tricks[s.tricks.length - 1], arr = s.tricks.length === 1;
  if (s.n === 2) {
    const o = otros[0], libre = arr && !u.cards[o] && !u.cards[me], soyMano = s.mano === o;
    const yo = libre ? null : sortear(posibles(s, v, me, pool, d[me], { e: .2, t: .3 }), v.cnt[me] === 3 ? 9 : v.cnt[me] === 2 ? 14 : 24).map(x => x.h.map(c => c.r)).filter(x => x.length === v.cnt[me]);
    return x => { const r = x.h[o].r, k = r.slice().sort((a, b) => b - a), id = k[0] * 400 + (k[1] || 0) * 20 + (k[2] || 0); let c = memo.get(id); if (c !== undefined) return c;
      if (libre) c = sig(-4.002 + .1639 * k[0] + .1964 * k[1] + .2132 * k[2] - .5142 * soyMano + .0223 * k[0] * k[1]); // tres cartas y nada en la mesa: ajustado con miles de repartos
      else { let g = 0; for (const h of yo) if (!Z.con(h, r, null)) g++; c = yo.length ? g / yo.length : .5; }
      memo.set(id, c); return c; };
  }
  if (Z.juega) {
    const a = sortear(posibles(s, v, me, pool, d[me], { e: .2, t: .3 }), 9), b = sortear(posibles(s, v, ca, pool, d[ca], { e: .2, t: .3 }), 9), mias = a.map((x, i) => [x.h, b[(i * 4 + 1) % b.length]?.h || []]);
    return x => { const H = manos(x.h), id = otros.map(o => H[o].slice().sort((a, b) => b - a).join()).join('|'); let c = memo.get(id); if (c !== undefined) return c; let g = 0; for (const [p, q] of mias) { const R = H.slice(); R[me] = p.map(c => c.r); R[ca] = q.map(c => c.r); if (!Z.juega(R, null)) g++; } c = g / mias.length; memo.set(id, c); return c; };
  }
  // Primera baza de a cuatro: se ven las cartas entre compañeros, así que cuentan las tres mejores de los dos (ajustado con miles de repartos) y lo que ya hay en la mesa.
  const sale = team(s.mano) !== t, rm = u.cards.map(c => (c ? rank(c, m) : 0)), nuestra = Math.max(0, ...rm.filter((_, q) => team(q) === t)), suya = Math.max(0, ...rm.filter((_, q) => team(q) !== t)), faltan = u.cards.filter((c, q) => !c && team(q) === t).length;
  return x => { const r = otros.flatMap(o => x.h[o].r).concat(suya ? [suya] : []).sort((a, b) => b - a), a = r[0] || 0, b = r[1] || 0, c = r[2] || 0; let z = -6.5748 + .1279 * a + .3011 * b + .2404 * c - .6904 * sale - .0159 * a * b / 19;
    if (suya > nuestra && !faltan) z += .9; else if (suya > nuestra && suya >= 13) z += .5; if (nuestra && otros.every(o => u.cards[o]) && nuestra > suya) z -= .9; return sig(z); };
}

// Lo que se huele de un rival. p: con los tantos que dijo, alguna pieza tiene seguro. nada: casi todas las manos que le quedan son flojas. algo: casi todas tienen con qué.
export function olfato(s, p) {
  if (s.phase !== 'play') return null; const v = view(s, p); if (v.ciego) return null; const m = v.muestra, { l, otros, d } = imaginar(s, v, 160);
  for (const q of otros) { if (!v.cnt[q] || s.fuera?.[q] || !l.length) continue; const x = d[q], jug = jugadas(s, q);
    if (x.pts !== null && x.pts >= 27 && !jug.some(c => pieza(c, m))) { const pool = DECK.filter(c => c !== m && !v.all.includes(c) && !(v.mate || []).includes(c) && !s.tricks.some(t => t.cards.includes(c))).map(c => ficha(c, m)), z = posibles(s, v, q, pool, { ...SIN, pts: x.pts, menos: x.menos, flor: x.flor, sinFlor: x.sinFlor }, { e: 1, t: 1 }); if (z.length && z.every(y => y.h.some(c => c.p))) return { q, k: 'p', n: x.pts }; }
    const mejor = l.map(y => Math.max(...y.h[q].r)), f = g => mejor.filter(g).length / mejor.length; if (f(r => r <= 9) > .82) return { q, k: 'nada' }; if (f(r => r >= 11) > .82) return { q, k: 'algo' }; }
  return null;
}
// Lo que ve cualquiera: ¿el rival ya sabe que gana, tenga yo lo que tenga? (perdida) ¿Y yo, ya sé que no puedo ganar, tenga lo que tenga él? (muerta)
function limite(s, p, mias) {
  const v = view(s, p), m = v.muestra, t = team(p), arriba = s.tricks.length === 1 && s.n === 4; if (arriba || s.phase !== 'play' || v.ciego) return false; const visto = new Set([m]); for (const x of s.tricks) for (const c of x.cards) if (c) visto.add(c); if (mias) for (const c of [...v.hand, ...(v.mate || [])]) visto.add(c);
  const l = DECK.filter(c => !visto.has(c)).map(c => rank(c, m)).sort((a, b) => a - b); let i = 0, j = l.length; const R = v.cnt.map((n, q) => (team(q) === t ? (mias ? (q === p ? v.hand : v.mate || []).map(c => rank(c, m)) : l.slice(j - n, (j -= n) + n)) : l.slice(i, (i += n))));
  const Z = resolver(s, v, null); return s.n === 2 ? !Z.con(R[p], R[1 - p], null) : Z.juega ? !Z.juega(R, null) : false;
}
export const perdida = (s, p) => limite(s, p, false), muerta = (s, p) => limite(s, p, true);
// ¿Se puede saber con seguridad qué le queda a algún rival? Solo con lo visto y mis cartas; nada de suposiciones. Null si no, o si conviene callarse porque todavía le puedo cantar y le gano.
export function certeza(s, p) {
  if (s.phase !== 'play') return null; const v = view(s, p), m = v.muestra, d = historia(s, v), visto = new Set([...v.all, m, ...(v.mate || [])]); for (const t of s.tricks) for (const c of t.cards) if (c) visto.add(c); if (v.ciego) return null;
  const pool = DECK.filter(c => !visto.has(c)).map(c => ficha(c, m));
  for (let q = 0; q < s.n; q++) { if (team(q) === team(p) || !v.cnt[q] || v.cnt[q] > 2 || s.fuera?.[q]) continue; const x = d[q], l = posibles(s, v, q, pool, { ...SIN, pts: x.pts, menos: x.menos, flor: x.flor, sinFlor: x.sinFlor }, { e: 1, t: 1 }); if (!l.length) continue;
    const fijas = l[0].h.filter(c => l.every(y => y.h.some(z => z.c === c.c))).map(c => c.c), una = v.cnt[q] === 1, n0 = +l[0].h[0].c.slice(1); let r = null;
    if (fijas.length === v.cnt[q] || (fijas.length && v.cnt[q] === 2)) r = { k: 'c', cartas: fijas }; else if (una && l.every(y => +y.h[0].c.slice(1) === n0)) r = { k: 'n', n: n0 }; else if (una && l.every(y => +y.h[0].c.slice(1) >= 10 && !y.h[0].p)) r = { k: 'g' }; if (!r) continue;
    const puedo = !s.truco.pend && s.truco.val < 4 && (s.truco.by === null || team(s.truco.by) !== team(p)); let gano = null;
    if (s.n === 2) { const Z = resolver(s, v, null), g = l.map(y => Z.con(Z.R, y.h.map(z => z.r), null)); gano = g.every(Boolean) ? true : g.some(Boolean) ? null : false; }
    if (gano !== false && (puedo || (s.truco.pend && team(s.truco.by) !== team(p)))) return null; return { q, ...r, gano }; }
  return null;
}

// --- Flor contra flor: cuenta las flores que el otro puede tener ---
function conFlor(s, v, { d, otros, pool, U, has, luz, ca, corre }) {
  const m = v.muestra, me = v.me, mias = [[...v.all], ca >= 0 && v.mate ? [...jugadas(s, ca), ...v.mate] : []].filter(h => h.length === 3 && hasFlor(h, m)); if (!mias.length) return null;
  const f = Math.max(...mias.map(h => florPts(h, m))), l = []; let W = 0;
  for (const o of otros) { const x = d[o], jug = jugadas(s, o); if (!x.flor && ca < 0) continue; if (jug.length) continue; for (let a = 0; a < pool.length; a++) for (let b = a + 1; b < pool.length; b++) for (let c = b + 1; c < pool.length; c++) if (flor3(pool[a], pool[b], pool[c])) { const e = florPts([pool[a].c, pool[b].c, pool[c].c], m), w = !x.cf ? 1 : sig((e - (x.cf === 1 ? 29 : x.cf === 2 ? 32 : 36)) / 1.6) + .06; l.push([e, w, luz(o)]); W += w; } }
  if (!W) return null; const { yes, no } = v.ask, T = s.cfg.target, todo = T - Math.max(...s.score), P = x => (x === 'todo' ? T : x), miL = luz(me);
  let g = 0; for (const [e, w, z] of l) if (f > e || (f === e && miL < z)) g += w / W;
  const sube = (a, vale, no, z) => { let u = 0; for (const [e, w, zz] of l) { const ac = sig((e - z - corre) / 1.6), gano = f > e || (f === e && miL < zz); u += w / W * ((1 - ac) * U(no) + ac * (gano ? U(vale) : U(-vale))); } return { a, u, m: g < .4 }; };
  const base = v.ask.k === 'flor' ? 3 : P(yes), op = [{ a: v.ask.k === 'flor' ? 'flor' : 'quiero', u: g * U(base) + (1 - g) * U(-base) }]; if (has('noquiero')) op.push({ a: 'noquiero', u: U(-no) });
  const b = v.ask.k === 'flor' ? 3 : P(yes); if (has('cfe')) op.push(sube('cfe', 5, 3, 28)); if (has('cf')) op.push(sube('cf', 6, b, 31)); if (has('cfr')) op.push(sube('cfr', todo + 0 || T, b, 35));
  op.sort((a, b) => b.u - a.u); let z = op[0]; if (z.m !== undefined && z.u < op.find(o => o.m === undefined).u + .006) z = op.find(o => o.m === undefined); return { a: z.a, duda: .6, mentira: !!z.m };
}
