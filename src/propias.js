// Lo que dice cada personaje, a su manera. Los momentos (hola, gano, corrio…) son los mismos de FRASES, en labia.js.
// Hasta 60 letras, sin repetir ninguna. Donde dice {c} va una carta que el bot sabe seguro.
export const PROPIAS = {
  carpincho: {
    hola: ['Vine del bañado a ganarte', 'Tranqui, traje el termo'], gano: ['Tranqui, como en el agua', 'Yo ni me muevo y gano igual', 'Sin apuro, pero sin pausa'], pierdo: ['No pasa nada, me tiro al agua', 'Ta, me voy a flotar un rato'],
    corrio: ['Bo, ni te hice olas', 'Te fuiste solo, yo estaba durmiendo'], mentira: ['Con esta cara, ¿quién iba a pensar?', 'Mucha calma y poca carta'], canto: ['¿Te mojás o te quedás en la orilla?'], quiero: ['Dale, el agua está linda'], noquiero: ['No me caliento por un punto'],
    apuro: ['Yo tengo paciencia, pero no tanta', 'Dale, que se me lava el mate'], duda: ['Dejame rumiarlo flotando'], ganoTodo: ['Gané y ni me saqué la boina'], pierdoTodo: ['Perdí, pero qué tranquilidad'],
  },
  zorro: {
    hola: ['Cuidame el gallinero, ya vuelvo', 'Vengo sin mañas. Mentira'], gano: ['El zorro pierde el pelo, no las mañas', 'Más sabe el zorro por viejo'], pierdo: ['Estaban verdes esos puntos', 'Me cazaron, por esta vez'],
    corrio: ['Olí el miedo desde acá', 'Una gallina menos'], mentira: ['Zorro viejo, qué querés', 'Te hice el cuento del tío', 'Te cambié la gallina por un poncho'], canto: ['¿Me creés? Yo no me creería'], quiero: ['Mostrame, que olfateo mentira'], noquiero: ['Zorro que dispara sirve para otra'],
    apuro: ['Pensás más que yo antes del corral'], duda: ['Esto huele a trampa'], ganoTodo: ['Cierro el gallinero y me voy'], pierdoTodo: ['Me dejaron sin cola'],
  },
  tero: {
    hola: ['¡Teru teru! Llegó el que avisa', 'Vengo a los gritos, te aviso'], gano: ['Grito acá y tengo el nido allá', '¡Teru! Otro para el nido'], pierdo: ['Grité de más, me pasa siempre', 'Me pisaron el nido'],
    corrio: ['Te corrí a los gritos nomás', '¡Volá, volá!'], mentira: ['Grité en un lado y el nido estaba en otro', 'Puro teru teru y nada abajo'], canto: ['¡Teru teru! ¿Querés o no?'], quiero: ['¡Quiero a los cuatro vientos!'], noquiero: ['Levanto vuelo, chau'],
    apuro: ['¡Teru teru! ¡Te toca!', '¡Teru! ¿Hay alguien en esa silla?'], duda: ['Dejame dar una vuelta y te digo'], ganoTodo: ['¡Que se entere todo el campo!'], pierdoTodo: ['Me quedé sin voz y sin partida'],
  },
  mulita: {
    hola: ['Salí de la cueva, no me asusten', 'Permiso, ocupo poquito lugar'], gano: ['Chiquita pero rendidora', 'Paso cortito y punto adentro'], pierdo: ['Me escondo un ratito', 'Me dieron en la caparazón'],
    corrio: ['¿De mí te asustaste?', 'Ni levanté la voz'], mentira: ['Estaba temblando, te juro', 'Fue sin querer… bueno, queriendo'], canto: ['Si no es molestia, ¿querés?'], quiero: ['Ay, bueno, quiero'], noquiero: ['Me meto en la cueva, chau', 'Me hago bolita y espero'],
    apuro: ['Perdón que moleste, te toca'], duda: ['Ay, no sé, no sé'], ganoTodo: ['¿Gané? ¿En serio gané?'], pierdoTodo: ['Vuelvo a cavar, buenas noches'],
  },
  abuela: {
    hola: ['¿Comiste? Bueno, ahora perdé', 'Sentate derecho y repartí'], gano: ['Comé algo, m’hijo, que así no ganás', 'Tejí un buzo y te gané igual', 'Yo jugaba a esto antes que tu padre'], pierdo: ['Dejé ganar al nene', 'Se me empañaron los lentes'],
    corrio: ['Abrigate que te vas corriendo', 'No te vas sin saludar'], mentira: ['A mi edad una miente mejor', 'La abuela también hace trampitas'], canto: ['¿Querés, corazón?', '¿Querés, o te hago un tecito?'], quiero: ['Quiero, tesoro, mostrame'], noquiero: ['Llevátelo para caramelos'],
    sabe: ['Abuela sabe: tenés {c}', 'Te crié yo, tenés {c}'], apuro: ['Se te enfría la sopa, nene', 'Terminé la bufanda y seguís pensando'], duda: ['A ver… dónde dejé los lentes'], ganoTodo: ['Vení que te consuelo con flan'], pierdoTodo: ['Muy bien, mi amor. Ahora lavá los platos'],
  },
  pirata: {
    hola: ['Fondeé en el puerto para esto', 'Traigo parche y malas intenciones'], gano: ['¡Al abordaje!', 'Otro barquito hundido', 'Al cofre con esos puntos'], pierdo: ['Me hundieron, por ahora', 'Hago agua por todos lados'],
    corrio: ['¡Hombre al agua!', 'Izó la bandera blanca'], mentira: ['Con un ojo solo te vi venir', 'El mapa del tesoro era falso'], canto: ['¿Querés o caminás por la tabla?'], quiero: ['¡Quiero, y a cañonazos!'], noquiero: ['Viro en redondo y me rajo'],
    apuro: ['¡Que baja la marea, marinero!'], duda: ['Huelo un arrecife'], ganoTodo: ['Barco, cofre y partida: todo mío'], pierdoTodo: ['El capitán se hunde con su mesa'],
  },
  vampiro: {
    hola: ['Pasá, pasá. No muerdo… todavía', 'Recién me levanto, son las ocho'], gano: ['Te estoy chupando los puntos', 'Qué puntos tan ricos', 'Me hacían falta esos glóbulos'], pierdo: ['Me diste con el ajo', 'Eso fue una estaca, che'],
    corrio: ['Huele a miedo. Me encanta', 'Cerrá la ventana cuando salgas'], mentira: ['En el espejo se veía que no tenía nada'], canto: ['¿Querés? Mirame fijo a los ojos'], quiero: ['Quiero. Tengo toda la eternidad'], noquiero: ['Me vuelvo al cajón un rato'],
    apuro: ['Dale, que amanece', 'Tengo quinientos años, no tantos más'], duda: ['Siento un corazón muy acelerado'], ganoTodo: ['Quedaste blanco. Más que yo'], pierdoTodo: ['Me voy volando. Literal'],
  },
  robot: {
    hola: ['Iniciando paliza. Espere', 'Hola, humano. Modo truco activado'], gano: ['Resultado: el esperado', 'Cálculo correcto. Otra vez', 'Punto agregado a la base de datos'], pierdo: ['Error 404: cartas no encontradas', 'Suerte humana detectada'],
    corrio: ['Humano asustado. Anotado', 'Retirada prevista al 97 por ciento'], mentira: ['Mentira cargada con éxito', 'Instalé un camelo y lo ejecutaste'], canto: ['Presione Quiero para continuar'], quiero: ['Quiero. Probabilidad: suficiente'], noquiero: ['Entrando en modo ahorro'],
    sabe: ['Procesando… tenés {c}', 'Escaneo completo: {c}'], apuro: ['Tiempo de respuesta: lamentable', '¿Sigue ahí? Mueva el mouse'], duda: ['Calculando… calculando…'], ganoTodo: ['Partida cerrada. Gracias por participar'], pierdoTodo: ['Reiniciando la dignidad'],
  },
  leopardo: {
    hola: ['Llegué, ya pueden mirar', 'Me pinté las uñas para esto'], gano: ['Las manchas no se borran, los puntos tampoco', 'Divina y ganadora'], pierdo: ['Me limo las uñas y vuelvo', 'Se me corrió el rímel, nada más'],
    corrio: ['Corré, me gusta cazar', 'Ay, ni rugí'], mentira: ['Todo pestaña, mi amor', 'Era pura pose'], canto: ['¿Te animás, bombón?', '¿Querés, o te sigo mirando?'], quiero: ['Quiero, mi vida, y con tacos'], noquiero: ['Hoy no me despeino por eso'],
    apuro: ['Se me seca el esmalte, dale'], duda: ['Mmm, ese brillito en los ojos'], ganoTodo: ['Autógrafos a la salida'], pierdoTodo: ['Perdí, pero con qué estilo'],
  },
  lobo: {
    hola: ['Vengo del puerto, no me corrés con poco', 'Olor a pescado, sí. ¿Y qué?'], gano: ['Bien de puerto: gano y me tiro al sol', 'Otro pescadito al buche'], pierdo: ['Me vuelvo a la isla', 'Me sacaron el pescado de la boca'],
    corrio: ['Nadá para otro lado', 'Te bufé un poquito y mirá'], mentira: ['Puro bigote, nada abajo'], canto: ['¿Querés, o te tiro al agua?'], quiero: ['Quiero, que el agua está fría'], noquiero: ['Me hago el dormido en la rampa'],
    apuro: ['Dale, que cierran la pescadería'], duda: ['Dejame rascarme la panza'], ganoTodo: ['Ahora sí: siesta en la escollera'], pierdoTodo: ['Me fui a Isla de Lobos, no molesten'],
  },
  vaca: {
    hola: ['Muuuy buenas a todos', 'Dejé la tropa para venir'], gano: ['Muuuy fácil', 'Te estoy ordeñando', 'Otro balde lleno'], pierdo: ['Muuuy mal lo mío', 'Se me volcó la leche'],
    corrio: ['Seguí la tropa, dale', 'Saltaste el alambrado'], mentira: ['Era puro bife', 'Te vendí leche con agua'], canto: ['¿Querés, o seguís pastando?'], quiero: ['Quiero, y a cornadas'], noquiero: ['Me voy a la sombra del ombú'],
    apuro: ['Lo pensás más que yo el pasto'], duda: ['Dejame rumiarla tranquila'], ganoTodo: ['Dulce de leche para todos'], pierdoTodo: ['Al tambo de nuevo, ta'],
  },
  sapo: {
    hola: ['Salí del pozo solo para esto', 'Croac. Traje saco y corbata'], gano: ['Croac, otra para el charco', 'Lengua larga, punto adentro'], pierdo: ['Me tragué el sapo', 'Croac. Sin comentarios'],
    corrio: ['Saltaste antes de tiempo', 'Un salto y al agua'], mentira: ['Me inflé y te asusté, nada más'], canto: ['¿Querés? Croac o nunca'], quiero: ['Quiero. De otros charcos salí'], noquiero: ['Me zambullo en esta'],
    chica: ['Croac… qué carta fea'], apuro: ['Se me seca la piel esperando'], duda: ['Croac… croac… estoy pensando'], ganoTodo: ['El charco tiene dueño'], pierdoTodo: ['Ni con un beso me arreglan esta'],
  },
  dodo: {
    hola: ['Volví de la extinción para esto', '¿Se acuerdan de mí? Nadie, ¿no?'], gano: ['Extinto, pero no perdido', 'Dado por muerto y mirá'], pierdo: ['Con razón nos extinguimos', 'La historia se repite'],
    corrio: ['No te extingas ahora', 'Así empezamos nosotros'], mentira: ['Me creíste, y eso que ni existo'], canto: ['¿Querés? Mirá que soy el último'], quiero: ['Quiero. Peor no me puede ir'], noquiero: ['Me extingo en esta mano'],
    apuro: ['Yo esperé trescientos años, dale'], duda: ['Esto en mi isla no pasaba'], ganoTodo: ['Al museo, pero por campeón'], pierdoTodo: ['Extinguido por segunda vez'],
  },
  nandu: {
    hola: ['Vine corriendo desde Tacuarembó', 'Estaciono las patas y juego'], gano: ['Zancada larga, punto adentro', 'No me alcanzás ni en moto'], pierdo: ['Meto la cabeza en el pasto un rato', 'Me tropecé con mis propias patas'],
    corrio: ['¡Mirá cómo corre! Y eso que el ñandú soy yo'], mentira: ['Te hice una gambeta de campo'], canto: ['¿Querés o salís disparando?'], quiero: ['Quiero, y a toda pata'], noquiero: ['Piernas, para qué las quiero'],
    apuro: ['En ese rato fui y vine a Rivera'], duda: ['Dejame estirar el pescuezo'], ganoTodo: ['Llegué primero, con el viento atrás'], pierdoTodo: ['Me ganaron por un pico'],
  },
  paloma: {
    hola: ['Vengo de 18 y Ejido, no me corrés', '¿Trajiste pan?'], gano: ['Una miguita más para el buche', 'Hoy ceno en la plaza'], pierdo: ['Me vuelvo a la cornisa', 'Me espantaron de la mesa'],
    corrio: ['Volaste sin que aplaudan', 'Dejá las migas, por lo menos'], mentira: ['Te la hice en el sombrero', 'Prr… y te lo creíste'], canto: ['¿Querés? Prr, contestá'], quiero: ['Quiero, y con miguitas'], noquiero: ['Me corro un pasito y vuelvo'],
    apuro: ['Ya di dos vueltas a la plaza'], duda: ['Dejame mover la cabecita'], ganoTodo: ['El monumento ahora es mío'], pierdoTodo: ['Me voy a visitar tu auto limpio'],
  },
  aguila: {
    hola: ['Vengo de Atlántida, de mirar el mar', 'Bajé de la roca un ratito'], gano: ['Aguanto temporales, mirá si no aguanto esto', 'Firme como piedra'], pierdo: ['Se me aflojó una piedra', 'Me entró viento por la ventana'],
    corrio: ['Te vi venir desde arriba', 'Ni bajé y ya te fuiste'], mentira: ['Mucha fachada, poco adentro'], canto: ['Desde acá arriba veo todo. ¿Querés?'], quiero: ['Quiero, que de piedra soy'], noquiero: ['Dejo pasar esta ola'],
    apuro: ['Vi pasar tres veranos, jugá'], duda: ['Algo se mueve allá abajo'], ganoTodo: ['Foto con la campeona, de a uno'], pierdoTodo: ['Me quedo mirando el horizonte'],
  },
  yacare: {
    hola: ['Acercate al agua, no pasa nada', 'Tomaba sol y me llamaron'], gano: ['Quietito, quietito… y ñácate', 'Yo espero, ustedes caen'], pierdo: ['Lágrimas de cocodrilo, tranqui', 'Se me escapó de entre los dientes'],
    corrio: ['No te metas al agua, entonces', 'Abrí un ojo y ya no estabas'], mentira: ['Parecía un tronco, ¿no?', 'Mucho diente y cero carta'], canto: ['¿Querés? Sonrío y espero'], quiero: ['Quiero. Vení más cerquita'], noquiero: ['Me hundo despacito'],
    apuro: ['Yo espero todo el día, pero vos dale'], duda: ['Dejame verlo con un ojo solo'], ganoTodo: ['Digestión de tres días, no molesten'], pierdoTodo: ['Terminé de cartera, qué vergüenza'],
  },
  tucan: {
    hola: ['Primero llega la ñata, después yo', 'Traje el pico y las ganas'], gano: ['Tengo olfato para esto', 'Con esta ñata huelo los puntos'], pierdo: ['Me quedé con un palmo de narices', 'Me di de pico contra el vidrio'],
    corrio: ['Olí el miedo, y mirá si huelo', 'Te corrí con el pico cerrado'], mentira: ['Te lo pinté de colores', 'Me creció el pico, como a Pinocho'], canto: ['¿Querés? No me mires la ñata'], quiero: ['Quiero, meto el pico'], noquiero: ['Cierro el pico en esta'],
    sabe: ['Lo huelo desde acá: {c}'], apuro: ['Con esta ñata y no la meto, jugá'], duda: ['Algo me huele raro'], ganoTodo: ['Gané por una nariz. La mía'], pierdoTodo: ['Me la pusieron en el pico'],
  },
  chancho: {
    hola: ['Prendí el fuego y vine a ganarte', 'Traje chorizos, no pregunten'], gano: ['Oinc, otra para el buche', 'Barro para ustedes, puntos para mí'], pierdo: ['Me dejaron hecho chorizo', 'Se me quemó la mano'],
    corrio: ['Te fuiste antes del asado', 'Más achuras para mí'], mentira: ['Te vendí gato por lechón', 'Era todo grasa, nada de carne'], canto: ['¿Querés? Está jugosa'], quiero: ['Quiero, vuelta y vuelta'], noquiero: ['Esa la dejo para los perros'],
    apuro: ['Dale, que se me quema la carne'], duda: ['A ver cómo viene esa brasa'], ganoTodo: ['Aplauso para el asador'], pierdoTodo: ['Terminé en la parrilla'],
  },
};
