// Consejos para quien está aprendiendo: qué conviene y por qué, mirando solo lo que ve el que juega (1 contra 1).
import * as E from './engine.js';
const PALO = { e: 'espadas', b: 'bastos', o: 'oros', c: 'copas' };
export const nombre = c => `${c.slice(1)} de ${PALO[c[0]]}`;
export const clase = (c, m) => (E.pieza(c, m) ? 'pieza' : ['e1', 'b1', 'e7', 'o7'].includes(c) ? 'mata' : 'común');
const cara = c => (+c.slice(1) >= 10 ? 0 : +c.slice(1)), VAL = { 2: 30, 4: 29, 5: 28, 11: 27, 10: 27 };
// La cuenta del envido, explicada. t: texto; n: total.
export function cuentaEnvido(h, m) {
  const n = E.envidoPts(h, m), ps = h.filter(c => E.pieza(c, m)).sort((a, b) => VAL[E.pieza(b, m)] - VAL[E.pieza(a, m)]);
  if (ps.length) { const p = ps[0], v = VAL[E.pieza(p, m)], o = n - v; return { n, t: `El ${nombre(p)} es pieza y vale ${v}.${o ? ` Más ${o} de tu otra carta más alta: ${n}.` : ` Las otras son figuras y suman 0: ${n}.`}` }; }
  let par = null; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (h[i][0] === h[j][0] && 20 + cara(h[i]) + cara(h[j]) === n) par = [h[i], h[j]];
  if (par) return { n, t: `Dos de ${PALO[par[0][0]]}: 20 + ${cara(par[0])} + ${cara(par[1])} = ${n}.${par.some(c => !cara(c)) ? ' Las figuras valen 0.' : ''}` };
  return { n, t: n ? `Tres palos distintos y sin piezas: vale el número más alto, ${n}.` : 'Tres figuras de palos distintos: 0. Ni para el café.' };
}
export function cuentaFlor(h, m) {
  const n = E.florPts(h, m), ps = h.filter(c => E.pieza(c, m)).sort((a, b) => VAL[E.pieza(b, m)] - VAL[E.pieza(a, m)]), r = h.filter(c => !E.pieza(c, m));
  if (!ps.length) return { n, t: `Tres de ${PALO[h[0][0]]}: 20 + ${h.map(cara).join(' + ')} = ${n}.` };
  const s = [VAL[E.pieza(ps[0], m)], ...ps.slice(1).map(c => VAL[E.pieza(c, m)] % 10), ...r.map(cara)];
  return { n, t: `${ps.length > 1 ? `${ps.length} piezas: la más alta entera y de ${ps.length > 2 ? 'las otras' : 'la otra'} la última cifra` : 'La pieza entera y las otras dos por su número'}. ${s.join(' + ')} = ${n}.` };
}
// Quién gana entre dos cartas. g: 0, 1 o 'x'.
export function duelo(a, b, m) {
  const x = E.rank(a, m), y = E.rank(b, m), q = c => (E.pieza(c, m) ? `es pieza${+c.slice(1) === 12 ? `, porque ocupa el lugar del ${m.slice(1)}` : ''}` : clase(c, m) === 'mata' ? 'es mata' : 'es común');
  if (x === y) return { g: 'x', t: 'Son del mismo número y comunes: parda.' };
  const w = x > y ? a : b, l = x > y ? b : a, mismo = clase(w, m) === clase(l, m);
  return { g: x > y ? 0 : 1, t: mismo ? `Las dos son ${clase(w, m) === 'común' ? 'comunes' : clase(w, m) + 's'}, y el ${nombre(w)} está más arriba.` : `El ${nombre(w)} ${q(w)}. El ${nombre(l)} ${q(l)}.` };
}
// a: jugada; y: cómo lo diría; t: por qué; f: si es clara (para corregir solo lo que de verdad importa).
export function aconsejar(s, p, permite = () => true) {
  const v = E.view(s, p), m = s.muestra, L = v.legal.filter(permite), hay = a => L.includes(a), k = v.ask?.k, q = 1 - p, R = c => E.rank(c, m), mano = v.hand.slice().sort((a, b) => R(b) - R(a)), env = E.envidoPts(v.all, m);
  if (!L.length) return null;
  const w = v.tricks.map(t => t.win).filter(x => x !== null), rc = v.tricks.at(-1).cards[q], gane = w[0] === p, parda = w[0] === 'x', perdi = w[0] === q, r0 = R(mano[0] || v.all[0]), r1 = mano[1] ? R(mano[1]) : 0, mata = rc && mano.some(c => R(c) > R(rc));
  if (v.ask && ['flor', 'cfe', 'cf', 'cfr'].includes(k)) {
    if (k === 'flor') return { a: 'flor', y: 'diría “la mía es flor”', t: `Tu flor es de ${v.pts}. Si los dos la dejan ahí, se cuentan al final y la más alta cobra.`, f: false };
    return v.pts >= (k === 'cfr' ? 38 : 34) ? { a: 'quiero', y: 'querría', t: `Con ${v.pts} de flor se quiere.`, f: v.pts >= 38 } : { a: 'noquiero', y: 'me achicaría', t: `${v.pts} de flor es poco para lo que se está jugando.`, f: v.pts < 30 };
  }
  if (v.ask && ['envido', 'real', 'falta'].includes(k)) {
    const caro = v.ask.yes >= 6, min = caro ? 31 : k === 'real' || v.ask.yes > 3 ? 28 : 26;
    if (env >= 32 && hay('real') && !caro) return { a: 'real', y: 'la subiría a real envido', t: `Tenés ${env}, altísimo. Subirla es sacarle más.`, f: false };
    return env >= min ? { a: 'quiero', y: 'querría', t: `Tenés ${env}: alcanza para pelear ${v.ask.yes} puntos.`, f: env >= min + 3 } : { a: 'noquiero', y: 'no querría', t: `Tenés ${env}. No querer cuesta ${v.ask.no}; perderlo, ${v.ask.yes}.`, f: env <= min - 4 };
  }
  if (!v.flor && ['envido', 'real'].some(hay) && env >= 27) { const a = env >= 32 && hay('real') ? 'real' : 'envido'; return { a, y: a === 'real' ? 'cantaría real envido' : 'cantaría envido', t: `Tenés ${env}${v.ask ? ', y el envido está primero' : ''}. Después de tu primera carta ya no se puede.`, f: env >= 29 }; }
  const buena = gane ? r0 >= 9 || (!!rc && mata) : parda ? r0 >= 11 : perdi ? r0 >= 11 && r1 >= 10 : (r0 >= 13 && r1 >= 8) || (r0 >= 10 && r1 >= 10), fuerte = gane ? r0 >= 13 || (!!rc && mata) : parda ? r0 >= 16 : r0 >= 16 && r1 >= 11, tope = perdi && rc && !mata && mano.length;
  if (v.ask) {
    const sube = ['retruco', 'vale4'].find(hay);
    if (fuerte && sube && !tope) return { a: sube, y: sube === 'retruco' ? 'gritaría retruco' : 'gritaría vale cuatro', t: 'Tenés con qué, y vas bien parado. Que pague más.', f: false };
    if (buena && !tope) return { a: 'quiero', y: 'querría', t: gane ? 'Ganaste la primera y te queda con qué pelear.' : 'Tenés cartas para bancarla.', f: fuerte };
    return { a: 'noquiero', y: 'no querría', t: gane ? 'Ganaste la primera, pero lo que te queda es flojo.' : perdi ? 'Perdiste la primera y no te queda para ganar las otras dos.' : 'Tus cartas no dan para ganar dos bazas.', f: !gane && r0 <= 8 };
  }
  const grito = ['truco', 'retruco', 'vale4'].find(hay);
  if (grito && fuerte && (gane || parda || v.tricks.length > 1)) return { a: grito, y: `gritaría ${{ truco: 'truco', retruco: 'retruco', vale4: 'vale cuatro' }[grito]}`, t: gane ? 'Ganaste la primera y tenés para cerrarla. No la juegues por uno.' : 'Con esa carta la mano es casi tuya.', f: false };
  const car = c => 'carta:' + c, baja = mano.at(-1);
  if (rc) {
    const ganan = mano.filter(c => R(c) > R(rc)), igual = mano.find(c => R(c) === R(rc));
    if (gane && igual && !ganan.length) return { a: car(igual), y: `empardaría con el ${nombre(igual)}`, t: 'Ganaste la primera: con empardar esta, la mano es tuya.', f: true };
    if (ganan.length) { const c = ganan.at(-1); return { a: car(c), y: `lo mataría con el ${nombre(c)}`, t: ganan.length > 1 ? 'Es la más barata que le gana. Las buenas se guardan.' : 'Es la única que le gana.', f: perdi || gane }; }
    if (igual && !w.length) return { a: car(igual), y: `empardaría con el ${nombre(igual)}`, t: 'No le ganás, pero empardar es mucho mejor que perder la primera.', f: true };
    return { a: car(baja), y: `tiraría el ${nombre(baja)}`, t: 'No le ganás con nada: entregá la más floja y guardá las otras.', f: mano.length > 1 && R(mano[0]) - R(baja) >= 4 };
  }
  if (w.length) return { a: car(mano[0]), y: `tiraría el ${nombre(mano[0])}`, t: mano.length === 1 ? 'Es la última que te queda.' : gane ? 'Con ganar una más se termina: tirá la más fuerte.' : parda ? 'Después de una parda, la segunda define todo: la más fuerte.' : 'Perdiste la primera, así que esta la tenés que ganar.', f: false };
  const sale = r0 >= 13 && r1 >= 9 ? mano[1] : mano[0]; return { a: car(sale), y: `saldría con el ${nombre(sale)}`, t: sale === mano[0] ? 'Ganar la primera es media mano: salí con la mejor.' : 'Es buena para ganar la primera, y te guardás la mejor para cerrar.', f: false };
}
