# El servidor de las partidas

Corre en Cloudflare Workers con Durable Objects y el plan gratis alcanza. Usa el mismo `src/engine.js` y los mismos bots que la página.

| Archivo | Qué hace |
| --- | --- |
| `src/juego.js` | Entrada: arma mesas, acepta solo la página del juego y cuenta lo que se gasta en el día |
| `src/mesa.js` | Una mesa, un árbitro: mezcla, manos, turnos, reloj y bots |
| `src/cola.js` | Buscar partida, y cuánta gente hay |
| `src/marcador.js` | Las luces: cada mesa anota cómo terminó cada partida |
| `src/bares.js` | Los bares |
| `src/avisos.js` | Los avisos al celular, y comprobar quién es cada uno |
| `src/red.js` | De qué red viene cada uno, para los topes. En IPv6 cuenta el prefijo de 64 bits, y además el de 48 |
| `src/copia.js` | El respaldo, que baja solo el dueño |

## Cómo funciona

- Con gente reparte siempre el servidor. Si no contesta, la página deja jugar contra bots, y esas partidas no suman luces.
- A cada conexión se le manda solo su vista. El que mira no recibe cartas.
- Cada celular tiene un secreto al azar; en la mesa queda solo su huella SHA-256.
- El servidor no tiene ninguna clave de Firebase. Quién es cada uno lo contesta Firebase, con el pase del propio jugador.
- Nada de `setTimeout`: todo va por alarma, así la mesa duerme mientras espera.
- El reloj lo lleva el servidor. Cortarse lo pausa, pero no regala tiempo.

## Topes

El plan gratis deja escribir 100.000 filas por día entre todos. Por eso hay un tope de mesas y de filas por día, por red, por mesa y por partida, y un balde que frena a quien repite pedidos. Están arriba de todo en `src/juego.js` y `src/mesa.js`, y `test/cupo.cjs` y `test/redes6.cjs` miden las filas de verdad. También hay un tope general de mesas nuevas por minuto, y una mesa devuelve a los dos minutos lo que apartó y no usó. De la red queda una huella con una sal que cambia todos los días.

Esto frena a una persona, no a un ataque desde muchas redes a la vez. Si el cupo se agota, se sigue pudiendo jugar contra bots hasta el día siguiente.

## Probar en la compu

```bash
npm ci && npm run build            # en la carpeta de arriba
cd servidor && npm ci && cd ..
node test/viveza.cjs               # y las demás que nombra test/todo.sh
```

No hace falta ninguna cuenta: `wrangler dev` simula Cloudflare y las pruebas simulan Firebase.

## Publicar el tuyo

1. En `wrangler.juego.jsonc` poné la dirección de tu página (`ORIGENES`), la de tu base (`BASE`) y el uid de tu cuenta de Firebase (`DUENO`), que es el único que puede bajar el respaldo.
2. `npx wrangler deploy -c wrangler.juego.jsonc`
3. Escribí la dirección que te da en `servidor.txt`, en la carpeta de arriba, y compilá la página.
