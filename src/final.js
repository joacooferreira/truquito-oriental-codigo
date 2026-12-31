// Quién gana la mano si los dos jugaran sabiendo todas las cartas. Trabaja solo con la fuerza de cada carta: no sabe de nombres ni de asientos ajenos.
// Uno contra uno. a y b: fuerzas en la mano; am y bm: cuáles quedan (un bit por carta); ta y tb: lo que hay en la mesa (0, nada);
// w0 y w1: quién ganó las dos primeras bazas (0 no se jugó, 1 A, 2 B, 3 parda).
export function gana(a, am, b, bm, ta, tb, w0, w1, turnoA, manoA) {
  if (ta && tb) {
    const w = ta > tb ? 1 : tb > ta ? 2 : 3;
    if (!w0) w0 = w;
    else if (!w1) { if (w0 === 3) { if (w !== 3) return w === 1; } else if (w === 3 || w === w0) return w0 === 1; w1 = w; }
    else return w0 === 3 ? (w === 3 ? manoA : w === 1) : w === 3 ? w0 === 1 : w === 1;
    ta = tb = 0; turnoA = w === 3 ? manoA : w === 1;
  }
  if (turnoA) { for (let i = 0; i < 3; i++) if (am >> i & 1 && gana(a, am & ~(1 << i), b, bm, a[i], tb, w0, w1, false, manoA)) return true; return false; }
  for (let i = 0; i < 3; i++) if (bm >> i & 1 && !gana(a, am, b, bm & ~(1 << i), ta, b[i], w0, w1, true, manoA)) return false; return true;
}
// De a cuatro, por equipos (0 y 2 contra 1 y 3). R: fuerzas en cada mano; mesa: 0 falta tirar, -1 se fue al mazo; bazas: 0, 1 o 'x'. Con más de dos cartas por cabeza es muy lento.
export function gana4(R, mesa, bazas, sale, p, mano, yo) {
  let falta = false; for (let q = 0; q < 4; q++) if (!mesa[q]) falta = true;
  if (!falta) {
    let mx = -1, top = -1, parda = false; for (let k = 0; k < 4; k++) { const q = (sale + k) % 4; if (mesa[q] > mx) { mx = mesa[q]; top = q; parda = false; } else if (mesa[q] === mx && mx > 0 && q % 2 !== top % 2) parda = true; }
    const w = parda ? 'x' : top % 2, [a, b] = bazas;
    if (a !== undefined && b === undefined) { if (a === 'x') { if (w !== 'x') return w === yo; } else if (w === 'x' || w === a) return a === yo; }
    else if (b !== undefined) return (a === 'x' ? (w === 'x' ? mano % 2 : w) : w === 'x' ? a : w) === yo;
    let l = parda ? mano : top; while (mesa[l] === -1) l = (l + 1) % 4; return gana4(R, mesa.map(r => (r === -1 ? -1 : 0)), [...bazas, w], l, l, mano, yo);
  }
  while (mesa[p]) p = (p + 1) % 4; const mio = p % 2 === yo, h = R[p];
  for (let i = 0; i < h.length; i++) { if (h.indexOf(h[i]) < i) continue; const R2 = R.slice(), m2 = mesa.slice(); R2[p] = h.filter((_, j) => j !== i); m2[p] = h[i]; if (gana4(R2, m2, bazas, sale, (p + 1) % 4, mano, yo) === mio) return mio; }
  return !mio;
}
