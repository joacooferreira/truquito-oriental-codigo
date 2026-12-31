// Quien armó la mesa se va antes de empezar: se borra y a los demás les avisa. Empezada, o si lo pide otro, no.
import A from 'node:assert/strict'; import { levanta, crea, entra, hasta, juega, secreto, espera } from './mesa-base.mjs';
const baja = await levanta(); let mal = 0; try {
  const arma = async () => { const yo = secreto(), sala = await crea(yo, { modo: '1g' }), h = entra(sala, yo, { n: 'A' }); await hasta(() => h.G && h.s === 0, 'h'); const g = entra(sala, undefined, { n: 'B' }); await hasta(() => g.s === 1 && g.G, 'g'); await espera(200); return { h, g, sala, yo }; };
  { const { h, g, sala, yo } = await arma(); g.manda({ t: 'cerrar' }); await espera(400); A.equal(h.fin, null, 'otro no puede'); h.manda({ t: 'cerrar' }); await hasta(() => g.fin === 4000, 'le avisa'); const x = entra(sala, yo); await hasta(() => x.fin === 4004, 'ya no existe'); }
  { const { h, g } = await arma(); h.listo(); g.listo(); await espera(300); h.manda({ t: 'empezar' }); await hasta(() => h.v && g.v, 'empieza'); h.manda({ t: 'cerrar' }); await espera(500); A.equal(g.fin, null, 'empezada no se borra'); }
  console.log('cierra: OK');
} catch (e) { mal = 1; console.error(e); } baja(); process.exit(mal);
