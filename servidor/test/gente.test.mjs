// Cuánta gente hay: aunque el servidor se duerma entre un aviso y otro, se acuerda.
import A from 'node:assert/strict'; import { levanta, U, ORIGEN, espera } from './mesa-base.mjs';
const baja = await levanta(), g = async (x, e = 'm') => (await fetch(`${U}/gente?x=${x}&e=${e}`, { headers: { Origin: ORIGEN } })).json(); let mal = 0; try {
  await g('aaaaaaaaaa'); await espera(16000); const r = await g('bbbbbbbbbb', 'j'); console.log('después de dormir', r); A.deepEqual([r.n, r.j], [2, 1]);
  await espera(16000); await g('aaaaaaaaaa', 'chau'); await espera(14000); A.equal((await g('bbbbbbbbbb')).n, 1, 'el que se fue no vuelve'); console.log('gente: OK');
} catch (e) { mal = 1; console.error(String(e).slice(0, 200)); } baja(); process.exit(mal);
