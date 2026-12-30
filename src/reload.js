// Reloading, once, for both the hands you see in first person and the whole body seen from outside. For any moment of a reload this says where
// the left hand is (in the gun's own space), where the magazine is, how far the action is pulled back and how the gun is held.
// Magazines: off the grip, onto the magazine, out and down to the belt, a fresh one up and in, and if the gun was empty, rack it.
// Shells: belt to the loading port, one at a time.
import * as T from 'three';
const ss=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,bb=new T.Box3(),b2=new T.Box3();
// where the hand works the action: rear of the slide, charging handle, cocking handle, bolt handle
const ACT={pistol:[-.006,.062,-.098],rifle:[-.018,.086,.074],auto12:[-.040,.078,-.130],battle:[-.037,.074,-.146],launcher:[0,.03,-.14],smg:[-.030,.082,-.115],sniper:[.046,.046,.042],shotgun:[0,.03,-.14]};
// the middle and the foot of this gun's magazine, measured once
function magOf(gd,kind){if(gd.mg)return gd.mg;const m=gd.parts.mag;if(!m)return gd.mg=[0,.0,-.10];const p=m.position.clone();m.position.set(0,0,0);if(kind=='pistol'&&!m.userData.body){
  // the part of the pistol's magazine that hides inside the grip
  const q=new T.Mesh(new T.BoxGeometry(.0185,.098,.030),new T.MeshStandardMaterial({color:'#4a5056',roughness:.38,metalness:.8}));q.position.set(0,-.018,.0215);q.rotation.x=-.24;m.add(q);m.userData.body=q}
 bb.makeEmpty();m.updateWorldMatrix(true,true);const inv=m.parent.matrixWorld.clone().invert();m.traverse(o=>{if(o.isMesh&&o.visible){o.geometry.computeBoundingBox();b2.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv);bb.union(b2)}});m.position.copy(p);return gd.mg=[(bb.min.x+bb.max.x)/2,bb.min.y+.028,(bb.min.z+bb.max.z)/2]}
// k: time in the reload, 0 to 1. e: it was empty. Points: 0 the usual grip, 1 on the magazine, 2 belt, 3 the action
const FULL=[[0,0],[.13,1],[.19,1],[.27,1.5],[.40,2],[.46,2],[.60,1.5],[.68,1],[.72,1],[.90,0],[1,0]],EMPTY=[[0,0],[.10,1],[.15,1],[.22,1.5],[.33,2],[.38,2],[.50,1.5],[.57,1],[.60,1],[.71,3],[.74,3],[.80,3.5],[.84,3.5],[.96,0],[1,0]],SHELL=[[0,2],[.10,2],[.48,4],[.62,4.5],[.72,4.5],[1,2]];
const out={h:[0,0,0],belt:0,mag:[0,0,0],show:true,act:0,tilt:0,bump:0,on:0,shell:0},A=[0,0,0],B=[0,0,0];
function spot(o,c,gd,kind){const L=gd.left,m=magOf(gd,kind),a=ACT[kind]||ACT.rifle,mv=Math.abs(gd.move.slide||gd.move.bolt||.04);
 if(c==0){o[0]=L[0];o[1]=L[1];o[2]=L[2]}else if(c==1){o[0]=m[0];o[1]=m[1];o[2]=m[2]}else if(c==1.5){o[0]=m[0]-.012;o[1]=m[1]-.135;o[2]=m[2]+.012}else if(c==2){o[0]=-.13;o[1]=-.36;o[2]=.05}
 else if(c==3){o[0]=a[0];o[1]=a[1];o[2]=a[2]}else if(c==3.5){o[0]=a[0];o[1]=a[1];o[2]=a[2]+mv*1.15}else if(kind=='launcher'){o[0]=c==4?-.078:-.052;o[1]=.030;o[2]=c==4?.045:-.030}else if(c==4){o[0]=-.004;o[1]=-.030;o[2]=-.075}else{o[0]=0;o[1]=.004;o[2]=-.125}return o}
export const RACK=.82,SEAT={0:.68,1:.57},PULL={0:.20,1:.16};
// these are fed one at a time by hand
export const byShell=k=>k=='shotgun'||k=='launcher';
export function reloadAt(u,gd,kind,e){const sh=byShell(kind),K=sh?SHELL:e?EMPTY:FULL,o=out;u=u<0?0:u>1?1:u;let i=0;while(i<K.length-2&&u>K[i+1][0])i++;const[t0,c0]=K[i],[t1,c1]=K[i+1],s=ss((u-t0)/(t1-t0||1));spot(A,c0,gd,kind);spot(B,c1,gd,kind);for(let j=0;j<3;j++)o.h[j]=mix(A[j],B[j],s);
 o.belt=mix(c0==2?1:0,c1==2?1:0,s);o.on=1;o.act=0;o.bump=0;o.show=true;o.mag[0]=o.mag[1]=o.mag[2]=0;o.shell=0;o.carry=null;
 if(sh){o.shell=u>.06&&u<.66?1:0;o.bump=Math.max(0,1-Math.abs(u-.64)/.07);o.tilt=1;return o}
 const pull=e?.15:.19,seat=e?.57:.68,g0=e?.35:.42,g1=e?.37:.44;o.carry=null;if(u>pull&&u<seat){const m=o.carry=magOf(gd,kind);for(let j=0;j<3;j++)o.mag[j]=o.h[j]-m[j];o.show=u<g0||u>g1}
 if(e)o.act=u<.74?0:u<.80?ss((u-.74)/.06):u<RACK?1:Math.max(0,1-(u-RACK)/.025);
 o.bump=Math.max(0,1-Math.abs(u-seat-.01)/.045)+(e?.7*Math.max(0,1-Math.abs(u-RACK-.02)/.04):0);o.tilt=ss(u/.13)*(1-ss((u-(e?.86:.76))/.13));return o}
// put the gun's own moving parts where they belong. lock: the slide stays back on an empty pistol until it is racked
export function gunParts(gd,kind,r,lock){const p=gd.parts,M=gd.move;if(p.mag){p.mag.position.set(...(r?r.mag:[0,0,0]));p.mag.visible=!r||r.show}const k=r?r.act:0;if(p.slide)p.slide.position.z=Math.max(k,lock?1:0)*(M.slide||0);if(p.bolt)p.bolt.position.z=k*(M.bolt||0);if(p.chg)p.chg.position.z=k*(M.chg||0)}
let gg;function grenade(){const S=(c,r,m)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});if(!gg){const c=(r1,r2,h)=>{const g=new T.CylinderGeometry(r1,r2,h,18);g.rotateX(-Math.PI/2);return g};gg=[[c(.0202,.0202,.050),.025,'#c29242',.3,.9],[c(.0200,.0200,.040),-.020,'#3c4a2a',.6,0],[c(.0070,.0192,.034),-.057,'#b08a3a',.4,.7]]}const g=new T.Group();for(const[q,z,...m]of gg){const o=new T.Mesh(q.clone(),S(...m));o.position.z=z;g.add(o)}return g}
let sg;export function shellMesh(kind){if(kind=='launcher')return grenade();if(!sg){const a=new T.Group(),h=new T.Mesh(new T.CylinderGeometry(.0098,.0098,.046,12),new T.MeshStandardMaterial({color:'#a5241c',roughness:.5})),b=new T.Mesh(new T.CylinderGeometry(.0103,.0103,.013,12),new T.MeshStandardMaterial({color:'#c79a45',roughness:.3,metalness:.9}));b.position.y=-.028;a.add(h,b);a.rotation.x=-Math.PI/2;sg=a}const g=new T.Group();g.add(sg.clone());for(const m of g.children[0].children)m.material=m.material.clone(),m.geometry=m.geometry.clone();return g}
