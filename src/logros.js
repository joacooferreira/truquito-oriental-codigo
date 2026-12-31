// Palabras de acá: tocar es el envido, gritar es el truco, cantar es la flor o decir los tantos. Una vuelta es cada una de las tres de la mano.
// Cómo se gana cada insignia, con la condición exacta que usa engine.js (premios). Si cambia allá, se cambia acá: test/logros.test.mjs avisa si falta alguna.
export const GRUPOS = [
  ['Los tantos', [
    ['Rey del envido', 'Ganá 3 envidos que te hayan querido (o que hayas querido vos).'],
    ['Cantó y calló a todos', 'Ganá un envido cantando 34 tantos o más.'],
    ['Florista', 'Cantá flor 2 veces o más.'],
  ]],
  ['Coraje', [
    ['Sin miedo', 'Tocá una falta envido, gritá un vale cuatro o echá una contraflor al resto.'],
    ['Soltó los perros', 'Echá los perros y ganá esa misma mano.'],
    ['Quiere todo', 'Decí “quiero” 3 veces o más. Por cada “no quiero” tiene que haber más de 3 “quiero”.'],
    ['Nunca se achica', 'En 6 manos o más, tocá o gritá algo y no digas nunca “no quiero” ni te vayas al mazo.'],
  ]],
  ['Mentiras y verdades', [
    ['Mentiroso', 'Mentí 2 veces o más, y que sean al menos 3 de cada 10 veces que tocaste o gritaste. Es mentira tocar con menos de 25 tantos, o gritar sin haber ganado la primera y sin que te quede un 3 o algo mejor.'],
    ['Más vivo que el hambre', 'Tocá o gritá, y que 2 veces te digan “no quiero” teniendo mejores cartas que vos.'],
    ['Siempre dice la verdad', 'Tocá o gritá 3 veces o más, y siempre con algo en la mano.'],
  ]],
  ['Buen juego', [
    ['Mano de hierro', 'Ganá 3 manos con truco querido, tirando vos la carta que las define.'],
    ['Pecho frío', 'Ganá 4 veces la tercera, la última vuelta de la mano.'],
    ['Cazador de piezas', 'Matale 2 piezas al rival con una carta más alta.'],
    ['Barrendero', 'En 6 manos o más, ganá muchas más vueltas que el resto: más de 13 cada 10 manos (de a cuatro, más de 6).'],
    ['Empardador', 'Empardá 3 vueltas.'],
    ['Lobo solitario', 'En 2 contra 2, ganá una mano después de que tu compañero se fue al mazo.'],
  ]],
  ['Cómo terminó', [
    ['La remontada', 'Ganá después de ir 8 puntos abajo.'],
    ['Sin piedad', 'Ganá por paliza: 24 de diferencia a 40, 18 a 30 o 12 a 20.'],
    ['En racha', 'Ganá 5 manos seguidas.'],
    ['Por un pelito', 'Perdé por 3 puntos o menos.'],
    ['Se le escapó', 'Perdé después de ir 10 arriba.'],
    ['Mano prolija', 'Ganá una partida en la que no te toque ninguna otra insignia.'],
    ['Buen perdedor', 'Perdé una partida en la que no te toque ninguna otra insignia.'],
  ]],
  ['La suerte', [
    ['Amigo de la muestra', 'Que te repartan 5 piezas o más, y que sea casi una por mano.'],
    ['La muestra lo odia', 'Jugá 7 manos o más sin ver una pieza.'],
    ['Vino con todas', 'Recibí mejores cartas que el rival casi toda la partida.'],
    ['Tuvo mala suerte', 'Recibí peores cartas que el rival casi toda la partida.'],
  ]],
  ['Para la joda', [
    ['Se achica fácil', 'Decí “no quiero” o andate al mazo 3 veces o más, y que sean más que tus “quiero”.'],
    ['Vive en el mazo', 'Andate al mazo 3 veces.'],
    ['Bocón', 'Tocá o gritá 10 veces o más en la partida.'],
    ['Calladito', 'En 6 manos o más, tocá o gritá una sola vez o ninguna.'],
    ['Se durmió', 'Recibí una advertencia por tiempo.'],
  ]],
];
