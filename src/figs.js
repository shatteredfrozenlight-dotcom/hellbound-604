// the sculpted models, unpacked the first time each is needed
import * as T from 'three';
import PEOPLE from './people.json';
import BASIS from 'three/examples/jsm/libs/basis/basis_transcoder.js';
import WASM from 'three/examples/jsm/libs/basis/basis_transcoder.wasm';
// people are textured human models (tools/people.py)
export const FIG=PEOPLE;
const TX={},raw=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
// Skins travel in a form that is turned straight into what this phone's graphics chip reads, and they stay packed in its memory:
// a quarter of the room ordinary pictures take, at the same size. M is the unpacker, FM which layout to ask for
let M=null,FM=null,lite=0;
const layouts=R=>{const h=n=>R.extensions.has(n);if(h('WEBGL_compressed_texture_etc'))return{a:[1,T.RGBA_ETC2_EAC_Format],c:[0,T.RGB_ETC2_Format],r:[0,T.RGB_ETC2_Format]};
 if(h('WEBGL_compressed_texture_s3tc')&&h('WEBGL_compressed_texture_s3tc_srgb')&&h('EXT_texture_compression_rgtc'))return{a:[3,T.RGBA_S3TC_DXT5_Format],c:[2,T.RGB_S3TC_DXT1_Format],r:[4,T.RED_RGTC1_Format]};return null};
export const slot=col=>{const t=new T.CompressedTexture([],4,4,T.RGBA_ETC2_EAC_Format);t.anisotropy=4;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;if(col)t.colorSpace=T.SRGBColorSpace;t.userData.col=col;plain(t);return t};
const whole=t=>(t.userData.full=1,t);
export const skinTex=k=>TX[k]??=FIG[k].map?{map:slot(1),hgt:whole(slot(0))}:null;
const rest=()=>new Promise(r=>setTimeout(r));
// what a figure wears while its skin is on the way, or if it never arrives: a plain figure beats a black one
const plain=t=>{t.dispose();t.format=T.RGBAFormat;t.isCompressedTexture=false;t.isDataTexture=true;t.mipmaps=[];t.minFilter=T.LinearFilter;t.image={width:1,height:1,data:new Uint8Array(t.userData.col?[150,128,112,255]:[128,128,128,255])};t.needsUpdate=true};
// L: [what to ask the unpacker for, what to tell the chip]
const level=(f,L,i)=>{const n=f.getImageTranscodedSizeInBytes(i,0,0,L[0]),d=new Uint8Array(n);if(!n||!f.transcodeImage(d,i,0,0,L[0],0,-1,-1))throw Error('will not unpack');return{data:d,width:Math.max(1,f.getWidth()>>i),height:Math.max(1,f.getHeight()>>i)}};
// done in small bites with a breath between them, so travelling to a boss never holds up a frame for long
async function unpack(R,k){const x=skinTex(k);if(!x||x.on)return;const me=x.on={};for(const n of['map','hgt'])await fill(R,x[n],FIG[k][n],()=>x.on==me,k+' '+n)}
export async function fill(R,t,b64,want=()=>true,k='',skip=0){{let f;try{f=new M.KTX2File(raw(b64));if(!f.isValid()||!f.startTranscoding())throw Error('unreadable');
   const all=async(L,i,m=[])=>{for(;i<f.getLevels();i++){m.push(level(f,L,i));if(i<3){await rest();if(!want())return null}}return m};let L=FM&&FM[t.userData.col||t.userData.full?f.getHasAlpha()?'a':'c':'r'],m;
   // a chip or unpacker that will not do the packed layout still gets its skins, in full or at half size
   try{m=L&&await all(L,skip)}catch{L=null}if(!L)m=await all(L=[13,T.RGBAFormat],lite?1:skip);if(!m)return;
   t.dispose();t.minFilter=T.LinearMipmapLinearFilter;t.format=L[1];t.isCompressedTexture=L[0]!=13;t.isDataTexture=L[0]==13;t.mipmaps=m;t.image={width:m[0].width,height:m[0].height,data:t.isDataTexture?m[0].data:undefined};t.needsUpdate=true;R.initTexture(t);t.mipmaps=m.map(q=>({width:q.width,height:q.height,data:null}));t.image={width:m[0].width,height:m[0].height}}
  catch(e){console.warn('picture',k,e?.message||e);plain(t)}finally{try{f?.close();f?.delete()}catch{}}}}
const BIG=['kilo','panda','stag','coon','pig'];
// hand everyone's skin to the graphics chip before play starts, so nobody pops in or stutters. The bosses wait until
// you travel to one, and only the latest keeps its place in graphics memory
// the unpacker gets itself ready in the background while the city is being built
const early=BASIS({wasmBinary:WASM}).catch(e=>e instanceof Error?e:Error(String(e)));
export const ready=async(R,low)=>{lite=low;try{M=await early;if(M instanceof Error)throw M;M.initializeBasis()}catch(e){M=null;console.warn('skins',e?.message||e)}FM=layouts(R)};
export const dress=async(R,low,only)=>{for(const k in FIG)if((!only||only.includes(k))&&!BIG.includes(k)&&FIG[k].map)await unpack(R,k)};
export const dressBoss=async(R,k)=>{for(const o of BIG)if(o!=k&&TX[o]?.on){TX[o].on=0;plain(TX[o].map);plain(TX[o].hgt)}if(FIG[k]?.map)await unpack(R,k)};
const bin=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
// Which cloth is trousers: pieces of clothing that start below the knee and stop at the waist. They are marked in the slot number
// (2 becomes 2.4), so that a shirt and the jeans under it can be dyed apart
function waist(a,P,I){const n=P.length/3,par=new Int32Array(n).map((_,i)=>i),at=new Map(),find=i=>{while(par[i]!=i)i=par[i]=par[par[i]];return i},cl=i=>a[i*4+3]==128;for(let i=0;i<n;i++){if(!cl(i))continue;const k=Math.round(P[i*3]*4000)+','+Math.round(P[i*3+1]*4000)+','+Math.round(P[i*3+2]*4000),o=at.get(k);if(o==null)at.set(k,i);else par[find(i)]=find(o)}
 for(let i=0;i<I.length;i+=3){if(!cl(I[i])||!cl(I[i+1])||!cl(I[i+2]))continue;par[find(I[i])]=find(I[i+1]);par[find(I[i+2])]=find(I[i+1])}const lo={},hi={};for(let i=0;i<n;i++)if(cl(i)){const r=find(i),y=P[i*3+1];lo[r]=Math.min(lo[r]??9,y);hi[r]=Math.max(hi[r]??-9,y)}for(let i=0;i<n;i++)if(cl(i)){const r=find(i);if(lo[r]<.72&&hi[r]<1.25)a[i*4+3]=153}return a}
const cache={};
export function geo(k,lo){const key=lo?k+'~':k;if(cache[key])return cache[key];const f=lo&&FIG[k].far||FIG[k],g=new T.BufferGeometry(),n=f.n;const p=bin(f.p,Int16Array),P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=p[i]/32767*f.ext;const C=new Float32Array(n*3).fill(1);if(f.c){const c=bin(f.c,Uint8Array);for(let i=0;i<n*3;i++)C[i]=(c[i]/255)**2}if(f.t)g.setAttribute('uv',new T.BufferAttribute(bin(f.t,Uint16Array),2,true));
 const N3=bin(f.nr,Int8Array),N4=new Float32Array(n*3);for(let i=0;i<n*3;i++)N4[i]=N3[i]/127;
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N4,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('aux',new T.BufferAttribute((k=='rowan'?bin(f.a,Uint8Array):waist(bin(f.a,Uint8Array),P,bin(f.i,Uint16Array))),4,true));g.setAttribute('skinIndex',new T.BufferAttribute(bin(f.si,Uint8Array),4));g.setAttribute('skinWeight',new T.BufferAttribute(bin(f.sw,Uint8Array),4,true));g.setIndex(new T.BufferAttribute(bin(f.i,Uint16Array),1));return cache[key]=g}
