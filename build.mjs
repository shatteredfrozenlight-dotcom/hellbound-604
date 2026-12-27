import {build} from 'esbuild';import fs from 'fs';
// "node build.mjs view out.js" bundles the character viewer that test/figures.py uses
const [,,only,out]=process.argv;
const r=await build({entryPoints:[only?.includes('/')?only:`src/${only||'main'}.js`],bundle:true,minify:true,format:only?'iife':'esm',target:'es2022',write:false,legalComments:'eof',loader:{'.wasm':'binary'},external:['fs','path'],
 // the texture unpacker is a plain script inside a package of modules: give it an export
 plugins:[{name:'basis',setup(b){b.onLoad({filter:/basis_transcoder\.js$/},a=>({contents:fs.readFileSync(a.path,'utf8').replace(/if \(typeof exports[\s\S]*$/,'')+'\nexport default BASIS;',loader:'js'}))}}]});
if(only){fs.writeFileSync(out,r.outputFiles[0].text);process.exit()}
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
const ff=(n,w,p)=>`@font-face{font-family:"${n}";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const f=[500,600,700,800].map(w=>ff('Barlow Condensed',w,'barlow-condensed')).join('')+ff('Big Shoulders Stencil Display',900,'big-shoulders-stencil-display');
const mk=`@font-face{font-family:"Market TC";font-weight:900;src:url(data:font/woff2;base64,${fs.readFileSync('src/market.woff2').toString('base64')}) format("woff2")}`;
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',fs.readFileSync('src/index.html','utf8').replace('/*FONTS*/',()=>f+mk).replace('/*JS*/',()=>js));fs.copyFileSync('src/film.webm','dist/film.webm');console.log(js.length);
