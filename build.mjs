import {build} from 'esbuild';import fs from 'node:fs';
const {outputFiles}=await build({entryPoints:['src/app.js'],bundle:true,format:'iife',target:'es2020',minify:true,write:false,legalComments:'inline'});
const code=outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
fs.writeFileSync('index.html',fs.readFileSync('src/index.template.html','utf8').replace('/* APP_BUNDLE */',()=>code));
console.log('Built standalone index.html with Three.js included.');
