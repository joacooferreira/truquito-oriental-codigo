// Los bares, del lado del celular: la conexión con el servidor (servidor/src/bares.js) y sus pantallas. Lo que escriben los demás se muestra siempre como texto.
/* global SERVIDOR */
import { cortado, CORTADO } from './llega.js';
import * as limpio from './limpio.js';
import { cartel, dibujo, arma, lee, FORMAS, DIBUJOS, COLORES, FONDOS, NADA } from './cartel.js';
const URL0 = typeof SERVIDOR === 'string' ? SERVIDOR : '', CUPO = 20, ROL = { 1: 'Parroquiano', 2: 'Mozo', 3: 'Patrón' }, TIPO = { a: 'Abierto', p: 'Con pedido', c: 'Con invitación' }, MIN = [0, 50, 100, 150, 250, 500, 1200, 2500, 4500, 7500];
export const hay = !!URL0;
let G, ws = null, lista = false, abriendo = null, nro = 0, reint = 0, tR = 0, sordo = 0; const van = new Map();
export const B = { yo: '', bar: null, inv: [], desde: 0, l: 0 };
const $ = s => document.querySelector(s), miles = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), son = (n, a, b) => `${miles(n)} ${n === 1 ? a : b}`, fallo = t => Object.assign(new Error(t), { claro: t });

// ---------- Limpieza de lo que llega ----------
const obj = x => x !== null && typeof x === 'object', ent = (x, d = 0) => (Number.isInteger(x) && x >= 0 && x < 1e14 ? x : d), idBar = b => (typeof b === 'string' && /^[a-z2-9]{6}$/.test(b) ? b : '');
const quien = x => (obj(x) && limpio.id(x.i) ? { i: x.i, n: limpio.texto(x.n, 14) || 'Sin nombre', k: limpio.personaje(x.k), rol: ROL[x.rol] ? x.rol : 1, l: ent(x.l), s: ent(x.s), on: !!x.on } : null);
const msj = m => (obj(m) && ['', 'a', 'm'].includes(m.q) && limpio.id(m.i) ? { id: ent(m.id), i: m.i, n: limpio.texto(m.n, 14) || 'Sin nombre', k: limpio.personaje(m.k), q: m.q, x: m.q === 'm' ? limpio.codigo(m.x) || '' : limpio.texto(m.x, 200), t: ent(m.t) } : null);
const unBar = x => (obj(x) && idBar(x.id) ? { id: x.id, n: limpio.texto(x.n, 18) || 'Sin nombre', d: limpio.texto(x.d, 90), e: limpio.cartel(x.e) || NADA, tipo: TIPO[x.tipo] ? x.tipo : 'a', min: ent(x.min), c: ent(x.c), l: ent(x.l), s: ent(x.s), gente: (Array.isArray(x.gente) ? x.gente : []).map(quien).filter(Boolean).slice(0, CUPO), ...(obj(x.yo) ? { yo: { rol: ROL[x.yo.rol] ? x.yo.rol : 1, av: !!x.yo.av } } : {}), pide: (Array.isArray(x.pide) ? x.pide : []).map(quien).filter(Boolean), ...(Array.isArray(x.chat) ? { chat: x.chat.map(msj).filter(Boolean) } : {}), inv: !!x.inv, pedi: !!x.pedi } : null);
const invis = l => (Array.isArray(l) ? l : []).filter(x => obj(x) && idBar(x.id)).map(x => ({ id: x.id, n: limpio.texto(x.n, 18), e: limpio.cartel(x.e) || NADA, de: limpio.texto(x.de, 14) }));
const pon = x => { const b = unBar(x); if (b && !b.chat) b.chat = B.bar?.id === b.id ? B.bar.chat : []; B.bar = b?.yo ? b : null; };

// ---------- Conexión ----------
const SIN = 'No hay conexión con los bares';
const cuelga = (id, x) => { const p = van.get(id); if (!p) return; van.delete(id); clearTimeout(p.t); 'mal' in x ? p.no(fallo(limpio.texto(x.mal, 120))) : p.si(x.r); };
const manda = (q, x) => new Promise((si, no) => { const id = ++nro; van.set(id, { si, no, t: setTimeout(() => cuelga(id, { mal: 'El servidor no contesta. Probá de nuevo.' }), 9000) }); ws.send(JSON.stringify({ ...x, id, q })); });
function abre() {
  return (abriendo ||= (async () => {
    const db = await G.conBase(), t = await db.pase(); await new Promise((si, no) => {
      const w = (ws = new WebSocket(URL0.replace(/^http/, 'ws') + '/bar')), tope = setTimeout(() => { w.close(); no(fallo(SIN)); }, 9000); w.onopen = () => { clearTimeout(tope); si(); };
      w.onmessage = e => { if (w !== ws) return; if (e.data === 'eco') { clearTimeout(sordo); sordo = 0; return; } let m; try { m = JSON.parse(e.data); } catch { return; } if (obj(m)) m.id ? cuelga(m.id, m) : llega(m); };
      w.onclose = () => { clearTimeout(tope); no(fallo(SIN)); if (w !== ws) return; ws = null; lista = false; clearTimeout(sordo); sordo = 0; for (const id of [...van.keys()]) cuelga(id, { mal: 'Se cortó la conexión. Probá de nuevo.' }); if ((B.bar || $('#bares').open) && G.conCuenta() && !document.hidden) { clearTimeout(tR); tR = setTimeout(() => sigue(), Math.min(30000, 1500 * 2 ** reint++)); } };
    });
    const { n, k } = G.mio(), r = await manda('hola', { t, n, k }); if (!obj(r) || !limpio.id(r.yo)) throw fallo('No se pudo entrar'); reint = 0; lista = true; Object.assign(B, { yo: r.yo, desde: ent(r.desde), l: ent(r.l), inv: invis(r.inv) }); pon(r.bar); pinta();
  })().finally(() => { abriendo = null; }));
}
async function pide(q, x = {}) { if (!lista || ws?.readyState !== 1) await abre(); return manda(q, x); }
const sigue = () => { if (hay && G.conCuenta() && !lista && !abriendo) abre().catch(async e => { console.warn(e); pinta(e.claro || SIN); if ((!e.claro || e.claro === SIN) && $('#bares').open && (await cortado()) && !lista) pinta(CORTADO); }); };
// Lo que llega solo no puede cortar a quien está escribiendo: ahí se actualiza nada más el botón del inicio.
const repinta = () => (est.v === 'edita' || document.activeElement?.id === 'bBusca' || (est.v === 'bar' && B.bar && est.t === 'top') ? aviso() : pinta());
function llega(m) {
  if (m.t === 'bar') { const era = B.bar?.id; pon(m.x); if (B.bar && era !== B.bar.id) { B.inv = []; G.toast(`Ya sos de ${B.bar.n}`); est.v = 'bar'; return pinta(); } repinta(); }
  else if (m.t === 'chat') { const x = msj(m.m); if (!x || !B.bar || B.bar.chat.some(y => y.id === x.id)) return; B.bar.chat.push(x); if (B.bar.chat.length > 200) B.bar.chat.shift(); if (veoChat()) { leido(); charla(); } else if (est.v === 'bar') repinta(); aviso(); }
  else if (m.t === 'borra' && B.bar) { B.bar.chat = B.bar.chat.filter(x => x.id !== m.m); if (veoChat()) charla(); }
  else if (m.t === 'inv') { B.inv = invis(m.l); repinta(); }
  else if (m.t === 'fuera') { G.toast(`Te sacaron de ${B.bar?.n || 'tu bar'}`); B.bar = null; est.v = 'bar'; pinta(); }
}
// De qué bar es alguien, para su perfil. null: de ninguno.
const sabidos = new Map();
export async function barDe(i) { if (!hay || !limpio.id(i)) return null; const y = sabidos.get(i); if (y && Date.now() - y.t < 6e4) return y.b; const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { const r = await fetch(`${URL0}/bar/de?i=${i}`, { signal: c.signal }), { b } = await r.json(), z = b && idBar(b.id) ? { id: b.id, n: limpio.texto(b.n, 18), e: limpio.cartel(b.e) || NADA, rol: ROL[b.rol] ? b.rol : 0 } : null; if (!r.ok) throw Error('bar ' + r.status); sabidos.set(i, { b: z, t: Date.now() }); return z; } finally { clearTimeout(t); } }

// ---------- Pantallas ----------
const est = { v: 'bar', t: 'chat', o: 's', b: '', ver: null, tabla: null, ed: null, abierto: '', sale: 0 };
const el = (t, c, x) => { const d = document.createElement(t); if (c) d.className = c; if (x !== undefined) d.textContent = x; return d; }, boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.onclick = () => f(b); return b; }, dib = (e, c = '') => { const s = el('span', 'cbar ' + c); s.innerHTML = cartel(e); return s; };
const hace = f => async b => { b.disabled = true; try { await f(b); } catch (e) { console.warn(e); G.toast(e.claro || 'No se pudo. Probá de nuevo.'); } b.disabled = false; };
// Lo que no se deshace pide dos toques.
const seguro = (t, t2, c, f) => boton(t, c, b => { if (b.dataset.s !== '1') { b.dataset.s = '1'; b.textContent = t2; setTimeout(() => { if (b.isConnected) { b.dataset.s = ''; b.textContent = t; } }, 4000); return; } hace(f)(b); });
const segs = (l, va, f, n) => { const s = el('div', 'seg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', n); for (const [k, t] of l) { const b = boton(t, '', () => f(k)); b.setAttribute('aria-pressed', k === va); s.append(b); } return s; };
const veoChat = () => $('#bares').open && est.v === 'bar' && est.t === 'chat' && !!B.bar && !!$('#barChat');
const nuevos = () => (B.bar ? B.bar.chat.filter(m => m.q !== 'a' && m.i !== B.yo && m.id > (G.store.get('barLeido', 0) || 0)).length : 0), leido = () => { const u = B.bar?.chat.at(-1)?.id; if (u && u > G.store.get('barLeido', 0)) G.store.set('barLeido', u); };
export function aviso() { const n = nuevos(), p = B.bar?.yo?.rol >= 2 ? B.bar.pide.length : 0, i = B.inv.length; $('#mBaC').innerHTML = B.bar ? cartel(B.bar.e) : cartel('abakb'); $('#mBaS').textContent = B.bar ? B.bar.n : 'Armá tu barra'; $('#mBares .nov').hidden = !(n || p || i); }
function cabeza(b, chica) { const c = el('div', 'bCab'), d = el('div'); d.append(el('b', '', b.n)); if (b.d) d.append(el('small', '', b.d)); c.append(dib(b.e, chica ? '' : 'gr'), d); return c; }
const numeros = b => { const d = el('div', 'nums n3'), u = (n, t) => { const q = el('div'); q.append(el('strong', '', n), el('span', '', t)); d.append(q); }; u(miles(b.s), 'luces esta semana'); u(miles(b.l), 'luces en total'); u(`${b.c} de ${CUPO}`, 'parroquianos'); return d; };
const como = b => `${TIPO[b.tipo]}${b.tipo !== 'c' && b.min ? `, desde ${son(b.min, 'luz', 'luces')}` : ''}`;
export function pinta(mal) {
  if (!G) return; aviso(); const D = $('#bares'); if (!D.open) return; const C = $('#bCuerpo'), foco = document.activeElement?.id, escr = $('#bTxt')?.value, abajo = D.classList.contains('charla'); C.replaceChildren(); D.classList.remove('charla'); $('#bAtras').hidden = est.v === 'bar'; $('#bTit').textContent = est.v === 'edita' ? (B.bar ? 'Cambiar el bar' : 'Fundar un bar') : est.v === 'ver' ? 'El bar' : B.bar ? 'Tu bar' : 'Bares';
  if (!G.conCuenta()) { C.append(el('p', '', G.caida() ? 'Se cerró tu sesión en este dispositivo. Entrá de nuevo y volvés a tu bar.' : G.linkBar() ? 'Te pasaron un link para entrar a un bar. Entrá o creá tu cuenta y lo ves enseguida.' : 'Un bar es tu barra: hasta 20 amigos con cartel propio, chat y mesas. Hace falta una cuenta.')); C.append(boton(G.caida() ? 'Volver a entrar' : 'Entrar o crear cuenta', 'big', () => { D.close(); G.entrar(); })); return; }
  if (!lista) { C.append(el('p', 'nadie', mal || 'Abriendo la puerta…')); if (mal) C.append(boton('Probar de nuevo', 'big', () => { pinta(); sigue(); })); return; }
  if (est.v === 'edita') return edita(C); if (est.v === 'ver') return ver(C);
  if (!B.bar) return calle(C);
  const n = nuevos(); C.append(cabeza(B.bar, est.t === 'chat'), segs([['chat', n && est.t !== 'chat' ? `Chat (${n})` : 'Chat'], ['gente', B.bar.pide.length ? `Gente (${B.bar.pide.length})` : 'Gente'], ['top', 'Top']], est.t, k => { est.t = k; est.abierto = ''; if (k === 'top') est.tabla = null; pinta(); }, 'Qué ver del bar'));
  if (est.t === 'chat') { D.classList.add('charla'); mostrador(C); if (escr) $('#bTxt').value = escr; if (foco === 'bTxt') $('#bTxt').focus(); if (!abajo) $('#barChat').scrollTop = 1e6; } else if (est.t === 'gente') gente(C); else top(C);
}
// Sin bar: invitaciones, fundar y la lista de todos.
function calle(C) {
  if (B.inv.length) { const u = el('ul', 'ami bl'); for (const i of B.inv) { const l = el('li', 'on2'), d = el('div'); d.append(el('b', '', i.n), el('small', '', `${i.de} te invita`)); l.append(dib(i.e), d, boton('Ver', 'big', () => abreBar(i.id)), boton('No', 'big quiet', hace(async () => { B.inv = invis(await pide('noinv', { b: i.id })); pinta(); }))); u.append(l); } C.append(u); }
  const f = el('div', 'bFunda'); f.append(dib('cublf', 'gr'), el('p', '', 'Juntá a tu barra, poné el cartel y peleá el Top de los bares.'), boton('Fundar un bar', 'big', () => { est.ed = null; est.v = 'edita'; pinta(); })); C.append(f, el('h3', '', 'O entrá a uno')); top(C);
}
async function traer() { const v = (est.pedido = {}); try { const l = await pide('lista', { o: est.o, b: est.b }); if (v !== est.pedido) return; est.tabla = (Array.isArray(l) ? l : []).map(unBar).filter(Boolean); } catch (e) { if (v !== est.pedido) return; est.tabla = e.claro || 'No se pudo cargar la lista'; } const d = $('#bTabla'); if (d) tabla(d); }
function top(C) {
  C.append(segs([['s', 'Esta semana'], ['l', 'De siempre']], est.o, k => { est.o = k; est.tabla = null; pinta(); }, 'Qué tabla ver')); const b = el('input', 'busca'); b.id = 'bBusca'; b.type = 'search'; b.maxLength = 18; b.placeholder = 'Buscar un bar'; b.setAttribute('aria-label', 'Buscar un bar'); b.value = est.b; let t; b.oninput = () => { est.b = b.value; clearTimeout(t); t = setTimeout(traer, 350); }; C.append(b); const d = el('div'); d.id = 'bTabla'; C.append(d); tabla(d); if (!est.tabla) traer();
  C.append(el('p', 'hint', est.o === 's' ? 'Suma las luces que ganaron sus parroquianos desde el lunes. Las que se ganan entre ellos son de cada uno, no del bar.' : 'Suma las luces de sus parroquianos. Las que se ganan entre ellos son de cada uno, no del bar.'));
}
function tabla(d) {
  d.replaceChildren(); const l = est.tabla; if (!l) return d.append(el('p', 'nadie', 'Cargando…')); if (typeof l === 'string') return d.append(el('p', 'nadie', l)); if (!l.length) return d.append(el('p', 'nadie', est.b ? 'No hay ningún bar con ese nombre.' : 'Todavía no hay bares. Podés fundar el primero.'));
  const u = el('ol', 'ami bl'), mas = G.deA(u, l.map((b, i) => [b, i]), 15, ([b, i]) => { const x = el('li', b.id === B.bar?.id ? 'esMio' : ''), a = boton('', 'bFil', () => (b.id === B.bar?.id ? ((est.v = 'bar'), (est.t = 'gente'), pinta()) : abreBar(b.id))), m = el('span', 'm'); m.append(el('b', '', b.n), el('small', '', `${b.c} de ${CUPO}, ${como(b).toLowerCase()}`)); const p = el('span', 'lzB'); p.append(el('strong', '', miles(b[est.o])), el('small', '', b[est.o] === 1 ? 'luz' : 'luces')); a.append(el('em', '', i + 1), dib(b.e), m, p); x.append(a); return x; }); d.append(u, mas);
}
async function abreBar(id) { est.v = 'ver'; est.ver = null; if (!$('#bares').open) $('#bares').showModal(); pinta(); try { if (!lista) await abre(); if (B.bar?.id === id) return abrir('gente'); est.ver = unBar(await pide('ver', { b: id })); } catch (e) { est.v = 'bar'; G.toast(e.claro || 'No se pudo abrir ese bar'); } pinta(); $('#bares').scrollTop = 0; }
export const verBar = abreBar;
function ver(C) {
  const b = est.ver; if (!b) return C.append(el('p', 'nadie', 'Buscando…')); C.append(cabeza(b), numeros(b), el('p', 'hint', como(b) + '.'));
  if (B.bar?.id === b.id) C.append(boton('Ir a tu bar', 'big', () => { est.v = 'bar'; pinta(); })); else if (B.bar) C.append(el('p', 'hint', `Para entrar acá, primero salí de ${B.bar.n}.`));
  else if (b.c >= CUPO) C.append(el('p', 'nadie', 'Está lleno.')); else if (b.pedi) C.append(el('p', 'nadie', 'Ya pediste entrar. Falta que te contesten.')); else if (!b.inv && b.tipo === 'c') C.append(el('p', 'nadie', 'Se entra solo con invitación.')); else if (!b.inv && B.l < b.min) C.append(el('p', 'nadie', `Te faltan ${son(b.min - B.l, 'luz', 'luces')} para entrar.`));
  else C.append(boton(!b.inv && b.tipo === 'p' ? 'Pedir para entrar' : 'Entrar al bar', 'big', hace(async () => { const r = await pide('entra', { b: b.id }); if (r?.pedi) { b.pedi = true; G.toast('Pedido enviado'); } else { pon(r); B.inv = []; est.v = 'bar'; est.t = 'chat'; } pinta(); })));
  C.append(el('h3', '', 'Quiénes son')); const u = el('ul', 'ami'); for (const g of b.gente) u.append(fila(g)); C.append(u);
}
const fila = (g, ...x) => { const l = el('li', g.on ? 'on' : ''), i = el('div'), m = el('div'); i.innerHTML = G.cara(g.k); m.append(G.nombre(g.i, g.n, g.k), el('small', '', `${ROL[g.rol]}, ${son(g.l, 'luz', 'luces')}`)); l.append(i.firstChild, m, ...x); return l; };
// ---------- Gente ----------
// Agregar de amigo desde el bar. En la fila va corto; en Opciones, entero. Null: ya son amigos, o todavía no se sabe.
const amigar = (g, corto) => {
  const X = G.amigos.A, i = g.i; if (i === B.yo || !X.listo || X.amigos[i]) return null; const me = !!X.piden[i], ya = !me && !!X.pedi[i];
  const b = boton(me ? (corto ? 'Aceptar' : 'Aceptar como amigo') : ya ? (corto ? 'Enviada' : 'Solicitud enviada') : corto ? 'Agregar' : 'Agregar de amigo', 'big quiet amg', hace(() => G.agrega(i, { n: g.n, k: g.k }).catch(e => { throw e.claro ? e : fallo('No se pudo mandar. Probá de nuevo.'); }))); b.disabled = ya; b.setAttribute('aria-label', `${me ? 'Aceptar como amigo a' : ya ? 'Solicitud enviada a' : 'Agregar de amigo a'} ${g.n}`); return b;
};
let firma = ''; const firmaDe = () => { const X = G.amigos.A; return [X.listo, X.amigos, X.piden, X.pedi].map(x => (obj(x) ? Object.keys(x).sort().join() : x)).join('|'); };
// Cambió algo entre amigos: si se está mirando la gente del bar, los botones se ponen al día.
export const amistad = () => { if (!G || !lista || !$('#bares').open || est.v !== 'bar' || est.t !== 'gente' || !B.bar) return; const f = firmaDe(); if (f !== firma) pinta(); };
// Los puestos se suben de a uno. El último es el propio: se pasa el bar, y se pregunta aparte.
const patron = g => { $('#paT').textContent = `¿Pasarle el bar a ${g.n}?`; $('#paP').textContent = `${g.n} pasa a ser el Patrón y vos quedás de Mozo. Después, solo ${g.n} te lo puede devolver.`; const b = $('#paSi'); b.disabled = false; b.onclick = () => hace(async () => { await pide('rol', { i: g.i, rol: 3 }); est.abierto = ''; $('#patron').close(); G.toast(`${g.n} ahora es el Patrón`); })(b); $('#patron').showModal(); };
function gente(C) {
  const b = B.bar, yo = b.yo; firma = firmaDe(); G.traePedi(); C.append(numeros(b));
  C.append(boton('Pasar el link del bar', 'big', () => G.pasaLink('#bar=' + b.id, `Vení a mi bar en Truquito Oriental: ${b.n}`, 'Link copiado')), el('p', 'hint', b.tipo === 'c' ? 'El bar está cerrado: con el link lo ven, pero entran solo los invitados.' : b.tipo === 'p' ? 'El que lo toca ve el bar y pide para entrar.' : 'El que lo toca ve el bar y entra.'));
  if (b.pide.length) { C.append(el('h3', '', 'Quieren entrar')); const u = el('ul', 'ami'); for (const p of b.pide) { const f = fila(p, boton('Aceptar', 'big', hace(() => pide('contesta', { i: p.i, si: 1 }))), boton('No', 'big quiet', hace(() => pide('contesta', { i: p.i, si: 0 })))); f.querySelector('small').textContent = son(p.l, 'luz', 'luces'); f.classList.add('on2'); u.append(f); } C.append(u); }
  C.append(el('h3', '', `En el bar${b.gente.some(g => g.on && g.i !== B.yo) ? `, ${b.gente.filter(g => g.on).length} en línea` : ''}`)); const u = el('ul', 'ami');
  for (const g of b.gente) {
    const puede = g.i !== B.yo && yo.rol >= 2 && g.rol < yo.rol, f = fila(g, ...(puede ? [boton('Opciones', 'big quiet', () => { est.abierto = est.abierto === g.i ? '' : g.i; pinta(); })] : [amigar(g, 1)].filter(Boolean))); if (g.i === B.yo) f.classList.add('esMio'); u.append(f);
    if (puede && est.abierto === g.i) { const o = el('li', 'opcG'); if (yo.rol === 3) { const pon = r => hace(() => pide('rol', { i: g.i, rol: r })); o.append(...(g.rol === 2 ? [boton('Ascender a Patrón', 'big quiet', () => patron(g)), boton('Bajar a Parroquiano', 'big quiet', pon(1))] : [boton('Ascender a Mozo', 'big quiet', pon(2))])); } const am = amigar(g); if (am) o.append(am); o.append(seguro('Sacarlo', `¿Sacar a ${g.n}? Tocá de nuevo`, 'big quiet', async () => { est.abierto = ''; await pide('saca', { i: g.i }); })); u.append(o); }
  } C.append(u);
  if (yo.rol >= 2 && b.c < CUPO) { const l = Object.entries(G.amigos.A.amigos).filter(([i]) => !b.gente.some(g => g.i === i)); C.append(el('h3', '', 'Invitar amigos')); if (!l.length) C.append(el('p', 'hint', 'Tus amigos que no estén en el bar aparecen acá.')); else { const v = el('ul', 'ami'); for (const [i, x] of l) { const f = fila({ i, ...x, rol: 1, l: 0 }, boton(est.inv?.[i] ? 'Invitado' : 'Invitar', 'big', hace(async z => { await pide('invita', { i, t: await (await G.conBase()).pase() }); (est.inv ??= {})[i] = 1; G.toast(`Le avisamos a ${x.n}`); z.textContent = 'Invitado'; }))); f.querySelector('small').remove(); f.classList.add('on2'); v.append(f); } C.append(v); } }
  { const f = el('label', 'row'), s = el('span', '', 'Avisarme cuando armen mesa'), c = el('input', 'sw'); c.type = 'checkbox'; c.checked = yo.av; c.onchange = async () => { try { await pide('avisame', { v: c.checked ? 1 : 0 }); yo.av = c.checked; } catch (e) { c.checked = yo.av; G.toast(e.claro || 'No se pudo'); } }; f.append(s, c); C.append(f); }
  C.append(el('p', 'hint', `${como(b)}.`)); if (yo.rol === 3) C.append(boton('Cambiar el bar', 'big quiet', () => { est.ed = null; est.v = 'edita'; pinta(); $('#bares').scrollTop = 0; })); C.append(seguro('Salir del bar', b.c === 1 ? 'El bar se cierra y se borra. Tocá de nuevo' : '¿Salir? Tocá de nuevo', 'lnk', async () => { await pide('sale'); B.bar = null; est.tabla = null; est.t = 'chat'; pinta(); }));
}
// ---------- Chat ----------
const cuando = t => { const d = new Date(t), h = new Date(), hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return d.toDateString() === h.toDateString() ? hm : `${['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d.getDay()]} ${hm}`; };
function charla() {
  const C = $('#barChat'); if (!C) return; const pegado = C.scrollHeight - C.scrollTop - C.clientHeight < 90, l = B.bar.chat; C.replaceChildren(); if (!l.some(m => m.q !== 'a')) C.append(el('p', 'nadie', 'Nadie dijo nada todavía.')); let ant = null;
  for (const m of l) {
    if (m.q === 'a') { C.append(el('p', 'av', `${m.n} ${m.x}`)); ant = null; continue; } const mio = m.i === B.yo, sigo = ant && ant.i === m.i && m.t - ant.t < 3e5 && !m.q && !ant.q, d = el('div', 'ms' + (mio ? ' yo' : '') + (sigo ? ' sg' : '')); if (!mio && !sigo) { const c = el('div'); c.innerHTML = G.cara(m.k); d.append(c.firstChild); }
    const g = el('div', 'gl'); if (!mio && !sigo) g.append(G.nombre(m.i, m.n, m.k)); if (m.q === 'm') { const viva = Date.now() - m.t < 9e5 && m.x; g.classList.add('mesa'); g.append(el('strong', '', mio ? 'Armaste mesa' : 'Armó mesa')); if (viva) g.append(mio ? el('small', '', 'Esperando a que alguien se siente') : boton('Sentarme', 'big', () => { $('#bares').close(); G.irSala(m.x); })); else g.append(el('small', '', 'Ya pasó')); } else g.append(el('span', '', m.x)); g.append(el('time', '', cuando(m.t)));
    if (!m.q && (mio || B.bar.yo.rol >= 2)) { const b = seguro('Borrar', '¿Seguro?', 'bo', () => pide('borra', { m: m.id })); b.setAttribute('aria-label', `Borrar el mensaje de ${mio ? 'vos' : m.n}`); g.append(b); g.onclick = e => { if (e.target.closest('button')) return; const y = g.classList.contains('ab'); C.querySelectorAll('.ab').forEach(z => z.classList.remove('ab')); if (!y) g.classList.add('ab'); }; } d.append(g); C.append(d); ant = m;
  } if (pegado) C.scrollTop = 1e6;
}
function mostrador(C) {
  const c = el('div'); c.id = 'barChat'; c.setAttribute('role', 'log'); C.append(c); charla(); leido(); aviso(); const p = el('div', 'bPie'), f = el('form'), i = el('input'), b = el('button', '', 'Enviar'); i.id = 'bTxt'; i.maxLength = 200; i.autocomplete = 'off'; i.placeholder = 'Escribí algo'; i.setAttribute('aria-label', 'Mensaje'); f.append(i, b);
  f.onsubmit = async e => { e.preventDefault(); const x = i.value.trim(); if (!x) return; i.value = ''; $('#barChat').scrollTop = 1e6; try { await pide('chat', { x }); } catch (z) { const q = $('#bTxt'); if (q && !q.value) q.value = x; G.toast(z.claro || 'No se mandó. Probá de nuevo.'); } };
  const m = el('div', 'bMesa'), uno = () => m.replaceChildren(boton('Armar mesa y avisar al bar', 'big', () => { const v = (o, t) => boton(t, 'big', hace(async () => { const s = await G.armaSala(o); if (!s) return; $('#bares').close(); await pide('mesa', { s, yo: G.secreto() }); G.toast('Le avisamos al bar'); })); m.replaceChildren(v('1g', '1 contra 1'), v('2g', '2 contra 2'), boton('No', 'big quiet', uno)); })); uno(); p.append(m, f); C.append(p);
}
// ---------- Fundar y cambiar ----------
function edita(C) {
  const b = B.bar, E = (est.ed ??= { ...lee(b ? b.e : arma({ f: Math.random() * 6 | 0, d: Math.random() * 24 | 0, a: Math.random() * 12 | 0, b: 3, p: Math.random() * 6 | 0 })), n: b?.n || '', de: b?.d || '', tipo: b?.tipo || 'a', min: b?.min || 0 }); if (!b && E.a === E.b) E.b = 5;
  const v = el('div', 'bVista'), cu = el('div', 'bEd'), nom = el('b'); const mira = () => { const s = v.querySelector('.cbar'), z = dib(arma(E), 'xl'); s ? s.replaceWith(z) : v.prepend(z); nom.textContent = E.n || 'Tu bar'; }; v.append(nom); C.append(v);
  const campo = (t, x) => { const l = el('label', 'campo'); l.append(el('span', '', t), x); return l; }, i = el('input'); i.maxLength = 18; i.value = E.n; i.autocomplete = 'off'; i.placeholder = 'Como La Escondida'; i.oninput = () => { E.n = limpio.texto(i.value, 18); mira(); }; const de = el('input'); de.maxLength = 90; de.value = E.de; de.autocomplete = 'off'; de.placeholder = 'Una línea que lo cuente'; de.oninput = () => { E.de = limpio.texto(de.value, 90); };
  C.append(campo('Nombre', i), campo('Lema', de)); const grupo = (t, cl, l, k) => { cu.append(el('h3', '', t)); const g = el('div', 'bOps ' + cl); g.setAttribute('role', 'group'); g.setAttribute('aria-label', t); l.forEach(([nm, h], j) => { const o = el('button'); o.type = 'button'; o.setAttribute('aria-label', nm); o.setAttribute('aria-pressed', E[k] === j); o.innerHTML = h; o.onclick = () => { E[k] = j; g.querySelectorAll('button').forEach((q, w) => q.setAttribute('aria-pressed', w === j)); mira(); formas(); }; g.append(o); }); cu.append(g); return g; };
  let gf, gp; const formas = () => { gf?.querySelectorAll('button').forEach((q, j) => { q.innerHTML = cartel(arma({ ...E, f: j }), 'fondo'); }); gp?.querySelectorAll('button').forEach((q, j) => { q.innerHTML = cartel(arma({ ...E, p: j }), 'fondo'); }); };
  grupo('Dibujo', 'dibs', DIBUJOS.map((t, j) => [t, dibujo(j)]), 'd'); gf = grupo('Forma', 'fors', FORMAS.map(t => [t, '']), 'f'); const col = COLORES.map(([t, c]) => [t, `<i style="background:${c}"></i>`]); grupo('Color', 'cols', col, 'a'); grupo('Segundo color', 'cols', col, 'b'); gp = grupo('Fondo', 'fors', FONDOS.map(t => [t, '']), 'p'); formas(); mira(); C.append(cu);
  cu.append(el('h3', '', 'Quién puede entrar')); const tp = el('div'), pt = () => { tp.replaceChildren(segs([['a', 'Cualquiera'], ['p', 'Con pedido'], ['c', 'Invitados']], E.tipo, k => { E.tipo = k; pt(); }, 'Quién puede entrar'), el('p', 'hint', { a: 'Entra el que quiera, hasta llenar los 20 lugares.', p: 'Piden entrar, y contestan el Patrón o los Mozos.', c: 'Entran solo los amigos que inviten el Patrón o los Mozos.' }[E.tipo])); if (E.tipo !== 'c') { const s = el('select'); s.id = 'bMin'; for (const m of MIN.includes(E.min) ? MIN : [...MIN, E.min].sort((x, y) => x - y)) { const o = el('option', '', m ? `Desde ${miles(m)}` : 'Sin mínimo'); o.value = m; s.append(o); } s.value = E.min; s.onchange = () => { E.min = +s.value; }; tp.append(campo('Luces para entrar', s)); } }; pt(); cu.append(tp);
  cu.append(boton(b ? 'Guardar los cambios' : 'Fundar el bar', 'big', hace(async () => { const x = { n: E.n, d: E.de, e: arma(E), tipo: E.tipo, min: E.min }; if (E.n.trim().length < 3) { i.focus(); throw fallo('Ponele un nombre de al menos 3 letras'); } if (b) await pide('cambia', x); else { pon(await pide('funda', x)); est.t = 'chat'; } est.ed = null; est.v = 'bar'; if (b) est.t = 'gente'; pinta(); $('#bares').scrollTop = 0; G.toast(b ? 'Cambios guardados' : `Abrió ${B.bar?.n || 'tu bar'}`); })));
}
// ---------- Enchufe con el resto del juego ----------
export const atras = () => { if (est.v === 'bar') return false; est.v = 'bar'; est.ed = null; pinta(); return true; };
export function abrir(t) { est.v = 'bar'; if (t) est.t = t; est.tabla = null; if (!$('#bares').open) $('#bares').showModal(); reint = 0; pinta(); sigue(); }
export const prende = () => { if (hay && !lista && !abriendo && !ws && G.conCuenta() && !document.hidden && !prende.ya) { prende.ya = true; sigue(); } }; // al abrir el juego, una vez: para saber de qué bar es y si hay mensajes
export function cierra() { const w = ws; ws = null; lista = false; w?.close(); Object.assign(B, { bar: null, inv: [], yo: '' }); G.store.quita('barLeido'); }
export function armar(g) {
  G = g; if (!hay) { $('#mBares').hidden = true; $('#mBares').parentElement.classList.add('sinbar'); return; } aviso(); $('#mBares').onclick = () => abrir(); $('#bAtras').onclick = atras;
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (veoChat()) { leido(); aviso(); } if (!lista && (B.bar || $('#bares').open)) { reint = 0; sigue(); } });
  setInterval(() => { if (ws?.readyState !== 1 || !lista || sordo || document.hidden) return; ws.send('eco'); sordo = setTimeout(() => { sordo = 0; ws?.close(); }, 8000); }, 40000);
}
