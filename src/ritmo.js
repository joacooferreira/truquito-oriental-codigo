// Tiempos y modales de la mesa. Los usa igual quien arbitre: el celular del que armó la sala o el servidor.
import { CARACTER } from './bot.js';
export const DUR = { carta: 60, pts: 1550, tarde: 900, tanto: 1150, flor: 2500, cfe: 2500, cf: 2500, cfr: 2500, perros: 2900, enley: 1700, apunto: 1700, dice: 900, emo: 60 }; // lo que tarda en mostrarse cada aviso
export const HABLA = { veni: '¡Vení!', toca: '¡Tocá!', juga: '¡Jugá!', grita: '¡Gritá!' };
export const animo = k => CARACTER[{ carpincho: 2, zorro: 2, tero: 0, mulita: 1, abuela: 3, pirata: 0, vampiro: 3, robot: 2, dodo: 0, nandu: 0, paloma: 2, aguila: 3, yacare: 3, tucan: 0, chancho: 1 }[k] ?? 0];
export const CUPO = { '1g': { n: 2, max: 1 }, '1b': { n: 2, max: 0 }, '2g': { n: 4, max: 3 }, '2b': { n: 4, max: 1 } }; // lugares y cuántas personas entran además de quien arma la sala
