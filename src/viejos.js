// Lo que les falta a navegadores de hace unos años y el juego usa. Se carga antes que nada. En los actuales no hace nada.
const pon = (o, k, f) => { if (!o[k]) Object.defineProperty(o, k, { value: f, writable: true, configurable: true }); };
for (const C of [Array, String]) pon(C.prototype, 'at', function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; });
pon(Array.prototype, 'findLast', function (f, t) { for (let i = this.length - 1; i >= 0; i--) if (f.call(t, this[i], i, this)) return this[i]; });
pon(Object, 'hasOwn', (o, k) => Object.prototype.hasOwnProperty.call(o, k));
pon(globalThis, 'structuredClone', x => (x === undefined ? x : JSON.parse(JSON.stringify(x)))); // acá solo se copian datos simples: partidas e historial
if (typeof Element !== 'undefined') for (const C of [Element, Document, DocumentFragment]) pon(C.prototype, 'replaceChildren', function (...n) { while (this.lastChild) this.removeChild(this.lastChild); this.append(...n); });
