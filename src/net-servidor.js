// Conexión con la mesa del servidor. SERVIDOR lo pone build.sh; vacío, el juego anda como siempre, sin servidor.
/* global SERVIDOR */
const URL0 = typeof SERVIDOR === 'string' ? SERVIDOR : '';
export const hay = !!URL0;
export const CIERRE = { 4000: 'cerrada', 4001: 'otro', 4003: 'fuera', 4004: 'noexiste', 4005: 'vieja', 4006: 'llena' }; // lo demás es un corte: se vuelve a entrar solo
export const esDelServidor = c => hay && /^[a-z2-9]{12}$/.test(c || '');
export const secreto = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
export async function crear(yo, o, vieja) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
  try { const r = await fetch(URL0 + '/sala', { method: 'POST', body: JSON.stringify({ yo, o, vieja }), signal: c.signal }), j = await r.json(); if (!r.ok || !esDelServidor(j.sala)) throw Object.assign(new Error('servidor ' + r.status), { code: r.status === 429 ? 'tope' : 'servidor' }); corto = /^[A-HJKMNP-Z2-9]{4}$/.test(j.corto || '') ? { s: j.sala, c: j.corto, t: Date.now(), v: 2 } : null; return j.sala; } finally { clearTimeout(t); }
}
// El código corto (#K7P4) de la última mesa que armé, y hasta cuándo sirve.
export let corto = null; export const CORTO = 216e5;
// Qué mesa es la de ese código. null: ninguna, o no contestó. 'freno': desde esta red se probaron muchos que no existen.
export async function salaDe(k) {
  if (!hay) return null; const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
  try { const r = await fetch(`${URL0}/corto?c=${k}`, { signal: c.signal }); if (r.status === 429) return 'freno'; const j = await r.json(); return r.ok && esDelServidor(j.sala) ? j.sala : null; } catch { return null; } finally { clearTimeout(t); }
}
// Entra y se mantiene adentro: si se corta, vuelve a entrar solo, cada vez más espaciado. al: { linea(sí o no), [tipo de mensaje](datos), fin(por qué) }
export function entrar(sala, hola, al) {
  let ws, n = 0, fin = false, pega, late, sordo, abierta = false; const cola = [];
  const abre = () => {
    clearTimeout(pega); if (fin) return; const w = ws = new WebSocket(`${URL0.replace(/^http/, 'ws')}/mesa?s=${sala}`), espera = setTimeout(() => { if (w.readyState === 0) w.close(); }, 9000);
    w.onopen = () => { clearTimeout(espera); w.send(JSON.stringify({ t: 'hola', v: 1, ...hola })); };
    w.onmessage = e => { if (w !== ws) return; if (e.data === 'eco') { clearTimeout(sordo); sordo = 0; return; } let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || typeof m !== 'object') return; if (m.t === 'soy') { n = 0; abierta = true; al.linea(true); } if (Object.hasOwn(al, m.t)) al[m.t](m); if (m.t === 'soy') while (cola.length) w.send(cola.shift()); };
    w.onclose = e => { if (w !== ws) return; clearTimeout(espera); clearTimeout(sordo); sordo = 0; if (abierta) al.linea(false); abierta = false; const x = CIERRE[e.code]; if (x) { fin = true; clearInterval(late); return al.fin(x); } n++; if (n === 4) al.tarda?.(); pega = setTimeout(abre, Math.min(8000, 300 * 2 ** n) * (.7 + Math.random() * .6)); };
  };
  // Late cada 20 segundos. Si no contestan en 6, la conexión está muerta aunque el celular no se haya enterado: se abre otra.
  const latir = () => { if (ws?.readyState !== 1 || sordo) return; ws.send('eco'); sordo = setTimeout(() => { sordo = 0; const w = ws; w.onclose({ code: 1006 }); ws = null; w.close(); }, 6000); };
  late = setInterval(latir, 20000); addEventListener('online', () => { if (ws?.readyState !== 1) { n = 0; abre(); } }); document.addEventListener('visibilitychange', () => { if (document.hidden || fin) return; if (ws?.readyState === 1) latir(); else if (ws?.readyState !== 0) { n = 0; abre(); } });
  addEventListener('pagehide', () => { ws?.close(); }); addEventListener('pageshow', e => { if (e.persisted && !fin) { n = 0; abre(); } });
  abre();
  return { // guarda: si está cortado, se manda al volver (lo que no depende del momento). Devuelve si salió.
    di: (o, guarda) => { const m = JSON.stringify(o); if (abierta && ws?.readyState === 1) { ws.send(m); return true; } if (guarda) cola.push(m); return false; }, cerrar: () => { fin = true; clearInterval(late); ws?.close(); } };
}
// Respaldo de lo que guarda el servidor. Solo se lo da al dueño del juego, con su cuenta.
export async function respaldo(t) { const r = await fetch(URL0 + '/respaldo', { method: 'POST', body: JSON.stringify({ t }) }); if (!r.ok) throw Error('respaldo ' + r.status); return r.text(); }
// Buscar partida: espera en la cola hasta que aparezca alguien. al: { mesa(código), tope(), corte() }. Si se corta, vuelve a la cola solo.
export function buscar(yo, i, al) {
  let ws, fin = false, n = 0, pega, sordo;
  const abre = () => {
    clearTimeout(pega); if (fin) return; const w = ws = new WebSocket(URL0.replace(/^http/, 'ws') + '/busca'); let dado = false;
    w.onopen = () => w.send(JSON.stringify({ t: 'busco', yo, i }));
    w.onmessage = e => { if (w !== ws || fin) return; if (e.data === 'eco') { clearTimeout(sordo); sordo = 0; return; } let m; try { m = JSON.parse(e.data); } catch { return; } if (m?.t === 'espera') { n = 0; al.espera?.(); } else if (m?.t === 'mesa' && esDelServidor(m.s)) { dado = true; cierra(); al.mesa(m.s); } else if (m?.t === 'tope') { dado = true; cierra(); al.tope(); } };
    w.onclose = e => { if (w !== ws || fin || dado) return; clearTimeout(sordo); sordo = 0; if (e.code === 4001) { cierra(); return al.otra(); } if (++n > 5) { cierra(); return al.corte(); } pega = setTimeout(abre, Math.min(6000, 300 * 2 ** n)); };
  };
  const late = setInterval(() => { if (ws?.readyState !== 1 || sordo) return; ws.send('eco'); sordo = setTimeout(() => { sordo = 0; ws?.close(); }, 6000); }, 20000), cierra = () => { fin = true; clearInterval(late); clearTimeout(sordo); clearTimeout(pega); ws?.close(); };
  abre(); return cierra;
}
// Cuánta gente hay ahora. Manda un número al azar de esta pestaña, nada más. e: j jugando, m en el menú, chau.
const PEST = Array.from(crypto.getRandomValues(new Uint8Array(10)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
export async function gente(e) {
  if (!hay) return null; if (e === 'chau') return void fetch(`${URL0}/gente?x=${PEST}&e=chau`, { keepalive: true }).catch(() => {});
  const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { const r = await fetch(`${URL0}/gente?x=${PEST}&e=${e}`, { signal: c.signal, cache: 'no-store' }), x = r.ok ? await r.json() : null; return x && ['n', 'j', 'b'].every(k => Number.isInteger(x[k]) && x[k] >= 0 && x[k] < 1e5) ? x : null; } catch { return null; } finally { clearTimeout(t); }
}
