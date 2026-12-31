// Anota la cuenta dueña de cada jugador (dueno/i/c) justo después de publicar las reglas de la 4.8, así nadie con un código robado puede anotarse primero.
// arma: mira un respaldo de la base y devuelve qué hay que escribir, o por qué no se puede. falta: con un respaldo nuevo, quiénes quedaron sin anotar. pone: escribe todo en un solo envío, entero o nada.
// No imprime códigos ni ids: solo cantidades. Se usa a mano, desde el navegador, con el respaldo recién bajado.
export function arma(R) {
  const C = R?.cuentas, D = R?.dueno, mal = [], v = {}, vistos = {}; if (!C || !D) return { mal: ['el respaldo no tiene cuentas o dueños'], v: {}, n: 0 }; let ya = 0;
  for (const [u, x] of Object.entries(C)) {
    if (!/^[a-z0-9]{8}$/.test(x?.i || '') || !D[x.i]) { mal.push('una cuenta apunta a un jugador que no existe'); continue; } if (vistos[x.i]) mal.push('un jugador tiene dos cuentas'); vistos[x.i] = u;
    if (D[x.i].k !== x.k) mal.push('el código de una cuenta no es el de su jugador'); if (D[x.i].c === u) ya++; else if (D[x.i].c) mal.push('un jugador ya tiene anotada otra dueña'); else v[`dueno/${x.i}/c`] = u;
  }
  return { mal, v: mal.length ? {} : v, n: mal.length ? 0 : Object.keys(v).length, ya, cuentas: Object.keys(C).length, sinCuenta: Object.keys(D).length - Object.keys(vistos).length };
}
export const falta = R => { const a = arma(R); return { mal: a.mal, faltan: a.n, bien: a.ya }; };
export async function pone(base, pase, R) { const a = arma(R); if (a.mal.length || !a.n) return a; const r = await fetch(`${base}/.json?auth=${encodeURIComponent(pase)}&print=silent`, { method: 'PATCH', body: JSON.stringify(a.v) }); return { ...a, v: undefined, ok: r.ok, estado: r.status }; }
