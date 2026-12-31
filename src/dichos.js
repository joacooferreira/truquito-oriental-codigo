// Dichos de mesa: de vez en cuando, lo que se canta sale con su adorno. Lo que vale es la palabra del canto, así que va siempre adentro de la frase, entera y tal cual (lo cuida test/dichos.test.mjs).
export const CLAVE = { florE: /\bflor\b/i, flor: /\bflor\b/i, envido: /^envido\b/i, real: /^real envido\b/i, falta: /^falta envido\b/i, truco: /^truco\b/i, retruco: /^retruco\b/i, vale4: /^vale cuatro\b/i, quiero: /^quiero\b/i, noquiero: /^no quiero\b/i, buenas: /^son buenas\b/i };
export const DICHOS = {
  florE: ['¡Flor, por atrevido!', 'Guardá el envido, ¡que hay flor!', '¿Y esta flor dónde la tiro?', '¡Flor! Tocaste mal, botija', '¡Flor, y sin regar!'], // le tocaron envido y tenía flor
  flor: ['¡Flor, y de las lindas!', '¡Flor pa’ la patrona!', '¡Flor, recién cortada!', 'Llegó la primavera: ¡flor!', '¡Flor, y con perfume!'],
  envido: ['Envido, si no te asusta', 'Envido, pa’ ir calentando', 'Envido, que la noche es larga', 'Envido, y te hago precio', 'Envido, despacito y por las piedras'],
  real: ['Real envido, como los reyes', 'Real envido, y sin chistar', 'Real envido, pa’ que duela', 'Real envido, ya que estamos'],
  falta: ['Falta envido, y apaguen la luz', 'Falta envido, si te da el cuero', 'Falta envido, y que sea lo que Dios quiera', 'Falta envido, me levanté valiente'],
  truco: ['Truco, y agarrate', 'Truco, dijo el mudo', 'Truco, que se enfría el mate', 'Truco, y no me llores', 'Truco, ¿o te da miedo?'],
  retruco: ['Retruco, faltaba más', 'Retruco, no me vas a correr', 'Retruco, y seguimos subiendo', 'Retruco, si es por eso'],
  vale4: ['Vale cuatro, y que tiemble el rancho', 'Vale cuatro, y pago la vuelta', 'Vale cuatro, me juego el mate', 'Vale cuatro, y a otra cosa'],
  quiero: ['Quiero, y con ganas', 'Quiero, no nací ayer', 'Quiero, ¿cómo no voy a querer?', 'Quiero, y te lo firmo', 'Quiero, a ver qué tenés'],
  noquiero: ['No quiero, llevala barata', 'No quiero, te la regalo', 'No quiero, hoy no es mi día', 'No quiero, y que te aproveche', 'No quiero, me duele la muela'],
  buenas: ['Son buenas, desgraciado', 'Son buenas, disfrutalas', 'Son buenas, qué le voy a hacer', 'Son buenas, por ahora'],
};
const CADA = 6; // uno de cada seis
// Sale del número del aviso y de la partida, no del azar de cada celular: así toda la mesa ve el mismo dicho.
export function dicho(e, v) {
  let k = e.k === 'tanto' ? (e.n === null ? 'buenas' : '') : e.k; if (k === 'flor' && !e.m && (v.ev || []).some(x => x.id < e.id && x.p % 2 !== e.p % 2 && ['envido', 'real', 'falta'].includes(x.k))) k = 'florE';
  const l = !e.m && Object.hasOwn(DICHOS, k) && DICHOS[k]; if (!l) return ''; let h = Math.imul(e.id + 1, 2654435761) ^ Math.imul((v.game || 0) * 64 + (v.handNo || 0) + 1, 1597334677) ^ Math.imul(e.p + 1, 3812015801); h = Math.imul(h ^ h >>> 15, 2246822519); h = (h ^ h >>> 13) >>> 0;
  return h % CADA ? '' : l[Math.floor(h / CADA) % l.length];
}
