// the sculpted models, unpacked from figs.json the first time each is needed
import * as T from 'three';
import FIG from './figs.json';
export {FIG};
const bin=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const cache={};
export function geo(k,lo){const key=lo?k+'~':k;if(cache[key])return cache[key];const f=lo?FIG[k].far:FIG[k],g=new T.BufferGeometry(),n=f.n;const p=bin(f.p,Int16Array),P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=p[i]/32767*f.ext;const c=bin(f.c,Uint8Array),C=new Float32Array(n*3);for(let i=0;i<n*3;i++)C[i]=(c[i]/255)**2;
 const N3=bin(f.nr,Int8Array),N4=new Float32Array(n*3);for(let i=0;i<n*3;i++)N4[i]=N3[i]/127;
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N4,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('aux',new T.BufferAttribute(bin(f.a,Uint8Array),4,true));g.setAttribute('skinIndex',new T.BufferAttribute(bin(f.si,Uint8Array),4));g.setAttribute('skinWeight',new T.BufferAttribute(bin(f.sw,Uint8Array),4,true));g.setIndex(new T.BufferAttribute(bin(f.i,Uint16Array),1));return cache[key]=g}
