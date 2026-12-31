#!/bin/bash
# Arma public/app.js. Antes: npm install
# SERVIDOR es la dirección del servidor de las partidas. Vacío: el juego publicado de siempre, donde reparte el celular del que arma la sala.
cd "$(dirname "$0")"; SERVIDOR="${SERVIDOR-$(cat servidor.txt 2>/dev/null)}"; SERVIDOR_JS="\"$SERVIDOR\""; B=node_modules/.bin/esbuild; C="src/app.js --bundle --format=esm --target=es2020,safari15 "; D="--define:SERVIDOR=$SERVIDOR_JS"
$B $C "$D" --minify --alias:red=./src/net-firebase.js --outfile=public/app.js
$B $C '--define:SERVIDOR=""' --alias:red=./test/net-fake.js --outfile=test/app.fake.js
# Igual, pero jugando contra el servidor local (servidor/test/juego.cjs).
$B $C '--define:SERVIDOR="http://127.0.0.1:8795"' --alias:red=./test/net-fake.js --outfile=test/app.srv.js
# dist/: lo mismo que public/ pero en una sola carpeta, para subirlo a mano a GitHub.
rm -rf dist; mkdir dist; find public -type f -exec cp {} dist/ \;
sed -i 's#cartas/##g;s#audio/##g;s#fuentes/##g;s#pjs/\([a-z$]\)#\1#g' dist/index.html dist/app.js dist/style.css
# pausa.json dice cuál es la última versión: la página que tenga una más vieja se actualiza sola.
echo "{\"hasta\":0,\"v\":\"$(grep -oE "\['[0-9.]+'" src/version.js | head -1 | grep -oE '[0-9.]+')\"}" > dist/pausa.json
# La página pide el código con la marca de su versión: así GitHub nunca mezcla la página nueva con el código viejo que tenga guardado.
H=$(cat dist/app.js dist/style.css dist/index.html | md5sum | cut -c1-8)
sed -i "s/truquito-1/truquito-$H/" dist/sw.js; sed -i "s/src=\"app.js\"/src=\"app.js?v=$H\"/;s/href=\"style.css\"/href=\"style.css?v=$H\"/" dist/index.html
# Si hay servidor, la página tiene permiso para hablar con ese y con ningún otro.
if [ -n "$SERVIDOR" ]; then for f in dist/index.html; do sed -i "s#connect-src 'self'#connect-src 'self' $SERVIDOR ${SERVIDOR/http/ws}#" $f; done; fi
# Solo en la versión de prueba: deja ver el estado para vigilar la pantalla.
sed -i 's/^\( *\)V = v;/\1V = v; window.__V = v;/; s/\([; ]\)V = v; me = v.me;/\1V = v; window.__V = v; me = v.me;/' test/app.fake.js test/app.srv.js
# En las pruebas hay un Google de mentira (test/cuentas.cjs).
sed -i 's/googleId: "[^"]*"/googleId: "prueba"/' test/app.fake.js test/app.srv.js
