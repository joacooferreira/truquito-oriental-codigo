// Los topes de un día de los avisos aguantan que el servidor se duerma o se reinicie.
import test from 'node:test';import A from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {Avisos} from '../servidor/src/avisos.js';
const d=new DatabaseSync(':memory:'),sql={exec(q,...a){const s=d.prepare(q),r=/^SELECT|RETURNING/i.test(q)?s.all(...a):(s.run(...a),[]);return{toArray:()=>r,one:()=>r[0]}}};
const nuevo=()=>{const x=new Avisos(sql,{});x.quien={es:async()=>'aaaaaaaa',lee:async()=>null};x.mandados=0;x.manda=async()=>{x.mandados++;return 1};return x};
test('insistir después de cada siesta no manda otro',async()=>{let n=0;for(let k=0;k<5;k++){const x=nuevo();await x.pide('va',{t:'t',a:'bbbbbbbb',q:'amigo'},'1.1.1.1');n+=x.mandados}A.equal(n,1)});
test('hasta 20 personas por día, aunque se reinicie',async()=>{let n=0;for(let k=0;k<30;k++){const x=nuevo();await x.pide('va',{t:'t',a:'cccccc'+String.fromCharCode(97+(k/5|0))+'abcde'[k%5],q:'amigo'},'1.1.1.1');n+=x.mandados}A.equal(n,19)});
