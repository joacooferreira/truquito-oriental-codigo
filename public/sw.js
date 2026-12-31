// Se guarda sin los parámetros del link, así hay una sola copia de cada cosa.
// Página y código: siempre lo último, con copia por si no hay red. Imágenes, música y letras: de la copia.
const V = 'truquito-1';
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(['./', 'app.js', 'style.css', 'viejo.js', 'manifest.webmanifest'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x.startsWith('truquito')).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const keep = r => { if (r.ok && r.status === 200) { const c = r.clone(); caches.open(V).then(x => x.put(u.origin + u.pathname, c)); } return r; };
  if (/\.(webp|mp3|woff2|png)$/.test(u.pathname)) e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(keep)));
  else e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
// Avisos. Lo que llega viene cifrado por el servidor del juego, y trae solo qué pasó, nombres y a dónde va: el texto se arma acá. Todo se muestra como texto.
const DICE = {
  '': (n) => [`${n} te invita a jugar`, 'Tocá para sentarte a su mesa.'],
  amigo: (n) => [`${n} quiere ser tu amigo`, 'Tocá para contestarle.', 'amigos'],
  acepto: (n) => [`${n} aceptó tu solicitud`, 'Ya se pueden invitar a jugar.', 'amigos'],
  mesa: (n, b) => [`${n} armó mesa en ${b}`, 'El primero que toca, se sienta.'],
  invbar: (n, b) => [`${n} te invita a su bar`, `En ${b} te guardan un lugar en el mostrador.`, 'bares'],
  pidebar: (n, b) => [`${n} quiere entrar a ${b}`, 'Tocá para contestarle.', 'bares'],
  sosbar: (n, b) => [`Ya sos de ${b}`, 'Pasá y saludá.', 'bares'],
};
self.addEventListener('push', e => {
  let x = {}; try { x = e.data.json() || {}; } catch { /* vacío */ }
  const va = (r, v) => (typeof v === 'string' && r.test(v) ? v : ''), corto = (v, l, d) => (typeof v === 'string' && v ? v.slice(0, l) : d), q = typeof x.q === 'string' && Object.prototype.hasOwnProperty.call(DICE, x.q) ? x.q : '';
  const sala = va(/^[a-z0-9]{4,12}$/, x.s), de = va(/^[a-z0-9]{8}$/, x.i), [t, body, ir = ''] = DICE[q](corto(x.n, 14, 'Un amigo'), corto(x.b, 18, 'tu bar'));
  e.waitUntil(clients.matchAll({ type: 'window' }).then(l => {
    // Con el juego a la vista ya se ve adentro. En iPhone hay que mostrarlo igual: si no, Apple corta los avisos.
    if (l.some(c => c.visibilityState === 'visible') && !/iPhone|iPad|Macintosh/.test(navigator.userAgent)) return;
    return self.registration.showNotification(t, { body, icon: 'icono-192.png', badge: 'icono-192.png', tag: q ? q + (de || x.n || '') : 'inv-' + de, renotify: true, lang: 'es', data: { sala, de, ir } });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const { sala, de, ir } = e.notification.data || {};
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => x.visibilityState === 'visible') || l[0]; if (!c) return clients.openWindow(sala ? './#sala=' + sala : ir ? './#' + ir : './'); c.postMessage({ sala, de, ir }); return c.focus(); }));
});
