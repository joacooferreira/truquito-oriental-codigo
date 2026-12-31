// Los bares: grupos de hasta 20 con cartel propio, chat, mesas y dos tablas (la semana y de siempre). Viven en otra hoja de la clase Cuenta, igual que los avisos.
// Cada uno está en un solo bar. Quién es quién y cuántas luces tiene se lee de Firebase con el pase de quien entra; acá nunca se escribe allá.
import * as limpio from '../../src/limpio.js';
import { Quien } from './avisos.js';
export const CUPO = 20; const DIA = 864e5, BARES = 500, CHAT = 200, PATRON = 3, MOZO = 2, ROL = [1, 2, 3], ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const nuevoId = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => ABC[b % 31]).join(''), esBar = b => (typeof b === 'string' && /^[a-z2-9]{6}$/.test(b) ? b : '');
const llano = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
// Los lunes a las 0 de Uruguay empieza la semana.
export const lunes = (t = Date.now()) => { const d = new Date(t - 108e5), n = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - n) + 108e5; };
class No extends Error {} const no = t => { throw new No(t); };
export class Bares {
  constructor(ctx, env, avisa, certifica) {
    this.certifica = certifica; // las luces de cada uno las dice el marcador, no su celular
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('eco', 'eco')); this.ctx = ctx; this.sql = ctx.storage.sql; this.env = env; this.avisa = avisa; this.quien = new Quien(env); this.frena = new Map(); const q = s => this.sql.exec(s);
    q('CREATE TABLE IF NOT EXISTS bar(id TEXT PRIMARY KEY, n TEXT, ll TEXT UNIQUE, d TEXT, e TEXT, tipo TEXT, min INTEGER, t INTEGER)');
    q('CREATE TABLE IF NOT EXISTS gente(i TEXT PRIMARY KEY, b TEXT, rol INTEGER, n TEXT, k TEXT, t INTEGER, l INTEGER, s INTEGER, w INTEGER, av INTEGER)'); q('CREATE INDEX IF NOT EXISTS gente_b ON gente(b)'); q('CREATE TABLE IF NOT EXISTS casa(i TEXT PRIMARY KEY, l INTEGER, s INTEGER, w INTEGER)'); // las luces de cada uno que no cuentan para el bar: las que ganó contra gente del mismo bar
    q('CREATE TABLE IF NOT EXISTS pide(b TEXT, i TEXT, n TEXT, k TEXT, l INTEGER, t INTEGER, PRIMARY KEY(b, i))'); q('CREATE TABLE IF NOT EXISTS invita(b TEXT, i TEXT, de TEXT, t INTEGER, PRIMARY KEY(b, i))'); q('CREATE TABLE IF NOT EXISTS fuera(b TEXT, i TEXT, t INTEGER, PRIMARY KEY(b, i))');
    q('CREATE TABLE IF NOT EXISTS charla(id INTEGER PRIMARY KEY AUTOINCREMENT, b TEXT, i TEXT, n TEXT, k TEXT, q TEXT, x TEXT, t INTEGER)'); q('CREATE INDEX IF NOT EXISTS charla_b ON charla(b, id)');
  }
  uno = (s, ...a) => this.sql.exec(s, ...a).toArray()[0]; todos = (s, ...a) => this.sql.exec(s, ...a).toArray();
  va(k, n, ms) { const h = Date.now(); if (this.frena.size > 5000) this.frena.clear(); let f = this.frena.get(k); if (!f || h - f.t > ms) this.frena.set(k, (f = { t: h, n: 0 })); return ++f.n <= n; }
  // ---------- Conexión ----------
  entra() { const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); b.serializeAttachment({}); return new Response(null, { status: 101, webSocket: a }); }
  datos = w => w.deserializeAttachment() || {};
  de = i => this.ctx.getWebSockets().filter(w => w.readyState === 1 && this.datos(w).i === i);
  di(i, x) { const t = JSON.stringify(x); for (const w of this.de(i)) try { w.send(t); } catch { /* se fue */ } }
  async mensaje(w, t) {
    const a = this.datos(w), f = this.frena.get(w) || { n: 0, t: Date.now() }; if (Date.now() - f.t > 1e4) Object.assign(f, { n: 0, t: Date.now() }); f.n++; this.frena.set(w, f); if (f.n > 60) return w.close(4008, 'freno');
    if (typeof t !== 'string' || t.length > 7000) return; let x; try { x = JSON.parse(t); } catch { return; } if (!x || typeof x !== 'object') return; const id = Number.isInteger(x.id) ? x.id : 0;
    try {
      if (x.q === 'hola') { const r = await this.hola(w, x); return w.send(JSON.stringify({ id, r })); }
      if (!a.i) return w.close(4009, 'hola'); if (!Object.hasOwn(HACE, x.q)) return; w.send(JSON.stringify({ id, r: (await HACE[x.q].call(this, a, x)) ?? 1 }));
    } catch (e) { if (!(e instanceof No)) console.error(e); try { w.send(JSON.stringify({ id, mal: e instanceof No ? e.message : 'No se pudo. Probá de nuevo.' })); } catch { /* se fue */ } }
  }
  cierra(w) { this.frena.delete(w); const { i } = this.datos(w); w.serializeAttachment({}); if (i && !this.de(i).length) this.refresca(this.miBar(i)?.b); }
  async hola(w, x) {
    const i = await this.quien.es(x.t); if (!i) no('Entrá con tu cuenta'); const n = limpio.texto(x.n, 14).trim() || 'Sin nombre', k = limpio.personaje(x.k), z = await this.certifica(i, x.t, this.companeros(i)), { l } = z; w.serializeAttachment({ i, n, k, l });
    if (this.va('h' + i, 40, 36e5)) this.sql.exec('UPDATE gente SET n = ?1, k = ?2, l = ?3, s = ?4, w = ?5 WHERE i = ?6 AND (n <> ?1 OR k <> ?2 OR l <> ?3 OR s <> ?4 OR w <> ?5)', n, k, l, z.s, lunes(), i); const g = this.miBar(i); if (g) { this.ponCasa(i, z); this.refresca(g.b, i); } return { yo: i, desde: lunes(), l, bar: g ? this.estado(g.b, i, true) : null, inv: this.invitas(i) };
  }
  companeros = i => { const g = this.miBar(i); return g ? this.todos('SELECT i FROM gente WHERE b = ?', g.b).map(x => x.i) : []; };
  async alDia(i) { if (this.miBar(i)) this.ponLuces(i, await this.certifica(i, undefined, this.companeros(i))); }
  ponCasa(i, { cl = 0, cs = 0 }) { const w = lunes(), c = this.uno('SELECT * FROM casa WHERE i = ?', i); if (c ? c.l === cl && c.s === cs && c.w === w : !cl && !cs) return false; this.sql.exec('INSERT OR REPLACE INTO casa VALUES(?, ?, ?, ?)', i, cl, cs, w); return true; }
  ponLuces(i, { l, s, cl, cs }) { const g = this.miBar(i), w = lunes(); if (!g) return; const c = this.ponCasa(i, { cl, cs }); if (!c && g.l === l && g.s === s && g.w === w) return; this.sql.exec('UPDATE gente SET l = ?, s = ?, w = ? WHERE i = ?', l, s, w, i); this.refresca(g.b); }
  invitas = i => this.todos('SELECT invita.b AS id, bar.n, bar.e, invita.de FROM invita JOIN bar ON bar.id = invita.b WHERE invita.i = ? AND invita.t > ? ORDER BY invita.t DESC LIMIT 10', i, Date.now() - 14 * DIA);
  miBar = i => this.uno('SELECT * FROM gente WHERE i = ?', i);
  // ---------- Lo que se ve ----------
  tablas(donde = '', ...a) { return this.todos(`SELECT bar.id, bar.n, bar.d, bar.e, bar.tipo, bar.min, COUNT(gente.i) AS c, COALESCE(SUM(MAX(0, gente.l - COALESCE(casa.l, 0))), 0) AS l, COALESCE(SUM(CASE WHEN gente.w = ?1 THEN MAX(0, gente.s - CASE WHEN casa.w = ?1 THEN casa.s ELSE 0 END) ELSE 0 END), 0) AS s FROM bar JOIN gente ON gente.b = bar.id LEFT JOIN casa ON casa.i = gente.i ${donde.replace('?', '?2')} GROUP BY bar.id`, lunes(), ...a); }
  gente = b => { const w = lunes(); return this.todos('SELECT i, n, k, rol, t, l, CASE WHEN w = ? THEN s ELSE 0 END AS s FROM gente WHERE b = ? ORDER BY l DESC, t', w, b).map(g => ({ ...g, on: this.de(g.i).length ? 1 : 0 })); };
  estado(b, i, chat) {
    const [r] = this.tablas('WHERE bar.id = ?', b); if (!r) return null; const yo = this.miBar(i); const m = { ...r, gente: this.gente(b) };
    if (yo?.b === b) { m.yo = { rol: yo.rol, av: yo.av }; if (yo.rol >= MOZO) m.pide = this.todos('SELECT i, n, k, l FROM pide WHERE b = ? ORDER BY t LIMIT 50', b); if (chat) m.chat = this.todos('SELECT id, i, n, k, q, x, t FROM charla WHERE b = ? AND t > ? ORDER BY id DESC LIMIT ?', b, Date.now() - 7 * DIA, CHAT).reverse(); } return m;
  }
  refresca(b, menos) { if (!b) return; for (const { i } of this.todos('SELECT i FROM gente WHERE b = ?', b)) if (i !== menos && this.de(i).length) this.di(i, { t: 'bar', x: this.estado(b, i) }); }
  // q: '' mensaje de alguien, 'a' aviso del bar, 'm' mesa armada (x es la sala)
  dice(b, a, q, x) {
    const t = Date.now(), { id } = this.uno('INSERT INTO charla(b, i, n, k, q, x, t) VALUES(?, ?, ?, ?, ?, ?, ?) RETURNING id', b, a.i, a.n, a.k, q, x, t), m = { id, i: a.i, n: a.n, k: a.k, q, x, t };
    if (id % 20 === 0) { this.sql.exec('DELETE FROM charla WHERE t < ?', t - 7 * DIA); this.sql.exec('DELETE FROM charla WHERE b = ? AND id NOT IN (SELECT id FROM charla WHERE b = ? ORDER BY id DESC LIMIT ?)', b, b, CHAT); }
    for (const g of this.todos('SELECT i FROM gente WHERE b = ?', b)) this.di(g.i, { t: 'chat', m }); return m;
  }
  // ---------- Entrar y salir ----------
  sienta(b, p, rol = 1) {
    if (this.miBar(p.i)) no('Ya está en un bar'); if (this.uno('SELECT COUNT(*) AS c FROM gente WHERE b = ?', b).c >= CUPO) no('Ese bar está lleno');
    this.sql.exec('INSERT INTO gente VALUES(?, ?, ?, ?, ?, ?, ?, 0, 0, 1)', p.i, b, rol, p.n, p.k, Date.now(), p.l || 0); this.sql.exec('DELETE FROM pide WHERE i = ?', p.i); this.sql.exec('DELETE FROM invita WHERE i = ?', p.i); this.sql.exec('DELETE FROM fuera WHERE b = ? AND i = ?', b, p.i);
    this.ctx.waitUntil(Promise.all(this.companeros(p.i).map(i => this.alDia(i))).catch(e => console.warn('luces', String(e)))); /* a todos: lo que ya habían jugado con el que entra deja de contar para el bar */ if (rol < PATRON) this.dice(b, p, 'a', 'entró al bar'); this.refresca(b, p.i);
  }
  levanta(g, que) {
    this.sql.exec('DELETE FROM gente WHERE i = ?', g.i); const quedan = this.todos('SELECT i, n, k, rol FROM gente WHERE b = ? ORDER BY rol DESC, t LIMIT 1', g.b);
    if (!quedan.length) { for (const t of ['pide', 'invita', 'fuera', 'charla']) this.sql.exec(`DELETE FROM ${t} WHERE b = ?`, g.b); this.sql.exec('DELETE FROM bar WHERE id = ?', g.b); return; }
    this.dice(g.b, g, 'a', que); if (g.rol === PATRON) { this.sql.exec('UPDATE gente SET rol = ? WHERE i = ?', PATRON, quedan[0].i); this.dice(g.b, quedan[0], 'a', 'ahora es el Patrón'); } this.refresca(g.b);
  }
  mio(a, rol = 1) { const g = this.miBar(a.i); if (!g) no('No estás en ningún bar'); if (g.rol < rol) no(rol === PATRON ? 'Eso lo hace solo el Patrón' : 'Eso lo hacen el Patrón y los Mozos'); return g; }
  pasa(l, x) { this.ctx.waitUntil(this.avisa(l, x).catch(e => console.warn('aviso bar', String(e)))); }
  ficha(x) { const n = limpio.texto(x.n, 18).trim().replace(/\s+/g, ' '), ll = llano(n), e = limpio.cartel(x.e); if (ll.length < 3) no('El nombre necesita al menos 3 letras'); if (!e || !['a', 'p', 'c'].includes(x.tipo)) no('Falta algo del bar'); return { n, ll, e, d: limpio.texto(x.d, 90).trim(), tipo: x.tipo, min: Number.isInteger(x.min) ? Math.max(0, Math.min(30000, x.min)) : 0 }; }
}
const HACE = {
  lista(a, x) { const o = x.o === 's' ? 's' : 'l', b = llano(limpio.texto(x.b, 18)), l = b ? this.tablas("WHERE bar.ll LIKE ? ESCAPE '!'", `%${b}%`) : this.tablas(); return l.sort((p, q) => q[o] - p[o] || q.c - p.c || (p.n < q.n ? -1 : 1)).slice(0, 100); },
  ver(a, x) { const b = esBar(x.b), m = b && this.estado(b, a.i); if (!m) no('Ese bar ya no existe'); m.inv = !!this.uno('SELECT 1 AS s FROM invita WHERE b = ? AND i = ? AND t > ?', b, a.i, Date.now() - 14 * DIA); m.pedi = !!this.uno('SELECT 1 AS s FROM pide WHERE b = ? AND i = ?', b, a.i); return m; },
  funda(a, x) {
    if (this.miBar(a.i)) no('Primero tenés que salir de tu bar'); const f = this.ficha(x); if (this.uno('SELECT 1 AS s FROM bar WHERE ll = ?', f.ll)) no('Ya hay un bar con ese nombre'); if (this.uno('SELECT COUNT(*) AS c FROM bar').c >= BARES) no('No entran más bares por ahora'); if (!this.va('f' + a.i, 5, DIA)) no('Fundaste muchos bares hoy. Probá mañana.');
    const id = nuevoId(); this.sql.exec('INSERT INTO bar VALUES(?, ?, ?, ?, ?, ?, ?, ?)', id, f.n, f.ll, f.d, f.e, f.tipo, f.min, Date.now()); this.sienta(id, a, PATRON); this.dice(id, a, 'a', 'abrió el bar'); return this.estado(id, a.i, true);
  },
  cambia(a, x) { const g = this.mio(a, PATRON), f = this.ficha(x); if (this.uno('SELECT 1 AS s FROM bar WHERE ll = ? AND id <> ?', f.ll, g.b)) no('Ya hay un bar con ese nombre'); this.sql.exec('UPDATE bar SET n = ?, ll = ?, d = ?, e = ?, tipo = ?, min = ? WHERE id = ?', f.n, f.ll, f.d, f.e, f.tipo, f.min, g.b); this.refresca(g.b); },
  async entra(a, x) {
    const id = esBar(x.b), b = id && this.uno('SELECT * FROM bar WHERE id = ?', id); if (!b) no('Ese bar ya no existe'); if (this.miBar(a.i)) no('Primero tenés que salir de tu bar'); if (!this.va('e' + a.i, 30, 36e5)) no('Esperá un rato para probar de nuevo');
    if (!this.uno('SELECT 1 AS s FROM invita WHERE b = ? AND i = ? AND t > ?', id, a.i, Date.now() - 14 * DIA)) { // con invitación se entra siempre
      if (this.uno('SELECT 1 AS s FROM fuera WHERE b = ? AND i = ? AND t > ?', id, a.i, Date.now() - DIA)) no('Te sacaron de ese bar. Probá mañana, o que te inviten.'); if (b.tipo === 'c') no('A ese bar se entra solo con invitación'); if ((await this.certifica(a.i)).l < b.min) no(`Para entrar hacen falta ${b.min} luces`);
      if (b.tipo === 'p') { if (this.uno('SELECT COUNT(*) AS c FROM pide WHERE b = ?', id).c >= 50) no('Ese bar tiene muchos pedidos. Probá más tarde.'); const ya = this.uno('SELECT 1 AS s FROM pide WHERE b = ? AND i = ?', id, a.i); this.sql.exec('INSERT OR REPLACE INTO pide VALUES(?, ?, ?, ?, ?, ?)', id, a.i, a.n, a.k, a.l, Date.now()); this.refresca(id); if (!ya) this.pasa(this.todos('SELECT i FROM gente WHERE b = ? AND rol >= ?', id, MOZO).map(g => g.i), { q: 'pidebar', n: a.n, b: b.n }); return { pedi: 1 }; }
    }
    this.sienta(id, a); return this.estado(id, a.i, true);
  },
  sale(a) { this.levanta(this.mio(a), 'se fue del bar'); },
  contesta(a, x) { const g = this.mio(a, MOZO), i = limpio.id(x.i), p = i && this.uno('SELECT * FROM pide WHERE b = ? AND i = ?', g.b, i); if (!p) no('Ese pedido ya no está'); if (!x.si) { this.sql.exec('DELETE FROM pide WHERE b = ? AND i = ?', g.b, i); return this.refresca(g.b); } if (this.miBar(i)) { this.sql.exec('DELETE FROM pide WHERE i = ?', i); this.refresca(g.b); no('Ya entró a otro bar'); } this.sienta(g.b, p); this.di(i, { t: 'bar', x: this.estado(g.b, i, true) }); this.pasa([i], { q: 'sosbar', b: this.uno('SELECT n FROM bar WHERE id = ?', g.b).n }); },
  saca(a, x) { const g = this.mio(a, MOZO), p = this.miBar(limpio.id(x.i) || ''); if (!p || p.b !== g.b || p.i === a.i) no('Ya no está en el bar'); if (p.rol >= g.rol) no('A ese no lo podés sacar'); this.sql.exec('INSERT OR REPLACE INTO fuera VALUES(?, ?, ?)', g.b, p.i, Date.now()); this.levanta(p, 'quedó afuera del bar'); this.di(p.i, { t: 'fuera' }); },
  rol(a, x) { const g = this.mio(a, PATRON), p = this.miBar(limpio.id(x.i) || ''); if (!p || p.b !== g.b || p.i === a.i || !ROL.includes(x.rol)) no('Ya no está en el bar'); if (x.rol === PATRON && p.rol !== MOZO) no('Primero ascendelo a Mozo'); this.sql.exec('UPDATE gente SET rol = ? WHERE i = ?', x.rol, p.i); if (x.rol === PATRON) this.sql.exec('UPDATE gente SET rol = ? WHERE i = ?', MOZO, a.i); this.dice(g.b, p, 'a', x.rol === PATRON ? 'ahora es el Patrón' : x.rol === MOZO ? 'ahora es Mozo' : 'volvió a ser Parroquiano'); this.refresca(g.b); },
  async invita(a, x) { const g = this.mio(a, MOZO), i = limpio.id(x.i); if (!i || typeof (await this.quien.lee(`amigos/${a.i}/${i}`, x.t)) !== 'string') no('Solo podés invitar a tus amigos'); if (this.miBar(i)?.b === g.b) no('Ya está en el bar'); if (!this.va('i' + a.i, 30, 36e5)) no('Invitaste a muchos. Esperá un rato.'); const ya = this.uno('SELECT 1 AS s FROM invita WHERE b = ? AND i = ? AND t > ?', g.b, i, Date.now() - DIA); this.sql.exec('INSERT OR REPLACE INTO invita VALUES(?, ?, ?, ?)', g.b, i, a.n, Date.now()); this.di(i, { t: 'inv', l: this.invitas(i) }); if (!ya) this.pasa([i], { q: 'invbar', n: a.n, b: this.uno('SELECT n FROM bar WHERE id = ?', g.b).n }); },
  noinv(a, x) { this.sql.exec('DELETE FROM invita WHERE b = ? AND i = ?', esBar(x.b), a.i); return this.invitas(a.i); },
  chat(a, x) { const g = this.mio(a), t = limpio.texto(x.x, 200).trim(); if (!t) return; if (!this.va('c' + a.i, 8, 1e4)) no('Más despacio, parroquiano'); this.dice(g.b, a, '', t); },
  async mesa(a, x) { this.mio(a); const s = limpio.codigo(x.s); if (!s) no('Esa mesa no existe'); if (!this.va('n' + a.i, 20, 6e5)) no('Esperá un rato para probar de nuevo'); if (!(await this.env.MESA.get(this.env.MESA.idFromName(s)).delBar(x.yo, a.i))) no('Solo se avisa de una mesa tuya que no empezó'); const g = this.mio(a); if (!this.va('m' + a.i, 1, 6e4)) no('Ya avisaste recién. Esperá un minuto.'); this.dice(g.b, a, 'm', s); this.pasa(this.todos('SELECT i FROM gente WHERE b = ? AND i <> ? AND av = 1', g.b, a.i).map(y => y.i), { q: 'mesa', n: a.n, s, b: this.uno('SELECT n FROM bar WHERE id = ?', g.b).n }); },
  borra(a, x) { const g = this.mio(a), m = this.uno('SELECT * FROM charla WHERE id = ? AND b = ?', Number.isInteger(x.m) ? x.m : 0, g.b); if (!m) return; if (m.q || (m.i !== a.i && g.rol < MOZO)) no('Eso lo hacen el Patrón y los Mozos'); this.sql.exec('DELETE FROM charla WHERE id = ?', m.id); for (const y of this.todos('SELECT i FROM gente WHERE b = ?', g.b)) this.di(y.i, { t: 'borra', m: m.id }); },
  avisame(a, x) { this.mio(a); this.sql.exec('UPDATE gente SET av = ? WHERE i = ?', x.v ? 1 : 0, a.i); },
};
