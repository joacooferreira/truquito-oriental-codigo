// Carpetas que usan las pruebas. ANTERIOR es la última versión publicada, ya compilada (ver README).
const path=require('path'),fs=require('fs'),RAIZ=path.resolve(__dirname,'..'),ANTERIOR=process.env.ANTERIOR||path.resolve(RAIZ,'../anterior');
process.env.FOTOS_EN??=path.join(RAIZ,'fotos');fs.mkdirSync(path.join(process.env.FOTOS_EN,'tuto'),{recursive:true});
module.exports={RAIZ,ANTERIOR};
