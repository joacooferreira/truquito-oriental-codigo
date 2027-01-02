#!/bin/bash
# Corre todo. Uso: npm test  (tarda más de una hora; el detalle queda en fotos/_salida)
cd "$(dirname "$0")/.." || exit 1; D=fotos/_salida; rm -rf $D; mkdir -p $D; mal=0
r(){ local n=$1; shift; if timeout 1300 "$@" > "$D/$n.txt" 2>&1; then echo "ok    $n"; else echo "FALLA $n  (mirá $D/$n.txt)"; mal=1; fi; }
for t in engine bot orden limpio tuto logros labia dichos rival topes-dia clan; do r logica-$t node --test test/$t.test.mjs; done
for t in csp enchufe redes topvivo creador avisocola personaje cuenta lugares tuto-elegir pila reglas sesion muestra nuevo viejos bot1 charla finluces volver predeterminada pausa; do r $t node test/$t.cjs; done
# Con el servidor de verdad en el simulador de Cloudflare. De a una: comparten puerto.
if [ -d servidor/node_modules ]; then for t in viveza cupo redes6 facultad cortos codigo-nuevo trampas simultaneos reinicio restaurar sinservidor bares avisos flor1; do r $t node test/$t.cjs; done; for t in red mesa azar cierra cola gente paciencia; do r srv-$t node $(ls servidor/test/$t.*js); done; else echo "--    pruebas del servidor: falta (cd servidor && npm ci)"; fi
# Con gente reparte solo el servidor y las reglas de hoy no dejan sentarse sin él. Estas miran las pantallas sin levantar un servidor: usan las reglas de antes.
for t in ataque asientos otra reloj falta lado cuatro perros flor florde2 ficha cuentas amigos atras ui miron; do REGLAS=test/reglas-sin-servidor.json r $t node test/$t.cjs; done
if command -v WebKitWebDriver >/dev/null; then REGLAS=test/reglas-sin-servidor.json r safari xvfb-run -a -s "-screen 0 1920x1200x24" node test/safari.cjs; for t in codigo-safari codigo-nuevo-safari tuto-elegir-safari bares-safari motores; do r $t xvfb-run -a -s "-screen 0 1920x1200x24" node test/$t.cjs; done; else echo "--    safari y motores: faltan webkit2gtk-driver y xvfb (ver README)"; fi
r arranque node test/arranque.cjs dist 5
for t in "390x664 w" "390x844 r" "320x568 w" "844x390 r" "1440x800 w" "1440x800 r"; do r "tuto-${t// /-}" node test/tuto.cjs $t; done
exit $mal
