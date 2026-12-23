"""Pictures of the four regional zombies in their own arenas, and of the ordinary dead up close."""
from shot import *
OUT=os.environ.get('OUT','/tmp')
PLACE="""([ar,list,dist])=>{const f=__fb,P=f.P;P.inv=1e9;f.opt.tp=false;for(const z of[...f.Zs.values()])f.drop(z);const A=ar?f.W3.AR[ar]:null;if(ar){P.x=A.x+2;P.z=A.z+13;P.yaw=0}else{P.x=30;P.z=8.5;P.yaw=-1.25}P.pitch=-.05;P.wep=0;for(const k of['#toast','#card','#offer','#pad','#stick','#cross','#mk','#call','#cmb'])document.querySelector(k).style.display='none';
 const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);list.forEach(([d,s,ty,fc,id],i)=>{const q=f.mkZ(id??900+i,ty,P.x+fx*d-fz*s,P.z+fz*d+fx*s,fc);q.aw=1;q.fold=.25;q.yaw=P.yaw+Math.PI+(i%2?.25:-.3);f.Zs.set(q.id,q)});f.pin=[...f.Zs.values()].map(z=>[z,z.x,z.z,z.yaw]);f.at=[P.x,P.z,P.yaw]}"""
STEP="""n=>{const f=__fb;for(let i=0;i<n;i++){f.P.vx=f.P.vz=0;[f.P.x,f.P.z,f.P.yaw]=f.at;for(const[z,x,y,a]of f.pin){z.x=x;z.z=y;z.yaw=a;z.v=1;z.atk=0;z.chill=0}for(const z of[...f.Zs.values()])if(!f.pin.some(q=>q[0]==z))f.drop(z);f.frame(.033)}}"""
def scene(g,n,ar,lst):
 if ar is not None and g.evaluate('__fb.W3.arenaAt(__fb.P.x,__fb.P.z)')!=ar:g.evaluate('i=>__fb.ride(i)',ar);fr(g,4)
 g.evaluate(PLACE,[ar,lst,0]);g.evaluate(STEP,40);g.evaluate("__fb.me.vm&&0");g.evaluate('__fb.render()');g.screenshot(path=f'{OUT}/{n}.png',timeout=120000)
if __name__=='__main__':
 with sync_playwright() as p:
  b=p.chromium.launch(args=A);g=mk(b,'med',1170,540);g.click('#go');fr(g,3)
  scene(g,'z0',0,[[2.7,-1.0,0,0,900],[2.6,.55,0,1,903],[3.7,-.1,0,0,901],[4.4,1.5,0,2,904],[4.6,-2,0,0,902],[5.6,.7,0,1,905]])
  for i,n in((1,'z1'),(2,'z2'),(3,'z3'),(4,'z4')):scene(g,n,i,[[2.9,-.9,0,3+i,900],[3.5,.8,0,3+i,901],[5.2,-.1,0,3+i,902],[5.8,2.2,0,[0,0,1,0,2][i],903],[6.2,-2.6,0,3+i,904]])
  # a cloud left behind, seen from inside
  g.evaluate('i=>__fb.ride(i)',3);fr(g,4);g.evaluate(PLACE,[3,[[3.2,-1,0,6,900],[4.2,1,0,6,901]],0]);g.evaluate(STEP,20);g.evaluate("(()=>{const f=__fb,z=[...f.Zs.values()][0];z.x=f.P.x;z.z=f.P.z-2.4;f.pin=f.pin.filter(q=>q[0]!=z);f.H.kill({id:z.id,by:0,s:0,g:1,a:0})})()");g.evaluate(STEP,45);g.evaluate('__fb.render()');g.screenshot(path=OUT+'/z5.png',timeout=120000);b.close()
