# Renders docs/bosses.jpg (line-up) and docs/areas.jpg (the four fights). Run figures.py bosses first.
from shot import *
from PIL import Image,ImageDraw,ImageFont
FT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=mk(b,'high',1170,540,device_scale_factor=1.5);g.evaluate("__fb.X.R.setPixelRatio(1.5)");g.click('#go')
 g.evaluate("()=>{const f=__fb;for(const i of['#toast','#card'])document.querySelector(i).style.visibility='hidden';f.setS({lvl:39});f.setGun('rifle');f.P.hp=135}")
 for i,act,d,q,tp,n in[(1,'dance',9,.42,1,100),(2,'sale',10,.5,0,34),(3,'deal',8.5,.3,1,40),(4,'tax',9.5,.35,1,44)]:
  g.evaluate("i=>__fb.ride(i)",i)
  g.evaluate("""([i,act,d,tp,n])=>{const f=__fb,P=f.P,A=f.W3.AR[i],D=f.D.BOSS[i];f.opt.tp=!!tp;P.inv=1e9;for(const z of[...f.Zs.values()])f.drop(z);const X=A.x+(i==2?9:i==4?9:0),Z=A.z+(i==3?8:12);
   const z=f.mkZ(1,3,X,Z-d-(i==3?1:0),i);z.max=D.hp;z.hp=D.hp*.7;z.fight=1;z.aw=1;z.act='';z.cd=99;z.sp=99;z.fold=0;z.yaw=Math.PI;f.Zs.set(1,z);
   if(i==1||i==2)for(let k=0;k<9;k++){const q=f.mkZ(7000+k*5+k%4,0,X+(k%2?1:-1)*(4+k*1.25),Z-6-k*1.6,k%3==2?1:0);q.aw=1;q.fold=.3;f.W3.collide(q,.5,0,0);f.Zs.set(q.id,q)}
   P.x=X;P.z=Z;P.yaw=0;P.pitch=.1;P.kx=P.kz=0;P.vx=P.vz=0;for(let k=0;k<4;k++)f.frame(.03);P.wep=1;
   if(act=='dance'){z.act='dance';z.q=0;z.qd=9.2;f.H.boss({k:'dance',f:1,s:4,x:z.x,z:z.z},f.net.id)}else if(act=='deal'){z.act='deal';z.q=0;z.qd=6.6;f.H.boss({k:'deal',f:3,i:0,j:4,x:z.x,z:z.z},f.net.id)}else{z.act=act;z.q=0;z.qd=act=='tax'?4.6:2.1;z.td=-1e9;f.H.boss({k:act,f:i,x:z.x,z:z.z},f.net.id)}
   for(let k=0;k<n;k++){P.x=X;P.z=Z;P.kx=P.kz=0;P.yaw=tp?.16:0;P.pitch=tp?.05:.12;f.frame(.02)}}""",[i,act,d,tp,n]);g.wait_for_timeout(1100);sh(g,f'N{i}')
 M=Image.new('RGB',(2340,1080))
 for i in range(4):M.paste(Image.open(f'/tmp/N{i+1}.png').convert('RGB').resize((1170,540),Image.LANCZOS),(i%2*1170,i//2*540))
 M.save(ROOT+'/docs/areas.jpg',quality=90);b.close()
c=Image.open('/tmp/bosses.png').convert('RGB');d=ImageDraw.Draw(c)
for x,n,a in zip((500,825,1175,1500),('Chairman Fabulous','Baron Burgundy','Lowball','Comrade Porkington'),('Richmond','Burnaby','Surrey','North Vancouver')):
 d.text((x,770),n,font=ImageFont.truetype(FT,25),fill='#f2efe9',anchor='ma');d.text((x,806),a,font=ImageFont.truetype(FT,19),fill='#9fb0bd',anchor='ma')
c.crop((250,40,1750,860)).save(ROOT+'/docs/bosses.jpg',quality=92)
