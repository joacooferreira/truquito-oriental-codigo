// La labia de los bots: viejos de bar. Comentan, descansan y, si pueden saber qué carta te queda, te la cantan en la cara.
// Usan solo lo que se ve en la mesa y sus propias cartas. Lo que afirman de una carta es cierto siempre: si no hay seguridad, no lo dicen.
import { envidoPts, inHand, rank, say, team, pieza } from './engine.js';
import { certeza, olfato } from './zorro.js';
const PALO = { e: 'espadas', b: 'bastos', o: 'oros', c: 'copas' }, uno = a => a[Math.random() * a.length | 0];
const NUM = { 1: 'uno', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete', 10: 'diez', 11: 'once', 12: 'doce' };
export const nombre = (c, m) => `el ${c.slice(1)} de ${pieza(c, m) && c[0] === m[0] && c.slice(1) !== '12' ? 'la muestra' : PALO[c[0]]}`;

export const FRASES = {
  hola: ['Sentate, que te enseño', 'Pago la vuelta si me ganás', 'Hace cuarenta años que juego en esta mesa', '¿Trajiste para pagar?', 'Bo, ¿sabés jugar o venís a mirar?', 'Vamo’ arriba, a ver qué tenés', 'Hoy vengo inspirado, te aviso'],
  sabe: ['Te queda {c}. Jajaja', '¿Qué vas a hacer con {c}?', 'Dale, tirá {c} nomás', 'Ya sé que tenés {c}', 'Mostrá {c}, no seas tímido', 'Si no tenés {c}, me como el sombrero', 'Contame de {c}, que ya lo vi', 'Jajaja, {c}. Te leo como al diario'],
  sabeMala: ['Tenés {c}, me la veo venir', 'Con {c} me mataste, ta', 'Pah, te queda {c}. Llevala', 'Ya sé, {c}. Qué suerte tenés, bo'],
  sabeNum: ['Te queda un {n}. ¿O me equivoco?', 'Un {n} te quedó, jajaja', 'Con ese {n} no vas a ningún lado', 'Tirá ese {n} y terminemos'],
  sabeNegra: ['Te queda una negra, a mí no me mentís', 'Una negra te quedó. Qué tristeza, jajaja', 'Esa negra que tenés no asusta a nadie'],
  tienePieza: ['Con {n} de tantos, una pieza tenés. Te vi', '¿{n}? Ahí hay una pieza escondida', 'Sacá la pieza que tenés, ya la vi', 'Contaste {n}: la pieza te delata'],
  huele: ['Vos no tenés nada, se te nota', 'Para mí que te quedó basura, jajaja', 'Esa cara es de no tener ni un tres', 'Me juego el mate a que estás seco', 'Estás más pelado que rodilla'],
  hueleMucho: ['Algo grande tenés, estás muy callado', 'Esa sonrisita no me gusta nada', 'Para mí que te guardaste la buena', 'Me juego el mate a que tenés con qué'],
  parejaGano: ['Bien ahí, compa', 'Qué yunta que hacemos', 'Así se juega de a dos', 'Nos entendemos sin mirarnos', '¡Vamo’ la pareja!'], parejaPierdo: ['Compa, ¿qué me hiciste?', 'La próxima avisame, compa', 'Hablemos más, compa', 'Tranqui, compa, la que viene es nuestra'],
  corrio: ['¿Ya te vas? Recién empezábamos', 'Te asustaste con poco', 'Corré, corré, que no te alcanzo', 'Mirá cómo dispara', 'Puntito a puntito se llena la jarra', 'Gracias, vuelva pronto', 'Bo, ni que mordiera', '¿Tan feas eran?', 'Así me gusta, obediente'],
  mentira: ['Te la comiste enterita', 'No tenía nada, jajaja', 'Pura mentira, botija', 'Así se juega, aprendé', 'Con basura te corrí, jajaja', 'Y vos pensando que tenía', 'Te vendí un buzón', 'Ni un tres tenía, te juro'],
  mentiraE: ['Con esos tantos me daba vergüenza cantar', 'De tantos no tenía nada, jajaja', 'Te toqué de puro caradura', 'Me quedé sin tantos y te corrí igual'],
  noquiero: ['Llevate el puntito, te lo regalo', 'Hoy no, probá mañana', 'Con esto no compro ni yerba', 'Ta, ese te lo dejo', 'Andá, que te hace falta', 'No como vidrio, m’hijo', 'Esa te la creo. Las otras no'],
  quiero: ['A ver esas famosas cartas', 'Vení que te espero', 'Mostrame si sos tan guapo', 'Hasta que te vea no te creo', 'Quiero, y rezá', 'Ahora no llores'],
  canto: ['¿Y? ¿Te animás?', 'Pensalo bien, no hay apuro', 'Te tiembla el pulso, bo', 'Mirame a los ojos', 'Si querés, llamá a un amigo', 'No me mires así, contestá'],
  revire: ['¿Truco a mí? Jajaja', 'Te equivocaste de viejo', 'A mí con esas', '¿Pensabas que me iba?'],
  mateo: ['¿Esa era la buena?', 'Se te murió la pieza, bo', 'Linda carta. Era', 'La guardabas para esto, jajaja', 'Esa pieza ya fue'],
  chica: ['Con eso no asustás a nadie', '¿Eso es una carta o un vuelto?', 'Qué cartita, da ternura', 'Guardala, te da vergüenza', 'Con esa ni al solitario'],
  grande: ['¡Pah! Esa dolió', 'Ah, pero tenías con qué', 'Ta, esa no la tenía en los planes', 'Mirá vos al calladito', 'Esa la sacaste de la manga'],
  dos: ['El 2. Siempre el mismo suertudo', 'El 2 de la muestra, qué novedad', '¿El 2? ¿Quién repartió acá?'],
  tantosGano: ['Sumá de nuevo, por las dudas', 'Los tantos son míos, anotá', '¿Con eso me venías a tocar?', 'De tantos sé un rato largo', 'Anotame esos y servime otra'],
  tantosPierdo: ['¿De dónde sacaste esos tantos?', 'Mucho tanto y poca carta, vas a ver', 'Guardate los tantos, quiero el truco', 'Ta, sabés sumar'],
  gano: ['Una más', 'Aprendan, gurises', 'Hoy no me para nadie', 'Ni me despeiné', 'Seguimos sumando', '¿Otra? Dale, tengo toda la tarde', 'Esto es un trámite', 'Me aburro, bo', 'Andá anotando'],
  ganoTruco: ['¿Para eso quisiste?', 'Te lo dije con cariño: no quieras', 'Quisiste y perdiste, como en el amor', 'Gracias por querer', 'El que quiere, paga'],
  pierdo: ['Qué suerte tenés', 'No me toca una', 'Ya va a venir', 'Repartí bien', 'Disfrutala, que dura poco', 'Con esas cartas gana hasta mi tía', 'Te dejé ganar, así volvés', 'Una golondrina no hace verano', 'Esa la perdí por apurado'],
  pierdoTruco: ['Tenías, desgraciado', 'Ta, esa te la ganaste', 'Me agarraste, no te acostumbres', 'Tenía que probar', 'Me vas a dejar sin jubilación'],
  racha: ['¿Querés que pare un ratito?', 'Ya me da lástima, bo', 'Avisá cuando empieces a jugar', 'Van unas cuantas seguidas, ¿las contás?', 'Traigan un pañuelo para el vecino'],
  arriba: ['Andá buscando la billetera', 'Esto huele a paliza', 'Si querés jugamos a la conga', 'Mozo, la cuenta para el señor'],
  abajo: ['Dejá algo para los pobres', 'Ta bien, no me pises que estoy en el piso', 'De peores salí, tranquilo', 'Ahora viene lo bueno, vas a ver'],
  falta: ['Una más y a casa', 'Ya estoy pidiendo la grappa', 'Casi casi, no te levantes'],
  achica: ['Vos te achicás hasta con el 2', 'Te digo buenas tardes y no querés', 'Te corro con la mirada, jajaja'],
  todo: ['Vos querés todo, hasta la cuenta', 'No sabés decir que no, bo', '¿A todo decís que sí? Prestame plata'],
  florM: ['Florcita, para que huelas', 'Flor. Y sin regarla', 'Me salió un jardín'],
  florT: ['Otra flor, esto parece un velorio', 'Mucha flor y poco truco', 'Linda flor, regámela'],
  tarde: ['¿Te dormiste, bo?', 'Se le fue la hora al vecino', 'Despiértenlo, que le toca'],
  perros: ['¡Cuidado que muerden!', 'Los solté, agarrate', 'Hoy no comieron, te aviso'],
  duda: ['A ver, a ver…', 'Dejame pensar', '¿Será cierto?', 'Mmm…', 'Vos algo tenés…', 'Esa cara la conozco', 'No me gusta nada esto', 'Pah, qué dilema'],
  apuro: ['Dale que se enfría el mate', '¿Le pido una silla más cómoda?', 'Bo, cierran el bar', 'Jugá, que me jubilo de nuevo', 'Pensá tranquilo, tengo hasta marzo', '¿Querés que te sople?', 'Se me durmió la pierna esperando', 'Toc toc, ¿hay alguien?'],
  ganoTodo: ['Gracias, pasen por caja', 'Otro alumno más. ¿La revancha?', 'Te falta mucho bar, botija', 'Buena partida. Para mí, digo', 'Invitá vos, que perdiste'],
  pierdoTodo: ['Ta, hoy pago yo', 'Me ganaste, no lo cuentes', 'Las cartas, fueron las cartas', 'Revancha. Ahora mismo', 'Me distraje con la tele del bar'],
};
// Algo propio de cada personaje, mezclado con lo de todos.
export const PROPIAS = {
  carpincho: { gano: ['Tranqui, como en el agua', 'Yo ni me muevo y gano igual'], pierdo: ['No pasa nada, me tiro al agua'], hola: ['Vine del bañado a ganarte'], apuro: ['Yo tengo paciencia, pero no tanta'] },
  zorro: { mentira: ['Zorro viejo, qué querés', 'Te hice el cuento del tío'], gano: ['El zorro pierde el pelo, no las mañas'], corrio: ['Olí el miedo desde acá'], hola: ['Cuidame el gallinero, ya vuelvo'] },
  tero: { canto: ['¡Teru teru! ¿Querés o no?'], gano: ['Grito acá y tengo el nido allá'], mentira: ['Grité en un lado y el nido estaba en otro'], apuro: ['¡Teru teru! ¡Te toca!'] },
  mulita: { noquiero: ['Me meto en la cueva, chau', 'Me hago bolita y espero'], gano: ['Chiquita pero rendidora'], pierdo: ['Me escondo un ratito'] },
  abuela: { gano: ['Comé algo, m’hijo, que así no ganás', 'Tejí un buzo y te gané igual'], corrio: ['Abrigate que te vas corriendo'], pierdo: ['Dejé ganar al nene'], canto: ['¿Querés, corazón?'], hola: ['¿Comiste? Bueno, ahora perdé'], sabe: ['Abuela sabe: tenés {c}'] },
  pirata: { gano: ['¡Al abordaje!', 'Otro barquito hundido'], corrio: ['¡Hombre al agua!'], pierdo: ['Me hundieron, por ahora'], mentira: ['Con un ojo solo te vi venir'], canto: ['¿Querés o caminás por la tabla?'] },
  vampiro: { gano: ['Te estoy chupando los puntos', 'Qué puntos tan ricos'], pierdo: ['Me diste con el ajo'], corrio: ['Huele a miedo. Me encanta'], apuro: ['Dale, que amanece'], hola: ['Pasá, pasá. No muerdo… todavía'] },
  robot: { gano: ['Resultado: el esperado', 'Cálculo correcto. Otra vez'], pierdo: ['Error 404: cartas no encontradas'], sabe: ['Procesando… tenés {c}'], mentira: ['Mentira cargada con éxito'], apuro: ['Tiempo de respuesta: lamentable'], corrio: ['Humano asustado. Anotado'] },
  leopardo: { gano: ['Las manchas no se borran, los puntos tampoco'], corrio: ['Corré, me gusta cazar'], pierdo: ['Me limo las uñas y vuelvo'], canto: ['¿Te animás, bombón?'] },
  lobo: { gano: ['Bien de puerto: gano y me tiro al sol'], pierdo: ['Me vuelvo a la isla'], corrio: ['Nadá para otro lado'], hola: ['Vengo del puerto, no me corrés con poco'] },
  vaca: { gano: ['Muuuy fácil', 'Te estoy ordeñando'], pierdo: ['Muuuy mal lo mío'], corrio: ['Seguí la tropa, dale'], mentira: ['Era puro bife'] },
  sapo: { gano: ['Croac, otra para el charco'], chica: ['Croac… qué carta fea'], pierdo: ['Me tragué el sapo'], corrio: ['Saltaste antes de tiempo'], hola: ['Salí del pozo solo para esto'] },
  dodo: { gano: ['Extinto, pero no perdido', 'Dado por muerto y mirá'], pierdo: ['Con razón nos extinguimos'], hola: ['Volví de la extinción para esto'], apuro: ['Yo esperé trescientos años, dale'], mentira: ['Me creíste, y eso que ni existo'], corrio: ['No te extingas ahora'] },
  nandu: { corrio: ['¡Mirá cómo corre! Y eso que el ñandú soy yo'], pierdo: ['Meto la cabeza en el pasto un rato'], gano: ['Zancada larga, punto adentro'], hola: ['Vine corriendo desde Tacuarembó'], canto: ['¿Querés o salís disparando?'] },
  paloma: { gano: ['Una miguita más para el buche', 'Hoy ceno en la plaza'], pierdo: ['Me vuelvo a la cornisa'], corrio: ['Volaste sin que aplaudan'], hola: ['Vengo de 18 y Ejido, no me corrés'], mentira: ['Te la hice en el sombrero'] },
  aguila: { gano: ['Aguanto temporales, mirá si no aguanto esto', 'Firme como piedra'], pierdo: ['Se me aflojó una piedra'], hola: ['Vengo de Atlántida, de mirar el mar'], corrio: ['Te vi venir desde arriba'], canto: ['Desde acá arriba veo todo. ¿Querés?'] },
  yacare: { gano: ['Quietito, quietito… y ñácate', 'Yo espero, ustedes caen'], pierdo: ['Lágrimas de cocodrilo, tranqui'], corrio: ['No te metas al agua, entonces'], apuro: ['Yo espero todo el día, pero vos dale'], mentira: ['Parecía un tronco, ¿no?'] },
  tucan: { gano: ['Tengo olfato para esto', 'Con esta ñata huelo los puntos'], pierdo: ['Me quedé con un palmo de narices'], sabe: ['Lo huelo desde acá: {c}'], mentira: ['Te lo pinté de colores'], hola: ['Primero llega la ñata, después yo'], corrio: ['Olí el miedo, y mirá si huelo'] },
  chancho: { gano: ['Oinc, otra para el buche', 'Barro para ustedes, puntos para mí'], pierdo: ['Me dejaron hecho chorizo'], hola: ['Prendí el fuego y vine a ganarte'], corrio: ['Te fuiste antes del asado'], mentira: ['Te vendí gato por lechón'], apuro: ['Dale, que se me quema la carne'] },
};
const HABLA_MAS = { tranqui: .4, pillo: .55, zorro: .7 }, PJ_MAS = { mulita: .7, abuela: 1.2, vampiro: 1.2 };

// mem: lo que recuerda la mesa { id: último aviso visto, t: cuándo habló alguien, u: frases ya dichas, c: mano en la que ya cantó una carta }. quien(p): personaje.
export function comentar(s, mem, quien, nivel, ahora = Date.now()) {
  if (mem.g !== s.game || s.evId < (mem.id || 0)) { mem.g = s.game; mem.id = 0; mem.h = 0; } const nuevos = s.ev.filter(e => e.id > (mem.id || 0)), B = s.bots.map((b, p) => (b ? p : -1)).filter(p => p >= 0); mem.id = s.evId; mem.u ??= []; if (!B.length || !nuevos.length) return null;
  const m = s.muestra, op = [], fin = s.phase !== 'play', rivales = p => B.filter(b => team(b) !== team(p)), de = t => B.filter(b => team(b) === t), mas = (p, pri, prob, k, x) => p !== undefined && op.push({ p, pri, prob, k, ...(x || {}) });
  const esBot = p => s.bots[p], mesa = s.tricks.at(-1), fuerza = p => Math.max(0, ...inHand(s, p).map(c => rank(c, m)), ...(mesa.cards[p] && mesa.win === null ? [rank(mesa.cards[p], m)] : [])), T = s.cfg.target;
  if (s.handNo === 1 && s.game && !mem.h) { mem.h = 1; mas(uno(B), 30, .75, 'hola'); }
  let cantoP = null;
  for (const e of nuevos) {
    const riv = e.p >= 0 && !esBot(e.p) ? uno(rivales(e.p)) : undefined, yo = esBot(e.p) ? e.p : undefined;
    if (e.k === 'truco' || e.k === 'retruco' || e.k === 'vale4') { cantoP = e.p; mas(yo, 40, e.k === 'truco' ? .22 : .5, e.k === 'truco' ? 'canto' : 'revire'); }
    else if (['envido', 'real', 'falta'].includes(e.k)) { cantoP = e.p; mas(yo, 36, e.k === 'falta' ? .5 : .12, 'canto'); }
    else if (e.k === 'quiero') mas(yo, 42, .3, 'quiero');
    else if (e.k === 'noquiero' || e.k === 'mazo') {
      if (yo !== undefined) mas(yo, 45, .3, 'noquiero');
      else if (!e.solo && riv !== undefined) { const c = s.truco.by !== null && esBot(s.truco.by) && s.end && team(s.truco.by) !== team(e.p) ? s.truco.by : null, ce = s.env.by !== null && esBot(s.env.by) && !s.env.res && !s.end ? s.env.by : null;
        if (c !== null && fuerza(c) < 10 && s.tricks[0].win !== team(c)) mas(c, 80, .85, 'mentira', { emo: uno([0, 4]) }); // la mano ya terminó: puede contarlo
        else if (c !== null) mas(c, 60, .5, 'corrio'); else if (ce !== null) mas(ce, 55, .35, 'corrio'); }
    }
    else if (e.k === 'tanto' && !e.f && e.n === null && s.env.res) { const w = s.env.res.win, b = uno(de(w)), c = uno(de(1 - w)); if (b !== undefined && !esBot(e.p)) mas(b, 50, .45, 'tantosGano'); else if (c !== undefined && s.env.res.show.some(q => !esBot(q))) mas(c, 48, .35, 'tantosPierdo'); }
    else if (e.k === 'flor' && !e.m) { if (yo !== undefined) mas(yo, 34, .25, 'florM'); else mas(riv, 34, .3, 'florT'); }
    else if (e.k === 'tarde') mas(riv, 70, .8, 'tarde');
    else if (e.k === 'perros') mas(yo, 75, .8, 'perros');
    else if (e.k === 'carta') {
      const t = s.tricks.find(t => t.cards[e.p] === e.c); if (!t) continue; const otras = t.cards.map((c, q) => (c && team(q) !== team(e.p) ? rank(c, m) : 0)), mx = Math.max(...otras);
      if (yo !== undefined) { if (mx >= 15 && e.r > mx) mas(yo, 65, .7, 'mateo', { emo: 0 }); }
      else if (riv !== undefined) { if (e.r === 19) mas(riv, 46, .4, 'dos', { emo: 3 }); else if (e.r >= 15 && e.r > mx) mas(riv, 38, .22, 'grande'); else if (e.r <= 3 && (mx > e.r || !mx)) mas(riv, 20, .14, 'chica'); }
    }
  }
  if (s.phase === 'over') { const g = uno(de(s.winner)), q = uno(de(1 - s.winner)); if (s.end?.why !== 'tiempo') { const c = uno([g, q].filter(x => x !== undefined)); mas(c, 90, .85, c === g ? 'ganoTodo' : 'pierdoTodo', { emo: c === g ? uno([0, 4]) : uno([2, 3]) }); } }
  else if (fin && s.end) {
    if (s.env.by !== null && esBot(s.env.by) && !s.env.res && !s.flor.sung.some(Boolean) && nuevos.length && s.ev.some(e => e.k === 'noquiero' && !esBot(e.p)) && envidoPts(s.hands[s.env.by], m) < 25) mas(s.env.by, 57, .45, 'mentiraE', { emo: uno([0, 4]) });
    const w = s.end.win, g = uno(de(w)), q = uno(de(1 - w)), quer = s.truco.val > 1 && s.end.why === 'cartas', dif = s.score[w] - s.score[1 - w], hum = [0, 1].map(t => s.st.reduce((a, x, p) => (team(p) === t && !esBot(p) ? { q: a.q + x.q, n: a.n + x.nq } : a), { q: 0, n: 0 }));
    if (g !== undefined) { mas(g, quer ? 58 : 24, quer ? .55 : .24, quer ? 'ganoTruco' : 'gano', { emo: Math.random() < .4 ? uno([0, 1, 4]) : undefined }); if (s.racha[w] >= 3) mas(g, 52, .4, 'racha'); if (dif >= T * .4) mas(g, 28, .18, 'arriba'); if (T - s.score[w] <= 2) mas(g, 54, .35, 'falta'); const h = hum[1 - w]; if (h.n >= 5 && h.n > h.q * 1.8) mas(g, 44, .16, 'achica'); }
    if (q !== undefined) { mas(q, quer ? 56 : 22, quer ? .5 : .22, quer ? 'pierdoTruco' : 'pierdo', { emo: Math.random() < .4 ? uno([2, 3]) : undefined }); if (dif >= T * .4) mas(q, 27, .18, 'abajo'); const h = hum[w]; if (h.q >= 6 && h.q > h.n * 3) mas(q, 43, .14, 'todo'); }
    if (s.n === 4 && s.end.why === 'cartas') { if (g !== undefined) mas(g, 57, .3, 'parejaGano'); if (q !== undefined) mas(q, 55, .28, 'parejaPierdo'); }
  } else if (nivel !== 'tranqui' && mem.c !== s.game + '.' + s.handNo && nuevos.some(e => e.k === 'carta' || e.k === 'tanto' || e.k === 'quiero')) {
    // ¿Puede saber sin dudas qué carta te queda? El Pillo se da cuenta a veces; el Zorro viejo, siempre.
    for (const p of B) { if (nivel === 'pillo' && Math.random() > .3) continue; const c = certeza(s, p); if (!c || esBot(c.q)) continue; const x = c.k === 'c' ? { k: c.gano === false ? 'sabeMala' : 'sabe', c: c.cartas.map(z => nombre(z, m)).join(' y ').replace(/^(el \d+) (de .+) y (el \d+) \2$/, '$1 y $3 $2') } : c.k === 'n' ? { k: 'sabeNum', n: c.n } : { k: 'sabeNegra' }; mas(p, 85, .92, x.k, { ...x, emo: c.gano === false ? 2 : 0, carta: 1 }); break; }
    if (nivel === 'zorro' && nuevos.some(e => (e.k === 'carta' || e.k === 'tanto') && !esBot(e.p)) && Math.random() < .7) { const p = uno(B), o = olfato(s, p); if (o && !esBot(o.q)) mas(p, o.k === 'p' ? 62 : 33, o.k === 'p' ? .6 : .3, { p: 'tienePieza', nada: 'huele', algo: 'hueleMucho' }[o.k], { n: o.n, emo: o.k === 'nada' ? 0 : undefined }); }
  }
  if (!op.length) return null; const f = HABLA_MAS[nivel] || 1; op.sort((a, b) => b.pri - a.pri);
  for (const o of op) {
    if (ahora - (mem.t || 0) < (o.pri >= 65 ? 8000 : 20000) || Math.random() > o.prob * f * (PJ_MAS[quien(o.p)] || 1)) continue;
    let l = null; for (let i = 0; i < 6 && !(l && l.length <= 60); i++) { const f = frase(o.k, quien(o.p), mem); l = f && f.replace('{c}', o.c).replace('{n}', NUM[o.n] && o.k === 'sabeNum' ? NUM[o.n] : o.n); } if (!l) continue; if (l.length > 60) l = `Tenés ${o.c}`; mem.t = ahora; if (o.carta) mem.c = s.game + '.' + s.handNo;
    return { p: o.p, t: l, emo: o.emo };
  }
  return null;
}
// Lo mismo, pero ya dicho en la mesa.
export function hablar(s, mem, quien, nivel) { const c = comentar(s, mem, quien, nivel); if (!c) return false; say(s, c.p, 'dice', { t: c.t }); if (c.emo !== undefined) say(s, c.p, 'emo', { n: c.emo }); return true; }
// Cuánto aguanta callado un bot antes de apurar al que está pensando (ms), o 0 si esta vez no dice nada.
export const apuro = (s, mem, ahora = Date.now()) => (ahora - (mem.a || 0) < 120e3 || Math.random() > .25 ? 0 : s.cfg.time ? Math.max(8, s.cfg.time * .55) * 1000 : 17000 + Math.random() * 8000);
// Una frase que no se haya dicho hace poco. Las propias del personaje salen más seguido.
export function frase(k, pj, mem) {
  const mias = PROPIAS[pj]?.[k] || []; mem.u ??= []; const pool = mias.length && Math.random() < .45 ? mias : FRASES[k] || []; let l = pool.filter(x => !mem.u.includes(x)); if (!l.length) l = (FRASES[k] || []).filter(x => !mem.u.includes(x)); if (!l.length) l = pool; const t = uno(l); if (!t) return null; mem.u.push(t); if (mem.u.length > 45) mem.u.shift(); return t;
}
