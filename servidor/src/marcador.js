// El marcador: las luces que certifica el servidor. Cada mesa anota acá cómo terminó cada partida, así el Top y los bares no dependen de lo que diga el celular de cada uno.
// Se arranca de una foto del Top (nadie pierde lo que ya tenía) y de ahí en más solo suman las partidas que arbitró el servidor.
import * as limpio from '../../src/limpio.js';
import { luces, ajuste, leer, POR_RIVAL, BOTS_DIA, hoy } from '../../src/top.js';
import { lunes } from './bares.js';
import { Quien } from './avisos.js';
const DIA = 864e5, GRACIA = Date.parse('2026-12-30T19:00:00-03:00'), TOPE = 400;
export class Marcador {
  constructor(ctx, env, cuenta) {
    this.ctx = ctx; this.sql = ctx.storage.sql; this.cuenta = cuenta; this.quien = new Quien(env); this.lista = null;
    this.sql.exec('CREATE TABLE IF NOT EXISTS jug(i TEXT PRIMARY KEY, l INTEGER, t INTEGER, g INTEGER, hum INTEGER)'); this.sql.exec('CREATE TABLE IF NOT EXISTS partida(i TEXT, m TEXT, t INTEGER, l INTEGER, r TEXT, PRIMARY KEY(i, m))'); this.sql.exec('CREATE TABLE IF NOT EXISTS vieja(i TEXT PRIMARY KEY, l INTEGER)'); this.sql.exec('CREATE TABLE IF NOT EXISTS foto(k INTEGER PRIMARY KEY, t INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS casa(i TEXT PRIMARY KEY, l INTEGER)'); this.sql.exec('CREATE TABLE IF NOT EXISTS decasa(i TEXT, m TEXT, t INTEGER, l INTEGER, PRIMARY KEY(i, m))');  this.sinInvitados();
  }
  // Una sola vez: hasta la 4.8 las partidas contra invitados sumaban como jugadas y ganadas. Se descuentan. Todas las que hay fueron ganadas (se mira en el respaldo antes de publicar) y ninguna dio luces.
  sinInvitados() {
    if (this.sql.exec('SELECT k FROM foto').toArray().map(x => x.k).join() !== '0') return; /* sin foto es un servidor nuevo, y no hay nada que descontar */ const I = "(r GLOB 'x[0-9]' OR r GLOB 'x[0-9]+x[0-9]')";
    this.ctx.storage.transactionSync(() => { for (const x of this.sql.exec(`SELECT i, COUNT(*) AS c FROM partida WHERE ${I} GROUP BY i`).toArray()) this.sql.exec('UPDATE jug SET t = MAX(0, t - ?), g = MAX(0, g - ?) WHERE i = ?', x.c, x.c, x.i); this.sql.exec('INSERT INTO foto VALUES(1, ?)', Date.now()); });
  }
  // La foto se saca una sola vez, con el pase del primero que llega.
  async foto(pase) {
    if (this.hecha || (this.hecha = !!this.sql.exec('SELECT 1 AS s FROM foto WHERE k = 0').toArray().length)) return true; const todo = await this.quien.lee('top', pase); if (!todo || typeof todo !== 'object') return false; if (this.sql.exec('SELECT 1 AS s FROM foto WHERE k = 0').toArray().length) return (this.hecha = true);
    for (const x of leer(todo)) this.sql.exec('INSERT INTO jug VALUES(?, ?, ?, ?, ?) ON CONFLICT(i) DO UPDATE SET l = l + excluded.l, t = t + excluded.t, g = g + excluded.g, hum = hum + excluded.hum', x.i, luces(x), x.t, x.g, x.hum); this.sql.exec('INSERT INTO foto VALUES(0, ?), (1, ?)', Date.now(), Date.now()); this.lista = null; return (this.hecha = true);
  }
  // ¿Este jugador es de quien trae el pase? Lo contestan las reglas de la base: la lista de amigos de cada uno solo la puede leer su dueño.
  async esDe(i, pase) { if (!limpio.id(i) || typeof pase !== 'string' || pase.length > 4000 || !/^[\w-]+\.[\w-]+\.[\w-]*$/.test(pase)) return false; const ok = await this.quien.puede('amigos/' + i, pase); if (ok) await this.llega(i, pase); return ok; }
  // Quien ya jugaba y no estaba en la foto (no había vuelto a abrir el juego) entraba con lo suyo, hasta un tope. Cerrado el 30/12/2026, con todos los que habían jugado ya certificados: ahora el que llega arranca de cero.
  async llega(i, pase) {
    try { await this.foto(pase); if (this.sql.exec('SELECT 1 AS s FROM jug WHERE i = ?', i).toArray().length) return; const x = Date.now() < GRACIA && leer({ [i]: await this.quien.lee('top/' + i, pase) })[0]; if (!x || !x.t || !this.hecha) return; const l = Math.min(TOPE, luces(x)); if (this.sql.exec('INSERT OR IGNORE INTO jug VALUES(?, ?, ?, ?, ?) RETURNING i', i, l, x.t, x.g, x.hum).toArray().length) this.sql.exec('INSERT OR REPLACE INTO vieja VALUES(?, ?)', i, l); this.lista = null; } catch (e) { console.warn('foto', String(e)); }
  }
  // x: { m partida, g ganó, pr insignias, viv vivezas, r rival, lv nivel si fue contra bots; inv si del otro lado no había nadie con jugador propio: no cuenta para nada, porque un invitado se crea en un segundo y puede ser uno mismo }
  anota(i, x) {
    if (!limpio.id(i) || typeof x.m !== 'string') return; const t = Date.now(), b = { t: 1, g: x.g ? 1 : 0, pr: Math.min(3, x.pr | 0), viv: Math.min(20, x.viv | 0) }; if (this.sql.exec('SELECT 1 AS s FROM partida WHERE i = ? AND m = ?', i, x.m).toArray().length) return;
    this.desde(); const n = x.lv ? 0 : this.sql.exec('SELECT COUNT(*) AS c FROM partida WHERE i = ? AND r = ? AND t >= ?', i, x.r, hoy(t)).one().c, lleno = x.lv && this.sql.exec("SELECT COALESCE(SUM(l), 0) AS s FROM partida WHERE i = ? AND r = '' AND t >= ?", i, hoy(t)).one().s >= BOTS_DIA, yo = String(x.r || '').split('+').includes(i), /* el mismo jugador de los dos lados */ l = yo || x.inv || x.nl || lleno || n >= POR_RIVAL ? 0 : luces({ ...b, aj: x.lv ? ajuste(b, x.lv, t) : 0 });
    this.sql.exec('INSERT INTO partida VALUES(?, ?, ?, ?, ?)', i, x.m, t, l, x.r || ''); if (x.inv || yo) return; this.sql.exec('INSERT INTO jug VALUES(?, ?, 1, ?, ?) ON CONFLICT(i) DO UPDATE SET l = l + excluded.l, t = t + 1, g = g + excluded.g, hum = hum + excluded.hum', i, l, b.g, x.lv ? 0 : b.g); this.sql.exec('DELETE FROM partida WHERE t < ?', t - 21 * DIA); this.sql.exec('DELETE FROM decasa WHERE t < ?', t - 21 * DIA); this.lista = null;
    this.ctx.waitUntil(this.cuenta('bares').luces(i).catch(e => console.warn('bar', String(e))));
  }
  de(i) { const l = this.sql.exec('SELECT l FROM jug WHERE i = ?', i).toArray()[0]?.l || 0, s = this.sql.exec('SELECT COALESCE(SUM(l), 0) AS s FROM partida WHERE i = ? AND t >= ?', i, lunes()).one().s; return { l, s }; }
  // Las luces ganadas con alguien del propio bar del otro lado son de quien las ganó, pero no del bar: si no, dos del mismo bar se turnan para ganar y lo suben solos.
  // Corre desde la primera partida que se anota con esta versión (el renglón sin nombre): lo de antes no se toca.
  desde() { this.sql.exec("INSERT OR IGNORE INTO casa VALUES('', ?)", Date.now()); return this.sql.exec("SELECT l FROM casa WHERE i = ''").one().l; }
  // gente: los del bar de i, hoy. Se mira cada vez, así que salir para jugar y volver a entrar tampoco sirve. Lo marcado queda marcado, aunque después cambien de bar.
  delBar(i, gente = []) {
    const otros = new Set(gente.filter(z => z !== i)); if (otros.size) { const desde = this.desde(); for (const p of this.sql.exec("SELECT m, t, l, r FROM partida WHERE i = ?1 AND l > 0 AND r <> '' AND t >= ?2 AND NOT EXISTS (SELECT 1 FROM decasa WHERE decasa.i = ?1 AND decasa.m = partida.m)", i, desde).toArray()) if (p.r.split('+').some(z => otros.has(z))) { this.sql.exec('INSERT INTO decasa VALUES(?, ?, ?, ?)', i, p.m, p.t, p.l); this.sql.exec('INSERT INTO casa VALUES(?, ?) ON CONFLICT(i) DO UPDATE SET l = l + excluded.l', i, p.l); } }
    return { ...this.de(i), cl: this.sql.exec('SELECT l FROM casa WHERE i = ?', i).toArray()[0]?.l || 0, cs: this.sql.exec('SELECT COALESCE(SUM(l), 0) AS s FROM decasa WHERE i = ? AND t >= ?', i, lunes()).one().s };
  }
  // Todos, para el Top: [luces, partidas, ganadas, ganadas a personas]. null: todavía no hay foto y no se puede comparar.
  todos() { if (!this.hecha && !this.sql.exec('SELECT 1 AS s FROM foto WHERE k = 0').toArray().length) return null; return (this.lista ||= Object.fromEntries(this.sql.exec('SELECT * FROM jug ORDER BY l DESC LIMIT 1000').toArray().map(x => [x.i, [x.l, x.t, x.g, x.hum]]))); }
  // Las luces viejas, que nadie certificó, tienen un solo tope por persona: juntar muchos perfiles no lo estira. Las ganadas en la mesa no se tocan.
  viejas(de, a) { const v = i => this.sql.exec('SELECT l FROM vieja WHERE i = ?', i).toArray()[0]?.l || 0, s = v(de) + v(a); if (!s) return; if (s > TOPE) this.sql.exec('UPDATE jug SET l = MAX(0, l - ?) WHERE i = ?', s - TOPE, a); this.sql.exec('INSERT OR REPLACE INTO vieja VALUES(?, ?), (?, 0)', a, Math.min(TOPE, s), de); }
  // Quien juntó dos perfiles suyos en una cuenta: lo certificado del viejo pasa al nuevo.
  async junta(de, a, pase) {
    if (de === a || !(await this.esDe(de, pase)) || !(await this.esDe(a, pase))) return false; const v = this.sql.exec('SELECT * FROM jug WHERE i = ?', de).toArray()[0]; if (!v || !(v.l || v.t)) return true;
    this.sql.exec('UPDATE jug SET l = 0, t = 0, g = 0, hum = 0 WHERE i = ?', de); /* el renglón queda, en cero: si se borrara, el perfil viejo podría volver a entrar con lo que diga su ficha y sumarse otra vez */ this.sql.exec('INSERT INTO jug VALUES(?, ?, ?, ?, ?) ON CONFLICT(i) DO UPDATE SET l = l + excluded.l, t = t + excluded.t, g = g + excluded.g, hum = hum + excluded.hum', a, v.l, v.t, v.g, v.hum); this.sql.exec('UPDATE OR IGNORE partida SET i = ? WHERE i = ?', a, de); this.viejas(de, a); this.sql.exec('DELETE FROM partida WHERE i = ?', de); this.sql.exec('INSERT INTO casa SELECT ?, l FROM casa WHERE i = ? ON CONFLICT(i) DO UPDATE SET l = l + excluded.l', a, de); this.sql.exec('DELETE FROM casa WHERE i = ?', de); this.sql.exec('UPDATE OR IGNORE decasa SET i = ? WHERE i = ?', a, de); this.sql.exec('DELETE FROM decasa WHERE i = ?', de); this.lista = null; return true;
  }
}
