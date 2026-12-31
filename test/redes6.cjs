// Una sola casa con IPv6 tiene muchísimas direcciones: cambiarlas no esquiva los topes, y armar mesas que nadie usa no le gasta el día a los demás.
const S=require('./server.cjs'),{srv}=S;const A=require('assert'),fs=require('fs'),path=require('path'),WS=require('ws');const {DatabaseSync}=require('node:sqlite');
(async()=>{const D='/tmp/redes6-'+Date.now();process.env.PERSISTE=D;const {levanta,entra,hasta,espera,secreto,U,ORIGEN}=await import('../servidor/test/mesa-base.mjs');srv.listen(8190);let baja=await levanta('BASE:http://localhost:8190'),mal=0;
const arch=d=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?arch(path.join(d,f.name)):/\.sqlite$/.test(f.name)?[path.join(d,f.name)]:[]):[],lee=q=>{for(const f of arch(D))try{const b=new DatabaseSync(f,{readOnly:true});try{const r=b.prepare(q).all();if(r.length)return r}finally{b.close()}}catch{}return[]};
const h4=()=>Math.floor(Math.random()*65536).toString(16),casa=n=>`2800:a4:${n}:5600:${h4()}:${h4()}:${h4()}:${h4()}`,arma=(ip,yo=secreto())=>fetch(U+'/sala',{method:'POST',headers:{Origin:ORIGEN,'CF-Connecting-IP':ip},body:JSON.stringify({yo,o:{modo:'1b',target:20,time:30}})}).then(async r=>({s:r.status,j:await r.json(),yo}));
try{
// 1. Una casa, una dirección distinta en cada pedido
let ok=0;for(let i=0;i<55;i++)if((await arma(casa('1111'))).s===200)ok++;console.log('una casa con 55 direcciones arma',ok);A.equal(ok,40,'el mismo tope que con una sola');A.equal((await arma('190.64.10.20')).s,200,'los demás arman igual');
// 2. La misma casa probando con otras subredes (un /48 entero): el triple y nada más. El balde general también frena
await espera(61000);let ok2=0;for(let i=0;i<150;i++){const r=await arma(`2800:a4:2222:${i.toString(16)}::${h4()}`);if(r.s===200)ok2++;await espera(60)}console.log('150 subredes de un /48 arman',ok2);A.ok(ok2<=120);
// 3. Lo apartado vuelve a los dos minutos, y las mesas donde no entró nadie se borran
const antes=lee('SELECT n, f FROM gasto')[0];const buena=await arma('190.64.10.21');let c=null;if(buena.s===200){c=entra(buena.j.sala,buena.yo,{n:'Ana'});await hasta(()=>c.s===0,'entra')}console.log('apartado',JSON.stringify(antes));A.ok(antes.f>=antes.n*30);await espera(128000);const des=lee('SELECT n, f FROM gasto')[0];console.log('dos minutos después',JSON.stringify(des),'por mesa sin usar',(des.f/des.n).toFixed(1));A.ok(des.f<antes.f*.45,'devuelve lo que no usó');if(c){A.equal(c.fin,null,'la mesa con alguien adentro sigue');c.w.close()}
// 4. Después de tantas sin usar, el tope general se pone más lento, pero no se cierra
let pasan=0;for(let i=0;i<130;i++)if((await arma(`190.${i}.7.7`)).s===200)pasan++;console.log('de 130 redes distintas de golpe pasan',pasan);A.ok(pasan>=1&&pasan<=75);await espera(13000);A.equal((await arma('190.200.1.1')).s,200,'sigue abierto');
// 5. Las redes que las dejaron sin usar quedan lentas, y solo ellas
const una=casa('1111');let f=0;for(let i=0;i<6;i++)if((await arma(casa('1111'))).s===200)f++;console.log('la casa que las dejó sin usar, 6 seguidas: pasan',f);A.ok(f<=1);let otras=0;for(let i=0;i<6;i++){if((await arma('190.64.10.'+(30+i))).s===200)otras++;await espera(1100)}A.equal(otras,6,'los demás no se enteran');await espera(16000);A.equal((await arma(casa('1111'))).s,200,'cada 15 segundos puede');
console.log('redes6: OK')}catch(e){console.error(e);mal=1}baja();process.exit(mal)})();
