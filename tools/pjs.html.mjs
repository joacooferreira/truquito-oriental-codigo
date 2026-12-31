import {PJS,pj} from '../src/pjs.js';import fs from 'fs';
const css=fs.readFileSync('/tmp/pj.css','utf8');const M=['n','habla','feliz','risa','enojo','triste','lucite'];
fs.writeFileSync('./taller/pj.html',`<style>${css}*{animation:none!important}body{margin:0;background:#1d5b43;display:grid;grid-template-columns:repeat(7,150px);gap:6px}div{height:154px;overflow:hidden}</style>`+PJS.map(k=>M.map(m=>`<div>${pj(k).replace('pj n','pj '+m)}</div>`).join('')).join(''));
