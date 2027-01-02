// Lo mismo que tuto-elegir, en WebKit. Uso: xvfb-run -a node test/tuto-elegir-safari.cjs
require('./lugar.cjs');const {srv}=require('./server.cjs');const {abre}=require('./webkit.cjs');const A=require('assert');const espera=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{srv.listen(8972);const p=await abre(4811,430,800);await p.go('http://localhost:8972/');await espera(900);
const ve=()=>p.js(()=>[document.querySelector('#aula').open,!document.querySelector('#home').hidden,!document.querySelector('#tuto').hidden].join());
await p.js(()=>document.querySelector('#mTuto').click());await espera(400);await p.js(()=>document.querySelector('#aula').dispatchEvent(new MouseEvent('click',{bubbles:true})));await espera(300);A.equal(await ve(),'true,false,true','afuera no cierra');await p.foto('tuto-elegir');
await p.js(()=>document.querySelector('#aulaX').click());await espera(400);A.equal(await ve(),'false,true,false','la cruz vuelve al menú');
await p.js(()=>document.querySelector('#mTuto').click());await espera(300);await p.js(()=>document.querySelector('.maestro').click());await espera(400);A.equal(await ve(),'false,false,true');A.ok(await p.js(()=>document.querySelector('#piz').textContent.length>20));
console.log('Safari bien');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
