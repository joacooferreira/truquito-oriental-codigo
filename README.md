# Truquito Oriental

Truco uruguayo para jugar en el navegador: 1 contra 1 o 2 contra 2, con amigos, con quien esté conectado o contra bots. Con flor, falta envido, perros y muestra. Gratis, sin publicidad y sin instalar nada.

**Se juega acá: https://joacooferreira.github.io/truquito-oriental/**

## Cómo está hecho

- **La página** es JavaScript sin framework, con `esbuild` para armarla. `src/engine.js` tiene las reglas y no sabe nada de pantallas ni de internet.
- **El servidor** (`servidor/`) corre en Cloudflare Workers con Durable Objects. Una mesa, un árbitro: mezcla, reparte y valida cada jugada. A cada uno le manda solo lo que puede ver.
- **La base** es Firebase Realtime Database: cuentas, historial, amigos y Top. Quién puede leer y escribir cada cosa está en `rules.json`.
- **Los bots** usan solo lo que se ve en la mesa, como una persona. Hay una prueba que lo controla.

El mapa completo del código está en [DESARROLLO.md](DESARROLLO.md) y los cambios de cada versión en [CAMBIOS.md](CAMBIOS.md).

## Probarlo en tu compu

Hace falta Node 20 o más y bash (en Windows, WSL).

```bash
npm ci
npx playwright install chromium   # solo la primera vez, para las pruebas
npm run build                     # arma la carpeta dist
npm test                          # tarda unos 45 minutos
```

Las pruebas usan una base simulada: no necesitan ninguna cuenta. Para tener tu propia versión andando hacen falta tu proyecto de Firebase (`src/config.js` y `rules.json`) y tu cuenta de Cloudflare (`servidor/wrangler.juego.jsonc` y `servidor.txt`). Los planes gratis de los dos alcanzan.

## Errores e ideas

Abrí un *issue*. Si encontrás un problema de seguridad, no lo publiques: usá *Security → Report a vulnerability* en este repositorio.

## Licencia

El código es [AGPL-3.0](LICENSE): podés usarlo, estudiarlo y cambiarlo, y si publicás una versión modificada tenés que compartir su código con la misma licencia. Los dibujos, las cartas, los sonidos y las letras tienen otras condiciones: están en [LICENCIAS.md](LICENCIAS.md).
