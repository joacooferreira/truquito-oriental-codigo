// ¿Por qué no se llega al servidor del juego? Si hay internet y él no contesta, algo del aparato lo está cortando: un bloqueador de anuncios, un DNS privado, una VPN o la red del trabajo.
/* global SERVIDOR */
const URL0 = typeof SERVIDOR === 'string' ? SERVIDOR : '';
const toca = (u, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(u, { mode: 'no-cors', cache: 'no-store', signal: c.signal }).then(() => true, () => false).finally(() => clearTimeout(t)); };
export const CORTADO = 'Algo en este dispositivo corta la conexión con el servidor del juego. Suele ser un bloqueador de anuncios, un DNS privado o una VPN: apagalo y probá de nuevo. (7)';
export async function cortado() { if (!URL0) return false; const [el, red] = await Promise.all([toca(URL0 + '/aviso/clave', 6000), toca('https://identitytoolkit.googleapis.com/', 6000)]); return !el && red; }
