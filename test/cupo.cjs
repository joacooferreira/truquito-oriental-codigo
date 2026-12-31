// Cuánto escribe el servidor. El plan gratis deja 100.000 filas por día entre todos: una partida de verdad entra cómoda y repetir pedidos a lo bruto no lo agota.
// Cuenta las filas de verdad: las lee del archivo que deja el simulador, en la hoja donde rinde cada mesa.
const S=require('./server.cjs'),{srv}=S;const A=require('assert'),fs=require('fs'),path=require('path');const {DatabaseSync}=require('node:sqlite');
(async()=>{const D='/tmp/cupo-'+Date.now();process.env.PERSISTE=D;const {levanta,crea,pide,entra,hasta,juega,espera,secreto}=await import('../servidor/test/mesa-base.mjs');srv.listen(8190);let baja=await levanta('BASE:http://localhost:8190'),mal=0;
const archivos=d=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?archivos(path.join(d,f.name)):/\.sqlite$/.test(f.name)?[path.join(d,f.name)]:[]):[];
const lee=(t,q)=>{for(const f of archivos(D))try{const b=new DatabaseSync(f,{readOnly:true});try{const r=b.prepare(q).all();if(r.length)return r}finally{b.close()}}catch{}return[]};
const mesaD=s=>{for(const f of archivos(D))try{const b=new DatabaseSync(f,{readOnly:true});try{const r=b.prepare('SELECT v FROM mesa WHERE k = 0').all()[0];const j=r&&JSON.parse(r.v);if(j?.s===s)return j}finally{b.close()}}catch{}return null},filas=s=>mesaD(s)?.hoy?.n||0;
const mesa=async(modo,o={})=>{const yo=secreto(),sala=await crea(yo,{modo,time:0,target:20,...o});A.ok(sala,'se arma');const h=entra(sala,yo,{n:'Ana'});await hasta(()=>h.G&&h.s===0,'anfitrión');const g=/g/.test(modo)?entra(sala,undefined,{n:'Beto'}):null;if(g)await hasta(()=>g.s===1&&h.G.pj[1],'entra');return{h,g,sala}};
const listos=async({h,g})=>{for(const c of[h,g].filter(Boolean))c.listo();await espera(200);h.manda({t:'empezar'});await hasta(()=>h.v,'empieza')};
try{
// 1. Lo que gasta una partida de verdad
const r={};for(const [n,modo,o] of[['1 contra 1 a 40','1g',{target:40}],['contra un bot a 40','1b',{target:40}],['2 contra 2 con bots a 40','2g',{target:40,time:30}]].slice(0,+process.env.CORTO||3)){const M=await mesa(modo,o);await listos(M);for(const c of[M.h,M.g].filter(Boolean))juega(c,40);await hasta(()=>M.h.v?.phase==='over','termina '+n,480000);await espera(500);r[n]=filas(M.sala);M.h.w.close();M.g?.w.close()}
console.log('filas por partida',JSON.stringify(r));for(const n in r)A.ok(r[n]>=10&&r[n]<1500,n+': '+r[n]);
// 2. Repetir lo mismo no escribe
const M=await mesa('1g');await espera(600);const a=filas(M.sala);for(let v=0;v<4;v++){for(let i=0;i<7;i++){M.h.manda({t:'pj',y:{k:'zorro',n:'Ana',r:0,m:'azul',c:'verde'}});M.h.manda({t:'empezar'})}await espera(1200)}await espera(500);A.ok(filas(M.sala)-a<=1,'mandar lo mismo no escribe: '+(filas(M.sala)-a));
// 3. Mandar cosas distintas a lo bruto: el servidor corta y lo escrito queda en lo que entra en el balde. Antes, 12 filas por segundo.
const ataque=async(cual,seg=20)=>{const M=await mesa('2g');await espera(3000);const a=filas(M.sala),t=Date.now();let n=0,c=M.h,cortes=0;while(Date.now()-t<seg*1000){if(c.fin||c.w.readyState>1){cortes++;c=entra(M.sala,M.h.yo,{n:'Ana'});await espera(250);continue}c.manda(cual(n++));await espera(85)}await espera(700);const f=filas(M.sala)-a;M.g.w.close();c.w.close();return{pedidos:n,filas:f,cortes}};
const Q={pj:n=>({t:'pj',y:{k:n%2?'zorro':'abuela',n:'A'+n,r:0,m:'azul',c:'verde'}}),opciones:n=>({t:'opciones',o:{target:n%2?20:40}}),lugar:n=>({t:'rotar'})};
for(const k in Q){const z=await ataque(Q[k]);console.log(k,JSON.stringify(z));A.ok(z.filas<=80,k+' escribe '+z.filas+' en 20 segundos')}
{const M=await mesa('2g');for(let n=0;n<240;n++){M.g.manda({t:'chat',x:'hola '+n});await espera(85)}await espera(500);console.log('chat: de 240 entran',M.h.chat.length);A.ok(M.h.chat.length<=26)}
// Entrar y salir sin parar, el mismo o como muchos desconocidos
for(const [k,yo] of[['reconectar',secreto()],['desconocidos',null]]){const M=await mesa('2g'),t=Date.now();await espera(2000);const a=filas(M.sala);let n=0;while(Date.now()-t<17000){const c=entra(M.sala,yo||undefined,{n:'X'});n++;await espera(60);c.w.close()}await espera(800);const f=filas(M.sala)-a;console.log(k,JSON.stringify({entradas:n,filas:f}));A.ok(f<=200,k+': '+f)}
console.log('repetir a lo bruto: ok');
// 4. Topes por mesa y por red, achicados para poder verlos
baja();await espera(2500);process.env.PERSISTE=D;baja=await levanta('BASE:http://localhost:8190','TOPE_MESA:25');const T=await mesa('1b');T.h.todo.length=0;for(let i=0;i<12;i++){T.h.manda({t:'opciones',o:{target:i%2?20:30}});await espera(50)}await espera(300);for(let i=0;i<12;i++){T.h.manda({t:'opciones',o:{target:i%2?20:30}});await espera(50)}T.h.listo();await espera(200);T.h.manda({t:'empezar'});await hasta(()=>T.h.todo.some(t=>t==='{"t":"tope"}'),'la mesa gastada no empieza otra');A.equal(T.h.v,null);
baja();await espera(2500);baja=await levanta('BASE:http://localhost:8190','TOPE_PARTIDA:30');const P=await mesa('1b');await listos(P);juega(P.h,20);await hasta(()=>P.h.fin===4000,'una partida que no termina nunca se cierra',60000);
console.log('topes por mesa: ok');
const red=lee('','SELECT h, n, f FROM red');console.log('por red',JSON.stringify(red.map(x=>({n:x.n,f:x.f}))));if(red.length){A.ok(!JSON.stringify(red).includes('127.0.0.1'));baja();await espera(2500);baja=await levanta('BASE:http://localhost:8190','FILAS_RED:'+Math.max(1,red[0].f-5));A.equal((await pide(secreto(),{modo:'1b'})).status,429,'la red que se pasó no arma más');console.log('tope por red: ok')}else{console.log('ojo: el simulador no dice la red');mal=1}
console.log('cupo: OK')}catch(e){console.error(e);mal=1}baja();process.exit(mal)})();
