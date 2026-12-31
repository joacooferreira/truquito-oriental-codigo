import test from 'node:test'; import A from 'node:assert/strict';
import * as E from '../src/engine.js';
// newMatch ya reparte una mano al azar, que puede sumar algo a los contadores: antes de poner las cartas de la prueba vuelven a cero.
const cero=s=>{for(const x of s.st)for(const k in x)if(typeof x[k]==='number')x[k]=0;return s};
const mk=(h0,h1,m,o={})=>{ // mano = 0
  let s=cero(E.newMatch({target:o.target||40,flor:o.flor!==false})); s.mano=1; s.score=[0,0];
  const d=[h0[0],h1[0],h0[1],h1[1],h0[2],h1[2],m]; s=E.deal(s,d); if(o.score)s.score=o.score; return s;};
const run=(s,...a)=>{for(const [p,x] of a){const n=E.apply(s,p,x);A.ok(n,`ilegal ${p} ${x}; legales ${E.legal(s,p)}`);s=n}return s};
test('mazo de 40 sin repetir',()=>{A.equal(E.DECK.length,40);A.equal(new Set(E.shuffled()).size,40)});
test('orden completo de cartas',()=>{
  const m='o6',ord=['o2','o4','o5','o11','o10','e1','b1','e7','o7','c3','c2','c1','c12','c11','c10','c7','c6','c5','c4'];
  for(let i=1;i<ord.length;i++)A.ok(E.rank(ord[i-1],m)>E.rank(ord[i],m),ord[i-1]+'>'+ord[i]);
  A.equal(E.rank('o3',m),E.rank('c3',m));A.equal(E.rank('o1',m),E.rank('c1',m));A.equal(E.rank('c7',m),E.rank('b7',m));
  A.equal(E.rank('o12',m),E.rank('c12',m));});
test('12 reemplaza a la muestra pieza',()=>{
  A.ok(E.rank('o12','o4')>E.rank('o5','o4')&&E.rank('o12','o4')<E.rank('o2','o4'));
  A.equal(E.envidoPts(['o12','c6','e3'],'o4'),35);A.equal(E.envidoPts(['o12','c6','e3'],'o7'),6);});
test('envido',()=>{
  A.equal(E.envidoPts(['o4','c3','e6'],'o7'),35);A.equal(E.envidoPts(['o2','c7','e6'],'o3'),37);
  A.equal(E.envidoPts(['c7','c6','e3'],'o3'),33);A.equal(E.envidoPts(['c10','c12','e7'],'o3'),20);
  A.equal(E.envidoPts(['c10','b12','e11'],'o3'),0);A.equal(E.envidoPts(['c10','c5','e7'],'o3'),25);
  A.equal(E.envidoPts(['o10','c12','e1'],'o3'),28);});
test('flor',()=>{
  A.equal(E.florPts(['o2','o4','o5'],'o7'),47);A.ok(E.hasFlor(['o2','o4','c5'],'o7'));A.ok(E.hasFlor(['o2','c4','c5'],'o7'));
  A.ok(!E.hasFlor(['o2','c4','e5'],'o7'));A.ok(E.hasFlor(['c1','c4','c5'],'o7'));A.equal(E.florPts(['c10','c11','c12'],'o7'),20);
  A.equal(E.florPts(['o10','o11','c3'],'o7'),37);A.equal(E.florPts(['c7','c6','c5'],'o7'),38);});
test('pardas',()=>{const w=E.handWinner;
  A.equal(w([0,1,0],1),0);A.equal(w([0,1,1],1),1);A.equal(w([0,0],1),0);A.equal(w([0,1,'x'],1),0);A.equal(w([0,'x'],1),0);
  A.equal(w(['x',0],1),0);A.equal(w(['x','x',0],1),0);A.equal(w(['x','x','x'],1),1);A.equal(w([0,1],1),null);A.equal(w(['x','x'],1),null);});
const H=[['c7','c6','e3'],['b5','b4','e12'],'o3']; // 33 contra 29
test('tabla de envidos queridos y no queridos',()=>{
  const T=[[['envido'],2,1],[['real'],3,1],[['falta'],40,1],[['envido','envido'],4,2],[['envido','real'],5,2],[['envido','falta'],40,2],
   [['envido','envido','real'],7,4],[['envido','envido','falta'],40,4],[['envido','real','falta'],40,5],[['real','falta'],40,3],[['envido','envido','real','falta'],40,7]];
  for(const [c,y,n] of T){let s=mk(...H),p=0;for(const x of c){s=run(s,[p,x]);p=1-p}
    A.equal(run(s,[p,'quiero']).score[0],y,c+' q');const z=run(s,[p,'noquiero']);A.equal(z.score[1-p],n,c+' nq');A.equal(z.score[p],0);}});
test('falta envido = lo que le falta al que va primero',()=>{
  let s=run(mk(...H,{score:[10,25]}),[0,'falta'],[1,'quiero']);A.equal(s.score[0],25);A.equal(s.phase,'play');
  s=run(mk(...H,{score:[25,10]}),[0,'falta'],[1,'quiero']);A.equal(s.winner,0);});
test('empate de envido gana el mano',()=>{const s=run(mk(['c7','c6','e3'],['b7','b6','e12'],'o3'),[0,'envido'],[1,'quiero']);A.deepEqual(s.score,[2,0]);
  A.deepEqual(s.ev.filter(e=>e.k==='tanto').map(e=>e.n),[33,null]);});
test('el envido está primero y el truco sigue pendiente',()=>{
  let s=run(mk(...H),[0,'truco'],[1,'envido'],[0,'quiero']);A.equal(E.word(s),1);A.ok(!E.legal(s,1).includes('envido'));
  s=run(s,[1,'noquiero']);A.deepEqual(s.score,[3,0]);A.equal(s.phase,'end');});
test('truco querido cierra el envido',()=>{const s=run(mk(...H),[0,'truco'],[1,'quiero']);A.equal(E.word(s),0);A.ok(!E.legal(s,0).includes('envido'))});
test('truco, retruco, vale cuatro',()=>{
  let s=run(mk(...H),[0,'truco'],[1,'retruco'],[0,'vale4']);A.deepEqual(E.legal(s,1),['quiero','noquiero','mazo']);
  A.equal(run(s,[1,'noquiero']).score[0],3);A.equal(run(s,[1,'quiero'],[0,'mazo']).score[1],4);
  s=run(mk(...H),[0,'truco'],[1,'quiero']);A.ok(!E.legal(s,0).includes('retruco'));s=run(s,[0,'carta:e3']);A.ok(E.legal(s,1).includes('retruco'));
  A.equal(run(mk(...H),[0,'truco'],[1,'noquiero']).score[0],1);A.equal(run(mk(...H),[0,'truco'],[1,'retruco'],[0,'noquiero']).score[1],2);});
test('no hay envido después de jugar la primera carta',()=>{let s=run(mk(...H),[0,'carta:e3']);A.ok(E.legal(s,1).includes('envido'));
  s=run(s,[1,'envido']);A.ok(E.legal(s,0).includes('real'));s=run(s,[0,'noquiero'],[1,'truco']);A.ok(!E.legal(s,0).includes('envido'));});
const F0=['c7','c6','c5'],F1=['b7','b6','b4'],N=['b5','c4','e12'];
test('flor sola: se canta sola, 3 puntos y anula el envido',()=>{
  let s=mk(F0,N,'o3');A.deepEqual(s.score,[3,0]);A.ok(s.flor.sung[0]);A.equal(E.word(s),0);A.ok(!E.legal(s,0).includes('envido')&&!E.legal(s,0).includes('flor'));
  s=run(mk(N,F0,'o3'),[0,'falta']);A.deepEqual(s.score,[0,3]);A.equal(E.word(s),0);A.ok(!E.legal(s,0).includes('envido'));
  s=run(mk(N,F0,'o3'),[0,'truco']);A.deepEqual(s.score,[0,3]);A.equal(E.word(s),1);A.ok(E.legal(s,1).includes('retruco')&&!E.legal(s,1).includes('envido'));
  s=run(mk(N,F0,'o3'),[0,'carta:b5']);A.deepEqual(s.score,[0,3]);A.equal(E.word(s),1);});
test('la mía es flor tiene que ser de los dos: si uno la dice, el otro puede subirla',()=>{const b=()=>run(mk(F0,F1,'o3'),[1,'flor']);const z=mk(F0,F1,'o3');let s=run(z,[1,'flor']);A.equal(E.word(s),0);A.ok(!s.flor.fin);A.deepEqual(E.legal(s,0),['flor','cfe','cf','cfr']);A.deepEqual(E.legal(s,1),[]);A.equal(E.view(s,0).ask.mia,1);A.equal(E.view(mk(F0,F1,'o3'),1).ask.mia,undefined);A.deepEqual(s.score,[0,0]);
  A.equal(s.ev.filter(e=>e.k==='flor'&&e.m).length,1);const d=run(s,[0,'flor']);A.ok(d.flor.fin);A.equal(d.flor.pend,null);A.equal(d.ev.filter(e=>e.k==='flor'&&e.m).length,2);A.deepEqual(d.st.map((x,i)=>x.fl-z.st[i].fl),[0,1],'cada flor se anota una vez');
  A.deepEqual(run(b(),[0,'cfe'],[1,'noquiero']).score,[3,0]);A.deepEqual(run(b(),[0,'cfe'],[1,'quiero']).score,[5,0]);A.deepEqual(run(b(),[0,'cf'],[1,'noquiero']).score,[3,0]);A.deepEqual(run(b(),[0,'cfr'],[1,'noquiero']).score,[3,0]);
  s=run(b(),[0,'cfe']);A.deepEqual(E.legal(s,1),['quiero','noquiero','cf','cfr']);A.deepEqual(run(s,[1,'cf'],[0,'noquiero']).score,[0,5]);});
test('2v2: la mía es flor vuelve al otro equipo y la contesta quien tiene flor',()=>{const f=['c7','c6','c5'];let s=mk4([['e4','c4','b6'],['b7','b12','b1'],f,['b4','o6','e5']],'o3');A.equal(E.word(s),0);s=run(s,[0,'carta:e4']);A.equal(E.word(s),2);s=run(s,[2,'flor']);A.equal(E.word(s),1);A.deepEqual(E.legal(s,3),[]);A.deepEqual(run(s,[1,'flor']).score,[0,0]);A.ok(run(s,[1,'flor']).flor.fin);A.deepEqual(run(s,[1,'cfe'],[2,'noquiero']).score,[0,3])});
test('flor contra flor: la mía es flor se cuenta al final, o se sube',()=>{const b=()=>mk(F0,F1,'o3');A.deepEqual(E.legal(b(),1),['flor','cfe','cf','cfr']);
  let q=run(b(),[1,'flor'],[0,'flor']);A.deepEqual(q.score,[0,0]);A.equal(q.flor.pend,null);A.ok(q.flor.fin);A.equal(E.word(q),0);A.ok(!E.legal(q,0).includes('envido'));q=run(q,[0,'mazo']);A.equal(q.score[0]+q.score[1],4);A.equal(q.score[0],3);A.ok(q.ev.some(e=>e.k==='tanto'&&e.f));
  A.deepEqual(run(b(),[1,'cfe'],[0,'quiero']).score,[5,0]);A.deepEqual(run(b(),[1,'cfe'],[0,'noquiero']).score,[0,3]);
  A.deepEqual(run(b(),[1,'cf'],[0,'quiero']).score,[6,0]);A.deepEqual(run(b(),[1,'cf'],[0,'noquiero']).score,[0,3]);A.deepEqual(run(b(),[1,'cfe'],[0,'cf'],[1,'noquiero']).score,[5,0]);
  A.deepEqual(run(b(),[1,'cfr'],[0,'noquiero']).score,[0,3]);const s=run(b(),[1,'cfr'],[0,'quiero']);A.equal(s.winner,0);A.equal(s.phase,'over');A.deepEqual(s.score,[40,0]);});
test('la flor nunca queda sin cantar',()=>{for(let i=0;i<20000;i++){let s=E.newMatch({target:40,flor:true});while(s.phase==='play'){const p=E.word(s),c=E.legal(s,p).filter(x=>x.startsWith('carta')||x==='flor'||x==='quiero');s=E.apply(s,p,c[0]);}
  for(const p of[0,1])A.equal(s.flor.sung[p],E.hasFlor(s.hands[p],s.muestra));}});
test('sin flor se juega envido con tres del mismo palo',()=>{const s=mk(F0,N,'o3',{flor:false});A.ok(E.legal(s,0).includes('envido'));A.equal(E.view(s,0).pts,33)});
test('irse al mazo de entrada vale 2: envido y truco no queridos',()=>{const t=(...a)=>run(mk(...H),...a).score;let s=run(mk(...H),[0,'mazo']);A.deepEqual(s.score,[0,2]);A.equal(s.phase,'end');A.deepEqual(s.ev.filter(e=>e.k==='pts').map(e=>[e.n,e.why]),[[1,'envido'],[1,'mano']]);
  A.deepEqual(t([0,'envido'],[1,'noquiero'],[0,'mazo']),[1,1],'el envido ya se jugó');A.deepEqual(t([0,'truco'],[1,'mazo']),[1,0],'contestando el truco es no querer');A.deepEqual(t([0,'truco'],[1,'quiero'],[0,'mazo']),[0,2],'truco querido');const c=mk(...H);A.deepEqual(run(c,[0,'carta:'+c.hands[0][0]],[1,'mazo']).score,[1,0],'ya se tiró una carta');
  A.deepEqual(run(mk(F0,N,'o3'),[0,'mazo']).score,[3,1],'con flor no hay envido');s=mk(...H);s.score=[0,39];s=run(s,[0,'mazo']);A.equal(s.phase,'over');A.deepEqual(s.score,[0,40])});
test('si el rival se va antes de que hable quien tiene flor, la flor se canta igual',()=>{let s=run(mk(N,F0,'o3'),[0,'mazo']);A.deepEqual(s.score,[0,4]);A.equal(s.phase,'end');A.ok(s.flor.sung[1]);A.deepEqual(s.ev.filter(e=>e.k==='pts').map(e=>[e.n,e.why]),[[3,'flor'],[1,'mano']]);A.equal(s.st[1].fl,1);
  A.deepEqual(run(mk(N,F0,'o3',{flor:false}),[0,'mazo']).score,[0,2],'sin flor, lo de siempre');s=mk(N,F0,'o3');s.score=[0,38];s=run(s,[0,'mazo']);A.equal(s.phase,'over');A.deepEqual(s.score,[0,40]);
  // con miles de partidas al azar, de a dos y de a cuatro: ninguna flor queda sin cantar, tampoco cuando alguien se va
  for(const n of[2,4])for(let g=0;g<1500;g++){let s=E.newMatch({target:30,flor:true,n});for(let k=0;k<2000&&s.phase!=='over';k++){if(s.phase==='end'){for(let p=0;p<n;p++)A.equal(s.flor.sung[p],E.hasFlor(s.hands[p],s.muestra),'quedó una flor sin cantar');s=E.deal(s);continue}const p=[...Array(n).keys()].filter(p=>E.legal(s,p).length).at(-1),l=E.legal(s,p);s=E.apply(s,p,l[Math.floor(Math.random()*l.length)])}}});
test('mazo respondiendo envido: paga el no querido y la mano',()=>{A.deepEqual(run(mk(...H),[0,'envido'],[1,'mazo']).score,[2,0])});
test('el mano alterna',()=>{let s=mk(...H);A.equal(s.mano,0);s=E.deal(s);A.equal(s.mano,1);A.equal(s.turn,1)});
test('gana quien llega primero: el envido se cobra antes que la mano',()=>{const s=run(mk(...H,{score:[38,39]}),[0,'truco'],[1,'envido'],[0,'quiero']);A.equal(s.winner,0);A.equal(s.score[1],39)});
test('15.000 partidas al azar respetan los invariantes',()=>{
  let hands=0,flor=0,acts={},pr={},lies=0;const R=n=>Math.floor(Math.random()*n);
  for(let g=0;g<60000/ (process.env.FAST?20:4);g++){let s=E.newMatch({target:[20,30,40][g%3],flor:g%5!==0,n:g%2?4:2});let n=0;
    while(s.phase!=='over'){A.ok(++n<5000);
      if(s.phase==='end'){hands++;s=E.deal(s);continue}
      const p=E.word(s);for(let q=0;q<s.n;q++)if(E.team(q)!==E.team(p))A.deepEqual(E.legal(s,q),[]);let l=E.legal(s,p);A.ok(l.length);
      for(let q=0;q<s.n;q++){const txt=JSON.stringify(E.view(s,q));for(let z=0;z<s.n;z++)if(z!==q&&!(s.n===4&&(z+2)%4===q))for(const c of E.inHand(s,z))A.ok(!txt.includes('"'+c+'"'),'fuga de cartas');}
      if(R(4)&&l.length>3)l=l.filter(x=>x!=='mazo'&&x!=='falta'&&x!=='cfr');
      const a=l[R(l.length)],b=[...s.score];acts[a.split(':')[0]]=(acts[a.split(':')[0]]||0)+1;if(a==='flor')flor++;
      s=E.apply(s,p,a);A.ok(s.score[0]>=b[0]&&s.score[1]>=b[1]&&Math.max(...s.score)<=s.cfg.target);
      if(s.phase!=='over')A.equal(E.view(s,0).sum,null);else{A.equal(s.score[s.winner],s.cfg.target);const w=E.view(s,0).sum;for(const x of w.premios){A.ok(x.length>=1&&x.length<=2);for(const y of x)pr[y.t]=(pr[y.t]||0)+1}if(w.lie)lies++;}}}
  console.log({hands,flor,acts,pr,lies});});
test('reparto uniforme (chi cuadrado)',()=>{const N=200000,cnt={};let man=0;for(let i=0;i<N;i++){const d=E.shuffled();for(let j=0;j<7;j++)cnt[d[j]+j]=(cnt[d[j]+j]||0)+1}
  const ex=N/40;const x=Object.values(cnt).reduce((t,c)=>t+(c-ex)**2/ex,0);console.log('chi2',x.toFixed(0),'esperado ~273');A.equal(Object.keys(cnt).length,280);A.ok(x>180&&x<380);});

test('tiempo: dos advertencias y a la tercera gana el otro',()=>{let s=mk(...H);A.equal(E.timeOut(s,1),null);s=E.timeOut(s,0);s=E.timeOut(s,0);A.deepEqual(s.warn,[2,0]);A.equal(s.phase,'play');A.ok(E.legal(s,0).length>3);
  s=E.timeOut(s,0);A.equal(s.phase,'over');A.equal(s.winner,1);A.equal(E.view(s,0).sum.premios[0][0].t,'Se durmió');});
test('mejor mentira: guarda la que funcionó con peores cartas',()=>{let s=run(mk(['c4','b5','e6'],['e1','o2','c7'],'o3'),[0,'truco'],[1,'noquiero']);A.equal(s.lie.p,0);A.equal(s.lie.k,'truco');A.equal(s.st[0].trM,1);
  s=run(mk(['e1','o2','c7'],['c4','b5','e6'],'o3'),[0,'truco'],[1,'noquiero']);A.equal(s.lie,null);A.equal(s.st[0].trM,0);
  s=run(mk(['c4','b5','e6'],['e7','e6','c7'],'o3'),[0,'real'],[1,'noquiero']);A.deepEqual(s.lie.pts,[6,33]);});

const mk4=(hs,m,o={})=>{let s=cero(E.newMatch({target:40,flor:o.flor!==false,n:4}));s.mano=3;s.score=[0,0];const d=[];for(let k=0;k<3;k++)for(let p=0;p<4;p++)d.push(hs[p][k]);s=E.deal(s,[...d,m]);if(o.score)s.score=o.score;return s};
test('2v2: turnos, equipo que gana la baza y salida',()=>{let s=mk4([['c4','c5','b6'],['e4','b7','c6'],['e1','b2','c12'],['b4','o6','e5']],'o3');A.equal(s.turn,0);
  s=run(s,[0,'carta:c4'],[1,'carta:e4'],[2,'carta:e1'],[3,'carta:b4']);A.equal(s.tricks[0].win,0);A.equal(s.tricks[0].top,2);A.equal(s.turn,2);
  s=run(s,[2,'carta:b2'],[3,'carta:o6'],[0,'carta:c5'],[1,'carta:b7']);A.equal(s.phase,'end');A.deepEqual(s.score,[1,0]);});
test('2v2: parda entre equipos y entre compañeros',()=>{let s=mk4([['c3','c5','b6'],['e3','b7','c6'],['e4','b2','c12'],['b4','o6','e5']],'o7');s=run(s,[0,'carta:c3'],[1,'carta:e3'],[2,'carta:e4'],[3,'carta:b4']);A.equal(s.tricks[0].win,'x');A.equal(s.turn,0);
  s=mk4([['c3','c5','b6'],['e4','b7','c6'],['e3','b2','c12'],['b4','o6','e5']],'o7');s=run(s,[0,'carta:c3'],[1,'carta:e4'],[2,'carta:e3'],[3,'carta:b4']);A.equal(s.tricks[0].win,0);A.equal(s.turn,0);});
test('2v2: envido cuenta el mejor del equipo y contesta cualquiera de los dos',()=>{let s=mk4([['c4','c5','b6'],['e4','b7','c12'],['c7','c6','e2'],['b4','b3','e5']],'o3');s=run(s,[0,'envido']);A.ok(E.legal(s,1).includes('quiero')&&E.legal(s,3).includes('quiero')&&!E.legal(s,2).length);
  s=run(s,[3,'quiero']);A.deepEqual(s.score,[2,0]);A.equal(E.word(s),0);});
test('2v2: quien quiso el truco puede subir, del mismo equipo',()=>{let s=mk4([['c4','c5','b6'],['e4','b7','c12'],['c7','b1','e2'],['b4','o6','e5']],'o3');s=run(s,[0,'truco'],[1,'quiero'],[0,'carta:c4']);A.ok(E.legal(s,1).includes('retruco'));s=run(s,[1,'carta:e4']);A.ok(!E.legal(s,2).includes('retruco'));s=run(s,[2,'carta:c7']);A.ok(E.legal(s,3).includes('retruco'));});
test('2v2: flor del compañero anula el envido y suma 3 por cada una',()=>{const f=['c7','c6','c5'];let s=mk4([['e4','c4','b6'],['b7','e12','c12'],f,['b4','o6','e5']],'o3');s=run(s,[0,'envido']);A.deepEqual(s.score,[3,0]);A.equal(E.word(s),0);A.ok(!E.legal(s,0).includes('envido'));
  s=mk4([['e4','e5','e6'],['b7','e12','c12'],f,['b4','o6','b5']],'o3');A.deepEqual(s.score,[6,0]);
  s=mk4([['e4','e5','e6'],['b7','e12','c12'],f,['b4','b6','b5']],'o3');A.equal(E.word(s),3);s=run(s,[3,'flor']);A.ok([0,2].includes(E.word(s)));s=run(s,[E.word(s),'flor']);A.deepEqual(s.score,[0,0]);A.ok(s.flor.fin);});
test('quien mira no ve cartas en mano',()=>{for(let i=0;i<200;i++){let s=E.deal(E.newMatch({target:20,flor:true,n:i%2?4:2}));if(s.phase!=='play')continue;const x=JSON.stringify(E.mirar(s));for(let q=0;q<s.n;q++)for(const c of E.inHand(s,q))A.ok(!x.includes('"'+c+'"'))}});
test('2v2: la pregunta va a la persona y no al bot',()=>{let s=mk4([['c4','c5','b6'],['e4','b7','c12'],['c7','b1','e2'],['b4','o6','e5']],'o3');s.bots=[false,true,true,false];s=run(s,[0,'truco']);A.equal(E.word(s),3);});

test('tantos: en orden, sin descubrirse de más, y gana quien corresponde',()=>{let dos=0;for(let i=0;i<6000;i++){let s=E.newMatch({target:40,flor:false,n:i%3?4:2});s=E.deal(s);const pts=s.hands.map(h=>E.envidoPts(h,s.muestra)),n=s.n,l=p=>(p-s.mano+n)%n;const c=E.word(s);s=E.apply(s,c,'envido');s=E.apply(s,E.word(s),'quiero');
  const ev=s.ev.filter(e=>e.k==='tanto'),num=ev.filter(e=>e.n!==null);A.equal(num[0].p,s.mano);for(let k=1;k<num.length;k++){const a=num[k-1],b=num[k];A.notEqual(E.team(a.p),E.team(b.p));A.ok(b.n>a.n||b.n===a.n&&l(b.p)<l(a.p))}
  const mejor=Array.from({length:n},(_,p)=>p).sort((a,b)=>pts[b]-pts[a]||l(a)-l(b))[0];A.equal(s.env.res.win,E.team(mejor));A.deepEqual(s.env.res.show,[num.at(-1).p]);A.equal(ev.at(-1).n,null);A.notEqual(E.team(ev.at(-1).p),s.env.res.win);if(num.length>2)dos++}A.ok(dos>50)});
test('la flor sale al instante y mata el envido, la tenga quien la tenga',()=>{const F=['c7','c6','c5'],N=[['e4','c4','b6'],['b7','e12','c12'],['e1','o4','b5'],['b4','o6','e5']];for(let q=1;q<4;q++)for(const x of['envido','real','falta','truco']){const h=N.map((z,i)=>i===q?F:z),s=run(mk4(h,'o3'),[0,x]);A.equal(s.ev.filter(e=>e.k==='flor').length,1,x+q);A.equal(s.score[q%2],3);for(let p=0;p<4;p++)A.ok(!E.legal(s,p).includes('envido'));if(x==='truco')A.equal(s.truco.pend,2);else A.equal(E.word(s),0)}});
test('el envido está primero: se contesta al truco con envido y después vuelve el truco',()=>{const N=[['e4','c4','b6'],['b7','e12','c12'],['e1','o4','b5'],['b4','o6','e5']];let s=run(mk4(N,'o3'),[0,'truco']);for(const p of[1,3])A.ok(E.legal(s,p).includes('envido'));s=run(s,[3,'envido'],[2,'noquiero']);A.deepEqual(s.score,[0,1]);A.equal(s.truco.pend,2);A.ok(!E.legal(s,1).includes('envido')&&E.legal(s,1).includes('quiero'));s=run(s,[1,'quiero']);A.equal(E.word(s),0);A.equal(s.truco.val,2)});

const R=x=>Math.floor(Math.random()*x);
const M=[['e4','c4','b6'],['b7','e12','c12'],['e1','o4','b5'],['b4','o6','e5']];
test('irse al mazo: si no es el pie se va solo y el compañero sigue; si es el pie, los dos',()=>{let s=run(mk4(M,'o3'),[0,'mazo']);A.equal(s.phase,'play');A.deepEqual(s.fuera,[true,false,false,false]);A.equal(s.turn,1);A.equal(s.tricks[0].lead,1);A.deepEqual(E.legal(s,0),[]);A.equal(E.view(s,0).hand.length,0);A.equal(E.view(s,1).cnt[0],0);
  s=run(s,[1,'carta:b7'],[2,'carta:e1'],[3,'carta:b4']);A.equal(s.tricks[0].win,0);A.equal(s.tricks[0].top,2);A.equal(s.turn,2);A.equal(s.tricks[0].cards[0],null);
  s=run(s,[2,'truco'],[3,'quiero']);A.equal(E.word(s),2);const f=run(s,[2,'mazo']);A.equal(f.phase,'end');A.deepEqual(f.score,[0,2]);
  s=run(mk4(M,'o3'),[0,'carta:e4'],[1,'carta:b7'],[2,'mazo']);A.equal(s.phase,'end');A.deepEqual(s.score,[0,1]);});
test('mazo contestando: el compañero contesta por él, y no cuenta para el envido',()=>{let s=run(mk4(M,'o3'),[0,'envido'],[1,'mazo']);A.equal(s.phase,'play');A.ok(s.env.pend);A.equal(E.word(s),3);A.deepEqual(E.legal(s,1),[]);s=run(s,[3,'quiero']);A.ok(!s.ev.some(e=>e.k==='tanto'&&e.p===1));
  s=run(mk4(M,'o3'),[0,'truco'],[1,'mazo'],[3,'noquiero']);A.equal(s.phase,'end');A.deepEqual(s.score,[1,0]);
  s=run(mk4(M,'o3'),[0,'carta:e4'],[1,'carta:b7'],[2,'carta:e1'],[3,'carta:b4']);const g=s.turn;A.equal(g,2);s=run(s,[2,'carta:o4'],[3,'carta:o6'],[0,'mazo']);A.equal(s.turn,1);});
const fin4=(o={})=>{let s=mk4(M,'o3',o);s=run(s,[0,'carta:e4'],[1,'mazo'],[2,'carta:e1'],[3,'mazo']);A.equal(s.phase,'end');return s};
const perros=(hs,m,o={})=>{let s=fin4(o);s.score=o.score||[10,30];s=run(s,[0,'perros']);A.deepEqual(E.legal(s,2),[]);const d=[];s.mano=3;for(let k=0;k<3;k++)for(let p=0;p<4;p++)d.push(hs[p][k]);return E.deal(s,[...d,m])};
test('perros: quién y cuándo',()=>{const q=(a,b,modo)=>{const s=fin4();s.score=[a,b];if(modo)s.cfg.perros=modo;return[0,1,2,3].filter(p=>E.legal(s,p).includes('perros')).join('')};
  A.equal(q(10,30),'02');A.equal(q(19,20),'02');A.equal(q(10,19),'');A.equal(q(20,20),'');A.equal(q(30,10),'13');A.equal(q(25,30),'02');
  A.equal(q(3,1,'siempre'),'0123');A.equal(q(0,0,'siempre'),'0123');A.equal(q(10,30,'no'),'');
  let s=fin4();s.cfg.perros='siempre';s.score=[10,30];s=run(s,[1,'perros']);A.deepEqual(E.legal(s,3),[]);A.deepEqual(E.legal(s,0),['perros']);s=run(s,[2,'perros']);A.equal(s.pn,2);A.deepEqual(E.legal(s,1),[]);
  s=fin4();s.cfg.perros='siempre';s.score=[5,5];const m=(s.mano+1)%4,o=(m+1)%4;A.deepEqual(E.legal(run(s,[o,'perros']),m),['perros']);A.deepEqual(E.legal(run(s,[m,'perros']),o),[]);});
test('perros sin flor: se contesta todo junto y a ciegas',()=>{const s=perros(M,'o3');A.equal(E.word(s),1);for(const p of[0,2]){const v=E.view(s,p);A.ok(v.ciego&&v.hand.every(c=>c===null)&&v.mate.every(c=>c===null)&&!v.all.length&&v.pts===null);A.ok(!M[p].some(c=>JSON.stringify(v).includes('"'+c+'"')));A.deepEqual(E.legal(s,p),[])}
  A.deepEqual(E.view(s,1).ask,{k:'perros',flor:false,yes:10,no:1,mias:0});A.deepEqual(E.legal(s,1),['pqq','pqp','ppq','ppp']);A.deepEqual(E.legal(s,3),['pqq','pqp','ppq','ppp']);
  let a=run(s,[1,'ppp']);A.equal(a.phase,'end');A.deepEqual(a.score,[12,30]);
  a=run(s,[3,'ppq']);A.equal(a.phase,'play');A.deepEqual(a.score,[11,30]);A.equal(a.truco.val,2);A.equal(a.truco.pend,null);A.ok(!E.view(a,0).ciego&&E.view(a,0).hand.length===3);A.equal(E.word(a),0);A.ok(!E.legal(a,0).includes('retruco'));A.ok(!E.legal(a,0).includes('envido'));a=run(a,[0,'carta:'+M[0][0]]);A.ok(E.legal(a,1).includes('retruco')&&!E.legal(a,1).includes('envido'));
  a=run(s,[1,'pqp']);const k=a.ev.map(e=>e.k);A.ok(k.indexOf('apunto')<k.indexOf('tanto')&&k.indexOf('tanto')<k.lastIndexOf('pts'));const g=a.ev.filter(e=>e.k==='pts').map(e=>e.why);A.ok(a.phase==='over'?g.length===1:g.join()==='envido,mano');});
test('perros con flor',()=>{const f=['c7','c6','c5'],f2=['e7','e6','e5'],N=['b7','e12','c12'],Z=['b4','o6','c1'],Y=['e1','o4','b5'];
  let s=perros([['b1','e4','c4'],f,Y,Z],'o3');A.ok(E.view(s,1).ask.flor);A.equal(E.view(s,1).ask.mias,3);for(const a of['pqq','ppq']){const z=run(s,[1,a]);A.deepEqual(z.score,[10,33]);A.equal(z.truco.val,2)}for(const a of['pqp','ppp'])A.deepEqual(run(s,[1,a]).score,[11,33]);
  s=perros([f,N,Y,Z],'o3');A.ok(!E.view(s,1).ask.flor);A.deepEqual(run(s,[3,'pqq']).score,[13,30]);A.deepEqual(run(s,[3,'ppp']).score,[14,30]);
  s=perros([f,f2,Y,Z],'o3');A.deepEqual(run(s,[1,'ppp']).score,[14,30]);A.deepEqual(run(s,[1,'ppq']).score,[13,30]);s=run(s,[1,'pqp']);A.equal(s.phase,'over');A.equal(Math.max(...s.score),40);});
test('la falta no vale menos que lo ya querido',()=>{const s=mk(['b1','e4','c12'],['b7','e12','c5'],'o3');s.score=[38,38];const a=run(s,[0,'envido'],[1,'real'],[0,'falta']);A.deepEqual(E.envStake(a),[5,5]);});
test('azar con todo lo nuevo: siempre termina y los puntos cierran',()=>{let c={};for(let i=0;i<2500;i++){let s=E.newMatch({target:[20,30,40][i%3],flor:i%4>0,n:i%2?4:2,perros:i%3?'siempre':'atras'}),n=0;while(s.phase!=='over'){A.ok(++n<6000);if(s.phase==='end'){const p=R(s.n);if(R(6)===0&&E.legal(s,p).length){s=E.apply(s,p,'perros');c.perros=(c.perros||0)+1}s=E.deal(s);continue}const w=E.word(s);A.ok(w!==null&&!s.fuera[w]);const m=E.team(w),op=[...Array(s.n).keys()].filter(q=>E.team(q)===m&&E.legal(s,q).length),p=op[R(op.length)];let l=E.legal(s,p);if(R(9))l=l.filter(x=>x!=='mazo');const a=l[R(l.length)];const z=E.apply(s,p,a);A.ok(z,a);if(a==='mazo'&&z.phase==='play')c.solo=(c.solo||0)+1;if(a==='flor'&&z.flor.fin)c.mia=(c.mia||0)+1;A.ok(z.score[0]>=s.score[0]&&z.score[1]>=s.score[1]&&Math.max(...z.score)<=z.cfg.target);for(const t of z.tricks)if(t.win!==null)A.ok(t.cards.every((x,q)=>x||z.fuera[q]));s=z}A.equal(Math.max(...s.score),s.cfg.target)}console.log(c);A.ok(c.perros>100&&c.solo>100&&c.mia>20)});
test('perros: quedan tirados y el que los echó dice si siguen o los levanta',()=>{
  const fin=(a,b,modo)=>{let s=fin4();s.score=[a,b];if(modo)s.cfg.perros=modo;s=run(s,[0,'perros']);const d=[];s.mano=3;for(let k=0;k<3;k++)for(let p=0;p<4;p++)d.push(M[p][k]);d.push('o3');s=E.deal(s,d);return run(s,[1,'ppp'])};
  let s=fin(10,30);A.equal(s.phase,'end');A.equal(E.sigue(s),0);A.deepEqual(E.legal(s,0),['perros','levantar']);A.deepEqual(E.legal(s,2),['perros']);A.deepEqual(E.legal(s,1),[]);
  A.deepEqual(E.view(s,0).legal,['perros']);A.equal(E.view(s,0).pq,0);A.equal(E.view(s,1).pq,0);A.equal(E.apply(s,2,'levantar'),null);A.equal(E.apply(s,1,'levantar'),null);
  const si=run(s,[0,'perros']);A.equal(E.sigue(si),null);A.equal(E.deal(si).per.by,0);
  const no=run(s,[0,'levantar']);A.equal(E.sigue(no),null);A.equal(E.view(no,0).baja,true);A.equal(E.apply(no,0,'levantar'),null);A.equal(E.deal(no).per,null);A.equal(E.deal(no).baja,false);
  A.equal(E.deal(s).per,null);A.equal(E.sigue(E.deal(s)),null);
  s=structuredClone(s);s.score=[31,30];A.equal(E.sigue(s),null);s.score=[10,15];A.equal(E.sigue(s),null);s.cfg.perros='siempre';A.equal(E.sigue(s),0);delete s.baja;A.equal(E.sigue(s),0)});
test('mentiras: la carta que ya puso en la mesa cuenta como que tenía con qué',()=>{
  // Tira el 2 de la muestra, el otro no la mata todavía y grita: no es mentira aunque en la mano le queden dos negras.
  let s=mk(['o2','b10','c10'],['e4','b5','c6'],'o3');s=run(s,[0,'carta:o2']);const p=E.word(s);A.equal(p,1);const t=run(s,[1,'truco']);A.equal(t.st[1].trM,1,'el 1 sí mintió');
  let u=mk(['e4','b5','c6'],['o2','b10','c10'],'o3');u=run(u,[0,'truco'],[1,'quiero']);A.equal(u.st[0].trM,1);
  // Más vivo que el hambre: el que se fue ya había puesto la mejor en la mesa.
  let v=mk(['o2','b10','c10'],['e4','b5','c6'],'o3');v=run(v,[0,'carta:o2'],[1,'truco'],[0,'noquiero']);A.equal(v.st[1].viv,1,'corrió al que tenía el 2');});
test('mesas del bar: quedan en el historial y no suman luces',async()=>{const L=await import('../src/limpio.js'),T=await import('../src/top.js');const e={i:'abcdefghjkmn.1',t:Date.parse('2026-12-30T15:00:00-03:00'),o:'1g',g:1,a:40,b:20,r:[['abcdefgh','Gero','zorro']],st:[5,1,1,30,0,2,0,3,9],pm:['Florista']},x={t:1,g:1,pr:1,viv:2};
  const h=L.historial({m:[{...e,bar:1},{...e,i:'abcdefghjkmn.2',bar:7}],lie:null});A.equal(h.m[0].bar,1);A.equal(h.m[1].bar,undefined);A.equal(T.luces({...x,aj:T.nada(x)}),0);A.equal(T.luces(x),19);
  const o=L.sala(JSON.stringify({modo:'1g',seats:[{s:0}],bar:1}));A.equal(o.bar,1);A.equal(L.opciones({modo:'1g',bar:1}).bar,undefined,'el celular no lo puede poner ni sacar');});
