import './viejos.js';
import * as E from './engine.js';
import * as snd from './audio.js';
import { connect } from 'red';
import * as servidor from './net-servidor.js';
import { PREMIOS, TABLAS, SIN, deja, menor, POR_RIVAL, BOTS_DIA, LUCES, RANGOS, PUESTOS, BAJAR, luces, ganarle, rango, orden as ordenar } from './top.js';
import { GRUPOS } from './logros.js';
import { decidir, consejo, quierePerros, CARACTER, NIVELES } from './bot.js';
import * as hist from './historial.js';
import * as google from './google.js';
import { reserva, enLugar } from './cupo.js';
import { mover } from './lugares.js';
import * as amigos from './amigos.js';
import * as avisos from './avisos.js';
import * as bares from './bares.js';
import { cartel as cartelBar } from './cartel.js';
import config from './config.js';
import { DUR, HABLA, animo } from './ritmo.js';
import { hablar, frase, apuro } from './labia.js';
import { dicho } from './dichos.js';
import { TOQUES } from './frases.js';
import { pj, cara, PJS, PJS_ELEGIR, PJ_NAME } from './pjs.js';
import { MESAS, MAZOS, LUGARES, BORDADOS } from './gustos.js';
import * as limpio from './limpio.js';
import * as tuto from './tuto.js';
import { VERSIONES } from './version.js';

const quiet = matchMedia('(prefers-reduced-motion: reduce)');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('truquito.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('truquito.' + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
  quita(k) { try { localStorage.removeItem('truquito.' + k); } catch { /* sin almacenamiento */ } },
};
const PALO = { e: 'espadas', b: 'bastos', o: 'oros', c: 'copas' };
const cname = c => (limpio.esCarta(c) ? `${c.slice(1)} de ${PALO[c[0]]}` : '');
const enMemoria = {}; // dirección original → copia en memoria
const csrc = c => (limpio.esCarta(c) ? enMemoria[`cartas/${c}.webp`] || `cartas/${c}.webp` : 'icono.png');
const foto = k => `lugar-${k}.webp`;
const FRASES = TOQUES;
const MOOD = ['risa', 'feliz', 'enojo', 'triste', 'lucite'];
const EMOS = [['😂', 'Risa'], ['😊', 'Sonrisa'], ['😡', 'Enojado'], ['😭', 'Llorando'], ['😎', 'Lucirte']];
const SAY = { envido: '¡Envido!', real: '¡Real envido!', falta: '¡Falta envido!', truco: '¡Truco!', retruco: '¡Retruco!', vale4: '¡Vale cuatro!', quiero: 'Quiero', noquiero: 'No quiero',
  flor: '¡Flor!', cfe: '¡Con flor envido!', cf: '¡Contraflor!', cfr: '¡Contraflor al resto!', florquiero: 'Con flor quiero', achico: 'Con flor me achico', mazo: 'Me voy al mazo' };
const RTA = { pqq: 'quiero y quiero', pqp: 'quiero y paso', ppq: 'paso y quiero', ppp: 'paso y paso' };
const PERROS = () => (V?.cfg.flor === false ? '¡Falta envido y truco!' : '¡Contraflor al resto, falta envido y truco!');
const ASK = { envido: 'Te tocó envido', real: 'Te tocó real envido', falta: 'Te tocó falta envido', truco: 'Te gritó truco', retruco: 'Te gritó retruco', vale4: 'Te gritó vale cuatro',
  flor: 'Los dos tienen flor', perros: 'Te echaron los perros', cfe: 'Te cantó con flor envido', cf: 'Te cantó contraflor', cfr: 'Te cantó contraflor al resto' };
const pl = n => (n === 1 ? '1 punto' : n + ' puntos');

const dorso = () => enMemoria[`cartas/dorso-${cfg.mazo}.webp`] || `cartas/dorso-${cfg.mazo}.webp`;
async function bajarDorso() { const u = `cartas/dorso-${cfg.mazo}.webp`; if (!enMemoria[u]) await bajar(u); dorsos(); }
function dorsos() { $$('.mz').forEach(i => (i.src = dorso())); }
// ---------- Personajes ----------
// Lugares en pantalla: 0 yo, 1 enfrente (rival de a dos, compañero de a cuatro), 2 a la derecha, 3 a la izquierda.
const MODOS = {
  '1g': { n: 2, max: 1, t: '1 contra 1', d: 'Con quien vos quieras' }, '1b': { n: 2, max: 0, t: '1 contra 1', d: 'Contra un bot' },
  '2g': { n: 4, max: 3, t: '2 contra 2', d: 'Con gente' }, '2b': { n: 4, max: 1, t: '2 contra 2', d: 'Vos y alguien contra bots' },
};
const mio = { k: limpio.personaje(store.get('pj', null), 'carpincho'), n: limpio.texto(store.get('nombre', ''), 14) };
if (store.get('pj', null) !== null && store.get('pj', null) !== mio.k) store.set('pj', mio.k);
if (store.get('nombre', '') !== mio.n) store.set('nombre', mio.n);
hist.abrir(store);
let mira = false; // solo mira la partida
let azar = ''; // la mesa que armó «Buscar partida», hasta que empieza
let slot = 0, L = null, prof = {}, pres = {}, listo = 0;
const who = [], names = ['', '', '', ''], base = [0, 0, 0, 0], moodT = [];
const N = () => V?.n || (L ? MODOS[L.modo].n : 2);
const pos = p => (N() === 2 ? (p === me ? 0 : 1) : [0, 2, 1, 3][(p - me + 4) % 4]), seatAt = i => Array.from({ length: N() }, (_, p) => p).find(p => pos(p) === i);
const mine = p => E.team(p) === E.team(me);
function gente(p) { const x = L?.seats[p]; return !x ? null : x.b ? { k: x.b, n: PJ_NAME[x.b], bot: true } : x.s === slot ? { ...mio, yo: true, r: listo, m: cfg.mazo, c: cfg.mesa } : { k: 'zorro', ...prof[x.s], off: !pres[x.s] }; }
function putPj(i, k) {
  if (!Object.hasOwn(PJ_NAME, String(k)) || who[i] === k) return; who[i] = k;
  $$(`[data-pj="${i}"]`).forEach(d => (d.innerHTML = pj(k)));
  if (!i) $$('.pjs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
}
const setMood = (i, m) => $$(`[data-pj="${i}"]>.pj`).forEach(x => x.setAttribute('class', 'pj ' + (m || 'n')));
function mood(i, m, ms) { clearTimeout(moodT[i]); setMood(i, m); moodT[i] = setTimeout(() => setMood(i, base[i]), ms); if (!ms) clearTimeout(moodT[i]); }
$$('.pjs').forEach(d => {
  d.innerHTML = PJS.filter(k => PJS_ELEGIR.includes(k) || k === mio.k).map(k => `<button type="button" data-k="${k}" aria-label="${PJ_NAME[k]}">${cara(k)}</button>`).join('');
  d.onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; mio.k = k; store.set('pj', k); cambio(); };
});
const DEF = () => (N() === 2 ? ['Vos', 'Tu rival', '', ''] : ['Vos', 'Tu compañero', 'Rival', 'Rival']);
const nm = p => { const i = pos(p); return i || mira ? names[i] || DEF()[i].replace('Tu ', 'tu ') : 'vos'; };
const NM = p => { const x = nm(p); return x === 'vos' || x.startsWith('tu ') ? x[0].toUpperCase() + x.slice(1) : x; };
const rv = () => nm(seatAt(1)), RV = () => NM(seatAt(1));
function putNames() {
  const c = N() === 4; if (!mira) { names[0] = mio.n; putPj(0, mio.k); }
  for (let i = mira ? 0 : 1; i < 4; i++) { const p = seatAt(i), g = p === undefined ? null : gente(p); names[i] = g ? String(g.n || '').slice(0, 14) : ''; if (g) putPj(i, g.k); }
  $$('.nom0').forEach(e => (e.textContent = c ? (mira ? names[0] + ' y ' + names[1] : 'Nosotros') : names[0] || 'Vos')); $$('.nom1').forEach(e => (e.textContent = c ? (mira ? names[2] + ' y ' + names[3] : 'Ellos') : names[1] || 'Rival'));
  $$('header .nom0,header .nom1').forEach(e => (e.style.fontSize = Math.max(.72, Math.min(1, 6.5 / Math.max(1, e.textContent.length))) * 100 + '%'));
  for (let i = 0; i < 4; i++) $$('.pn' + i).forEach(e => { const t = names[i] || DEF()[i]; e.textContent = t; if (e.closest('.placa')) e.style.fontSize = Math.min(1, 9.2 / Math.max(1, t.length)) * 100 + '%'; });
}
let shareT, M = null; // M: la mesa del servidor, si la partida se juega ahí
const miPerfil = () => ({ k: mio.k, n: mio.n, r: listo, m: cfg.mazo, c: cfg.mesa, i: hist.yo() });
function profile() { // lo que los demás ven de mí
  clearTimeout(shareT); if ((P || M) && !mira) shareT = setTimeout(() => { const y = miPerfil(); M ? M.di({ t: 'pj', y }, true) : db.set(P + 'pj/' + slot, JSON.stringify(y)).catch(() => {}); }, 120);
}
// Cambiar algo saca el "Listo": así cada uno confirma lo que de verdad va a usar.
function cambio() { if (!V) listo = 0; putNames(); profile(); perfil(); lobby(); escena(); }
// Cómo queda todo junto: tu personaje, el lugar, el paño con su bordado y el mazo.
function escena() {
  $('#esN').textContent = mio.n || 'Vos'; $('#escena .esP').innerHTML = pj(mio.k); $$('#escena .esC img').forEach(x => (x.src = `cartas/dorso-${MAZOS[cfg.mazo] || 'azul'}.webp`)); $('#miCara').innerHTML = $('#mEsC').innerHTML = cara(mio.k); $('#miNombre').textContent = mio.n || 'Sin nombre';
}
$('#nombre').value = mio.n; $('#nombre').oninput = e => { mio.n = e.target.value.trim().slice(0, 14); store.set('nombre', mio.n); cambio(); };

const listas = []; let bajando = null;
// ---------- Ajustes ----------
const cfg = { mesa: 'verde', mazo: 'azul', lugar: 'mercado', bordado: '', anim: true, musica: true, volumen: 45, efectos: true, vibrar: true, reacciones: true, labia: true, dichos: true, vista: 'auto', ...limpio.ajustes(store.get('ajustes', {})) };
const fx = k => cfg.efectos && snd.play(k);
const vol = () => (cfg.musica ? cfg.volumen / 100 : 0);
function applyCfg() {
  document.body.dataset.mesa = cfg.mesa;
  document.body.dataset.mazo = cfg.mazo; if (bajando) bajarDorso(); dorsos(); if (!LUGARES[cfg.lugar]) cfg.lugar = 'mercado'; if (!BORDADOS[cfg.bordado]) cfg.bordado = '';
  document.body.style.setProperty('--bar', `url(${new URL(foto(cfg.lugar), location.href)})`); document.body.style.setProperty('--barx', { faro: '26%', salvo: '62%', rodo: '28%', centenario: '70%', polonio: '26%' }[cfg.lugar] || '50%'); /* en el celular entra un pedazo: que se vea lo que hace reconocible al lugar */ document.body.style.setProperty('--bord', cfg.bordado ? `url(${new URL(`bordado-${cfg.bordado}.webp`, location.href)})` : 'none');
  $$('.lugares button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === cfg.lugar)); $$('.bordados button').forEach(b => b.setAttribute('aria-pressed', b.dataset.b === cfg.bordado));
  $$('.mazos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === cfg.mazo));
  $$('.colores button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === cfg.mesa));
  $$('[data-s]').forEach(i => (i.type === 'checkbox' ? (i.checked = cfg[i.dataset.s]) : (i.value = cfg[i.dataset.s])));
  $(`input[name=vista][value=${cfg.vista}]`).checked = true;
  snd.music(vol()); store.set('ajustes', cfg); layout(); escena();
}
// Automática: manda el tamaño de la pantalla. "PC" necesita ancho; en un celular parado no entra.
function layout() {
  const w = innerWidth, h = innerHeight, wide = w > h;
  const pc = cfg.vista === 'pc' ? w >= 660 && wide : cfg.vista === 'auto' && w >= 900 && h >= 520 && wide;
  const mesa = !$('#mesa').hidden;
  document.body.className = (mesa ? 'jugando ' : '') + (mesa && V?.n === 4 ? 'cuatro ' : '') + (cfg.anim ? '' : 'quieto ') + (tuto.enMesa() ? 'tuto ' : '') + (pc ? 'pc' : wide && h <= 540 ? 'apaisado' : 'celu');
  $('#hVista').hidden = !(cfg.vista === 'pc' && !pc);
  if (pc !== layout.pc) { layout.pc = pc; $('#chat').hidden = !pc; if (V) [0, 1].forEach(t => score(t, V.cfg.target)); }
}
addEventListener('resize', layout);
$$('input[name=vista]').forEach(i => (i.onchange = () => { cfg.vista = i.value; applyCfg(); }));
$$('.mazos').forEach(d => (d.innerHTML = Object.keys(MAZOS).map(k => `<button data-m="${k}" aria-label="Mazo ${k}"><img src="cartas/dorso-${k}.webp" alt=""></button>`).join('')));
$$('.mazos').forEach(d => (d.onclick = e => { const m = e.target.closest('button')?.dataset.m; if (m) { cfg.mazo = m; applyCfg(); cambio(); } }));
$$('.colores').forEach(d => (d.innerHTML = Object.entries(MESAS).map(([k, c]) => `<button data-c="${k}" style="background:${c}" aria-label="Mesa color ${k}"></button>`).join('')));
$$('.colores').forEach(d => (d.onclick = e => { const c = e.target.dataset.c; if (c) { cfg.mesa = c; applyCfg(); cambio(); } }));
$$('.lugares').forEach(d => { d.innerHTML = Object.entries(LUGARES).map(([k, t]) => `<button type="button" data-l="${k}"><i style="background-image:url(${foto(k)})"></i>${t}</button>`).join(''); d.onclick = e => { const l = e.target.closest('button')?.dataset.l; if (l) { cfg.lugar = l; applyCfg(); } }; });
$$('.bordados').forEach(d => { d.innerHTML = Object.entries(BORDADOS).map(([k, t]) => `<button type="button" data-b="${k}" aria-label="${t}">${k ? `<i style="background-image:url(bordado-${k}.webp)"></i>` : 'Liso'}</button>`).join(''); d.onclick = e => { const b = e.target.closest('button')?.dataset.b; if (b !== undefined) { cfg.bordado = b; applyCfg(); } }; });
$$('[data-s]').forEach(i => (i.oninput = () => { cfg[i.dataset.s] = i.type === 'checkbox' ? i.checked : +i.value; applyCfg(); }));
if (!navigator.vibrate) $('#rVib').hidden = true;
const root = document.documentElement;
if (!root.requestFullscreen) { $('#rFull').hidden = true; $('#hFull').hidden = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches; }
$('#full').onchange = e => (e.target.checked ? root.requestFullscreen() : document.exitFullscreen()).catch(() => { e.target.checked = !!document.fullscreenElement; });
document.addEventListener('fullscreenchange', () => ($('#full').checked = !!document.fullscreenElement));
for (const ev of ['pointerup', 'keydown']) document.addEventListener(ev, () => snd.start(vol()));
document.addEventListener('visibilitychange', () => { if (!document.hidden && V) setTimeout(() => V && render(V), 60); snd.pause(document.hidden); if (!document.hidden) wake(); });
let lock; const wake = async () => { try { if (!$('#mesa').hidden) lock = await navigator.wakeLock?.request('screen'); } catch { /* opcional */ } };

$('#aPiezas').innerHTML = ['o2', 'o4', 'o5', 'o11', 'o10'].map(c => `<img src="${csrc(c)}" alt="${cname(c)}">`).join('');
$('#aComun').innerHTML = [3, 2, 1, 12, 11, 10, 7, 6, 5, 4].map(n => `<img src="${csrc('c' + n)}" alt="${n}">`).join('');
$('#aMatas').innerHTML = ['e1', 'b1', 'e7', 'o7'].map(c => `<img src="${csrc(c)}" alt="${cname(c)}">`).join('');
$('#emos').innerHTML = EMOS.map(([e, n], i) => `<button data-e="${i}" aria-label="${n}">${e}</button>`).join('');

// El aviso va adentro de la ventana abierta más de arriba: si no, queda tapado.
const subeToast = () => { const d = abiertas.filter(x => x.open).pop() || document.body, T = $('#toast'); if (T.parentElement !== d) d.append(T); };
let toastT; const toast = (t, ms = 2600) => { subeToast(); $('#toast').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => ($('#toast').textContent = ''), ms); };
// Lo que está abierto, de abajo para arriba, y un paso de más en el historial del navegador para que "atrás" no saque del juego.
const abiertas = []; let puesto = false, dondeA = '';
const hondo = () => abiertas.some(d => d.open) || $('#home').hidden || (!layout.pc && !$('#chat').hidden);
const arma = () => { if ((puesto && location.href === dondeA) || !hondo()) return; dondeA = location.href; try { history.replaceState({ s: 1 }, ''); history.pushState({ a: 1 }, ''); puesto = true; } catch { /* sin historial, quedan las flechas */ } };
$$('dialog').forEach(d => { const abre = d.showModal; d.tabIndex = -1; d.showModal = function () { abre.call(d); d.focus({ preventScroll: true }); const i = abiertas.indexOf(d); if (i >= 0) abiertas.splice(i, 1); abiertas.push(d); subeToast(); arma(); }; d.addEventListener('close', subeToast); });
const show = id => { ['home', 'jugar', 'buscar', 'tuto', 'espera', 'aviso', 'mesa'].forEach(x => ($('#' + x).hidden = x !== id)); if (id === 'home' || id === 'espera') setTimeout(leePausa); if (id !== 'mesa' && id !== 'tuto') setTimeout(() => nueva && $('#mesa').hidden && actualiza()); if (id === 'home' || id === 'jugar') setTimeout(veGente); if (id === 'mesa' && !document.body.classList.contains('jugando')) wake(); layout(); arma(); };
function aviso(t, p, b, fn) { show('aviso'); $('#avisoT').textContent = t; $('#avisoP').textContent = p; $('#avisoB').textContent = b; $('#avisoB').onclick = fn; $('#avisoM').hidden = fn === goHome; $('#avisoM').onclick = goHome; }
// Lo que quedó a medio jugar, para ofrecer volver desde el menú. Una partida terminada, o una mesa contra bots que no arrancó, no quedan.
const queda = (c, horas = 24) => store.set('queda', c ? { c, h: Date.now() + horas * 36e5 } : {});
const pestaña = c => { try { c ? sessionStorage.setItem('truquito.dentro', c) : sessionStorage.removeItem('truquito.dentro'); } catch { /* sin eso, se vuelve desde el menú */ } };
// Salir antes de que arranque no deja nada para volver. Si se va quien la armó, la mesa se borra y a los demás les avisa.
const goHome = () => { let espera = 0; if (room && !mira && !$('#espera').hidden) { queda(); store.set('sala', null); if (!slot && !V && !L?.azar && M?.di({ t: 'cerrar' })) espera = 250; } pestaña(); history.replaceState(null, '', location.pathname); setTimeout(() => location.reload(), espera); };

// ---------- Sala ----------
let db, room, P, me = 0, S = null, V = null, send = () => {}, sendHabla = () => {}, busy = false, dealT, botT, offT, online = true, onPres = () => {}, onProf = () => {}, fin = 0;
const opts = () => limpio.opciones(store.get('opciones', {}));
// Cada mesa nueva arranca igual, sin importar cómo se jugó la anterior: a 30 de a dos, a 40 de a cuatro. Lo demás, lo de siempre: con flor, 30 segundos y bots Pillo.
const aCuanto = modo => (modo?.[0] === '2' ? 40 : 30), predeterminada = modo => limpio.opciones({ modo, target: aCuanto(modo) });
// Al cambiar de modo antes de empezar, los puntos acompañan, salvo que se hayan elegido a mano.
const conModo = m => ({ modo: m, ...(L.target === aCuanto(L.modo) ? { target: aCuanto(m) } : {}) });
const roomLink = () => location.origin + location.pathname + '?sala=' + room;
const newCode = () => Array.from({ length: 8 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[E.randInt(31)]).join('');
const lost = () => aviso('Se cortó la conexión con la mesa', 'Volvé a entrar para seguir la partida.', 'Volver a entrar', () => location.reload());

$('#fCod').onsubmit = async e => { e.preventDefault(); const t = $('#tCod').value, va = c => { location.hash = 'sala=' + c; location.reload(); }, k = amigos.esCorto(t);
  if (k) { const b = $('#fCod button'); b.disabled = true; try { let c = await servidor.salaDe(k); if (c === 'freno') return toast('Van muchos códigos equivocados seguidos. Esperá unos minutos o pedí el link.', 5000); c ||= await aTiempo(amigos.salaDe(await conBase(), k), 9000); if (c) return va(c); toast('No hay ninguna mesa con ese código'); } catch (x) { console.warn(x); toast('Sin conexión no se puede buscar la mesa'); } finally { b.disabled = false; } return; }
  const c = /(?:^|[^a-z0-9])([a-z0-9]{12}|[a-z0-9]{8})\s*$/.exec(t.trim().toLowerCase())?.[1]; if (!c) return toast('Ese código no es válido'); va(c); };
let conn = null;
let fallo = '';
const motivo = e => (fallo = navigator.onLine === false || e?.code === 'sin-red' || e?.code === 'auth/network-request-failed' ? 'red' : e?.code === 'ws' ? 'ws' : 'otro');
const sinConexion = e => { console.error(e); const m = motivo(e), otra = () => location.reload();
  if (m === 'ws') return aviso('Esta red no deja conectar la partida', 'Hay internet, pero no abre la conexión en vivo del juego (WebSocket). Suele pasar en redes de trabajo o de estudio, con una VPN o con un bloqueador. Probá con los datos del celular o con otra red.', 'Probar de nuevo', otra);
  if (m === 'red') return aviso('No hay internet', 'Fijate el Wi-Fi o los datos y probá de nuevo. Si usás Brave o un bloqueador de anuncios, desactivalo para esta página.', 'Probar de nuevo', otra);
  aviso('No se pudo conectar', `Revisá internet. Si usás Brave o un bloqueador de anuncios, desactivalo para esta página o abrila en Safari o Chrome. (${String(e?.code || e?.message || 'sin respuesta').slice(0, 60)})`, 'Probar de nuevo', otra); };
// Mientras se espera: si tarda, se dice.
let tardaT; const esperando = t => { aviso(t, '', 'Volver al inicio', goHome); clearTimeout(tardaT); tardaT = setTimeout(() => { if (!$('#aviso').hidden && $('#avisoT').textContent === t) $('#avisoP').textContent = 'Está tardando más de lo normal. En unos segundos te digo si no se puede.'; }, 5000); };
const aTiempo = (p, ms = 20000) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, new Error('la base no responde')))]);
async function boot() {
  const vg = google.vuelta(); if (vg && await volvioGoogle(vg)) return;
  { const p = store.get('google', null); if (!vg && p) { store.quita('google'); if (p.e?.[0] === 'p') limpiaPase(p); } } // un ingreso que quedó por la mitad
  { const i = limpio.id(/^#amigo=([a-z0-9]{8})$/i.exec(location.hash)?.[1]?.toLowerCase()); if (i) store.set('amigoL', { i, t: Date.now() }); const b = /^#bar=([a-z2-9]{6})$/i.exec(location.hash)?.[1]?.toLowerCase(); if (b) store.set('barL', { b, t: Date.now() }); if (/^#(amigo|bar)=/.test(location.hash)) history.replaceState(null, '', location.pathname); } // link de un amigo: queda anotado hasta que haya cuenta y conexión
  const code = (/sala=([a-z0-9]{4,12})/.exec(location.hash) || /sala=([a-z0-9]{4,12})/.exec(location.search))?.[1];
  const nueva = !code && /[?&]nueva\b/.test(location.search), otra = !code && /[?&]buscar\b/.test(location.search);
  if (nueva) esperando('Armando tu mesa');
  else if (code) esperando('Entrando a la mesa');
  else {
    const q = store.get('queda', 0), vieja = limpio.codigo(store.get('sala')), last = q ? (!q.m && q.h > Date.now() ? limpio.codigo(q.c) : null) : vieja && !hist.termino(vieja) ? vieja : null;
    // Si la página se recargó sola en medio de una partida, se vuelve derecho a la mesa.
    let dentro = null; try { dentro = sessionStorage.getItem('truquito.dentro'); } catch { /* nada */ } pestaña();
    if (last && dentro === last && !/[?&]aprender\b/.test(location.search)) { location.replace(location.pathname + '?r=' + Date.now() + '#sala=' + last); return; }
    if (last) { $('#volver').hidden = false; $('#volver').onclick = () => { location.hash = 'sala=' + last; location.reload(); }; }
    /[?&]aprender\b/.test(location.search) ? tuto.empezar() : show('home'); if ((linkAmigo() || linkBar()) && !conAmigos() && linkNuevo()) setTimeout(() => !document.querySelector('dialog[open]') && (linkBar() ? bares.abrir() : verAmigos()), 700); if (otra) { history.replaceState(null, '', location.pathname); mio.n ? buscarPartida() : crearJugador(buscarPartida); }
  }
  avisoCuenta(code || nueva); if ((code || nueva) && !mio.n) crearJugador();
  if (code && servidor.esDelServidor(code)) { enServidor(code); if (!hist.invitado()) (conn ||= connect(!!store.get('cuenta', null))).then(d => { db = d; return hist.conectar(d); }).catch(e => { conn = null; console.warn(e); }); return; } // las stats siguen en la base de siempre: si no abre, se juega igual
  if (!code && !nueva && (!mio.n || hist.invitado())) return; // quien solo mira el menú o entró de invitado no ocupa una conexión de la base: se abre recién si hace falta
  try { db = await (conn ||= connect(!!store.get('cuenta', null))); }
  catch (e) { conn = null; if (code || nueva || creando) sinConexion(e); else { motivo(e); console.warn(e); } return; } // en el menú y en el tutorial no molesta: se avisa recién al querer jugar
  hist.conectar(db).then(() => { if ($('#historial').open) verHist(); sigueCambio(); });
  if (nueva) { history.replaceState(null, '', location.pathname); crear(opts().modo); }
  if (code) join(code).catch(e => { console.error(e); lost(); });
}
const botonModo = ([k, m]) => `<button type="button" data-modo="${k}"><span class="cs">${({ '1g': ['carpincho', 'zorro'], '1b': ['carpincho', 'sapo'], '2g': ['carpincho', 'abuela', 'tero', 'lobo'], '2b': ['carpincho', 'abuela', 'vaca', 'leopardo'] })[k].map((x, i, a) => (i === a.length / 2 ? '<i class="vs"></i>' : '') + cara(x)).join('')}</span><b>${m.t}</b><small>${m.d}</small></button>`;
$('#modo').innerHTML = Object.entries(MODOS).map(botonModo).join(''); for (const [d, l] of [['#mConGente', ['1g', '2g']], ['#mConBots', ['1b', '2b']]]) $(d).innerHTML = l.map(k => botonModo([k, MODOS[k]])).join('');
$('#modos').onclick = e => { const k = e.target.closest('[data-modo]')?.dataset.modo; if (!k) return; mio.n ? crear(k) : crearJugador(() => crear(k)); };
const alMenu = () => { tuto.cerrarMesa(); show('home'); perfil(); };
$('#mJugar').onclick = () => { show('jugar'); veGente(1); }; $('#mCodigo').onclick = () => { show('jugar'); $('#codigo').open = true; $('#tCod').focus(); };
$$('.bEstilo').forEach(b => (b.onclick = () => { escena(); $('#estilo').showModal(); })); $('#mAjustes').onclick = () => { $('#irMenu').hidden = true; delete $('#ajustes').dataset.juego; $('#ajustes').showModal(); }; $$('.volverMenu').forEach(b => (b.onclick = alMenu));
$('#mTuto').onclick = () => tuto.empezar(); $('#aTuto').onclick = () => { $('#ayuda').close(); if (V && !tuto.enMesa()) return toast('Terminá esta partida y entrá desde el menú'); tuto.cerrarMesa(); tuto.empezar(); };
// Versión nueva: el que no está jugando se actualiza en el momento, y el que está en partida, apenas la termina. pausa.json dice cuál es la última; si la que tengo es más vieja, no se sigue.
let nueva = null; const jugandoYa = () => V && !$('#mesa').hidden && V.phase !== 'over', num3 = v => { const m = /^(\d{1,3})\.(\d{1,3})(?:\.(\d{1,3}))?$/.exec(v); return m ? +m[1] * 1e6 + +m[2] * 1e3 + +(m[3] || 0) : 0; };
const masNueva = v => typeof v === 'string' && num3(v) > num3(VERSIONES[0][0]);
function hayNueva(v) { if (nueva) return; nueva = v; if (jugandoYa()) toast('Hay una versión nueva. Cuando termines esta partida se actualiza solo.', 8000); else if ($('#mesa').hidden) actualiza(); }
async function recarga() { // trae de nuevo la página y el código, sin pasar por lo que haya guardado el navegador
  $('#acYa').disabled = true; $('#acYa').textContent = 'Actualizando…'; const h = sessionStorage; try { h.setItem('truquito.act', JSON.stringify({ v: nueva, n: (JSON.parse(h.getItem('truquito.act') || 'null')?.v === nueva ? JSON.parse(h.getItem('truquito.act')).n : 0) + 1, t: Date.now() })); } catch { /* sin memoria de sesión */ }
  try { const l = ['./', ...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(x => x.src || x.href)]; await Promise.race([Promise.allSettled([...l.map(u => fetch(u, { cache: 'reload' })), navigator.serviceWorker?.getRegistration().then(r => r?.update())]), new Promise(r => setTimeout(r, 6000))]); } catch { /* se recarga igual */ }
  location.reload();
}
function actualiza() { // la pantalla que no deja seguir. Se recarga sola; si ya probó y sigue la vieja (GitHub puede tardar un minuto), espera un poco más y explica cómo hacerlo a mano
  if (!$('#actu').hidden) return; let a = null; try { a = JSON.parse(sessionStorage.getItem('truquito.act') || 'null'); } catch { /* roto */ } const van = a?.v === nueva ? a.n : 0; noBusca(); $$('dialog[open]').forEach(d => d.close()); $('#actu').hidden = false; $('#acMas').hidden = !van; $('#acYa').onclick = recarga; setTimeout(recarga, van ? Math.min(60000, 15000 * van) : 2500);
}
// Pausa para actualizar: mientras dure, se terminan las partidas en juego y no arrancan otras. Sale de pausa.json, vence sola (nunca dura más de una hora) y, si no se puede leer, no hay pausa.
let pausaV = 0, pausaT = 0, pausaP = null, pausaD = false;
// A quien ya está adentro se le avisa una vez: el que juega termina tranquilo, y el que espera rival deja de esperar.
function dicePausa() { if (V && !tuto.enMesa() && !$('#mesa').hidden && V.phase !== 'over') toast('Se viene una actualización. Terminá esta partida tranquilo: después hay que esperar unos minutos para jugar otra.', 8000); else if (dejaCola) { noBusca(); show('home'); toast('Estamos por actualizar el juego. En unos minutos podés buscar rival de nuevo.', 6000); } }
function leePausa() {
  if (pausaP || Date.now() - pausaT < 20000) return pausaP || Promise.resolve(); const c = new AbortController(), t = setTimeout(() => c.abort(), 2500);
  return (pausaP = fetch('pausa.json?z=' + Date.now(), { cache: 'no-store', signal: c.signal }).then(r => (r.ok ? r.json() : null)).then(x => { pausaV = Number.isFinite(x?.hasta) && x.hasta - Date.now() < 36e5 ? x.hasta : 0; if (masNueva(x?.v)) hayNueva(x.v); }).catch(() => { pausaV = 0; }).finally(() => { clearTimeout(t); pausaT = Date.now(); pausaP = null; const si = pausaV > Date.now(); $('#pausa').hidden = !si; if (si && !pausaD) dicePausa(); pausaD = si; if (si) setTimeout(() => { if (pausaV <= Date.now()) { $('#pausa').hidden = true; pausaD = false; } }, pausaV - Date.now() + 200); }));
}
const enPausa = async () => { await leePausa(); if (nueva) { actualiza(); return true; } if (pausaV <= Date.now()) return false; toast('Estamos por actualizar el juego. En unos minutos podés jugar otra.', 5000); return true; };
let creando = false; const CON_BOTS = ['1b', '2b'];
// Con gente reparte siempre el servidor. Si no contesta, no se arma la mesa: el celular de uno no puede repartirle a otro. Contra bots se puede jugar igual.
function sinServidor(e) {
  if (navigator.onLine === false) return sinConexion(e); const bot = () => crear('1b'); if (e?.code === 'tope') return aviso('Ahora no se pueden armar más mesas', 'Se armaron muchas. Probá en un rato. Mientras tanto podés jugar contra un bot.', 'Jugar contra un bot', bot);
  aviso('Ahora no se puede jugar con gente', 'No se llega al servidor del juego. Probá en un rato o jugá contra un bot. Si te pasa siempre, fijate si tenés un bloqueador de anuncios, un DNS privado o una VPN.', 'Jugar contra un bot', bot);
}
const mesaVieja = () => { store.set('sala', null); queda(); aviso('Esa mesa ya no se puede usar', 'Se armó con una versión anterior del juego. Pedile a quien la armó que lo actualice y te pase un link nuevo.', 'Ir al inicio', goHome); };
async function crear(modo, nivel) {
  if (creando || (await enPausa()) || creando) return; creando = true; esperando('Armando la mesa');
  try {
    const o = { ...predeterminada(modo), ...(nivel ? { nivel } : {}) }; store.set('opciones', o);
    if (servidor.hay) try { const code = await servidor.crear(miSecreto(), o, store.get('salaMia', null)); store.set('salaMia', code); if (servidor.corto) store.set('corto', servidor.corto); location.hash = 'sala=' + code; enServidor(code); if (!db && !conn && !hist.invitado()) (conn = connect()).then(d => { db = d; return hist.conectar(d); }).catch(e => { conn = null; console.warn(e); }); creando = false; return; } catch (e) { if (!CON_BOTS.includes(modo)) { creando = false; return sinServidor(e); } console.warn('sin servidor: contra bots, la reparte este celular', e); }
    if (!db) { const yaIba = !!conn; try { db = await (conn ||= connect(!!store.get('cuenta', null))); } catch (e) { conn = null; creando = false; return sinConexion(e); } if (!yaIba) hist.conectar(db); }
    const code = newCode();
    const ya = await aTiempo(reserva(db, 'r', code, { [`rooms/${code}/host`]: db.uid }));
    const old = limpio.codigo(store.get('salaMia')); if (old && !ya) db.set('rooms/' + old, null).catch(() => {});
    await db.set(`rooms/${code}/secret`, JSON.stringify({ L: { ...o, k: 1, seats: [{ s: 0 }] }, state: null }));
    store.set('salaMia', code); location.hash = 'sala=' + code; await join(code);
  } catch (x) { sinConexion(x); }
  creando = false;
}
// ---------- Buscar partida ----------
// Se espera en la cola del servidor hasta que aparezca otro. No se arma ninguna mesa hasta que haya con quién.
let dejaCola = null, buscaT = 0, relojB, azarT;
const buscando = (t, p) => { $('#buT').textContent = t; $('#buP').textContent = p; };
function noBusca() { dejaCola?.(); dejaCola = null; clearInterval(relojB); clearTimeout(azarT); }
async function buscarPartida() {
  if (!servidor.hay) return toast('Ahora no se puede buscar partida. Probá en un rato.'); if (dejaCola || creando || (await enPausa())) return; if (dejaCola) return;
  $('#buYo').innerHTML = cara(mio.k); $('#buEl').innerHTML = '<b>?</b>'; $('#buBot').hidden = true; $('#buNo').hidden = false; $('#buscar').classList.remove('listo'); buscaT = Date.now(); show('buscar');
  const paso = () => { const s = Math.floor((Date.now() - buscaT) / 1000); buscando('Buscando rival', s < 45 ? `Van ${s} s. A 30 puntos, con flor y 30 segundos por jugada.` : 'Por ahora no apareció nadie. Podés seguir esperando o jugar con un bot.'); $('#buBot').hidden = s < 45; }; paso(); clearInterval(relojB); relojB = setInterval(paso, 1000); veGente();
  const fin = (t, p) => { noBusca(); aviso(t, p, 'Volver al inicio', goHome); };
  dejaCola = servidor.buscar(miSecreto(), hist.yo(), { mesa: s => { noBusca(); entraAzar(s); }, otra: () => fin('Estás buscando en otra pestaña', 'La búsqueda sigue allá.'), tope: () => fin('Hoy ya no se pueden armar más mesas', 'Se jugó muchísimo. Mañana se puede de nuevo.'), corte: () => fin('Se cortó la búsqueda', 'Fijate la conexión y probá de nuevo.') });
}
// Apareció alguien: se entra a la mesa, que arranca sola. Si el otro se fue justo, se vuelve a buscar.
function entraAzar(s) {
  $('#buscar').classList.add('listo'); buscando('¡Hay rival!', 'Entrando a la mesa.'); $('#buBot').hidden = $('#buNo').hidden = true; fx('turno'); azar = s; location.hash = 'sala=' + s; enServidor(s);
  azarT = setTimeout(() => { if (V) return; toast('El otro se fue. Seguimos buscando.'); M?.cerrar(); store.set('sala', null); queda(); pestaña(); history.replaceState(null, '', location.pathname + '?buscar'); location.reload(); }, 15000);
}
$('#mBuscar').onclick = () => (mio.n ? buscarPartida() : crearJugador(buscarPartida)); $('#buNo').onclick = () => { noBusca(); show('jugar'); }; $('#buBot').onclick = () => { noBusca(); crear('1b'); };
$('#otroRival').onclick = () => { queda(); pestaña(); M?.cerrar(); history.replaceState(null, '', location.pathname + '?buscar'); location.reload(); };
// Cuánta gente hay. Se pregunta en el menú y mientras se juega, una vez por minuto y solo con la página a la vista.
let genteT = 0;
async function veGente(ya) {
  const hace = Date.now() - genteT; if (!servidor.hay || document.hidden || hace < (ya ? 4000 : $('#jugar').hidden ? 55000 : 14000)) return; genteT = Date.now(); const x = await servidor.gente(V && !$('#mesa').hidden ? 'j' : 'm'); if (!x) return;
  const j = x.j ? `, ${x.j} jugando` : ''; $('#gente').textContent = x.n > 1 ? `${x.n} conectados${j}` : 'Sos el único conectado'; $('#gente').classList.toggle('solo', x.n < 2); $('#gente').hidden = false;
  for (const q of ['#mJugar', '#mBuscar']) { $(q + ' .nov').hidden = !x.b; } $('#mBuscar').classList.toggle('hayCola', !!x.b);
  $('#mBuscarS').textContent = x.b ? (x.b === 1 ? '¡Hay alguien esperando rival!' : `¡Hay ${x.b} esperando rival!`) : '1 contra 1 con quien esté conectado'; $('#buG').textContent = x.n > 1 ? `Hay ${x.n} conectados${j}.` : 'Por ahora sos el único conectado.';
}
// La base gratis atiende cien conexiones a la vez: con la página de fondo hace dos minutos, se suelta. Al volver, se abre sola.
let duermeT; document.addEventListener('visibilitychange', () => { clearTimeout(duermeT); if (!db?.duerme || P) return; if (document.hidden) duermeT = setTimeout(() => db.duerme(true), 12e4); else db.duerme(false); });
setInterval(() => { veGente(); if (!document.hidden && Date.now() - pausaT > 45000) leePausa(); }, 15000); document.addEventListener('visibilitychange', () => { if (!document.hidden) veGente(); }); addEventListener('pagehide', () => servidor.gente('chau'));
async function join(code) {
  room = code; P = 'rooms/' + code + '/';
  const host = await aTiempo(db.get(P + 'host'));
  if (!host) { if (store.get('sala') === code) { store.set('sala', null); queda(); } return aviso('Esa mesa ya no existe', 'Pedí un link nuevo o armá otra mesa.', 'Ir al inicio', goHome); }
  if (host !== db.uid && servidor.hay) return mesaVieja(); if (host === db.uid) { if ((await asHost()) === false) return; } else if (!(await asGuest())) return;
  store.set('sala', code);
  db.onLine(on => { clearTimeout(offT); if (online !== on) { online = on; onPres(); } if (on) $('#sinRed').hidden = true; else offT = setTimeout(() => ($('#sinRed').hidden = false), 2500); });
  db.presence(mira ? P + 'esp/' + db.uid : P + 'pres/' + slot);
  db.on(P + 'esp', x => { const n = Object.values(x || {}).filter(Boolean).length; $('#ojos').hidden = !n; $('#ojos span').textContent = n; });
  if (slot && !mira && !store.get('pj', null)) { mio.k = ['', 'zorro', 'abuela', 'tero'][slot]; store.set('pj', mio.k); }
  profile(); putNames(); precarga();
  db.on(P + 'pres', x => { pres = { ...(x || {}) }; faltan(); lobby(); onPres(); });
  db.on(P + 'pj', x => { const o = {}; for (const [i, v] of Object.entries(x || {})) { const y = limpio.perfil(v); if (y) o[i] = y; } prof = o; putNames(); lobby(); onProf(); if (V) status(V); });
  let emoV = null;
  db.on(P + 'emo', x => { x = { ...(x || {}) }; for (const i in x) if (emoV && +i !== slot && x[i] && x[i] !== emoV[i] && cfg.reacciones) { const p = L?.seats.findIndex(z => z?.s === +i); const e = limpio.reaccion(x[i]); if (p >= 0 && e !== null) emote(pos(p), e); } emoV = x; });
  let loaded = false; setTimeout(() => (loaded = true), 1500);
  nChat = 0; if (!mira) db.onChild(P + 'chat', (k, v) => { if (/^\d{3}$/.test(k)) nChat = Math.max(nChat, (+k >> 2) + 1); const m = limpio.chat(v); if (m) message(m, loaded); });
}
// Si ningún rival mostró quién es, la partida no va a contar: se avisa antes de empezar. Se le dan unos segundos, que es lo que tarda en presentarse.
const llego = {}; function sinCuenta() {
  const l = (L?.seats || []).map((x, p) => (x && x.s !== undefined && x.s !== slot && p % 2 !== L.seats.findIndex(y => y?.s === slot) % 2 && pres[x.s] ? x.s : null)).filter(s => s !== null); for (const s in llego) if (!l.includes(+s)) delete llego[s];
  if (!l.length || l.some(s => prof[s]?.i)) return ''; const t = Date.now(); for (const s of l) if (!llego[s]) { llego[s] = t; setTimeout(lobby, 6100); } if (l.some(s => t - llego[s] < 6000)) return '';
  return `${l.map(s => String(prof[s]?.n || 'Tu rival').slice(0, 14)).join(' y ')} ${l.length > 1 ? 'están' : 'está'} de invitado: esta partida no cuenta para las estadísticas.`;
}
const personas = () => (L?.seats || []).filter(x => x && x.s !== undefined).map(x => x.s);
function faltan() { // quién se cayó en medio de la partida
  const f = V ? personas().filter(s => s !== slot && !pres[s]) : [], ps = f.map(s => L.seats.findIndex(x => x?.s === s)).filter(p => !V.bots?.[p]);
  $('#oppOff').hidden = !ps.length; if (!ps.length) return;
  $('#offT').textContent = `${ps.map(NM).join(' y ')} se ${ps.length > 1 ? 'desconectaron' : 'desconectó'}. ${L?.azar ? 'Si no vuelve en un minuto, ganás.' : !V.cfg.time ? 'La partida espera.' : V.n === 4 && M ? 'El reloj queda en pausa. Si no vuelve en un minuto, sigue un bot.' : 'El reloj queda en pausa.'}`; $('#offB').hidden = (!!slot && !M) || V.n !== 4; $('#offH').hidden = !!slot || !!L?.azar;
}

// El dispositivo de quien crea la sala reparte y aplica las reglas; a los demás les llega solo lo que pueden ver.
async function asHost() {
  slot = me = 0; $('#soloHost').hidden = false; document.body.dataset.host = 1;
  const sess = newCode(); await db.set(P + 'sess', sess);
  let alive = true;
  db.on(P + 'sess', v => { if (v !== sess && v !== null) { alive = false; clearTimeout(dealT); clearTimeout(botT); aviso('La partida está abierta en otra pestaña', 'Para jugar desde acá, tomá el control.', 'Seguir acá', () => location.reload()); } });
  const box = limpio.guardada(await db.get(P + 'secret'));
  L = box.L || { ...opts(), ...box.cfg, k: 1, seats: [{ s: 0 }, ...(box.state ? [{ s: 1 }] : [])]}; if (!MODOS[L.modo]) L.modo = '1g'; if (!NIVELES[L.nivel]) L.nivel = 'pillo'; S = box.state;
  if (servidor.hay && !CON_BOTS.includes(L.modo)) { alive = false; mesaVieja(); return false; }
  if (S && !S.n) Object.assign(S, { n: 2, bots: [false, false], abajo: [0, 0], racha: [0, 0, 0, 0], st: S.st.map(x => ({ pz: 0, bz: 0, caza: 0, pd: 0, ew: 0, me: 0, mz: 0, tg: 0, ult: 0, ...x })), tricks: S.tricks.map(t => ({ lead: S.mano, top: null, ...t })) }); // partida guardada con la versión anterior
  if (S?.flor?.pend?.call === 'flor2') S.flor.pend.call = 'flor';
  const pack = () => JSON.stringify({ L, state: S }), fail = e => { console.error(e); if (alive) toast('No se pudo enviar la jugada'); };
  const lugar = {}; // dónde estaba sentado cada uno, por si recarga

  // --- Reloj: corre solo si están todos conectados. Si este dispositivo se durmió, arranca de nuevo.
  let limit = 0, tick = Date.now(), armed = '';
  const todos = () => personas().every(s => s === 0 || pres[s] || S?.bots[L.seats.findIndex(x => x?.s === s)]);
  const running = () => S && S.phase === 'play' && S.cfg.time && todos() && online && !S.bots[E.word(S)];
  const arm = (t = 0) => { limit = running() ? Date.now() + S.cfg.time * 1000 + 1200 + t : 0; };
  const left = () => (limit ? Math.max(0, limit - Date.now()) / 1000 : null);
  setInterval(() => {
    const now = Date.now(), gap = now - tick; tick = now;
    if (!alive || !limit) return;
    if (gap > 4000) { arm(); return push(); }
    if (now > limit && running()) { const n = E.timeOut(S, E.word(S)); if (n) { S = n; push(); } }
  }, 500);

  // --- Lo que se dicen los compañeros. Se escucha en toda la mesa; si el compañero es un bot, hace caso.
  const orden = {}, ultH = {};
  function habla(p, c) {
    if (!alive || S?.n !== 4 || S.phase !== 'play' || !Object.hasOwn(HABLA, c) || Date.now() - (ultH[p] || 0) < 700) return; ultH[p] = Date.now();
    const q = (p + 2) % 4; E.say(S, p, 'dice', { t: HABLA[c] }); if (S.bots[q]) orden[q] = { c, h: S.game + '.' + S.handNo };
    push();
  }
  const pedido = p => { const o = orden[p]; return o && o.h === S.game + '.' + S.handNo ? o.c : null; };

  let perrea = '', finK = '', finA = 0, dudaA = 0, aviseK = '', evBot = 0, dijo = 0, apuroV = ''; const lab = {}, quien = p => L.seats[p]?.b || prof[L.seats[p]?.s]?.k;
  const espera = () => { let t = 0; for (const e of S.ev) if (e.id > evBot) t += DUR[e.k] || 850; const u = S.tricks.at(-1); if (S.n === 4 && S.phase === 'play' && S.tricks.length > 1 && u.cards.every(c => !c) && S.ev.at(-1)?.k === 'carta') t += 1300; evBot = S.evId; return Math.min(t, 8000); };
  const push = (extra = {}) => {
    clearTimeout(dealT); clearTimeout(botT);
    hablar(S, lab, quien, L.nivel);
    const k = S.game + '.' + S.v + '.' + S.warn; const t = espera(); if (k !== armed) { armed = k; arm(t); }
    const vw = p => ({ ...E.view(S, p), left: left() }), views = { mira: JSON.stringify({ ...E.mirar(S), left: left() }) };
    L.seats.forEach((x, p) => { if (x?.s) views['view/' + x.s] = JSON.stringify(vw(p)); });
    if (S.phase === 'end') {
      // Reparte solo. Si los perros quedaron tirados, espera un poco más a que quien los echó diga si siguen; si no contesta, se levantan.
      const kp = S.game + '.' + S.handNo, echados = (S.pn ?? null) !== null, duda = E.sigue(S), ya = Date.now(); if (finK !== kp) { finK = kp; finA = ya + Math.max(S.end.why === 'cartas' ? 5600 : 4600, t + 2600); dudaA = ya + t + 12000; }
      dealT = setTimeout(() => { if (alive && S?.phase === 'end') { S = E.deal(S); push(); } }, echados ? Math.max(2900, t + 300) : duda !== null && !S.bots[duda] ? Math.max(1500, dudaA - ya) : Math.max(1500, finA - ya));
      if (!echados && perrea !== kp) { perrea = kp; let p = S.bots.findIndex((b, q) => b && E.legal(S, q).includes('perros') && quierePerros(S, q, L.nivel)), a = 'perros'; const v = S.v; if (p < 0 && duda !== null && S.bots[duda]) { p = duda; a = 'levantar'; } if (p >= 0) setTimeout(() => { const n = alive && S?.v === v && E.apply(S, p, a); if (n) { S = n; push(); } }, t + 1100); }
    }
    db.update('rooms/' + room, { secret: pack(), ...views, ...extra }).catch(fail);
    render(vw(0)); if (S.phase === 'play') bots(t);
  };
  // --- Bots: juegan desde acá, con tiempos de persona.
  function bots(t) {
    const p = E.word(S), q = (p + 2) % 4;
    if (!S.bots[p]) { // un bot le aconseja a su compañero, de vez en cuando
      const k = S.game + '.' + S.handNo + '.' + S.tricks.length; if (S.n === 4 && S.bots[q] && S.turn === p && !E.view(S, p).ask && aviseK !== k) { aviseK = k; const c = Math.random() < .35 && consejo(S, q), v = S.v; if (c) setTimeout(() => { if (alive && S?.v === v && S.phase === 'play') { E.say(S, q, 'dice', { t: HABLA[c] }); push(); } }, t + 1000); }
      const kv = S.game + '.' + S.v, B = S.bots.map((b, z) => (b ? z : -1)).filter(z => z >= 0); if (B.length && apuroV !== kv) { apuroV = kv; const ms = apuro(S, lab), v = S.v; if (ms) setTimeout(() => { if (alive && S?.v === v && S.phase === 'play' && running()) { lab.a = Date.now(); const z = uno(B); E.say(S, z, 'dice', { t: frase('apuro', quien(z), lab) }); push(); } }, t + ms); }
      return;
    }
    const pide = pedido(p), nivel = L.nivel; let d = decidir(S, p, animo(quien(p)), nivel, pide); if (!d) return; if (pide && (d.sigue || !['toca', 'grita'].includes(pide) || SAY[d.a])) delete orden[p];
    if (d.sigue) { E.say(S, p, 'dice', { t: uno(['Ni loco', 'No da', 'Estás de vivo']) }); return push(); }
    const v = S.v, piensa = (S.v < 2 || S.tricks[0].cards.every(c => !c) ? 1100 : 500) + 500 + d.duda * 1500 + Math.random() * 700;
    if (!pide && d.duda > .85 && Date.now() - dijo > 60000 && Math.random() < .2) { dijo = Date.now(); setTimeout(() => { if (S?.v === v) { E.say(S, p, 'dice', { t: frase('duda', quien(p), lab) }); push(); } }, t + 500); return; }
    botT = setTimeout(() => { if (!alive || S?.v !== v || !S.bots[p]) return; const n = E.apply(S, p, d.a); if (!n) return; S = n; push(); }, t + piensa);
  }
  const uno = a => a[Math.random() * a.length | 0];
  send = a => { const n = alive && E.apply(S, 0, a); if (n) { S = n; push(); } else nada(); };
  sendHabla = c => habla(0, c);
  for (const s of [1, 2, 3]) db.onChild(P + 'acts/' + s, (k, v) => {
    if (!alive) return; const a = limpio.accion(v);
    const p = L.seats.findIndex(x => x?.s === s), gone = { [`acts/${s}/${k}`]: null };
    if (a.l) { const l = !S && L.modo === '2g' && mover(L.seats, s, a.l); db.update('rooms/' + room, gone); if (l) { L.seats = l; l.forEach((x, i) => { if (x?.s) lugar[x.s] = i; }); pub(); } return; }
    if (a.s && S && p > 0) { db.update('rooms/' + room, gone); return habla(p, a.s); }
    const n = S && p > 0 && a.v === S.v && E.apply(S, p, a.a);
    if (n) { S = n; push(gone); } else db.update('rooms/' + room, gone);
  });

  // --- Sala ---
  const pub = (extra = {}) => { putNames(); lobby(); return db.update('rooms/' + room, { lobby: JSON.stringify(L), secret: pack(), ...extra }).catch(fail); };
  const botPj = usados => uno(PJS_ELEGIR.filter(k => !usados.includes(k)));
  function sentar() { // acomoda a los que llegan y completa con bots
    if (S || !alive) return; const m = MODOS[L.modo], old = L.seats, seats = Array(m.n).fill(null); seats[0] = { s: 0 };
    const aca = [1, 2, 3].filter(s => pres[s]).slice(0, m.max), libre = m.n === 2 ? [1] : [2, 1, 3], ya = s => old.findIndex(x => x?.s === s);
    for (const s of aca) { const w = m.n === 4 && L.modo === '2g' && (ya(s) > 0 ? ya(s) : lugar[s]); if (w > 0 && !seats[w]) { seats[w] = { s }; } }
    for (const s of aca) if (!seats.some(x => x?.s === s)) seats[libre.find(i => !seats[i])] = { s };
    const us = seats.filter(Boolean).map(x => (x.s === 0 ? mio.k : prof[x.s]?.k));
    for (let i = 1; i < m.n; i++) if (!seats[i] && (m.n === 4 || L.modo === '1b')) { const b = old[i]?.b && !us.includes(old[i].b) ? old[i].b : botPj(us); us.push(b); seats[i] = { b }; }
    seats.forEach((x, i) => { if (x?.s) lugar[x.s] = i; });
    if (JSON.stringify(seats) !== JSON.stringify(old)) { L.seats = seats; pub(); } else lobby();
  }
  onProf = () => { if (!S) sentar(); };
  onPres = () => {
    if (!S) { hueco(); return sentar(); }
    let ch = false; L.seats.forEach((x, p) => { if (x?.s && pres[x.s] && S.bots[p]) { S.bots[p] = false; ch = true; } }); // volvió: retoma su lugar
    arm(); push(); if (ch) toast('Volvió a la mesa');
  };
  // --- Asientos: cada lugar es de quien lo ocupa, aunque se le corte. Solo quien creó la sala lo puede liberar.
  let ocupa = {}; db.on(P + 'slots', x => { ocupa = { ...(x || {}) }; hueco(); });
  // Libera un lugar. Con fuera, además, esa persona no puede volver a sentarse en esta sala.
  const liberar = (s, fuera) => { const u = ocupa[s], c = { ['slots/' + s]: null, ['pres/' + s]: false }; if (fuera) { c['view/' + s] = null; if (u) c['fuera/' + u] = true; } return db.update('rooms/' + room, c); };
  sacar = async s => {
    const n = nombreDe(s); try { await liberar(s, true); } catch (e) { console.error(e); return toast('No se pudo sacar. Probá de nuevo.'); }
    toast(`${n} ya no está en la mesa`); delete lugar[s]; pres = { ...pres, [s]: false }; if (!S) return sentar();
    const p = L.seats.findIndex(x => x?.s === s); if (p < 0) return;
    if (S.n !== 4 || S.phase === 'over') return aLaSala(); // de a dos no hay con quién seguir
    L.seats[p] = { b: botPj(L.seats.filter(Boolean).map(x => (x.s === undefined ? x.b : x.s === 0 ? mio.k : prof[x.s]?.k))) }; S.bots[p] = true; putNames(); arm(); push({ lobby: JSON.stringify(L) });
  };
  $('#offL').onclick = async () => { const f = personas().filter(s => s && !pres[s] && !S?.bots[L.seats.findIndex(x => x?.s === s)]); try { for (const s of f) await liberar(s, false); toast('Lugar libre: que abra el link de nuevo'); } catch { toast('No se pudo. Probá de nuevo.'); } };
  $('#offS').onclick = () => dosToques($('#offS'), async () => { for (const s of personas().filter(s => s && !pres[s] && !S?.bots[L.seats.findIndex(x => x?.s === s)])) await sacar(s); });
  // En la sala, si están los tres lugares tomados, alguno se fue y hay otro esperando, se libera el del que se fue.
  let esperan = 0; db.on(P + 'esp', x => { esperan = Object.values(x || {}).filter(Boolean).length; hueco(); });
  function hueco() { if (S || !alive || !esperan || ![1, 2, 3].every(s => ocupa[s])) return; const s = [1, 2, 3].find(i => !pres[i]); if (s) liberar(s, false).catch(() => {}); }
  $('#offB').onclick = () => { L.seats.forEach((x, p) => { if (x?.s && !pres[x.s]) S.bots[p] = true; }); arm(); push(); };
  const opciones = o => { Object.assign(L, o); L.k++; listo = 0; store.set('opciones', { target: L.target, flor: L.flor, perros: L.perros, falta: L.falta, time: L.time, modo: L.modo, nivel: L.nivel }); profile(); };
  poner();
  $('#opcHost').onchange = () => { if (!S) { opciones(opcionesElegidas()); pub(); } };
  $('#modo').onclick = e => { const k = e.target.closest('button')?.dataset.modo; if (!k || S || k === L.modo) return; opciones(conModo(k)); poner(); sentar(); pub(); };
  $('#nivel').onchange = $('#nivel2').onchange = e => { const o = { nivel: e.target.value }; if (S) { Object.assign(L, o); pub(); store.set('opciones', { ...opts(), ...o }); } else { opciones(o); pub(); } };
  $('#rotar').onclick = () => { if (S) return; const [a, b, c, d] = L.seats; L.seats = [a, d, b, c]; L.seats.forEach((x, i) => { if (x?.s) lugar[x.s] = i; }); pub(); };
  const jugar = o => {
    const n = MODOS[L.modo].n; L.go = true; if (o) Object.assign(L, o);
    S = E.newMatch({ target: L.target, flor: L.flor, time: L.time, perros: L.perros || 'atras', falta: L.falta || 'buenas', n, bots: L.seats.map(x => !!x?.b), game: S?.game ?? L.g }, S?.v || 0); evBot = 0;
    push({ lobby: JSON.stringify(L) });
  };
  const aLaSala = () => { clearTimeout(dealT); clearTimeout(botT); if (S) L.g = S.game; S = null; limit = 0; L.go = false; L.k++; listo = 0; profile(); salir(); sentar(); poner(); pub({ view: null, mira: null }); };
  $('#empezar').onclick = async () => { if (!S && todosListos() && !(await enPausa()) && !S) jugar(); };
  $('#reiniciar').onclick = () => dosReiniciar(jugar);
  $('#revancha').onclick = async () => { if (!(await enPausa())) jugar(); };
  $('#aSala').onclick = aLaSala;
  $('#aSala2').onclick = () => { $('#ajustes').close(); if (S) aLaSala(); };
  $('#link').textContent = roomLink();
  if (S) { putNames(); push({ lobby: JSON.stringify(L) }); } else { show('espera'); await pub({ view: null, mira: null }); }
}
// Controles de quien armó la sala. Sirven igual si la partida la reparte este celular o el servidor.
const nombreDe = s => prof[s]?.n || 'Sin nombre';
const poner = () => { $(`input[name=pts][value="${L.target}"]`).checked = true; $(`input[name=time][value="${L.time ?? 30}"]`).checked = true; $('#flor1').checked = L.flor; $(`input[name=perros][value="${L.perros || 'atras'}"]`).checked = true; $(`input[name=falta][value="${L.falta || 'buenas'}"]`).checked = true; niv(); };
const niv = () => $$('[name=niv],[name=niv2]').forEach(i => (i.checked = i.value === L.nivel));
function echables() { const B = $('#echar'), l = personas().filter(Boolean); B.hidden = !V || !l.length; B.replaceChildren(...l.map(s => { const f = el('div', 'row'), b = el('button', 'big quiet', 'Sacar'); b.type = 'button'; b.setAttribute('aria-label', 'Sacar a ' + nombreDe(s)); b.onclick = () => dosToques(b, () => { $('#ajustes').close(); sacar(s); }); f.append(el('span', '', nombreDe(s)), b); return f; })); }
$('#duelo').onclick = e => { const ac = e.target.closest('.aca'); if (ac) return void (V || sentarme(+ac.dataset.p)); const f = e.target.closest('.ver'); if (f) { const g = Object.values(prof).find(x => x?.i === f.dataset.i); return void verFicha(f.dataset.i, { n: g?.n, k: g?.k }); } const b = e.target.closest('.sacar'); if (slot || !b || V) return; const s = +b.dataset.s; if (echando !== s) { echando = s; clearTimeout(echT); echT = setTimeout(() => { echando = 0; lobby(); }, 4000); return lobby(); } echando = 0; clearTimeout(echT); lobby(); sacar(s); };
$('#bAjustes').addEventListener('click', () => { if (slot || !L || tuto.enMesa()) return; $$('.enPartida').forEach(x => (x.hidden = !V)); echables(); $('#nivF2').hidden = !V?.bots.some(Boolean); niv(); $(`input[name=pts2][value="${L.target}"]`).checked = true; $('#flor2').checked = L.flor; $(`input[name=time2][value="${L.time ?? 30}"]`).checked = true; });
const marcada = (n, d) => $(`input[name=${n}]:checked`)?.value ?? d; // recién abierta la mesa puede no haber llegado todavía cuál está marcada
const opcionesElegidas = () => { const d = opts(); return { target: +marcada('pts', d.target), flor: $('#flor1').checked, perros: marcada('perros', d.perros), falta: marcada('falta', d.falta), time: +marcada('time', d.time) }; };
const faltantes = () => personas().filter(s => s && !pres[s] && !V?.bots[L.seats.findIndex(x => x?.s === s)]);
function dosReiniciar(fn) { const b = $('#reiniciar'); if (!V) return; if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Tocá otra vez para confirmar'; setTimeout(resetRe, 4000); return; } resetRe(); $('#ajustes').close(); fn({ target: +marcada('pts2', V.cfg.target), flor: $('#flor2').checked, time: +marcada('time2', V.cfg.time ?? 0) }); }
const resetRe = () => { const b = $('#reiniciar'); delete b.dataset.ok; b.textContent = 'Reiniciar partida'; };
function salir() { limpiarMesa(); show('espera'); }
function limpiarMesa() { sonando = null; V = null; jugando = null; antes = estaMano = null; $('#jugadas').hidden = true; q = []; clearTimeout(qT); qT = null; clearTimeout(rpT); game = handNo = lastEv = fin = 0; tricksKey = ''; endAt = 0; busy = false; base.fill(0); [0, 1, 2, 3].forEach(i => setMood(i, 0)); clearSay(); $('#fin').hidden = true; }
// Lo que manda quien creó la sala se revisa antes de mostrarlo. Si no tiene sentido, se ignora y queda lo último que sí lo tenía.
let meVoy = false; const meSacaron = () => db.get(P + 'fuera/' + db.uid).catch(() => null);
const rota = () => { if (!L) aviso('No se puede leer esta mesa', 'Pedí un link nuevo o armá otra mesa.', 'Ir al inicio', goHome); };
function recibir(s, mirando = false) { const v = limpio.vista(s); if (v && !!v.mira === mirando) render(v); }
async function asGuest() {
  $('#revancha').hidden = $('#aSala').hidden = true;
  const s = { ...(await db.get(P + 'slots') || {}) }, pr = { ...(await db.get(P + 'pres') || {}) }; const lob = limpio.sala(await db.get(P + 'lobby'));
  const max = MODOS[lob?.modo]?.max ?? 1; slot = 0;
  const soloMira = /[#&?]mirar\b/.test(location.hash + location.search);
  const intento = async i => { if (slot) return; try { await db.set(P + 'slots/' + i, db.uid); slot = i; } catch { /* ocupado */ } };
  if (!soloMira) for (const i of [1, 2, 3]) if (s[i] === db.uid) await intento(i);
  if (!slot && !soloMira && (max || lob?.go)) { const vivos = [1, 2, 3].filter(i => s[i] && pr[i]).length; if (vivos < Math.max(max, 1)) for (const i of [1, 2, 3]) if (!s[i]) await intento(i); }
  mira = !slot; document.body.dataset.mira = mira ? 1 : '';
  if (mira) {
    slot = -1; show('espera'); $('#jugarYo').hidden = false;
    // Quiere jugar y no hubo lugar: si se libera uno antes de que empiecen, entra solo.
    if (!soloMira && max) { let pre = {}, sl = s; const cabe = async () => { if (V || L?.go || ![1, 2, 3].some(i => !sl[i]) || [1, 2, 3].filter(i => sl[i] && pre[i]).length >= (MODOS[L?.modo]?.max ?? max)) return; if (!(await meSacaron())) location.reload(); }; db.on(P + 'pres', x => { pre = { ...(x || {}) }; }); setTimeout(() => db.on(P + 'slots', x => { sl = { ...(x || {}) }; cabe(); }), 2500); }
    db.on(P + 'lobby', x => { if (!x) return aviso('La mesa se cerró', 'Quien la armó la cerró.', 'Ir al inicio', goHome); const l = limpio.sala(x); if (!l) return rota(); L = l; putNames(); lobby(); faltan(); });
    db.on(P + 'mira', v => { if (v) recibir(v, true); else if (V) { salir(); lobby(); } });
    return true;
  }
  const otro = () => aviso('Entraste desde otro lado', 'La partida sigue en el otro navegador.', 'Seguir acá', () => location.reload());
  // Si el lugar deja de ser mío: o me sacaron, o lo liberaron para entrar desde otro celular, o la sala se cerró.
  db.on(P + 'slots/' + slot, async g => {
    if (g === db.uid || meVoy) return; if (g) return otro();
    if (await meSacaron()) { store.set('sala', null); queda(); return aviso('Te sacaron de la mesa', 'Quien la armó te sacó. Para jugar, armá otra mesa o pedile que arme una nueva.', 'Ir al inicio', goHome); }
    if (await db.get(P + 'host').catch(() => null)) return location.reload();
    aviso('La mesa se cerró', 'Quien la armó la cerró.', 'Ir al inicio', goHome);
  }, otro);
  show('espera');
  db.on(P + 'lobby', x => { if (!x) return; const l = limpio.sala(x); if (!l) return rota(); L = l; const p = L.seats.findIndex(z => z?.s === slot); if (!V) me = Math.max(p, 0); putNames(); lobby(); faltan(); });
  db.on(P + 'view/' + slot, v => { if (v) recibir(v); else if (V) { listo = 0; profile(); salir(); lobby(); } }, () => {});
  let nJug = 0; const mandar = async o => { const n = nJug++; await enLugar(db, P + 'acts/' + slot, n, 1, 2, JSON.stringify(o)); };
  send = a => { mandar({ a, v: V.v }).catch(() => { toast('No se pudo enviar. Probá de nuevo.'); nada(); }); };
  sendHabla = c => mandar({ s: c }).catch(() => {}); sentarme = p => mandar({ l: p }).catch(() => toast('No se pudo. Probá de nuevo.'));
  return true;
}
// ---------- La mesa en el servidor ----------
// El servidor reparte, arbitra y lleva el reloj. Acá solo se muestra lo que manda, revisado igual que siempre, y se le dice qué tocó cada uno.
const miSecreto = () => { let k = store.get('secreto', ''); if (!/^[0-9a-f]{48}$/.test(k)) store.set('secreto', k = servidor.secreto()); return k; }; // prueba que el lugar es de este celular. No sale de acá más que hacia el servidor
function enServidor(code) {
  room = code; let ya = false, k = 0, ultC = 0; const json = x => JSON.stringify(x);
  const FIN = {
    cerrada: () => { queda(); store.set('sala', null); aviso('Se fue el que armó la mesa', 'La mesa se borró. Armá una vos o pedile que te invite de nuevo.', 'Ir al inicio', goHome); },
    otro: () => aviso('Entraste desde otro lado', 'La partida sigue en la otra pestaña o ventana.', 'Seguir acá', () => location.reload()),
    fuera: () => { store.set('sala', null); queda(); aviso('Te sacaron de la mesa', 'Quien la armó te sacó. Para jugar, armá otra mesa o pedile que arme una nueva.', 'Ir al inicio', goHome); },
    noexiste: () => { if (store.get('sala') === code) { store.set('sala', null); queda(); } aviso('Esa mesa ya no existe', 'Pedí un link nuevo o armá otra mesa.', 'Ir al inicio', goHome); },
    llena: () => aviso('La mesa está llena', 'Hay demasiada gente mirando. Probá en un rato.', 'Probar de nuevo', () => location.reload()),
    vieja: () => aviso('Hay una versión nueva', 'Actualizá la página para seguir.', 'Actualizar', () => location.reload()),
  };
  M = servidor.entrar(code, { yo: miSecreto(), ...(/[#&?]mirar\b/.test(location.hash + location.search) ? { mira: true } : {}) }, {
    linea: on => { online = on; clearTimeout(offT); if (on) $('#sinRed').hidden = true; else offT = setTimeout(() => ($('#sinRed').hidden = false), 2500); },
    tarda: () => { if (!ya) sinConexion({ code: 'ws' }); },
    fin: x => { if (!meVoy) { limpiarMesa(); $('#sinRed').hidden = true; FIN[x](); } },
    soy: m => {
      const s = [0, 1, 2, 3].includes(m.s) ? m.s : -1; if (ya) return s === slot ? (profile(), mePresento()) : location.reload();
      ya = true; slot = s; mira = s < 0; document.body.dataset.mira = mira ? 1 : ''; store.set('sala', code); if (slot > 0 && !store.get('pj', null)) { mio.k = ['', 'zorro', 'abuela', 'tero'][slot]; store.set('pj', mio.k); }
      if (slot) $('#revancha').hidden = $('#aSala').hidden = true; else anfitrionServidor(); if (mira) $('#jugarYo').hidden = !!m.echado; if (azar !== code) show('espera'); profile(); putNames(); precarga(); mePresento();
    },
    quien: () => {},
    sala: m => {
      const l = limpio.sala(json(m.L)); if (!l) return rota(); L = l; if (!V) me = Math.max(0, L.seats.findIndex(z => z?.s === slot)); const o = {}; for (const i of [0, 1, 2, 3]) { const y = limpio.perfil(json(m.pj?.[i])); if (y) o[i] = y; } prof = o; pres = { ...[0, 1, 2, 3].map(i => !!m.pres?.[i]) };
      $('#ojos').hidden = !(m.ojos > 0); $('#ojos span').textContent = +m.ojos || 0; if (!slot && k !== L.k) { k = L.k; poner(); } putNames(); if (L.azar) enAzar(); lobby(); faltan(); if (V) status(V);
    },
    vista: m => { if (m.v) recibir(json(m.v), mira); else if (V) { listo = 0; profile(); salir(); lobby(); } },
    emo: m => { const p = L?.seats.findIndex(z => z?.s === m.s) ?? -1; if (m.s !== slot && p >= 0 && V && cfg.reacciones && [0, 1, 2, 3, 4].includes(m.n)) emote(pos(p), m.n); },
    chat: m => { const c = limpio.chat(json({ p: m.p, t: m.x })); if (!c || mira || !(m.id > ultC)) return; ultC = m.id; message(c, !m.viejo); },
    tope: () => aviso('Por hoy no se pueden empezar más partidas acá', 'Se jugó muchísimo desde esta mesa o desde esta red. Mañana se puede de nuevo.', 'Ir al inicio', () => { meVoy = true; location.href = location.pathname; }),
    no: () => nada(), libre: () => { if (!V) location.reload(); },
  });
  send = a => { if (!M.di({ t: 'jugada', a, v: V.v })) { toast('Sin conexión. Se vuelve a conectar solo.'); nada(); } };
  sendHabla = c => M.di({ t: 'dice', s: c }); sentarme = p => M.di({ t: 'lugar', p }) || toast('Sin conexión. Probá de nuevo.');
}
// Mesa que armó «Buscar partida»: no manda nadie. La revancha se juega si los dos quieren, y en el chat van solo las frases armadas.
function enAzar() {
  document.body.dataset.azar = 1; $('#soloHost').hidden = true; delete document.body.dataset.host; $('#aSala').hidden = true; $('#otroRival').hidden = false; const b = $('#revancha'), yo = L.otra.includes(slot), el2 = L.otra.some(x => x !== slot), esta = pres[1 - slot];
  b.hidden = mira; b.disabled = yo || !esta; b.textContent = 'Revancha'; const nota = !esta ? 'El otro se fue' : yo ? 'Esperando al otro' : el2 ? 'El otro quiere: dale' : ''; if (nota) b.append(el('small', '', nota)); b.onclick = async () => { if (!(await enPausa())) M.di({ t: 'otra' }); };
}
// Le prueba a la mesa qué jugador es, para que las luces de esta partida queden certificadas y los demás vean su perfil de verdad.
async function mePresento(n = 0) { if (mira || hist.invitado()) return; try { const d = await conBase(); await hist.dueno(); M.di({ t: 'quien', i: hist.yo(), p: await d.pase() }); } catch (e) { console.warn(e); const de = M; setTimeout(() => M === de && de && mePresento(n + 1), n < 4 ? 4000 * (n + 1) : 30000); } } // sin esto la partida no cuenta, para ninguno de los dos: se insiste mientras dure la mesa
function anfitrionServidor() {
  $('#soloHost').hidden = false; document.body.dataset.host = 1; $('#link').textContent = roomLink();
  const op = (t, x) => M.di({ t, ...x }) || toast('Sin conexión. Probá de nuevo.'), opciones = o => { store.set('opciones', { ...opts(), ...o }); if (!V) { listo = 0; profile(); } op('opciones', { o }); };
  $('#opcHost').onchange = () => { if (!V) opciones(opcionesElegidas()); };
  $('#modo').onclick = e => { const m = e.target.closest('button')?.dataset.modo; if (m && !V && m !== L.modo) opciones(conModo(m)); };
  $('#nivel').onchange = $('#nivel2').onchange = e => { const n = L.nivel = e.target.value; if (V && V.phase !== 'over' && L.lv && menor(L.lv, n) !== n) toast('Las luces de esta partida se cuentan con el nivel más fácil que usaste'); opciones({ nivel: n }); };
  $('#rotar').onclick = () => { if (!V) op('rotar'); };
  $('#empezar').onclick = async () => { if (!V && todosListos() && !(await enPausa()) && !V && M.di({ t: 'pj', y: miPerfil() })) op('empezar'); }; // primero el «Listo», que todavía puede estar por salir
  $('#reiniciar').onclick = () => dosReiniciar(o => op('reiniciar', { o }));
  $('#revancha').onclick = async () => { if (!(await enPausa())) op('revancha'); }; $('#aSala').onclick = () => op('asala'); $('#aSala2').onclick = () => { $('#ajustes').close(); if (V) op('asala'); };
  $('#offB').onclick = () => op('bots'); $('#offL').onclick = () => { for (const s of faltantes()) op('libera', { s }); toast('Lugar libre: que abra el link de nuevo'); }; $('#offS').onclick = () => dosToques($('#offS'), () => faltantes().forEach(sacar));
  sacar = s => { const n = nombreDe(s); if (op('sacar', { s }) === true) toast(`${n} ya no está en la mesa`); };
}
let sacar = () => {}, sentarme = () => {}, echando = 0, echT, pregunte = '';
// Lo que no tiene vuelta pide dos toques.
function dosToques(b, fn) { if (b.dataset.ok) { clearTimeout(+b.dataset.ok); delete b.dataset.ok; b.textContent = b.dataset.t; return fn(); } b.dataset.t = b.textContent; b.textContent = '¿Seguro? Tocá otra vez'; b.dataset.ok = setTimeout(() => { delete b.dataset.ok; b.textContent = b.dataset.t; }, 4000); }
// Salita: cada uno elige lo suyo y pone Listo; quien creó la sala empieza.
const listoDe = p => { const g = gente(p); return !g ? false : g.bot || (g.r === L.k && !g.off); };
const todosListos = () => L.seats.length === MODOS[L.modo].n && L.seats.every((x, p) => x && listoDe(p));
// Al llegar a una mesa de 2 contra 2 se elige equipo, si en los dos queda lugar. Se pregunta una vez; después se cambia tocando un lugar libre.
function eligeLado() {
  const D = $('#lado'), q = L.seats.findIndex(x => x?.s === slot), otro = [1, 2, 3].filter(p => p % 2 !== q % 2 && L.seats[p]?.s === undefined);
  if (!otro.length) { if (D.open) D.close(); pregunte = room; return; } if ((pregunte === room && !D.open) || $$('dialog[open]').some(x => x !== D)) return;
  pregunte = room; const con = t => [0, 1, 2, 3].filter(p => p % 2 === t && L.seats[p]?.s !== undefined && L.seats[p].s !== slot).map(p => nombreDe(L.seats[p].s));
  const op = [0, 1].map(t => { const n = con(t), r = con(1 - t), b = el('button', 'ld'), f = el('span', 'cs'); b.type = 'button'; f.innerHTML = [0, 1, 2, 3].filter(p => p % 2 === t && L.seats[p]?.s !== undefined && L.seats[p].s !== slot).map(p => cara(gente(p).k)).join('') + cara(mio.k);
    b.append(f, el('b', '', n.length ? 'Con ' + n.join(' y ') : 'En el otro equipo'), el('small', '', r.length ? 'Contra ' + r.join(' y ') : '')); b.onclick = () => { D.close(); if (t !== q % 2) sentarme(otro[0]); }; return b; });
  const h = op.map(b => b.outerHTML).join(''); if (!D.open || eligeLado.h !== h) { eligeLado.h = h; $('#ladoB').replaceChildren(...op); } if (!D.open) D.showModal();
}
function lobby() {
  if (V || !L || $('#espera').hidden) return;
  const m = MODOS[L.modo], n = m.n, host = !slot, sentado = L.seats.some(x => x?.s === slot), puedo = L.modo === '2g' && !host && !mira && sentado && !L.go;
  const silla = p => {
    const g = gente(p); if (!g) return `<div class="seat vacia"><div class="sp"></div><b>Falta tu rival</b><small></small></div>`;
    const ok = listoDe(p);
    return `<div class="seat${g.yo ? ' yo' : ''}${ok ? ' ok' : ''}"><div class="sp">${pj(g.k)}${g.bot ? '' : `<span class="trae"><img src="cartas/dorso-${MAZOS[g.m] || 'azul'}.webp" alt=""><i style="background:${MESAS[g.c] || MESAS.verde}"></i></span>`}${host && !g.bot && !g.yo ? `<button type="button" class="sacar${echando === L.seats[p].s ? ' si' : ''}" data-s="${+L.seats[p].s}" aria-label="Sacar de la mesa">${echando === L.seats[p].s ? '¿Sacar?' : '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'}</button>` : ''}</div><b></b><small>${g.bot ? 'Bot' : g.off ? 'Se fue' : ok ? 'Listo' : 'No listo'}</small>${!g.bot && !g.yo && limpio.id(g.i) ? `<button type="button" class="ver" data-i="${g.i}">Ver perfil</button>` : ''}${g.bot && puedo ? `<button type="button" class="aca" data-p="${p}">Sentarme acá</button>` : ''}</div>`;
  };
  const orden = n === 2 ? [me, 1 - me] : [me, (me + 1) % 4, (me + 2) % 4, (me + 3) % 4], html = n === 2 ? silla(orden[0]) + '<i>vs</i>' + silla(orden[1]) : `<div class="eq"><h3>${mira ? 'Equipo 1' : 'Nosotros'}</h3>${silla(orden[0])}${silla(orden[2])}</div><i>vs</i><div class="eq"><h3>${mira ? 'Equipo 2' : 'Ellos'}</h3>${silla(orden[1])}${silla(orden[3])}</div>`;
  const d = $('#duelo'); if (lobby.h !== html) { lobby.h = html; d.innerHTML = html; } d.className = n === 4 ? 'duelo d4' : 'duelo';
  const bs = [...d.querySelectorAll('.seat>b')], oo = n === 2 ? orden : [orden[0], orden[2], orden[1], orden[3]]; oo.forEach((p, i) => { const g = gente(p); if (g) bs[i].textContent = g.n || (g.yo ? 'Vos' : 'Sin nombre'); });
  if (puedo) eligeLado(); else if ($('#lado').open) $('#lado').close();
  const cupo = m.max - personas().filter(Boolean).length;
  const local = servidor.hay && !M; $('#nivF').classList.toggle('sinluz', local); $('#invitar').hidden = !host || cupo <= 0 || local; if (host && cupo > 0 && !local) ponCorto(); $('#invT').textContent = L.modo === '2b' ? 'Pasale el código o el link a tu compañero, o jugá con un bot al lado.' : L.modo === '2g' ? `Pasá el código o el link: ${cupo === 1 ? 'queda 1 lugar' : `quedan ${cupo} lugares`}. Si no se llena, juegan bots.` : 'O pasale el código o el link.';
  { const yo = hist.invitado() && !mira, sin = yo || mira || local ? '' : sinCuenta(); $('#mBar').hidden = !L.bar && !yo && !local && !sin; $('#mBar').textContent = local ? 'Sin conexión con el servidor: esta partida queda en tu historial, pero no suma luces.' : yo ? 'Estás de invitado: esta partida no le cuenta a nadie. Con cuenta, sí.' : sin || 'Mesa del bar: suma luces como cualquier otra.'; } $('#opcHost').hidden = $('#modoF').hidden = !host; $('#rotar').hidden = !host || L.modo !== '2g' || !personas().some(Boolean); $('#opcGuest').hidden = host; $('#share').hidden = !navigator.share; $('#copy').classList.toggle('quiet', !!navigator.share); $('.two').style.gridTemplateColumns = navigator.share ? '' : '1fr';
  $$('#modo button').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === L.modo));
  $('#masOpcS').textContent = `${L.flor ? 'Con' : 'Sin'} flor, falta ${L.falta === 'todo' ? 'por toda la partida' : 'hasta las buenas'}, ${({ no: 'sin perros', siempre: 'perros de cualquiera' })[L.perros] || 'perros del que pierde'}`;
  $('#opcGuest').textContent = `${m.t}, a ${L.target} puntos, ${L.flor ? 'con' : 'sin'} flor, ${({ no: 'sin perros', siempre: 'los perros los echa cualquiera' })[L.perros] || 'los perros los echa el que va perdiendo'}, falta ${L.falta === 'todo' ? 'por toda la partida' : 'hasta las buenas'}, ${L.time ? L.time + ' segundos por jugada' : 'sin límite de tiempo'}.${L.seats.some(x => x?.b) ? ` Bots: ${NIVELES[L.nivel]?.t.toLowerCase()}.` : ''}`;
  const yo = listo === L.k; $('#lSi').checked = yo; $('#lNo').checked = !yo; $('#listo').hidden = !sentado; $('#mirarYo').hidden = host || mira; $('#nivF').hidden = !host || L.modo === '1g'; $('#listo').parentElement.hidden = mira; $('.mio').hidden = mira;
  const b = $('#empezar'), f = L.seats.map((x, p) => p).filter(p => L.seats[p] && !listoDe(p)); b.hidden = !host; b.disabled = !todosListos();
  $('#falta').textContent = mira ? (L.go ? 'Entrando a mirar.' : 'Estás mirando. Cuando empiecen, vas a ver la mesa.') : L.go && !host ? 'Hay una partida en juego. Entrás cuando terminen.' : !sentado ? 'La mesa está completa. Esperá a que se libere un lugar.' : L.seats.length < n || L.seats.includes(null) ? 'Falta que entre tu rival.' : !f.length ? (host ? '' : `Están todos listos. Empieza ${nm(0)}.`) : f.length === 1 && f[0] === me ? 'Falta que pongas Listo.' : ((l) => `Falta${l.length > 1 ? 'n' : ''} ${l.slice(0, -1).join(', ')}${l.length > 1 ? ' y ' : ''}${l.at(-1)}.`)([...f.filter(p => p !== me).map(NM), ...(f.includes(me) ? ['vos'] : [])]);
}
$('#listo').onchange = () => { listo = $('#lSi').checked ? L.k : 0; profile(); lobby(); fx('turno'); };
const copy = async () => { try { await navigator.clipboard.writeText(roomLink()); toast('Link copiado'); } catch { $('#link').classList.add('ver'); getSelection().selectAllChildren($('#link')); toast('Copialo desde el recuadro'); } };
const share = () => (navigator.share ? navigator.share({ title: 'Truquito Oriental', text: 'Jugamos al truco', url: roomLink() }).catch(() => {}) : copy());
$('#share').onclick = share; $('#copy').onclick = copy; $('#share2').onclick = share;

// ---------- Mesa ----------
function fosforos(n, target) {
  const half = target / 2, L = ['M2 1V18', 'M2 18H18', 'M18 18V1', 'M18 1H2', 'M3.5 16.5L16.5 2.5'], H = [[2, 1], [18, 18], [18, 1], [2, 1], [16.5, 2.5]];
  const sq = k => { let s = ''; for (let i = 0; i < 5; i++) s += i < k ? `<path d="${L[i]}" stroke="#ecd9ae" stroke-width="2"/><circle cx="${H[i][0]}" cy="${H[i][1]}" r="1.9" fill="#d8402f"/>` : ''; return `<svg viewBox="0 0 20 20">${s || '<circle cx="10" cy="10" r="1.6" fill="currentColor" opacity=".3"/>'}</svg>`; };
  const group = a => Array.from({ length: half / 5 }, (_, i) => sq(Math.max(0, Math.min(5, n - a - i * 5)))).join('');
  return `<div style="display:contents">${group(0)}</div><div class="bn"></div>${group(half)}`;
}
let shown = [0, 0], lastEv = 0, game = 0, handNo = 0, q = [], qT, tricksKey = '';
function score(t, target) { // t: equipo
  const i = t === E.team(me) ? 0 : 1, n = shown[t], half = target / 2;
  $('#n' + i).textContent = n; const f = $('#f' + i); f.style.gridTemplateColumns = `repeat(${half / 5},${layout.pc ? 'minmax(0,26px)' : '19px'})`; f.innerHTML = fosforos(n, target);
  f.setAttribute('role', 'img'); f.setAttribute('aria-label', n >= half ? `${n - half} buenas` : `${n} malas`);
}
// Deja en el contenedor justo las cartas pedidas, sin volver a crear las que ya estaban (en iPhone eso las hacía parpadear).
function sinc(box, items, limpio) {
  if (limpio) box.replaceChildren();
  const ya = new Map([...box.children].map(e => [e.dataset.k, e])), van = items.map(({ k, h }) => { let e = ya.get(k); if (e) ya.delete(k); else { const t = document.createElement('template'); t.innerHTML = h; e = t.content.firstElementChild; e.dataset.k = k; } return e; });
  for (const e of ya.values()) e.remove(); van.forEach((e, i) => { if (box.children[i] !== e) box.insertBefore(e, box.children[i] || null); });
}
// Las cartas y los dorsos se bajan a la memoria al entrar a la sala, con reintentos: durante la partida no se le pide nada a internet.
async function bajar(u) {
  for (let n = 0; n < 6; n++) try {
    const r = await fetch(u, n > 1 ? { cache: 'reload' } : {}); if (!r.ok) throw Error(r.status); const b = await r.blob(); if (!/image/.test(b.type) || b.size < 200) throw Error('vacía');
    const x = URL.createObjectURL(b), i = new Image(); i.src = x; await i.decode(); listas.push(i); enMemoria[u] = x; return;
  } catch { await new Promise(z => setTimeout(z, 400 * 2 ** n)); }
}
function precarga() { return bajando ||= Promise.all([...[...E.DECK.map(c => `cartas/${c}.webp`), 'cartas/palos.webp'].map(bajar), bajarDorso()]); }
// Si aun así una imagen falla, abajo quedan el número y el palo, y se vuelve a intentar.
document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG' || !i.classList.contains('cf') && !i.classList.contains('mz')) return; i.classList.add('rota'); const n = +(i.dataset.n || 0); if (n < 8) { i.dataset.n = n + 1; setTimeout(() => { if (i.isConnected) { const c = i.closest('[data-k]')?.dataset.k; i.src = c && !/^d\d/.test(c) ? csrc(c) : i.src; } }, 500 * (n + 1)); } }, true);
document.addEventListener('load', e => e.target.classList?.remove('rota'), true);
// Vigía: una vez por segundo compara lo que se ve con lo que tendría que verse y, si falta algo, lo repara.
setInterval(() => {
  if (!V || $('#mesa').hidden || document.hidden) return; const box = $('#hand'), c = [...box.children]; let mal = c.length !== V.hand.length;
  if (!V.mira) for (const b of c) { const a = b.getAnimations?.() || []; for (const x of a) if (x.playState !== 'finished' && x.currentTime === vigia.get(b)) x.cancel(); vigia.set(b, a[0]?.currentTime); if (getComputedStyle(b).visibility === 'hidden' && !jugando) mal = true; }
  const m = V.tricks.reduce((t, x) => t + x.cards.filter(Boolean).length, 0); if ($$('#tricks .naipe,#tricks>.tk>img').length !== m) { tricksKey = ''; mal = true; }
  if (mal && !jugando) { console.warn('mesa reparada'); window.__rep = (window.__rep || 0) + 1; box.replaceChildren(); render(V); }
}, 1000);
const vigia = new WeakMap();
let jugando = null; // carta recién tirada, a la espera de que la mesa la confirme
function anotaQueda(v) {
  if (v.mira || !room || tuto.enMesa()) return; const sigue = v.phase !== 'over', q = store.get('queda', {}); pestaña(sigue && room);
  if (sigue ? q.c !== room || q.m || !(q.h - Date.now() > (L?.azar ? 5e4 : 18e6)) : q.c === room) queda(sigue && room, L?.azar ? .02 : L?.time ? 6 : 48);
}
function render(v) {
  const prev = V, fresh = !prev || v.game !== game, newHand = fresh || v.handNo !== handNo;
  if (prev && v.v < prev.v && v.game === game) return;
  const cambia = me !== v.me || prev?.n !== v.n; V = v; me = v.me; if (!jugando || v.v !== jugando.v) busy = false; show('mesa'); anotaQueda(v); if (cambia) { putNames(); layout(); } faltan();
  // Quien entra a una mano empezada no escucha de nuevo lo que ya pasó. Pero la flor de la primera mano viene junto con el reparto: esa se anuncia siempre.
  const arranca = v.handNo === 1 && v.phase === 'play' && v.tricks.length === 1 && v.tricks[0].cards.every(c => !c);
  if (fresh) { q = []; clearTimeout(qT); qT = null; sonando = null; lastEv = prev || arranca ? 0 : (v.ev.at(-1)?.id || 0); clearSay(); }
  const news = v.ev.filter(e => e.id > lastEv); if (news.length) lastEv = news.at(-1).id;
  if (newHand && !fresh) { q = []; clearTimeout(qT); qT = null; sonando = null; clearSay(); }
  game = v.game; handNo = v.handNo; q.push(...news);
  shown = v.score.slice(); for (const e of q) if (e.k === 'pts') shown[e.p] -= e.n;
  [0, 1].forEach(p => score(p, v.cfg.target));

  // Cartas
  const my = !v.mira && v.phase === 'play' && (v.word === me || !!v.ask), cuatro = v.n === 4, P4 = Array.from({ length: v.n }, (_, p) => p), hand = $('#hand');
  if (newHand || (jugando && !v.hand.includes(jugando.c)) || (jugando && v.v !== jugando.v)) { if (jugando) hold = v.hand.includes(jugando.c) ? null : jugando.r; jugando = null; }
  const fromHand = hold; hold = null;
  const destapa = prev?.ciego && !v.ciego && !newHand;
  sinc(hand, v.mira || v.ciego ? (v.shown[0] || v.hand).map((c, i) => ({ k: c || 'd' + i, h: c ? `<span class="suelta vis"><img class="cf" decoding="sync" src="${csrc(c)}" alt="${cname(c)}">${chapa(c)}</span>` : `<img class="mz suelta" decoding="sync" src="${dorso()}" alt="">` }))
    : v.hand.map(c => ({ k: c, h: `<button data-a="carta:${c}" aria-label="Jugar ${cname(c)}"><span class="vis"><img class="cf" decoding="sync" src="${csrc(c)}" alt="">${chapa(c)}</span></button>` })), newHand);
  for (const b of hand.children) if (b.dataset.a) { b.disabled = !v.legal.includes(b.dataset.a); b.style.visibility = jugando?.c === b.dataset.k ? 'hidden' : ''; }
  const salen = {};
  for (const p of P4) if (p !== me) { const oc = $('#oc' + pos(p)), sh = v.shown[p] || (v.mate && !v.ciego && p === (me + 2) % 4 ? v.mate : null); oc.classList.toggle('open', !!sh); salen[p] = (oc.lastElementChild || oc).getBoundingClientRect();
    sinc(oc, sh ? sh.map(c => ({ k: c, h: `<span class="vis"><img class="cf" decoding="sync" src="${csrc(c)}" alt="${cname(c)}">${chapa(c)}</span>` })) : Array.from({ length: v.cnt[p] }, (_, i) => ({ k: 'd' + i, h: `<img class="mz" decoding="sync" src="${dorso()}" alt="">` })), newHand); }
  if (destapa) { if (canAnim()) [...hand.children, ...(cuatro ? $$('#oc1>*') : [])].forEach((x, i) => x.animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 260, delay: i * 70, fill: 'backwards' })); fx('reparto'); miMano(); }
  const fuera = p => !!v.fuera?.[p]; for (const p of P4) $('#pl' + pos(p))?.parentElement.classList.toggle('fuera', fuera(p)); $('#me').classList.toggle('fuera', fuera(me));
  const key = v.game + '.' + v.handNo; if (key !== tricksKey) { if (prev && !fresh && tricksKey) recoger(); tricksKey = key; $('#tricks').innerHTML = '<div class="tk"></div>'.repeat(3); }
  v.tricks.forEach((t, i) => {
    const d = $('#tricks').children[i], cl = p => 'p' + pos(p), suya = p => d.querySelector(':scope>.' + cl(p));
    for (const p of P4.map((_, k) => (t.lead + k) % v.n)) { const c = t.cards[p]; if (c && !suya(p)) { d.insertAdjacentHTML('beforeend', `<div class="naipe ${cl(p)}"><img class="cf" decoding="sync" src="${csrc(c)}" alt="${cname(c)}">${chapa(c)}</div>`); if (prev) fly(d.lastElementChild, p === me ? fromHand : salen[p], p === me ? 6 : -8); } }
    if (cuatro) baza(d, i, t, v);
    if (t.win !== null) { if (t.win === 'x' && !d.classList.contains('done')) d.insertAdjacentHTML('beforeend', '<span>Parda</span>'); d.classList.add('done'); for (const p of P4) { const im = suya(p); im?.classList.toggle('top', t.top === p); im?.classList.toggle('lose', t.win !== 'x' && t.top !== p); } }
  });
  if (cuatro) pila(v);
  for (const p of P4) if (p !== me) { const i = pos(p), think = v.phase === 'play' && v.word === p && !fuera(p) ? 'piensa' : 0; if (base[i] !== think) { base[i] = think; if (!$(`#pj${i} .pj:not(.n,.piensa)`)) setMood(i, think); } }
  clock(v);
  $('#muestra').src = csrc(v.muestra); $('#mch').innerHTML = chapa(v.muestra); $('#muestra').alt = 'Muestra: ' + cname(v.muestra);
  const da = (v.mano + v.n - 1) % v.n; // el que repartió
  $('#deck').className = cuatro ? 'd' + pos(da) : v.mano === me ? 'rival' : ''; $('#mesa').classList.toggle('pie', !cuatro && v.mano !== me);
  $('#rol').innerHTML = '<b></b><small></small>'; $('#rol b').textContent = v.mira ? '' : v.mano === me ? 'Sos mano' : cuatro ? (da === me ? 'Sos pie' : '') : 'Sos pie'; $('#rol small').textContent = da === me && !v.mira ? 'Repartiste vos' : `Repartió ${nm(da)}`;
  if (cuatro) for (const p of P4) { const x = $('#pl' + pos(p)); if (!x) continue; x.classList.toggle('word', v.phase === 'play' && v.word === p); x.classList.toggle('mio', mine(p)); x.querySelector('i').hidden = v.mano !== p; x.classList.toggle('dio', da === p); x.querySelector('em').hidden = !v.sung?.[p]; }
  if (newHand) { deal(); miMano(); }
  $('#s0').classList.toggle('word', v.word !== null && mine(v.word)); $('#s1').classList.toggle('word', v.word !== null && !mine(v.word));
  [0, 1].forEach(i => ($('#fl' + i).hidden = cuatro || !v.sung?.[seatAt(i)]));
  $('#habla').hidden = !cuatro || v.mira || (!layout.pc && !!v.ask); if (!!v.ask !== hayAsk) { hayAsk = !!v.ask; askAt = Date.now(); } $('#resp').hidden = cuatro && !layout.pc && !v.ask; if (!cuatro) $('#jugadas').hidden = true;
  status(v); actions(v, my);
  if (my && prev && !myP && !news.length) fx('turno');
  if (my && prev && !myP && cfg.vibrar) navigator.vibrate?.(40); myP = my;
  if (v.phase !== 'over') { $('#fin').hidden = true; if (fin) { fin = 0; clearTimeout(rpT); base[0] = 0; [0, 1, 2, 3].forEach(i => setMood(i, base[i])); } }
  if (!qT) pump(); else libre(); if (v.phase === 'over' && !qT) finish();
}
let myP = false;
// De a cuatro cada uno apila sus cartas adelante. Tocando la mesa se ve lo jugado en esta mano y en la anterior.
let antes = null, estaMano = null;
const chapa = c => !limpio.esCarta(c) ? '' : `<b class="chapa palo-${c[0]}">${c.slice(1)}<i></i></b>`; // número y palo, para leer la carta aunque quede abajo
function baza(d, i, t, v) { d.classList.toggle('vieja', i < v.tricks.length - 1 && v.tricks[i + 1].cards.some(Boolean)); }
function pila(v) {
  const k = v.game + '.' + v.handNo; if (estaMano && estaMano.k !== k) antes = estaMano; estaMano = { k, tricks: v.tricks, muestra: v.muestra };
  if (!$('#jugadas').hidden) verJugadas();
}
function verJugadas() {
  const fila = (m, tit) => { if (!m) return ''; const l = m.tricks.filter(t => t.cards.some(Boolean)); if (!l.length) return '';
    return `<h3>${tit}</h3><div class="mu"><img class="cf" src="${csrc(m.muestra)}" alt=""><span>Muestra</span></div>` + l.map((t, i) => `<div class="fj"><b>${['Primera', 'Segunda', 'Tercera'][i]}</b>${Array.from({ length: 4 }, (_, k) => (t.lead + k) % 4).map(p => `<figure class="${t.top === p ? 'top' : ''} ${mine(p) ? 'mio' : ''}">${t.cards[p] ? `<img class="cf" src="${csrc(t.cards[p])}" alt="${cname(t.cards[p])}">` : '<img class="nada" alt="">'}<figcaption data-p="${p}"></figcaption></figure>`).join('')}${t.win === 'x' ? '<em>Parda</em>' : ''}</div>`).join(''); };
  const c = $('#jugadas>div'); c.innerHTML = fila(estaMano, 'Esta mano') + fila(antes, 'Mano anterior') || '<p>Todavía no se jugó nada.</p>';
  c.querySelectorAll('[data-p]').forEach(x => (x.textContent = +x.dataset.p === me && !mira ? 'Vos' : NM(+x.dataset.p)));
}
// Animaciones cortas y solo con transform, para que no trabe en el celular.
let hold = null;
const canAnim = () => cfg.anim && !quiet.matches && Element.prototype.animate;
function fly(el, from, rot, delay = 0, ms = 260) {
  if (!from || !canAnim()) return;
  const to = el.getBoundingClientRect(); if (!to.width) return;
  const x = from.left + from.width / 2 - to.left - to.width / 2, y = from.top + from.height / 2 - to.top - to.height / 2;
  el.animate([{ transform: `translate(${x}px,${y}px) scale(${Math.min(1.25, from.height / to.height) || 1}) rotate(${rot}deg)` }, { transform: getComputedStyle(el).transform }], { duration: ms, delay, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
}
function recoger() {
  if (!canAnim()) return; const t = $('#tricks'), l = [...t.querySelectorAll('.tk>*')].filter(e => e.tagName !== 'SPAN'); if (!l.length) return;
  const m = $('#dejadas'), z = m.getBoundingClientRect(), a = $('.dk .mz').getBoundingClientRect();
  for (const e of l) { const i = e.matches('img') ? e : e.querySelector('img'), r = i.getBoundingClientRect(), c = i.cloneNode(); c.className = 'cf'; c.style.cssText = `left:${r.left - z.left}px;top:${r.top - z.top}px;width:${r.width}px`; m.append(c);
    c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${a.left + a.width / 2 - r.left - r.width / 2}px,${a.top + a.height / 2 - r.top - r.height / 2}px) scale(.7) rotate(20deg)`, opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).onfinish = () => c.remove(); setTimeout(() => c.remove(), 500); }
}
function deal() {
  fx('reparto'); if (!canAnim()) return;
  const from = $('.dk .mz').getBoundingClientRect(), box = V.n === 4 ? { left: from.left, top: from.top, width: from.width, height: from.width * 1.1 } : { left: from.left, top: from.top, width: from.width * .5, height: from.height };
  if (V.n === 2) $('.dk .mz').animate([{ transform: 'none' }, { transform: 'translateX(-7px) rotate(-3deg)' }, { transform: 'translateX(6px) rotate(3deg)' }, { transform: 'none' }], { duration: 260 });
  const n = V.n, paso = n === 4 ? 48 : 85;
  for (let k = 0; k < n; k++) { const p = (V.mano + k) % n; (p === me ? $$('#hand>*') : $$(`#oc${pos(p)}>*`)).forEach((el, i) => fly(el, box, p === me ? -25 : 25, 200 + (i * n + k) * paso, 240)); }
  $('#muestra').animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 200, delay: 740, fill: 'backwards' });
}
// Reloj: la barra la mueve el navegador; el número se toca una vez por segundo.
let endAt = 0, lastSeg = null, barA;
function clock(v) {
  barA?.cancel(); endAt = v.left && v.phase === 'play' ? (v.recibido ??= Date.now()) + v.left * 1000 : 0; lastSeg = null;
  $('#reloj').classList.toggle('r', !(v.word === me || v.ask)); $('#seg').textContent = ''; $('#seg').className = '';
  const t = v.cfg.time; if (endAt && Element.prototype.animate) barA = $('#reloj i').animate([{ transform: `scaleX(${Math.min(1, (endAt - Date.now()) / 1000 / t)})` }, { transform: 'scaleX(0)' }], { duration: Math.max(1, endAt - Date.now()) });
}
setInterval(() => {
  if (!endAt) return; const n = Math.max(0, Math.min(V.cfg.time, Math.ceil((endAt - Date.now()) / 1000))); if (n === lastSeg) return; lastSeg = n;
  $('#seg').textContent = n; $('#seg').className = n <= 10 ? 'ya' : ''; if ((V.word === me || V.ask) && n <= 5 && n > 0) fx('turno');
}, 250);
// Por qué la falta vale lo que vale: a quién se mira, y si le falta para las buenas o para ganar.
function porFalta(v) {
  const [x, y] = v.score, n = E.falta(v), t = y > x ? 1 : 0, c = v.n === 4, mio = !v.mira && E.team(me) === t, f = n === 1 ? 'falta' : 'faltan';
  const q = x === y ? `les ${f} a los dos${c ? ' equipos' : ''}` : mio ? `${c ? 'nos' : 'te'} ${f}` : c ? `les ${f} a ${v.mira ? $('.nom' + t).textContent : 'ellos'}` : `le ${f} a ${nm(t)}`;
  return `${n === 1 ? 'el punto' : `los ${n} puntos`} que ${q} para ${v.cfg.fb && Math.max(x, y) < v.cfg.target / 2 ? 'las buenas' : 'ganar'}`;
}
function status(v) {
  const my = v.word === me && !v.mira, c = v.n === 4; let a = '', b = '';
  if (v.phase === 'end') { const g = v.end.win === E.team(me); a = v.mira ? `Mano para ${c ? $(g ? '.nom0' : '.nom1').textContent : nm(v.end.win)}` : c ? (g ? 'Ganamos la mano' : 'Ganaron ellos') : g ? 'Ganaste la mano' : `Ganó ${rv()}`; b = tuto.enMesa() ? '' : 'Se reparte de nuevo enseguida'; if ((v.pn ?? null) !== null) { a = `${v.pn === me && !v.mira ? 'Echaste' : NM(v.pn) + ' echó'} los perros`; b = 'Se reparte y se juega a ciegas'; } else if ((v.pq ?? null) !== null) { const yo = v.pq === me && !v.mira; a = yo ? '¿Siguen tirados los perros?' : `${NM(v.pq)} tiene los perros tirados`; b = yo ? 'Si no contestás, se levantan' : 'Está viendo si los deja o los levanta'; } else if (v.baja) b = 'Se levantaron los perros'; }
  else if (v.phase === 'play' && v.ask) {
    const k = v.ask.k, by = v.ev.filter(e => e.k === k && !mine(e.p)).at(-1)?.p, y = v.ask.yes === 'todo' ? 'la partida' : pl(v.ask.yes), si = c ? 'quieren' : 'querés';
    if (k === 'flor' && v.ask.mia) { a = `${c && by !== undefined ? NM(by) + ' dijo' : 'Te dijo'} “la mía es flor”`; b = 'Decilo vos también y se cuentan al final, o subila.'; }
    else if (k === 'flor') { a = c ? 'Los dos equipos tienen flor' : ASK.flor; b = 'Si los dos aceptan, se cuentan al final. O subila.'; }
    else if (k === 'perros') { a = `${v.per ? `Perros de ${nm(v.per.by)}` : 'Perros'}: ${v.ask.flor ? 'en ley' : 'a punto'}`; b = v.ask.flor ? `Si ${c ? 'ellos también tienen' : 'él también tiene'} flor: querer es por la partida, pasar le${c ? 's' : ''} da 3` : `Van el truco por 2 y la falta: ${porFalta(v)}`; }
    else { a = c && by !== undefined ? ASK[k].replace('Te', NM(by)) : ASK[k]; b = `Si ${si}, ${k !== 'falta' ? y : v.ask.yes > E.falta(v) ? y + ', lo que ya se había cantado' : porFalta(v)}. Si no, ${v.ask.no}.` + (['truco', 'retruco', 'vale4'].includes(k) && v.legal.includes('envido') ? ' O tocá envido, que va primero.' : ''); }
  } else if (v.phase === 'play' && my) { a = 'Te toca'; b = v.florFin ? 'Las flores se cuentan al final' : v.truco > 1 ? `La mano vale ${v.truco}` : 'Jugá una carta, tocá o gritá'; }
  else if (v.phase === 'play') { const f = v.ev.filter(e => ['flor', 'cfe', 'cf', 'cfr', 'florquiero', 'achico'].includes(e.k)).at(-1), falta = !v.florFin && f && (f.k === 'flor' ? f.m : f.k.startsWith('cf')), ya = v.ev.reduce((n, e) => n + ({ envido: 2, real: 3 }[e.k] || 0), 0); a = v.turn !== v.word || falta ? (c ? `Contesta ${nm(v.word)}` : 'Esperando respuesta') : `Juega ${nm(v.word)}`; b = v.florFin ? 'Las flores se cuentan al final' : v.turn !== v.word && v.ev.at(-1)?.k === 'falta' ? (ya > E.falta(v) ? `Van ${ya} puntos, lo que ya se había cantado` : `Van ${porFalta(v)}`) : v.truco > 1 ? `La mano vale ${v.truco}` : ''; }
  if (v.phase === 'play' && !v.mira && v.ciego) { a = `Contesta ${nm(v.word)}`; b = `Jugás a ciegas hasta que ${c ? 'contesten' : 'conteste'}`; }
  if (v.phase === 'play' && !v.mira && !v.ask && v.fuera?.[me]) { a = 'Te fuiste al mazo'; b = `Sigue solo ${nm((me + 2) % 4)}`; }
  if (v.phase === 'play' && escuchando()) { const l = [sonando, ...q].filter(e => e && canto(e)), t = l.find(e => e.k === 'tanto'), f = l.find(e => e.k === 'flor'); a = t ? 'Se cantan los tantos' : f ? `${NM(f.p)} ${f.p === me && !v.mira ? 'tenés' : 'tiene'} flor` : a; b = t ? 'Empieza el mano' : f ? 'No hay envido' : b; }
  $('#st strong').textContent = a; $('#st span').textContent = b;
}
function actions(v, my) {
  const L = v.legal, can = a => (L.includes(a) ? '' : 'disabled');
  const fl = v.ask && ['flor', 'cfe', 'cf', 'cfr'].includes(v.ask.k), so = v.ask?.k === 'flor', pe = v.ask?.k === 'perros';
  const si = $('#resp .yes'), no = $('#resp .no'), ta = v.ask?.flor ? 'flor' : 'falta';
  $('#resp').classList.toggle('una', so); $('#ctl').classList.toggle('per', pe); $$('#resp .per').forEach(b => (b.hidden = !pe));
  si.dataset.a = pe ? 'pqq' : so ? 'flor' : 'quiero'; no.dataset.a = pe ? 'ppp' : 'noquiero'; $$('#resp button').forEach(b => (b.disabled = !L.includes(b.dataset.a)));
  si.textContent = so ? 'La mía es flor' : fl ? 'Con flor quiero' : pe ? 'Quiero y quiero' : 'Quiero'; no.textContent = fl ? 'Con flor me achico' : pe ? 'Paso y paso' : 'No quiero';
  if (pe) { $('#resp [data-a=pqp]').textContent = `Quiero la ${ta}, paso el truco`; $('#resp [data-a=ppq]').textContent = `Paso la ${ta}, quiero el truco`; }
  const tr = v.legal.find(a => ['truco', 'retruco', 'vale4'].includes(a)) || ['truco', 'truco', 'retruco', 'vale4', 'vale4'][Math.min(4, v.truco)];
  const B = (a, t, c = '') => `<button data-a="${a}" class="${c}" ${can(a)}>${t}</button>`;
  const first = v.phase === 'end' && v.pq === me && !v.mira && L.includes('perros') ? [B('perros', 'Siguen tirados', 'perr'), '<button data-a="levantar" class="perr">Los levanto</button>'] : L.includes('perros') && v.phase === 'end' ? [B('perros', 'Echar los perros', 'perr')] : v.flor ? [...(so ? [] : [B('flor', 'Flor', 'call')]), B('cfe', 'Con flor envido'), B('cf', 'Contra&shy;flor'), B('cfr', 'Contra&shy;flor al resto')]
    : [B('envido', 'Envido'), B('real', 'Real envido'), B('falta', 'Falta envido'), ...(v.cfg.flor ? [B('flor', 'Flor')] : [])];
  const h = `<div>${first.join('')}</div><div>${B(tr, { truco: 'Truco', retruco: 'Retruco', vale4: 'Vale cuatro' }[tr])}<button data-pts class="mine">Tus puntos</button>${B('mazo', v.n === 4 ? 'Al mazo' : 'Irse al mazo')}</div>`; if (actions.h !== h) { actions.h = h; $('#acts').innerHTML = h; }
}
const nada = () => { busy = false; jugando = null; if (V) render(V); }; // la jugada no salió: la carta vuelve a la mano
let hablaAt = 0, askAt = 0, hayAsk = false;
$('#table').addEventListener('click', e => { if (V?.n !== 4 || e.target.closest('button,#jugadas')) return; verJugadas(); $('#jugadas').hidden = false; });
$('#deck').title = 'Tocá la mesa para ver lo que se jugó';
$('#jugadas').onclick = e => { e.stopPropagation(); $('#jugadas').hidden = true; };
$('#habla').innerHTML = Object.entries(HABLA).map(([k, t]) => `<button data-h="${k}">${t.replace(/[¡!]/g, '')}</button>`).join('');
// Jugando a ciegas (echó los perros) todavía no vio sus cartas: el botón de los puntos le contesta con una de estas.
const A_CIEGAS = ['Aún no…', 'Tené fe', 'No espíes', 'Ni idea, bo', 'Sorpresa']; let aCiegas = 0;
$('#mesa').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !V) return;
  if (V.n === 4 && !layout.pc && b.closest('#resp') && Date.now() - askAt < 450) return; // recién apareció: que no se toque sin querer
  if (b.dataset.a && V.phase === 'play' && escuchando()) return;
  if (b.dataset.h) { if (V.phase === 'play' && Date.now() - hablaAt > 700) { hablaAt = Date.now(); sendHabla(b.dataset.h); } return; }
  if (b.dataset.a === 'mazo' && V.n === 4 && !b.dataset.ok) { b.dataset.ok = 1; b.textContent = V.fuera?.[(me + 2) % 4] ? '¿Al mazo?' : V.pie ? '¿Se van los dos?' : '¿Te vas vos solo?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Al mazo'; } }, 3000); return; }
  if (b.dataset.a === 'perros' && V.pq !== me && !b.dataset.ok) { b.dataset.ok = 1; b.textContent = '¿A ciegas? Tocá otra vez'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Echar los perros'; } }, 2600); return; }
  if (b.dataset.a && !busy && (V.legal.includes(b.dataset.a) || (b.dataset.a === 'levantar' && V.pq === me))) {
    busy = true; if (b.dataset.a.startsWith('carta')) { jugando = { c: b.dataset.k, v: V.v, r: b.getBoundingClientRect() }; b.style.visibility = 'hidden'; }
    const v0 = V.v; setTimeout(() => { if (busy && V?.v === v0) nada(); }, 6000);
    send(b.dataset.a);
  }
  if ('pts' in b.dataset) { b.textContent = V.ciego || V.pts == null ? A_CIEGAS[(aCiegas++) % A_CIEGAS.length] : V.flor ? `${V.pts} de flor` : `${V.pts} de envido`; clearTimeout(b.vuelve); b.vuelve = setTimeout(() => { if (b.isConnected) b.textContent = 'Tus puntos'; }, 2500); }
});

// Los cantos se muestran de a uno, aunque lleguen juntos.
const sayT = [];
function clearSay() { [0, 1, 2, 3].forEach(i => ($('#say' + i).innerHTML = '')); $('#gain').innerHTML = ''; }
// Cada asiento dice una cosa por vez, y mientras hay un cartel grande en el centro lo demás espera.
const hasta = [0, 0, 0, 0]; let cartel = 0;
function turno(i, fn, n = 0) { const f = Math.max(hasta[i], cartel) - Date.now(); if (f <= 0) fn(); else if (n < 60) setTimeout(() => V && turno(i, fn, n + 1), f + 30); }
const charlita = (i, t, ms) => turno(i, () => bubble(i, t, ms, true));
function despejar(ms) { cartel = Date.now() + ms; for (const k of [0, 1, 2, 3]) { $('#say' + k).replaceChildren(); $('#emo' + k).replaceChildren(); hasta[k] = 0; } }
function bubble(i, t, ms = 2000, ch = false) { hasta[i] = Date.now() + Math.min(ms, 1500); $('#emo' + i).replaceChildren(); const el = $('#say' + i), s = document.createElement('span'); s.textContent = t; el.classList.toggle('ch', ch); el.classList.toggle('dc', !ch && String(t).length > 16); el.replaceChildren(s); clearTimeout(sayT[i]); sayT[i] = setTimeout(() => el.replaceChildren(), ms); }
// Mientras se están diciendo cosas no se puede contestar: primero se escucha todo, en orden, y después se prenden los botones.
const canto = e => !['carta', 'dice', 'emo'].includes(e.k); let sonando = null;
const escuchando = () => (sonando && canto(sonando)) || q.some(canto);
function libre() { const o = !!escuchando(); if (o === libre.o) return; libre.o = o; $('#ctl').classList.toggle('escucha', o); $('#hand').classList.toggle('escucha', o); if (V) { status(V); if (!o) clock(V); } }
function pump() {
  const e = sonando = q.shift() || null; libre(); if (!e) { qT = null; if (V.phase === 'over') finish(); return; }
  const pts = e.k === 'pts', i = pts ? (e.p === E.team(me) ? 0 : 1) : pos(e.p), c = V.n === 4, P4 = Array.from({ length: V.n }, (_, p) => p); let wait = 60; const adorno = cfg.dichos ? dicho(e, V) : '';
  if (e.k === 'dice') { if (cfg.labia || !V.bots?.[e.p] || Object.values(HABLA).includes(e.t)) { charlita(i, e.t, Math.max(2600, 1300 + e.t.length * 60)); anotar(e.p, e.t); mood(i, 'habla', 1200); wait = 700; } }
  else if (e.k === 'emo') { if (cfg.reacciones) emote(i, e.n); }
  else if (e.k === 'carta') { fx('carta'); jugada(i, e.r); }
  else if (e.k === 'pts') {
    despejar(1500);
    shown[e.p] += e.n; score(e.p, V.cfg.target); wait = 1550;
    const s = document.createElement('span'); s.className = i ? 'r' : ''; s.textContent = `${pl(e.n)} para ${V.mira ? $('.nom' + i).textContent : c ? (i ? 'ellos' : 'nosotros') : i ? rv() : 'vos'}` + ({ flor: ' por la flor', envido: ' por el envido' }[e.why] || ''); $('#gain').replaceChildren(s); setTimeout(() => s.remove(), 1500); fx(i ? 'mal' : 'bien'); for (const p of P4) if (E.team(p) === e.p) mood(pos(p), 'feliz', 1500); else if (e.n > 1) mood(pos(p), e.n > 2 ? 'triste' : 'enojo', 1500);
  } else if (e.k === 'tarde') {
    const s = document.createElement('span'); s.className = mine(e.p) ? '' : 'r'; s.textContent = e.n >= 3 ? 'Se terminó el tiempo' : `${NM(e.p)}: advertencia ${e.n} de 3`; $('#gain').replaceChildren(s); setTimeout(() => s.remove(), 2600); fx('mal'); wait = 900;
  } else if (e.k === 'tanto') { mood(i, 'habla', 900); bubble(i, e.n === null ? adorno || 'Son buenas' : e.f ? `${e.n} de flor` : e.n, 2600); wait = 1150; }
  else if (['flor', 'cfe', 'cf', 'cfr'].includes(e.k)) { mood(i, 'lucite', 2400); florida(i, e.m ? '¡La mía es flor!' : adorno || SAY[e.k]); fx('flor'); wait = 2500; }
  else if (e.k === 'perros') { mood(i, 'risa', 2600); florida(i, PERROS(), '🐕'); fx('canto'); wait = 2900; }
  else if (e.k === 'enley' || e.k === 'apunto') { const t = e.k === 'enley' ? 'En ley' : 'A punto'; bubble(i, e.r ? `${t}: ${RTA[e.r]}` : t, e.r ? 3000 : 1700); mood(i, 'habla', 900); fx('canto'); wait = e.r ? 2300 : 1100; }
  else { bubble(i, adorno || SAY[e.k], adorno ? 3000 : 2000); mood(i, 'habla', 900); fx('canto'); wait = adorno ? 1300 : 850; }
  qT = setTimeout(pump, wait);
}
let rpT;
// Los personajes reaccionan solo a lo que ya está en la mesa, para no delatar cartas.
function empuje(i, y, k = 1.05, x = 0) { if (canAnim()) $$(`[data-pj="${i}"]`).forEach(d => d.animate([{ transform: 'none' }, { transform: `translate(${x}px,${y}px) scale(${k})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.5,.5,1)', composite: 'add' })); }
function jugada(i, r = 0) {
  empuje(i, [-9, 9, 0, 0][i], 1.05, [0, 0, -9, 9][i]); const p = seatAt(i), los = m => { for (let q = 0; q < V.n; q++) if (E.team(q) !== E.team(p)) mood(pos(q), m, 1400); };
  if (r >= 15) { mood(i, 'lucite', 1700); los('enojo'); if (canAnim()) $('#table').animate([{ transform: 'none' }, { transform: 'translate(3px,2px)' }, { transform: 'translate(-3px,-1px)' }, { transform: 'none' }], { duration: 240 }); }
  else if (r >= 11) { mood(i, 'feliz', 1400); los('triste'); }
  else if (r && r <= 3) mood(i, 'piensa', 1100);
}
// Al recibir la mano reacciona tu personaje, y solo en tu pantalla.
function miMano() {
  if (V.mira || V.ciego) return;
  const m = V.muestra, r = Math.max(...V.all.map(c => E.rank(c, m)));
  setTimeout(() => { if (V?.phase === 'play') { if (V.flor || r >= 17) mood(0, 'risa', 1500); else if (r >= 13) mood(0, 'feliz', 1500); else if (r <= 7) mood(0, 'triste', 1500); } }, 1000);
}

// La flor se canta sola, así que se avisa en grande a los dos.
let florT;
function florida(i, t, ico) { // con ico, el mismo cartel sirve para los perros
  despejar(ico ? 2900 : 2500);
  const b = $('#florB'); clearTimeout(florT);
  b.className = ico ? 'perros' : t.length > 16 ? 'largo' : ''; b.innerHTML = `<i>${ico || '🌸'}</i><b></b><span></span>`; b.children[1].textContent = t; b.children[2].textContent = (i || V.mira ? `${ico ? (V.per && V.per.by === seatAt(i) ? 'Dejó los perros' : 'Echó los perros') : 'Cantó'} ${nm(seatAt(i))}` : ico ? (V.per?.by === me ? 'Dejaste los perros' : 'Echaste los perros') : 'Cantaste vos'); b.hidden = false;
  if (canAnim()) for (let n = 0; n < 12; n++) {
    const p = document.createElement('em'); p.textContent = ico ? (n % 3 ? '🐾' : '🐕') : n % 3 ? '🌸' : '🌺'; p.style.left = 4 + n * 8 + '%'; b.append(p);
    p.animate([{ transform: 'translateY(-70px) rotate(0)', opacity: 1 }, { transform: `translate(${(n % 2 ? 1 : -1) * 26}px,${b.parentElement.clientHeight + 30}px) rotate(${n % 2 ? 220 : -220}deg)`, opacity: .9 }], { duration: 1500 + (n * 37 % 5) * 160, delay: n * 53 % 420, easing: 'ease-in', fill: 'both' });
  }
  florT = setTimeout(() => { b.hidden = true; b.innerHTML = ''; }, ico ? 2900 : 2500);
}
// Lo que sumó esta partida, cómo quedó parado y cuánto falta para el próximo rango.
function finLuces(i, R) {
  const B = $('#finL'), z = hist.guardada(i); B.replaceChildren(); B.className = ''; B.hidden = false;
  if (!z) return hist.invitado() ? B.append(el('p', 'nota', 'Jugaste de invitado: esta partida no suma luces.')) : void (B.hidden = true);
  const { p, van, bots } = z, son = hist.lucesDe(p), hoy = luces(R.top), ra = rango(hoy), antes = rango(Math.max(0, hoy - son)), sube = ra.i > antes.i, pc = n => (ra.a ? Math.max(0, Math.min(1, (n - ra.de) / (ra.a - ra.de))) : 1), ba = el('i', 'lbar'), ri = p.r.length === 1 ? p.r[0][1] : 'ellos';
  const a = el('div', 'lnum'); a.append(el('strong', '', `+${son} ${son === 1 ? 'luz' : 'luces'}`), el('span', '', `Tenés ${miles(hoy)}`)); ba.append(el('i')); ba.firstChild.style.transform = `scaleX(${sube ? 0 : pc(hoy - son)})`;
  const b = el('div', 'lran'); b.append(el('b', '', sube ? `¡Subiste a ${ra.t}!` : ra.t), el('span', '', ra.a ? `${ra.a - hoy === 1 ? 'Falta' : 'Faltan'} ${miles(ra.a - hoy)} para ${ra.sig}` : 'El rango más alto')); B.classList.toggle('sube', sube); B.append(a, ba, b);
  const no = p.bar ? 'Las mesas del bar no suman luces.' : p.inv ? 'Contra un invitado no cuenta: ni luces ni estadísticas.' : p.nl ? SIN[p.nl] : p.max && !p.r.length ? `Hoy ya llegaste a las ${BOTS_DIA} luces contra bots. Mañana vuelven a sumar; contra gente siguen sumando.` : p.max ? `Ya van más de ${POR_RIVAL} en el día contra ${ri}. Por hoy no suman más, mañana sí.` : van === POR_RIVAL ? `Van ${POR_RIVAL} en el día contra ${ri}. Las próximas de hoy ya no suman luces.` : !p.r.length && son && bots >= BOTS_DIA ? `Llegaste a las ${BOTS_DIA} luces de hoy contra bots. Las próximas de hoy no suman; contra gente, sí.` : '';
  if (no) B.append(el('p', 'nota', no)); setTimeout(() => { ba.firstChild.style.transform = `scaleX(${pc(hoy)})`; }, 700);
}
// Guarda el resultado en el historial y devuelve cómo van.
function apuntar(w) {
  const quien = p => { const x = L?.seats[p]; return x?.s === undefined ? null : [prof[x.s]?.i || 'x' + x.s, names[pos(p)] || 'Sin nombre', who[pos(p)]]; }, P4 = Array.from({ length: V.n }, (_, p) => p), mi = E.team(me);
  const r = P4.filter(p => !mine(p)).map(quien).filter(Boolean), c = V.n === 4 ? quien((me + 2) % 4) : null, Z = V.sum.lie, m = Z && Z.p === me ? { s: Z.sc, t: `${pl(Z.gain)} ${Z.pts ? `con ${Z.pts[me]} de envido contra ${Z.pts[Z.q ?? 1 - me]}` : `con peores cartas, cantando ${SAY[Z.k].replace(/[¡!]/g, '').toLowerCase()}`}`, a: nm(Z.q ?? 1 - me) } : null;
  const nl = servidor.hay && !M ? 1 : deja(V, w); hist.anotar({ i: room + '.' + V.game, t: Date.now(), o: L?.modo || '1g', g: w ? 1 : 0, a: V.score[mi], b: V.score[1 - mi], r, c, st: V.sum.st?.[me], pm: V.sum.premios[me].map(x => x.t), lv: r.length ? undefined : L?.lv || L?.nivel, ...(M && r.length && (r.every(z => /^x\d$/.test(z[0])) || r.some(z => z[0] === hist.yo())) ? { inv: 1 } : {}), ...(nl ? { nl } : {}) }, m);
  const R = hist.resumen(); finLuces(room + '.' + V.game, R); const x = V.n === 2 && r.length ? R.contra.find(z => z.id === r[0][0]) : null, y = c && R.junto.find(z => z.id === c[0]);
  return x ? `Contra ${x.n} van ${x.g} a ${x.p}.` : y ? `Con ${y.n} ganaron ${y.g} de ${y.l.length}.` : '';
}
// Cara, nombre, rango y números. Sirve para el perfil propio y para el de los demás; x son los totales, como en la ficha del Top.
function encabezado(B, k, n, x, yo) {
  const lu = luces(x), ra = rango(lu), p = el('div', 'yo'), f = el('div'); f.innerHTML = marco(PJS.includes(k) ? k : 'zorro', ra.i); p.append(f.firstChild, el('b', '', n)); B.append(p); if (!x.t) return;
  const rg = el('div', 'rango'), ba = el('i', 'barra'); ba.style.setProperty('--g', (ra.a ? (lu - ra.de) / (ra.a - ra.de) * 100 : 100) + '%'); rg.append(el('b', '', ra.t), el('span', '', ra.a ? `${miles(lu)} luces. ${miles(ra.a - lu)} más y ${yo ? 'sos' : 'es'} ${ra.sig}` : `${miles(lu)} luces`), ba, el('small', 'lema', ra.q));
  const t = el('div', 'nums'), d = (n, x) => { const q = el('div'); q.append(el('strong', '', n), el('span', '', x)); t.append(q); }; d(x.t, x.t === 1 ? 'jugada' : 'jugadas'); d(x.g, x.g === 1 ? 'ganada' : 'ganadas'); d(Math.round(x.g / x.t * 100) + ' %', 'de victorias'); d(x.rec, 'mejor racha'); d(x.mn, `mentiras en ${x.cn} veces que tocó o gritó`); d(x.fl, 'flores'); d(x.pal >= 2000 && x.pal <= 4039 ? `${Math.floor(x.pal / 100)} a ${x.pal % 100}` : '–', 'mayor paliza'); d(x.viv, x.viv === 1 ? 'viveza' : 'vivezas'); B.append(rg, t);
}
// Cuánto va con alguien, mano a mano. Con abre, el nombre del rival lleva a su perfil.
function duelo(z, abre) {
  const d = el('div', 'duelos'), f = (k, n, p, c) => { const q = el('div', c), i = el('div'); i.innerHTML = cara(PJS.includes(k) ? k : 'zorro'); q.append(i.firstChild, n, el('strong', '', p)); return q; };
  d.append(f(mio.k, el('b', '', mio.n || 'Vos'), z.g, z.g >= z.p ? 'va' : ''), f(z.k, abre ? nombre(z.id, z.n, z.k) : el('b', '', z.n), z.p, z.p >= z.g ? 'va' : '')); const b = el('i', 'barra'); b.style.setProperty('--g', z.g / (z.g + z.p) * 100 + '%'); d.append(b);
  if (z.racha.n > 1) d.append(el('small', '', `${z.racha.g ? 'Ganaste' : 'Perdiste'} las últimas ${z.racha.n}`)); return d;
}
// El nombre de otro jugador: si tiene perfil, se toca y se abre.
const creo = i => !!config.autor && i === config.autor, estrella = () => { const e = el('i', 'autor'); e.innerHTML = '<svg viewBox="0 0 24 24" role="img" aria-label="Creador del juego"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>'; e.title = 'Creador del juego'; return e; }, chapaDe = i => (creo(i) ? [estrella()] : []), firma = B => { const p = el('p', 'firma'); p.append(estrella(), 'Creador'); B.querySelector('.yo').after(p); };
function nombre(i, n, k, antes = '') { const b = el('b'); if (!limpio.id(i)) { b.textContent = antes + n; return b; } const a = el('button', 'ver', antes + n); a.type = 'button'; a.setAttribute('aria-label', `${antes}${n}, ver perfil`); a.onclick = () => verFicha(i, { n, k }); b.append(a); return b; }
// El perfil de otro. Sale de su ficha pública del Top: nombre, personaje, totales e insignias. Contra quién jugó no está ahí; lo de "entre ustedes" sale del historial propio.
let fichaVe = 0;
async function verFicha(i, d = {}) {
  if (i === hist.yo()) { $('#top').close(); $('#ficha').close(); verHist(); if (!$('#historial').open) $('#historial').showModal(); return void ($('#historial').scrollTop = 0); }
  const v = ++fichaVe, F = $('#ficha'), B = $('#fCuerpo'), pone = (x, t) => { if (v !== fichaVe) return; B.replaceChildren(); const n = x?.n || d.n || 'Sin nombre'; $('#fT').textContent = `Perfil de ${n}`; encabezado(B, x?.k || d.k, n, x || { t: 0, g: 0, pr: 0, viv: 0 }); if (creo(i)) firma(B); if (t) B.append(el('p', 'nadie', t));
    const sec = t => { const q = el('section'); q.append(el('h3', '', t)); B.append(q); return q; };
    if (x || t) { const R = hist.resumen(), a = R.contra.find(z => z.id === i), b = R.junto.find(z => z.id === i); if (a) sec('Entre ustedes').append(duelo(a)); if (b) { const p = el('p', 'fila'); p.append(el('b', '', 'Jugando juntos'), el('span', '', `ganaron ${b.g} de ${b.l.length}`)); (a ? B.lastChild : sec('Entre ustedes')).append(p); } }
    if ((x || t) && limpio.id(i)) B.append(suBar(i), botonAmigo(i, n, x?.k || d.k));
    if (x?.t) { const q = sec('Sus insignias'); if (x.pm) vitrina(q, x, n); else q.append(el('p', 'hint', x.pr ? `Tiene ${x.col} distintas. Cuáles son se va a ver cuando vuelva a abrir el juego.` : 'Todavía no tiene ninguna.')); } };
  const ya = Array.isArray(topL) && topL.find(x => x.i === i); if (ya) pone(ya); else pone(null, 'Buscando…'); if (!F.open) F.showModal(); F.scrollTop = 0; if (ya) return;
  try { await conBase(); const x = await tarda(hist.verDe(i), 9000); pone(x, x ? '' : 'Todavía no hay nada para mostrar. Su perfil aparece cuando termina una partida.'); } catch (e) { if (v === fichaVe) pone(null, 'No se pudo cargar el perfil. Probá de nuevo en un rato.'); }
}
$('#ficha').addEventListener('close', () => fichaVe++);
// De qué bar es. Se ve en todos los perfiles.
function suBar(i, yo) {
  const d = el('div', 'suBar'); if (!bares.hay) return d; const pon = b => { d.replaceChildren(); if (!b) { d.append(el('span', '', yo ? 'No estás en ningún bar' : 'Sin bar')); if (yo) { const v = el('button', 'lnk', 'Ver los bares'); v.type = 'button'; v.onclick = () => { $('#historial').close(); bares.abrir(); }; d.append(v); } return; }
    const v = el('button', 'deBar'), c = el('span', 'cbar'), m = el('span'); v.type = 'button'; c.innerHTML = cartelBar(b.e); m.append(el('small', '', ({ 1: 'Parroquiano de', 2: 'Mozo de', 3: 'Patrón de' })[b.rol] || 'De'), el('b', '', b.n)); v.append(c, m); v.onclick = () => { for (const q of ['#ficha', '#historial', '#top']) $(q).close(); if (!conAmigos()) return bares.abrir(); yo || bares.B.bar?.id === b.id ? bares.abrir() : bares.verBar(b.id); }; d.append(v); };
  const p = yo && bares.B.yo ? Promise.resolve(bares.B.bar && { ...bares.B.bar, rol: bares.B.bar.yo.rol }) : bares.barDe(i); p.then(pon, () => {}); return d;
}
const tarda = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, Error('demora')))]);
// Conecta con la base si todavía no hacía falta.
async function conBase() { if (db) return db; const mia = !conn; try { db = await (conn ||= connect(!!store.get('cuenta', null))); } catch (e) { conn = null; motivo(e); throw e; } if (mia) hist.conectar(db); return db; }
// Este dispositivo tenía una cuenta, pero la sesión ya no está (el navegador borró sus datos, o venció). Sin esto quedaba a medias: jugaba, pero no andaban los bares ni los avisos.
let revise = 0, caida = false;
async function revisaSesion() {
  const c = store.get('cuenta', null); if (!db || !c || revise) return; revise = 1;
  if (caida) return; if (db.cuenta?.u !== c.u) { caida = true; perfil(); pintaAmigos(); bares.pinta(); if (!enPartida() && !document.querySelector('dialog[open]')) toast('Se cerró tu sesión en este dispositivo. Entrá de nuevo y seguís con todo.', 7000); return; }
  try { if ((await db.get('cuentas/' + db.uid)) === null) await hist.alta(); } catch (e) { console.warn(e); revise = 0; } // la cuenta quedó sin su jugador: se atan de nuevo
}
const el = (t, c, x) => { const d = document.createElement(t); if (c) d.className = c; if (x !== undefined) d.textContent = x; return d; };
// Listas que pueden crecer: muestra las primeras y un botón para seguir. abiertas recuerda hasta dónde se había desplegado, por si la lista se vuelve a dibujar.
const vistasDe = {};
function deA(x, l, paso, fila, k, desde = paso) {
  let n = 0; const o = [], mas = el('button', 'big quiet verMas', ''); mas.type = 'button'; const sigue = c => { l.slice(n, n + c).forEach(z => x.append(fila(z))); n = Math.min(l.length, n + c); if (k) vistasDe[k] = n; const f = l.length - n; mas.textContent = f > paso ? `Ver ${paso} más` : f === 1 ? 'Ver 1 más' : `Ver ${f} más`; mas.hidden = f <= 0; };
  sigue(Math.max(desde, k ? vistasDe[k] || 0 : 0)); mas.onclick = () => sigue(paso); return mas;
}
function verHist() {
  const R = hist.resumen(), B = $('#hCuerpo'), sec = t => { const x = el('section'); if (t) x.append(el('h3', '', t)); B.append(x); return x; }; B.replaceChildren();
  miCuenta();
  { encabezado(B, mio.k, mio.n || 'Sin nombre', R.top, true); if (creo(hist.yo())) firma(B); if (store.get('cuenta', null)) B.append(suBar(hist.yo(), true));
    if (R.total) { const bt = el('button', 'big quiet', 'Ver el Top'); bt.type = 'button'; bt.onclick = verTop; const bl = el('button', 'big quiet', 'Rangos e insignias'); bl.type = 'button'; bl.onclick = verLogros; const dos = el('div', 'dosb'); dos.append(bt, bl); B.append(dos); }
    if (R.total) vitrina(sec('Vitrina de premios'), R); }
  if (!R.total) { sec().append(el('p', '', 'Todavía no hay partidas terminadas. La próxima que termines aparece acá.')); if (R.ult.length) misPartidas(sec('Tus partidas'), R); }
  else {
    if (R.contra.length) { const x = sec('Mano a mano'); const u = el('div'); x.append(u, deA(u, R.contra, 5, z => duelo(z, true))); }
    if (R.junto.length) { const x = sec('En equipo'); const u = el('div'); x.append(u, deA(u, R.junto, 5, z => { const p = el('p', 'fila'); p.append(nombre(z.id, z.n, z.k, 'Con '), el('span', '', `ganaron ${z.g} de ${z.l.length}`)); return p; })); }
    if (R.bots.length) { const x = sec('Contra bots'); for (const z of R.bots) { const p = el('p', 'fila'); p.append(el('b', '', NIVELES[z.id]?.t || z.id), el('span', '', `ganaste ${z.g} de ${z.l.length}`)); x.append(p); } }
    if (R.lie) { const x = sec('Tu mejor mentira'); x.append(el('p', '', `${R.lie.t}. Cayó ${R.lie.a}.`)); }
misPartidas(sec('Tus partidas'), R);
  }
  $('#hClave').textContent = hist.clave().replace(/(.{5})(?=.)/g, '$1 ');
}
// Todas las partidas guardadas, de a 15: resultado, contra quién, cuándo, insignias y luces.
function misPartidas(x, R) {
  const o = el('ol', 'mpar'), mas = el('button', 'big quiet', 'Ver más'); mas.type = 'button'; let n = 0;
  const dia = t => { const d = new Date(t), h = new Date(), dd = Math.round((new Date(h).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5), hs = d.toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit', hour12: false }); return (dd === 0 ? 'Hoy' : dd === 1 ? 'Ayer' : d.toLocaleDateString('es-UY', { day: 'numeric', month: 'short', ...(d.getFullYear() === h.getFullYear() ? {} : { year: 'numeric' }) })) + ', ' + hs; };
  const fila = p => { const f = el('li', p.g ? 'gano' : 'perdio'), a = el('div'), b = el('div', 'der'), pm = el('div', 'pms');
    a.append(el('b', '', `${p.g ? 'Ganaste' : 'Perdiste'} ${p.a} a ${p.b}`), el('span', '', (p.c ? `Con ${p.c[1]}, contra ` : 'Contra ') + (p.r.length ? p.r.map(q => q[1]).join(' y ') : (p.o || '').startsWith('2') ? 'bots' : 'un bot') + (!p.r.length && NIVELES[p.lv] ? ` (${NIVELES[p.lv].t})` : '')), el('small', '', dia(p.t)));
    for (const t of p.pm || []) { const q = el('span'); q.innerHTML = insignia(t); q.append(t); pm.append(q); } if (pm.childElementCount) a.append(pm);
    if (p.bar || p.inv || p.max || p.nl) b.append(el('small', '', p.bar ? 'Mesa del bar, no suma' : p.inv ? 'Contra invitado, no cuenta' : p.nl ? ['', 'Sin servidor, no suma', 'Dejaste la mesa, no suma', 'Se fue enseguida, no suma'][p.nl] : p.r.length ? `Ya iban ${POR_RIVAL} en el día, no suma` : 'Tope del día contra bots')); else b.append(el('strong', '', `+${hist.lucesDe(p)}`), el('small', '', 'luces')); f.append(a, b); return f; };
  const sigue = () => { R.ult.slice(n, n += 15).forEach(p => o.append(fila(p))); mas.hidden = n >= R.ult.length; }; mas.onclick = sigue; sigue();
  x.append(o, mas, el('p', 'hint', 'Quedan guardadas también en la nube.' + (R.viejas ? ` Acá ves las últimas ${R.ult.length}; las ${R.viejas} de antes siguen sumando en tus totales.` : '')));
}
const TITULOS = Object.keys(PREMIOS), insignia = t => { const i = TITULOS.indexOf(t); return i < 0 ? '<i class="pm">🏅</i>' : `<i class="pm" style="background-position:${i % 8 / 7 * 100}% ${(i >> 3) / 3 * 100}%"></i>`; };
const miles = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const marco = (k, r) => `<span class="marco" style="--r:${r}"><span>${cara(k)}</span></span>`;
// Vitrina: todos los premios que existen. Los ganados brillan y dicen cuántas veces; tocando uno se ve cómo se gana. Con de, es la de otro: marca los que él tiene y vos no.
function vitrina(x, R, de) {
  const T = Object.entries(PREMIOS), mios = de ? hist.resumen().pm : null, falta = t => de && R.pm[t] && !mios[t], nf = T.filter(([t]) => falta(t)).length, g = el('div', 'vit'), d = el('p', 'vitd', `${de ? 'Tiene' : 'Tenés'} ${T.filter(([t]) => R.pm[t]).length} de ${T.length}.${nf ? ` Con el punto, ${nf === 1 ? 'la que a vos te falta' : `las ${nf} que a vos te faltan`}.` : ''} Tocá una para ver cómo se gana.`);
  for (const [t, [, como]] of T) { const n = R.pm[t] || 0, b = el('button', (n ? 'si' : '') + (falta(t) ? ' falta' : '')), v = n === 1 ? 'una vez' : n + ' veces'; b.type = 'button'; b.setAttribute('aria-label', t + (!n ? ', sin ganar' : `, ${v}`) + (falta(t) ? ', a vos te falta' : '')); b.innerHTML = insignia(t); if (n > 1) b.append(el('em', '', n)); b.onclick = () => { g.querySelectorAll('.ve').forEach(z => z.classList.remove('ve')); b.classList.add('ve'); d.replaceChildren(el('b', '', t), ` ${como}.` + (n ? ` ${de ? 'La ganó' : 'La ganaste'} ${v}.${falta(t) ? ' A vos te falta.' : ''}` : de ? ' Todavía no la tiene.' : ' Todavía no la tenés.')); }; g.append(b); }
  x.append(d, g);
}
// El Top: podio y tabla por cada cosa que se puede mirar.
let tabla = TABLAS[0], topL = null;
$('#tChips').innerHTML = TABLAS.map(t => `<button type="button" data-t="${t.k}">${t.e} ${t.t}</button>`).join('');
$('#tChips').onclick = e => { const k = e.target.closest('button')?.dataset.t; if (!k) return; tabla = TABLAS.find(t => t.k === k); delete vistasDe.top; e.target.closest('button').scrollIntoView({ inline: 'center', block: 'nearest', behavior: canAnim() ? 'smooth' : 'auto' }); pintarTop(true); };
async function verTop() { delete vistasDe.top; $('#historial').close(); $('#ajustes').close(); topL = null; pintarTop(); if (!$('#top').open) $('#top').showModal(); cargarTop(); }
// Mientras el Top está abierto se actualiza solo; al cerrarlo se deja de escuchar.
let topNo = null, topVe = 0; const soltarTop = () => { topVe++; topNo?.(); topNo = null; };
async function cargarTop() {
  soltarTop(); const v = topVe; await conBase().catch(() => {}); if (v !== topVe) return; const mal = () => { if (v === topVe) { topL = 'mal'; pintarTop(); } }; if (!db) return mal();
  await tarda(hist.traeCert(), 5500).catch(() => {}); if (v !== topVe) return; try { const no = hist.mirarTop(l => { if (v !== topVe) return; const antes = Array.isArray(topL) ? topL : null; topL = l; pintarTop(!antes, antes); }, mal); if (v !== topVe) no(); else topNo = no; } catch { mal(); }
}
$('#top').addEventListener('close', soltarTop);
$$('.bTop').forEach(b => (b.onclick = verTop));
// Rangos e insignias: qué hay, cómo se gana y por dónde vas.
function verLogros() {
  const R = hist.resumen(), lu = R.total ? luces(R.top) : 0, yo = rango(lu), B = $('#gCuerpo'), sec = (t, p) => { const x = el('section'); x.append(el('h3', '', t)); if (p) x.append(el('p', 'hint', p)); B.append(x); return x; }; B.replaceChildren();
  { const x = sec('Cómo se juntan luces', 'Suma cada partida que termina, contra gente o contra bots. Nunca se pierden.'), g = el('div', 'gluz');
    for (const [n, t] of [[LUCES.partida, 'por terminar la partida'], [LUCES.gano, 'más si la ganás'], [LUCES.premio, 'por cada insignia'], [LUCES.viveza, 'por cada viveza: hacer achicar a alguien que tenía más que vos']]) { const d = el('div'); d.append(el('strong', '', '+' + n), el('span', '', t)); g.append(d); }
    x.append(g, el('p', 'hint', `Por ejemplo, ganarle a una persona con 2 insignias da ${LUCES.partida + LUCES.gano + 2 * LUCES.premio}.`));
    x.append(el('p', '', `Contra bots depende del nivel. Ganarle a alguien da ${ganarle()}, al Tranquilo ${ganarle('tranqui')}, al Pillo ${ganarle('pillo')} y al Zorro viejo ${ganarle('zorro')}. Perder con un bot da muy poco o nada. Donde se suma de verdad es jugando con gente.`)); x.append(el('p', '', 'Las mesas que se arman en un bar suman como cualquiera, pero lo que se gana contra alguien del mismo bar no sube el Top de bares. Las partidas contra un invitado no cuentan para nada: el rival tiene que haber entrado con su cuenta.')); x.append(el('p', '', `Contra la misma persona suman hasta ${POR_RIVAL} partidas por día. Después se puede seguir jugando, pero sin luces. Contra bots suman hasta ${BOTS_DIA} luces por día.`)); }
  { const x = sec('Los rangos', 'Con las luces subís de rango y cambia el marco de tu personaje. Lo ven todos en el Top.'), o = el('ol', 'granks');
    RANGOS.forEach(([de, t, q], i) => { const l = el('li', i === yo.i ? 'soy' : i < yo.i ? 'ya' : ''), m = el('div'), c = el('span', 'tc'); c.innerHTML = marco(PJS.includes(mio.k) ? mio.k : 'zorro', i); m.append(el('b', '', t), el('small', 'lema', q), el('small', '', i === yo.i ? (yo.a ? `Estás acá, con ${miles(lu)}. Te faltan ${miles(yo.a - lu)}.` : `Estás acá, con ${miles(lu)}. Más arriba no hay nada.`) : i < yo.i ? 'Ya lo pasaste' : `Te faltan ${miles(de - lu)}`)); l.append(c, m, el('strong', '', miles(de))); o.append(l); }); x.append(o); }
  const tengo = Object.keys(PREMIOS).filter(t => R.pm?.[t]).length; sec(`Las ${Object.keys(PREMIOS).length} insignias`, `Tenés ${tengo}. Al terminar cada partida te tocan hasta 2, las que mejor cuentan cómo jugaste, y dos jugadores nunca se llevan la misma.`);
  for (const [g, l] of GRUPOS) { const x = sec(g), u = el('ul', 'gins'); for (const [t, como] of l) { const n = R.pm?.[t] || 0, li = el('li', n ? 'si' : ''), m = el('div'); li.innerHTML = insignia(t); m.append(el('b', '', t), el('small', '', como)); li.append(m); if (n) li.append(el('em', '', n === 1 ? 'Ganada' : `${n} veces`)); u.append(li); } x.append(u); }
  if (!$('#logros').open) $('#logros').showModal(); $('#logros').scrollTop = 0;
}
$$('.bLogros').forEach(b => (b.onclick = verLogros));
function pintarTop(anima, antes) {
  $$('#tChips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tabla.k)); $('#tQue').textContent = tabla.p;
  const C = $('#tCuerpo'); C.replaceChildren(); if (!Array.isArray(topL)) return C.append(el('p', 'nadie', topL ? (fallo === 'ws' ? 'Esta red no deja conectar con el Top. Probá con los datos del celular o con otra red.' : fallo === 'red' ? 'No hay internet. Cuando vuelva, abrí el Top de nuevo.' : 'No se pudo cargar el Top. Probá de nuevo en un rato.') : 'Contando los fósforos…'));
  const soy = topL.some(x => x.i === hist.yo()) ? null : hist.miFicha(), l = ordenar(topL, tabla), val = z => (tabla.f ? tabla.f(z.v) : String(z.v)), uni = z => tabla.u[z.v === 1 ? 0 : 1], yo = hist.yo(), dib = x => cara(PJS.includes(x.k) ? x.k : 'zorro');
  if (!l.length) return C.append(el('p', 'nadie', 'Acá todavía no hay nadie. El primer lugar está libre.'));
  const po = el('div', 'tpod'); [1, 0, 2].forEach(i => { const z = l[i], d = el('div', `pu${i + 1}${z?.x.i === yo ? ' soy' : ''}${z ? '' : ' libre'}`); if (z) { const f = el('span', 'tc'); f.innerHTML = dib(z.x); const nb = nombre(z.x.i, z.x.n, z.x.k); nb.append(...chapaDe(z.x.i)); nb.classList.toggle('conCh', creo(z.x.i)); d.append(f, nb); } else d.append(el('span', 'tc'), el('b', '', 'Libre')); const e = el('div', 'esc'); e.append(el('strong', '', z ? val(z) : '–'), el('small', '', z ? uni(z) : ''), el('i', '', z ? z.pos : i + 1)); d.append(e); po.append(d); }); C.append(po);
  const o = el('ol', 'tlis'), fila = z => { const f = el('li', z.x.i === yo ? 'soy' : ''), c = el('span', 'tc'), m = el('div'); c.innerHTML = marco(PJS.includes(z.x.k) ? z.x.k : 'zorro', rango(luces(z.x)).i); const nb = nombre(z.x.i, z.x.n, z.x.k); nb.append(...chapaDe(z.x.i)); nb.classList.toggle('conCh', creo(z.x.i)); m.append(nb, el('small', '', tabla.d?.(z.x) || '')); f.append(el('i', '', z.pos), c, m, el('strong', '', val(z))); if (antes) { const w = antes.find(x => x.i === z.x.i); if (!w || tabla.c(w) !== z.v) f.classList.add('nuevo'); } return f; };
  const mia = l.findIndex(z => z.x.i === yo), mas = deA(o, l.slice(0, BAJAR), PUESTOS, fila, 'top'), ve = () => vistasDe.top || 0; const abajo = () => { o.querySelector('.aparte')?.remove(); if (mia >= ve()) { const f = fila(l[mia]); f.classList.add('aparte'); o.append(f); } }, sigue = mas.onclick; mas.onclick = () => { o.querySelector('.aparte')?.remove(); sigue(); abajo(); }; abajo(); if (mia < 0 && soy && topL.length >= BAJAR && tabla.c(soy) !== null) o.append(fila({ x: soy, v: tabla.c(soy), pos: `+${BAJAR}` })); C.append(o, mas);
  if (mia < 0 && !o.querySelector('.soy')) C.append(el('p', 'nadie', !mio.n || !hist.visible() ? '' : 'Todavía no aparecés en esta tabla.'));
  if (anima && canAnim()) po.querySelectorAll('.esc').forEach((e, i) => e.animate([{ transform: 'scaleY(.2)' }, { transform: 'none' }], { duration: 320, delay: [90, 180, 0][i], easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards' }));
}
// ---------- Cuentas ----------
// La cuenta solo dice qué jugador es de uno (cuentas/uid). El historial, el Top y las insignias siguen donde estaban: no se muda nada.
const MALC = { 'auth/invalid-credential': 'El mail o la contraseña no coinciden.', 'auth/wrong-password': 'El mail o la contraseña no coinciden.', 'auth/user-not-found': 'El mail o la contraseña no coinciden.', 'auth/email-already-in-use': 'Ya hay una cuenta con ese mail. Tocá “Ya tengo cuenta”.', 'auth/invalid-email': 'Ese mail no está bien escrito.', 'auth/weak-password': 'La contraseña es muy fácil: usá 8 letras o números, por lo menos.', 'auth/password-does-not-meet-requirements': 'La contraseña es muy fácil: usá 8 letras o números, por lo menos.', 'auth/too-many-requests': 'Demasiados intentos. Esperá unos minutos y probá de nuevo.', 'auth/network-request-failed': 'No hay conexión. Revisá internet y probá de nuevo.', 'auth/user-disabled': 'Esa cuenta está desactivada.', 'auth/operation-not-allowed': 'Las cuentas todavía no están activadas.' };
const malCuenta = e => MALC[e?.code] || (['ws', 'sin-red', 'demora', 'sesion'].includes(e?.code) || e?.message === 'demora' ? MALC['auth/network-request-failed'] : 'No se pudo. Probá de nuevo en un rato.');
const paso = q => { for (const x of ['enOpc', 'fMail', 'enPase', 'enSuma']) $('#' + x).hidden = x !== q; $('#enT').textContent = { enOpc: mio.n && !hist.invitado() ? 'Guardar tu perfil' : '¿Cómo querés entrar?', fMail: creaC ? 'Crear cuenta' : 'Entrar', enPase: 'Entrar con Google', enSuma: 'Partidas de este dispositivo' }[q]; $('[data-close=entrar]').hidden = q === 'enSuma'; $('#mVolver').hidden = q !== 'fMail' && q !== 'enPase'; };
const enPartida = () => !$('#mesa').hidden || !$('#espera').hidden;
function entrar() { if (enPartida() && mio.n) return toast('Terminá la partida y entrá desde el menú'); $('#enGoogle').hidden = !config.googleId; $('#enInv').hidden = !!mio.n && !hist.invitado() || hist.invitado(); $('#enP').textContent = store.get('cambio', null) ? `Para cambiar tu código, entrá de nuevo con tu cuenta${store.get('cuenta', null)?.m ? `, ${store.get('cuenta', null).m}` : ''}.` : hist.afuera() ? 'Este jugador cambió de código y este aparato quedó afuera. Entrá con tu cuenta y seguís con todo.' : caida ? `Se cerró tu sesión en este dispositivo. Entrá con la cuenta de siempre${store.get('cuenta', null)?.m ? `, ${store.get('cuenta', null).m},` : ''} y seguís con todo.` : mio.n && !hist.invitado() && hist.partidas() ? `Con una cuenta, tu perfil de ${mio.n} (${hist.partidas()} partidas) queda guardado y lo abrís en cualquier celular o compu. Además, sin cuenta, quien tenga tu código de jugador puede quedarse con él.` : 'Con una cuenta tenés tu nombre, tus estadísticas y tus insignias en cualquier celular o compu.'; $('#cTengo').hidden = !!mio.n && !hist.invitado(); paso('enOpc'); if (!$('#entrar').open) $('#entrar').showModal(); }
$('#mCuenta').onclick = entrar; $('#enMail').onclick = () => { tipoC(false); paso('fMail'); $('#mMail').focus(); }; $('#mVolver').onclick = () => ($('#enPase').hidden ? paso('enOpc') : $('#paseNo').click());
$('#enInvitado').onclick = () => { store.set('invitado', true); $('#entrar').close(); perfil(); ponerNombre(); };
let creaC = false; function tipoC(c) { creaC = c; $('#mEntrar').setAttribute('aria-pressed', !c); $('#mCrear').setAttribute('aria-pressed', c); $('#mClave').autocomplete = c ? 'new-password' : 'current-password'; $('#mListo').textContent = c ? 'Crear cuenta' : 'Entrar'; $('#mOlvide').hidden = c; $('#mNota').textContent = c ? 'El mail sirve para recuperar la contraseña. No lo ve nadie más. Usá una contraseña que no uses en otro lado, de 8 o más.' : ''; $('#mMal').textContent = ''; $('#enT').textContent = c ? 'Crear cuenta' : 'Entrar'; }
$('#mEntrar').onclick = () => tipoC(false); $('#mCrear').onclick = () => tipoC(true);
$('#mVer').onclick = () => { const v = $('#mClave').type === 'password'; $('#mClave').type = v ? 'text' : 'password'; $('#mVer').textContent = v ? 'Tapar' : 'Ver'; $('#mVer').setAttribute('aria-pressed', v); };
const mailOk = m => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m);
let enCurso = false; async function haciendo(b, f) { if (enCurso) return; enCurso = true; const t = b.textContent; b.disabled = true; b.textContent = 'Un momento…'; $('#mMal').textContent = ''; try { await f(); } catch (e) { console.warn(e); $('#mMal').textContent = malCuenta(e); if ($('#fMail').hidden) toast(malCuenta(e)); } finally { enCurso = false; b.disabled = false; b.textContent = t; } }
$('#fMail').onsubmit = e => { e.preventDefault(); const m = $('#mMail').value.trim(), c = $('#mClave').value; if (!mailOk(m)) { $('#mMal').textContent = MALC['auth/invalid-email']; return $('#mMail').focus(); } if (creaC ? c.length < 8 : !c) { $('#mMal').textContent = creaC ? MALC['auth/weak-password'] : 'Falta la contraseña.'; return $('#mClave').focus(); }
  haciendo($('#mListo'), async () => { const d = await conBase(); await (creaC ? d.registrar(m, c) : d.entrar(m, c)); await yaEntro(); }); };
$('#mOlvide').onclick = () => { const m = $('#mMail').value.trim(); if (!mailOk(m)) { $('#mMal').textContent = 'Escribí tu mail arriba y tocá de nuevo.'; return $('#mMail').focus(); } haciendo($('#mOlvide'), async () => { await (await conBase()).olvide(m).catch(e => { if (e.code !== 'auth/user-not-found') throw e; }); $('#mNota').textContent = `Si hay una cuenta con ${m}, te llega un mail para cambiar la contraseña. Fijate también en Spam.`; }); };
// Recién se entró: se busca qué jugador es, o se ata el de este dispositivo si la cuenta es nueva. Después se recarga, para que todo arranque con la cuenta.
const insiste = async f => { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 400 * (i + 1))); } }; // la base tarda un instante en enterarse de quién es uno ahora
async function yaEntro(sala) {
  const c = db.cuenta, s = await insiste(() => db.get('cuentas/' + db.uid)), antes = store.get('cuenta', null);
  if (s) { const suelto = hist.partidas() && !hist.invitado() && (!antes || antes.u !== c.u) && s.k !== hist.cedula().k && s.i !== hist.yo(); await hist.ser(s, db, suelto && !antes ? await preguntaSuma() : false); }
  else { if (hist.invitado() || hist.afuera() || (antes && antes.u !== c.u)) { const era = antes || hist.afuera(); hist.nuevo(); if (era) { store.quita('nombre'); mio.n = ''; } } hist.usa(db); await insiste(() => hist.alta()); }
  store.set('invitado', false); store.set('cuenta', { u: c.u, m: c.mail, g: c.google }); store.set('recien', store.get('nombre', '') ? 1 : 2);
  location.replace(location.pathname + '?r=' + Date.now() + (sala ? '#sala=' + sala : ''));
}
function preguntaSuma() { return new Promise(ok => { const n = hist.partidas(); $('#sumaT').textContent = `En este dispositivo hay ${n === 1 ? 'una partida' : n + ' partidas'} de ${mio.n || 'un jugador'}, sin cuenta. ¿Son tuyas?`; paso('enSuma'); if (!$('#entrar').open) $('#entrar').showModal(); $('#entrar').oncancel = e => { if (!$('#enSuma').hidden) e.preventDefault(); }; $('#sumaSi').onclick = () => ok(true); $('#sumaNo').onclick = () => ok(false); }); }
// Google
$('#enGoogle').onclick = () => haciendo($('#enGoogle'), async () => {
  const p = await google.pedido(limpio.codigo(/sala=([a-z0-9]+)/.exec(location.hash)?.[1]), google.icono()); store.set('google', p); if (!google.icono()) { location.href = google.url(config.googleId, p); return new Promise(() => {}); }
  // Desde el ícono del iPhone: Google se abre en otra ventana, y el pase llega por la base.
  const d = await conBase(), { h, num } = google.paseDe(p.e); await reserva(d, 'p', h, { [`pase/${h}/u`]: d.uid }); $('#paseN').textContent = num; paso('enPase');
  let listoP = false; const saca = () => d.update('pase/' + h, { t: null, u: null }).catch(() => {});
  const no = d.on(`pase/${h}/t`, async v => { if (!v || listoP) return; listoP = true; no?.(); store.quita('google'); await saca(); const [t, x] = String(v).split('|'); try { if (x !== num || !google.delPedido(t, p)) throw Error('pase raro'); await d.conGoogle(t, p.c); await yaEntro(); } catch (e) { console.warn(e); paso('enOpc'); toast(malCuenta(e)); } });
  $('#paseNo').onclick = () => { listoP = true; no?.(); store.quita('google'); saca(); paso('enOpc'); };
  setTimeout(() => { location.href = google.url(config.googleId, p); }, 1600);
});
// De vuelta de Google. Devuelve true si esta página ya no tiene que seguir (es la ventana aparte del iPhone, o va a recargar).
const limpiaPase = async p => { try { await (await conBase()).update('pase/' + google.paseDe(p.e).h, { t: null, u: null }); } catch { /* vence solo: el pase de Google dura una hora */ } };
async function volvioGoogle(v) {
  const p = store.get('google', null), mia = p?.e === v.e, C = $('#vuelta'), di = (t, x) => { $('#vuT').textContent = t; $('#vuP').textContent = x; $('#vuB').replaceChildren(); C.hidden = false; };
  if (mia && (!google.icono() || v.mal)) store.quita('google'); if (mia && v.mal && v.e[0] === 'p') limpiaPase(p);
  const sale = () => { const b = el('button', 'big', 'Ir al juego'); b.type = 'button'; b.onclick = () => location.replace(location.pathname); $('#vuB').append(b); };
  if (v.mal) { if (v.e[0] === 'p' && !mia) { di('No se entró', 'Probá de nuevo desde el juego.'); sale(); return true; } if (v.mal !== 'access_denied') setTimeout(() => toast('Google no dejó entrar. Probá de nuevo.'), 600); return false; }
  // Si el pedido salió de acá mismo, se entra directo. Desde el ícono, algunos iPhone abren Google en la misma ventana y otros en una aparte: solo ahí hace falta el número.
  if (mia) { if (v.e[0] === 'p') { store.quita('google'); await limpiaPase(p); }
     if (!google.delPedido(v.t, p)) { setTimeout(() => toast('Ese ingreso venció. Probá de nuevo.'), 600); return false; } di('Entrando', 'Un momento…'); try { await (await conBase()).conGoogle(v.t, p.c); await yaEntro(p.sala); return true; } catch (e) { console.warn(e); C.hidden = true; setTimeout(() => toast(malCuenta(e)), 600); return false; } }
  if (v.e[0] !== 'p') return false;
  const { h, num } = google.paseDe(v.e); di('¿Qué número ves en el juego?', 'Seguí solo si lo pediste vos recién, desde el ícono de Truquito. Si alguien te mandó este link o te dice qué número tocar, cerrá esta ventana: quiere entrar con tu cuenta.');
  for (const x of google.numeros(num)) { const b = el('button', 'big', x); b.type = 'button'; b.onclick = async () => { if (x !== num) { di('Ese no es', 'Empezá de nuevo desde el juego.'); return sale(); } di('Un momento…', ''); try { await (await conBase()).set(`pase/${h}/t`, v.t + '|' + num); di('Listo, ya entraste', 'Cerrá esta ventana, con la X o el OK de arriba, y volvé al juego. Si no ves ninguno de los dos, tocá acá abajo.'); sale(); } catch (e) { console.warn(e); di('No se pudo', 'Probá de nuevo desde el juego.'); sale(); } }; $('#vuB').append(b); }
  return true;
}
// Si se entró en otra ventana que sí comparte datos con esta, esta se pone al día.
addEventListener('storage', e => { if (e.key === 'truquito.cuenta' && e.newValue && $('#entrar').open) location.reload(); });
// Cambiar el código de jugador. Hace falta la cuenta y haber entrado recién (las reglas dan 5 minutos): con el código solo, o con un celular prestado y abierto, no se puede.
const CAMBIO_MIN = 270; const recien = async () => !!db && !caida && db.cuenta?.u === store.get('cuenta', null)?.u && Date.now() / 1000 - (await db.entro().catch(() => 0)) < CAMBIO_MIN;
async function pideCambio() {
  const B = $('#caCuerpo'), c = store.get('cuenta', null), p = (t, k) => B.append(el('p', k || '', t)), b = (t, f, k = 'big') => { const x = el('button', k, t); x.type = 'button'; x.onclick = f; B.append(x); return x; }; if (enPartida()) return toast('Terminá la partida y cambialo desde el menú');
  B.replaceChildren(); if (!c) { p('Para cambiar el código hace falta una cuenta. Así, si alguien tiene tu código, no puede cambiarlo antes que vos.'); b('Guardar mi perfil en una cuenta', () => { $('#cambio').close(); $('#historial').close(); entrar(); }); if (!$('#cambio').open) $('#cambio').showModal(); return; }
  p('Sirve si alguien vio tu código. Seguís siendo el mismo jugador, con tus luces, historial, insignias, amigos y bar.'); p('El código viejo deja de servir y tus otros aparatos quedan afuera: en cada uno vas a tener que entrar de nuevo con tu cuenta.');
  if (!$('#cambio').open) $('#cambio').showModal(); try { await conBase(); } catch { p('No hay conexión. Probá de nuevo cuando vuelva.', 'hint'); return; }
  if (!(await recien())) { p('Primero entrá de nuevo, para saber que sos vos.', 'hint'); b('Entrar de nuevo', () => { store.set('cambio', { t: Date.now(), u: c.u }); $('#cambio').close(); $('#historial').close(); entrar(); }); return; }
  const cambia = async (si, igual) => { si.disabled = true; si.textContent = 'Cambiando…'; const dice = igual ? 'Cambiar el código igual' : 'Cambiar el código', mal = x => { si.disabled = false; si.textContent = dice; B.querySelector('[role=alert]').textContent = x; };
    try { const f = hist.cambiar(db, igual); f.then(() => { store.quita('cambio'); if (!$('#cambio').open || si.isConnected) listo(); }, () => {}); await tarda(f, 15000); } catch (e) { console.warn(e); if (e?.code === 'danado') return danado(); if (e?.message === 'otro jugador') mal('Este aparato no tiene el código de hoy. Cerrá el juego, abrilo de nuevo y probá otra vez.'); else if (/denied/i.test(`${e?.code} ${e?.message}`)) mal('No se pudo comprobar que sos vos. Entrá de nuevo y probá otra vez. Tu código sigue siendo el de antes.'); else mal('Se cortó la conexión. No perdiste nada: cuando vuelva, fijate en Mi perfil qué código tenés.'); } }, alerta = () => { const m = el('p', 'hint'); m.setAttribute('role', 'alert'); B.append(m); };
  const si = b('Cambiar el código', () => cambia(si)); alerta();
  const danado = () => { B.replaceChildren(); p('La copia de tu historial en la nube está dañada o vacía, y este aparato no tiene otra. Puede haber sido alguien con tu código.'); p('Si tenés el juego en otro aparato tuyo, cambiá el código desde ahí y no perdés nada.'); p('Si no, cambialo igual: así esa persona queda afuera. Tus luces, amigos y bar siguen. El historial y las insignias se pueden recuperar del último respaldo, pedíselo a quien hizo el juego.'); const x = b('Cambiar el código igual', () => cambia(x, true)); b('Ahora no', () => $('#cambio').close(), 'big quiet'); alerta(); };
  const listo = () => { B.replaceChildren(); p('Listo. Este es tu código nuevo:'); const o = el('output', 'clave', hist.clave().replace(/(.{5})(?=.)/g, '$1 ')); B.append(o); p('El de antes ya no sirve. No lo compartas.', 'hint'); b('Listo', () => $('#cambio').close()); if ($('#historial').open) verHist(); };
}
// Volvió de entrar de nuevo: se sigue donde estaba.
async function sigueCambio() { const x = store.get('cambio', null); if (!x) return; store.quita('cambio'); if (Date.now() - x.t < 6e5 && db?.uid === x.u && (await recien()) && !enPartida()) pideCambio(); }
// Este aparato tenía el código de antes.
hist.siAfuera(() => { caida = true; perfil(); pintaAmigos(); bares.pinta(); if (!enPartida()) toast('Este jugador cambió de código y este aparato quedó afuera. Entrá con tu cuenta y seguís con todo.', 9000); });
// En Mi perfil: con qué cuenta se está, o el aviso de que falta.
function miCuenta() { const B = $('#hCuenta'), c = store.get('cuenta', null); B.replaceChildren(); if (c) { const p = el('p', 'fila'); p.append(el('span', '', `${c.g ? 'Cuenta de Google' : 'Cuenta'}: ${c.m || 'activa'}`)); const b = el('button', 'lnk', 'Salir'); b.type = 'button'; b.onclick = salirCuenta; p.append(b); B.append(p); } else { const d = el('div', 'sinc'); d.append(el('p', '', 'Tu perfil está solo en este dispositivo. Sin cuenta, quien tenga tu código de jugador puede quedarse con él.')); const b = el('button', 'big', 'Guardarlo en una cuenta'); b.type = 'button'; b.onclick = () => { $('#historial').close(); entrar(); }; d.append(b); B.append(d); } $('#hOtroLado').hidden = false; }
async function salirCuenta() { if (enPartida()) return toast('Terminá la partida y salí desde el menú'); const b = $('#hCuenta .lnk'); if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Salir? Tocá de nuevo'; return; } b.disabled = true; try { await conBase(); await hist.olvidar(); if (store.get('avisos', null)) { await aTiempo(avisos.apagar(db), 6000).catch(e => console.warn(e)); store.quita('avisos'); } bares.cierra(); await db.salir(); location.replace(location.pathname + '?r=' + Date.now()); } catch (e) { console.warn(e); b.disabled = false; toast('Sin conexión no se puede salir: faltaría guardar tus partidas.'); } }
// A quien ya jugaba sin cuenta se le avisa una sola vez, en el menú. A quien acaba de entrar, que quedó.
function avisoCuenta(yendo) { const n = store.get('recien', 0); if (n) { store.quita('recien'); setTimeout(() => (n === 2 ? ponerNombre() : toast(`Listo, entraste como ${mio.n}`)), 500); return; } if (yendo || !mio.n || hist.invitado() || !hist.partidas() || store.get('cuenta', null) || store.get('avisoC', 0) === 2) return; store.set('avisoC', 2); setTimeout(() => { if (!document.querySelector('dialog[open]') && !$('#home').hidden) entrar(); }, 900); }

// ---------- Amigos ----------
// Hace falta cuenta: así los amigos no se pierden al cambiar de celular.
const conAmigos = () => !!store.get('cuenta', null) && !!mio.n && !caida;
$('#mAmC').innerHTML = cara('zorro') + cara('abuela');
// Link para agregar: el que lo toca le manda la solicitud al dueño del link, que después la acepta. Vale un día, por si primero hay que crear la cuenta.
const linkAmigo = () => { const x = store.get('amigoL', null); return x && Date.now() - x.t < 864e5 ? limpio.id(x.i) : null; };
// Sin cuenta, el cartel del link sale una sola vez: queda anotado para cuando la haga, pero no molesta cada vez que se abre el juego.
const linkNuevo = () => { let si = false; for (const k of ['barL', 'amigoL']) { const x = store.get(k, null); if (x && !x.vio) { si = true; store.set(k, { ...x, vio: 1 }); } } return si; };
const linkBar = () => { const x = store.get('barL', null); return x && Date.now() - x.t < 864e5 && /^[a-z2-9]{6}$/.test(x.b) ? x.b : null; };
const pasaLink = async (hash, text, listo) => { const url = location.origin + location.pathname + hash; if (navigator.share && !layout.pc) return navigator.share({ title: 'Truquito Oriental', text, url }).catch(() => {}); try { await navigator.clipboard.writeText(url); toast(listo); } catch { toast(url, 8000); } };
async function porLink() {
  const b = linkBar(); if (b && db && conAmigos() && $('#mesa').hidden && $('#espera').hidden) { store.quita('barL'); return bares.verBar(b); }
  const i = linkAmigo(); if (!i || !db || !conAmigos() || !amigos.A.listo || !$('#mesa').hidden) return; store.quita('amigoL');
  if (i === hist.yo()) return toast('Ese es tu propio link: pasáselo a un amigo'); if (amigos.A.amigos[i]) return toast(`Ya son amigos con ${amigos.A.amigos[i].n}`); if (amigos.A.pedi[i]) return toast('Ya le habías mandado la solicitud');
  try { const q = await tarda(hist.verDe(i), 5000).catch(() => null); await agrega(i, q || { n: '#' + i.toUpperCase().replace(/(.{4})/, '$1-'), k: 'zorro' }); } catch (x) { console.warn(x); toast(/denied/i.test(x.code + x.message) ? 'Ese link no es de ningún jugador' : 'No se pudo mandar la solicitud. Tocá el link de nuevo.'); }
}
// Abriendo el juego con #respaldo, el dueño baja un archivo con lo que guarda el servidor, con fecha y hora en el nombre.
async function bajaRespaldo() {
  history.replaceState(null, '', location.pathname); try { const t = await servidor.respaldo(await (await conBase()).pase()), d = new Date(), z = n => String(n).padStart(2, '0'), a = el('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = `Respaldo-Servidor-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.json`; a.click(); toast('Respaldo del servidor descargado'); } catch (e) { console.warn(e); toast('No se pudo bajar el respaldo'); }
}
if (location.hash === '#respaldo') setTimeout(bajaRespaldo, 1500);
addEventListener('hashchange', () => { if (/^#(amigo|bar)=/.test(location.hash)) location.reload(); });
function prendeAmigos() { if (!db || !conAmigos()) return; amigos.conectar(db, () => mio, () => { pintaAmigos(); llegoInvitacion(); }).catch(e => console.warn(e)); }
setInterval(() => { revisaSesion(); if (!db || !conAmigos()) return; prendeAmigos(); porLink(); sigueAvisos(); bares.prende(); amigos.pon(!$('#mesa').hidden && V ? 'j' : !$('#espera').hidden ? 's' : 'm'); llegoInvitacion(); }, 1500);
const DONDE = { m: 'Conectado', s: 'En una mesa', j: 'Jugando' };
function pintaAmigos() {
  const X = amigos.A, L1 = Object.entries(X.amigos).sort(([a, x], [b, y]) => !!X.vivo[b] - !!X.vivo[a] || x.n.localeCompare(y.n)), on = L1.filter(([i]) => X.vivo[i]).length, np = Object.keys(X.piden).length;
  $('#mAmS').textContent = !conAmigos() ? 'Invitalos a jugar sin links' : on ? (on === 1 ? '1 conectado' : on + ' conectados') : L1.length ? 'Nadie conectado' : 'Agregá al primero'; $('#mAmigos .nov').hidden = !conAmigos() || !(np || Object.keys(X.invitan).some(i => X.amigos[i])); bares.amistad();
  if (!$('#amigos').open) return; pintaAvisos(); const B = $('#aCuerpo'); B.replaceChildren(); $('#aAgrega').hidden = !conAmigos();
  if (!conAmigos()) { B.append(el('p', '', caida ? 'Se cerró tu sesión en este dispositivo. Entrá de nuevo y ves a tus amigos.' : linkAmigo() ? 'Te pasaron un link para ser amigos. Entrá o creá tu cuenta y la solicitud se manda sola.' : 'Con una cuenta podés agregar amigos, ver quién está conectado e invitarlos a tu mesa con un toque.')); const b = el('button', 'big', caida ? 'Volver a entrar' : 'Entrar o crear cuenta'); b.type = 'button'; b.onclick = () => { $('#amigos').close(); entrar(); }; B.append(b); return; }
  $('#aMio').textContent = amigos.miCodigo();
  const fila = (i, x, sub, cls, ...bs) => { const f = el('li', cls), c = el('div'); c.innerHTML = cara(x.k); const m = el('div'); m.append(nombre(i, x.n, x.k), el('small', '', sub)); f.append(c.firstChild, m); for (const [t, q, h, off] of bs) { const b = el('button', 'big' + (q ? ' quiet' : ''), t); b.type = 'button'; b.disabled = !!off; b.onclick = () => h(b); f.append(b); } return f; };
  const manda = f => async b => { b.disabled = true; try { await f(b); } catch (e) { console.warn(e); b.disabled = false; toast('No se pudo. Probá de nuevo.'); } };
  const inv = Object.entries(X.invitan).filter(([i]) => X.amigos[i]); if (inv.length || np) { const u = el('ul', 'ami'); for (const [i, x] of inv) u.append(fila(i, x, 'Te invita a su mesa', 'on', ['Entrar', 0, () => vaA(i, x.s)])); for (const [i, x] of Object.entries(X.piden)) u.append(fila(i, x, 'Quiere ser tu amigo', '', ['Aceptar', 0, manda(async () => { await amigos.aceptar(i); avisos.contar(db, i, 'acepto', mio.n); })], ['No', 1, manda(async () => { await amigos.rechazar(i); traePedi({ dijeno: i }); })])); B.append(u); }
  const mande = () => { const l = Object.entries(X.pedi).filter(([i]) => !X.amigos[i]).sort(([, x], [, y]) => y.t - x.t); if (!l.length) return; const u = el('ul', 'ami'), mas = deA(u, l, 5, ([i, x]) => fila(i, { n: x.n || 'Sin nombre', k: x.k }, 'Todavía no contestó', 'on2', ['Cancelar', 1, manda(async () => { await amigos.cancelar(i); traePedi({ saca: i }); toast('Solicitud cancelada'); })]), 'mande'); B.append(el('h3', '', 'Solicitudes que mandaste'), u, mas); };
  if (!L1.length) { B.append(el('p', 'nadie', X.listo ? 'Todavía no tenés amigos agregados. Pasale tu código a alguien, o poné el suyo.' : 'Cargando…')); return mande(); }
  const u = el('ul', 'ami'), mas = deA(u, L1, 15, ([i, x]) => { const d = X.vivo[i], ya = invitados[i] && Date.now() - invitados[i] < 3e4; return fila(i, x, d ? DONDE[d] : 'Desconectado', d ? 'on' : '', [ya ? 'Invitado' : 'Invitar', !d, manda(() => invitaA(i, x.n)), (!d && !avisos.hay) || ya]); }, 'amigos'); B.append(u, mas); mande();
}
const invitados = {};
// La sala en la que se está o, si no hay ninguna, una recién armada. Devuelve su código.
async function salaLista(modo) {
  if (!$('#mesa').hidden) throw Object.assign(Error('jugando'), { claro: 'Primero terminá esta partida' }); if ($('#espera').hidden) { for (const d of ['#amigos', '#ficha', '#bares']) $(d).close(); await crear(modo); for (let k = 0; k < 100 && ($('#espera').hidden || !room); k++) await new Promise(r => setTimeout(r, 100)); if ($('#espera').hidden) return ''; } return room;
}
// Invita a la sala en la que se está; si no hay ninguna, primero la arma.
async function invitaA(i, n) {
  if (!(await salaLista('1g'))) return;
  const s = room, esta = amigos.A.vivo[i]; await amigos.invitar(i, s); invitados[i] = Date.now(); pintaAmigos(); setTimeout(pintaAmigos, 30500); if (esta) toast(`Le avisamos a ${n}`);
  if (!avisos.hay || esta === 'j') return; const c = await avisos.mandar(db, i, s, mio.n).catch(e => { console.warn(e); return -1; }); if (!esta) toast(c > 0 ? `Le mandamos un aviso a ${n}` : c < 0 ? `No se pudo avisar a ${n}. Pasale el código de la mesa` : `${n} no tiene los avisos prendidos. Pasale el código de la mesa`);
}
function vaA(i, s) { amigos.responder(i); avisos.limpiar(); setTimeout(() => { location.hash = 'sala=' + s; location.reload(); }, 150); }
function llegoInvitacion() {
  if (!$('#mesa').hidden || $('#invitacion').open || tuto.enMesa?.() || $('#entrar').open || $('#cuenta').open) return; const x = amigos.nueva(); if (!x || x.s === room) return;
  $('#ivC').innerHTML = cara(x.k); $('#ivT').textContent = `${x.n} te invita a jugar`; $('#ivSi').onclick = () => vaA(x.i, x.s); $('#ivNo').onclick = () => { amigos.responder(x.i); $('#invitacion').close(); }; $('#invitacion').showModal(); if (!document.hidden) avisos.limpiar(); fx('turno'); if (cfg.vibrar) navigator.vibrate?.(80);
}
// Avisos al celular. El interruptor vale para este aparato y esta cuenta.
let avYa = false; const avMio = () => { const g = store.get('avisos', null); return g && db?.uid === g.u ? g : null; };
function pintaAvisos() {
  const e = avisos.estado(store.get('avisos', null)), t = { icono: 'En el iPhone los avisos andan desde el ícono: abrí el juego en Safari, tocá Compartir y Agregar a inicio.', negado: 'Los avisos de este juego están bloqueados. Permitilos en los ajustes del celular o del navegador.' }[e];
  $('#aAvisa').hidden = !conAmigos() || e === 'nunca'; $('#aAvisa label').hidden = !!t; $('#avP').hidden = !t; $('#avP').textContent = t || ''; if (!$('#avSw').disabled) $('#avSw').checked = e === 'si';
}
$('#avSw').onchange = async () => { const s = $('#avSw'), si = s.checked; s.disabled = true;
  try { if (si) { const g = db ? await avisos.prender(db) : (await conBase(), await avisos.prender(db)); if (g) { store.set('avisos', g); toast('Listo: te avisamos cuando te inviten'); } else toast('Sin tu permiso no te podemos avisar'); } else { store.quita('avisos'); await avisos.apagar(await conBase()); toast('Avisos apagados'); } }
  catch (e) { console.warn(e); toast(si ? await avisos.porque(e) : 'Avisos apagados', 9000); } s.disabled = false; pintaAvisos(); };
// Cada tanto se vuelve a anotar solo, por si el navegador cambió la dirección del aparato.
function sigueAvisos() { const g = store.get('avisos', null); if (avYa || !g || avisos.estado(g) !== 'si' || (g.v === 2 && avMio() && Date.now() - g.t < 432e5)) return; avYa = true; avisos.prender(db).then(x => x && store.set('avisos', x)).catch(e => console.warn(e)); }
// Tocó el aviso con el juego ya abierto.
navigator.serviceWorker?.addEventListener('message', e => { const s = limpio.codigo(e.data?.sala), i = limpio.id(e.data?.de), ir = e.data?.ir; if (ir === 'amigos') return verAmigos(); if (ir === 'bares') return bares.abrir(); if (!s || s === room) return; if (!$('#mesa').hidden) return toast('Estás en una partida. Cuando termines, entrá desde Amigos'); $('#invitacion').close(); if (db && i) vaA(i, s); else { location.hash = 'sala=' + s; location.reload(); } });
const verAmigos = () => { if (!$('#amigos').open) $('#amigos').showModal(); prendeAmigos(); pintaAmigos(); traePedi(); if (!db && conAmigos()) conBase().then(() => { prendeAmigos(); pintaAmigos(); }).catch(() => toast('No hay conexión')); };
$('#mAmigos').onclick = $('#invAmigos').onclick = verAmigos;
$('#aLink').onclick = () => pasaLink('#amigo=' + hist.yo(), 'Agregame en Truquito Oriental', 'Link copiado. El que lo toque te manda la solicitud');
$('#aCopiar').onclick = async () => { try { await navigator.clipboard.writeText(amigos.miCodigo()); toast('Código copiado'); } catch { getSelection().selectAllChildren($('#aMio')); } };
let pediT = 0; async function traePedi(x) { if (!conAmigos() || !avisos.hay || (!x && Date.now() - pediT < 20000)) return; pediT = Date.now(); try { const d = await conBase(); prendeAmigos(); amigos.ponPedi(await avisos.pedi(d, x)); } catch (e) { console.warn(e); } }
async function agrega(i, q) { if (!db) await conBase(); prendeAmigos(); const era = !!amigos.A.piden[i]; await amigos.pedir(i); if (!era && amigos.A.pedi[i] && q) Object.assign(amigos.A.pedi[i], { n: q.n, k: q.k }); avisos.contar(db, i, era ? 'acepto' : 'amigo', mio.n, q); toast(amigos.A.amigos[i] || era ? 'Ya son amigos' : 'Solicitud enviada'); pintaAmigos(); }
$('#aForm').onsubmit = async e => { e.preventDefault(); const i = amigos.leeCodigo($('#aCod').value); if (!i) return toast('Ese código no es válido: son 8 letras y números'); if (i === hist.yo()) return toast('Ese es tu propio código'); if (amigos.A.amigos[i]) return toast('Ya son amigos'); try { const q = await conBase().then(() => tarda(hist.verDe(i), 5000)).catch(() => null); await agrega(i, q || { n: '#' + i.toUpperCase().replace(/(.{4})/, '$1-'), k: 'zorro' }); $('#aCod').value = ''; } catch (x) { console.warn(x); toast(/denied/i.test(x.code + x.message) ? 'No hay ningún jugador con ese código' : 'No se pudo. Probá de nuevo.'); } };
function botonAmigo(i, n, k = 'zorro') { const d = el('div', 'bAm');
  if (!conAmigos()) { const b = el('button', 'big quiet', 'Agregar como amigo'); b.type = 'button'; b.onclick = () => { if (enPartida() && mio.n) return toast('Para tener amigos, primero guardá tu cuenta desde el menú'); $$('dialog[open]').forEach(x => x.close()); entrar(); toast('Para tener amigos hace falta una cuenta'); }; d.append(b); return d; }
  if (amigos.A.amigos[i]) { const v = amigos.A.vivo[i], b = el('button', 'big', 'Invitar a jugar'); b.type = 'button'; b.disabled = (!v && !avisos.hay) || !$('#mesa').hidden; b.onclick = async () => { b.disabled = true; try { await invitaA(i, n); } catch (e) { console.warn(e); b.disabled = false; toast('No se pudo. Probá de nuevo.'); } }; d.append(el('p', 'hint', `Son amigos. ${v ? DONDE[v] : 'Desconectado'}.`), b); } 
  const X = amigos.A, b = el('button', 'big quiet'); b.type = 'button'; d.append(b); const p = () => { const am = !!X.amigos[i]; b.textContent = am ? 'Sacar de mis amigos' : X.piden[i] ? 'Aceptar como amigo' : X.pedi[i] ? 'Cancelar la solicitud' : 'Agregar como amigo'; b.disabled = false; b.className = am ? 'lnk' : 'big quiet'; }; p();
  b.onclick = async () => { if (X.amigos[i] && b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = `¿Sacar a ${n}? Tocá de nuevo`; return; } b.disabled = true; try { if (X.amigos[i]) { await amigos.sacar(i); toast(`Sacaste a ${n}`); } else if (X.pedi[i] && !X.piden[i]) { await amigos.cancelar(i); traePedi({ saca: i }); toast('Solicitud cancelada'); } else await agrega(i, { n, k }); } catch (e) { console.warn(e); toast('No se pudo. Probá de nuevo.'); } b.dataset.seguro = ''; setTimeout(p, 250); }; return d; }
// El código corto de la sala, para decirlo en voz alta.
let cortoDe = ''; async function ponCorto() { if (!room || cortoDe === room) return; const y = store.get('corto', null), va = y?.s === room && y.v === 2; if (!db && !va) return; const s = cortoDe = room; const x = va ? (Date.now() - y.t < servidor.CORTO ? y : null) : await amigos.corto(db, s, store.get('corto', null)).catch(() => null); if (!x || room !== s) return void (cortoDe = ''); store.set('corto', x); $('#cortoC').textContent = '#' + x.c; $('#corto').hidden = false; }
setInterval(() => { if (!$('#espera').hidden && !$('#invitar').hidden) ponCorto(); }, 1200);
pintaAmigos();

// Tu jugador: se crea una vez y queda en este dispositivo.
function perfil() { const n = $('#pfN'), R = hist.resumen(); n.textContent = mio.n || 'Crear mi jugador'; $('#pfC').innerHTML = marco(mio.k, rango(luces(R.top)).i); $('#mCuenta').hidden = !!store.get('cuenta', null) && !caida; $('#mCuenta').textContent = caida ? 'Volver a entrar' : mio.n && !hist.invitado() ? 'Guardar mi cuenta' : 'Entrar o crear cuenta'; $('#pfS').textContent = hist.invitado() ? 'Invitado' : ''; }
// Sin nombre todavía: primero se elige cómo entrar; un invitado o una cuenta nueva pasan después a ponerse nombre.
function crearJugador(luego) { crearJugador.fn = luego; if (!store.get('invitado', false) && !store.get('cuenta', null)) return entrar(); ponerNombre(); }
function ponerNombre() { $('#cNom').value = mio.n; $('#cuP').textContent = hist.invitado() ? 'Jugás como invitado: esta partida no suma estadísticas ni insignias.' : 'Lo ven los demás jugadores. Después lo podés cambiar sin perder nada.'; if (!$('#cuenta').open) $('#cuenta').showModal(); }
$('#fCuenta').onsubmit = e => { e.preventDefault(); const n = $('#cNom').value.trim().slice(0, 14); if (!n) return $('#cNom').focus(); mio.n = n; store.set('nombre', n); store.set('pj', mio.k); $('#nombre').value = n; cambio(); perfil(); hist.guarda(); $('#cuenta').close(); crearJugador.fn?.(); };
$('#cTengo').onclick = () => { $('#entrar').close(); verHist(); $('#hOtroLado').open = true; $('#historial').showModal(); $('#hOtro').focus(); };
$('#bPerfil').onclick = () => { if (!mio.n || hist.invitado()) return entrar(); verHist(); $('#historial').showModal(); };
$$('.bHist').forEach(b => (b.onclick = () => { $('#ajustes').close(); if (!mio.n || hist.invitado()) return entrar(); verHist(); $('#historial').showModal(); }));
$('#hCopiar').onclick = async () => { try { await navigator.clipboard.writeText(hist.clave()); toast('Código copiado'); } catch { getSelection().selectAllChildren($('#hClave')); } };
$('#hCambiar').onclick = () => pideCambio();
$('#hForm').onsubmit = async e => { e.preventDefault(); try { await conBase(); } catch { toast('No se pudo conectar. Probá de nuevo.'); return; } try { await hist.vincular($('#hOtro').value); toast('Listo, ya sos vos'); setTimeout(() => location.reload(), 900); } catch { toast('Ese código no tiene un jugador guardado'); } };
$('#mirarYo').onclick = async () => { meVoy = true; if (M) M.di({ t: 'suelta' }); else { await db.set(P + 'pres/' + slot, false).catch(() => {}); await db.set(P + 'slots/' + slot, null).catch(() => {}); } location.replace(location.pathname + '?r=' + Date.now() + '#sala=' + room + '&mirar'); };
$('#jugarYo').onclick = () => { location.replace(location.pathname + '?r=' + Date.now() + '#sala=' + room); };
function finish() {
  if (V.phase !== 'over' || fin === V.v || tuto.enMesa()) return; // las manos del tutorial no van al historial ni al Top
  fin = V.v; const mi = E.team(me), w = V.winner === mi, t = V.end?.why === 'tiempo', c = V.n === 4;
  if (V.mira) $('#finL').hidden = true; const lin = V.mira ? '' : apuntar(w); $('#finH').textContent = lin; $('#finH').hidden = !lin;
  $('#fin h2').textContent = V.mira ? `Ganó ${$(w ? '.nom0' : '.nom1').textContent}` : c ? (w ? '¡Ganamos!' : 'Perdimos') : w ? '¡Ganaste!' : 'Perdiste';
  $('#finP').textContent = `${V.score[mi]} a ${V.score[1 - mi]}.` + (t ? (c ? ' Se terminó el tiempo de una jugada.' : w ? (L?.azar && !pres[1 - slot] ? ` ${rv()} se fue.` : ` A ${rv()} se le terminó el tiempo.`) : ' Se te terminó el tiempo.') : '') + (slot > 0 && !L?.azar ? ` La revancha la arma ${nm(0)}.` : '');
  for (let i = 0; i < 4; i++) { const p = seatAt(i); $('#pd' + i).hidden = p === undefined; if (p !== undefined) { $('#pr' + i).replaceChildren(...V.sum.premios[p].map(x => { const f = el('li'); f.innerHTML = insignia(x.t); f.append(el('b', '', x.t), el('span', '', x.d)); return f; })); base[i] = mine(p) === w ? 'feliz' : 'triste'; mood(i, base[i], 0); } }
  leePausa(); $('#mentira').hidden = !V.sum.lie; $('#fin').hidden = false; $('#fin').scrollTop = 0; fx(w ? 'gane' : 'perdi'); if (V.sum.lie) replay();
}
// Repetición: canto, respuesta y recién ahí se dan vuelta las cartas.
function replay() {
  clearTimeout(rpT); const L = V.sum.lie, yo = L.p === me && !V.mira, i = L.p === me || (V.n === 4 && mine(L.p)) ? 0 : 1, otro = L.q ?? 1 - L.p, order = i ? [otro, L.p] : [L.p, otro], say = ['', ''], cu = V.n === 4;
  const put = (m0, m1) => { $('.rpj').innerHTML = [m0, m1].map((m, j) => pj(who[pos(order[j])]).replace('pj n', 'pj ' + m)).join(''); };
  const cards = open => { $('.rcs').innerHTML = order.map(p => `<div>${L.hands[p].map(c => `<img class="cf" src="${open ? csrc(c) : dorso()}" alt="${open ? cname(c) : ''}">`).join('')}</div>`).join(''); };
  const bub = () => { $('.rsay').replaceChildren(...say.map(x => (x ? el('span', '', x) : el('i')))); };
  const M = (a, b) => (i ? put(b, a) : put(a, b));
  const steps = [
    [() => { cards(false); say[i] = say[1 - i] = ''; bub(); M('n', 'n'); $('#rpT').textContent = `Mano ${L.n}. ${['envido', 'real', 'falta'].includes(L.k) ? (yo ? 'Tocás' : `${NM(L.p)} toca`) : yo ? 'Gritás' : `${NM(L.p)} grita`}…`; }, 900],
    [() => { say[i] = SAY[L.k]; bub(); M('habla', 'n'); }, 1500],
    [() => { say[i] = ''; say[1 - i] = 'No quiero'; bub(); M('lucite', 'habla'); }, 1500],
    [() => { say[1 - i] = ''; bub(); cards(true); if (canAnim()) $$('.rcs img').forEach((x, n) => x.animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 220, delay: n * 40, fill: 'backwards' })); M('risa', 'enojo');
      const g = pl(L.gain); $('#rpT').textContent = (yo ? (cu ? 'Les sacaste ' : 'Le sacaste ') : `${NM(L.p)} ${cu ? (i ? 'nos sacó ' : 'les sacó ') : 'te sacó '}`) + g + (L.pts ? ` con ${L.pts[L.p]} de envido contra ${L.pts[otro]}.` : ' con peores cartas.') + ` La muestra era el ${cname(L.muestra)}.`; }, 2200],
    [() => M('feliz', 'n'), 0],
  ];
  const go = n => { steps[n][0](); if (steps[n + 1]) rpT = setTimeout(() => !$('#fin').hidden && go(n + 1), steps[n][1]); }; go(0);
}
$('#rp').onclick = () => replay(); $('#rp').onkeydown = e => { if (e.key === 'Enter') replay(); };
$('#cerrarFin').onclick = () => { $('#fin').hidden = true; };

// ---------- Reacciones y chat ----------
let emoAt = 0;
function emote(i, k) { if (!EMOS[k]) return; turno(i, () => reaccion(i, k)); }
function reaccion(i, k) { $('#say' + i).replaceChildren(); hasta[i] = Date.now() + 1300; const s = document.createElement('span'); s.textContent = EMOS[k][0]; $('#emo' + i).replaceChildren(s); setTimeout(() => s.remove(), 2200); fx('emo'); if (V?.phase !== 'over') mood(i, MOOD[k], 2200); }
const emos = on => { $('#emos').hidden = !on; $('#bEmo').setAttribute('aria-expanded', on); };
$('#bEmo').onclick = e => { e.stopPropagation(); emos($('#emos').hidden); };
document.addEventListener('click', e => { if (!e.target.closest('#emos')) emos(false); });
$('#emos').onclick = e => { const k = e.target.dataset.e; if (k === undefined) return; emos(false); if (Date.now() - emoAt < 1200) return; emoAt = Date.now(); emote(0, +k); if (M) M.di({ t: 'emo', n: +k }); else db.set(P + 'emo/' + slot, k + ':' + emoAt).catch(() => {}); };
let unread = 0;
const badge = () => { $('#unread').hidden = !unread; $('#unread').textContent = unread > 9 ? '9+' : unread; };
function message(m, isNew) {
  const p = document.createElement('p'); p.textContent = String(m.t).slice(0, 200); if (m.p === slot) p.className = 'y'; const de = L?.seats.findIndex(x => x?.s === m.p) ?? -1; if (m.p !== slot && N() === 4 && de >= 0) { const b = document.createElement('b'); b.textContent = NM(de); p.prepend(b); }
  $('#msgs').append(p); $('#msgs').scrollTop = 1e9;
  if (m.p !== slot && isNew && ($('#chat').hidden || layout.pc)) { const t = String(m.t).slice(0, 200); if (!layout.pc) { unread++; badge(); } if (de >= 0) charlita(pos(de), t.length > 60 ? t.slice(0, 58) + '…' : t, 3500); fx('chat'); }
}
// Lo que se dice en la mesa con los botones, y lo que dicen los bots, también queda escrito en el chat. No cuenta como mensaje sin leer.
function anotar(p, t) { const l = $('#msgs'), e = document.createElement('p'); e.textContent = t; e.className = p === me && !V.mira ? 'y d' : 'd'; if (p !== me || V.mira) { const b = document.createElement('b'); b.textContent = NM(p); e.prepend(b); } l.append(e); while (l.children.length > 150) l.firstChild.remove(); l.scrollTop = 1e9; }
const chat = on => { $('#chat').hidden = !on; if (on) { arma(); unread = 0; badge(); $('#msgs').scrollTop = 1e9; if (matchMedia('(hover:hover)').matches) $('#tChat').focus(); } };
$('#bChat').onclick = () => chat($('#chat').hidden);
$('#frases').innerHTML = FRASES.map(t => `<button>${t}</button>`).join('');
$('#frases').onclick = e => { if (e.target.tagName === 'BUTTON') { enviar(e.target.textContent); if (!layout.pc) chat(false); } };
$('#fChat').onsubmit = e => { e.preventDefault(); const t = $('#tChat').value.trim(); if (!t) return; $('#tChat').value = ''; enviar(t); };
let nChat = 0; // cada mensaje va al lugar que sigue: el número lleva el orden, y el resto de dividir por 4, quién habla, así dos a la vez no se pisan
const enviar = t => { const no = () => { $('#tChat').value = t; toast('No se pudo enviar'); }; if (M) return M.di({ t: 'chat', x: t }) || no(); if (nChat > 99) return $('#tChat').value = t, toast('El chat de esta mesa se llenó'); db.set(P + 'chat/' + String(nChat++ * 4 + slot).padStart(3, '0'), JSON.stringify({ p: slot, t })).catch(no); };

$('#bAjustes').onclick = () => { $('#irMenu').hidden = !(P || M); $('#ajustes').dataset.juego = 1; $('#reOpc').open = false; $('#ajustes').showModal(); };
$$('.bAyuda').forEach(b => (b.onclick = () => { $('#ajustes').close(); $('#ayuda').showModal(); }));
$$('[data-close]').forEach(b => (b.onclick = () => (b.dataset.close === 'chat' ? chat(false) : $('#' + b.dataset.close).close())));
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d && $('#enSuma').hidden && !d.hasAttribute('data-elegir')) d.close(); })); // data-elegir: hay que elegir algo, tocar afuera no la cierra
// ---------- Volver atrás ----------
// Un solo camino para las flechas de la pantalla, el botón de atrás del celular y el del navegador: cierra lo último que se abrió, o sube un nivel.
const veo = id => !$('#' + id).hidden;
function salirSala() {
  if (veo('mesa') && V?.phase === 'over') return goHome();
  const j = veo('mesa'); $('#irT').textContent = j ? '¿Salir de la partida?' : '¿Salir de la mesa?'; $('#irNo').textContent = j ? 'Seguir jugando' : 'Quedarme';
  $('#irP').textContent = L?.azar && j ? 'Tenés un minuto para volver desde el menú, con “Volver a la partida”. Después gana el otro.' : (j ? 'No se pierde: volvés desde el menú, con “Volver a la partida”.' : !slot && ['1g', '2g'].includes(L?.modo) ? 'La mesa se borra, y si ya entró alguien se le avisa.' : 'Todavía no empezaron: después armás otra desde Jugar.') + (j && L?.seats?.some(x => x && x.s !== undefined && x.s !== slot) ? ' Mientras tanto, los demás te ven desconectado.' : '');
  if (!$('#irse').open) $('#irse').showModal();
}
function atras() {
  const d = abiertas.filter(x => x.open).pop();
  if (d) { if (d.id === 'bares' && bares.atras()) return; if (d.id === 'entrar' && !$('#enSuma').hidden) return; if (d.id === 'entrar' && !$('#mVolver').hidden) return $('#mVolver').click(); return d.close(); }
  if (!layout.pc && veo('chat')) return chat(false);
  if (veo('mesa') && veo('coach')) return $('#cSalir').click();
  if (veo('buscar')) { if (dejaCola) { noBusca(); show('jugar'); } return; }
  if (veo('jugar') || veo('tuto')) return alMenu();
  if (veo('aviso')) return goHome();
  if (veo('mesa') || veo('espera')) salirSala();
}
$$('.bAtras').forEach(b => (b.onclick = atras)); $('#irMenu').onclick = () => { $('#ajustes').close(); salirSala(); }; $('#irNo').onclick = () => $('#irse').close(); $('#irSi').onclick = $('#finMenu').onclick = goHome;
addEventListener('contextmenu', e => { if (e.target.closest?.('img,svg,button,.cara,#mesa') && !e.target.closest('input,textarea,a,#msgs')) e.preventDefault(); }); // apretar largo una carta abría la foto
addEventListener('dragstart', e => { if (e.target.matches?.('img')) e.preventDefault(); });
addEventListener('popstate', e => {
  if (!puesto) { if (!room && e.state?.s && /sala=/.test(location.hash)) history.replaceState(null, '', location.pathname); return; } // una sala que ya se dejó no vuelve sola
  puesto = false; if (location.href !== dondeA) return arma(); // cambió la dirección: no fue "atrás"
  if (!hondo()) return history.back(); atras(); arma();
});
// En la mesa: tocar a alguien abre su perfil.
$('#mesa').addEventListener('click', e => { const x = e.target.closest('#pj1,#pl1,#pj2,#pl2,#pj3,#pl3,#s1 b'); if (!x || e.target.closest('button') || !L) return; const i = x.closest('#s1') ? (N() === 2 ? 1 : 0) : +x.id.slice(2); if (!i) return; const p = seatAt(i), g = p === undefined ? null : gente(p); if (!g || g.yo) return; if (g.bot) return toast(`${g.n} es un bot`); if (limpio.id(g.i)) verFicha(g.i, { n: g.n, k: g.k }); });
$('#ajustes').addEventListener('close', resetRe);
window.addEventListener('hashchange', () => { if (location.hash && room && !location.hash.includes(room)) location.reload(); });
// Instalable: el navegador avisa cuándo se puede; en iPhone se hace a mano.
let inst; const alone = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone;
const ios = /iPhone|iPad/.test(navigator.userAgent);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst = e; $$('.bInst').forEach(b => (b.hidden = false)); });
if (ios && !alone) $$('.bInst').forEach(b => (b.hidden = false));
$$('.bInst').forEach(b => (b.onclick = async () => { if (!inst) return toast('En Safari: Compartir, Agregar a inicio'); inst.prompt(); await inst.userChoice; inst = null; $$('.bInst').forEach(x => (x.hidden = true)); }));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
for (const [id, n] of [['#nivel', 'niv'], ['#nivel2', 'niv2']]) $(id).innerHTML = Object.entries(NIVELES).map(([k, x]) => `<label><input type="radio" name="${n}" value="${k}"><span>${x.t}<small>${x.d}</small><small class="lz">Ganarle da ${ganarle(k)}</small></span></label>`).join('');
// El tutorial usa esta misma mesa, pero con su propia partida: no toca la sala, la base ni el historial.
tuto.armar({ store, fx, show, precarga, decidir: (s, p, n) => decidir(s, p, CARACTER[2], n)?.a, csrc, dorso, pj, cara, fosforos, canAnim, nada, inicio: alMenu,
  ocupado: () => !!escuchando() || !!qT, pinta: v => render(v), limpiar: () => { limpiarMesa(); L = null; putNames(); layout(); },
  mesa: (sala, jugar, hablar) => { limpiarMesa(); L = sala; slot = me = 0; mira = false; pres = {}; send = jugar; sendHabla = hablar; putNames(); },
  jugarBot: () => (mio.n ? crear('1b', 'tranqui') : crearJugador(() => crear('1b', 'tranqui'))) });
{ const t = store.get('tuto', null), n = Object.keys(t?.ok || {}).length; $('#mTutoS').textContent = n ? (n >= 10 ? 'Ya egresaste' : `Vas por la sesión ${n + 1} de 10`) : 'Desde cero, con instructor'; }
bares.armar({ caida: () => caida, linkBar, pasaLink, deA, store, toast, cara, nombre, hist, amigos, entrar, conBase, agrega, traePedi, conCuenta: conAmigos, mio: () => mio, armaSala: salaLista, secreto: () => miSecreto(), irSala: s => { if (s === room) return; if (!$('#mesa').hidden) return toast('Primero terminá esta partida'); location.hash = 'sala=' + s; location.reload(); } });
putNames(); applyCfg(); perfil(); boot();
// Abrió el juego tocando un aviso que no era de una sala.
{ const ir = { '#amigos': verAmigos, '#bares': () => bares.abrir() }[location.hash]; if (ir) { history.replaceState(null, '', location.pathname); setTimeout(() => { if (!document.querySelector('dialog[open]')) ir(); }, 300); } }

// Versión y cambios, al pie de Ajustes.
$('#verN').textContent = `Versión ${VERSIONES[0][0]} · qué cambió`;
$('#verL').replaceChildren(...VERSIONES.flatMap(([n, f, c]) => { const h = document.createElement('h4'), u = document.createElement('ul'); h.textContent = f; u.append(...c.map(t => Object.assign(document.createElement('li'), { textContent: t }))); return [h, u]; }));
// Las piezas del panel se traen con el menú abierto, así la primera mesa ya aparece vestida.
setTimeout(() => ['cartel-crema', 'cartel-madera', 'pizarra', 'pared'].forEach(n => { new Image().src = n + '.webp'; }), 1200);
