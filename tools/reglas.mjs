// Arma rules.json a partir de rules-anteriores-4.0.json. Idea: la base no puede contar, así que cada cosa que ocupa lugar queda atada a otra que es única.
//  - una cuenta (cuentas/uid, se escribe una sola vez) = un jugador (dueno) = un historial (jugadores) = un renglón del Top
//  - cada sesión tiene un cupo (cupo/uid) con una mesa de respaldo, un código corto y un pase de Google a la vez: para otro, antes se borra el anterior
//  - adentro de una mesa, chat y jugadas usan números de lugar y no nombres libres
import fs from 'fs';
const F = f => new URL('../' + f, import.meta.url), R = JSON.parse(fs.readFileSync(F('rules-anteriores-4.0.json'))), r = R.rules;
const raiz = n => 'newData' + '.parent()'.repeat(n), YO = 'auth.uid';

// Un jugador nuevo nace junto con su cuenta. Lo que ya existe sigue igual, con o sin cuenta.
const D = r.dueno.$i;
D.k['.write'] = `auth != null && newData.exists() && ((data.exists() && data.val() === newData.val()) || (!data.exists() && ${raiz(3)}.child('cuentas').child(${YO}).child('i').val() === $i))`;
D.k['.validate'] = "$i.matches(/^[a-z0-9]{8}$/) && newData.isString() && newData.val().matches(/^[a-z0-9]{20}$/)";
D.u.$u['.write'] = `auth != null && $u === ${YO} && newData.val() === newData.parent().parent().child('k').val()`;
r.cuentas.$u['.validate'] = `newData.child('k').isString() && newData.child('i').isString() && newData.child('i').val().matches(/^[a-z0-9]{8}$/) && ${raiz(2)}.child('dueno').child(newData.child('i').val()).child('u').child(${YO}).val() === newData.child('k').val()`;
// El historial: crear, solo el de la propia cuenta; escribir, como siempre; borrar, nadie.
const J = r.jugadores.$k;
J['.write'] = `auth != null && $k.matches(/^[a-z0-9]{20}$/) && newData.exists() && (data.exists() || ${raiz(2)}.child('cuentas').child(${YO}).child('k').val() === $k)`;
J['.validate'] = 'newData.isString() && newData.val().length < 120000';
// Solicitudes: solo a jugadores que existen.
const P = r.pedidos.$i.$j; P['.write'] = P['.write'].replace('(newData.exists() && ', "(newData.exists() && root.child('dueno').child($i).child('k').exists() && ");

const libre = (ruta, campo) => { const v = `${raiz(3)}.child('${ruta}').child(data.val()).child('${campo}')`; return `auth != null && $u === ${YO} && (!data.exists() || data.val() === newData.val() || ${v}.val() !== ${YO})`; };
r.cupo = { $u: { '.read': `auth != null && $u === ${YO}`,
  r: { '.write': libre('rooms', 'host'), '.validate': 'newData.isString() && newData.val().matches(/^[a-z0-9]{8,12}$/)' },
  s: { '.write': libre('salas', 'u'), '.validate': 'newData.isString() && newData.val().matches(/^[A-HJKMNP-Z2-9]{4}$/)' },
  p: { '.write': libre('pase', 'u'), '.validate': 'newData.isString() && newData.val().matches(/^[a-z0-9]{24}$/)' }, $otro: { '.validate': false } } };
const mio = (n, c, k) => `${raiz(n)}.child('cupo').child(${YO}).child('${c}').val() === ${k}`;
const M = r.rooms.$r;
M.host['.write'] = `auth != null && !data.exists() && newData.val() === ${YO} && ${mio(3, 'r', '$r')}`;
const S = r.salas.$c; S['.write'] = S['.write'].replace('(newData.exists() && ', `(newData.exists() && ${mio(2, 's', '$c')} && `);
const G = r.pase.$h;
G.u['.write'] = `auth != null && ((!data.exists() && newData.val() === ${YO} && ${mio(3, 'p', '$h')}) || (data.val() === ${YO} && !newData.exists() && !newData.parent().child('t').exists()))`;

// Adentro de la mesa de respaldo: 400 mensajes de chat y 100 jugadas en espera por lugar.
M.chat.$m['.validate'] = '$m.matches(/^[0-3][0-9][0-9]$/) && newData.isString() && newData.val().length < 450';
M.acts.$s.$a['.validate'] = '$a.matches(/^[0-9][0-9]$/) && newData.isString() && newData.val().length < 120';
M.acts.$s['.validate'] = '$s.matches(/^[123]$/)';
M.esp.$u['.write'] = `auth != null && $u === ${YO} && (!newData.exists() || data.parent().parent().child('host').exists())`;
M.fuera.$u['.validate'] = "newData.val() === true && (data.exists() || " + [1, 2, 3].map(s => `data.parent().parent().child('slots/${s}').val() === $u`).join(' || ') + ')';
fs.writeFileSync(F('rules.json'), JSON.stringify(R, null, 2) + '\n');
