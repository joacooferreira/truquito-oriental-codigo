// Muchos detrás de una misma red (una facultad, un trabajo): arman, juegan, se arrepienten, y siguen jugando. Al que arma mesas a propósito desde otra red lo frena a él solo.
const {srv}=require('./server.cjs');const A=require('assert');
(async()=>{const {levanta,entra,hasta,espera,secreto,U,ORIGEN}=await import('../servidor/test/mesa-base.mjs');srv.listen(8190);const baja=await levanta('BASE:http://localhost:8190');let mal=0;
const arma=(ip,modo='1b',yo=secreto(),vieja)=>fetch(U+'/sala',{method:'POST',headers:{Origin:ORIGEN,'CF-Connecting-IP':ip},body:JSON.stringify({yo,vieja,o:{modo,target:20,time:30}})}).then(async r=>({s:r.status,sala:(await r.json()).sala,yo}));
const juegaUna=async r=>{const c=entra(r.sala,r.yo,{n:'Ana'});await hasta(()=>c.G&&c.s===0,'entra');c.listo();await espera(150);c.manda({t:'empezar'});await hasta(()=>c.v,'empieza');return c};
try{const FAC='164.73.10.10',MALO='190.5.5.5';
// Media hora de recreo, apretada: 24 arman y juegan contra un bot, y otros 12 arman para un amigo, esperan un poco y se van sin jugar
const abiertas=[];let no=0;for(let i=0;i<36;i++){const r=await arma(FAC,i%3===2?'1g':'1b');if(r.s!==200){no++;continue}if(i%3===2){const c=entra(r.sala,r.yo,{n:'Beto'});await hasta(()=>c.s===0,'entra');c.manda({t:'cerrar'});}else abiertas.push(await juegaUna(r));await espera(200)}
console.log('facultad: 36 mesas, 12 sin jugar. Rechazadas',no);A.equal(no,0);
// El que molesta: arma y no entra nunca
let ok=0;for(let i=0;i<40;i++)if((await arma(MALO)).s===200)ok++;console.log('el que molesta armó',ok);await espera(125000);let sigue=0;for(let i=0;i<10;i++)if((await arma(MALO)).s===200)sigue++;console.log('dos minutos después, 10 seguidas: pasan',sigue);A.ok(sigue<=1,'queda lento');
await espera(180000);let f=0;for(let i=0;i<12;i++){const r=await arma(FAC);if(r.s===200){f++;abiertas.push(await juegaUna(r))}await espera(300)}console.log('la facultad sigue: de 12 pasan',f);A.equal(f,12);
for(const c of abiertas)c.w.close();console.log('facultad: OK')}catch(e){console.error(e);mal=1}baja();process.exit(mal)})();
