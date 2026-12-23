"""Picture of a friendly crowd fighting a hated one, with the influence meter showing."""
from shot import *
OUT=os.environ.get('OUT','/tmp')
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=mk(b,'med',1170,540);g.click('#go');fr(g,3)
 g.evaluate("""()=>{const f=__fb,P=f.P;f.S.inf=[88,-70,-52];f.setS({lvl:23});for(const z of[...f.Zs.values()])f.drop(z);P.inv=1e9;P.x=30;P.z=8.5;P.yaw=-1.25;P.wep=0;for(const k of['#toast','#card','#offer'])document.querySelector(k).style.display='none';const e=document.querySelector('#card');e.style.display='';e.style.visibility='hidden';e.classList.remove('on');
 const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);[[4.6,-1.9,0],[5.6,1.1,0],[7.2,-1.2,1],[8.2,1.5,2],[6.9,.1,1],[6.2,-2.9,0]].forEach(([d,s,fc],i)=>{const q=f.mkZ(600+i*5+(fc==2?1:0),0,P.x+fx*d-fz*s,P.z+fz*d+fx*s,fc);q.aw=1;q.fold=.3;f.Zs.set(q.id,q)})}""")
 for _ in range(24):g.evaluate("(()=>{const f=__fb;f.P.vx=f.P.vz=0;f.frame(.04)})()")
 g.wait_for_timeout(3200)
 for _ in range(14):g.evaluate("(()=>{const f=__fb;document.querySelector('#card').classList.remove('on');f.P.vx=f.P.vz=0;f.frame(.04)})()")
 g.wait_for_timeout(500);g.evaluate('__fb.render()');g.screenshot(path=OUT+'/influence.png');b.close()
