// Cambiarse de lugar en 2 contra 2, antes de empezar. El 0 es de quien armó la mesa: el equipo de p es el de p % 2.
// Devuelve los lugares nuevos, o null si no se puede. Si justo ese lo tomó otro, se busca el otro lugar libre del mismo equipo. Donde estaba uno queda el bot.
export function mover(seats, s, p) {
  const q = seats.findIndex(x => x?.s === s), libre = i => i > 0 && seats[i]?.s === undefined; if (seats.length !== 4 || q < 1 || ![1, 2, 3].includes(p) || p === q) return null;
  const d = libre(p) ? p : p % 2 !== q % 2 && libre((p + 2) % 4) ? (p + 2) % 4 : 0; if (!d) return null; const l = [...seats]; [l[d], l[q]] = [l[q], l[d]]; return l;
}
