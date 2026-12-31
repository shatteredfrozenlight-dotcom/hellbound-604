// Ash, Clair's wolf: made and lit like the spirit bear (bear.js), sculpted in tools/wolf.py. Same handle, same moments: he comes up out of the ground
// and howls, he springs at whatever is in front of her, and a small one of him runs at her side.
import * as T from 'three';
import W from './wolf.json';
import {bear,spirit,limb,PARTS,COMB} from './bear.js';
import {isEarth} from './data.js';
const down=l=>[1,l,p=>[p[0],p[2]-.05,-p[1]]],back=(l,y)=>[1,l,p=>[p[0],p[1]-y,p[2]]];
for(const k in W)PARTS['w_'+k]=W[k];
Object.assign(COMB,{w_body:[2,2.2,p=>[p[0],p[1]-2.2-.55*Math.max(0,-p[2]-1),p[2]-.35*(p[1]-2.2)]],w_head:back(1.1,.02),w_jaw:back(1.,-.05),w_fore:down(1.3),w_forelow:down(1.1),w_hind:down(1.4),w_hindlow:down(1.1),w_tail:[1,1.5,p=>[p[0],p[1]*.8+p[2]*.6,p[2]*.7-p[1]*.7]]});
export const helper=(c,q)=>isEarth(c)?wolf(c,q):bear(c,q);
export function wolf(aura,q='med'){const mat=spirit(aura,1),part=k=>{const m=new T.Mesh(limb('w_'+k,q),mat);m.frustumCulled=false;m.renderOrder=30;return m},grp=(x,y,z,...c)=>{const g=new T.Group();g.position.set(x,y,z);if(c.length)g.add(...c);return g};
 const root=new T.Group(),jaw=grp(0,-.13,-.10,part('jaw')),head=grp(0,3.02,-1.72,part('head'),jaw),tail=grp(0,2.42,1.62,part('tail')),leg=(s,f)=>{const lo=f?grp(0,-.85,.10,part('forelow')):grp(0,-.78,-.24,part('hindlow'));return{a:f?grp(s*.34,1.95,-.86,part('fore'),lo):grp(s*.32,1.98,1.22,part('hind'),lo),f:lo}},L=leg(-1,1),R=leg(1,1),l=leg(-1,0),r=leg(1,0);
 // the front half rears about the hips, so that a howl and a spring lift him and his hind feet stay down
 const front=grp(0,2.2,1.2),body=grp(0,0,0,front,l.a,r.a),hold=grp(0,0,0);for(const g of[part('body'),head,L.a,R.a,tail]){g.position.y-=2.2;g.position.z-=1.2;front.add(g)}hold.add(body);hold.scale.setScalar(1.5);root.add(hold);
 const LAG=[[body,14],[front,14],[head,10],[tail,6],[L.a,17],[R.a,17],[L.f,13],[R.f,13],[l.a,17],[r.a,17],[l.f,13],[r.f,13]].map(([g,k])=>({g,k,x:0,y:0,z:0,on:0}));let lt=null;
 return{root,mat,wolf:1,set(o){const u=mat.uniforms,w=o.roar||0,t=o.t,run=o.run||0,lg=o.lunge||0,b=Math.sin(t*1.5);u.uO.value=o.op;u.uRise.value=o.rise??1;u.uT.value=t;u.uR.value=w;mat.depthWrite=o.op>.35;root.visible=o.op>.01;const dt=lt==null?1:Math.max(0,Math.min(.1,t-lt));if(lt==null||t<lt||o.op<=.01)for(const q of LAG)q.on=0;lt=t;
  const bite=o.claw!=null,h=w*(bite||lg?.25:1);// a howl, unless he is busy
  body.rotation.set(0,.04*Math.sin(t*.7),0);body.position.y=.02*b;body.position.z=0;front.rotation.set(.16*h+.02*b,0,0);head.rotation.set(-.06+.98*h+.04*b,(o.turn||0)+.14*Math.sin(t*.6)*(1-h),.05*Math.sin(t*.8));jaw.rotation.x=-.05-.50*w-.02*Math.sin(t*29)*w;tail.rotation.set(-.12+.10*b-.25*h,.22*Math.sin(t*2.1),0);
  L.a.rotation.set(-.12*h,0,-.03);R.a.rotation.set(-.12*h+.05,0,.03);L.f.rotation.set(-.02,0,0);R.f.rotation.set(-.04,0,0);l.a.rotation.set(.02,0,-.03);r.a.rotation.set(-.10,0,.03);l.f.rotation.set(0,0,0);r.f.rotation.set(.06,0,0);
  // at a gallop: hind legs under him, then everything reaches
  if(run>0){const p=o.ph,c=Math.cos(p),s=Math.sin(p),c2=Math.cos(p-.5);L.a.rotation.x+=run*(.95*c+.15);R.a.rotation.x+=run*(.95*c2+.15);L.f.rotation.x-=run*(.55-.55*s);R.f.rotation.x-=run*(.55-.55*Math.sin(p-.5));l.a.rotation.x-=run*(.85*c-.1);r.a.rotation.x-=run*(.85*c2-.1);l.f.rotation.x+=run*(.25+.35*s);r.f.rotation.x+=run*(.25+.35*s);front.rotation.x+=run*.13*s;head.rotation.x+=run*(.22-.13*s);tail.rotation.x+=run*.75}
  // the spring: he gathers, leaves the ground, rakes with one paw and closes his jaws
  if(bite||lg){const q=bite?o.claw:0,e=o.left?-1:1,A=o.left?L:R,O_=o.left?R:L,up=Math.sin(Math.min(1,Math.max(lg,q)*1.1)*Math.PI*.8),k=q<.3?q/.3:1,s=q<.3?0:1-(1-(q-.3)/.7)**3;front.rotation.x+=.55*up*k-.42*s;body.position.y+=.35*up;body.position.z-=.6*s;A.a.rotation.set(1.25*k+.55*(1-s)-.75*s,0,e*(.35*k-.8*s));A.f.rotation.x=-.75*(1-s)-.1;O_.a.rotation.x+=.75*k;O_.f.rotation.x-=.6*k;l.a.rotation.x-=.5*up;r.a.rotation.x-=.4*up;head.rotation.x+=.30*k-.45*s;head.rotation.y=-e*.25*s;head.rotation.z=e*.35*s;jaw.rotation.x=-.75*(1-s)-.06;tail.rotation.x+=.5*up}
  for(const q of LAG){const e=q.g.rotation,k=q.on?1-Math.exp(-dt*q.k*(bite?2.6:1)):1;q.on=1;q.x+=(e.x-q.x)*k;q.y+=(e.y-q.y)*k;q.z+=(e.z-q.z)*k;e.set(q.x,q.y,q.z)}}}}
