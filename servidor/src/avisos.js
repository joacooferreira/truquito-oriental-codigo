// Avisos al celular cuando un amigo invita, con el juego cerrado (Web Push). Viven en una sola hoja de la clase Cuenta, para no sumar una clase nueva: así volver atrás es publicar lo de antes.
// La clave que firma los avisos la inventa el servidor la primera vez y no sale de acá: no está en el código ni en ningún archivo.
// Quién es cada uno y si son amigos no lo decide esto: se lee de Firebase con el pase de quien pide, y contestan las mismas reglas de siempre.
import * as limpio from '../../src/limpio.js';
const DIA = 864e5, TOPE = 3000, JUEGO = 'https://joacooferreira.github.io/truquito-oriental/';
// Solo se le escribe a los servicios de avisos de los navegadores: si no, cualquiera podría usar este servidor para pegarle a otra página.
const CASILLA = /^https:\/\/(fcm\.googleapis\.com|jmt17\.google\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[\x21-\x7e]{1,900}$/;
const u8 = s => new TextEncoder().encode(s), junta = (...a) => { const r = new Uint8Array(a.reduce((t, x) => t + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const hkdf = async (sal, clave, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, await crypto.subtle.importKey('raw', clave, 'HKDF', false, ['deriveBits']), n * 8));
// RFC 8291: solo el celular que se anotó puede leer el aviso; ni Apple ni Google ven qué dice.
export async function cifra(texto, p, a) {
  const suya = de64(p), sal = crypto.getRandomValues(new Uint8Array(16)), par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), mia = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const comun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', suya, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, par.privateKey, 256)), ikm = await hkdf(de64(a), comun, junta(u8('WebPush: info\0'), suya, mia), 32);
  const k = await crypto.subtle.importKey('raw', await hkdf(sal, ikm, u8('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await hkdf(sal, ikm, u8('Content-Encoding: nonce\0'), 12);
  return junta(sal, new Uint8Array([0, 0, 16, 0, 65]), mia, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, junta(u8(texto), new Uint8Array([2])))));
}
// Quién pide, según Firebase: el jugador de la cuenta de ese pase. Un pase trucho, vencido o de invitado no lee nada.
export class Quien {
  constructor(env) { this.env = env; }
  async lee(p, t) { const r = await fetch(`${this.env.BASE}/${p}.json?auth=${t}`, { redirect: 'manual' }); return r.ok ? r.json() : null; }
  // ¿La base le deja leer eso a quien trae el pase? No importa qué dice, solo si puede.
  async puede(p, t) { const r = await fetch(`${this.env.BASE}/${p}.json?shallow=true&auth=${t}`, { redirect: 'manual' }); r.body?.cancel(); return r.ok; }
  // El uid de la cuenta, comprobado: la base solo contesta si el pase es bueno y es de esa cuenta.
  async uid(t) { let u; try { u = typeof t === 'string' && /^[\w-]+\.[\w-]+\.[\w-]*$/.test(t) && t.length < 4000 && JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch { /* roto */ } return typeof u === 'string' && /^\w{1,128}$/.test(u) && (await this.puede('cuentas/' + u, t)) ? u : null; }
  async es(t) { let u; try { u = /^[\w-]+\.[\w-]+\.[\w-]*$/.test(t) && t.length < 4000 && JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch { /* roto */ } return typeof u === 'string' && /^\w{1,128}$/.test(u) ? limpio.id(await this.lee(`cuentas/${u}/i`, t)) : null; }
}
export class Avisos {
  constructor(sql, env) { this.sql = sql; this.env = env; this.quien = new Quien(env); this.frena = new Map(); sql.exec('CREATE TABLE IF NOT EXISTS aviso(e TEXT PRIMARY KEY, i TEXT, p TEXT, a TEXT, t INTEGER)'); sql.exec('CREATE INDEX IF NOT EXISTS aviso_i ON aviso(i)'); sql.exec('CREATE TABLE IF NOT EXISTS firma(k INTEGER PRIMARY KEY, v TEXT)'); sql.exec('CREATE TABLE IF NOT EXISTS mandados(d TEXT PRIMARY KEY, n INTEGER)'); sql.exec('CREATE TABLE IF NOT EXISTS freno(k TEXT PRIMARY KEY, d INTEGER, n INTEGER)');
    sql.exec('CREATE TABLE IF NOT EXISTS solicitud(de TEXT, a TEXT, n TEXT, k TEXT, t INTEGER, PRIMARY KEY(de, a))'); // las que mandó cada uno: Firebase no deja que quien pide las vuelva a leer
    try { sql.exec('ALTER TABLE aviso ADD COLUMN v INTEGER DEFAULT 1'); } catch { /* ya está */ } } // v: qué avisos entiende ese aparato. Con 1 (la 3.5), solo la invitación a jugar
  firma() { return (this.par ||= (async () => {
    let v = this.sql.exec('SELECT v FROM firma WHERE k = 0').toArray()[0]?.v; if (!v) { const n = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']); v = JSON.stringify({ s: await crypto.subtle.exportKey('jwk', n.privateKey), p: b64(await crypto.subtle.exportKey('raw', n.publicKey)) }); this.sql.exec('INSERT OR IGNORE INTO firma VALUES(0, ?)', v); }
    const { s, p } = JSON.parse(v); return { p, s: await crypto.subtle.importKey('jwk', s, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) };
  })().catch(e => { this.par = null; throw e; })); }
  // Hasta n veces cada ms milisegundos. En memoria: si el servidor se duerme, empieza de cero, y para lo que cuesta alcanza.
  va(k, n, ms) { const h = Date.now(); if (this.frena.size > 5000) this.frena.clear(); let f = this.frena.get(k); if (!f || h - f.t > ms) this.frena.set(k, (f = { t: h, n: 0 })); return ++f.n <= n; }
  // Los topes de un día van en disco: en la memoria se perdían cada vez que el servidor se dormía, y se podía volver a insistir.
  vaDia(k, n) { const d = Math.floor(Date.now() / DIA); this.sql.exec('DELETE FROM freno WHERE d < ?', d); return this.sql.exec('INSERT INTO freno VALUES(?, ?, 1) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n', k, d).one().n <= n; }
  esCasilla(e) { return typeof e === 'string' && e.length < 1000 && (CASILLA.test(e) || (!!this.env.CASILLA_PRUEBA && e.startsWith(this.env.CASILLA_PRUEBA))); }
  async pide(que, x, ip) {
    if (que === 'clave') return { k: (await this.firma()).p };
    if (!this.va('ip' + ip, 60, 6e5)) return { mal: 429 }; const yo = await this.quien.es(x.t); if (!yo) return { mal: 403 };
    if (que === 'si') {
      const { e, p, a } = x.s || {}; if (!this.esCasilla(e) || !/^[\w-]{87}$/.test(p) || !/^[\w-]{22}$/.test(a)) { try { console.warn('casilla que no conozco', new URL(e).host); } catch { /* ni dirección es */ } return { mal: 400 }; }
      this.sql.exec('INSERT INTO aviso(e, i, p, a, t, v) VALUES(?, ?, ?, ?, ?, ?) ON CONFLICT(e) DO UPDATE SET i = excluded.i, p = excluded.p, a = excluded.a, t = excluded.t, v = excluded.v', e, yo, p, a, Date.now(), x.v === 2 ? 2 : 1); // un aparato avisa a una sola cuenta: la última que entró
      this.sql.exec('DELETE FROM aviso WHERE i = ? AND e NOT IN (SELECT e FROM aviso WHERE i = ? ORDER BY t DESC, e LIMIT 5)', yo, yo); this.sql.exec('DELETE FROM aviso WHERE t < ?', Date.now() - 180 * DIA); return { ok: 1 };
    }
    if (que === 'solo') { this.sql.exec('DELETE FROM aviso WHERE i = ? AND e <> ?', yo, String(x.e || '').slice(0, 1000)); return { ok: 1, yo }; } // cambió su código: los avisos quedan solo en este aparato
    if (que === 'no') { this.sql.exec('DELETE FROM aviso WHERE e = ? AND i = ?', String(x.e).slice(0, 1000), yo); return { ok: 1 }; }
    if (que === 'pedi') { // las que siguen esperando. Si ya son amigos o el otro dijo que no, no están
      if (x.saca !== undefined) { const a = limpio.id(x.saca); if (a) this.sql.exec('DELETE FROM solicitud WHERE de = ? AND a = ?', yo, a); } if (x.dijeno !== undefined) { const de = limpio.id(x.dijeno); if (de) this.sql.exec('DELETE FROM solicitud WHERE de = ? AND a = ?', de, yo); }
      this.sql.exec('DELETE FROM solicitud WHERE t < ?', Date.now() - 180 * DIA); return { l: this.sql.exec('SELECT a AS i, n, k, t FROM solicitud WHERE de = ? ORDER BY t DESC LIMIT 100', yo).toArray() };
    }
    if (que === 'va') {
      const a = limpio.id(x.a), s = limpio.codigo(x.s), n = limpio.texto(x.n, 14).trim() || 'Un amigo', q = ['amigo', 'acepto'].includes(x.q) ? x.q : ''; if (!a || (!s && !q) || a === yo) return { mal: 400 };
      // Pedido de amistad: el otro todavía no aceptó nada, así que suena una sola vez por día por persona, y hasta 20 personas.
      if (q === 'amigo') { if (typeof (await this.quien.lee(`amigos/${yo}/${a}`, x.t)) === 'string') return { mal: 403 }; if (this.sql.exec('SELECT COUNT(*) AS c FROM solicitud WHERE de = ?', yo).one().c < 100) this.sql.exec('INSERT OR REPLACE INTO solicitud VALUES(?, ?, ?, ?, ?)', yo, a, limpio.texto(x.an, 14) || 'Sin nombre', limpio.personaje(x.ak), Date.now()); return this.va(`p${yo}>${a}`, 1, DIA) && this.vaDia(`p${yo}>${a}`, 1) && this.vaDia('p' + yo, 20) ? { n: await this.manda(a, { q, i: yo, n }, 2) } : { mal: 429 }; }
      if (q === 'acepto') { if (typeof (await this.quien.lee(`amigos/${yo}/${a}`, x.t)) !== 'string') return { mal: 403 }; this.sql.exec('DELETE FROM solicitud WHERE (de = ? AND a = ?) OR (de = ? AND a = ?)', a, yo, yo, a); if (!this.va(`a${yo}>${a}`, 1, DIA) || !this.vaDia(`a${yo}>${a}`, 1)) return { mal: 429 }; return { n: await this.manda(a, { q, i: yo, n }, 2) }; }
      if (!this.va(`${yo}>${a}`, 1, 2e4) || !this.va('de' + yo, 40, 36e5) || !this.vaDia('m' + yo, 150)) return { mal: 429 }; if (typeof (await this.quien.lee(`amigos/${yo}/${a}`, x.t)) !== 'string') return { mal: 403 }; // en esa lista solo entra quien aceptó
      return { n: await this.manda(a, { i: yo, n, s }) };
    }
    return { mal: 404 };
  }
  async manda(i, x, v = 1) {
    const texto = JSON.stringify(x), l = this.sql.exec('SELECT e, p, a FROM aviso WHERE i = ? AND v >= ?', i, v).toArray(), d = new Date().toISOString().slice(0, 10), ya = this.sql.exec('SELECT n FROM mandados WHERE d = ?', d).toArray()[0]?.n || 0; if (!l.length || ya >= TOPE) return 0;
    this.sql.exec('INSERT INTO mandados VALUES(?, ?) ON CONFLICT(d) DO UPDATE SET n = n + excluded.n', d, l.length); const { p, s } = await this.firma();
    return (await Promise.all(l.map(async c => { try {
      const b = b64(u8(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64(u8(JSON.stringify({ aud: new URL(c.e).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: JUEGO }))), f = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, s, u8(b)));
      const r = await fetch(c.e, { method: 'POST', redirect: 'manual', headers: { Authorization: `vapid t=${b}.${f}, k=${p}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '600', Urgency: 'high' }, body: await cifra(texto, c.p, c.a), signal: AbortSignal.timeout(8000) });
      if (r.status === 404 || r.status === 410) this.sql.exec('DELETE FROM aviso WHERE e = ?', c.e); if (!r.ok) console.warn('aviso', new URL(c.e).host, r.status); return r.ok; // 410: sacó el juego o apagó los avisos
    } catch (e) { console.warn('aviso', String(e)); return false; } }))).filter(Boolean).length;
  }
}
