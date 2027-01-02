# Registro de cambios

El detalle completo de cada versión. En el juego (Ajustes) se muestra solo la última, en pocas líneas: eso está en `src/version.js`.

## 4.8.3 · 01/01/2027

- El tutorial no arranca sin instructor: tocar afuera del cartel ya no lo cierra (antes quedaba un pizarrón vacío) y la cruz vuelve al menú
- En 2 contra 2, el compañero bot con flor ya no dice “Tocá”: miraba sus tantos, que son altos justamente por la flor, y enseguida la cantaba
- Jugando a ciegas, “Tus puntos” contesta con una frase en lugar de decir “null”. Tocarlo varias veces seguidas ya no lo deja trabado en el número
- Ninguna frase de charla de los bots nombra truco, flor ni envido. Lo cuida una prueba
- “Cómo se ganan las luces” decía que las mesas del bar no suman. Suman desde la 4.8.2

## 4.8.2 · 31/12/2026

- Las mesas armadas desde un bar dan las mismas luces que cualquier mesa con amigos, con el mismo tope de 10 por día contra el mismo rival. Las que ya se jugaron quedan como estaban
- Las luces ganadas con alguien del mismo bar del otro lado son de quien las ganó, pero no suben el Top de bares. Salir del bar para jugar y volver, o mudarse juntos a otro, tampoco sirve. Lo que cada bar ya tenía no baja
- Al cambiar de personaje o de nombre, el retrato y el nombre de arriba del menú cambian en el momento. Antes había que cerrar y abrir el juego

## 4.8.1 · 31/12/2026

- Ocho lugares nuevos (Mercado del Puerto, El Barzón, Parque Rodó, Faro de Punta Carretas, Plaza Independencia, Estadio Centenario, Colonia y Cabo Polonio) en lugar de los cinco de antes
- En la espera se avisa si el rival está de invitado: esa partida no cuenta. Y quien no pudo presentarse por un corte lo sigue intentando mientras dure la mesa
- Ícono nuevo, con el nombre del juego
- Una estrella en el Top para quien hizo el juego, y en su perfil dice Creador. Va por id de jugador, no por nombre
- Si el rival se va al mazo antes de que hable quien tiene flor, la flor se canta igual: 3 por la flor y 1 por la mano. Antes se cobraban 2 y la flor se perdía
- Un signo de exclamación en Jugar y en Buscar partida cuando hay alguien esperando rival. En esa pantalla se actualiza cada 15 segundos
- Frases propias para los 19 personajes en todos los momentos de la partida
- Cambiar el código anda aunque alguien haya dañado la copia del historial en la nube: lo dañado se guarda aparte y se sigue con lo del aparato. Si no hay nada, avisa antes. También se puede entrar a la cuenta con la copia dañada
- `tools/duenas.js`: anota de una vez a la cuenta dueña de cada jugador, para correr justo después de publicar las reglas
- A quien juega sin cuenta se le avisa una vez más, y por qué conviene

## 4.8.0 · 31/12/2026 (no se publicó: salió junto con la 4.8.1)

- Cambiar el código de jugador, desde Mi perfil: hace falta la cuenta y volver a entrar. El viejo deja de servir y los otros aparatos quedan afuera hasta entrar de nuevo. Se conserva todo. Necesita las reglas nuevas
- Mesas armadas a propósito: se frena primero la red que dejó más de 8 sin usar en 10 minutos; el freno de todos queda para el final
- Contra bots suman hasta 200 luces por día. Lo ya ganado no se toca
- Los códigos cortos de mesa los guarda el servidor, y frena a quien prueba muchos que no existen
- Las partidas contra invitados no cuentan para nada: ni victorias, ni insignias, ni racha, ni flores. Lo que ya habían sumado se descuenta
- Link al código en Ajustes
- Herramientas al día, sin avisos de seguridad

## 4.7.7 · 31/12/2026

- Los topes por red cuentan bien con IPv6: por el prefijo de cada casa y no por cada dirección, en mesas, Buscar partida, gente conectada y avisos
- Tope general de mesas nuevas: 60 de golpe y una por segundo, más lento si quedan muchas sin usar
- Una mesa devuelve a los dos minutos lo que apartó y no usó. Si nunca entró nadie, se borra

## 4.7.6 · 31/12/2026

- Código de jugador en un dispositivo nuevo: no hacía nada, porque no se conectaba. Arreglado
- Respaldo del servidor: lo baja solo la cuenta del dueño. Antes alcanzaba con tener su código de jugador
- Una mesa se marca como «del bar» solo si lo pide quien la armó, antes de empezar, y nunca en Buscar partida
- Si se cambia el nivel de los bots en medio de una partida, las luces se cuentan con el más fácil
- Jugar contra uno mismo no da luces, y en Buscar partida la mesa se cierra
- El servidor no escribe si no cambió nada, frena a quien repite pedidos y tiene topes por partida, por mesa y por red
- Se agregan los textos de licencia de las letras

## 4.7.5 · 30/12/2026

- El Top muestra siempre lo que certifica el servidor
- No dan luces: dejar la mesa y no volver, ganar porque el otro se fue apenas empezaron, y jugar contra bots sin servidor (se avisa antes)
- Los nombres ya no aceptan caracteres invisibles
- El cartel de un link de bar o de amigo sale una sola vez
- Ingreso con Google desde el ícono: aviso más claro
- El dueño del juego puede bajar un respaldo de lo que guarda el servidor

## 4.7.4 · 30/12/2026

- Seguridad: con gente reparte siempre el servidor. Si no contesta, el juego lo dice y ofrece jugar contra un bot; antes repartía el celular del que armó la mesa, que podía ver las cartas
- Nadie se puede sentar en una mesa de respaldo, y las viejas avisan que hay que actualizar
- El código de la página ya no lleva identificadores ni apodos de jugadores

## 4.7.3 · 30/12/2026

- Bares: “Pasar el link del bar”, en Gente. El que lo toca ve el bar y entra o pide entrar; si no tiene cuenta, primero la crea
- Seguridad: juntar dos perfiles ya no se puede repetir para sumar luces, y las luces viejas sin certificar tienen un solo tope por persona
- Seguridad: cerrada la declaración de luces viejas. Los que ya habían jugado están todos certificados

## 4.7.2 · 30/12/2026

- Amigos: “Pasar mi link”. El que lo toca manda la solicitud sola; si no tiene cuenta, primero la crea y sale después

## 4.7.1 · 30/12/2026

- Ajustes durante la partida: solo lo que se usa jugando. Puntos, flor y tiempo van en “Reiniciar con otras opciones”
- Final: Revancha, Buscar otro rival o Cambiar opciones, Ver la mesa y Salir. La mentira se repite tocando el dibujo
- Perros: el que contesta ve de quién son
- “Volver a la partida” aparece solo si ya había empezado. Si quien armó la mesa sale antes, se borra y a los demás les avisa
- El aviso de actualización se va justo cuando vence

## 4.7 · 30/12/2026

- Siete personajes nuevos: Dodo, Ñandú, Paloma, Águila, Yacaré, Tucán y Chancho, cada uno con sus dichos. Se retiran Pirata, Vampiro y Robot: si tenías uno, lo conservás
- Buscar partida: te empareja con quien esté esperando, 1 contra 1. Entre desconocidos se habla solo con las frases armadas, y el que se va, pierde
- La pantalla de Jugar quedó en tres partes: buscar partida, con amigos y contra bots
- Personalizar: tu nombre, personaje, mazo, mesa, bordado y lugar ahora se eligen desde el menú, todo junto y con muestra. Al armar una mesa queda solo lo de la partida
- En el menú se ve cuánta gente hay conectada
- Entra mucha más gente a la vez
- Si se viene una actualización, avisa también en medio de la partida

## 4.6.1 · 30/12/2026

- Al terminar cada partida ves las luces que sumaste, cómo quedaste y cuánto falta para el próximo rango
- Contra la misma persona suman luces hasta 10 partidas por día, y te avisa cuando llegás. Contra bots no hay tope
- Cada mesa nueva arranca con lo mismo: a 30 en 1 contra 1 y a 40 en 2 contra 2. Lo que cambies vale para esa mesa
- “Volver a la partida” aparece solo si dejaste algo sin terminar. Si la página se recarga sola, volvés derecho a la mesa
- El Zorro viejo juega mejor las pardas y no sube a vale cuatro porque sí
- Dejar apretada una carta ya no abre la foto
- Antes de actualizar el juego sale un aviso: se terminan las partidas en curso y no arrancan otras hasta que esté
- En PC, el texto largo ya no corre la mesa, y los globos no tapan las cartas que muestra el rival
- En el celular, las dos pizarras del marcador son del mismo ancho

## 4.6 · 30/12/2026

- El panel de la partida ahora es como el menú: marcador y chat en pizarras, botones de cartel y pared de tablas
- Cada tanto, lo que se canta sale con un dicho. Vale para todos los de la mesa y se apaga en Ajustes
- Ganarle a un invitado ya no suma luces: el rival tiene que tener su cuenta
- Las mesas armadas en un bar no suman luces, ni para el Top ni para el bar
- Mentiroso, Siempre dice la verdad y Más vivo que el hambre ahora tienen en cuenta la carta que ya tiraste
- Los bots hablan menos seguido

## 4.5.2 · 30/12/2026

- El Zorro viejo ya no toca falta envido cada vez que tiene muchos tantos: lo hace de a ratos, y a veces es mentira

## 4.5.1 · 30/12/2026

- En 2 contra 2, cuando habla el que tiene el mazo al lado, la muestra ya no queda tapada

## 4.5 · 30/12/2026

- Bots mucho más vivos: cuentan las cartas y los tantos, y ya no gritan cuando es imposible que ganen
- Los bots charlan y te descansan. Si pueden saber qué carta te queda, te lo dicen. Se apaga en Ajustes
- Vení, Tocá, Jugá, Gritá y lo que dicen los bots quedan escritos en el chat
- Tranquilo juega como un principiante, Pillo como una persona promedio y el Zorro viejo como un experto
- Cada personaje juega a su manera y cambia de ánimo durante la partida
- Las insignias explicadas con palabras de acá: tocar, gritar y cantar
- La mejor mentira ya no aparece cuando en realidad tenías buenas cartas
- En Ajustes se vuelve a ver bien la opción Vista

## 4.4 · 29/12/2026

- En la compu, tu personaje ya no va en un círculo: se asoma a la mesa como los demás
- En 2 contra 2 el palo de la muestra se ve entero, al lado del número

## 4.3 · 29/12/2026

- En tu bar podés agregar de amigo a cualquiera, desde la lista de gente
- Para pasar el bar, primero ascendés a alguien a Mozo y después a Patrón. El último paso pide confirmación
- En el menú, cuando tenés algo nuevo en Amigos o en Bares aparece una marca roja. El detalle lo ves al abrir
- Arriba, en tu perfil, quedan solo tu personaje y tu nombre
- Todas las cartas tienen el número y el palo en la esquina: tu mano, las jugadas y la muestra. En la compu, además, el mazo tapa menos la muestra

## 4.2 · 29/12/2026

- Cuando se canta falta envido, el cartel dice por qué vale eso: a quién le falta, y si es para las buenas o para ganar
- En la compu, la mesa quedó más prolija: cartas y mazo bien adentro del paño, tanteador más grande y la pantalla de Jugar con los personajes enteros
- En 2 contra 2, cuando entrás elegís de qué lado sentarte, y te podés cambiar tocando un lugar libre
- Si no andan los avisos o los bares, ahora dice por qué: un bloqueador de anuncios, un DNS privado, la sesión cerrada
- Si se cierra tu sesión, te avisa y volvés a entrar sin perder nada

## 4.1 · 29/12/2026

- Más protección: una cuenta, un jugador. Nadie puede llenar la base con jugadores o mesas falsas
- Si el código de un amigo no existe, ahora te lo dice

## 4.0 · 29/12/2026

- Bares: fundá el tuyo o entrá a uno, con cartel propio, chat y hasta 20 parroquianos
- Armar mesa: un toque le avisa a todo el bar, y el primero que toca se sienta
- Top de los bares: el de la semana y el de siempre
- En los perfiles se ve de qué bar es cada uno
- Los bots ahora dan muchas menos luces que la gente: ganarle al Tranquilo da 1 y al Pillo 4. El Zorro viejo, que casi nunca pierde, da 16. Lo que ya sumaste queda igual
- En Libre la partida espera siempre: si a alguien se le apaga la pantalla, ningún bot juega por él
- También te avisa al celular cuando te mandan o te aceptan una solicitud de amistad

## 3.6 · 28/12/2026

- La flor de la primera mano ahora se anuncia siempre, como en las demás

## 3.5 · 28/12/2026

- Avisos al celular: prendelos en Amigos y te avisamos cuando te inviten, aunque tengas el juego cerrado
- Ahora podés invitar a un amigo que no está conectado

## 3.4 · 28/12/2026

- Bots: tres niveles bien distintos. El Tranquilo es medio malo, el Pillo es promedio y el Zorro viejo es bravo de verdad
- Las luces contra bots dependen del nivel: ganarle al Tranquilo da 4, al Pillo 9 y al Zorro viejo 20. Las que ya tenías quedan igual
- En el iPhone, entrar con Google es directo, sin números

## 3.3 · 28/12/2026

- Cuentas: entrá con Google o con mail y contraseña, y tenés tu perfil en cualquier celular o compu. Tus partidas de antes se guardan solas en la cuenta
- Amigos: agregalos con su código o desde su perfil, mirá quién está conectado e invitalos a tu mesa con un toque
- Cada mesa tiene un código corto, como #K7P4
- Flecha para volver atrás en todos lados, también con el botón del celular, y “Salir al menú” desde la mesa y la partida
- En la partida, tocá a alguien para ver su perfil
- Se puede jugar como invitado, sin guardar estadísticas

## 3.2 · 28/12/2026

- Rangos nuevos, bien de acá: de Recién llegado a Dueño del bar, con marcos y marcas truchas
- Ahora cuesta mucho más subir. Tus luces quedan igual, pero puede que bajes de rango

## 3.1 · 28/12/2026

- Se puede ver el perfil de los demás: estadísticas, rango, insignias y cómo van entre ustedes. Tocá a alguien en el Top, o Ver perfil en la mesa
- En el perfil de otro, un punto marca las insignias que a vos te faltan
- Anda en navegadores más viejos, y si alguno no llega, lo dice

## 3.0 · 27/12/2026

- Flor contra flor: “la mía es flor” ahora la tienen que decir los dos. Si uno la dice, el otro todavía puede subirla
- Irse al mazo de entrada, sin que nadie haya tirado ni cantado, vale 2: uno por el envido y uno por el truco
- Ahora reparte y cuenta un servidor: nadie recibe cartas ajenas, ni el que arma la mesa
- Si se le corta al que armó la mesa, la partida sigue
- El reloj lo lleva el servidor: cortarse no regala tiempo
- Si el servidor no anda, la mesa nueva funciona como antes

## 2.3 · 26/12/2026

- Si volvían a armar la mesa y jugaban otra, esa partida no quedaba guardada: ahora sí
- Cuando alguien se va de la página, los demás se enteran enseguida

## 2.2 · 26/12/2026

- Tu lugar en la mesa es tuyo aunque se te corte
- Quien arma la mesa puede sacar a alguien
- Si cambiás de celular, te pueden liberar el lugar para que vuelvas

## 2.1 · 26/12/2026

- El Top se actualiza solo mientras lo mirás
- En Mi perfil están todas tus partidas, con fecha, rival, insignias y luces
- Sección nueva: rangos e insignias, y cómo se ganan
- La mesa, Jugar y Ajustes entran bien en la compu
- En el tutorial de la compu ya no aparece el chat detrás del instructor
- Si la red no deja conectar, el juego lo dice
- Más seguridad en la conexión

## 2.0 · 26/12/2026

- Menú nuevo
- Aprender a jugar: 10 sesiones con Don Washington o Rulo
- Falta envido hasta las buenas
- Perros: al terminar la mano, el que los echó dice si siguen tirados o los levanta
- Se quitó el botón para no aparecer en el Top

## 1.1 · 26/12/2026

- Arreglos de seguridad
- Armar la mesa ya no se traba en Brave
