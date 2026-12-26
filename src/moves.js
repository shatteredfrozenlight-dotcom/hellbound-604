// Animator-made moves (tools/moves.py), stored as each bone's turn for every frame and played on any of our bodies.
import * as T from 'three';
import M from './moves.json';
const bin=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer)};
const C={};for(const k in M.clips){const c=M.clips[k];C[k]={n:c.n,d:c.d,loop:c.loop,stride:c.stride,contact:c.contact,q:bin(c.q),h:bin(c.h)}}
export const CLIP=C;
// the parts of a body a clip can be limited to
export const ALL=0xffff,SINK=65536,LEGS=0xfc00,HIPS=1,ARMS=0x3f0,TORSO=14,UPPER=TORSO|ARMS;
const q=new T.Quaternion();
// u runs 0..1 through the clip. w is how strongly it replaces what the bones hold now. lift: also move the hips (scaled to the body)
export function play(B,name,u,w=1,mask=ALL,lift=1){const c=C[name];if(!c||w<=0)return;if(c.loop)u-=Math.floor(u);else u=Math.max(0,Math.min(1,u));const f=u*(c.n-1),i=Math.min(c.n-2,f|0),t=f-i,Q=c.q;
 for(let b=0;b<16;b++){if(!(mask>>b&1))continue;const o=(i*16+b)*4,p=o+64;q.set(Q[o]+(Q[p]-Q[o])*t,Q[o+1]+(Q[p+1]-Q[o+1])*t,Q[o+2]+(Q[p+2]-Q[o+2])*t,Q[o+3]+(Q[p+3]-Q[o+3])*t).normalize();const e=B[M.bones[b]];w>=1?e.quaternion.copy(q):e.quaternion.slerp(q,w)}
 if(mask&65537&&lift){const H=B.hips,o=i*3,h=k=>(c.h[o+k]+(c.h[o+3+k]-c.h[o+k])*t)/8192*lift,P=H.position,y=H.userData.y+h(1),z=(H.userData.z||0)+h(2);P.x+=(h(0)-P.x)*w;P.y+=(y-P.y)*w;P.z+=(z-P.z)*w}}
// how a blade sits in a closed fist in these clips
const g=M.grip.map(v=>new T.Vector3(...v));g[1].normalize();g[2].crossVectors(g[0],g[1]).normalize();g[0].crossVectors(g[1],g[2]);
export const GRIP=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(g[0],g[1],g[2]));
