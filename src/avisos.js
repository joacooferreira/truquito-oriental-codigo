// Avisos en el celular cuando un amigo te invita, aunque el juego esté cerrado. Los manda el servidor (servidor/src/avisos.js); acá se piden y se apagan.
import { cortado, CORTADO } from './llega.js';
/* global SERVIDOR */
const URL0 = typeof SERVIDOR === 'string' ? SERVIDOR : '';
const iphone = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), icono = () => navigator.standalone === true;
const puede = () => !!URL0 && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const a64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function llama(q, x) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  try { const r = await fetch(URL0 + '/aviso/' + q, { ...(x ? { method: 'POST', body: JSON.stringify(x) } : {}), signal: c.signal }); if (!r.ok) throw new Error('aviso ' + r.status); return await r.json(); } finally { clearTimeout(t); }
}
const guardia = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(no, 15000, new Error('sin guardia')))]);
export const hay = !!URL0;
// si: prendidos · no: apagados · negado: el navegador los tiene bloqueados · icono: en iPhone solo andan desde el ícono · nunca: este navegador no puede
export const estado = g => (!hay ? 'nunca' : iphone() && !icono() ? 'icono' : !puede() ? 'nunca' : Notification.permission === 'denied' ? 'negado' : Notification.permission === 'granted' && g ? 'si' : 'no');
// Qué pasó, en criollo, y qué se puede hacer. El número al final sirve para saber cuál fue desde una captura.
export async function porque(e) {
  const m = String(e?.message || e);
  if (/^sin guardia/.test(m)) return 'El juego se está terminando de instalar. Esperá un minuto y probá de nuevo. (1)';
  if (/^casilla/.test(m)) return navigator.brave ? 'Brave los tiene cortados. En su configuración, en Privacidad, prendé los servicios de Google para mensajes push y probá de nuevo. (2)' : 'Este navegador no pudo activar los avisos. Probá en Chrome. Si ya es Chrome, actualizalo y reiniciá el celular. (2)';
  if (/^aviso 400/.test(m)) return 'Los avisos de este navegador no andan con el juego. Probá en Chrome. (3)';
  if (/^aviso 403/.test(m)) return 'No se pudo comprobar tu cuenta. Cerrá el juego, abrilo y probá de nuevo. (4)';
  if (/^aviso 429/.test(m)) return 'Probaste muchas veces seguidas. Esperá diez minutos. (5)';
  return (await cortado()) ? CORTADO : 'No hubo conexión. Fijate la señal y probá de nuevo. (6)';
}
// Hay que llamarla desde un toque: el permiso se pide antes de esperar cualquier otra cosa.
export async function prender(db) {
  if ((await Notification.requestPermission()) !== 'granted') return null;
  const [w, { k }] = await Promise.all([guardia(), llama('clave')]); let s = await w.pushManager.getSubscription();
  if (s && s.options?.applicationServerKey && a64(s.options.applicationServerKey) !== k) { await s.unsubscribe(); s = null; } // era de otra clave: no serviría
  const pide = () => w.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: de64(k) });
  s ||= await pide().catch(() => new Promise(ok => setTimeout(ok, 1500)).then(pide)).catch(e => { throw new Error('casilla ' + e); }); // a veces el servicio de Google tarda en despertar: se prueba dos veces
  await llama('si', { v: 2, t: await db.pase(), s: { e: s.endpoint, p: a64(s.getKey('p256dh')), a: a64(s.getKey('auth')) } }); return { t: Date.now(), u: db.uid, v: 2 }; // v: qué avisos sabe mostrar esta versión
}
export async function apagar(db) {
  if (!puede()) return; const s = await (await guardia()).pushManager.getSubscription(); if (!s) return;
  await Promise.allSettled([db.pase().then(t => llama('no', { t, e: s.endpoint })), s.unsubscribe()]); // con que ande una de las dos ya no llegan
}
// Le avisa al celular de un amigo. Devuelve a cuántos aparatos suyos llegó.
export const mandar = async (db, a, s, n) => (await llama('va', { t: await db.pase(), a, s, n })).n;
// Avisa que le mandó un pedido de amistad ('amigo') o que lo aceptó ('acepto'). Si no se puede, no pasa nada: el pedido ya quedó en Amigos.
export const contar = async (db, a, q, n, x) => { if (URL0) await llama('va', { t: await db.pase(), a, q, n, an: x?.n, ak: x?.k }).catch(() => {}); };
// Las solicitudes que mandé y siguen esperando. Con saca se borra una mía; con dijeno, la de alguien a quien le dije que no.
export const pedi = async (db, x) => (URL0 ? (await llama('pedi', { ...x, t: await db.pase() })).l : []);
// Si la invitación ya se ve en la pantalla, el cartel del celular sobra.
export const limpiar = async () => { try { for (const n of await (await navigator.serviceWorker.getRegistration())?.getNotifications() || []) n.close(); } catch { /* no hay */ } };
