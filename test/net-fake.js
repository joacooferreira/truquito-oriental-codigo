// Misma interfaz que net-firebase.js, contra test/server.cjs
// El aviso de hacerse una cuenta taparía las otras pruebas: solo sale en las que lo prueban.
try{if(!localStorage.getItem('aviso-ver'))localStorage.setItem('truquito.avisoC','1')}catch{}
export async function connect(){
  let uid=localStorage.getItem('uid');if(!uid)localStorage.setItem('uid',uid='u'+Math.random().toString(36).slice(2));
  const ws=new WebSocket(`ws://${location.host}/?u=${uid}`);await new Promise(r=>ws.onopen=r);let n=0;const w={},subs={};
  window.__ws=ws;
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.sub){const s=subs[m.sub];if(!s)return;m.err?s.err?.(m.err):s.lista?(m.toca&&Object.entries(m.toca).forEach(([k,v])=>v===null?delete s.l[k]:s.l[k]=v),window.__top=(window.__top||0)+JSON.stringify(m.toca).length,s.cb({...s.l})):s.child?s.cb(m.k,m.v):s.cb(m.v);return}m.err?w[m.id][1](new Error(m.err)):w[m.id][0](m.v)};
  const rq=(op,p,v)=>new Promise((a,b)=>{w[++n]=[a,b];ws.send(JSON.stringify({id:n,op,p,v}))});
  const sub=(op,p,cb,err)=>{const id=++n;subs[id]={cb,err,child:op==='onChild'};ws.send(JSON.stringify({id,op,p}));return()=>{delete subs[id];ws.send(JSON.stringify({id,op:'off'}))}};
  const cu=async v=>{try{return await rq('cuenta','',v)}catch(e){throw Object.assign(new Error(String(e.message||e)),{code:String(e.message||e)})}},ya=async v=>{const c=await cu(v);yo.uid=c.u;yo.cuenta=c;localStorage.setItem('uid',c.u);return c};
  const yo={cuenta:await rq('cuenta','',{q:'quien'}).catch(()=>null),registrar:(m,c)=>ya({q:'registrar',m,c}),entrar:(m,c)=>ya({q:'entrar',m,c}),conGoogle:t=>ya({q:'google',t}),olvide:m=>cu({q:'olvide',m}),salir:async()=>localStorage.removeItem('uid'),pase:async()=>`e30.${btoa(JSON.stringify({sub:yo.uid})).replace(/=/g,'')}.x`,uid,get:p=>rq('get',p),set:(p,v)=>rq('set',p,v),update:(p,v)=>rq('update',p,v),push:(p,v)=>rq('set',p+'/k'+Date.now().toString(36)+Math.random().toString(36).slice(2),v),
    on:(p,cb,err)=>sub('on',p,cb,err),onChild:(p,cb,err)=>sub('onChild',p,cb,err),onLista:(p,max,cb,err)=>{const id=++n;subs[id]={cb,err,lista:1,l:{}};ws.send(JSON.stringify({id,op:'onLista',p,n:max}));return()=>{delete subs[id];ws.send(JSON.stringify({id,op:'off'}))}},alIrse:p=>{rq('irse',p)},ahora:'AHORA',onLine:cb=>{window.__line=cb;cb(true)},presence:p=>rq('pres',p,true)};return yo}
