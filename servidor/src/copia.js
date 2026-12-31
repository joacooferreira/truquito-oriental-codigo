// Respaldo de lo que guarda el servidor: luces certificadas, bares y avisos. El de Firebase no lo incluye.
// Lo baja solo el dueño del juego (DUENO es el uid de su cuenta de Firebase, no su jugador), entrando con esa cuenta: el pase lo revisa Firebase. Quien tenga su código de jugador puede ser ese jugador desde otra cuenta, pero el uid es otro.
// No sale la clave que firma los avisos ni las conexiones vivas. Para restaurar hace falta RESTAURA=si, que normalmente no está, y las tablas vacías: así nunca pisa lo que hay.
const HOJAS = { marcador: ['jug', 'partida', 'vieja', 'foto', 'casa', 'decasa'], bares: ['bar', 'gente', 'casa', 'pide', 'invita', 'fuera', 'charla'], avisos: ['aviso', 'solicitud', 'mandados', 'freno'] };
const hay = (sql, t) => sql.exec("SELECT 1 AS s FROM sqlite_master WHERE type = 'table' AND name = ?", t).toArray().length > 0;
export const saca = (sql, hoja) => Object.fromEntries((HOJAS[hoja] || []).filter(t => hay(sql, t)).map(t => [t, sql.exec(`SELECT * FROM ${t}`).toArray()]));
export function pon(ctx, hoja, x) {
  const sql = ctx.storage.sql, l = (HOJAS[hoja] || []).filter(t => Array.isArray(x?.[t])); for (const t of l) if (!hay(sql, t)) return 'falta la tabla ' + t; for (const t of l) if (sql.exec(`SELECT 1 AS s FROM ${t} LIMIT 1`).toArray().length) return 'no está vacía: ' + t;
  let n = 0; ctx.storage.transactionSync(() => { for (const t of l) { const cols = new Set(sql.exec(`SELECT name FROM pragma_table_info('${t}')`).toArray().map(c => c.name)); for (const r of x[t]) { const c = Object.keys(r).filter(k => cols.has(k)); sql.exec(`INSERT INTO ${t}(${c.join(', ')}) VALUES(${c.map(() => '?').join(', ')})`, ...c.map(k => r[k])); n++; } } }); return n;
}
export const hojas = Object.keys(HOJAS);
