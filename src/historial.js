// Historial personal. Vive en el celular y se copia en la nube bajo una clave secreta de 20 letras:
// quien tiene la clave puede llevar su historial a otro dispositivo; nadie puede listar las ajenas.
import { randInt } from './engine.js';
import { ficha, leer, luces, ajuste, nada, certifica, BAJAR, POR_RIVAL, hoy } from './top.js';
import { historial, nube, llave, id, personaje, texto } from './limpio.js';
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789', cod = n => Array.from({ length: n }, () => ABC[randInt(31)]).join('');
let st, db = null, H;
export function abrir(store) {
  st = store; const g = st.get('jugador', null), j = { k: llave(g?.k) || cod(20), i: id(g?.i) || cod(8) }; st.set('jugador', j);
  const v = st.get('historial', null); H = historial(v) || { m: [], lie: null };
  // Si hubo que corregir algo, primero se guarda tal como estaba.
  if ((v && JSON.stringify(v) !== JSON.stringify(H)) || (g && (g.k !== j.k || g.i !== j.i))) { if (!st.get('respaldo', null)) st.set('respaldo', { t: Date.now(), historial: v, jugador: g, nombre: st.get('nombre', ''), pj: st.get('pj', null) }); st.set('historial', H); } return j;
}
export const yo = () => st.get('jugador').i, clave = () => st.get('jugador').k;
// Se guardan las últimas 250 partidas enteras; lo anterior queda sumado en v, para que los totales no bajen nunca.
const deUna = p => ({ t: 1, g: p.g, pr: p.pm?.length || 0, viv: p.st?.[5] || 0 }), aj = p => (p.bar || p.inv || p.max || p.nl ? nada(deUna(p)) : p.r.length ? 0 : ajuste(deUna(p), p.lv, p.t));
// La mayor paliza: la partida ganada con más diferencia, escrita como 3004 (30 a 4). No valen las ganadas al Tranquilo ni las que quedaron por la mitad.
const paliza = p => (p.g && p.lv !== 'tranqui' && p.a >= 20 && p.a <= 40 && p.b >= 0 && p.b < p.a ? p.a * 100 + p.b : 0), dif = n => Math.floor(n / 100) - n % 100, mayor = (x, y) => ((dif(y) - dif(x) || y - x) > 0 ? y : x);
const TOPE = 250, sumar = (v, p) => { v ??= { h: 0, t: 0, g: 0, hum: 0, ht: 0, rec: 0, va: 0, s: [], pm: {} }; v.h = Math.max(v.h, p.t); v.t++; v.g += p.g; if (p.r.length && !p.inv) { v.ht++; v.hum += p.g; } v.va = p.g ? v.va + 1 : 0; v.rec = Math.max(v.rec, v.va); (p.st || []).forEach((x, i) => (v.s[i] = i === 3 ? Math.max(v.s[i] || 0, x || 0) : (v.s[i] || 0) + (x || 0))); for (const t of p.pm || []) v.pm[t] = (v.pm[t] || 0) + 1; const x = (v.x || 0) + aj(p); if (x || v.x) v.x = x; const z = mayor(v.p || 0, paliza(p)); if (z) v.p = z; return v; };
const cerrar = h => { h.m = h.m.filter(p => p.t > (h.v?.h || 0)); while (h.m.length > TOPE) h.v = sumar(h.v, h.m.shift()); return h; };
const junta = (a, b) => { const x = new Map(); for (const p of [...(b?.m || []), ...(a?.m || [])]) x.set(p.i, x.get(p.i)?.inv && !p.inv ? { ...p, inv: 1 } : p); return cerrar({ i: a.i || b?.i, v: (b?.v?.t || 0) > (a?.v?.t || 0) ? b.v : a?.v, m: [...x.values()].sort((p, q) => p.t - q.t), lie: (b?.lie?.s || 0) > (a?.lie?.s || 0) ? b.lie : a.lie || null }); };
// Un invitado juega sin dejar nada: ni historial, ni Top, ni copia en la nube.
export const invitado = () => st.get('invitado', false) === true;
const guardar = () => { if (invitado()) return; st.set('historial', H); publicar(); return db?.set('jugadores/' + clave(), JSON.stringify(historial({ ...H, i: yo(), n: st.get('nombre', ''), k: st.get('pj', null) }))).catch(() => {}); };
export const guarda = () => guardar();
// El Top es público: lleva nombre, personaje y totales, nunca la clave. La clave solo prueba, sin que nadie pueda leerla, que este jugador es de uno.
let probado = null;
export const visible = () => st.get('enTop', true);
export function dueno() { return (probado ??= (async () => { await db.set(`dueno/${yo()}/k`, clave()).catch(() => {}); await db.set(`dueno/${yo()}/u/${db.uid}`, clave()); })().catch(e => { probado = null; throw e; })); }
// Una cuenta nueva y su jugador se anotan juntos: las reglas dejan uno por cuenta. El segundo camino es el de las reglas de antes.
export async function alta() {
  const u = db.uid, { k, i } = cedula(); try { await db.update('', { [`dueno/${i}/k`]: k, [`dueno/${i}/u/${u}`]: k, ['cuentas/' + u]: { k, i } }); probado = Promise.resolve(); } catch { probado = null; await dueno(); await db.set('cuentas/' + u, { k, i }); }
}
async function publicar() { const n = String(st.get('nombre', '') || '').trim(); if (invitado() || !db || !visible() || !n || !H.m.length && !H.v) return; try { await dueno(); await db.set('top/' + yo(), ficha(resumen(), n.slice(0, 14), st.get('pj', null) || 'carpincho')); } catch { /* el Top es optativo: si no se puede, se juega igual */ } }
// Lo que certifica el servidor de cada uno (servidor/src/marcador.js). Si no contesta, se muestra lo que hay.
/* global SERVIDOR */
let cert = null, certT = 0; const URL0 = typeof SERVIDOR === 'string' ? SERVIDOR : '';
export async function traeCert() { if (!URL0 || Date.now() - certT < 60000) return cert; const c = new AbortController(), t = setTimeout(() => c.abort(), 5000); try { const r = await fetch(URL0 + '/luces', { signal: c.signal }), j = await r.json(); if (r.ok) { cert = j.l && typeof j.l === 'object' ? j.l : null; certT = Date.now(); } } catch { /* sin servidor */ } finally { clearTimeout(t); } return cert; }
// Mira el Top en vivo: avisa ahora y cada vez que cambia algo. Devuelve cómo dejar de mirar.
export const mirarTop = (cb, mal) => { publicar(); return db.onLista('top', BAJAR, v => cb(certifica(leer(v), cert)), mal); };
// La ficha pública de otro jugador. null: todavía no terminó ninguna partida, o no está en el Top.
export const verDe = async i => { if (!id(i)) return null; const [v] = await Promise.all([db.get('top/' + i), traeCert()]); return certifica(leer({ [i]: v }), cert)[0] || null; };
export const miFicha = () => { const n = String(st.get('nombre', '') || '').trim(); return !invitado() && visible() && n && (H.m.length || H.v) ? leer({ [yo()]: ficha(resumen(), n.slice(0, 14), st.get('pj', null) || 'carpincho') })[0] : null; };
export async function conectar(d) { db = d; if (!invitado()) if (st.get('nombre', '') || H.m.length) try { const c = clave(), s = await db.get('jugadores/' + c), r = nube(s); if (clave() !== c) return; /* mientras tanto se entró a otra cuenta */ if (s && !r) return; /* no se entiende: no se pisa */ if (r) { const n = r.m.length; H = junta(H, r); if (H.m.length !== n || JSON.stringify(r) !== s) guardar(); else { st.set('historial', H); publicar(); } } else guardar(); } catch { /* sin nube, queda el del celular */ } }
// Suma otro historial al de acá y pasa a usar su clave, así los dos dispositivos quedan iguales.
export async function vincular(k) {
  k = String(k).toLowerCase().replace(/[^a-z0-9]/g, ''); if (k.length !== 20) throw Error('largo');
  const r = nube(await db.get('jugadores/' + k)); if (!r) throw Error('no existe');
  st.set('jugador', { k, i: r.i || yo() }); st.set('invitado', false); probado = null; if (r.n) st.set('nombre', texto(r.n, 14)); if (r.k) st.set('pj', personaje(r.k)); H = junta(H, r); await guardar();
}
// Cuentas: la cuenta guarda solo qué jugador es de uno (la clave de 20 letras y el número público de 8). El historial sigue donde estuvo siempre.
export const usa = d => { db = d; probado = null; };
export const partidas = () => H.m.length + (H.v?.t || 0);
export const cedula = () => ({ k: clave(), i: yo() });
const deCedula = s => (llave(s?.k) && id(s?.i) ? { k: s.k, i: s.i } : null);
// Pasa a ser el jugador de la cuenta. Con suma, las partidas de este dispositivo se agregan a las de la cuenta; sin suma, quedan apartadas acá y no se mezclan.
let juntan = '';
export async function ser(s, d, suma) {
  const j = deCedula(s); if (!j) throw Error('cuenta dañada'); db = d; const antes = { i: yo(), k: clave() }; if (j.k === antes.k) return; probado = null;
  const t = await db.get('jugadores/' + j.k), r = nube(t); if (t && !r) throw Error('no se entiende');
  if (partidas()) st.set('respaldo-' + antes.i, { t: Date.now(), historial: H, jugador: antes, nombre: st.get('nombre', ''), pj: st.get('pj', null) });
  if (suma) { try { await dueno(); await db.set('top/' + antes.i, null); } catch { /* el renglón viejo del Top queda */ } juntan = antes.i; }
  st.set('jugador', j); st.set('invitado', false); probado = null; const nada = { i: j.i, m: [], lie: null };
  H = suma ? junta({ ...H, i: j.i }, r) : r ? cerrar({ ...r, i: j.i }) : nada; if (r?.n) st.set('nombre', texto(r.n, 14)); else if (!suma) st.quita('nombre'); if (r?.k) st.set('pj', personaje(r.k)); st.set('historial', H); if (suma) { await guardar(); try { await dueno(); if (URL0) await fetch(URL0 + '/luces', { method: 'POST', body: JSON.stringify({ de: juntan, a: yo(), t: await db.pase() }) }); } catch { /* se certifica lo que se juegue de ahora en más */ } }
}
// Al salir de la cuenta no queda nada del jugador en este dispositivo. Primero se asegura de que esté copiado en la nube.
export async function olvidar() { if (!db) throw Error('sin conexión'); if (partidas()) { await db.set('jugadores/' + clave(), JSON.stringify(historial({ ...H, i: yo(), n: st.get('nombre', ''), k: st.get('pj', null) }))); } for (const k of ['jugador', 'historial', 'nombre', 'pj', 'cuenta', 'invitado', 'salaMia', 'sala']) st.quita(k); }
// Jugador nuevo y en blanco (un invitado que se hace una cuenta).
export function nuevo() { const j = { k: cod(20), i: cod(8) }; st.set('jugador', j); H = { m: [], lie: null }; st.set('historial', H); st.set('invitado', false); probado = null; }
// Cuántas van en el día contra los mismos. El servidor hace la misma cuenta: esto es para mostrarlo.
const contra = p => p.r.map(z => z[0]).sort().join('+'), repetidas = p => H.m.filter(x => x.t >= hoy(p.t) && x.r.length && contra(x) === contra(p)).length;
// La partida ya guardada y cuántas van en el día contra ese rival, contándola. La usa el final de la partida.
export const guardada = i => { const p = H.m.find(x => x.i === i); return p ? { p, van: p.r.length ? repetidas(p) : 0 } : null; };
export const termino = sala => H.m.some(x => x.i.startsWith(sala + '.')); // ¿ya se terminó alguna partida en esa mesa?
export function anotar(p, lie) { if (invitado()) return; if (H.m.some(x => x.i === p.i)) return; if (p.r.length && !p.bar && !p.inv && repetidas(p) >= POR_RIVAL) p.max = 1; H.m.push(p); cerrar(H); if (lie && lie.s > (H.lie?.s || 0)) H.lie = lie; guardar(); }
export const lucesDe = p => luces({ ...deUna(p), aj: aj(p) });
const tanda = l => { let n = 0; const u = l.at(-1)?.g; for (let i = l.length - 1; i >= 0 && l[i].g === u; i--) n++; return { n, g: u }; };
export function resumen() {
  const m = H.m, contra = {}, junto = {}, bots = {};
  for (const p of m) { // r: rivales, c: compañero; cada uno es [id, nombre, personaje]
    if (p.r.length === 1 && p.o === '1g') (contra[p.r[0][0]] ??= { l: [] }).l.push(p), Object.assign(contra[p.r[0][0]], { n: p.r[0][1], k: p.r[0][2] });
    if (p.c) (junto[p.c[0]] ??= { l: [] }).l.push(p), Object.assign(junto[p.c[0]], { n: p.c[1], k: p.c[2] });
    if (!p.r.length) (bots[p.lv || 'pillo'] ??= { l: [] }).l.push(p);
  }
  const cierre = o => Object.entries(o).map(([id, x]) => ({ id, ...x, g: x.l.filter(p => p.g).length, p: x.l.filter(p => !p.g).length, racha: tanda(x.l) })).sort((a, b) => b.l.length - a.l.length);
  let v = H.v ? structuredClone(H.v) : null; for (const p of m) v = sumar(v, p); v ??= { t: 0, g: 0, hum: 0, ht: 0, rec: 0, va: 0, s: [], pm: {} };
  const z = i => v.s[i] || 0, pm = Object.entries(v.pm).sort((a, b) => b[1] - a[1]), pr = pm.reduce((t, x) => t + x[1], 0);
  const top = { t: v.t, g: v.g, hum: v.hum, ht: v.ht, rec: v.rec, va: v.va, pr, col: pm.length, cn: z(0), mn: z(1), ew: z(2), alto: z(3), fl: z(4), viv: z(5), per: z(6), pz: z(7), ma: z(8), pal: v.p || 0, aj: v.x || 0 };
  return { rec: v.rec, cantos: z(0), mentiras: z(1), envidos: z(2), alto: z(3), flores: z(4), vivezas: z(5), premio: pm[0], pm: v.pm, top, total: v.t, g: v.g, contra: cierre(contra), junto: cierre(junto), bots: cierre(bots), lie: H.lie, ult: [...m].reverse(), viejas: H.v?.t || 0 };
}
