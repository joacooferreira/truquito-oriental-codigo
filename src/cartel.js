// El cartel de un bar: forma, dibujo, dos colores y cómo se pinta el fondo, en cinco letras (limpio.cartel). Los dibujos están en public/dibujos.webp, 8 por 3 (tools/bares).
import { cartel as limpia } from './limpio.js';
const LETRA = i => String.fromCharCode(97 + i), N = l => l.charCodeAt(0) - 97;
export const FORMAS = ['Chapa redonda', 'Escudo', 'Cartel de madera', 'Chapita', 'Octógono', 'Banderín'];
export const DIBUJOS = ['Mate', 'Sol', 'Parrilla', 'Guitarra', 'Tambor', 'Faro', 'Boina', 'Herradura', 'Carpincho', 'Tero', 'Vaca', 'Caballo', 'Mulita', 'Perro', 'Gallo', 'Ñandú', 'Espada', 'Basto', 'Copa', 'Oros', 'Caña', 'Choripán', 'Ceibo', 'Ancla'];
export const COLORES = [['Bordó', '#7d1f2e'], ['Verde', '#1f6a45'], ['Azul', '#23498c'], ['Dorado', '#dca62c'], ['Celeste', '#79bfe4'], ['Crema', '#f3e6c6'], ['Negro', '#26201d'], ['Rojo', '#c03a2f'], ['Naranja', '#dc7a2e'], ['Violeta', '#66458c'], ['Madera', '#85532d'], ['Agua', '#2f938a']];
export const FONDOS = ['Liso', 'Rayos', 'Franjas', 'Mitades', 'Cuartos', 'Guarda pampa'];
const tapa = () => { const p = []; for (let i = 0; i < 42; i++) { const r = i % 2 ? 43 : 48, a = i / 42 * Math.PI * 2; p.push(`${(50 + r * Math.sin(a)).toFixed(1)},${(50 - r * Math.cos(a)).toFixed(1)}`); } return `M${p.join('L')}Z`; };
const SILUETA = ['M50 3a47 47 0 1 1 0 94a47 47 0 1 1 0-94Z', 'M50 3C64 10 78 12 92 11C95 50 86 80 50 97C14 80 5 50 8 11C22 12 36 10 50 3Z', 'M14 14H86Q96 14 96 24V82Q96 92 86 92H14Q4 92 4 82V24Q4 14 14 14Z', tapa(), 'M31 4H69L96 31V69L69 96H31L4 69V31Z', 'M9 4H91V96L50 80L9 96Z'];
const ADENTRO = ['M50 10a40 40 0 1 1 0 80a40 40 0 1 1 0-80Z', 'M50 11C62 17 74 19 85 18C87 50 79 75 50 89C21 75 13 50 15 18C26 19 38 17 50 11Z', 'M17 21H83Q89 21 89 27V79Q89 85 83 85H17Q11 85 11 79V27Q11 21 17 21Z', 'M50 13a37 37 0 1 1 0 74a37 37 0 1 1 0-74Z', 'M34 11H66L89 34V66L66 89H34L11 66V34Z', 'M16 11H84V85L50 72L16 85Z'];
const rayos = c => { let s = ''; for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180, b = a + 15 * Math.PI / 180; s += `M50 50L${(50 + 80 * Math.cos(a)).toFixed(1)} ${(50 + 80 * Math.sin(a)).toFixed(1)}L${(50 + 80 * Math.cos(b)).toFixed(1)} ${(50 + 80 * Math.sin(b)).toFixed(1)}Z`; } return `<path d="${s}" fill="${c}" opacity=".62"/>`; };
const PINTA = [() => '', rayos, c => `<path d="M-10 34L34-10H54L-10 54ZM-10 74L74-10H94L-10 94ZM-6 110L110-6V14L14 110ZM34 110L110 34V54L54 110Z" fill="${c}" opacity=".62"/>`, c => `<path d="M50 0H100V100H50Z" fill="${c}" opacity=".8"/>`, c => `<path d="M50 0H100V50H50ZM0 50H50V100H0Z" fill="${c}" opacity=".8"/>`, c => `<path d="M0 22L10 12L20 22L30 12L40 22L50 12L60 22L70 12L80 22L90 12L100 22V30L90 20L80 30L70 20L60 30L50 20L40 30L30 20L20 30L10 20L0 30ZM0 78L10 88L20 78L30 88L40 78L50 88L60 78L70 88L80 78L90 88L100 78V70L90 80L80 70L70 80L60 70L50 80L40 70L30 80L20 70L10 80L0 70Z" fill="${c}"/>`];
let n = 0;
export const NADA = 'aaadb';
export const arma = o => LETRA(o.f) + LETRA(o.d) + LETRA(o.a) + LETRA(o.b) + LETRA(o.p), lee = e => { const s = limpia(e) || NADA; return { f: N(s[0]), d: N(s[1]), a: N(s[2]), b: N(s[3]), p: N(s[4]) }; };
// Devuelve el dibujo listo para poner en la página. Todo sale de las tablas de acá: de afuera solo llegan cinco letras.
export function cartel(e, solo) {
  const { f, d, a, b, p } = lee(e), i = 'cb' + ++n, A = COLORES[a][1], B = COLORES[b][1], caja = f === 1 || f === 5 ? [25, 19, 50] : [22, f === 2 ? 25 : 22, 56];
  const fig = solo === 'fondo' ? '' : `<svg x="${caja[0]}" y="${caja[1]}" width="${caja[2]}" height="${caja[2]}" viewBox="${d % 8 * 176} ${(d >> 3) * 176} 176 176"><image href="dibujos.webp" width="1408" height="528"/></svg>`;
  return `<svg class="ctl" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${i}"><path d="${ADENTRO[f]}"/></clipPath><linearGradient id="${i}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".36"/></linearGradient></defs>`
    + (f === 2 ? '<path d="M22 15V4M78 15V4" stroke="#2a1c12" stroke-width="5" stroke-linecap="round"/><path d="M22 15V4M78 15V4" stroke="#c9a15a" stroke-width="2" stroke-linecap="round"/>' : '')
    + `<path d="${SILUETA[f]}" fill="${B}" stroke="#1b120c" stroke-width="3" stroke-linejoin="round"/><path d="${SILUETA[f]}" fill="url(#${i}l)"/><g clip-path="url(#${i})"><path d="M0 0H100V100H0Z" fill="${A}"/>${PINTA[p](B)}<path d="M0 0H100V100H0Z" fill="url(#${i}l)" opacity=".75"/></g><path d="${ADENTRO[f]}" fill="none" stroke="#1b120c" stroke-width="2" stroke-opacity=".75"/>${fig}</svg>`;
}
export const dibujo = d => `<svg class="ctl di" viewBox="${d % 8 * 176} ${(d >> 3) * 176} 176 176" aria-hidden="true"><image href="dibujos.webp" width="1408" height="528"/></svg>`;
