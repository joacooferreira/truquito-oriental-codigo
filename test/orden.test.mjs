// Orden de la mano: un árbitro aparte, que solo conoce lo que se fue diciendo, controla en partidas al azar
// quién puede hablar, qué puede decir, cuánto se cobra y cómo se dicen los tantos.
import test from 'node:test';
import A from 'node:assert/strict';
import * as E from '../src/engine.js';

const azar = x => Math.floor(Math.random() * x), equipo = p => p % 2;
const VALE = { envido: 2, real: 3 }, GRITO = { truco: 2, retruco: 3, vale4: 4 }, SUBE = { 1: 'truco', 2: 'retruco', 3: 'vale4' };
const suma = l => l.reduce((t, c) => t + VALE[c], 0);

class Arbitro {
  constructor(s) {
    Object.assign(this, { n: s.n, mano: s.mano, cartas: s.hands, m: s.muestra, turno: s.mano, sale: s.mano, bazas: [] });
    this.jugadas = this.lista(() => []); this.ido = this.lista(() => false); this.baza = this.lista(() => null);
    this.env = { dichos: [], de: null, cerrado: false }; this.tru = { vale: 1, pide: null, de: null };
  }
  lista(f) { return Array.from({ length: this.n }, (_, i) => f(i)); }
  desde(p) { return this.lista(i => (p + i) % this.n); }
  quedan(p) { return this.desde(p).filter(q => !this.ido[q]); }
  puede(p) {
    if (this.ido[p]) return [];
    const envido = !this.env.cerrado && !this.env.dichos.length && !this.bazas.length && !this.jugadas[p].length ? ['envido', 'real', 'falta'] : [];
    if (this.env.de !== null) {
      if (equipo(p) === equipo(this.env.de)) return [];
      const u = this.env.dichos.at(-1);
      return ['quiero', 'noquiero', 'mazo', ...(u === 'envido' ? ['envido', 'real', 'falta'] : u === 'real' ? ['falta'] : [])];
    }
    if (this.tru.pide) return equipo(p) === equipo(this.tru.de) ? [] : ['quiero', 'noquiero', 'mazo', ...(this.tru.pide < 4 ? [SUBE[this.tru.pide]] : []), ...envido];
    if (p !== this.turno) return [];
    const grito = this.tru.vale < 4 && (this.tru.de === null || equipo(this.tru.de) !== equipo(p)) ? [SUBE[this.tru.vale]] : [];
    return [...this.cartas[p].filter(c => !this.jugadas[p].includes(c)).map(c => 'carta:' + c), 'mazo', ...grito, ...envido];
  }
  // Empieza el mano. Contesta el primer rival que lo supera, y así. El compañero del que va ganando se calla.
  tantos() {
    const pts = this.cartas.map(h => E.envidoPts(h, this.m)), lugar = x => (x - this.mano + this.n) % this.n, dicho = [];
    let b = this.quedan(this.mano)[0];
    while (b !== undefined) { const u = b; dicho.push([u, pts[u]]); b = this.quedan(u).find(z => equipo(z) !== equipo(u) && (pts[z] > pts[u] || (pts[z] === pts[u] && lugar(z) < lugar(u)))); }
    const en = this.quedan(this.mano), max = Math.max(...en.map(x => pts[x])), gana = equipo(dicho.at(-1)[0]);
    A.equal(equipo(en.find(x => pts[x] === max)), gana, 'gana el tanto más alto; empatados, el más cercano al mano');
    return { gana, dicho };
  }
  avanzar(p) { // devuelve el equipo que ganó la mano, si ya se definió
    const sig = this.quedan((p + 1) % this.n).find(q => !this.baza[q]);
    if (sig !== undefined) { if (this.baza.every(c => !c)) this.sale = sig; this.turno = sig; return null; }
    const r = this.baza.map(c => (c ? E.rank(c, this.m) : -1)), mejor = [0, 1].map(t => Math.max(...r.filter((_, q) => equipo(q) === t))), max = Math.max(...r);
    if (mejor[0] === mejor[1]) { this.bazas.push('x'); this.turno = this.quedan(this.mano)[0]; } else { this.bazas.push(mejor[0] > mejor[1] ? 0 : 1); this.turno = this.desde(this.sale).find(q => r[q] === max); }
    this.sale = this.turno; this.baza = this.lista(() => null); this.env.cerrado = true;
    const [a, b, c] = this.bazas, dos = [0, 1].find(t => this.bazas.filter(x => x === t).length === 2);
    if (dos !== undefined) return dos;
    if (this.bazas.length === 2) return a === 'x' ? (b === 'x' ? null : b) : b === 'x' ? a : null;
    if (this.bazas.length === 3) return c !== 'x' ? c : a !== 'x' ? a : equipo(this.mano);
    return null;
  }
}

test('cantos, respuestas, tantos y puntos coinciden con el árbitro', () => {
  let pasos = 0, manos = 0, dichos = 0, entrada = 0;
  for (let g = 0; g < (+process.env.N || 3000); g++) {
    let s = E.newMatch({ target: [20, 30, 40][g % 3], flor: false, n: g % 2 ? 4 : 2, perros: 'no', falta: g % 4 < 2 ? 'buenas' : 'todo' }), a = new Arbitro(s);
    while (s.phase !== 'over') {
      if (s.phase === 'end') { s = E.deal(s); a = new Arbitro(s); manos++; continue; }
      for (let p = 0; p < s.n; p++) A.deepEqual([...E.legal(s, p)].sort(), a.puede(p).sort());
      const todos = a.lista(i => i).filter(p => E.legal(s, p).length), p = todos[azar(todos.length)], ops = E.legal(s, p).filter(x => x !== 'mazo' || !azar(8)), c = (ops.length ? ops : E.legal(s, p))[azar(ops.length || 1)];
      const z = E.apply(s, p, c), yo = equipo(p), otro = 1 - yo, tope = s.cfg.target, lider = Math.max(...s.score), falta = s.cfg.fb && lider < tope / 2 ? tope / 2 - lider : tope - lider, cobra = [0, 0];
      let gano = null; pasos++;
      const previo = suma(a.env.dichos.slice(0, -1));
      if (c.startsWith('carta:')) { a.jugadas[p].push(c.slice(6)); a.baza[p] = c.slice(6); gano = a.avanzar(p); }
      else if (VALE[c] || c === 'falta') { a.env.dichos.push(c); a.env.de = p; }
      else if (GRITO[c]) { if (a.tru.pide) { a.tru.vale = a.tru.pide; a.env.cerrado = true; } a.tru.pide = GRITO[c]; a.tru.de = p; }
      else if (c === 'mazo') {
        const pie = a.desde(a.mano).filter(q => equipo(q) === yo).at(-1);
        if (a.n === 4 && p !== pie) { a.ido[p] = true; if (a.env.de === null && !a.tru.pide) gano = a.avanzar(p); } else { if (a.env.de !== null) cobra[otro] += Math.max(1, previo); else if (!a.env.cerrado && !a.tru.pide && a.jugadas.every(j => !j.length)) { cobra[otro] += 1; entrada++; } gano = otro; }
      } else if (a.env.de !== null) {
        if (c === 'quiero') {
          const d = a.tantos(), ev = z.ev.slice(s.ev.length).filter(e => e.k === 'tanto'); dichos++;
          cobra[d.gana] += a.env.dichos.at(-1) === 'falta' ? Math.max(falta, previo) : suma(a.env.dichos);
          A.deepEqual(ev.filter(e => e.n !== null).map(e => [e.p, e.n]), d.dicho); A.equal(ev.at(-1).n, null); A.notEqual(equipo(ev.at(-1).p), d.gana, 'son buenas lo dice el que pierde');
        } else cobra[equipo(a.env.de)] += Math.max(1, previo);
        a.env.de = null; a.env.cerrado = true;
      } else if (c === 'quiero') { a.tru.vale = a.tru.pide; a.tru.pide = null; a.env.cerrado = true; } else gano = otro;
      if (gano === null && a.env.de === null && !a.tru.pide && a.ido[a.turno]) gano = a.avanzar(a.turno); // le tocaba a uno que se fue
      const sc = s.score.map((x, t) => Math.min(tope, x + cobra[t]));
      if (gano !== null && Math.max(...sc) < tope) sc[gano] = Math.min(tope, sc[gano] + a.tru.vale);
      A.deepEqual(z.score, sc, `${c} de ${p}`); A.equal(z.phase, Math.max(...sc) >= tope ? 'over' : gano !== null ? 'end' : 'play');
      s = z;
    }
  }
  console.log({ pasos, manos, dichos, entrada }); A.ok(entrada > 20);
});

test('primero la flor, después el envido y después el truco', () => {
  const n = { flores: 0, juntos: 0 };
  for (let g = 0; g < 2500; g++) {
    let s = E.newMatch({ target: 40, flor: true, n: g % 2 ? 4 : 2 });
    while (s.phase !== 'over') {
      if (s.phase === 'end') { s = E.deal(s); continue; }
      const todos = Array.from({ length: s.n }, (_, i) => i), con = todos.filter(q => !s.fuera[q] && E.hasFlor(s.hands[q], s.muestra));
      if (s.env.pend) A.ok(!con.length, 'con una flor en la mesa no hay envido');
      if (s.truco.pend && !s.flor.pend && s.tricks.length === 1) for (const q of con) A.ok(s.flor.sung[q] || s.tricks[0].cards[q], 'la flor sale antes de contestar el truco');
      if (s.flor.pend) { n.flores++; for (const q of todos) if (!E.hasFlor(s.hands[q], s.muestra)) A.deepEqual(E.legal(s, q), []); }
      if (s.env.pend && s.truco.pend) { n.juntos++; for (const q of todos) A.ok(!E.legal(s, q).some(x => GRITO[x]), 'primero se cierra el envido'); }
      const hay = todos.filter(p => E.legal(s, p).length), p = hay[azar(hay.length)], ops = E.legal(s, p).filter(x => x !== 'mazo' || !azar(9)), l = ops.length ? ops : E.legal(s, p);
      s = E.apply(s, p, l[azar(l.length)]);
    }
  }
  console.log(n); A.ok(n.flores > 50 && n.juntos > 50);
});

test('después de una parda sale el mano, aunque no haya empardado él', () => {
  let s = E.newMatch({ target: 40, flor: false, n: 4 }); s.mano = 3;
  const H = [['c4', 'b4', 'c5'], ['c3', 'b5', 'c6'], ['e3', 'b6', 'c7'], ['b12', 'e4', 'e5']];
  s = E.deal(s, [...[0, 1, 2].flatMap(k => H.map(h => h[k])), 'o6']); A.equal(s.mano, 0);
  ['c4', 'c3', 'e3', 'b12'].forEach((x, p) => (s = E.apply(s, p, 'carta:' + x)));
  A.equal(s.tricks[0].win, 'x'); A.equal(s.turn, 0);
});
