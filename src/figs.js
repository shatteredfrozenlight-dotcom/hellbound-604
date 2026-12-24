// the sculpted models, unpacked from figs.json the first time each is needed
import * as T from 'three';
import SC from './figs.json';
import PEOPLE from './people.json';
// people are textured human models (tools/people.py); everything else is sculpted (tools/sculpt.mjs)
export const FIG={...SC,...PEOPLE};
const TX={};let small=0;
// colour in full, relief in a single channel (a quarter of the memory). On Fast, both at half size
const pic=(s,col)=>{const t=new T.Texture();t.flipY=false;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.unpackAlignment=1;if(col)t.colorSpace=T.SRGBColorSpace;else t.format=T.RedFormat;
 const im=new Image();t.done=new Promise(r=>{im.onload=()=>{let q=im;if(small){q=document.createElement('canvas');q.width=im.width>>1;q.height=im.height>>1;const g=q.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,q.width,q.height)}t.image=q;t.needsUpdate=true;r()};im.onerror=()=>r()});im.src='data:image/webp;base64,'+s;return t};
export const skinTex=k=>TX[k]??=FIG[k].map?{map:pic(FIG[k].map,1),hgt:pic(FIG[k].hgt)}:null;
const BIG=['kilo','panda','stag','coon','pig'];
// decode everyone's skin and hand it to the graphics chip before play starts, so nobody pops in or stutters. The bosses wait until
// you travel to one, and only the latest keeps its place in graphics memory
export const dress=async(R,lite)=>{small=lite?1:0;const l=Object.keys(FIG).filter(k=>!BIG.includes(k)).map(skinTex).filter(Boolean);await Promise.all(l.flatMap(t=>[t.map.done,t.hgt.done]));for(const t of l){R.initTexture(t.map);R.initTexture(t.hgt)}};
export const dressBoss=async(R,k)=>{for(const o of BIG)if(o!=k&&TX[o]){TX[o].map.dispose();TX[o].hgt.dispose()}const t=skinTex(k);if(!t)return;await t.map.done;R.initTexture(t.map);await t.hgt.done;R.initTexture(t.hgt)};
const bin=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const cache={};
export function geo(k,lo){const key=lo?k+'~':k;if(cache[key])return cache[key];const f=lo&&FIG[k].far||FIG[k],g=new T.BufferGeometry(),n=f.n;const p=bin(f.p,Int16Array),P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=p[i]/32767*f.ext;const C=new Float32Array(n*3).fill(1);if(f.c){const c=bin(f.c,Uint8Array);for(let i=0;i<n*3;i++)C[i]=(c[i]/255)**2}if(f.t)g.setAttribute('uv',new T.BufferAttribute(bin(f.t,Uint16Array),2,true));
 const N3=bin(f.nr,Int8Array),N4=new Float32Array(n*3);for(let i=0;i<n*3;i++)N4[i]=N3[i]/127;
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N4,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('aux',new T.BufferAttribute(bin(f.a,Uint8Array),4,true));g.setAttribute('skinIndex',new T.BufferAttribute(bin(f.si,Uint8Array),4));g.setAttribute('skinWeight',new T.BufferAttribute(bin(f.sw,Uint8Array),4,true));g.setIndex(new T.BufferAttribute(bin(f.i,Uint16Array),1));return cache[key]=g}
