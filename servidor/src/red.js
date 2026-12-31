// De qué red viene cada uno, para los topes. En IPv6 una casa tiene millones de direcciones: cuenta el prefijo de 64 bits que le dan a cada red, y además el de 48, por si alguien tiene muchos de esos.
const HEX = /^[0-9a-f]{1,4}$/i;
export function prefijos(ip) {
  ip = String(ip || '').trim().toLowerCase().split('%')[0]; const v4 = /^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip); if (v4) return [v4[1]]; if (!ip.includes(':')) return ip ? [ip] : [];
  const lados = ip.split('::'); if (lados.length > 2) return [ip]; const [a, b] = lados.map(x => (x ? x.split(':') : [])), g = b ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a;
  if (g.length < 4 || g.slice(0, 4).some(x => !HEX.test(x))) return [ip]; const l = g.map(x => parseInt(x, 16).toString(16)); if (l.slice(0, 5).every(x => x === '0') && l[5] === 'ffff' && l.length === 8) { const n = parseInt(l[6], 16) * 65536 + parseInt(l[7], 16); return [[n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.')]; }
  return [l.slice(0, 4).join(':') + '::/64', l.slice(0, 3).join(':') + '::/48'];
}
export const prefijo = ip => prefijos(ip)[0] || '';
const corta = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');
// Las huellas de la red, de la más chica a la más grande, separadas por un punto.
export const deRed = async ip => (await Promise.all(prefijos(ip).map(x => corta('cola' + x)))).join('.');
