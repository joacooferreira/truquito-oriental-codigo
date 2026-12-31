// El Top: lo que cada uno acepta mostrar de sus estadísticas, y la vitrina de premios.
// Cada premio: dibujo y cómo se gana.
export const PREMIOS = {
  'Rey del envido': ['👑', 'Ganá 3 envidos queridos'], 'Cantó y calló a todos': ['📣', 'Ganá un envido con 34 o más'], 'Florista': ['🌸', 'Cantá flor 2 veces en una partida'], 'Sin miedo': ['💥', 'Jugátela con falta, vale cuatro o contraflor al resto'],
  'Mentiroso': ['🤥', 'Mentí en buena parte de lo que tocás y gritás'], 'Más vivo que el hambre': ['🦊', 'Corré 2 veces a quien tenía más que vos'], 'Siempre dice la verdad': ['😇', 'Tocá o gritá 3 veces sin mentir nunca'], 'Soltó los perros': ['🐕', 'Echá los perros y ganá la mano'],
  'La remontada': ['🚀', 'Ganá después de ir 8 puntos abajo'], 'Sin piedad': ['🔨', 'Ganá por paliza'], 'En racha': ['🔥', 'Ganá 5 manos seguidas'], 'Mano de hierro': ['✊', 'Ganá 3 trucos queridos'],
  'Pecho frío': ['🧊', 'Ganá la tercera 4 veces'], 'Lobo solitario': ['🐺', 'Ganá una mano solo, sin tu compañero'], 'Cazador de piezas': ['🏹', 'Matá 2 piezas del rival'], 'Barrendero': ['🧹', 'Ganá muchas más vueltas de lo normal'],
  'Amigo de la muestra': ['🍀', 'Que te toquen piezas casi siempre'], 'La muestra lo odia': ['🌧️', 'Jugá 7 manos sin ver una pieza'], 'Vino con todas': ['🎁', 'Recibí mejores cartas toda la partida'], 'Tuvo mala suerte': ['🥀', 'Recibí peores cartas toda la partida'],
  'Quiere todo': ['😋', 'Decí quiero casi siempre'], 'Nunca se achica': ['🦁', 'No digas ni un no quiero'], 'Se achica fácil': ['🐢', 'Decí no quiero 3 veces o más'], 'Vive en el mazo': ['🏃', 'Andate al mazo 3 veces'],
  'Bocón': ['📢', 'Tocá o gritá 10 veces'], 'Calladito': ['🤫', 'Casi no toques ni grites en 6 manos'], 'Empardador': ['🤝', 'Empardá 3 vueltas'], 'Se durmió': ['😴', 'Recibí una advertencia por tiempo'],
  'Por un pelito': ['😬', 'Perdé por 3 puntos o menos'], 'Se le escapó': ['🐟', 'Perdé después de ir 10 arriba'], 'Mano prolija': ['👌', 'Ganá sin nada raro que contar'], 'Buen perdedor': ['🫡', 'Perdé con altura'],
};
export const LUCES = { partida: 3, gano: 10, premio: 2, viveza: 2 };
const base = x => x.t * LUCES.partida + x.g * LUCES.gano + x.pr * LUCES.premio + x.viv * LUCES.viveza;
export const luces = x => Math.max(0, base(x) + (x.aj || 0)); // aj: lo que suman o restan los niveles de los bots
// Contra bots, cada partida vale según lo bravos que sean: [si le ganás, si perdés], como parte de lo que daría la misma partida contra una persona.
// Está medido con miles de partidas: alguien que juega prolijo le gana al Tranquilo 65 de cada 100, al Pillo 41 y al Zorro viejo 14. Con esto, una partida contra gente rinde en promedio
// (contando las que se pierden) 8 luces; contra el Tranquilo menos de 1, contra el Pillo 2 y contra el Zorro 3. Ganarle al Zorro es lo único que paga más que ganarle a una persona.
// De dos niveles, el más fácil. Si se cambia en medio de una partida, las luces se cuentan con ese.
export const menor = (a, b) => { const o = ['tranqui', 'pillo', 'zorro']; return o.indexOf(a) <= o.indexOf(b) ? a : b; };
export const VALE = { tranqui: [.1, 0], pillo: [.3, .1], zorro: [1.2, .3] }, NUEVO = Date.parse('2026-12-29T06:00:00-03:00');
// Lo ya jugado no cambia: las de antes de DESDE valen entero, y las de esa noche, lo que decía la pantalla.
const ESA_NOCHE = { tranqui: [1 / 3, 1 / 3], pillo: [2 / 3, 2 / 3], zorro: [1.5, 1.5] }; export const DESDE = Date.parse('2026-12-28T23:00:00-03:00');
const parte = (nivel, g, t) => (t >= NUEVO ? VALE : ESA_NOCHE)[nivel][g ? 0 : 1];
export const ajuste = (x, nivel, t) => { if (!Object.hasOwn(VALE, String(nivel)) || !(t >= DESDE)) return 0; const b = base(x); return Math.round(b * parte(nivel, x.g, t)) - b; };
export const nada = x => -base(x); // las partidas que no dan luces; las del bar, hasta la 4.8.1
// Por qué una partida no da luces: 1 contra bots y sin el servidor, 2 dejó la mesa y no volvió, 3 el otro se fue apenas empezaron.
export const SIN = { 1: 'Sin conexión con el servidor no se suman luces.', 2: 'Dejaste la mesa y no volviste a tiempo: esta no suma luces.', 3: 'Se fue apenas empezaron: esta no suma luces.' };
// S es la partida o la vista de alguien; gano, si ganó. Solo cuenta como dejar la mesa cuando se venció el minuto para volver.
export const deja = (S, gano) => (S.end?.why !== 'tiempo' ? 0 : !gano ? (S.end.aba ? 2 : 0) : S.handNo < 5 && S.score[0] + S.score[1] < 10 ? 3 : 0);
export const POR_RIVAL = 10; // partidas por día contra la misma persona que suman luces: más que eso puede ser alguien sumando contra sí mismo
export const BOTS_DIA = 200; // luces por día contra bots. La partida que lo pasa entra entera; las siguientes de ese día, ninguna. Jugando es muchísimo: es para que un programa no llegue al Top jugando solo
export const hoy = t => t - (t - 108e5) % 864e5; // las 00:00 de ese día en Uruguay
export const ganarle = (nivel, t = Date.now()) => { const b = LUCES.partida + LUCES.gano; return nivel ? Math.round(b * parte(nivel, 1, t)) : b; };
// Desde cuántas luces, nombre y chiste (marcas inventadas).
export const RANGOS = [[0, 'Recién llegado', 'Harina La Grumosa: para días de lluvia'], [150, 'Botija', 'Alfajor El Migajón: más papel que relleno'], [500, 'Cebador', 'Yerba La Lavada: rinde tres termos'], [1200, 'Domador', 'Galleta La Rompemuelas: traé martillo'], [2500, 'Asador', 'Chorizos El Perro Contento: no preguntes'], [4500, 'Payador', 'Caña La Desafinada: a la tercera, cantás'], [7500, 'Treinta y Tres', 'Vino de los 33: son mejores'], [12000, 'Matrero', 'Grapamiel La Escondida: pasó sin boleta'], [19000, 'Leyenda del bar', 'Gran Reserva El Fiado: cosecha de deudas'], [30000, 'Dueño del bar', 'Hoy no se fía, mañana sí']];
export function rango(n) { const i = RANGOS.findLastIndex ? RANGOS.findLastIndex(r => n >= r[0]) : RANGOS.filter(r => n >= r[0]).length - 1, s = RANGOS[i + 1]; return { i, t: RANGOS[i][1], q: RANGOS[i][2], de: RANGOS[i][0], a: s?.[0], sig: s?.[1] }; }
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0), son = (n, a, b) => `${n} ${n === 1 ? a : b}`;
// c: valor, o null si todavía no entra; f: cómo se escribe; d: segunda línea de cada fila
export const TABLAS = [
  { k: 'luces', e: '🏆', t: 'General', p: `Cada partida suma ${LUCES.partida} luces, ganarla ${LUCES.gano} más, y cada premio o viveza ${LUCES.premio}. Contra bots, según el nivel.`, c: x => luces(x) || null, d: x => rango(luces(x)).t, u: ['luz', 'luces'] },
  { k: 'g', e: '🥇', t: 'Victorias', p: 'Partidas ganadas, contra gente o contra bots.', c: x => x.g || null, d: x => `en ${son(x.t, 'partida', 'partidas')}`, u: ['victoria', 'victorias'] },
  { k: 'pr', e: '🏅', t: 'Premios', p: 'Todos los premios que juntó al final de cada partida.', c: x => x.pr || null, d: x => `${x.col} de ${Object.keys(PREMIOS).length} distintos`, u: ['premio', 'premios'] },
  { k: 'viv', e: '🦊', t: 'Vivezas', p: 'Veces que hizo achicarse a alguien que tenía más.', c: x => x.viv || null, d: x => `${son(x.mn, 'mentira', 'mentiras')} en ${son(x.cn, 'intento', 'intentos')}`, u: ['viveza', 'vivezas'] },
  { k: 'hum', e: '🧉', t: 'Contra gente', p: 'Victorias contra personas. Los bots no cuentan.', c: x => x.hum || null, d: x => `de ${son(x.ht, 'partida', 'partidas')}`, u: ['victoria', 'victorias'] },
  { k: 'ef', e: '🎯', t: 'Efectividad', p: 'De cada 100 partidas, cuántas gana. Entra con 5 jugadas.', c: x => (x.t >= 5 ? pct(x.g, x.t) : null), f: n => n + ' %', d: x => `${x.g} de ${x.t}`, u: ['', ''] },
  { k: 'rec', e: '🔥', t: 'Racha', p: 'La mejor seguidilla de partidas ganadas.', c: x => x.rec || null, d: x => (x.va > 1 ? `ahora lleva ${x.va}` : ''), u: ['seguida', 'seguidas'] },
  { k: 'mn', e: '🤥', t: 'Mentirosos', p: 'De cada 100 veces que toca o grita, cuántas miente. Entra con 20.', c: x => (x.cn >= 20 ? pct(x.mn, x.cn) : null), f: n => n + ' %', d: x => `${x.mn} de ${x.cn} veces`, u: ['', ''] },
  { k: 'fl', e: '🌸', t: 'Flores', p: 'Flores que le tocaron.', c: x => x.fl || null, u: ['flor', 'flores'] },
  { k: 'ew', e: '👑', t: 'Envidos', p: 'Envidos queridos que ganó.', c: x => x.ew || null, d: x => (x.alto ? `el mejor, con ${x.alto}` : ''), u: ['envido', 'envidos'] },
  { k: 'pz', e: '🍀', t: 'Piezas', p: 'Piezas que le repartieron.', c: x => x.pz || null, d: x => (x.ma ? `en ${x.ma} manos` : ''), u: ['pieza', 'piezas'] },
  { k: 'per', e: '🐕', t: 'Perros', p: 'Manos que ganó después de echar los perros.', c: x => x.per || null, u: ['mano', 'manos'] },
  { k: 't', e: '🃏', t: 'Partidas', p: 'El que más horas pasa en el bar.', c: x => x.t || null, d: x => `${son(x.g, 'ganada', 'ganadas')}`, u: ['partida', 'partidas'] },
];
// Qué insignias tiene cada uno, en poco lugar: dos letras por insignia (cuántas veces, en base 36), en el orden de PREMIOS.
// Por eso las insignias nuevas se agregan siempre al final: cambiar el orden mezclaría las de todos (test/logros.test.mjs lo vigila).
const TIT = Object.keys(PREMIOS), junta = pm => TIT.map(t => Math.min(1295, pm?.[t] || 0).toString(36).padStart(2, '0')).join('').replace(/(00)+$/, '');
const separa = s => (typeof s === 'string' && s.length <= 100 && /^([0-9a-z]{2})*$/.test(s) ? Object.fromEntries(TIT.map((t, i) => [t, parseInt(s.slice(i * 2, i * 2 + 2) || '0', 36)]).filter(x => x[1])) : null); // null: juega con una versión que todavía no lo cuenta
const CAMPOS = ['t', 'g', 'hum', 'ht', 'rec', 'va', 'pr', 'col', 'viv', 'mn', 'cn', 'fl', 'ew', 'alto', 'pz', 'ma', 'per', 'pal'];
// Lo que llega de otros dispositivos se limpia: números razonables, nombre corto.
export function leer(todo) {
  return Object.entries(todo || {}).filter(([i, s]) => /^[a-z0-9]{8}$/.test(i) && typeof s === 'string' && s.length < 420).map(([i, s]) => { try { const x = JSON.parse(s), y = { i, n: (typeof x.n === 'string' ? x.n : '').replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, '').slice(0, 14), k: String(x.k || '') }; if (!y.n) return null; for (const c of CAMPOS) y[c] = Math.max(0, Math.min(999999, Math.floor(+x[c]) || 0)); y.aj = Math.max(-999999, Math.min(999999, Math.floor(+x.aj) || 0)); y.pm = separa(x.pm); return y; } catch { return null; } }).filter(Boolean);
}
// Lo que se publica de cada uno. Va primero "o", las luces con ceros adelante: así la base puede ordenar las fichas sola y mandar nada más que las más altas.
// Cuando el Top lo escriba el servidor, tiene que escribir esto mismo y la pantalla no se entera.
export const ficha = (R, n, k) => JSON.stringify({ o: String(Math.min(9999999, luces(R.top))).padStart(7, '0'), n, k, ...Object.fromEntries(CAMPOS.map(c => [c, R.top[c] || 0])), ...(R.top.aj ? { aj: R.top.aj } : {}), pm: junta(R.pm) });
// Luces, partidas, ganadas y victorias contra gente son siempre las que certifica el servidor, diga lo que diga el celular. Lo demás todavía lo cuenta cada celular:
// si alguien se puso muchas luces de más, queda afuera de esas otras tablas.
export const MARGEN = 25;
export function certifica(l, cert) {
  if (!cert) return l; const lleno = Object.keys(cert).length >= 1000; return l.map(x => { if (lleno && !cert[x.i]) return x; /* el servidor manda los mil primeros */ const c = Array.isArray(cert[x.i]) && cert[x.i].length === 4 && cert[x.i].every(n => Number.isInteger(n) && n >= 0) ? cert[x.i] : [0, 0, 0, 0], de = luces(x), y = { ...x, t: c[1], g: c[2], hum: c[3], aj: 0 };
    y.aj = c[0] - (luces({ ...y, aj: 1e7 }) - 1e7); if (de > c[0] + MARGEN) y.raro = true; return y; });
}
export const PUESTOS = 20, BAJAR = 100; // de a cuántos puestos se muestran, y cuántas fichas se bajan como mucho
export function orden(l, T) { const r = l.filter(x => !x.raro || T.k === 'luces').map(x => ({ x, v: T.c(x) })).filter(z => z.v !== null).sort((a, b) => b.v - a.v || b.x.g - a.x.g || a.x.t - b.x.t); r.forEach((z, i) => (z.pos = i && z.v === r[i - 1].v ? r[i - 1].pos : i + 1)); return r; }
