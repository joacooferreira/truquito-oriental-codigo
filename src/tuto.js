// Tutorial. Las explicaciones van en un pizarrón; las situaciones se juegan en la mesa de verdad, con el motor del juego y sin conexión.
import * as E from './engine.js';
import { SESIONES, MAESTROS } from './lecciones.js';
import { cuentaEnvido, cuentaFlor, duelo, aconsejar, nombre } from './consejo.js';
let A, S = null, mesa = false, vuelta = 0, abierta = false, espera = null, permite = () => true, juego = 1000;
let est, ses, i = 0, listo = true, fallo = false; // est: lo guardado; ses: sesión; i: paso; listo: si ya se puede seguir; fallo: si erró en este paso
const $ = s => document.querySelector(s), dormir = ms => new Promise(r => setTimeout(r, ms)), uno = l => l[E.randInt(l.length)];
const M = () => MAESTROS[est.m], di = x => (typeof x === 'string' ? x : x?.[est.m] || '');
export const enMesa = () => mesa;
const nodo = (t, c, x) => { const d = document.createElement(t); if (c) d.className = c; if (x !== undefined) d.textContent = x; return d; };

function cargar() { // lo guardado se revisa: si algo no encaja, se empieza de cero sin romper nada
  const x = A.store.get('tuto', null) || {}, ok = {}; for (const s of SESIONES) if (x.ok?.[s.k] === 1) ok[s.k] = 1;
  const k = SESIONES.find(s => s.k === x.s) || SESIONES[0], n = v => (Number.isInteger(v) && v >= 0 && v < 1e6 ? v : 0);
  est = { m: Object.hasOwn(MAESTROS, String(x.m)) ? x.m : null, s: k.k, p: Math.min(n(x.p), k.p.length - 1), ok, bien: n(x.bien), tot: n(x.tot) };
}
const guardar = () => A.store.set('tuto', est);

export function armar(api) {
  A = api; cargar();
  $('#tSalir').onclick = () => A.inicio(); $('#tSes').onclick = aula; $('#tProf').onclick = cambiar; $('#cProf').onclick = cambiar;
  $('#tAtras').onclick = () => { if (i) ir(i - 1); else { const n = SESIONES.indexOf(ses); if (n) abrir(SESIONES[n - 1].k, SESIONES[n - 1].p.length - 1); } };
  $('#tSeguir').onclick = seguir; $('#cSalir').onclick = () => { cerrarMesa(); pintar(); }; $('#cAyuda').onclick = ayuda;
  $('#piz').addEventListener('scroll', mas, { passive: true }); addEventListener('resize', mas); new ResizeObserver(mas).observe($('#piz>div'));
  // Sin instructor no hay sesión: si se cierra sin elegir (la cruz, Escape o atrás), se vuelve al menú en vez de quedar en un pizarrón vacío.
  $('#aula').addEventListener('close', () => { if ($('#tuto').hidden || mesa || ses) return; est.m ? abrir(est.s, est.p) : A.inicio(); });
}
export function empezar() { A.show('tuto'); A.precarga(); vestir(); if (!est.m) return aula(); abrir(est.s, est.p); }

// ---------- Instructores y sesiones ----------
function vestir() { $('#tuto').dataset.lugar = est.m ? M().lugar : 'boliche'; for (const id of ['#tProf', '#cProf']) { $(id + ' span').innerHTML = est.m ? A.pj(M().k) : ''; } }
function gesto(g, ms = 1700) { for (const id of ['#tProf', '#cProf']) { const p = $(id + ' .pj'); if (p) p.className = 'pj ' + g; } clearTimeout(gesto.t); if (ms) gesto.t = setTimeout(() => gesto('n', 0), ms); }
function cambiar() { est.m = est.m === 'w' ? 'r' : 'w'; guardar(); vestir(); (mesa ? cDice : dice)(M().vuelve, 'feliz'); if (!mesa) clearTimeout(cambiar.t), cambiar.t = setTimeout(() => !mesa && !$('#tuto').hidden && ses && !paso().q && dice(texto()), 3200); else if (dicho) clearTimeout(cambiar.t), cambiar.t = setTimeout(() => mesa && cDice(dicho), 2600); }
function aula() {
  const d = $('#aula'), c = $('#aulaP'), l = $('#aulaS'); $('#aulaT').textContent = est.m ? 'Sesiones' : '¿Quién te enseña?';
  c.replaceChildren(...Object.entries(MAESTROS).map(([k, x]) => { const b = nodo('button', 'maestro'); b.type = 'button'; b.setAttribute('aria-pressed', est.m === k); b.innerHTML = `<span>${A.pj(x.k)}</span>`; const t = nodo('div'); t.append(nodo('b', '', x.n), nodo('small', '', x.d)); b.append(t);
    b.onclick = () => { const nuevo = !est.m; est.m = k; guardar(); vestir(); if (nuevo) { d.close(); abrir('meta', 0); dice(M().hola, 'lucite', 2600); setTimeout(() => ses?.k === 'meta' && i === 0 && !mesa && dice(texto()), 4200); } else aula(); }; return b; }));
  $('#aulaH').hidden = !est.m; l.hidden = !est.m; d.toggleAttribute('data-elegir', !est.m); $('#aulaX').setAttribute('aria-label', est.m ? 'Cerrar' : 'Volver al menú');
  l.replaceChildren(...SESIONES.map((s, n) => { const b = nodo('button', est.ok[s.k] ? 'hecha' : ''); b.type = 'button'; if (ses === s) b.setAttribute('aria-current', 'true'); const t = nodo('div'); t.append(nodo('b', '', s.t), nodo('small', '', s.d)); b.append(nodo('i', '', est.ok[s.k] ? '✓' : n + 1), t); b.onclick = () => { d.close(); abrir(s.k, 0); }; return b; }));
  if (!d.open) d.showModal(); if (est.m) l.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
}

// ---------- Pasos ----------
function abrir(k, p = 0) { cerrarMesa(); ses = SESIONES.find(s => s.k === k) || SESIONES[0]; ir(Math.min(p, ses.p.length - 1)); }
function ir(n) { i = n; est.s = ses.k; est.p = i; guardar(); pintar(); }
const paso = () => ses.p[i], esPregunta = s => !!(s.q || s.duelo || s.tantos), esMesa = s => !!(s.g || s.l), texto = () => (paso().q ? paso().q : di(paso().v));
function dice(t, g = 'habla', ms = 1500) { const b = $('#tGlobo'); b.replaceChildren(nodo('p', '', t)); b.className = 'globo'; gesto(g, ms); }
function responde(bien, por, ultimo = true) { // festeja o corrige, y siempre explica
  const b = $('#tGlobo'), m = M(); b.replaceChildren(nodo('b', '', uno(bien ? m.bien : m.mal)), nodo('p', '', por)); b.className = 'globo ' + (bien ? 'bien' : 'mal'); gesto(bien ? uno(['feliz', 'risa', 'lucite']) : uno(['piensa', 'triste', 'enojo']), 2600); A.fx(bien ? 'bien' : 'mal');
  if (!bien) fallo = true; else if (ultimo) resolver();
}
function resolver() { if (listo) return; listo = true; est.tot++; if (!fallo) est.bien++; guardar(); botones(); }
function botones() {
  const s = paso(), b = $('#tSeguir'), fin = i === ses.p.length - 1, u = SESIONES.indexOf(ses) === SESIONES.length - 1;
  b.textContent = esMesa(s) && !listo ? 'A la mesa' : !listo ? 'Saltar' : fin && !u ? 'Próxima sesión' : fin ? 'Volver al inicio' : 'Seguir'; b.classList.toggle('quiet', !listo && !esMesa(s)); $('#tAtras').disabled = !i && ses === SESIONES[0];
}
function seguir() {
  const s = paso(); if (esMesa(s) && !listo) return s.g ? guiada(s.g) : libre(s.l);
  if (i < ses.p.length - 1) return ir(i + 1);
  est.ok[ses.k] = 1; const n = SESIONES.indexOf(ses) + 1; guardar(); if (n < SESIONES.length) { abrir(SESIONES[n].k, 0); } else A.inicio();
}
function pintar() {
  const s = paso(), P = $('#piz>div'); listo = !esPregunta(s) && !esMesa(s); fallo = false; A.show('tuto');
  $('#tTit').textContent = `${SESIONES.indexOf(ses) + 1}. ${ses.t}`; $('#tPro').replaceChildren(...ses.p.map((_, n) => nodo('i', n < i ? 'q' : n === i ? 'a' : ''))); $('#tPro').setAttribute('aria-label', `Paso ${i + 1} de ${ses.p.length}`);
  P.replaceChildren(); $('#piz').scrollTop = 0; if (s.b) P.innerHTML = s.b; naipes(P);
  if (s.toy) TOYS[s.toy](P); if (s.q) pregunta(P, s); if (s.duelo) duelos(P, s.duelo); if (s.tantos) tantos(P, s.tantos, s.flor); if (esMesa(s)) entrada(P, s); if (s.egreso) egreso(P);
  dice(s.q ? di(uno(PIDE)) : texto()); botones(); mas(); if (A.canAnim()) P.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
}
const PIDE = [{ w: 'A ver si estabas escuchando.', r: 'Pensala tranqui, no hay apuro.' }, { w: 'Contestá como si te jugaras la ronda.', r: 'Mirá bien y tocá la que te parezca.' }, { w: 'Esta la tenés que saber.', r: 'Una preguntita para ver si quedó.' }];
const mas = () => { const z = $('#piz'); z.classList.toggle('mas', z.scrollHeight - z.clientHeight - z.scrollTop > 12); }; // hay más para abajo
// Los naipes del pizarrón: <carta-x c="e1"> se cambia por la imagen.
const naipe = (c, cl = '') => { const m = nodo('img', 'nz ' + cl); m.src = c === 'dorso' ? A.dorso() : A.csrc(c); m.alt = c === 'dorso' ? 'Naipe tapado' : nombre(c); m.draggable = false; return m; };
function naipes(P) { for (const x of P.querySelectorAll('carta-x')) x.replaceWith(naipe(x.getAttribute('c'))); }
const muestra = c => { const d = nodo('div', 'mues'); d.append(naipe(c), nodo('span', '', 'Muestra')); return d; };
const opcion = (t, f) => { const b = nodo('button', 'op'); b.type = 'button'; if (typeof t === 'string') b.textContent = t; else b.append(t); b.onclick = () => f(b); return b; };
const mezcla = l => { const a = l.slice(); for (let n = a.length - 1; n > 0; n--) { const j = E.randInt(n + 1); [a[n], a[j]] = [a[j], a[n]]; } return a; };

function pregunta(P, s) {
  P.append(nodo('p', 'preg', s.q));
  if (s.mu) P.append(muestra(s.mu)); if (s.cv) { const f = nodo('div', 'fila-c'); s.cv.forEach(c => { const g = nodo('figure'); g.append(naipe(c)); f.append(g); }); P.append(f); }
  if (s.o || s.hs) { const d = nodo('div', s.hs ? 'ops manos' : 'ops'); for (const [t, ok, por] of mezcla(s.o || s.hs)) { let x = t; if (s.hs) { x = nodo('span', 'tres'); x.append(...t.map(c => naipe(c))); } d.append(opcion(x, b => { if (listo) return; b.classList.add(ok ? 'si' : 'no'); b.disabled = true; if (ok) d.classList.add('ya'); responde(!!ok, por); })); } P.append(d); }
  if (s.cs) { const d = nodo('div', 'fila-c toca'); for (const c of s.cs) { const b = opcion(naipe(c), b => { if (listo) return; const ok = c === s.ok; b.classList.add(ok ? 'si' : 'no'); b.disabled = true; if (ok) d.classList.add('ya'); responde(ok, ok ? s.si : s.no[c]); }); b.className = 'cb'; b.setAttribute('aria-label', nombre(c)); d.append(b); } P.append(d); }
  if (s.ord) { const bien = s.ord.slice().sort((a, b) => E.rank(b, s.mu) - E.rank(a, s.mu)); let n = 0; const d = nodo('div', 'fila-c toca'); for (const c of s.ord) { const b = opcion(naipe(c), b => { if (listo || b.disabled) return; if (c === bien[n]) { b.append(nodo('em', '', ++n)); b.classList.add('si'); b.disabled = true; if (n === bien.length) { d.classList.add('ya'); responde(true, 'Primero la pieza, después la mata, y las comunes al final.'); } else { A.fx('carta'); dice(uno(['Bien. ¿Y después?', 'Ahí va. ¿La que sigue?', 'Dale, ¿ahora cuál?'])); } } else responde(false, `${duelo(bien[n], c, s.mu).t} Falta una más fuerte.`); }); b.className = 'cb'; b.setAttribute('aria-label', nombre(c)); d.append(b); } P.append(d); }
}
const reparte = () => { const d = E.shuffled(); return { m: d[0], r: d.slice(1) }; };
function duelos(P, total) {
  let n = 0, ok = 0; const cab = nodo('h3'), caja = nodo('div', 'caja'); P.append(cab, caja);
  const otra = () => {
    let { m, r } = reparte(), a = r[0], b = r[1]; const z = E.randInt(5); // para que salgan piezas, matas y pardas y no solo comunes
    if (z === 0) { m = 'eboc'[E.randInt(4)] + [2, 4, 5, 10, 11][E.randInt(5)]; a = m[0] + 12; b = r.find(c => c !== a && c !== m); } else if (z === 1) { a = r.find(c => E.pieza(c, m)) || a; b = r.find(c => c !== a); } else if (z === 2) { const q = r.find(c => !E.pieza(c, m) && r.some(d => d !== c && E.rank(d, m) === E.rank(c, m))); if (q) { a = q; b = r.find(d => d !== q && E.rank(d, m) === E.rank(q, m)); } } else if (z === 3) { a = r.find(c => ['e1', 'b1', 'e7', 'o7'].includes(c) && !E.pieza(c, m)) || a; b = r.find(c => c !== a); }
    if (E.randInt(2)) [a, b] = [b, a]; const R = duelo(a, b, m); let hecho = false; cab.textContent = `Duelo ${n + 1} de ${total}`;
    const f = nodo('div', 'fila-c toca'), elige = (g, el) => { if (hecho) return; hecho = true; n++; const bien = g === R.g; if (bien) ok++; el.classList.add(bien ? 'si' : 'no'); f.classList.add('ya'); if (R.g !== 'x') f.children[R.g].classList.add('si'); responde(bien, R.t, false); const s = nodo('button', 'big', n < total ? 'Otro' : 'Listo'); s.type = 'button'; s.onclick = () => { if (n < total) return otra(); if (ok < total) fallo = true; caja.replaceChildren(nodo('strong', 'cuenta', `${ok} de ${total}`)); cab.textContent = 'Duelos'; dice(ok === total ? 'No le erraste a ninguno. Ya sabés quién mata a quién.' : ok >= total - 2 ? 'Muy bien. La jerarquía se termina de aprender jugando.' : 'Volvé cuando quieras: esto entra con la práctica.', ok >= total - 2 ? 'risa' : 'feliz', 2400); resolver(); }; caja.append(s); s.scrollIntoView({ block: 'end' }); };
    [a, b].forEach((c, g) => { const x = opcion(naipe(c), el => elige(g, el)); x.className = 'cb'; x.setAttribute('aria-label', nombre(c)); f.append(x); }); const p = opcion('Parda', el => elige('x', el)); caja.replaceChildren(muestra(m), f, p); if (n) dice('¿Cuál gana?');
  }; otra();
}
function tantos(P, total, flor) {
  let n = 0, ok = 0; const cab = nodo('h3'), caja = nodo('div', 'caja'); P.append(cab, caja);
  const otra = () => {
    let m, h, t = 0; do { const x = reparte(); m = x.m; h = x.r.slice(0, 3); if (++t > 4000) break; } while (E.hasFlor(h, m) !== !!flor || (!flor && t < 60 && E.envidoPts(h, m) < 20 && E.randInt(3)));
    const R = (flor ? cuentaFlor : cuentaEnvido)(h, m), malas = new Set(), c = x => +x.slice(1); for (const x of [R.n - 20, R.n + 10, h.reduce((s, k) => s + (c(k) >= 10 ? 0 : c(k)), 0), 20 + c(h[0]) + c(h[1]), R.n + 2, R.n - 1, R.n + 1, R.n - 3, R.n + 5]) if (x > 0 && x !== R.n && x < 50) malas.add(x);
    const op = mezcla([R.n, ...mezcla([...malas]).slice(0, 3)]); let hecho = false; cab.textContent = `${flor ? 'Flor' : 'Envido'} ${n + 1} de ${total}`;
    const f = nodo('div', 'fila-c'); h.forEach(k => { const g = nodo('figure'); g.append(naipe(k)); f.append(g); }); const d = nodo('div', 'ops cuatro');
    for (const x of op) d.append(opcion(String(x), el => { if (hecho) return; hecho = true; n++; const bien = x === R.n; if (bien) ok++; el.classList.add(bien ? 'si' : 'no'); d.classList.add('ya'); for (const y of d.children) if (y.textContent === String(R.n)) y.classList.add('si'); responde(bien, R.t, false); const s = nodo('button', 'big', n < total ? 'Otra' : 'Listo'); s.type = 'button'; s.onclick = () => { if (n < total) return otra(); if (ok < total) fallo = true; caja.replaceChildren(nodo('strong', 'cuenta', `${ok} de ${total}`)); cab.textContent = flor ? 'Contar la flor' : 'Contar el envido'; dice(ok === total ? 'Todas bien. Contás más rápido que el mozo.' : 'Cada vez sale más rápido. Y en la mesa, el botón “Tus puntos” te lo dice.', 'feliz', 2200); resolver(); }; caja.append(s); s.scrollIntoView({ block: 'end' }); }));
    caja.replaceChildren(muestra(m), f, d); if (n) dice(flor ? '¿De cuánto es esta flor?' : '¿Cuánto hay acá?');
  }; otra();
}
function entrada(P, s) { const o = s.g || s.l; P.append(nodo('h3', '', s.g ? 'Situación' : o.target ? `Partida a ${o.target}` : `${o.manos} manos`)); const f = nodo('div', 'fila-c abanico'); for (const c of s.g ? (s.g.h ? s.g.h[0] : s.g.yo) : ['dorso', 'dorso', 'dorso']) { const g = nodo('figure'); g.append(naipe(c)); f.append(g); } P.append(f, nodo('p', '', s.g ? (s.g.n === 4 ? 'Se juega de a cuatro, con tu compañera enfrente.' : 'Estas son tus cartas. Se juega en la mesa de verdad.') : { carta: 'Solo cartas, sin cantos.', envido: 'Cartas y envido.' }[o.solo] || 'Con todo: flor, envido y truco.')); }
function egreso(P) { P.append(nodo('h3', '', 'Egresaste del bar')); const d = nodo('div', 'sello'); d.append(nodo('strong', '', est.tot ? `${est.bien} de ${est.tot}` : '¡Listo!'), nodo('span', '', est.tot ? 'respuestas bien a la primera' : '')); P.append(d); const b = nodo('button', 'big', 'Jugar contra un bot tranquilo'); b.type = 'button'; b.onclick = () => { est.ok[ses.k] = 1; guardar(); A.jugarBot(); }; P.append(b); }

// ---------- Cosas para tocar ----------
const TOYS = {
  fosforos(P) { let n = 14; const d = nodo('div', 'fosf'), t = nodo('strong', 'cuenta'), b = nodo('div', 'par-b'), v = () => { d.innerHTML = A.fosforos(n, 40); t.textContent = n >= 40 ? '¡40! Ganaste' : n === 20 ? '20: entraste en buenas' : n > 20 ? `${n}: ${n - 20} ${n === 21 ? 'buena' : 'buenas'}` : `${n} ${n === 1 ? 'mala' : 'malas'}`; }; for (const k of [1, 5]) { const x = nodo('button', 'op', `Sumar ${k}`); x.type = 'button'; x.onclick = () => { n = n >= 40 ? 0 : Math.min(40, n + k); A.fx('carta'); v(); }; b.append(x); } v(); P.append(d, t, b); },
  fuentes(P) { const L = [['La mano', '1', 'Ganar dos de las tres cartas vale 1 punto, aunque nadie diga nada.'], ['El truco', '2, 3 o 4', 'Una apuesta sobre la mano: la sube a 2, a 3 o a 4.'], ['El envido', '2 o más', 'Otra pelea aparte: quién suma más con dos cartas del mismo palo.'], ['La flor', '3', 'Tres cartas hermanadas. Vale 3 y anula el envido.']], d = nodo('div', 'fichas'); for (const [a, n, t] of L) { const b = nodo('button', ''); b.type = 'button'; b.append(nodo('b', '', a), nodo('strong', '', n)); b.onclick = () => { d.querySelectorAll('.ve').forEach(x => x.classList.remove('ve')); b.classList.add('ve'); A.fx('carta'); dice(t); }; d.append(b); } P.append(d); },
  piezas(P) { let k = 0; const L = ['o', 'c', 'e', 'b'], N = { o: 'oros', c: 'copas', e: 'espadas', b: 'bastos' }, d = nodo('div'), b = nodo('button', 'op', 'Cambiar la muestra'), v = () => { const p = L[k % 4], f = nodo('div', 'fila-c media'); [2, 4, 5, 11, 10].forEach((n, i) => { const g = nodo('figure'); g.append(naipe(p + n), nodo('figcaption', '', i + 1 + '.ª')); f.append(g); }); d.replaceChildren(muestra(p + 7), nodo('p', '', `Muestra de ${N[p]}. Mandan el 2, el 4, el 5, el 11 y el 10 de ${N[p]}, en ese orden.`), f); }; b.type = 'button'; b.onclick = () => { k++; A.fx('carta'); v(); }; v(); P.append(d, b); },
  glosario(P) { const G = [['Achicarse', 'Decir “no quiero”. No es de cobarde: a veces es lo más caro que ahorrás.'], ['Correr', 'Gritar para que el otro se achique, tengas o no tengas.'], ['Pescar', 'Tener buenas y hacerte el distraído, para que grite el otro.'], ['Matar', 'Ganarle a una carta con otra más fuerte.'], ['Ir al pie', 'Jugar una carta baja y dejar que gane tu compañero, que juega último.'], ['Irse al mazo', 'Abandonar la mano. El otro cobra lo que valía.'], ['Parda', 'Empate de cartas.'], ['Son buenas', 'Lo que decís cuando el otro cantó más tanto que vos. Con dignidad.']], d = nodo('div', 'fichas chicas'); for (const [a, t] of G) { const b = nodo('button', '', a); b.type = 'button'; b.onclick = () => { d.querySelectorAll('.ve').forEach(x => x.classList.remove('ve')); b.classList.add('ve'); A.fx('carta'); dice(t); }; d.append(b); } P.append(d); },
  mesa4(P) { const d = nodo('div', 'ronda r4'); for (const [k, t, c] of [['abuela', 'Tu pareja', 'mio'], ['zorro', 'Rival', ''], ['carpincho', 'Vos', 'mio'], ['tero', 'Rival', '']]) { const x = nodo('div', c); x.innerHTML = A.cara(k); x.append(nodo('b', '', t)); d.append(x); } P.append(d, nodo('p', '', 'La baza es del equipo que tiró la más alta. Si cantan, contesta cualquiera de los dos.')); },
  mesa6(P) { let pico = false; const d = nodo('div', 'ronda r6'), t = nodo('p'), b = nodo('button', 'op'); ['carpincho', 'zorro', 'abuela', 'lobo', 'vaca', 'tero'].forEach((k, n) => { const x = nodo('div', n % 2 ? '' : 'mio'); x.innerHTML = A.cara(k); d.append(x); }); d.append(nodo('em', 'pronto', 'Próximamente')); b.type = 'button'; const v = () => { d.classList.toggle('pico', pico); t.textContent = pico ? 'Pico a pico: tres duelos de a dos, uno por vez, con el que tenés enfrente. Ahí la falta envido vale 6.' : 'Una mano todos juntos, tres contra tres.'; b.textContent = pico ? 'Ver la mano entre todos' : 'Ver el pico a pico'; }; b.onclick = () => { pico = !pico; A.fx('carta'); v(); if (pico) dice(uno(['Yo no te dije nada…', 'Esto no lo viste. ¿Estamos?', 'Shh. Todavía no se puede contar.']), 'lucite', 2200); }; v(); P.append(d, t, b); },
};

// ---------- A la mesa ----------
let dicho = '';
// Si el texto es largo para una pantalla chica, se achica la letra: el globo no puede tapar el tanteador.
function cabe() { const c = $('#coach'), g = c.querySelector('.globo'); c.classList.remove('largo'); if (getComputedStyle(c).position === 'absolute' && !document.body.matches('.apaisado') && g.getBoundingClientRect().bottom > c.getBoundingClientRect().bottom) c.classList.add('largo'); }
function cDice(t, g = 'habla', ms = 1400) { $('#cTexto').replaceChildren(nodo('p', '', t)); $('#coach').className = ''; cabe(); if (g) gesto(g, ms); }
function cResponde(bien, por) { const m = M(); $('#cTexto').replaceChildren(nodo('b', '', uno(bien ? m.bien : m.mal)), nodo('p', '', por)); $('#coach').className = bien ? 'bien' : 'mal'; cabe(); gesto(bien ? uno(['feliz', 'lucite']) : uno(['piensa', 'enojo']), 2200); A.fx(bien ? 'bien' : 'mal'); }
const lee = (tk, b = 'Dale') => new Promise(r => { const x = $('#cSeguir'); x.textContent = b; x.hidden = false; cabe(); x.onclick = () => { x.hidden = true; if (tk === vuelta) r(); }; });
async function quieto(tk) { await dormir(120); while (tk === vuelta && A.ocupado()) await dormir(90); }
function ver() { const v = E.view(S, 0), l = abierta ? v.legal.filter(permite) : []; if (v.phase === 'end') v.pn = null; A.pinta({ ...v, legal: l }); }
function abrirMesa(o, bots) {
  mesa = true; $('#coach').hidden = false; $('#cAyuda').hidden = !o.manos && !o.target; $('#cSeguir').hidden = true; vestir();
  A.mesa({ modo: o.n === 4 ? '2b' : '1b', target: 40, flor: !!o.flor, time: 0, perros: 'no', falta: 'buenas', nivel: 'tranqui', k: 1, seats: [{ s: 0 }, ...bots.map(b => ({ b }))] }, a => { if (abierta && espera) { const f = espera; espera = null; f(a); } }, c => cDice({ veni: 'Le pediste una baja.', toca: 'Le pediste que cante envido.', juga: 'Le pediste la mejor.', grita: 'Le pediste que grite.' }[c] || ''));
  A.pinta({ ...E.view(S, 0), ev: [], legal: [] }); // así se ven también los cantos que salen apenas se reparte
}
export function cerrarMesa() { vuelta++; espera = null; abierta = false; if (!mesa) return; mesa = false; S = null; dicho = ''; $('#coach').hidden = true; A.limpiar(); }
const juega = () => new Promise(r => { espera = r; });

// Una mano preparada: cartas fijas, el rival sigue un libreto y el instructor corrige antes de dejarte pasar.
export function preparar(g) {
  const n = g.n || 2, h = g.h || [g.yo, g.riv]; let s = E.newMatch({ target: 40, flor: false, time: 0, n, perros: 'no', falta: 'buenas', bots: Array.from({ length: n }, (_, p) => p > 0), game: juego++ });
  s.cfg.flor = !!g.flor; // recién ahora: el primer reparto, al azar, no puede cobrar flores
  s.mano = (g.mano - 1 + n) % n; s.pn = g.perros ?? null; s.score = (g.pts || [0, 0]).slice();
  const d = []; for (let k = 0; k < 3; k++) for (let q = 0; q < n; q++) d.push(h[(g.mano + q) % n][k]); d.push(g.mu); return E.deal(s, d);
}
async function guiada(g) {
  const tk = ++vuelta; S = preparar(g); permite = !g.solo ? () => true : g.solo === 'carta' ? a => a.startsWith('carta:') : a => a.startsWith('carta:') || !['truco', 'retruco', 'vale4', 'perros'].includes(a);
  abrirMesa(g, g.bs || [g.rival]); ver(); cDice('Mirá tus cartas y la muestra.', 'habla');
  for (const x of g.g) {
    await quieto(tk); if (tk !== vuelta) return;
    if (x.lee || x.corta) { cDice(dicho = x.lee || x.corta, 'feliz'); await lee(tk, x.corta ? 'Terminar' : 'Dale'); if (x.corta) return terminar(); continue; }
    if (x.r) { await dormir(550); if (tk !== vuelta) return; S = E.apply(S, x.p ?? 1, x.r); ver(); if (x.d) { await quieto(tk); if (tk !== vuelta) return; cDice(dicho = x.d); await lee(tk); } continue; }
    cDice(dicho = x.d); abierta = true; ver(); let a;
    for (;;) { a = await juega(); if (tk !== vuelta) return; if (x.ok.includes(a)) break; fallo = true; cResponde(false, x.no?.[a] || x.no?.['*'] || 'Se puede, pero hay algo mejor. Mirá de nuevo.'); await dormir(60); if (tk !== vuelta) return; A.nada(); }
    abierta = false; S = E.apply(S, 0, a); ver(); if (x.si) { cResponde(true, dicho = x.si); await lee(tk); } else gesto('feliz');
  }
  await quieto(tk); if (tk !== vuelta) return; cResponde(true, dicho = g.fin); await lee(tk, 'Terminar'); if (tk === vuelta) terminar();
}
function terminar() { cerrarMesa(); const s = paso(); pintar(); if (esMesa(s)) { listo = false; resolver(); dice(fallo ? 'Ahora ya sabés por qué. Si querés, la jugamos de nuevo más adelante.' : 'Así se juega. ¿Seguimos?', 'feliz', 1800); const b = nodo('button', 'op', 'Jugarla de nuevo'); b.type = 'button'; b.onclick = () => (s.g ? guiada(s.g) : libre(s.l)); $('#piz>div').append(b); } }

// Manos de verdad, con cartas al azar. El instructor comenta lo que hiciste y, si le preguntás, te dice qué haría.
let consejo = null;
function ayuda() { if (consejo && abierta) cDice(dicho = `Yo ${consejo.y}. ${consejo.t}`, 'piensa', 2200); }
const simple = s => aconsejar(s, 1, permite)?.a;
async function libre(o) {
  const tk = ++vuelta, rival = o.rival === 'otro' ? MAESTROS[est.m === 'w' ? 'r' : 'w'].k : o.rival; permite = o.solo === 'carta' ? a => a.startsWith('carta:') : o.solo === 'envido' ? a => a.startsWith('carta:') || ['envido', 'real', 'falta', ...(S?.env.pend ? ['quiero', 'noquiero'] : [])].includes(a) : a => a !== 'perros';
  S = E.newMatch({ target: 20, flor: !!o.flor, time: 0, n: 2, perros: 'no', falta: 'buenas', bots: [false, true], game: juego++ }); abrirMesa(o, [rival]); ver();
  const tope = o.target || Infinity, fin = () => S.phase === 'over' || S.score.some(x => x >= tope);
  for (let m = 1; ; m++) {
    if (m > 1) { S = E.deal(S); ver(); } cDice(dicho = m === 1 ? 'Te miro jugar. Si dudás, preguntame.' : uno(['Otra mano.', 'Dale, seguimos.', 'A ver qué te vino.']));
    while (S.phase === 'play') {
      await quieto(tk); if (tk !== vuelta) return; const w = E.word(S);
      if (w === 1) { await dormir(600 + E.randInt(700)); if (tk !== vuelta) return; let a = o.solo === 'carta' ? simple(S) : A.decidir(S, 1, o.nivel || 'tranqui'); if (!a || !E.legal(S, 1).includes(a) || !permite(a)) a = simple(S) || E.legal(S, 1).find(permite) || E.legal(S, 1)[0]; S = E.apply(S, 1, a); ver(); continue; }
      consejo = aconsejar(S, 0, permite); abierta = true; ver(); const a = await juega(); if (tk !== vuelta) return; abierta = false; const c = consejo; consejo = null; S = E.apply(S, 0, a); ver();
      if (c && a === c.a && (c.f || !E.randInt(3))) cResponde(true, dicho = c.t); else if (c && a !== c.a && c.f) { cResponde(false, dicho = `Yo ${c.y}. ${c.t}`); await dormir(900); }
    }
    await quieto(tk); if (tk !== vuelta) return; const g = S.end ? S.end.win === 0 : S.winner === 0, [y, el] = S.score;
    if (m === (o.manos || 1e9) || fin()) { const gano = y > el; $('#cAyuda').hidden = true; cDice(dicho = o.target ? (gano ? `¡${y} a ${el}! Ganaste la partida.` : `${el} a ${y}. Se la llevó, pero ya le hiciste transpirar.`) : `Quedaron ${y} a ${el}. ${gano ? '¡Muy bien!' : y === el ? 'Empatados.' : 'Se aprende perdiendo.'}`, gano ? 'risa' : 'feliz', 2400); await lee(tk, 'Terminar'); if (tk === vuelta) { fallo = false; terminar(); } return; }
    cDice(dicho = g ? uno(['Esa mano fue tuya.', '¡Bien ahí! Van ' + y + ' a ' + el + '.', 'Ganada. Que no se note.']) : uno(['Se la llevó. Pasa.', 'Esa fue para el otro. Van ' + y + ' a ' + el + '.', 'No venía. Vamos a otra.']), g ? 'feliz' : 'piensa'); await lee(tk, 'Otra mano'); if (tk !== vuelta) return;
  }
}
