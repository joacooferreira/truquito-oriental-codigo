// Entrar con Google sin cargar ningún código de Google: se va a su página y vuelve acá con un pase firmado (id_token) en la dirección.
// Desde el ícono del iPhone, la página de Google se abre en otra ventana que no comparte datos con el juego: ahí el pase viaja por la base (pase/…) y se confirma con un número.
import { randInt } from './engine.js';
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789', azar = n => Array.from({ length: n }, () => ABC[randInt(31)]).join('');
export const icono = () => navigator.standalone === true;
// A Google va la huella (n) y no el número (c): si Firebase lo pide, con el número se comprueba que el pase es de este pedido.
const huella = async c => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(c))), x => x.toString(16).padStart(2, '0')).join('');
export async function pedido(sala, pase) { const c = azar(32); return { e: (pase ? 'p' : 'n') + azar(24) + (pase ? 10 + randInt(90) : ''), c, n: await huella(c), t: Date.now(), sala: sala || '' }; }
export const url = (cliente, p) => 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: cliente, redirect_uri: location.origin + location.pathname.replace(/index\.html$/, ''), response_type: 'id_token', scope: 'openid email', nonce: p.n, state: p.e, prompt: 'select_account' });
// Si la dirección trae la vuelta de Google, la saca de la vista en el momento. null si no trae nada.
export function vuelta() {
  if (!/[#&](id_token|error)=/.test(location.hash) || !/[#&]state=/.test(location.hash)) return null;
  const q = new URLSearchParams(location.hash.slice(1)), v = { t: q.get('id_token') || '', e: q.get('state') || '', mal: q.get('error') || '' };
  history.replaceState(null, '', location.pathname); return /^[pn][a-z0-9]{24}(\d\d)?$/.test(v.e) && v.t.length < 4000 ? v : { ...v, t: '', mal: v.mal || 'raro' };
}
// El pase tiene que ser respuesta a este pedido y no a otro.
export const delPedido = (t, p) => { try { const b = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(atob(b)).nonce === p.n && Date.now() - p.t < 6e5; } catch { return false; } };
export const paseDe = e => ({ h: e.slice(1, 25), num: e.slice(25) });
export const numeros = num => { const s = new Set([num]); while (s.size < 3) s.add(String(10 + randInt(90))); return [...s].sort(); };
