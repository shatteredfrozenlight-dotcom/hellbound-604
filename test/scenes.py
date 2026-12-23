# Renders docs/cast.jpg and docs/districts.jpg. Run figures.py cast first.
from shot import *
from PIL import Image,ImageDraw,ImageFont
FT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def lab(d,x,y,t,s=24,a='la'):d.text((x,y),t,font=ImageFont.truetype(FT,s),fill='#f2efe9',anchor=a,stroke_width=3,stroke_fill='#0b0d12')
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=mk(b,'high',1170,540,device_scale_factor=1.5);g.evaluate("__fb.X.R.setPixelRatio(1.5)");g.click('#go');out=[]
 g.evaluate("()=>{const f=__fb;document.querySelector('#toast').style.visibility='hidden';f.P.inv=1e9;f.setGun('rifle');f.P.wep=1}")
 for i,(x,z,yaw,tp,aw) in enumerate([(330,147,1.47,0,0),(-250,-10,-2.35,0,0),(-366,112,None,0,0),(4,8,-1.25,1,1)]):
  g.evaluate("""([x,z,yaw,tp,aw])=>{const f=__fb,P=f.P;for(const q of[...f.Zs.values()])f.drop(q);P.x=x;P.z=z;P.y=0;for(let i=0;i<4;i++)f.W3.collide(P,.4,0);f.opt.tp=!!tp;const X=P.x,Z=P.z;let best=yaw;{let bd=0;for(let a=yaw==null?0:yaw-.35;a<(yaw==null?6.28:yaw+.35);a+=.07){const d=f.W3.ray({x:X,y:1.5,z:Z},{x:-Math.sin(a),y:0,z:-Math.cos(a)},60);if(d>bd){bd=d;best=a}}}P.yaw=best;P.pitch=-.05;const go=n=>{for(let i=0;i<n;i++){P.x=X;P.z=Z;P.yaw=best;P.pitch=-.05;f.frame(.03)}};go(240);
   const fc=Math.max(0,f.W3.faction(X,Z)),V=(a,c)=>[X-Math.sin(best)*a+Math.cos(best)*c,Z-Math.cos(best)*a-Math.sin(best)*c];if(aw)for(const q of[...f.Zs.values()])if(q.type==4)f.drop(q);
   const put=(id,t,a,c,F,y)=>{const[x,z]=V(a,c),q=f.mkZ(id,t,x,z,F);q.yaw=best+Math.PI+y;f.W3.collide(q,.5,0,0);f.Zs.set(q.id,q);return q};
   if(!aw){[[4.6,-1.9,3001],[6,-.4,3004],[7.2,2.4,3002],[8.5,-2.8,3003],[10,.9,3006],[13,-1,3008],[15,3.4,3010]].forEach(([a,c,id],i)=>put(id,0,a,c,fc,(i%3-1)*.7));const s=put(3101+(fc&1),4,5.6,1.1,3,0);s.pose4=9;s.bait=0;go(fc==1?6:14)}
   else{const s=put(3102,4,5.4,.9,3,0);[[7.6,-.6,3001,0],[8.4,1.9,3005,0],[9.3,.3,3010,1],[10.4,-1.5,3007,2],[11,2.6,3008,0],[12.2,.8,3016,1]].forEach(([a,c,id,F])=>{const q=put(id,0,a,c,F,0);q.aw=1;q.fold=.3});go(26)}document.querySelector('#card').classList.remove('on')}""",[x,z,yaw,tp,aw]);g.wait_for_timeout(700);sh(g,f'S{i}');out.append(f'/tmp/S{i}.png')
 M=Image.new('RGB',(2340,1080));d=ImageDraw.Draw(M)
 for i,c in enumerate(out):M.paste(Image.open(c).convert('RGB').resize((1170,540),Image.LANCZOS),(i%2*1170,i//2*540))
 M.save(ROOT+'/docs/districts.jpg',quality=90);b.close()
c=Image.open('/tmp/cast.png').convert('RGB');d=ImageDraw.Draw(c)
for x,t in zip((232,540,810,1085,1395,1680),('Office dead','Office dead','Police','Politician','Influencer','Influencer')):lab(d,x,800,t,25,'ma')
c.save(ROOT+'/docs/cast.jpg',quality=91)
