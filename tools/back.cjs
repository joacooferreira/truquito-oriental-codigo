const sharp=require('sharp');(async()=>{const P='./public/';
await sharp('./taller/cards-src/card_back.svg',{density:72*300/66,unlimited:true}).resize({width:300,height:462,fit:'fill'}).flatten({background:'#fff'}).webp({quality:78}).toFile(P+'cartas/dorso.webp');
const c=await sharp(P+'cartas/e1.webp').resize({height:400}).rotate(8,{background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();
const d=await sharp(P+'cartas/o2.webp').resize({height:400}).rotate(-10,{background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();
await sharp({create:{width:512,height:512,channels:3,background:'#1d5b43'}}).composite([{input:d,left:20,top:40},{input:c,left:170,top:40}]).png().toFile(P+'icono.png')})()
