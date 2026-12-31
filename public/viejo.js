// Si el navegador es demasiado viejo para el juego, lo dice en vez de dejar la pantalla muerta. Escrito a la antigua, para que hasta esos lo entiendan.
(function () {
  var s = document.createElement('script'), d = document.createElement('dialog');
  if ('noModule' in s && d.showModal && window.WebSocket && window.crypto && String.prototype.matchAll && window.CSS && CSS.supports && CSS.supports('aspect-ratio', '1')) return;
  var a = document.createElement('div'), t = document.createElement('p'), p = document.createElement('p');
  a.id = 'viejo'; a.setAttribute('role', 'alert');
  a.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:99999;background:#120b07;color:#fff5dd;padding:60px 24px;text-align:center;font:18px/1.5 sans-serif;overflow:auto';
  t.style.cssText = 'font-size:24px;font-weight:bold;margin:0 0 14px'; p.style.margin = '0 auto'; p.style.maxWidth = '460px';
  t.appendChild(document.createTextNode('Este navegador no llega'));
  p.appendChild(document.createTextNode('Es una versión vieja y el juego no puede funcionar. Actualizalo, o abrí el mismo link en Chrome, Firefox, Edge o Safari al día. En iPhone hace falta iOS 15.4 o más nuevo: Ajustes, General, Actualización de software.'));
  a.appendChild(t); a.appendChild(p); document.body.appendChild(a);
})();
