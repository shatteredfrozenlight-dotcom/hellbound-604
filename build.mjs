import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',target:'es2022',write:false,legalComments:'eof'});
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
const ff=(n,w,p)=>`@font-face{font-family:"${n}";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const f=[500,600,700,800].map(w=>ff('Barlow Condensed',w,'barlow-condensed')).join('')+ff('Big Shoulders Stencil Display',900,'big-shoulders-stencil-display');
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',fs.readFileSync('src/index.html','utf8').replace('/*FONTS*/',()=>f).replace('/*JS*/',()=>js));console.log(js.length);
