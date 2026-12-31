// Amigos, quién está conectado, invitaciones y códigos cortos de sala. Todo va por el número público de 8 letras de cada uno (el mismo del Top);
// las reglas de la base piden que quien escribe sea el dueño de ese número, y que el otro haya aceptado.
import { randInt } from './engine.js';
import { id, texto, personaje, codigo } from './limpio.js';
import * as hist from './historial.js';
import { reserva } from './cupo.js';
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', VENCE = 6e5;
let db = null, avisa = () => {}, yoSoy = () => ({}), estado = 'm', puesto = {}, vistas = new Set();
export const A = { amigos: {}, piden: {}, vivo: {}, invitan: {}, pedi: {}, listo: false };
const abre = v => { try { const x = JSON.parse(v); return { n: texto(x.n, 14) || 'Sin nombre', k: personaje(x.k) || 'zorro', ...(x.s !== undefined ? { s: codigo(x.s), t: +x.t || 0 } : {}) }; } catch { return null; } };
const lista = o => Object.fromEntries(Object.entries(o || {}).map(([i, v]) => [id(i), abre(v)]).filter(([i, v]) => i && v));
const mia = x => { const { n, k } = yoSoy(); return JSON.stringify({ n: String(n || '').slice(0, 14), k, ...x }); };
export const miCodigo = () => '#' + hist.yo().toUpperCase().replace(/(.{4})(?=.)/, '$1-');
export const leeCodigo = s => id(String(s).toLowerCase().replace(/[^a-z0-9]/g, ''));
export async function conectar(d, quien, cb) {
  if (db) return; db = d; yoSoy = quien; avisa = cb; const yo = hist.yo(); await hist.dueno();
  const mira = (p, f) => db.on(`${p}/${yo}`, v => { f(v); avisa(); }, () => {});
  mira('amigos', v => { A.amigos = lista(v); A.listo = true; for (const i in A.amigos) delete A.pedi[i]; for (const i in puesto) if (!A.amigos[i]) delete puesto[i]; saluda(); });
  mira('pedidos', v => { A.piden = lista(v); }); mira('vivo', v => { A.vivo = Object.fromEntries(Object.entries(v || {}).filter(([i, x]) => id(i) && /^[msj]$/.test(x))); });
  mira('invita', v => { A.invitan = Object.fromEntries(Object.entries(lista(v)).filter(([, x]) => x.s && Date.now() - x.t < VENCE)); });
  db.onLine(si => { puesto = {}; if (si) saluda(); });
}
// A cada amigo se le deja dicho si uno está en el menú (m), en una sala (s) o jugando (j). Si se corta, la base lo borra sola.
function saluda() { for (const i in A.amigos) if (puesto[i] !== estado) { const p = `vivo/${i}/${hist.yo()}`; if (!puesto[i]) db.alIrse(p); puesto[i] = estado; db.set(p, estado).catch(() => { delete puesto[i]; }); } }
export const pon = e => { if (e === estado || !db) return void (estado = e); estado = e; saluda(); };
export const conectado = i => (A.amigos[i] && A.vivo[i]) || '';
export async function pedir(i) {
  if (i === hist.yo()) throw Error('yo'); if (A.amigos[i]) throw Error('ya'); if (A.piden[i]) return aceptar(i);
  await db.set(`pedidos/${i}/${hist.yo()}`, mia()); A.pedi[i] = { n: '', k: 'zorro', t: Date.now() }; avisa();
}
export async function aceptar(i) { const yo = hist.yo(), x = A.piden[i]; await db.update('', { [`amigos/${yo}/${i}`]: JSON.stringify({ n: x.n, k: x.k }), [`amigos/${i}/${yo}`]: mia(), [`pedidos/${yo}/${i}`]: null }); }
export async function cancelar(i) { await db.set(`pedidos/${i}/${hist.yo()}`, null); delete A.pedi[i]; avisa(); }
// Lo que recuerda el servidor de las solicitudes mandadas. Las recién hechas pueden no haber llegado todavía.
export function ponPedi(l) { const n = Object.fromEntries(Object.entries(A.pedi).filter(([, x]) => Date.now() - x.t < 15000)); for (const x of Array.isArray(l) ? l : []) { const i = id(x?.i); if (i) n[i] = { n: texto(x.n, 14) || 'Sin nombre', k: personaje(x.k), t: +x.t || 0 }; } for (const i in A.amigos) delete n[i]; A.pedi = n; avisa(); }
export const rechazar = i => db.set(`pedidos/${hist.yo()}/${i}`, null);
export async function sacar(i) { const yo = hist.yo(); await db.update('', { [`amigos/${yo}/${i}`]: null, [`amigos/${i}/${yo}`]: null, [`vivo/${i}/${yo}`]: null, [`vivo/${yo}/${i}`]: null }); }
export async function invitar(i, sala) { const p = `invita/${i}/${hist.yo()}`; db.alIrse(p); await db.set(p, mia({ s: sala, t: Date.now() })); }
export const responder = i => { delete A.invitan[i]; return db.set(`invita/${hist.yo()}/${i}`, null).catch(() => {}); };
// La invitación que falta mostrar, una sola vez cada una.
export function nueva() { for (const [i, x] of Object.entries(A.invitan)) { const k = i + x.t; if (A.amigos[i] && !vistas.has(k)) { vistas.add(k); return { i, ...x }; } } return null; }
// Códigos cortos de sala: #K7P4. Duran tres horas y se reservan solo si están libres.
export async function corto(d, sala, viejo) {
  if (viejo?.s === sala && Date.now() - viejo.t < 9e6) return viejo;
  for (let v = 0; v < 6; v++) { const c = Array.from({ length: 4 }, () => ABC[randInt(31)]).join(''); try { await reserva(d, 's', c, { ['salas/' + c]: { r: sala, u: d.uid, t: d.ahora } }); return { s: sala, c, t: Date.now() }; } catch { /* ocupado: otro */ } }
  return null;
}
export const esCorto = s => { const c = String(s).trim().replace(/^#/, '').toUpperCase(); return /^[A-HJKMNP-Z2-9]{4}$/.test(c) ? c : ''; };
export const salaDe = async (d, c) => { const x = await d.get('salas/' + c); return x && Date.now() - x.t < 108e5 ? codigo(x.r) : null; };
