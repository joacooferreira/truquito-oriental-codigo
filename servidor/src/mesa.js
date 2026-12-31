// Una mesa del juego: una sala, un árbitro. Hace lo que antes hacía el celular del que armaba la sala: reparte, guarda las manos,
// corre el mismo motor y los mismos bots, lleva el reloj y le manda a cada uno solo su vista.
// Nada de setTimeout: lo que viene después queda anotado en D.T y suena por alarma. Así la mesa duerme mientras espera.
import { DurableObject } from 'cloudflare:workers';
import * as E from '../../src/engine.js';
import { decidir, consejo, quierePerros } from '../../src/bot.js';
import { hablar, frase, apuro } from '../../src/labia.js';
import { DUR, HABLA, CUPO, animo } from '../../src/ritmo.js';
import { PJS_ELEGIR } from '../../src/pjs.js';
import * as limpio from '../../src/limpio.js';
import { mover } from '../../src/lugares.js';
import { TOQUES } from '../../src/frases.js';
import { deja, menor } from '../../src/top.js';
const ESPERA = 12e4, HORA = 36e5, AUSENTE = 60e3, VERSION = 1; // de a cuatro y con reloj, a quien se le corta lo espera un minuto; después sigue un bot hasta que vuelva. Sin reloj (Libre) se lo espera siempre: nadie juega por él si los demás no lo piden
export const CIERRE = { cerrada: 4000, otro: 4001, fuera: 4003, noexiste: 4004, vieja: 4005, llena: 4006, latido: 4007, freno: 4008 };
export const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
// Topes de lo que escribe una mesa en un día (el plan gratis deja 100.000 filas entre todos). Lo que gasta una partida de verdad se mide en test/cupo.cjs.
const TOPE_PARTIDA = 2500, TOPE_MESA = 8000, dia = () => new Date().toISOString().slice(0, 10);
const uno = a => a[Math.random() * a.length | 0], OCULTO = /^[0-9a-f]{48}$/;
export const esSecreto = x => typeof x === 'string' && OCULTO.test(x);

export class Mesa extends DurableObject {
  constructor(c, env) {
    super(c, env); this.sql = c.storage.sql; this.D = null; this.mem = new Map(); this.habl = {}; this.cubos = new Map(); this.ult = '';
    // Mirar un código que no existe no escribe nada: así, probar códigos al azar no gasta la cuota.
    try { const r = this.sql.exec('SELECT v FROM mesa WHERE k = 0').toArray()[0]; if (r) this.D = JSON.parse(r.v); } catch { /* todavía no existe */ }
    c.setWebSocketAutoResponse(new WebSocketRequestResponsePair('eco', 'eco')); // el latido lo contesta la red, sin despertar la mesa
  }
  // D: s código · h dueño de cada lugar (huella de su secreto) · fuera huellas de los que sacaron · L sala · S partida · pj perfiles · sin desde cuándo falta cada uno
  //    lugar dónde estaba sentado cada uno · lim hasta cuándo se espera la jugada · resta lo que quedaba al pausar · T lo que viene después · X memoria del ritmo · t último movimiento
  // azar: la armó la cola de «Buscar partida» entre dos que no se conocen. Las opciones son fijas, arranca sola, en el chat van solo las frases armadas y el que se va, pierde.
  async crear(s, secreto, o, azar, red) {
    if (this.D) return false; this.sql.exec('CREATE TABLE IF NOT EXISTS mesa(k INTEGER PRIMARY KEY, v TEXT)'); this.sql.exec('CREATE TABLE IF NOT EXISTS chat(id INTEGER PRIMARY KEY, p INTEGER, t TEXT)');
    this.D = { s, h: [await huella(s + secreto), null, null, null], fuera: [], L: { ...limpio.opciones(azar ? { target: 30, time: 30, modo: '1g' } : o), k: 1, seats: [{ s: 0 }], ...(azar ? { azar: 1 } : {}) }, S: null, pj: {}, sin: {}, lugar: {}, lim: 0, resta: 0, T: [], X: { evBot: 0 }, t: Date.now(), nace: Date.now(), prox: 0, ...(red ? { red } : {}) };
    this.completar(); this.guarda(); return true;
  }
  // La armaron desde un bar: queda marcada y se ve en la espera. Desde la 4.8.2 suma luces como cualquier mesa con amigos, con el mismo tope por rival y por día. Solo puede pedirlo quien armó la mesa, antes de empezar y nunca en una de Buscar partida.
  async delBar(secreto, i) { const D = this.D; if (!D || D.L.azar || !((esSecreto(secreto) && (await huella(D.s + secreto)) === D.h[0]) || (i && D.ids?.[0] === i))) return false; if (D.L.bar) return true; if (D.S || this.D !== D) return false; D.L.bar = 1; D.L.k++; /* si ya había alguien listo, que lo vuelva a mirar */ this.cambia(); return true; }
  // Un balde por persona y por tipo de pedido: entran n de golpe y después uno cada ms. Está en la memoria, que no se vacía mientras sigan llegando mensajes.
  cabe(k, n, ms) { const ya = Date.now(); if (this.cubos.size > 500) this.cubos.clear(); const c = this.cubos.get(k) || { q: n, t: ya }; c.q = Math.min(n, c.q + (ya - c.t) / ms); c.t = ya; this.cubos.set(k, c); if (c.q < 1) return false; c.q--; return true; }
  // Lo que gastó hoy la mesa, y si ya no se pueden empezar más partidas (por ella, por su red o por el día).
  gasta(n) { const D = this.D, d = dia(); D.f = (D.f || 0) + n; if (D.hoy?.d !== d) D.hoy = { d, n: 0, p: 0 }; D.hoy.n += n; D.hoy.p += n; if (D.f >= 60) this.rinde(); }
  tope() { const h = this.D.hoy; return !!h && h.d === dia() && (h.n >= (+this.env.TOPE_MESA || TOPE_MESA) || !!h.alto); }
  async cerrar(secreto) { if (this.D && (await huella(this.D.s + secreto)) === this.D.h[0]) await this.borrar(); }
  async borrar() { if (this.D && !this.D.rindio) this.rinde(this.D.S || this.D.L.go ? 0 : this.D.vino ? .4 : 1); for (const w of this.ctx.getWebSockets()) this.corta(w, 'cerrada'); this.D = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  corta(w, por) { const a = w.deserializeAttachment(); w.serializeAttachment({ ...a, s: -1, ya: 1 }); try { w.close(CIERRE[por], por); } catch { /* ya estaba cerrada */ } }

  // ---------- Conexiones ----------
  async fetch() {
    const [a, b] = Object.values(new WebSocketPair()), dentro = this.ctx.getWebSockets().length; this.ctx.acceptWebSocket(b); b.serializeAttachment({ s: -1, llena: dentro >= 24 }); // si la sala no existe o está llena se le dice cuando saluda: cortar antes deja la conexión a medio cerrar
    return new Response(null, { status: 101, webSocket: a });
  }
  datos = w => w.deserializeAttachment() || { s: -1 };
  vivas = () => this.ctx.getWebSockets().filter(w => w.readyState === 1 && !this.datos(w).ya);
  esta = (s, menos) => this.vivas().some(w => w !== menos && this.datos(w).s === s);
  pres = () => [0, 1, 2, 3].map(s => this.esta(s));
  async webSocketMessage(w, t) {
    const D = this.D; if (!D) return this.corta(w, 'noexiste'); if (this.datos(w).ya) return; if (this.datos(w).llena) return this.corta(w, 'llena');
    // Freno: más de 60 mensajes en 5 segundos corta la conexión.
    if (D.hoy?.d === dia() && D.hoy.n > (+this.env.TOPE_MESA || TOPE_MESA) * 1.5) return this.borrar(); // en la espera o con el chat, tampoco se puede gastar sin fin
    const f = this.mem.get(w) || { n: 0, t: Date.now() }; if (Date.now() - f.t > 5000) Object.assign(f, { n: 0, t: Date.now() }); f.n++; this.mem.set(w, f); if (f.n > 60) return this.corta(w, 'freno');
    if (typeof t !== 'string' || t.length > (t.startsWith('{"t":"quien"') ? 5000 : 1000)) return; let x; try { x = JSON.parse(t); } catch { return; } if (!x || typeof x !== 'object') return;
    if (x.t === 'hola') return this.hola(w, x);
    const { s, h } = this.datos(w); if (s < 0) return; const S = D.S, p = this.asiento(s);
    if (x.t === 'dice' ? !this.cabe('d' + h, 8, 3000) : x.t === 'chat' ? !this.cabe('c' + h, 12, 2000) : false) return;
    if (!['jugada', 'dice', 'chat', 'emo'].includes(x.t) && !this.cabe('p' + h, 30, 2000)) return this.corta(w, 'freno'); // al volver a entrar se pone al día solo
    if (x.t === 'jugada') { const n = S && p >= 0 && x.v === S.v && typeof x.a === 'string' && x.a.length <= 12 && E.apply(S, p, x.a); if (n) { D.S = n; return this.sigue(); } return this.di(w, { t: 'no' }); }
    if (x.t === 'dice') return this.habla(p, x.s);
    if (x.t === 'quien') return this.identifica(w, s, x);
    if (x.t === 'pj') { const y = limpio.perfil(JSON.stringify(x.y ?? null)); if (!y) return; if (D.ids?.[s]) y.i = D.ids[s]; else delete y.i; /* sin probar quién es, no se muestra el perfil de nadie, tampoco en la espera */ D.pj[s] = y; if (!S) this.sentar(); this.cambia(); return this.arranca(); }
    if (x.t === 'emo') { if (Number.isInteger(x.n) && x.n >= 0 && x.n <= 4 && Date.now() - (f.emo || 0) > 1000) { f.emo = Date.now(); this.todos({ t: 'emo', s, n: x.n }); } return; }
    if (x.t === 'chat') { const c = limpio.texto(x.x, 200).trim(); if (!c || Date.now() - (f.chat || 0) < 250 || (D.L.azar && !TOQUES.includes(c))) return; f.chat = Date.now(); const id = this.sql.exec('INSERT INTO chat(p, t) VALUES(?, ?) RETURNING id', s, c).one().id; this.gasta(1); if (id % 40 === 0) this.sql.exec('DELETE FROM chat WHERE id <= ?', id - 80); return this.todos({ t: 'chat', id, p: s, x: c }, z => z.s >= 0); }
    if (x.t === 'otra') return this.otra(s, p);
    if (x.t === 'cerrar') return s === 0 && !S && !D.L.azar ? this.borrar() : undefined; // quien la armó se fue antes de empezar
    if (x.t === 'suelta') { if (!s) return; this.soltar(s); return this.corta(w, 'cerrada'); }
    if (x.t === 'lugar') { const l = !S && D.L.modo === '2g' && mover(D.L.seats, s, x.p); if (!l) return this.di(w, { t: 'no' }); D.L.seats = l; l.forEach((z, i) => { if (z?.s) D.lugar[z.s] = i; }); return this.cambia(); }
    if (D.L.azar) return;
    if (s === 0 || (x.t === 'bots' && p >= 0)) return this.manda(x); // que siga un bot por el que falta lo puede pedir cualquiera de la mesa: capaz que el que falta es quien armó la sala
  }
  // Mesa al azar: arranca cuando están los dos, y la revancha se juega si los dos quieren.
  arranca() { const D = this.D, on = this.pres(); if (D.L.azar && !D.S && on[0] && on[1] && D.pj[0] && D.pj[1] && D.L.seats[1]?.s === 1) this.jugar(); }
  otra(s, p) { const D = this.D, L = D.L; if (!L.azar || D.S?.phase !== 'over' || p < 0) return; if (!(L.otra ||= []).includes(s)) L.otra.push(s); if (L.otra.length > 1 && this.pres()[0] && this.pres()[1]) { delete L.otra; return this.jugar(); } this.cambia(); }
  // Cada uno prueba con su pase qué jugador es. Sin eso puede jugar igual, pero sus luces no se certifican y, con la partida empezada, no se muestra ningún perfil: así nadie se hace pasar por otro.
  marcador() { return this.env.CUENTA.get(this.env.CUENTA.idFromName('marcador')); }
  async identifica(w, s, x) {
    const f = this.mem.get(w), h = this.D.h[s]; if ((f.ids = (f.ids || 0) + 1) > 6 || !limpio.id(x.i)) return; let ok = false; try { ok = await this.marcador().esDe(x.i, x.p); } catch (e) { console.warn('identidad', String(e)); }
    const D = this.D; if (!D || D.h[s] !== h || !ok) return ok ? 0 : this.di(w, { t: 'quien', ok: 0 }); this.di(w, { t: 'quien', ok: 1 }); (D.ids ??= {})[s] = x.i; if (D.L.azar && D.ids[1 - s] === x.i) return this.borrar(); /* Buscar partida contra uno mismo, no */ if (D.pj[s] && D.pj[s].i !== x.i) { D.pj[s].i = x.i; this.cambia(1); } this.certifica(); this.guarda();
  }
  // Al terminar una partida se anota la de cada persona. La de quien todavía no probó quién es queda esperando a que lo haga.
  termina() {
    const D = this.D, S = D.S, L = D.L, m = D.s + '.' + S.game; if (S.phase !== 'over' || D.X.sume === m) return; D.X.sume = m; this.rinde(); const v = E.view(S, 0).sum;
    L.seats.forEach((z, p) => { if (z?.s === undefined) return; const riv = L.seats.filter((y, q) => y?.s !== undefined && E.team(q) !== E.team(p)).map(y => D.ids?.[y.s] || 'x' + y.s).sort(); (D.res ??= []).push({ s: z.s, h: D.h[z.s], m, g: S.winner === E.team(p) ? 1 : 0, pr: v.premios[p].length, viv: v.st[p][5], r: riv.join('+'), ...(riv.length ? {} : { lv: L.lv || L.nivel }), ...(riv.length && riv.every(r => /^x\d$/.test(r)) ? { inv: 1 } : {}), ...(deja(S, S.winner === E.team(p)) ? { nl: 1 } : {}) }); }); D.res = D.res.slice(-24); this.certifica();
  }
  // Le dice a la hoja de cuentas cuántas filas gastó, para saber cuánto queda del día.
  // vacia: cuánto pesa si quedó sin usar. 1 si nunca entró nadie, menos si entró alguien y no se jugó, y a favor (-1) si se jugó.
  rinde(vacia) { const D = this.D, f = (D.f || 0) + 5 + String(D.red || '').split('.').length; D.f = 0; const primera = !D.rindio; D.rindio = 1; if (primera && (D.S || D.L.go)) vacia = -1; this.ctx.waitUntil(this.env.CUENTA.get(this.env.CUENTA.idFromName('cuenta')).gasto(f, primera, D.red || '', vacia || 0).then(n => { if (!n || this.D !== D) return; if (n > 1) return this.borrar(); D.hoy = { n: 0, p: 0, ...D.hoy, d: dia(), alto: 1 }; }).catch(e => console.warn('gasto', String(e)))); }
  certifica() { const D = this.D, van = (D.res || []).filter(r => D.ids?.[r.s] && D.h[r.s] === r.h); if (!van.length) return; D.res = D.res.filter(r => !van.includes(r)); for (const { s, h, ...x } of van) this.ctx.waitUntil(this.marcador().anota(D.ids[s], x).catch(e => console.error('marcador', String(e)))); }
  webSocketClose(w) { this.sale(w); }
  webSocketError(w) { this.sale(w); }
  sale(w) { const D = this.D, a = this.datos(w); this.mem.delete(w); if (!D || a.ya) return; w.serializeAttachment({ ...a, s: -1, ya: 1 }); if (a.s < 0) return this.cambia(); if (!this.esta(a.s, w)) this.presencia(a.s, false); }

  // Entrar. Cada celular tiene un secreto al azar que solo viaja al servidor; acá se guarda nada más que su huella, mezclada con el código de la sala.
  async hola(w, x) {
    if (x.v !== VERSION) return this.corta(w, 'vieja'); if (!esSecreto(x.yo)) return; this.late(); const h = await huella(this.D.s + x.yo), D = this.D; if (!D || this.datos(w).ya || this.datos(w).s >= 0) return;
    const echado = D.fuera.includes(h); let s = echado ? -1 : D.h.indexOf(h); if (!(s >= 0 ? this.cabe('h' + h, 15, 3000) : this.cabe('x', 40, 2000))) return this.corta(w, 'freno'); if (s > 0 && x.mira) { this.soltar(s); s = -1; } if (s < 0 && !echado && !x.mira) s = this.hueco(); if (s >= 0) D.vino = 1; if (s > 0) { if (D.h[s] !== h && D.ids) delete D.ids[s]; D.h[s] = h; }
    w.serializeAttachment({ s, h, quiere: s < 0 && !echado && !x.mira }); if (s >= 0) for (const z of this.vivas()) if (z !== w && this.datos(z).s === s) this.corta(z, 'otro');
    this.di(w, { t: 'soy', s, echado });
    if (s >= 0) for (const c of this.sql.exec('SELECT id, p, t FROM chat ORDER BY id DESC LIMIT 80').toArray().reverse()) this.di(w, { t: 'chat', id: c.id, p: c.p, x: c.t, viejo: 1 });
    if (s >= 0) this.presencia(s, true, w); else { this.libera(); this.cambia(); if (D.S) this.di(w, this.vista(-1)); }
  }
  // Primer lugar que nadie ocupa. Con la partida en juego, solo uno que se haya liberado; en la sala, si en este modo todavía entra gente.
  hueco() { const D = this.D, max = CUPO[D.L.modo].max; if (D.S) return [1, 2, 3].find(s => !D.h[s] && this.asiento(s) >= 0) ?? -1; const on = this.pres(); if ([1, 2, 3].filter(s => D.h[s] && on[s]).length >= max) return -1; return [1, 2, 3].find(s => !D.h[s]) ?? -1; }
  soltar(s) { const D = this.D; D.h[s] = null; delete D.pj[s]; for (const z of this.vivas()) if (this.datos(z).s === s) z.serializeAttachment({ ...this.datos(z), s: -1 }); if (D.S) this.presencia(s, false); else { this.sentar(); this.cambia(); } }
  // En la sala, si están los tres lugares tomados y alguno se fue, el que espera ocupa ese. Si hay lugar libre, el que espera entra solo.
  libera() {
    const D = this.D, esperan = this.vivas().filter(w => this.datos(w).quiere); if (!esperan.length || D.S) return; const on = this.pres();
    if ([1, 2, 3].every(s => D.h[s])) { const s = [1, 2, 3].find(i => !on[i]); if (s) { D.h[s] = null; delete D.pj[s]; } }
    if (this.hueco() >= 0) this.di(esperan[0], { t: 'libre' });
  }

  // ---------- Presencia y reloj ----------
  presencia(s, on, w) {
    const D = this.D, S = D.S, p = this.asiento(s); D.t = Date.now(); if (on) { if (!this.pres().some((x, z) => x && z !== s)) for (const z in D.sin) D.sin[z] = Date.now(); delete D.sin[s]; } /* si no había nadie, el minuto de los demás arranca ahora */ else if (S && S.phase !== 'over') D.sin[s] ||= Date.now();
    if (!S) { this.libera(); this.sentar(); this.cambia(); return; }
    if (on && p >= 0 && S.bots[p] && D.L.seats[p]?.s === s) { S.bots[p] = false; this.saca('bot'); }
    this.cambia(1); if (S.phase === 'over') { if (w && p >= 0) this.di(w, this.vista(p)); return this.guarda(); } this.sigue();
  }
  asiento(s) { return this.D.L.seats.findIndex(x => x?.s === s); }
  completos() { const on = this.pres(); return this.D.L.seats.every((x, p) => !x || x.s === undefined || on[x.s] || this.D.S.bots[p]); }
  // ¿Hay que seguir sin el que falta? Solo de a cuatro, con reloj, y si alguien más está esperando: a quien juega con bots la partida lo espera.
  apura() { const S = this.D.S; return !!S && S.n === 4 && !!S.cfg.time && this.D.L.seats.some(x => x?.s !== undefined && this.esta(x.s)); }
  // En una mesa al azar nadie queda esperando a un desconocido que se fue: pasado el minuto, gana el que se quedó.
  abandono() { const S = this.D.S; return !!S && !!this.D.L.azar && S.phase !== 'over' && this.pres().some(Boolean); }
  corre() { const S = this.D.S; return !!S && S.phase === 'play' && !!S.cfg.time && !S.bots[E.word(S)] && this.completos(); }
  // El reloj corre solo si están todos. Si alguien se corta, se pausa y sigue con lo que quedaba: cortarse no regala tiempo (hay un mínimo para llegar a jugar, tres veces por jugada).
  reloj(t) {
    const D = this.D, S = D.S, X = D.X, ya = Date.now(), k = S.game + '.' + S.v + '.' + S.warn, entero = S.cfg.time * 1000 + 1200;
    if (k !== X.k) { X.k = k; X.pausas = 0; D.lim = 0; D.resta = entero + t; }
    if (!this.corre()) { if (D.lim) { D.resta = Math.max(0, D.lim - ya); D.lim = 0; X.pausas++; } }
    else if (!D.lim) D.lim = ya + (X.pausas > 3 ? D.resta : Math.max(D.resta, 6000));
  }

  // ---------- La partida ----------
  // Después de cada cambio: decide qué viene, lo anota, guarda y le manda a cada uno lo suyo.
  sigue() {
    const D = this.D, X = D.X; let S = D.S; D.t = Date.now(); hablar(S, X.lab ??= {}, p => this.quien(p), D.L.nivel); if (S.phase === 'over') this.termina(); const t = this.espera(), ya = Date.now(); this.reloj(t); D.T = D.T.filter(x => x.k !== 'reparte' || x.v === S.v); // recargar la página no estira la espera
    if (S.phase === 'end') {
      const kp = S.game + '.' + S.handNo, echados = (S.pn ?? null) !== null, duda = E.sigue(S); if (X.finK !== kp) { X.finK = kp; X.finA = ya + Math.max(S.end.why === 'cartas' ? 5600 : 4600, t + 2600); X.dudaA = ya + t + 12000; }
      if (!D.T.some(x => x.k === 'reparte')) this.pon('reparte', echados ? Math.max(2900, t + 300) : duda !== null && !S.bots[duda] ? Math.max(1500, X.dudaA - ya) : Math.max(1500, X.finA - ya), { v: S.v });
      if (!echados && X.perrea !== kp) { X.perrea = kp; let p = S.bots.findIndex((b, q) => b && E.legal(S, q).includes('perros') && quierePerros(S, q, D.L.nivel)), a = 'perros'; if (p < 0 && duda !== null && S.bots[duda]) { p = duda; a = 'levantar'; } if (p >= 0) this.pon('hace', t + 1100, { v: S.v, p, a }); }
    } else if (S.phase === 'play') this.bots(t);
    this.guarda(); this.reparte();
  }
  saca(k) { this.D.T = this.D.T.filter(x => x.k !== k); }
  pon(k, ms, x) { this.D.T.push({ k, t: Date.now() + ms, ...x }); }
  espera() { const D = this.D, S = D.S, X = D.X; let t = 0; for (const e of S.ev) if (e.id > X.evBot) t += DUR[e.k] || 850; const u = S.tricks.at(-1); if (S.n === 4 && S.phase === 'play' && S.tricks.length > 1 && u.cards.every(c => !c) && S.ev.at(-1)?.k === 'carta') t += 1300; X.evBot = S.evId; return Math.min(t, 8000); }
  quien(p) { const x = this.D.L.seats[p]; return x?.b || this.D.pj[x?.s]?.k; }
  // Bots: juegan con tiempos de persona. Si ya estaba pensando esta jugada, no vuelve a empezar: hablarle mucho no lo frena.
  bots(t) {
    const D = this.D, S = D.S, X = D.X, p = E.word(S), q = (p + 2) % 4, mano = S.game + '.' + S.handNo;
    if (!S.bots[p]) { this.saca('bot'); const k = mano + '.' + S.tricks.length; if (S.n === 4 && S.bots[q] && S.turn === p && !E.view(S, p).ask && X.aviseK !== k) { X.aviseK = k; const c = Math.random() < .35 && consejo(S, q); if (c) this.pon('dice', t + 1000, { v: S.v, p: q, x: HABLA[c] }); }
      const kv = S.game + '.' + S.v, B = S.bots.map((b, z) => (b ? z : -1)).filter(z => z >= 0); if (B.length && X.apuroV !== kv) { X.apuroV = kv; const ms = this.completos() ? apuro(S, X.lab) : 0, z = uno(B); if (ms) this.pon('dice', t + ms, { v: S.v, p: z, x: frase('apuro', this.quien(z), X.lab), ap: 1 }); } return; }
    const o = X.orden?.[p], pide = o?.h === mano ? o.c : null; if (!pide && D.T.some(x => x.k === 'bot' && x.v === S.v)) return; this.saca('bot');
    const d = decidir(S, p, animo(this.quien(p)), D.L.nivel, pide), v = S.v; if (!d) return this.pon('bot', t + 900, { v, p, a: E.legal(S, p)[0] }); if (pide) delete X.orden[p];
    if (d.sigue) { E.say(S, p, 'dice', { t: uno(['Ni loco', 'No da', 'Estás de vivo']) }); return this.bots(t + 700); }
    let piensa = (S.v < 2 || S.tricks[0].cards.every(c => !c) ? 1100 : 500) + 500 + d.duda * 1500 + Math.random() * 700;
    if (!pide && d.duda > .85 && Date.now() - (X.dijo || 0) > 60000 && Math.random() < .2) { X.dijo = Date.now(); this.pon('dice', t + 500, { v, p, x: frase('duda', this.quien(p), X.lab) }); piensa += 1400; }
    this.pon('bot', t + piensa, { v, p, a: d.a });
  }
  // Lo que se dicen los compañeros. Si el compañero es un bot, hace caso.
  habla(p, c) {
    const D = this.D, S = D.S; if (p < 0 || S?.n !== 4 || S.phase !== 'play' || !Object.hasOwn(HABLA, String(c)) || Date.now() - (this.habl[p] || 0) < 700) return; this.habl[p] = Date.now();
    const q = (p + 2) % 4; E.say(S, p, 'dice', { t: HABLA[c] }); if (S.bots[q]) (D.X.orden ??= {})[q] = { c, h: S.game + '.' + S.handNo }; this.sigue();
  }
  async alarm() {
    const D = this.D; if (!D) return; const ya = Date.now(); D.prox = 0;
    if (ya - D.t >= this.vida() - 1000) return this.borrar();
    // A los dos minutos devuelve lo que apartó al armarse y no usó. Si nunca entró nadie, se borra.
    if (D.nace && !D.rindio && ya - D.nace >= ESPERA - 1000) { if (!D.vino) return this.borrar(); this.rinde(D.S || this.pres().some(Boolean) ? 0 : .4); }
    let algo = this.late(), S = D.S; if (!S || S.phase === 'over') return this.cambia();
    if (this.apura()) for (const [s, t] of Object.entries(D.sin)) { const p = this.asiento(+s); if (ya - t >= AUSENTE - 500 && !S.bots[p] && p >= 0) { S.bots[p] = true; algo = true; } }
    if (this.abandono()) for (const [s, t] of Object.entries(D.sin)) { const p = this.asiento(+s); if (ya - t >= AUSENTE - 500 && p >= 0) { const o = 1 - E.team(p); S = D.S = { ...structuredClone(S), v: S.v + 1, phase: 'over', winner: o, end: { win: o, why: 'tiempo', aba: 1 } }; D.T = []; this.cambia(1); return this.sigue(); } }
    if (algo) this.cambia(1);
    const van = D.T.filter(x => x.t <= ya + 30); D.T = D.T.filter(x => x.t > ya + 30);
    for (const x of van) {
      algo = true;      S = D.S; if (x.k === 'reparte') { if (S.phase === 'end') { D.S = E.deal(S); } }
      else if (S.v !== x.v) continue;
      else if (x.k === 'dice') { if (S.phase === 'play' && (!x.ap || this.completos())) { E.say(S, x.p, 'dice', { t: x.x }); if (x.ap) (D.X.lab ??= {}).a = ya; } }
      else if (S.bots[x.p]) { const n = E.apply(S, x.p, x.a) || (x.k === 'bot' && E.apply(S, x.p, E.legal(S, x.p)[0])); if (n) D.S = n; }
    }
    S = D.S; if (D.lim && ya >= D.lim - 50 && this.corre()) { D.S = E.timeOut(S, E.word(S)) || S; algo = true; }
    if (algo) this.sigue(); else this.guarda();
  }
  // El latido delata a los que se fueron sin avisar (sin batería, sin señal): si hace más de 75 segundos que no late, no está.
  late() { const D = this.D, ya = Date.now(); let hubo = false; for (const w of this.vivas()) { const a = this.datos(w), l = this.ctx.getWebSocketAutoResponseTimestamp(w); if (a.s >= 0 && l && ya - l.getTime() > 75e3) { this.corta(w, 'latido'); if (!this.esta(a.s)) { hubo = true; if (D.S && D.S.phase !== 'over') D.sin[a.s] ||= ya; else if (!D.S) this.sentar(); } } } return hubo; }
  vida() { const S = this.D.S; return !S ? 24 * HORA : S.phase === 'over' ? 3 * HORA : S.cfg.time ? 6 * HORA : 48 * HORA; }
  // Una fila y, si hace falta, una alarma. Si la que está puesta suena antes, no se toca: al despertar, la mesa mira la hora de cada cosa y se vuelve a poner. Así una partida gasta casi la mitad.
  guarda() {
    const D = this.D, S = D.S, juega = S && S.phase !== 'over', al = Math.min(D.t + this.vida(), ...(D.nace && !D.rindio ? [D.nace + ESPERA] : []), ...(juega ? D.T.map(x => x.t) : []), ...(juega && D.lim ? [D.lim] : []), ...(juega && !S.cfg.time && this.vivas().length ? [Date.now() + Math.min(9e5, Math.max(60e3, (Date.now() - D.t) / 4))] : []), ...(juega && (this.apura() || this.abandono()) ? Object.entries(D.sin).filter(([s]) => { const p = this.asiento(+s); return p >= 0 && !S.bots[p]; }).map(x => x[1] + AUSENTE) : []));
    const suena = !D.prox || al < D.prox || D.prox <= Date.now(); if (suena) D.prox = al;
    // Si no cambió nada, no se escribe. La hora del último movimiento sola no cuenta, salvo que ya tenga diez minutos.
    const { f, t, hoy, prox, ...R } = D, j = JSON.stringify(R); let n = suena ? 1 : 0; if (suena || j !== this.ult || t - this.ultT > 6e5) { n += this.sql.exec('INSERT OR REPLACE INTO mesa VALUES(0, ?)', JSON.stringify(D)).rowsWritten; this.ult = j; this.ultT = t; } if (suena) this.ctx.storage.setAlarm(Math.max(al, Date.now() + 20)); if (n) this.gasta(n);
    if (juega && D.hoy?.d === dia() && D.hoy.p > (+this.env.TOPE_PARTIDA || TOPE_PARTIDA)) return this.borrar(); // ninguna partida de verdad llega: es alguien gastando a propósito
  }

  // ---------- La sala ----------
  completar() { const D = this.D, L = D.L, m = CUPO[L.modo], us = L.seats.filter(Boolean).map(x => x.b || D.pj[x.s]?.k), old = L.seats; L.seats = Array.from({ length: m.n }, (_, i) => old[i] || null); for (let i = 1; i < m.n; i++) if (!L.seats[i] && (m.n === 4 || L.modo === '1b')) { const b = uno(PJS_ELEGIR.filter(k => !us.includes(k))); us.push(b); L.seats[i] = { b }; } }
  sentar() { // acomoda a los que llegan y completa con bots
    const D = this.D, L = D.L; if (D.S) return; const m = CUPO[L.modo], old = L.seats, seats = Array(m.n).fill(null), on = this.pres(); seats[0] = { s: 0 };
    const aca = [1, 2, 3].filter(s => on[s]).slice(0, m.max), libre = m.n === 2 ? [1] : [2, 1, 3], ya = s => old.findIndex(x => x?.s === s);
    for (const s of aca) { const w = m.n === 4 && L.modo === '2g' && (ya(s) > 0 ? ya(s) : D.lugar[s]); if (w > 0 && !seats[w]) seats[w] = { s }; }
    for (const s of aca) if (!seats.some(x => x?.s === s)) seats[libre.find(i => !seats[i])] = { s };
    const us = seats.filter(Boolean).map(x => D.pj[x.s]?.k); for (let i = 1; i < m.n; i++) if (!seats[i] && (m.n === 4 || L.modo === '1b')) { const b = old[i]?.b && !us.includes(old[i].b) ? old[i].b : uno(PJS_ELEGIR.filter(k => !us.includes(k))); us.push(b); seats[i] = { b }; }
    seats.forEach((x, i) => { if (x?.s) D.lugar[x.s] = i; }); L.seats = seats;
  }
  listos() { const { L, pj } = this.D, on = this.pres(); return L.seats.length === CUPO[L.modo].n && L.seats.every(x => x && (x.b || (on[x.s] && pj[x.s]?.r === L.k))); }
  // Lo que puede hacer quien armó la sala.
  manda(x) {
    const D = this.D, L = D.L, S = D.S, o = x.o && typeof x.o === 'object' ? x.o : {}, pone = k => { const y = limpio.opciones({ ...L, ...Object.fromEntries(k.filter(z => z in o).map(z => [z, o[z]])) }); for (const z of k) L[z] = y[z]; };
    if (x.t === 'opciones') { if (S) { if (!('nivel' in o)) return; pone(['nivel']); L.lv = menor(L.lv || L.nivel, L.nivel); } else { pone(['target', 'flor', 'time', 'perros', 'falta', 'modo', 'nivel']); L.k++; this.sentar(); this.libera(); } return this.cambia(); }
    if (x.t === 'rotar') { if (S || L.modo !== '2g') return; const [a, b, c, d] = L.seats; L.seats = [a, d, b, c]; L.seats.forEach((z, i) => { if (z?.s) D.lugar[z.s] = i; }); return this.cambia(); }
    if (x.t === 'empezar') return !S && this.listos() ? this.jugar() : this.cambia();
    if (x.t === 'revancha') return S?.phase === 'over' ? this.jugar() : undefined;
    if (x.t === 'reiniciar') { if (!S) return; pone(['target', 'flor', 'time']); return this.jugar(); }
    if (x.t === 'asala') return S && this.aLaSala();
    if (x.t === 'bots') { if (S?.n !== 4) return; const on = this.pres(); L.seats.forEach((z, p) => { if (z?.s !== undefined && !on[z.s]) S.bots[p] = true; }); this.cambia(1); return this.sigue(); }
    if ((x.t === 'libera' || x.t === 'sacar') && [1, 2, 3].includes(x.s) && D.h[x.s]) {
      if (x.t === 'libera') { if (!this.esta(x.s)) { D.h[x.s] = null; this.cambia(); } return; }
      D.fuera.push(D.h[x.s]); D.fuera = D.fuera.slice(-20); for (const w of this.vivas()) if (this.datos(w).s === x.s) this.corta(w, 'fuera'); D.h[x.s] = null; const p = this.asiento(x.s); delete D.lugar[x.s]; delete D.sin[x.s];
      if (!S) { delete D.pj[x.s]; this.sentar(); this.libera(); return this.cambia(); }
      if (p < 0) { delete D.pj[x.s]; return this.cambia(); } if (S.n !== 4 || S.phase === 'over') { delete D.pj[x.s]; return this.aLaSala(); } // de a dos no hay con quién seguir
      const us = L.seats.filter(Boolean).map(z => z.b || D.pj[z.s]?.k); delete D.pj[x.s]; L.seats[p] = { b: uno(PJS_ELEGIR.filter(k => !us.includes(k))) }; S.bots[p] = true; this.cambia(1); return this.sigue();
    }
  }
  jugar() { const D = this.D, L = D.L, on = this.pres(); if (this.tope()) { this.todos({ t: 'tope' }); return this.cambia(); } if (D.hoy) D.hoy.p = 0; L.lv = L.nivel; /* el nivel más bajo que tengan los bots en toda la partida: con ese se cuentan las luces */ for (const s in D.pj) if (D.pj[s]?.i && D.pj[s].i !== D.ids?.[s]) delete D.pj[s].i; L.go = true; D.T = []; D.X = { evBot: 0, dijo: D.X.dijo, lab: { u: D.X.lab?.u, a: D.X.lab?.a } }; D.lim = D.resta = 0; D.sin = {}; for (const z of L.seats) if (z?.s !== undefined && !on[z.s]) D.sin[z.s] = Date.now(); D.S = E.newMatch({ target: L.target, flor: L.flor, time: L.time, perros: L.perros, falta: L.falta, n: CUPO[L.modo].n, bots: L.seats.map(z => !!z?.b), game: D.S?.game ?? L.g }, D.S?.v || 0); this.cambia(1); this.sigue(); }
  aLaSala() { const D = this.D; D.L.g = D.S.game; D.S = null; D.T = []; D.lim = 0; D.sin = {}; D.L.go = false; D.L.k++; this.todos({ t: 'vista', v: null }); this.libera(); this.sentar(); this.cambia(); }

  // ---------- Lo que se manda ----------
  di(w, o) { try { w.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch { /* se estaba yendo */ } }
  todos(o, si) { const m = JSON.stringify(o); for (const w of this.vivas()) if (!si || si(this.datos(w))) this.di(w, m); }
  cambia(luego) { const D = this.D, on = this.pres(); this.todos({ t: 'sala', L: D.L, pj: D.pj, pres: on, ojos: this.vivas().filter(w => this.datos(w).h && this.datos(w).s < 0).length }, z => z.h); if (!luego) { if (!D.S || D.S.phase === 'over') D.t = Date.now(); this.guarda(); } }
  vista(p) { const D = this.D, S = D.S; return JSON.stringify({ t: 'vista', v: { ...(p >= 0 ? E.view(S, p) : E.mirar(S)), left: D.lim ? Math.max(0, D.lim - Date.now()) / 1000 : null } }); }
  // A cada uno, solo lo suyo. El que mira recibe la mesa sin cartas en mano.
  reparte() { const h = {}; for (const w of this.vivas()) { const a = this.datos(w); if (!a.h) continue; const p = a.s < 0 ? -1 : this.asiento(a.s); if (a.s < 0 || p >= 0) this.di(w, h[p] ??= this.vista(p)); } }
}
