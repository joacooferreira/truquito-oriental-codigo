// El tutorial no arranca sin instructor: tocar afuera no cierra la elección, y salir sin elegir lleva al menú, nunca a un pizarrón vacío.
require('./lugar.cjs');const {srv}=require('./server.cjs');const pw=require('playwright');const A=require('assert');
const cual=process.argv[2]||'chromium',O=process.env.FOTOS_EN+'/tuto/',PORT=8970+(cual==='webkit'?1:0);
(async()=>{srv.listen(PORT);const b=await pw[cual].launch();let n=0;
for(const [W,H] of [[320,568],[390,844],[844,390],[1366,768]])for(const cierra of ['cruz','escape','atras']){
 const c=await b.newContext({viewport:{width:W,height:H},hasTouch:W<900,serviceWorkers:'block'}),p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));await p.goto(`http://localhost:${PORT}/`);await p.waitForSelector('#mTuto');await p.waitForTimeout(300);
 const ve=()=>p.evaluate(()=>({aula:document.querySelector('#aula').open,menu:!document.querySelector('#home').hidden,tuto:!document.querySelector('#tuto').hidden}));
 const abre=async()=>{await p.click('#mTuto');await p.waitForSelector('#aula[open]')};
 await abre();const r=await p.locator('#aula').boundingBox();A.ok(r.x>=0&&r.y>=0&&r.x+r.width<=W+1&&r.y+r.height<=H+1,'entra en la pantalla '+W);
 for(const [x,y] of [[2,2],[W-3,H-3],[W/2,1]]){await p.mouse.click(x,y);await p.waitForTimeout(80)}
 A.deepEqual(await ve(),{aula:true,menu:false,tuto:true},'tocar afuera no la cierra');if(cierra==='cruz')await p.screenshot({path:O+`elegir-${cual}-${W}.png`});
 if(cierra==='cruz')await p.click('#aulaX');else if(cierra==='escape')await p.keyboard.press('Escape');else await p.goBack();
 await p.waitForTimeout(250);A.deepEqual(await ve(),{aula:false,menu:true,tuto:false},cierra+' vuelve al menú');
 await abre();await p.click('.maestro:nth-child(2)');await p.waitForTimeout(250);A.deepEqual(await ve(),{aula:false,menu:false,tuto:true});A.ok((await p.textContent('#tTit')).length>2&&(await p.textContent('#piz')).length>20,'arranca la sesión');
 // Con instructor elegido, la lista de sesiones se sigue cerrando tocando afuera y se queda en la sesión.
 await p.click('#tSes');await p.waitForSelector('#aula[open]');await p.mouse.click(2,2);await p.waitForTimeout(200);A.deepEqual(await ve(),{aula:false,menu:false,tuto:true});A.ok((await p.textContent('#piz')).length>20);
 A.deepEqual(er,[]);n++;await c.close()}
console.log(cual,n,'casos bien');await b.close();srv.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
