"""Pictures of the Richmond night market."""
from shot import *
OUT=os.environ.get('OUT','/tmp')
V=[('m0',0,35.5,0,.06),('m1',0,16,0,.05),('m2',10,3,-1.1,.02),('m3',-23,8,1.45,.03),('m4',28,20,-.55,.06),('m5',3,-12,3.0,.08)]
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=mk(b,'med',1170,540);g.click('#go');fr(g,3);g.evaluate('__fb.ride(1)');fr(g,4)
 for n,x,z,yaw,pt in V:
  g.evaluate("""([x,z,yaw,pt])=>{const f=__fb,P=f.P,A=f.W3.AR[1];P.inv=1e9;f.opt.tp=false;P.wep=1;for(const k of['#toast','#card','#offer','#pad','#stick','#cross','#mk','#call'])document.querySelector(k).style.display='none';for(let i=0;i<45;i++){for(const q of[...f.Zs.values()])f.drop(q);P.x=A.x+x;P.z=A.z+z;P.yaw=yaw;P.pitch=pt;P.vx=P.vz=0;f.frame(.03)}}""",[x,z,yaw,pt]);g.evaluate('__fb.render()');g.screenshot(path=f'{OUT}/{n}.png',timeout=120000)
 # the lantern show, and how far the nearest lantern of each colour ever is
 g.evaluate("(()=>{const f=__fb,P=f.P,A=f.W3.AR[1];P.x=A.x+1;P.z=A.z+13;P.yaw=.1;P.pitch=.02;f.H.boss({k:'dance',f:1,s:4,x:A.x,z:A.z-26},f.net.id);for(let i=0;i<66;i++){for(const q of[...f.Zs.values()])f.drop(q);P.x=A.x+1;P.z=A.z+13;P.vx=P.vz=0;P.inv=1e9;document.querySelector('#call').style.display='';f.frame(.03)}})()");g.evaluate('__fb.render()');g.screenshot(path=OUT+'/m6.png',timeout=120000)
 print('walk to the nearest lantern of any colour [metres: worst, average], blocked lanterns',g.evaluate("(()=>{const f=__fb,W=f.W3,A=W.AR[1],L=W.LAN.filter(l=>!W.solidAt(l[0],l[1]));let w=0,s=0,n=0;for(let x=-30;x<=30;x+=2)for(let z=-28;z<=34;z+=2){if(Math.hypot(x,z)>32||W.solidAt(A.x+x,A.z+z))continue;for(let c=0;c<3;c++){const d=Math.max(0,Math.min(...L.filter(l=>l[2]==c).map(l=>Math.hypot(l[0]-A.x-x,l[1]-A.z-z)))-3.3);w=Math.max(w,d);s+=d;n++}}return[w.toFixed(1),(s/n).toFixed(1),W.LAN.length-L.length,W.LAN.length]})()"))
 b.close()
