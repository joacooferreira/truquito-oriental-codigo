# Desarrollo

## Mapa del código

| Archivo | Qué hace |
|---|---|
| `src/engine.js` | Las reglas. No sabe nada de pantallas ni de internet |
| `src/bot.js`, `src/zorro.js`, `src/final.js` | Cómo deciden los bots. El Zorro viejo tiene su propia cabeza en `zorro.js` y usa solo lo que se ve en la mesa: repasa todas las manos posibles del rival y, antes de mentir, se pone en su lugar. `final.js` resuelve lo que queda de una mano |
| `src/dichos.js` | Los dichos que a veces acompañan un canto. La palabra del canto va siempre adentro (`test/dichos.test.mjs`) |
| `tools/panel/` | Las piezas de Gemini del panel y el recorte que arma `cartel-crema`, `cartel-madera`, `pizarra` y `pared` |
| `src/labia.js` | Lo que dicen los bots, y cuándo. Lo que afirman de una carta tiene que ser cierto siempre (`test/labia.test.mjs`) |
| `src/ritmo.js` | Tiempos y modales de la mesa, iguales para el celular y el servidor |
| `src/net-servidor.js` | Conexión con la mesa del servidor. La dirección sale de `servidor.txt` al compilar (ver `servidor/README.md`) |
| `src/app.js` | Pantallas, sala y mesa. Con gente reparte y arbitra siempre el servidor. Si el servidor no contesta, contra bots reparte el propio celular, y esa partida no suma luces |
| `src/limpio.js` | Filtro de todo lo que viene de afuera. Nada entra sin pasar por acá |
| `src/historial.js`, `src/top.js` | Partidas, premios y Top |
| `src/lecciones.js`, `src/tuto.js`, `src/consejo.js` | El tutorial |
| `src/google.js` | Entrar con Google sin cargar código de Google. Desde el ícono del iPhone, el pase viaja por `pase/` y se confirma con un número |
| `src/amigos.js` | Amigos, pedidos, quién está conectado, invitaciones y el código corto de cada sala |
| `src/avisos.js` | Avisos al celular cuando te invitan: pedir permiso, anotarse y apagarlos. Los muestra `public/sw.js` |
| `servidor/src/avisos.js` | Guarda los aparatos anotados y les manda el aviso, cifrado. Solo entre amigos: lo comprueba leyendo Firebase con el pase de quien invita |
| `src/bares.js`, `src/cartel.js` | Los bares (chat, gente, top, fundar) y el dibujo de los carteles |
| `servidor/src/bares.js` | Los bares en el servidor: roles, pedidos, invitaciones, chat (7 días, 200 mensajes), mesas y tablas |
| `servidor/src/marcador.js` | Las luces certificadas: cada mesa anota cómo terminó cada partida. El Top y los bares se comparan con esto |
| `tools/bares/` | Las láminas de Gemini y el recorte que arma `public/dibujos.webp` |
| `src/net-firebase.js`, `src/config.js` | Conexión. Los datos de `config.js` son públicos: también están en la página |
| `rules.json` | Reglas de la base de Firebase |

## Reglas del truco

**Confirmadas**

- El envido lo canta y lo contesta cualquiera del equipo.
- Si se va al mazo el pie, se van los dos. Si se va el otro, queda solo el pie.
- Irse al mazo siendo mano, sin que nadie haya tirado ni cantado, vale 2 para el rival: envido no querido y truco no querido. Si el envido ya se jugó o hubo flor, vale solo la mano.
- La flor se canta sola: no se puede negar ni mentir con los puntos. Dos flores en la misma pareja valen 6.
- "La mía es flor" tiene que ser de los dos lados. Si uno la dice, el otro todavía puede subirla; recién cuando la dijeron los dos se cuentan al final y gana la más alta.
- La flor mata al envido en el acto.
- Si te gritan truco de mano, podés cantar envido antes de contestar.
- **Falta envido:** en malas, lo que le falta al que va adelante para llegar a buenas. En buenas, lo que le falta para ganar.
- **Perros:** quedan tirados. Al terminar la mano, el que los echó dice si siguen o los levanta.
- Si alguien se desconecta, no hay penalización.
- En 2 contra 2 los compañeros se ven las cartas. No hay señas.
- A todos les tocan cartas con el mismo azar, bots incluidos.

**Tomadas de reglamentos, se pueden cambiar**

- Los perros los echa el que va perdiendo, con el otro en buenas. En la sala se puede elegir "cualquiera" o "nadie".
- Si el que echó los perros no contesta en 12 segundos, se levantan.
- Después de una parda sale el mano.
- La falta nunca vale menos que lo ya querido.

## Reglas fijas del proyecto

- Nadie pierde stats, historial, premios, nombre ni personaje.
- Costo cero, sin tarjeta. Se abre el link y se juega, sin registro.
- Todo dato de otro jugador se valida y se muestra como texto.

## Cuentas, amigos y luces

- `cuentas/uid` dice solo qué jugador es de esa cuenta. El historial y el Top siguen en `jugadores` y `top`: nada se mudó.
- Google usa el cliente web de tu proyecto en Google Cloud (`googleId` en `src/config.js`, es público). Si cambia la dirección del juego, hay que agregarla ahí como URI de redireccionamiento.
- Los invitados no guardan historial ni aparecen en el Top.
- Contra bots, las luces se multiplican: Tranquilo un tercio, Pillo dos tercios, Zorro viejo una vez y media (`VALE` en `src/top.js`). Lo jugado antes de `DESDE` no cambia.
- Los marcos de los rangos se dibujan con `tools/rangos/rangos.mjs`.

## Bares y luces certificadas

- Viven en la clase `Cuenta` de Cloudflare, en hojas separadas (`bares`, `marcador`, `avisos`): no hay clases nuevas, así que volver atrás es publicar lo de antes.
- Cada jugador le prueba a la mesa quién es con su pase de Firebase. Sin eso juega igual, pero esa partida no se certifica.
- La primera vez, el marcador saca una foto del Top y de ahí en más solo suman las partidas que arbitró el servidor. Quien no estaba en la foto arranca de cero desde el 30/12/2026.
- El Top muestra siempre lo certificado. Si un celular publicó más de 25 luces de más, además queda afuera de las otras tablas.
- Las mesas del bar dan luces como cualquiera, con el mismo tope por rival. Al bar no le suman las ganadas con alguien del mismo bar enfrente (`delBar` en `marcador.js`). Pruebas: `test/clan.test.mjs`.
- No dan luces: jugar contra invitados, contra uno mismo o sin servidor, y las partidas abandonadas enseguida. Si se cambia el nivel de los bots en medio de una partida, cuenta el más fácil. Pruebas: `trampas.cjs` y `viveza.cjs`.
- Luces contra bots: `VALE` en `src/top.js`.
- En Libre la mesa espera siempre. Con reloj y de a cuatro, si alguien falta un minuto sigue un bot, salvo que no quede nadie más esperando.
- Pruebas: `bares.cjs`, `bares-formatos.cjs`, `bares-safari.cjs`, `trampas.cjs`, `muchos.cjs`, `flor1.cjs` y `servidor/test/paciencia.test.mjs`.

## Avisos al celular

La clave que firma los avisos la crea el servidor la primera vez y vive adentro de Cloudflare (clase `Cuenta`, hoja `avisos`). No hay que cargar nada. Si se borrara, cada celular se vuelve a anotar solo la próxima vez que abra el juego. Topes: 3000 avisos por día, 40 por hora por persona, uno cada 20 segundos al mismo amigo y 5 aparatos por cuenta. En iPhone andan solo desde el ícono (iOS 16.4 o más nuevo). Prueba: `node test/avisos.cjs`.

## Cuando algo falla en el celular de alguien

- `src/llega.js` distingue "no hay internet" de "algo corta el servidor" (bloqueador de anuncios, DNS privado, VPN). Sin servidor se puede jugar contra bots; con gente, bares y avisos no.
- Los carteles de los avisos llevan un número: 1 instalando, 2 el navegador no deja, 3 servicio desconocido, 4 cuenta, 5 demasiados intentos, 6 sin red, 7 algo corta el servidor.
- `revisaSesion` (`src/app.js`) avisa si se cerró la sesión y vuelve a atar la cuenta con su jugador si faltaba. Prueba: `test/sesion.cjs`.
- `src/lugares.js`: elegir equipo en 2 contra 2. Lo usan el servidor y la mesa sin servidor. Prueba: `test/lado.cjs`.
