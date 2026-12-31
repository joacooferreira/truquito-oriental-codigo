// Personajes propios, ilustrados. Cada archivo es una tira de 8 expresiones; la clase elige cuál se ve.
export const PJS = ['carpincho', 'zorro', 'tero', 'mulita', 'abuela', 'pirata', 'vampiro', 'robot', 'leopardo', 'lobo', 'vaca', 'sapo', 'dodo', 'nandu', 'paloma', 'aguila', 'yacare', 'tucan', 'chancho'];
export const RETIRADOS = ['pirata', 'vampiro', 'robot']; // ya no se eligen ni los usan los bots; el que lo tenía lo conserva
export const PJS_ELEGIR = PJS.filter(k => !RETIRADOS.includes(k));
export const PJ_NAME = { carpincho: 'Carpincho', zorro: 'Zorro', tero: 'Tero', mulita: 'Mulita', abuela: 'Abuela', pirata: 'Pirata', vampiro: 'Vampiro', robot: 'Robot', leopardo: 'Leoparda', lobo: 'Lobo', vaca: 'Vaca', sapo: 'Sapo', dodo: 'Dodo', nandu: 'Ñandú', paloma: 'Paloma', aguila: 'Águila', yacare: 'Yacaré', tucan: 'Tucán', chancho: 'Chancho', washington: 'Washington', rulo: 'Rulo' }; // los dos últimos son los instructores: no se eligen como personaje propio
const cual = k => (Object.hasOwn(PJ_NAME, String(k)) ? k : 'zorro'); // nunca se arma HTML con un nombre que no esté en la lista
export const pj = k => `<div class="pj n" aria-hidden="true"><i style="background-image:url(pjs/${cual(k)}.webp)"></i></div>`;
export const cara = k => `<i class="cara" style="background-position:${Math.max(0, PJS.indexOf(k)) / (PJS.length - 1) * 100}% 0"></i>`;
