import { initializeApp } from 'firebase/app';
import { initializeAuth, signInAnonymously, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithCredential, GoogleAuthProvider, OAuthProvider, signOut, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth';
import { getDatabase, ref, set, get, update, push, onValue, onChildAdded, onDisconnect, query, limitToLast, orderByValue, serverTimestamp, forceWebSockets, goOffline, goOnline } from 'firebase/database';
import config from './config.js';
const tope = (p, ms, t) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, Object.assign(new Error(t), { code: t })))]);
// Solo WebSocket. El otro camino de Firebase carga lo que manda la base como código (etiquetas script), y obligaba a permitir scripts de cualquier base de Firebase del mundo.
forceWebSockets();
let auth0 = null;
const hayRed = () => tope(fetch('https://identitytoolkit.googleapis.com/', { mode: 'no-cors', cache: 'no-store' }), 5000, 'sin-red').then(() => true, () => false);
export async function connect(esperaCuenta) {
  // Sin getAuth(): en celulares carga además una pieza de apis.google.com para el login con ventana, que acá no se usa.
  // Si el navegador la bloquea (Brave, bloqueadores de anuncios), dejaba todo trabado.
  const app = initializeApp(config), auth = auth0 ||= initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence] });
  await tope(auth.authStateReady(), esperaCuenta ? 20000 : 8000, 'sesion').catch(e => console.warn(e)); // con cuenta se espera más: entrar como invitado antes de tiempo la pisaba
  let user = auth.currentUser;
  for (let i = 0; !user; i++) {
    try { user = (await tope(signInAnonymously(auth), 9000, 'demora')).user; }
    catch (e) { if (i === 2) throw e; await new Promise(r => setTimeout(r, 700 * (i + 1))); }
  }
  const db = getDatabase(app), r = p => ref(db, p);
  // Si la red no deja abrir el WebSocket, Firebase reintenta callado para siempre. Acá se corta y se dice por qué: 'ws' es que hay internet pero esa conexión no abre.
  let no; const abre = new Promise(ok => { no = onValue(r('.info/connected'), s => { if (s.val()) ok(); }); });
  let salio = false; const ve = () => (salio = true); document.addEventListener('visibilitychange', ve);
  try {
    for (;;) try { salio = document.hidden; await tope(abre, 12000, 'ws'); break; } catch (e) { if (salio) continue; if (!(await hayRed())) e.code = 'sin-red'; throw e; } // si la persona salió de la página, el reloj del celular se frena: se cuenta de nuevo
  } finally { no(); document.removeEventListener('visibilitychange', ve); }
  // Al irse de la página se corta en el momento: el navegador puede dejarla dormida con la conexión abierta, y los demás tardaban un minuto y medio en enterarse.
  addEventListener('pagehide', () => goOffline(db)); addEventListener('pageshow', e => e.persisted && goOnline(db));
  auth.languageCode = 'es';
  const quien = u => (u.isAnonymous ? null : { u: u.uid, mail: u.email || '', google: u.providerData.some(x => x.providerId === 'google.com') });
  const entra = async p => { const u = (await tope(p, 15000, 'demora')).user; yo.uid = u.uid; yo.cuenta = quien(u); return yo.cuenta; };
  const yo = {
    uid: user.uid,
    // La cuenta con la que se entró, o null. Entrar cambia el uid: por eso solo se hace fuera de una partida, y después se recarga.
    cuenta: quien(user),
    entrar: (m, c) => entra(signInWithEmailAndPassword(auth, m, c)),
    registrar: (m, c) => entra(createUserWithEmailAndPassword(auth, m, c)),
    conGoogle: (t, c) => entra(signInWithCredential(auth, GoogleAuthProvider.credential(t)).catch(e => { if (!/nonce/.test(e.code + e.message)) throw e; return signInWithCredential(auth, new OAuthProvider('google.com').credential({ idToken: t, rawNonce: c })); })),
    olvide: m => tope(sendPasswordResetEmail(auth, m), 15000, 'demora'),
    salir: () => signOut(auth),
    // El pase que prueba quién es ante el servidor de avisos. Dura una hora y Firebase lo renueva solo.
    pase: () => auth.currentUser.getIdToken(),
    // A qué hora se entró de verdad (con mail o Google), en segundos. Las reglas lo miran para cambiar el código de jugador.
    entro: async () => Number((await auth.currentUser.getIdTokenResult()).claims.auth_time) || 0,
    get: async p => (await get(r(p))).val(),
    set: (p, v) => set(r(p), v),
    update: (p, m) => update(p ? r(p) : ref(db), m),
    push: (p, v) => push(r(p), v),
    on: (p, cb, err) => onValue(r(p), s => cb(s.val()), err),
    onChild: (p, cb, err) => onChildAdded(query(r(p), limitToLast(80)), s => cb(s.key, s.val()), err),
    // Los n valores más altos de una lista, mientras se los mira. Baja la lista una sola vez; después Firebase manda solo lo que cambió. Devuelve cómo dejar de escuchar.
    onLista: (p, n, cb, err) => onValue(query(r(p), orderByValue(), limitToLast(n)), s => cb(s.val()), err),
    // Lo que la base tiene que borrar sola cuando se corte la conexión.
    alIrse: p => { onDisconnect(r(p)).remove().catch(() => {}); },
    ahora: serverTimestamp(),
    duerme: si => (si ? goOffline : goOnline)(db),
    onLine: cb => onValue(r('.info/connected'), s => cb(!!s.val())),
    // Marca presencia mientras haya conexión y la baja sola si se corta.
    presence: p => onValue(r('.info/connected'), async s => { if (s.val()) { await onDisconnect(r(p)).set(false); await set(r(p), true); } }),
  };
  return yo;
}
