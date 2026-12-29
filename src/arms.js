// Finished weapons (tools/arms.py): worn, engraved skins for the guns, and the scanned katana and axe. A skin is only unpacked
// when somebody picks that weapon up, so the others cost nothing.
import * as T from 'three';
import ARMS from './arms.json';
import {slot,fill} from './figs.js';
import {metal} from './skin.js';
const bin=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)},MT={},G={},Q=[];let R=null,busy=0;
async function run(){if(busy||!R)return;busy=1;while(Q.length){const k=Q.shift(),m=MT[k];for(const[t,s]of[[m.map,'map'],[m.normalMap,'nrm'],[m.roughnessMap,'orm']])await fill(R,t,ARMS[k][s],undefined,k+' '+s)}busy=0}
export const armsReady=r=>{R=r;return run()};
export const has=k=>!!ARMS[k];
export function skin(k){if(MT[k])return MT[k];const o=slot(0),nr=slot(0);o.userData.full=nr.userData.full=1;const m=MT[k]=new T.MeshStandardMaterial({map:slot(1),normalMap:nr,roughnessMap:o,metalnessMap:o,aoMap:o,roughness:1,metalness:1,aoMapIntensity:.8,envMapIntensity:2.0,normalScale:new T.Vector2(1,1)});m.map.anisotropy=8;m.defines={...m.defines,XA_NORMAL:1};m.dispose=()=>{};metal(m);Q.push(k);run();return m}
export function piece(k,p){const key=k+p;if(G[key])return G[key];const f=ARMS[k].parts[p];if(!f)return null;const n=f.n,g=new T.BufferGeometry(),q=bin(f.p,Int16Array),P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=q[i]/32767*f.ext;g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(bin(f.nr,Int8Array),3,true));g.setAttribute('uv',new T.BufferAttribute(bin(f.t,Uint16Array),2,true));g.setIndex(new T.BufferAttribute(bin(f.i,Uint16Array),1));g.userData.keep=1;return G[key]=g}
