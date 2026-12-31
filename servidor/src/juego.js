// Entrada del servidor del juego: arma mesas y pasa cada conexión a la suya. Las mesas no tocan Firebase; los avisos (avisos.js) solo leen, con el pase de quien pide.
import { Mesa, esSecreto } from './mesa.js';
import { Avisos } from './avisos.js';
import { Bares } from './bares.js';
import { Marcador } from './marcador.js';
import { Cola } from './cola.js';
import { deRed, prefijo } from './red.js';
import { saca, pon, hojas } from './copia.js';
import { DurableObject } from 'cloudflare:workers';
export { Mesa };
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789', FILAS = 85000, FILAS_RED = 30000, RESERVA = 40, POR_RED = 200, RAFAGA = 40, BALDE = 60; // el plan gratis deja escribir 100.000 filas por día. Cada mesa aparta unas pocas al armarse y va rindiendo las que gasta de verdad: armar mesas vacías a lo loco no come el día. Por red, bastante: toda una facultad sale a internet por la misma
const codigo = n => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 248 && s.length < n) s += ABC[b % 31]; return s; }; // sin sesgo: se descartan los bytes que no entran justo en las 31 letras
const corta = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
// Lleva la cuenta de salas y filas del día, para no agotar la cuota gratis: en total y por red.
export class Cuenta extends DurableObject {
  constructor(c, env) { super(c, env); this.sql = c.storage.sql; this.raf = new Map(); this.vacias = []; this.balde = { q: BALDE, t: Date.now() }; this.tope = +env.FILAS_RED || FILAS_RED; this.sql.exec('CREATE TABLE IF NOT EXISTS red(h TEXT PRIMARY KEY, n INTEGER, f INTEGER)'); this.sql.exec('CREATE TABLE IF NOT EXISTS sal(d TEXT PRIMARY KEY, v TEXT)'); this.sql.exec('CREATE TABLE IF NOT EXISTS gasto(d TEXT PRIMARY KEY, n INTEGER, f INTEGER)'); }
  // Por red también se cuenta, con una huella mezclada con una sal que se inventa cada día y se borra al siguiente: sirve para contar y no para saber de quién era.
  renueva(d) { if (this.d === d) return; let v = this.sql.exec('SELECT v FROM sal WHERE d = ?', d).toArray()[0]?.v; if (!v) { v = codigo(24); for (const t of ['sal', 'red']) this.sql.exec('DELETE FROM ' + t); this.sql.exec('INSERT INTO sal VALUES(?, ?)', d, v); } this.d = d; this.sal = v; }
  // Mesas nuevas entre todos: entran 60 de golpe y después una por segundo. Si en los últimos diez minutos quedaron más de 60 sin usar, alguien las está armando a propósito: una cada 12 segundos hasta que pare.
  entra() { const ya = Date.now(), b = this.balde; this.vacias = this.vacias.filter(x => ya - x[0] < 6e5); b.q = Math.min(BALDE, b.q + (ya - b.t) / (this.vacias.reduce((s, x) => s + x[1], 0) > 60 ? 12000 : 1000)); b.t = ya; if (b.q < 1) return false; b.q--; return true; }
  // Contesta las huellas de la red ('' si no se sabe), o null si ahora no puede armar más. A la red más grande (el /48 de IPv6) se le deja el triple.
  async puede(red) {
    const d = new Date().toISOString().slice(0, 10), ya = Date.now(); this.renueva(d); const l = await Promise.all((red ? red.split('.') : []).map(x => corta(this.sal + x)));
    if (this.raf.size > 3000) this.raf.clear(); for (const [i, h] of l.entries()) { const v = (this.raf.get(h) || []).filter(t => ya - t < 3e5), r = this.sql.exec('SELECT n, f FROM red WHERE h = ?', h).toArray()[0], z = i ? 3 : 1; this.raf.set(h, v); if (v.length >= RAFAGA * z || (r && (r.n >= POR_RED * z || r.f >= this.tope * z))) return null; }
    const f = this.sql.exec('SELECT f FROM gasto WHERE d = ?', d).toArray()[0]?.f || 0; if (f >= FILAS || !this.entra()) return null;
    for (const h of l) { this.raf.get(h)?.push(ya); this.sql.exec('INSERT INTO red VALUES(?, 1, ?) ON CONFLICT(h) DO UPDATE SET n = n + 1, f = f + excluded.f', h, RESERVA); } this.sql.exec('INSERT INTO gasto VALUES(?, 1, ?) ON CONFLICT(d) DO UPDATE SET n = n + 1, f = f + excluded.f', d, RESERVA); return l.join('.');
  }
  // Lo que gastó de verdad una mesa. La primera vez devuelve la reserva. Contesta 1 si no tiene que empezar más partidas (se está por acabar el día, o lo de su red) y 2 si su red se pasó lejos: esa mesa se cierra.
  gasto(filas, primera, red, vacia) {
    if (vacia) this.vacias.push([Date.now(), vacia]);
    const d = new Date().toISOString().slice(0, 10), mas = filas - (primera ? RESERVA : 0); this.renueva(d); const f = this.sql.exec('INSERT INTO gasto VALUES(?, 0, ?) ON CONFLICT(d) DO UPDATE SET f = MAX(0, f + ?) RETURNING f', d, filas, mas).one().f, r = Math.max(0, ...(red ? red.split('.') : []).map((h, i) => this.sql.exec('INSERT INTO red VALUES(?, 0, ?) ON CONFLICT(h) DO UPDATE SET f = MAX(0, f + ?) RETURNING f', h, filas, mas).one().f / (i ? 3 : 1)));
    return r >= this.tope * 1.3 ? 2 : r >= this.tope || f >= 92000 ? 1 : 0;
  }
  // Los bares tienen su propia hoja. Las demás no pasan por acá.
  hoja(n) { return this.env.CUENTA.get(this.env.CUENTA.idFromName(n)); }
  get losBares() { return (this.bares ||= new Bares(this.ctx, this.env, (l, x) => this.hoja('avisos').avisaA(l, x), (i, pase) => this.hoja('marcador').lucesDe(i, pase))); }
  get elMarcador() { return (this.marca ||= new Marcador(this.ctx, this.env, n => this.hoja(n))); }
  luces(i, x) { this.losBares.ponLuces(i, x); }
  async lucesDe(i, pase) { if (pase) await this.elMarcador.llega(i, pase); return this.elMarcador.de(i); }
  esDe(i, pase) { return this.elMarcador.esDe(i, pase); }
  anota(i, x) { this.elMarcador.anota(i, x); }
  marcadorTodos() { return this.elMarcador.todos(); }
  marcadorJunta(de, a, pase) { return this.elMarcador.junta(de, a, pase); }
  async avisaA(l, x) { this.avisos ||= new Avisos(this.sql, this.env); for (const i of l) await this.avisos.manda(i, x, 2); }
  // La cola de los que buscan partida también tiene la suya.
  get laCola() { return (this.cola ||= new Cola(this.ctx, async (yo, red) => { const s = codigo(12), h = await this.hoja('cuenta').puede(red); return h !== null && (await mesa(this.env, s).crear(s, yo, null, 1, h)) ? s : null; })); }
  gente(x, e, red) { return this.laCola.cuenta(x, e, red); }
  chau(x) { this.laCola.seVa(x); }
  // Cada hoja arma sus tablas antes de sacar o poner.
  tablas(h) { if (h === 'marcador') this.elMarcador; else if (h === 'bares') this.losBares; else this.avisos ||= new Avisos(this.sql, this.env); }
  sacaTodo(h) { this.tablas(h); return saca(this.sql, h); }
  ponTodo(h, x) { this.tablas(h); const r = pon(this.ctx, h, x); if (this.marca) { this.marca.lista = null; this.marca.hecha = false; } return r; }
  esCuenta(t) { return (this.avisos ||= new Avisos(this.sql, this.env)).quien.uid(t); }
  deLaCola(w) { return !!w.deserializeAttachment()?.cola; }
  fetch(q) { return new URL(q.url).pathname === '/busca' ? this.laCola.entra(q.headers.get('CF-Connecting-IP') || '') : this.losBares.entra(); }
  webSocketMessage(w, t) { return this.deLaCola(w) ? this.laCola.mensaje(w, t) : this.losBares.mensaje(w, t); }
  webSocketClose(w) { if (!this.deLaCola(w)) this.losBares.cierra(w); }
  webSocketError(w) { if (!this.deLaCola(w)) this.losBares.cierra(w); }
  barDe(i) { const g = this.losBares.miBar(i), b = g && this.losBares.uno('SELECT id, n, e FROM bar WHERE id = ?', g.b); return b ? { ...b, rol: g.rol } : null; }
  aviso(que, x, ip) { return (this.avisos ||= new Avisos(this.sql, this.env)).pide(que, x, ip); }
}
const mesa = (env, s) => env.MESA.get(env.MESA.idFromName(s)), esSala = s => typeof s === 'string' && /^[a-z2-9]{12}$/.test(s);
export default {
  async fetch(q, env) {
    const u = new URL(q.url), o = q.headers.get('Origin'), ok = String(env.ORIGENES || '').split(' ').includes(o), cab = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'Origin', ...(ok ? { 'access-control-allow-origin': o } : {}) }, json = (x, status = 200) => Response.json(x, { status, headers: cab });
    if (!ok) return json({ error: 'origen' }, 403); // solo la página del juego
    try {
      if (u.pathname === '/sala' && q.method === 'POST') {
        const t = await q.text(); let x; try { x = t.length <= 500 && JSON.parse(t); } catch { /* pedido roto */ } if (!x || !esSecreto(x.yo)) return json({ error: 'pedido' }, 400);
        const red = await env.CUENTA.get(env.CUENTA.idFromName('cuenta')).puede(await deRed(q.headers.get('CF-Connecting-IP'))); if (red === null) return json({ error: 'tope' }, 429);
        const s = codigo(12); await mesa(env, s).crear(s, x.yo, x.o, 0, red); if (esSala(x.vieja)) await mesa(env, x.vieja).cerrar(x.yo); return json({ sala: s });
      }
      if (u.pathname === '/mesa') { const s = u.searchParams.get('s'); if (!esSala(s) || q.headers.get('Upgrade') !== 'websocket') return json({ error: 'pedido' }, 400); return mesa(env, s).fetch(q); }
      if (u.pathname === '/busca') { if (q.headers.get('Upgrade') !== 'websocket') return json({ error: 'pedido' }, 400); return env.CUENTA.get(env.CUENTA.idFromName('cola')).fetch(q); }
      if (u.pathname === '/gente') { const h = env.CUENTA.get(env.CUENTA.idFromName('cola')), x = u.searchParams.get('x'); if (u.searchParams.get('e') === 'chau') { await h.chau(x); return json({}); } return json(await h.gente(x, u.searchParams.get('e'), prefijo(q.headers.get('CF-Connecting-IP')))); }
      if (u.pathname === '/bar') { if (q.headers.get('Upgrade') !== 'websocket') return json({ error: 'pedido' }, 400); return env.CUENTA.get(env.CUENTA.idFromName('bares')).fetch(q); }
      if (u.pathname === '/bar/de') { const i = u.searchParams.get('i'); if (!/^[a-z0-9]{8}$/.test(i || '')) return json({ error: 'pedido' }, 400); return json({ b: await env.CUENTA.get(env.CUENTA.idFromName('bares')).barDe(i) }); }
      if (u.pathname === '/luces') {
        const h = env.CUENTA.get(env.CUENTA.idFromName('marcador')); if (q.method === 'GET') return json({ l: await h.marcadorTodos() });
        const t = await q.text(); let x = null; try { x = t.length <= 7000 && JSON.parse(t); } catch { /* pedido roto */ } if (!x || typeof x !== 'object') return json({ error: 'pedido' }, 400); return (await h.marcadorJunta(x.de, x.a, x.t)) ? json({ ok: 1 }) : json({ error: 'luces' }, 403);
      }
      if (u.pathname === '/respaldo' && q.method === 'POST') { // solo el dueño del juego, con su cuenta
        const t = await q.text(); let x = null; try { x = t.length < 2e7 && JSON.parse(t); } catch { /* pedido roto */ } const h = n => env.CUENTA.get(env.CUENTA.idFromName(n)); if (!x || !env.DUENO || (await h('avisos').esCuenta(x.t)) !== env.DUENO) return json({ error: 'respaldo' }, 403);
        if (!x.pone) return json({ v: 1, t: Date.now(), ...Object.fromEntries(await Promise.all(hojas.map(async n => [n, await h(n).sacaTodo(n)]))) });
        if (env.RESTAURA !== 'si') return json({ error: 'cerrado' }, 403); const r = {}; for (const n of hojas) r[n] = await h(n).ponTodo(n, x.pone[n]); return json(r);
      }
      const av = /^\/aviso\/(clave|si|no|va|pedi)$/.exec(u.pathname)?.[1];
      if (av && q.method === (av === 'clave' ? 'GET' : 'POST')) {
        let x = {}; if (av !== 'clave') { const t = await q.text(); x = null; try { x = t.length <= 7000 && JSON.parse(t); } catch { /* pedido roto */ } if (!x || typeof x !== 'object') return json({ error: 'pedido' }, 400); }
        const r = await env.CUENTA.get(env.CUENTA.idFromName('avisos')).aviso(av, x, prefijo(q.headers.get('CF-Connecting-IP'))); return r.mal ? json({ error: 'aviso' }, r.mal) : json(r);
      }
    } catch (e) { console.error(e); return json({ error: 'servidor' }, 500); }
    return json({ error: 'no existe' }, 404);
  },
};
