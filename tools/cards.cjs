const sharp=require('sharp');const fs=require('fs');
const S={clubs:'b',coins:'o',cups:'c',swords:'e'};
(async()=>{for(const s in S)for(const n of [1,2,3,4,5,6,7,10,11,12]){
const f=`./taller/cards-src/card_${s}_${String(n).padStart(2,'0')}.svg`;
await sharp(f,{density:72*300/66,unlimited:true}).resize({width:300,height:462,fit:'fill'}).flatten({background:'#fff'}).webp({quality:82}).toFile(`./public/cartas/${S[s]}${n}.webp`)}
const all=[];for(const s in S)for(const n of [1,2,3,4,5,6,7,10,11,12])all.push(`${S[s]}${n}`);
const comp=await Promise.all(all.map(async(k,i)=>({input:await sharp(`./public/cartas/${k}.webp`).resize(120).png().toBuffer(),left:(i%10)*126+4,top:Math.floor(i/10)*192+4})));
await sharp({create:{width:1268,height:772,channels:3,background:'#275'}}).composite(comp).png().toFile('./taller/sheet.png')})()
