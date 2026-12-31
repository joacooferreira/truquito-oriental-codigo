// Arranque en un iPhone con lo de Google trabado: ¿cuánto tarda en pedir el usuario y qué ve la persona?
const {RAIZ,ANTERIOR}=require('./lugar.cjs');const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const dir=path.resolve(process.argv[2]||'dist'),T={'.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.woff2':'font/woff2'};
const s=http.createServer((q,r)=>{let f=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(d)})});
(async()=>{s.listen(8151);const b=await chromium.launch({args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost']});
for(const caso of ['traba','bloquea']){
const fin=Date.now()+(+process.argv[3]||22)*1000;const c=await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'});
await c.addInitScript(()=>localStorage.setItem('truquito.nombre','"Prueba"'));const p=await c.newPage();const t0=Date.now(),log=[];const m=x=>log.push(((Date.now()-t0)/1000).toFixed(1)+'s '+x);
await p.route(/apis\.google\.com/,r=>{m('pide apis.google.com');if(caso==='bloquea')r.abort()});
await p.route(/identitytoolkit|securetoken/,r=>{m('PIDE USUARIO '+r.request().url().match(/accounts:\w+|token/)?.[0]);r.abort()});
await p.goto('http://localhost:8151/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(500);m('toca 1 contra 1 bot');await p.evaluate(()=>document.querySelector('#modos [data-modo="1b"]').click());let last='';
while(Date.now()<fin){const x=await p.evaluate(()=>[...document.querySelectorAll('#home,#espera,#aviso,#mesa')].filter(e=>!e.hidden).map(e=>e.id+(e.id==='aviso'?': '+document.querySelector('#avisoT').textContent+' / '+document.querySelector('#avisoP').textContent+' / ['+document.querySelector('#avisoB').textContent+']':'')).join()+' | '+document.querySelector('#toast').textContent);if(x!==last){m('ve '+x);last=x}await p.waitForTimeout(100)}
if(process.argv[4])await p.screenshot({path:process.argv[4]+caso+'.png'});
console.log('== '+caso+'\n'+log.join('\n'));await c.close()}process.exit()})();
