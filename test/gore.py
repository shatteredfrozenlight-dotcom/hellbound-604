"""Pictures of the blood and gore, and the cost of it."""
from shot import *
OUT=os.environ.get('OUT','/tmp')
SET="""([how,wep])=>{const f=__fb,P=f.P;P.inv=1e9;f.opt.tp=false;for(const k of['#toast','#card','#offer'])document.querySelector(k).style.visibility='hidden';for(const z of[...f.Zs.values()])f.drop(z);
 P.x=30;P.z=8.5;P.yaw=-1.25;P.pitch=-.16;P.wep=wep;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);[[3.4,-.9,0,0],[4.2,.9,0,1],[5.6,-.1,0,2],[6.8,1.6,0,2],[7.2,-1.7,0,0]].forEach(([d,s,ty,fc],i)=>{const q=f.mkZ(500+i*3+(fc==2?0:1),ty,P.x+fx*d-fz*s,P.z+fz*d+fx*s,fc);q.aw=1;q.fold=.3;q.fz=0;q.yaw=P.yaw+Math.PI;f.Zs.set(q.id,q)});f.pin=[...f.Zs.values()].map(z=>[z,z.x,z.z])}"""
STEP="""n=>{const f=__fb;for(let i=0;i<n;i++){f.P.vx=f.P.vz=0;f.P.x=30;f.P.z=8.5;f.P.yaw=-1.25;for(const[z,x,y]of f.pin){z.x=x;z.z=y}f.frame(.033)}}"""
KILL="""how=>{const f=__fb,P=f.P;let i=0;for(const z of[...f.Zs.values()])if(z.type<3&&f.pin.some(q=>q[0]==z)){f.H.kill({id:z.id,by:0,s:how=='ice'?1:0,g:how=='mix'?[6,1,2,4,6][i%5]:how,a:Math.atan2(z.x-P.x,z.z-P.z)},0);i++}}"""
if __name__=='__main__':
 with sync_playwright() as p:
  b=p.chromium.launch(args=A);g=mk(b,'med');g.click('#go');fr(g,3)
  for n,how,wep in[('gore1','mix',1),('gore2','ice',0)]:
   g.evaluate(SET,[how,wep]);g.evaluate(STEP,4);g.evaluate(KILL,how);g.evaluate(STEP,5);sh(g,n+'a');g.evaluate(STEP,55);sh(g,n+'b')
  print(g.evaluate("[__fb.gore.sp.m.count,__fb.gore.po.m.count,__fb.gore.gb.length,__fb.gore.lm.filter(l=>l.m.visible).length]"));b.close()
