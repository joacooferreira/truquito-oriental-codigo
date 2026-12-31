// Buscar partida: junta de a dos a los que están esperando y les arma la mesa. También cuenta cuánta gente hay.
// La espera vive en las conexiones. La cuenta de gente está en la memoria, con una copia en disco (una sola fila, cada 8 segundos como mucho): a los 10 segundos sin pedidos el servidor se duerme y se olvida de todo. En el disco no va la red de nadie.
import { esSecreto } from './mesa.js';
import { id } from '../../src/limpio.js';
import { deRed } from './red.js';
const VIVE = 170e3, POR_RED = 60, EN_COLA = 20, esPestana = x => typeof x === 'string' && /^[a-z0-9]{10}$/.test(x);
export class Cola {
  constructor(ctx, arma) { this.ctx = ctx; this.arma = arma; this.gente = new Map(); this.ult = new Map(); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS gente(k INTEGER PRIMARY KEY, j TEXT)'); try { for (const [x, t, e] of JSON.parse(this.sql.exec('SELECT j FROM gente').toArray()[0]?.j || '[]')) this.gente.set(x, { t, e, red: '' }); } catch { /* se rearma sola */ } this.guardo = 0; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('eco', 'eco')); }
  datos = w => w.deserializeAttachment() || {};
  // Los que esperan, del que hace más al que hace menos. A quien no late hace más de 75 segundos se lo da por ido.
  esperan() { const ya = Date.now(); return this.ctx.getWebSockets().filter(w => { const a = this.datos(w); if (w.readyState !== 1 || !a.yo || a.ya) return false; const l = this.ctx.getWebSocketAutoResponseTimestamp(w); if (ya - Math.max(a.t, l ? l.getTime() : 0) > 75e3) { this.cierra(w, 4007); return false; } return true; }).sort((a, b) => this.datos(a).t - this.datos(b).t); }
  // Hasta 20 a la vez desde la misma red: alcanza para una facultad o un trabajo, y uno solo no llena la cola. De la red queda una huella corta, y solo mientras dura la conexión.
  async entra(ip) { const red = await deRed(ip), l = this.ctx.getWebSockets(), van = l.filter(w => w.readyState === 1).map(w => String(this.datos(w).red || '').split('.')), n = red ? Math.max(...red.split('.').map((h, i) => van.filter(x => x[i] === h).length / (i ? 3 : 1))) : 0; // a la red más grande se le deja el triple
    const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); b.serializeAttachment({ cola: 1, red, llena: l.length >= 400 || n >= EN_COLA }); return new Response(null, { status: 101, webSocket: a }); }
  cierra(w, c = 1000) { w.serializeAttachment({ cola: 1, ya: 1 }); try { w.close(c); } catch { /* ya se iba */ } }
  di(w, o) { try { w.send(JSON.stringify(o)); } catch { /* se estaba yendo */ } }
  async mensaje(w, t) {
    const a = this.datos(w); if (a.ya || a.yo) return; if (a.llena) { this.di(w, { t: 'tope' }); return this.cierra(w); }
    let x = null; try { x = typeof t === 'string' && t.length <= 200 && JSON.parse(t); } catch { /* roto */ } if (!x || x.t !== 'busco' || !esSecreto(x.yo)) return this.cierra(w, 4005);
    const i = id(x.i) || '', l = this.esperan(); for (const z of l) if (this.datos(z).yo === x.yo) this.cierra(z, 4001); // la misma persona en otra pestaña: vale la última
    const otro = l.find(z => { const b = this.datos(z); return !b.ya && b.yo !== x.yo && !(i && b.i === i); });
    if (!otro) { w.serializeAttachment({ cola: 1, red: a.red, yo: x.yo, i, t: Date.now() }); return this.di(w, { t: 'espera' }); }
    const b = this.datos(otro); for (const z of [w, otro]) z.serializeAttachment({ cola: 1, ya: 1 }); let s = null; try { s = await this.arma(b.yo, a.red || b.red); } catch (e) { console.error('cola', String(e)); }
    for (const z of [otro, w]) { this.di(z, s ? { t: 'mesa', s } : { t: 'tope' }); this.cierra(z); }
  }
  // Cuántos hay: cada página avisa que está, más o menos una vez por minuto mientras se la mira. Solo un número al azar por pestaña, sin nombre ni nada.
  cuenta(x, e, red) {
    const ya = Date.now(); for (const [k, v] of this.gente) if (ya - v.t > VIVE) this.gente.delete(k);
    if (esPestana(x)) { let n = 0; if (!this.gente.has(x)) for (const v of this.gente.values()) if (v.red === red) n++; if (n < POR_RED && this.gente.size < 5000) this.gente.set(x, { t: ya, e: e === 'j' ? 'j' : 'm', red }); }
    this.anota(); let j = 0; for (const v of this.gente.values()) if (v.e === 'j') j++; return { n: this.gente.size, j, b: this.esperan().length };
  }
  seVa(x) { if (this.gente.delete(x)) this.anota(1); }
  anota(ya) { if (!ya && Date.now() - this.guardo < 8000) return; this.guardo = Date.now(); this.sql.exec('INSERT OR REPLACE INTO gente VALUES(0, ?)', JSON.stringify([...this.gente].map(([x, v]) => [x, v.t, v.e]))); }
}
