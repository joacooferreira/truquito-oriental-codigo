// Contenido del tutorial. v: lo que dice el instructor ({w: Washington, r: Rulo} o un texto para los dos); b: lo que se ve en el pizarrón.
// Cada mano guiada (g) se comprueba en test/tuto.test.mjs contra el motor del juego.
export const T = t => `<h3>${t}</h3>`, P = t => `<p>${t}</p>`;
export const C = (cs, caps = [], o = {}) => `<div class="fila-c ${o.c || ''}">${cs.map((c, i) => `<figure${o.no?.includes(c) ? ' class="off"' : ''}><carta-x c="${c}"></carta-x>${caps[i] !== undefined ? `<figcaption>${caps[i]}</figcaption>` : ''}</figure>`).join('')}</div>`;
export const MU = c => `<div class="mues"><carta-x c="${c}"></carta-x><span>Muestra</span></div>`;
const TB = (h, r) => `<table>${h ? `<tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>` : ''}${r.map(f => `<tr>${f.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
const cuenta = t => `<strong class="cuenta">${t}</strong>`;

export const MAESTROS = {
  w: { k: 'washington', n: 'Don Washington', c: 'Washington', lugar: 'boliche', d: 'El vivo. Te pone pillo de una y te cuenta las mañas.',
    hola: 'Arrimate, que te enseño el truco de verdad. Cincuenta años de bar y todavía no me pescaron una mentira.',
    vuelve: '¿Te cansaste del tranquilo? Vení, que conmigo salís pillo.',
    bien: ['¡Esa es la que va!', '¡Ahí está! Salió con pique.', '¡Eso! Ya me estás dando miedo.', 'Mirá vos, aprende rápido.', '¡Bien ahí! Ni yo lo hubiera hecho mejor. Bueno, sí.'],
    mal: ['No, no, no. Con eso te despluman.', '¡Epa! Así perdés hasta la boina.', 'Ay, ay, ay. Vamos de nuevo.', 'Con esa me pagás la ronda.', 'No era por ahí.'] },
  r: { k: 'rulo', n: 'Rulo', c: 'Rulo', lugar: 'rancho', d: 'El tranqui. Sin apuro, con mate, pero ojo que juega bien.',
    hola: 'Buenas. Acá vamos sin apuro: un mate, la playa y el truco. Cuando te quieras acordar, ya jugás.',
    vuelve: 'Buenas de nuevo. Bajá un cambio, que esto se disfruta.',
    bien: ['Tal cual.', 'De una, esa era.', 'Ahí va. Fácil, ¿viste?', 'Joya, la sacaste.', 'Impecable. Tomate un mate.'],
    mal: ['Casi. Pará que te explico.', 'Nah, por ahí no. Todo bien.', 'Tranqui, a todos nos pasó.', 'Mmm, mirá de nuevo.', 'No era, pero ahora te queda.'] },
};

export const SESIONES = [
{ k: 'meta', t: 'De qué va', d: 'El objetivo y de dónde salen los puntos', p: [
  { v: { w: 'Tres cartas cada uno y a ver quién es más vivo. En el truco no gana el que tiene mejores cartas: gana el que mejor las cuenta.', r: 'Es fácil: tres cartas cada uno, se juegan de a una y se van sumando puntos. Lo lindo es que se puede mentir.' },
    b: T('El truco, en una línea') + C(['dorso', 'dorso', 'dorso']) + P('Dos equipos, tres cartas por jugador y muchas ganas de engrupir al de enfrente.') },
  { v: { w: 'Gana el primero que llega a 40. Los primeros 20 son las malas; de ahí para arriba, las buenas. Tocá y anotá, que acá se anota con fósforos.', r: 'Se juega a 40 puntos. Hasta 20 estás en malas, después pasás a buenas. Tocá el botón y vas viendo cómo se anota.' },
    b: T('Malas y buenas'), toy: 'fosforos' },
  { q: 'Llevás 23 puntos. ¿Cómo se dice en la mesa?', o: [['3 buenas', 1, 'Son las 20 malas completas y 3 más. Se cuenta solo lo que llevás de buenas.'], ['23 malas', 0, 'Las malas terminan en 20. De ahí para arriba ya son buenas.'], ['17 buenas', 0, '17 es lo que te falta para ganar, no lo que llevás.']] },
  { v: { w: 'Hay cuatro formas de rascar puntos. Tocá cada una. El que solo mira la mano, pierde la mitad del negocio.', r: 'Los puntos salen de cuatro lugares. Tocalos y te cuento cada uno.' },
    b: T('De dónde salen los puntos'), toy: 'fuentes' },
  { q: '¿Con qué podés sumar aunque después pierdas la mano?', o: [['Con el envido o la flor', 1, 'Se cobran aparte, al principio de la mano. Después podés perder las cartas y esos puntos ya son tuyos.'], ['Con el truco', 0, 'El truco sube lo que vale la mano. Si la perdés, lo cobra el otro.'], ['Con nada', 0, 'El envido y la flor se cobran aparte de quién gane la mano.']] },
] },
{ k: 'cartas', t: 'Quién mata a quién', d: 'La muestra, las piezas, las matas y el resto', p: [
  { v: { w: 'Después de repartir se da vuelta una carta: la muestra. Las de ese palo que ves acá son las piezas, y matan a todo lo demás. Cambiá el palo y mirá.', r: 'La carta que queda dada vuelta es la muestra. Estas cinco de su palo son las piezas, las más fuertes. Tocá el botón y fijate cómo cambian.' },
    b: T('La muestra y las piezas'), toy: 'piezas' },
  { q: '¿Cuál es la más fuerte?', mu: 'o7', cs: ['e1', 'o4', 'c3', 'b5'], ok: 'o4', si: 'El 4 de oros es pieza porque la muestra es de oros. Solo le gana el 2.', no: { e1: 'Es la mata más brava, pero cualquier pieza le gana.', c3: 'Es la mejor de las comunes, nada más.', b5: 'El 5 es pieza solo si es del palo de la muestra. De bastos es de lo más flojo.' } },
  { v: { w: 'Abajo de las piezas están las cuatro matas. Esas valen siempre, con cualquier muestra. Grabátelas a fuego.', r: 'Después vienen cuatro cartas especiales, las matas. No dependen de la muestra: siempre están ahí.' },
    b: T('Las matas') + C(['e1', 'b1', 'e7', 'o7'], ['1.ª', '2.ª', '3.ª', '4.ª']) + T('Y las comunes') + C(['c3', 'c2', 'c1', 'c12', 'c11', 'c10', 'c7', 'c6', 'c5', 'c4'], [], { c: 'chica' }) + P('De la más fuerte a la más floja, da igual el palo. Dos iguales empardan.') },
  { q: 'Tocalas de la más fuerte a la más floja.', mu: 'c6', ord: ['o3', 'e1', 'b12', 'c5'] },
  { v: { w: 'Una trampita que no sabe ni la mitad: si la muestra es una pieza, el 12 de ese palo ocupa su lugar. ¿Salió el 2? El 12 vale como el 2.', r: 'Un detalle lindo: si la muestra justo es una pieza, el 12 de ese palo toma su lugar. Es como un suplente.' },
    b: T('El 12 suplente') + MU('b2') + C(['b12'], ['Vale como el 2']) },
  { q: '¿Y ahora cuál gana?', mu: 'b2', cs: ['e1', 'b4', 'b12', 'o3'], ok: 'b12', si: 'El 2, que es la pieza más alta, está en la mesa como muestra. El 12 de bastos vale como ese 2 y le gana a todas.', no: { e1: 'Es una mata. Las piezas le ganan, y acá hay dos.', b4: 'Es pieza, pero hay una más alta. Acordate del suplente.', o3: 'Una común. Tiene tres por encima.' } },
  { v: { w: 'Ahora sin pensar mucho. Seis duelos: tocá la que mata.', r: 'Un jueguito rápido: seis duelos. Tocá la que gana, o parda si empatan.' }, duelo: 6 },
] },
{ k: 'mano', t: 'La mano', d: 'Ganar dos de tres, quién sale y las pardas', p: [
  { v: { w: 'Cada mano son tres bazas: una carta cada uno, la más alta se la lleva. El que gana dos, gana la mano. Sale el mano, que es el que está a la derecha del que repartió.', r: 'La mano se juega al mejor de tres. Cada vuelta es una baza: tiran una carta cada uno y gana la más alta. Arranca el mano.' },
    b: T('Mejor de tres') + TB(null, [['Primera baza', 'Sale el <b>mano</b>'], ['Segunda', 'Sale quien ganó la primera'], ['Tercera', 'Solo si van una a una']]) + P('El que reparte es <b>pie</b>: juega último, y ver antes de tirar es una ventaja bárbara.') },
  { v: { w: 'Dejemos el pizarrón. Jugala vos y yo te soplo.', r: 'Mejor jugando. Dale, que te acompaño.' }, g: {
    rival: 'mulita', solo: 'carta', mano: 0, mu: 'e6', yo: ['o3', 'b1', 'c5'], riv: ['e12', 'o7', 'b4'], g: [
      { d: 'Sos mano, salís vos. Tenés un 3, que es buenísimo, y el 1 de bastos, que es una mata. ¿Con cuál abrís?', ok: ['carta:o3'], si: 'Bien: abriste fuerte y te guardaste la mejor.', no: { 'carta:b1': 'Esa es tu mejor carta. Si la gastás de entrada, te quedás sin nada para cerrar.', 'carta:c5': 'Con el 5 le regalás la primera. Y ganar la primera es media mano.' } },
      { r: 'carta:e12', d: 'Tiró un 12. Tu 3 lo mata: la primera es tuya y volvés a salir.' },
      { d: 'Con una más ganás. ¿Qué tirás?', ok: ['carta:b1'], no: { 'carta:c5': '¿Para qué esperar? Con el 1 de bastos la cerrás ahora.' } },
      { r: 'carta:o7' }], fin: 'Dos bazas y listo, ni hizo falta la tercera. Un punto para vos.' } },
  { v: { w: 'Si las dos cartas son iguales de fuertes, es parda. Y acá es donde el que sabe le saca plata al que no.', r: 'A veces empatan. Eso se llama parda, y tiene sus reglas. Son cortitas.' },
    b: T('Las pardas') + TB(['Si empardan…', 'Gana…'], [['La primera', 'Quien gane la segunda'], ['La segunda o la tercera', 'Quien ganó la primera'], ['Las tres', 'El mano']]) + P('Después de una parda sale el mano.') },
  { v: { w: 'Situación de bar. Mirá bien antes de tirar.', r: 'Esta pasa todo el tiempo. Pensala un segundo.' }, g: {
    rival: 'sapo', solo: 'carta', mano: 1, mu: 'o6', yo: ['c3', 'e7', 'b4'], riv: ['b3', 'c1', 'o12'], g: [
      { r: 'carta:b3' },
      { d: 'Te tiró un 3. Vos tenés otro 3 y el 7 de espadas, que es mata. ¿Qué hacés?', ok: ['carta:c3'], si: '¡Parda! Ahora la segunda define todo, y vos tenés el 7 de espadas guardado.', no: { 'carta:e7': 'Le ganás esta, pero te quedan un 3 y un 4 para el resto. Empardá con el 3: después, la que gane la segunda gana la mano.', 'carta:b4': 'Con el 4 le regalás la primera. Tenés cómo pelearla.' } },
      { r: 'carta:c1' },
      { d: 'Salió con un 1 de copas, que es común. La que gane esta, gana la mano.', ok: ['carta:e7'], no: { 'carta:b4': 'Con ese 4 perdés. ¡Tenés el 7 de espadas esperando!' } }], fin: 'Eso es jugar al truco: empardar sabiendo lo que te guardaste.' } },
  { q: 'Ganaste la primera y empardan la segunda. ¿Quién gana la mano?', o: [['Vos', 1, 'Con la primera ganada, cualquier parda después te sirve. Por eso vale tanto.'], ['El mano', 0, 'El mano solo desempata si empardan las tres.'], ['Hay que jugar la tercera', 0, 'No hace falta: con la primera ganada y una parda, ya está.']] },
  { v: { w: 'Tres manitos solo con cartas, sin gritos. Yo miro de costado y te digo lo que pienso.', r: 'Juguemos tres manos tranquilas, solo cartas. Si te trancás, tocá “¿Qué hago?”.' }, l: { manos: 3, solo: 'carta', rival: 'mulita' } },
] },
{ k: 'envido', t: 'El envido', d: 'Contar el tanto, cantarlo y saber cuándo no', p: [
  { v: { w: 'El envido es otra pelea, aparte de las cartas fuertes: quién tiene más tanto. Dos del mismo palo valen 20 más sus números.', r: 'Acá no importa qué carta mata, importa sumar. Si tenés dos del mismo palo, son 20 más los dos números.' },
    b: T('Contar el envido') + C(['c7', 'c6', 'e1'], [], { no: ['e1'] }) + cuenta('20 + 7 + 6 = 33') + P('Las figuras (10, 11 y 12) valen 0. Si son tres palos distintos, vale tu número más alto.') },
  { q: '¿Cuánto tenés de envido?', mu: 'e6', cv: ['o5', 'o12', 'b7'], o: [['25', 1, 'El 5 y el 12 son de oros: 20, más 5, más 0 de la figura.'], ['37', 0, 'El 12 es figura y vale 0, no 12.'], ['27', 0, 'El 7 es de bastos, no hace pareja con los oros.'], ['5', 0, 'Te olvidaste de los 20 por tener dos del mismo palo.']] },
  { v: { w: 'Y si te toca una pieza, a cobrar: ella sola vale cerca de 30, y le sumás tu otra carta más alta.', r: 'Las piezas acá también son una fiesta. Valen un montón, y les sumás el número de tu otra carta más alta.' },
    b: T('Envido con pieza') + TB(null, [['El 2', '30'], ['El 4', '29'], ['El 5', '28'], ['El 11 y el 10', '27']]) + `<div class="juntos">${MU('c6')}${C(['c4', 'e7', 'b3'], [], { no: ['b3'] })}</div>` + cuenta('29 + 7 = 36') },
  { q: '¿Y con esta mano?', mu: 'b7', cv: ['b2', 'o6', 'e12'], o: [['36', 1, 'El 2 de bastos es pieza: 30. Más el 6, que es tu otra carta más alta.'], ['28', 0, 'Eso sería 20 + 2 + 6, pero el 2 es pieza y vale 30 él solo.'], ['42', 0, 'El 12 es figura: suma 0.'], ['30', 0, 'Bien la pieza, pero falta sumarle el 6.']] },
  { v: { w: 'Cinco al toque. En la mesa nadie te espera a que cuentes con los dedos.', r: 'Practicamos cinco, tranqui. Te explico cada una.' }, tantos: 5 },
  { v: { w: 'Se canta antes de tirar tu primera carta. Si te lo suben y no querés, pagás solo lo que ya estaba. Achicarse a tiempo también es saber.', r: 'Se puede cantar hasta que jugás tu primera carta. Y se puede ir subiendo: si no querés, pagás lo de antes.' },
    b: T('Cuánto vale') + TB(['', 'Quiero', 'No quiero'], [['Envido', '2', '1'], ['Envido, envido', '4', '2'], ['Real envido', '3', '1'], ['Envido, real envido', '5', '2'], ['Falta envido', 'ya vas a ver', '1 o lo anterior']]) + P('Si empatan, gana el mano.') },
  { v: { w: 'Situación. El Zorro es mano y te canta de una.', r: 'Vamos a la mesa. Es mano el otro y arranca cantando.' }, g: {
    rival: 'zorro', solo: 'envido', mano: 1, mu: 'e3', yo: ['c7', 'c5', 'b1'], riv: ['o6', 'o4', 'e12'], g: [
      { r: 'envido' },
      { d: 'Te cantó envido. Tenés 7 y 5 de copas. Contá y contestá.', ok: ['quiero'], si: 'Los dice primero el mano: 30. Vos dijiste 32 y te llevás 2. Si no lo superabas, decías “son buenas”.', no: { noquiero: '¡Tenés 32! Con eso no se achica nadie.', real: 'Con 32 da para subirla, está bien pensado. Esta vez decí quiero y mirá cómo se dicen los tantos.', envido: 'Se puede revirar, sí. Pero primero mirá cómo es la simple: decí quiero.', falta: 'Con 32 te la jugarías bien. Para aprender, vamos por la simple: quiero.', mazo: 'Si te vas, le regalás todo.' } },
      { r: 'carta:o6' },
      { d: 'Ahora las cartas. Salió con un 6. Ganale con la más barata que te alcance.', ok: ['carta:c7'], si: 'Con el 7 alcanzaba. Las buenas no se gastan de más.', no: { 'carta:b1': 'Ganás, pero gastás una mata para matar un 6. El 7 alcanza.', 'carta:c5': 'El 5 pierde contra el 6. Tenés con qué ganarle.' } },
      { d: 'Y ahora cerrala.', ok: ['carta:b1'], no: { 'carta:c5': 'Con el 1 de bastos se termina ya.' } },
      { r: 'carta:e12' }], fin: 'Dos del envido y uno de la mano: tres puntos en una sola mano.' } },
  { v: { w: 'Otra. Acá se ve quién es vivo y quién es orgulloso.', r: 'Esta es al revés. Fijate qué conviene.' }, g: {
    rival: 'sapo', solo: 'envido', mano: 1, mu: 'e3', yo: ['c11', 'o4', 'b5'], riv: ['e7', 'e6', 'c12'], g: [
      { r: 'real' },
      { d: 'Te cantó real envido. Son tres palos distintos: tenés 5. ¿Qué hacés?', ok: ['noquiero'], no: { quiero: 'Con 5 perdés casi seguro, y pagás 3. Si no querés, pagás 1.', falta: 'Con 5 y a todo o nada… Hay que tener coraje, pero hoy no.', mazo: 'Si te vas al mazo pagás el envido y además la mano. Con decir “no quiero” seguís jugando.' } },
      { corta: 'Perdiste 1 en vez de 3. Eso también es ganar. Tenía 33.' }] } },
  { v: { w: 'La falta envido es la apuesta grande. Se mira al que va adelante. Si está en malas, vale lo que le falta para entrar en buenas. Si ya está en buenas, lo que le falta para ganar.', r: 'La falta es la más grande. Mirás al que va ganando: en malas, lo que le falta para las buenas; en buenas, lo que le falta para terminar.' },
    b: T('Falta envido') + TB(['Van', 'El de adelante', 'Vale'], [['14 a 9', 'En malas: le faltan 6 para las 20', '<b>6</b>'], ['32 a 18', 'En buenas: le faltan 8 para las 40', '<b>8</b>'], ['0 a 0', 'En malas: le faltan 20', '<b>20</b>']]) + P('En algunas mesas, en malas se juega toda la partida. Preguntá antes de sentarte.') },
  { q: 'Van 12 a 17, a 40 puntos. ¿Cuánto vale la falta envido?', o: [['3', 1, 'El que va adelante tiene 17 y está en malas: le faltan 3 para entrar en buenas.'], ['8', 0, 'Eso le falta al que va perdiendo. Se mira siempre al que va adelante.'], ['23', 0, 'Eso le falta para ganar la partida, pero todavía está en malas: se cuenta hasta las 20.']] },
  { q: 'Van 35 a 30. ¿Y ahora?', o: [['5', 1, 'El de adelante ya está en buenas: le faltan 5 para las 40.'], ['10', 0, 'Eso le falta al que va perdiendo.'], ['20', 0, 'Ya pasaron las malas los dos: se cuenta hasta el final.']] },
  { v: { w: 'Tres manos con envido. Si tenés, cantá. Y si no tenés… bueno, eso lo vemos después.', r: 'Tres manos más, ahora con envido. Yo te voy diciendo.' }, l: { manos: 3, solo: 'envido', rival: 'zorro' } },
] },
{ k: 'flor', t: 'La flor', d: 'Tres del mismo palo y chau envido', p: [
  { v: { w: 'La flor es la reina de la mesa. Vale 3 y mata al envido en el acto. Hay tres maneras de tenerla.', r: 'La flor es cuando te vienen las tres hermanadas. Vale 3 puntos y borra el envido. Se arma de tres formas.' },
    b: T('Tres formas de tener flor') + MU('o6') + C(['c7', 'c4', 'c12'], [], { c: 'media' }) + P('Tres del mismo palo') + C(['o2', 'o5', 'e1'], [], { c: 'media' }) + P('Dos piezas y cualquiera') + C(['o4', 'b7', 'b3'], [], { c: 'media' }) + P('Una pieza y dos del mismo palo') },
  { q: '¿Cuál de estas NO es flor?', mu: 'o6', hs: [[['o4', 'b7', 'e2'], 1, 'Hay una sola pieza, y las otras dos son de palos distintos. No alcanza.'], [['e3', 'e5', 'e11'], 0, 'Tres de espadas: es flor.'], [['o2', 'b7', 'b3'], 0, 'Una pieza y dos de bastos: es flor.'], [['o4', 'o5', 'c1'], 0, 'Dos piezas: es flor, venga lo que venga con ellas.']] },
  { v: { w: 'Para contarla suman las tres. Acá no se deja nada en el tintero.', r: 'Se cuenta parecido al envido, pero acá entran las tres cartas.' },
    b: T('Contar la flor') + C(['b7', 'b6', 'b3'], [], { c: 'media' }) + cuenta('20 + 7 + 6 + 3 = 36') + `<div class="juntos">${MU('o6')}${C(['o4', 'b7', 'b3'], [], { c: 'media' })}</div>` + cuenta('29 + 7 + 3 = 39') + P('Con dos piezas: la más alta entera, y de la otra solo la última cifra.') },
  { v: { w: 'Contame estas tres.', r: 'Tres para practicar.' }, tantos: 3, flor: 1 },
  { v: { w: 'Mirá lo que te vino.', r: 'A ver qué te tocó.' }, g: {
    rival: 'vaca', flor: 1, mano: 0, mu: 'b3', yo: ['o6', 'o5', 'o3'], riv: ['c3', 'e4', 'b12'], g: [
      { lee: 'Tres de oros: ¡flor! Es obligatoria, así que el juego la canta sola. Ya sumaste 3 y no hay envido.' },
      { d: 'Ahora se juegan las cartas como siempre. Abrí con lo mejor que tengas.', ok: ['carta:o3'], no: { '*': 'Tu mejor carta es el 3. Con flor cobrada, ganar la mano es propina.' } },
      { r: 'carta:c3' },
      { corta: 'Parda. Lo demás ya lo sabés jugar. Lo importante: la flor ya está cobrada, gane quien gane.' }] } },
  { v: { w: '¿Y si el otro también tiene? Ahí se pone lindo.', r: 'A veces los dos tienen flor. Mirá.' }, g: {
    rival: 'lobo', flor: 1, mano: 1, mu: 'b3', yo: ['c7', 'c6', 'c4'], riv: ['e6', 'e5', 'e12'], g: [
      { d: 'Cantó flor, pero la tuya es de 37, altísima. Con “La mía es flor” la dejás ahí. Si él también, se cuentan al final y la más alta cobra 3. Tocala.', ok: ['flor'], si: 'Bien. Ahora le toca a él: la acepta o la sube.', no: { cfe: 'Con 37 da para subirla: valdría 5. Primero aprendé la simple: “La mía es flor”.', cf: 'La contraflor vale 6 y con 37 se puede. Primero la simple: “La mía es flor”.', cfr: 'Eso es jugarse la partida entera en una mano. Guardalo para cuando vengas perdiendo.' } },
      { r: 'flor', d: 'También dijo “la mía es flor”. Listo, no se dice más nada hasta el final. Ahora, a jugar las cartas.' },
      { r: 'carta:e12' },
      { d: 'Salió con un 12 y nada tuyo le gana. ¿Cuál entregás?', ok: ['carta:c4'], si: 'Eso: si vas a perder una baza, perdela con lo peor.', no: { '*': 'Perdés igual. Entregá la más floja y guardá las otras.' } },
      { r: 'carta:e6' },
      { d: 'Un 6. A este sí le ganás.', ok: ['carta:c7'], no: { '*': 'Con el 6 empardás, y como él ganó la primera, gana la mano. Usá el 7.' } },
      { d: 'Una a una. Te queda el 6.', ok: ['carta:c6'], no: {} },
      { r: 'carta:e5' }], fin: '¡La diste vuelta con tres cartas flojas! Y al final se contaron las flores: 37 contra 31, son 3 más.' } },
  { v: { w: 'Si querés más sangre, la flor se sube. Pero cuidado con el que sube muy contento.', r: 'La flor también se puede subir, como el envido.' },
    b: T('Subir la flor') + TB(['', 'Quiero', 'Me achico'], [['Con flor envido', '5', '3'], ['Contraflor', '6', '3 o 5'], ['Contraflor al resto', 'La partida', 'lo anterior']]) },
  { q: 'Te cantan contraflor y la tuya es de 26. ¿Qué hacés?', mu: 'b10', cv: ['e4', 'e2', 'e12'], o: [['Con flor me achico', 1, '26 es de las flores más bajas que hay. Pagás 3 y no 6.'], ['Con flor quiero', 0, 'Una flor suele andar bien arriba de 30. Con 26 estás regalando 6 puntos.'], ['Contraflor al resto', 0, 'Te jugás la partida con una flor bajísima. Ni borracho.']] },
] },
{ k: 'truco', t: 'El truco', d: 'Subir la mano, querer y el envido está primero', p: [
  { v: { w: 'Llegamos a lo bueno. Gritás truco y la mano vale más. Si el otro no quiere, cobrás sin mostrar nada. Ahí nace la mentira.', r: 'Sin gritar, la mano vale 1. Con truco se va subiendo, y el otro decide si te banca o se baja.' },
    b: T('Cuánto vale la mano') + TB(['', 'Quiero', 'No quiero'], [['Sin gritar', '1', ''], ['Truco', '2', '1'], ['Retruco', '3', '2'], ['Vale cuatro', '4', '3']]) + P('Se grita en tu turno, en cualquier baza.') },
  { q: 'Te gritan truco y decís quiero. ¿Quién puede gritar retruco después?', o: [['Vos', 1, 'Sube solo quien dijo quiero. Te quedaste con la palabra y la usás cuando te convenga.'], ['El que gritó truco', 0, 'Él ya habló. Ahora la palabra es tuya.'], ['Cualquiera de los dos', 0, 'Se van turnando: sube quien aceptó el último.']] },
  { v: { w: 'Situación. Te vino linda. No seas buena persona.', r: 'Dale, probalo en la mesa.' }, g: {
    rival: 'leopardo', mano: 0, mu: 'c7', yo: ['e1', 'o3', 'b6'], riv: ['b12', 'c1', 'e4'], g: [
      { d: 'Tenés el 1 de espadas, un 3 y un 6. De envido no hay nada. ¿Con qué abrís?', ok: ['carta:o3'], no: { 'carta:e1': 'Esa guardala: es la que te cierra la mano.', 'carta:b6': 'Le regalás la primera. Abrí con el 3.', truco: 'Podrías gritar ya. Pero si primero ganás una baza, vas mucho más firme.', '*': 'Tenés 6 de envido. Dejalo ahí y jugá una carta.' } },
      { r: 'carta:b12' },
      { d: 'Ganaste la primera y te queda la carta más brava de las comunes. ¿Y ahora?', ok: ['truco'], no: { 'carta:e1': 'Ganás igual, pero por 1. Con la mano asegurada, primero se grita.', 'carta:b6': 'No regales nada. Vas ganando y tenés el 1 de espadas.', mazo: '¿Con el 1 de espadas en la mano? ¡Ni loco!' } },
      { r: 'quiero' },
      { d: 'Picó. Mostrale.', ok: ['carta:e1'], no: { '*': 'Ahora sí: el 1 de espadas.' } },
      { r: 'carta:c1' }], fin: 'Dos puntos en vez de uno, con las mismas cartas. Esa es la diferencia.' } },
  { v: { w: 'Esta te la regalo, que a mí me costó años: el envido está primero.', r: 'Una de las jugadas más lindas del truco. Mirá.' }, g: {
    rival: 'sapo', mano: 1, mu: 'b3', yo: ['c7', 'c4', 'o6'], riv: ['e1', 'b1', 'o12'], g: [
      { r: 'truco' },
      { d: 'Te gritó truco de entrada. Tus cartas son flojas, pero tenés 31 de envido. Todavía no jugaste…', ok: ['envido'], si: '¡Eso! El envido está primero: se resuelve antes de contestar el truco.', no: { noquiero: 'Pagás 1 y te vas con 31 de envido en el bolsillo. Cantalo antes.', quiero: 'Con esas cartas perdés, y al querer el truco se cierra el envido.', real: 'Con 31 se puede. Vamos con el simple para verlo claro: envido.', falta: 'Tranqui, con el envido simple alcanza para aprenderla.', retruco: '¿Con un 7, un 6 y un 4? Eso ya es otra sesión.', mazo: 'Tenés 31 de envido. ¡Usalo!' } },
      { r: 'quiero' },
      { d: 'Ganaste 2. Ahora sí, falta contestar el truco. ¿Con un 7, un 6 y un 4?', ok: ['noquiero'], no: { quiero: 'Ese gritó antes de jugar: algo tiene. Con estas cartas, no.', retruco: 'Coraje te sobra, cartas no.', mazo: 'Es lo mismo que no querer. Decilo con todas las letras: no quiero.' } }], fin: 'Cobraste 2 y pagaste 1. Con una mano que para el truco no servía para nada.' } },
  { q: 'Perdiste la primera, te quedan un 6 y un 4, y te gritan truco. ¿Qué hacés?', o: [['No quiero', 1, 'Pagás 1 y a otra cosa. Necesitabas ganar las dos que quedan con un 6 y un 4.'], ['Quiero', 0, 'Tenés que ganar las dos bazas con un 6 y un 4. Vas a pagar 2.'], ['Retruco', 0, 'Mentir está bien, pero el otro ya ganó una baza y se siente fuerte. Mal momento.']] },
  { v: { w: 'Tres manos con todo. Gritá, cantá, hacé lío.', r: 'Ahora sí, tres manos con todo. Tranqui, que estoy acá.' }, l: { manos: 3, flor: 1, rival: 'leopardo' } },
] },
{ k: 'viveza', t: 'Vivezas', d: 'Mentir, leer al otro y no comerse ninguna', p: [
  { v: { w: 'Ahora lo que no viene en el reglamento. Una viveza es hacer que se achique uno que tenía más que vos. El juego te las cuenta y van al Top.', r: 'Mentir en el truco no es hacer trampa: es jugar. Si alguien con mejores cartas se achica, eso es una viveza, y el juego te la anota.' },
    b: T('Para hablar como en el bar'), toy: 'glosario' },
  { v: { w: 'Mirá este momento. Es el mejor para mentir.', r: 'A ver esta. ¿Te animás?' }, g: {
    rival: 'mulita', mano: 1, mu: 'o5', yo: ['c3', 'e4', 'b6'], riv: ['b12', 'c2', 'e6'], g: [
      { r: 'carta:b12' },
      { d: 'Salió con un 12. Tenés un 3 y dos porquerías.', ok: ['carta:c3'], no: { truco: 'Primero ganá la baza: una mentira con la primera ganada pesa el doble.', '*': 'Matalo con el 3 y vemos.' } },
      { d: 'Ganaste la primera, pero te quedan un 6 y un 4. Él no lo sabe…', ok: ['truco'], si: 'Con cara de nada. Ganaste la primera, así que te cree.', no: { 'carta:b6': 'Si jugás callado te la da vuelta. Lo único que tenés es que él no sabe nada.', 'carta:e4': 'Con el 4 le regalás la baza. Mejor asustalo.', mazo: 'Vas ganando. ¿Cómo te vas a ir?' } },
      { r: 'noquiero' }], fin: 'Tenía un 2 y te ganaba. Eso es una viveza.' } },
  { q: 'Van 38 a 31 a 40, ganás vos. Te gritan retruco y tenés un 2 y un 12 para la última baza. ¿Qué pesa más?', o: [['Que no quiero cuesta 2 y todavía voy adelante', 1, 'Vas ganando cómodo: 38 a 33 y seguís. El que va perdiendo es el que tiene que arriesgar.'], ['Que nunca hay que achicarse', 0, 'El que quiere todo termina pagando todo. Elegí tus peleas.'], ['Que un 2 le gana a casi todo', 0, 'Le gana a varias, pero el que retruca suele tener una mata o una pieza.']] },
  { q: 'Tu rival cantó envido en las últimas cuatro manos. Vuelve a cantar y tenés 27. ¿Qué hacés?', o: [['Quiero', 1, 'Nadie tiene envido cuatro veces seguidas. El que canta siempre, miente seguido.'], ['No quiero', 0, '27 es un tanto respetable, y este canta hasta dormido. Hacelo mostrar.'], ['Me voy al mazo', 0, 'Le regalás el envido y la mano juntos.']] },
  { q: 'Sos el primero en hablar y tenés flor. El otro ya gritó truco. ¿Qué va primero?', o: [['La flor', 1, 'El orden es sagrado: flor, después envido, después truco. Y la flor borra el envido.'], ['El truco, que lo gritaron antes', 0, 'No importa quién gritó antes: la flor pasa por arriba.'], ['El envido', 0, 'Con flor en la mesa no hay envido.']] },
  { v: { w: 'Tres consejos que valen más que el 1 de espadas.', r: 'Y esto, que sirve para siempre.' },
    b: T('Tres mañas') + '<ol><li><b>Variá.</b> Si solo gritás con cartas, te leen enseguida.</li><li><b>Ganá la primera.</b> Es media mano, y le da peso a tus mentiras.</li><li><b>Mirá el tanteador.</b> El que va perdiendo arriesga; el que va ganando elige.</li></ol>' },
] },
{ k: 'cuatro', t: 'De a cuatro (y de a seis)', d: 'Compañero, pie, y un adelanto', p: [
  { v: { w: 'De a dos es un duelo. De a cuatro es otra cosa: tenés compañero enfrente y los puntos son de los dos. Si pierde él, perdés vos.', r: 'Hasta acá jugaste uno contra uno. De a cuatro es en parejas: tu compañero se sienta enfrente y suman juntos.' },
    b: T('Dos contra dos'), toy: 'mesa4' },
  { v: { w: 'Fijate bien quién va ganando antes de tirar. Hay gente que mata al compañero y después pide perdón.', r: 'Probemos una de a cuatro.' }, g: {
    n: 4, bs: ['zorro', 'abuela', 'tero'], solo: 'carta', mano: 1, mu: 'b6', h: [['e1', 'c4', 'o6'], ['e11', 'c5', 'o1'], ['o3', 'b4', 'c12'], ['c7', 'e5', 'b1']], g: [
      { p: 1, r: 'carta:e11' }, { p: 2, r: 'carta:o3' }, { p: 3, r: 'carta:c7' },
      { d: 'Sos el último de la baza. Tu compañera ya la está ganando con el 3. ¿Qué tirás?', ok: ['carta:c4'], no: { 'carta:e1': '¡Mataste a tu compañera! La baza ya era de ustedes. Guardá el 1 de espadas.', 'carta:o6': 'Sirve, pero tenés una más floja todavía. Tirá el 4.' } },
      { corta: 'Eso: si tu pareja la gana, vos descartás. Y como la ganó ella, ahora sale ella.' }] } },
  { v: { w: 'Acá no hay señas: ves las cartas de tu compañero, y ellos ven las suyas. Y le hablás con estos botones. Si es un bot, hace caso. Más que mis hijos.', r: 'En este juego no hay señas. Ves las cartas de tu pareja y le hablás con cuatro botones.' },
    b: T('Hablarle al compañero') + TB(null, [['<b>Vení</b>', 'Tirá una baja'], ['<b>Tocá</b>', 'Cantá envido'], ['<b>Jugá</b>', 'Tirá la mejor'], ['<b>Gritá</b>', 'Gritá truco']]) },
  { q: 'De a cuatro, no sos el pie y te vas al mazo. ¿Qué pasa?', o: [['Me voy solo y mi compañero sigue', 1, 'Tus cartas no cuentan más y tu pareja sigue contra los dos. Si se va el pie, en cambio, se van ambos.'], ['Perdemos la mano', 0, 'Eso pasa solo si se va el pie, que es el último en jugar de la pareja.'], ['No se puede', 0, 'Se puede, pero dejás a tu pareja sola contra dos.']] },
  { v: { w: 'Y está el de a seis, con pico a pico: una mano todos juntos y la siguiente, tres duelos, cada uno con el que tiene enfrente. Yo no te dije nada, pero… se está cocinando.', r: 'También se juega de a seis, tres contra tres. Se alternan manos entre todos con el pico a pico, que son duelos con el de enfrente. Dicen por ahí que se viene.' },
    b: T('Tres contra tres'), toy: 'mesa6' },
] },
{ k: 'perros', t: 'Echar los perros', d: 'El último recurso del que viene perdiendo', p: [
  { v: { w: 'Cuando venís perdiendo feo y ya no te queda dignidad, echás los perros: te jugás todo sin mirar las cartas. A ciegas.', r: 'Es la jugada desesperada: todo o nada y sin mirar tus cartas. Divertidísima.' },
    b: T('Echar los perros 🐕') + '<ol><li>Antes de que repartan, si vas perdiendo y el otro ya está en buenas.</li><li>Cantás todo junto: contraflor al resto, falta envido y truco.</li><li>El otro mira y dice <b>en ley</b> si tiene flor o <b>a punto</b> si no.</li><li>Contesta las dos cosas de una: primero el tanto, después el truco.</li><li>Al terminar la mano, el que los echó dice si siguen tirados o los levanta.</li></ol>' },
  { q: '¿En qué momento se echan?', o: [['Antes de que se reparta', 1, 'Esa es la gracia: nadie vio nada, y vos tampoco vas a ver.'], ['Cuando ves que te vinieron buenas', 0, 'Así cualquiera. Se echan a ciegas, antes de repartir.'], ['En la tercera baza', 0, 'Para ese momento ya viste todas tus cartas.']] },
  { v: { w: 'Ahora te los echan a vos. Pensá las dos cosas por separado.', r: 'Mirá, te los echaron. Son dos respuestas en una.' }, g: {
    rival: 'lobo', flor: 1, mano: 0, mu: 'e6', pts: [36, 22], perros: 1, yo: ['e1', 'o3', 'b5'], riv: ['c12', 'b4', 'c6'], g: [
      { d: 'No tenés flor: estás “a punto”. De envido tenés 5, pero para el truco tenés el 1 de espadas y un 3.', ok: ['ppq'], si: 'A punto, paso y quiero. La falta te costó 1 y ahora jugás el truco con las mejores cartas.', no: { pqq: 'El truco sí, pero la falta con 5 de envido es regalarle 4 puntos.', pqp: 'Al revés: para el tanto no tenés nada y para el truco sí.', ppp: 'Con el 1 de espadas y un 3, el truco se quiere.' } },
      { d: 'Sos mano. Abrí.', ok: ['carta:o3'], no: { '*': 'Como en la primera mano que jugaste: abrí con el 3 y guardá la mejor.' } },
      { r: 'carta:c12' },
      { d: 'Y ahora…', ok: ['carta:e1'], no: { '*': 'Cerrala con el 1 de espadas.' } },
      { r: 'carta:b4' }], fin: 'Pagaste 1 y cobraste 2. Los perros, a la cucha.' } },
] },
{ k: 'final', t: 'La prueba final', d: 'Una partida corta contra el otro instructor', p: [
  { v: { w: 'Se terminó la teoría. Una partida a 10 puntos contra Rulo, que de tranquilo tiene solo la cara. Yo te cuido la espalda.', r: 'Último escalón: una partidita a 10 contra Washington. Es mañoso, pero ya sabés lo que él sabe. Yo te banco.' }, b: T('La prueba final') + C(['e1', 'b1', 'e7']) + P('A 10 puntos, con todo: flor, envido, truco y mentiras.') },
  { v: { w: '¡A la mesa!', r: 'Dale, que se enfría el mate.' }, l: { target: 10, flor: 1, rival: 'otro', nivel: 'tranqui' } },
  { egreso: 1, v: { w: 'Ya sabés jugar al truco. Lo que te falta es perder mucho, que es como se aprende. Andá y desplumá a alguien.', r: 'Listo, ya jugás al truco. Lo demás viene solo, partida a partida. Un gusto.' } },
] },
];
