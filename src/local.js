// What the other cities are built of. Richmond is stucco plazas and tilt-up warehouses, Burnaby towers and seventies walk-ups, Surrey strip malls,
// houses and new blocks, North Vancouver mid-rises in panel and brick stepping up from the water. The walls themselves are painted in city.js (SUBURB)
import * as T from 'three';
import {fh} from './dress.js';
const {max,min,round,floor,abs,hypot,PI}=Math,f=Math.fround;
// wall designs, in the order the painter knows them
export const W={stucco:0,tilt:1,condo:2,plain:3,rib:4,office:5,siding:6,brick:7};
// a building's number picks both its wall and which of its shops are open, dark, shuttered or boarded: keep the numbers that leave most of them glazed
const GOOD=[...Array(8)].map((_,v)=>[...Array(31)].map((_,k)=>v+8*(k+1)).filter(s=>s<255).map(s=>{let g=0;for(let i=0;i<8;i++){const t=fh(f(f(i+f(s*f(5.3)))+.5),f(f(s*f(2.7))+.5))[0];g+=t<.4?-1.1:t<.74?1:t<.88?.7:-2}return[g,s]}).sort((a,b)=>b[0]-a[0]).slice(0,9).map(q=>q[1]));
const no=(v,n)=>GOOD[v][abs(n)%9];
const TINT={richmond:['#f6ecd8','#efe0c6','#f7f3ea','#e2ddd2','#f0dac0','#dfe2de'],burnaby:['#f4f1ea','#e6e9e8','#f0e4d2','#d8dee0','#efe9dc'],surrey:['#f4ead8','#e4e0d8','#eedbc6','#d8e0dc','#f6f3ec','#e8e2ea'],northvan:['#f2ede4','#dde3df','#ead8c2','#d3dadb','#f6f4ee']};
const ACC={richmond:['#a8322a','#2a6a58','#c08a2a','#2f5c86'],burnaby:['#2f5c86','#8c2f3a','#4a5256','#c07a22'],surrey:['#b03a26','#2a5a8a','#3f7a4a','#c79a1f'],northvan:['#4a5a4c','#8a4a2a','#2f4a5a','#c0a060']};
const ROOF=['#4a4644','#55504a','#3f4448','#5e4a40','#46423a'];
// how a block is laid out between its curb and its buildings: what covers the ground, how wide the grass strip and the sidewalk are
export function ground(c,p,inP,ctr){let home=0,shop=0;for(const h of c.h){const x=h[0]+c.x,z=h[1]+c.z;if(!inP(p,x,z))continue;const A=h[2]*h[3];if(h[6]=='h'||h[6]=='a')home+=A;else shop+=A}
 const lz=ctr[1]-c.z;if(c.n=='northvan'&&(lz>86&&home<shop*2||c.h.some(h=>/Polygon|Quay|Shipyards/.test(h[7]||'')&&inP(p,h[0]+c.x,h[1]+c.z))))return{base:'plaza'};const urban=c.n=='burnaby'||c.n=='northvan';
 return home>shop?{base:'lawn',g:urban?1.0:1.35,w:1.7}:urban?{base:'lot',g:0,w:3.1}:{base:'lot',g:1.0,w:1.9}}
// a pitched roof over a box: len along x (or z), with eaves
function gable(put,w,d,y,rise,col,wall,o=.55){const along=w>=d,L=(along?w:d)/2+o,S=(along?d:w)/2+o,t=.16,q=(u,h,s)=>along?[u,h,s]:[s,h,u],P=[],tri=(a,b,c)=>P.push(...a,...b,...c),quad=(a,b,c,e)=>{tri(a,b,c);tri(a,c,e)};
 const geo=P=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.computeVertexNormals();return g},face=(...v)=>{// wind it to look away from the middle of the roof
  const m=v.reduce((a,b)=>[a[0]+b[0]/v.length,a[1]+b[1]/v.length,a[2]+b[2]/v.length],[0,0,0]),e=v[1].map((x,i)=>x-v[0][i]),k=v[2].map((x,i)=>x-v[0][i]),n=[e[1]*k[2]-e[2]*k[1],e[2]*k[0]-e[0]*k[2],e[0]*k[1]-e[1]*k[0]],s=n[0]*m[0]+n[1]*(m[1]-y-rise*.25)+n[2]*m[2];if(s<0)v.reverse();v.length==3?tri(...v):quad(...v)};
 for(const s of[-1,1]){face(q(-L,y,s*S),q(L,y,s*S),q(L,y+rise,0),q(-L,y+rise,0));face(q(-L,y-t,s*S),q(L,y-t,s*S),q(L,y,s*S),q(-L,y,s*S))}face(q(-L,y-t,-S),q(L,y-t,-S),q(L,y-t,S),q(-L,y-t,S));put('flat',geo(P),col);
 P.length=0;const l=L-o+.02,z=S-o,b=rise*(1-o/S)+.0;for(const s of[-1,1])face(q(s*l,y-t,-z),q(s*l,y-t,z),q(s*l,y+b,0));put('flat',geo(P),wall)}
// one building. x,z in the world, w,d its sides, h0 what the map says of its height, use what it is for. Drawn about its own middle
export function local(k,c,{x,z,w,d,h0,use,name,n,front}){const{box,bld,put,cyl,beam,lcol}=k,N=c.n,NV=N=='northvan',RI=N=='richmond',BU=N=='burnaby',tint=TINT[N][n%TINT[N].length],acc=ACC[N][(n*7+3)%4],A=w*d,thin=min(w,d);
 const F=front(),side=F?[F[0],F[1]]:[0,1],[a,q]=side,len=a?d:w,out=(a?w:d)/2;// the side that looks at the street
 const on=(m,u,y,o,l,h,t,col,kk=1)=>a?box(m,a*(out+o),y,u,t,h,l,col,0,kk):box(m,u,y,q*(out+o),l,h,t,col,0,kk);
 const wall=(v,h,o={},t=tint)=>bld('sub',0,0,w,h,d,t,0,{sd:no(W[v],n),...o});
 // slivers the map cuts off bigger buildings
 if(thin<4.2&&use=='a'){wall(NV?'condo':'stucco',h0,{plain:1,clean:1,bare:1});return}
 if(thin<4.2&&use!='h'){wall(h0>5?'office':'plain',min(h0,6.2),{plain:1,clean:1,bare:1});return}
 if(/River Rock/.test(name)){const h=max(h0,9.8);wall(A>900?'office':'stucco',h,{plain:1,clean:1,bare:1},'#f4e6cc');gable(put,w,d,h+.55,min(4.2,thin*.22),'#3f7a70','#f0e0c4',.9);if(A>900)for(const y of[3.4,6.7])on('glow',0,y,.06,len*.96,.12,.1,'#ffcf8c',1.1);return}
 if(/Polygon/.test(name)){// a glazed ground floor, a mirror-ribbed box floating over it, and a sawtooth roof
  box('glass',0,0,0,w-1.6,4.4,d-1.6,'#dfeef2',0,1,(f,l)=>[0,0,max(1,round(l/3.2))/8,.17]);lcol(0,0,w,d,10);k.sd(no(W.rib,n));box('sub',0,4.4,0,w,4.6,d,'#f4f8fa',0,1,(f,l)=>[0,0,max(1,round(l/3.2))/8,.17]);
  const P=[],T3=5,z=d/T3;for(let i=0;i<T3;i++){const a=-d/2+i*z,b=a+z,X=w/2,q=(...v)=>P.push(...v[0],...v[1],...v[2],...v[0],...v[2],...v[3]);q([-X,11.4,a],[X,11.4,a],[X,9,a],[-X,9,a]);q([-X,9,b],[X,9,b],[X,11.4,a],[-X,11.4,a]);P.push(X,9,a,X,11.4,a,X,9,b,-X,9,b,-X,11.4,a,-X,9,a)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.computeVertexNormals();put('metal',g,'#dfe6ea');for(let i=0;i<T3;i++)box('glow',0,9.3,-d/2+i*z-.04,w-.6,1.7,.05,'#dff0ff',0,.55);return}
 if(use=='h'){const h=min(h0,6.2),special=!NV&&n%3==0,body=special?['#f4ecdc','#e6ddd0','#dfe6e2'][n%5%3]:['#eef0ea','#d9e0e4','#e8dcc6','#c9d3cd','#d8c9b6','#b8c4cc'][n%6];bld('sub',0,0,w,h,d,body,0,{sd:no(special?W.stucco:W.siding,n),plain:1,clean:1,bare:1});gable(put,w,d,h+.50,thin*(special?.13:.30),ROOF[n%5],body);
  if(len>6){const s=n%2?1:-1,gx=s*(len/2-3.1);on('flat',gx,0,.02,5.2,2.55,.10,'#e9e7e1');on('metal',gx,0,.08,4.8,2.3,.08,['#f2f0ea','#d8d4cc','#8a8f92','#6b4a36'][n%4]);for(let y=.55;y<2.2;y+=.56)on('metal',gx,y,.13,4.8,.035,.02,'#8b8c8a');const ex=-s*(len*.18);on('metal',ex,.12,.05,1.0,2.1,.09,['#7a2a22','#2c4a5e','#3a4a3c','#4a3428'][(n>>1)%4]);on('glow',ex+.85,1.9,.12,.16,.26,.14,'#ffd9a0',1.4);
   on('flat',ex,2.45,.75,2.6,.16,1.6,'#d8d5cd');for(const e of[-1,1])on('flat',ex+e*1.1,.1,1.35,.14,2.4,.14,'#e9e7e1');on('flat',gx,.02,3,5,.05,6,'#a9a7a0');
   if(special){on('flat',0,2.75,.75,len*.98,.18,1.5,'#e4e0d6');for(let u=-len*.47;u<len*.48;u+=.42)on('metal',u,2.93,1.42,.05,.86,.05,'#f0eee8');on('metal',0,3.77,1.42,len*.98,.07,.08,'#f0eee8')}}
  if(n%3==1)box('flat',w*.28,h+.3,d*.1,.8,2.6,.8,'#8a5a48');return}
 if(use=='i'){const h=min(h0,8.4);wall(n%5?'tilt':'rib',h,{plain:1,clean:1});k.shed(w,h,d,n,1);return}
 if(use=='a'){const long=w>d?[[0,1],[0,-1]]:[[1,0],[-1,0]];
  if(h0>26){bld(NV&&n%3==0?'apt':'glass',0,0,w,h0,d,['#fff','#e8f6f2','#eaf2f8','#f2ece0'][n%4],0,{plain:0,sd:NV&&n%3==0?1+4*(3+n%40):[1,1,4,0][n%4]+5*(3+n%40),balc:long});return}
  if(h0<=9.4&&!NV||h0<=6.3){wall('stucco',max(h0,6.2),{plain:1,clean:1,balc:thin>7?long:null});if(n%2){box('flat',0,max(h0,6.2)-.7,0,w+.5,1.25,d+.5,['#5e4636','#6a5a4a','#4a4e50'][n%3])}else box('flat',0,max(h0,6.2)+.1,0,w+.9,.22,d+.9,'#e4e0d6');on('flat',0,2.6,.9,3.4,.2,1.8,acc);on('glow',0,2.52,.9,2.6,.05,1.2,'#ffe2b8',1.2);return}
  wall(NV?['condo','brick','condo','stucco'][n%4]:n%4==3?'brick':'condo',h0,{plain:NV&&n%5==0?0:1,clean:1,balc:thin>7?long:null},n%4==1?'#fff':tint);if(n%2)box('flat',0,h0+.12,0,w+1.5,.26,d+1.5,'#e9e6de');return}
 if(use=='o'){if(h0>14){bld('glass',0,0,w,h0,d,['#fff','#eaf2f8','#e8f0ee'][n%3],0,{sd:[0,4,1][n%3]+5*(4+n%30),plain:A>500&&n%2,clean:A>900});return}wall('office',h0,{plain:h0<7||n%2,clean:1});on('flat',0,3.0,1.0,4.2,.24,2.0,'#d8d5cd');on('glow',0,2.92,1.0,3.4,.06,1.4,'#fff0d0',1.1);return}
 // malls and big stores: long pale boxes, with colour only where you go in
 if(/City Hall/.test(name)){bld('glass',0,0,w,h0,d,'#f2f8fa',0,{sd:4+5*9,clean:1,plain:1});box('flat',0,h0+.3,0,w+3,.5,d+3,'#f4f2ec');return}
 if(A>900||/Metropolis|Shopping Centre|Market|Shipyards/.test(name)&&A>120){const h=max(h0,6.5),mk=/Market/.test(name);wall(mk||NV?'office':n%3?'plain':'rib',h,{plain:mk||n%2,clean:1},mk?'#eef4f2':tint);on('flat',0,0,.5,min(9,len*.4),h+1.3,1.1,acc);on('glass',0,.1,1.08,min(7,len*.32),4.2,.12,'#cfe4ea');on('glow',0,4.5,1.12,min(7,len*.32),.14,.12,'#fff0d0',1.3);if(mk){for(let i=-2;i<3;i++)box('metal',i*w*.2,h+.4,0,.3,2.2,d*.9,'#c8322c');gable(put,w*.96,d*.5,h+1.2,3.2,'#b9c6c8','#dfe6e8',.3)}return}
 // shops. Old brick survives only in a few spots by the North Van waterfront
 if(NV&&n%6==0&&h0<10&&z-c.z>-40){bld('brick',0,0,w,max(h0,6.5),d,['#fff','#e8cdb8','#d8c8bc'][n%3]);return}
 const two=h0>7;if(two){wall(NV?['brick','condo','condo'][n%3]:RI?['office','stucco','office','condo'][n%4]:['office','stucco','condo'][n%3],max(h0,7.2),{clean:1,plain:0})}else wall('plain',max(h0,4.9),{clean:1,plain:0});
 const H=two?max(h0,7.2):max(h0,4.9),cw=NV?1.1:1.9;on('flat',0,3.66,cw/2,len+.1,.24,cw,NV?'#3a3c3c':'#e6e1d6');on('flat',0,3.90,cw-.08,len+.1,.42,.16,acc);if(!NV)for(let i=0;i<=round(len/5);i++){const u=-len/2+.2+i*(len-.4)/max(1,round(len/5));on('flat',u,.1,cw-.2,.26,3.6,.26,'#dcd7cb')}on('glow',0,3.60,cw*.5,len*.94,.05,.14,'#fff0d0',1.15);
 if(!two&&len>9){const u=(n%3-1)*len*.28;on('flat',u,H-.3,-.2,min(6.5,len*.4),1.7,.7,n%2?acc:'#efe9dc')}}
