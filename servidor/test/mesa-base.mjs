import WebSocket from 'ws'; import { spawn } from 'node:child_process'; import { randomBytes } from 'node:crypto';
export const P = +process.env.PUERTO || 8795, U = `http://127.0.0.1:${P}`, ORIGEN = 'http://localhost:8190', espera = ms => new Promise(r => setTimeout(r, ms)), secreto = () => randomBytes(24).toString('hex');
// Levanta la mesa del juego en el simulador local de Cloudflare. No necesita cuenta ni toca nada publicado.
export async function levanta(...mas) {
  const p = spawn('npx', ['wrangler', 'dev', '-c', 'wrangler.juego.jsonc', '--local', '--port', P, '--ip', '127.0.0.1', '--var', `ORIGENES:${ORIGEN} http://localhost:8183`, ...(mas.some(v => v.startsWith('BASE:')) ? mas : ['BASE:http://127.0.0.1:9', ...mas]).flatMap(v => ['--var', v]), '--persist-to', process.env.PERSISTE || `/tmp/wj-${P}-${Date.now()}`], { cwd: new URL('..', import.meta.url), env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, detached: true, stdio: process.env.VER ? 'inherit' : 'ignore' });
  for (let i = 0; i < 80; i++) { try { if ((await fetch(U + '/x', { headers: { Origin: ORIGEN } })).status === 404) return () => { try { process.kill(-p.pid); } catch { /* ya cerró */ } }; } catch { /* todavía no */ } await espera(500); } throw Error('no levantó');
}
export const pide = (yo, o = {}, vieja, origen = ORIGEN) => fetch(U + '/sala', { method: 'POST', headers: { Origin: origen }, body: JSON.stringify({ yo, o: { target: 20, time: 30, ...o }, vieja }) });
export const crea = async (yo, o, vieja) => (await (await pide(yo, o, vieja)).json()).sala;
export function entra(sala, yo = secreto(), x = {}) {
  const w = new WebSocket(`${U.replace('http', 'ws')}/mesa?s=${sala}`, { headers: { Origin: x.origen || ORIGEN } }), c = { w, yo, todo: [], v: null, G: null, s: null, no: 0, chat: [], fin: null, n: x.n || 'Prueba', manda: o => w.readyState === 1 && w.send(typeof o === 'string' ? o : JSON.stringify(o)) };
  c.listo = () => c.manda({ t: 'pj', y: { k: 'zorro', n: c.n, r: c.G.L.k, m: 'azul', c: 'verde', i: 'abcdefgh' } });
  w.on('message', d => { const t = d.toString(); c.todo.push(t); if (t === 'eco') return; const m = JSON.parse(t); if (m.t === 'soy') { c.s = m.s; c.echado = m.echado; if (m.s >= 0) c.manda({ t: 'pj', y: { k: 'zorro', n: c.n, r: 0, m: 'azul', c: 'verde' } }); } if (m.t === 'sala') c.G = m; if (m.t === 'no') c.no++; if (m.t === 'chat') c.chat.push(m); if (m.t === 'libre') c.libre = true; if (m.t === 'vista') { c.v = m.v; if (m.v) c.al?.(m.v); } });
  w.on('close', k => (c.fin = k)); w.on('error', e => (c.error = e.message)); w.on('open', () => !x.callado && c.manda({ t: 'hola', v: 1, yo, ...(x.mira ? { mira: true } : {}) })); return c;
}
export const hasta = async (f, q, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms; await espera(30)) if (f()) return; throw Error('no pasó: ' + q); };
export const juega = (c, prisa = 20) => { c.al = v => { const l = v.legal.filter(a => a !== 'mazo' && a !== 'perros'); if (l.length && c.hecho !== v.v) { c.hecho = v.v; const f = l.filter(a => ['falta', 'vale4', 'quiero', 'cfr'].includes(a)), q = f.length && Math.random() < .5 ? f : l; setTimeout(() => c.manda({ t: 'jugada', a: q[Math.random() * q.length | 0], v: v.v }), prisa); } }; if (c.v) c.al(c.v); };
