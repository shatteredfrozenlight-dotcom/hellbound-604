// trims a figure to a triangle budget, part by part, keeping texture seams where they are
import fs from 'node:fs';import {createRequire} from 'node:module';
const {MeshoptSimplifier:S}=createRequire(process.argv[2]+'/')('meshoptimizer');await S.ready;
const rd=(f,A)=>{const b=fs.readFileSync(f);return new A(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
const V=rd('/tmp/_v.bin',Float32Array),I=rd('/tmp/_i.bin',Uint32Array),P=rd('/tmp/_p.bin',Uint32Array),J=JSON.parse(fs.readFileSync('/tmp/_j.json'));
const np=J.w.length,L=Array.from({length:np},()=>[]);for(let t=0;t<P.length;t++)L[P[t]].push(I[t*3],I[t*3+1],I[t*3+2]);
// share the budget by weight and size; nobody gets more than they came with
let w=L.map((l,i)=>J.w[i]*Math.sqrt(l.length/3)*Math.sqrt(l.length/3)**.6),cap=L.map(l=>l.length/3),give=new Array(np).fill(0),left=J.target,open=[...w.keys()].filter(i=>cap[i]);
for(let k=0;k<8&&open.length;k++){const s=open.reduce((a,i)=>a+w[i],0);let used=0;const nx=[];for(const i of open){const g=left*w[i]/s;if(give[i]+g>=cap[i]){used+=cap[i]-give[i];give[i]=cap[i]}else{give[i]+=g;used+=g;nx.push(i)}}left-=used;open=nx;if(left<1)break}
const n=V.length/8,pos=new Float32Array(n*3),at=new Float32Array(n*5);for(let i=0;i<n;i++){for(let c=0;c<3;c++)pos[i*3+c]=V[i*8+c];for(let c=0;c<5;c++)at[i*5+c]=V[i*8+3+c]}
const out=[];L.forEach((l,i)=>{if(!l.length)return;const T=Math.max(4,Math.round(give[i]))*3;if(T>=l.length){out.push(...l);return}let[r]=S.simplifyWithAttributes(new Uint32Array(l),pos,3,at,5,[.35,.35,.35,.6,.6],null,T,.2,[]);if(r.length>T*1.6)r=S.simplify(r,pos,3,T,.3,[])[0];out.push(...r)});
fs.writeFileSync('/tmp/_o.bin',Buffer.from(new Uint32Array(out).buffer));
