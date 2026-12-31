// Las reglas de la base dejan una sola cosa de cada tipo por sesión (mesa de respaldo, código corto, pase de Google): lo anota cupo/uid.
// Para reservar otra, en el mismo paso se borra la anterior. Así nadie puede llenar la base. Devuelve si había una anterior anotada.
const VIEJA = { r: ['rooms/', '/host'], s: ['salas/', '/u'], p: ['pase/', '/t'] };
export async function reserva(d, q, cual, datos) {
  let x; try { x = await d.get(`cupo/${d.uid}/${q}`); } catch { await d.update('', datos); return false; } // la base todavía tiene las reglas de antes
  const m = { ...datos, [`cupo/${d.uid}/${q}`]: cual }, [a, b] = VIEJA[q];
  // El pase solo lo puede leer su dueño: si se deja leer, es de uno.
  if (x && x !== cual) { const y = await d.get(a + x + b).then(v => (q === 'p' ? d.uid : v), () => null); if (y === d.uid) Object.assign(m, q === 'p' ? { [`pase/${x}/t`]: null, [`pase/${x}/u`]: null } : { [a + x]: null }); }
  await d.update('', m); return !!x;
}
// Escribe en el primer lugar libre desde n. Los lugares tienen número, y no un nombre cualquiera, para que las reglas les puedan poner un tope.
export async function enLugar(d, donde, n, paso, cifras, v) {
  const max = 10 ** cifras; for (let i = 0; ; i++) try { const k = (n + i * paso) % max; await d.set(`${donde}/${String(k).padStart(cifras, '0')}`, v); return k; } catch (e) { if (i > 7) throw e; }
}
