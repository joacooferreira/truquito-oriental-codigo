const sharp=require('sharp');const P='./public/cartas/';const fs=require('fs');(async()=>{const m={azul:[[24,58,140],[255,255,255]],rojo:[[176,28,40],[255,255,255]],verde:[[20,102,70],[255,255,255]],antiguo:[[92,48,26],[244,230,200]]};
const base=await sharp('./taller/cards-src/card_back.svg',{density:330,unlimited:true}).resize({width:260,height:400,fit:'fill'}).flatten({background:'#fff'}).greyscale().normalise().raw().toBuffer({resolveWithObject:true});
const n=base.info.width*base.info.height,ch=base.info.channels;const outs=[];
for(const k in m){const [a,b]=m[k];const o=Buffer.alloc(n*3);for(let i=0;i<n;i++){const g=Math.min(1,base.data[i*ch]/255*1.05);for(let c=0;c<3;c++)o[i*3+c]=a[c]+(b[c]-a[c])*g}
await sharp(o,{raw:{width:260,height:400,channels:3}}).webp({quality:76}).toFile(P+'dorso-'+k+'.webp');outs.push({input:await sharp(P+'dorso-'+k+'.webp').resize(200).png().toBuffer(),left:outs.length*210,top:0})}
fs.rmSync(P+'dorso.webp',{force:true});await sharp({create:{width:840,height:308,channels:3,background:'#275'}}).composite(outs).png().toFile('./taller/dorsos.png')})()
