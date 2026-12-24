# Renders the README images: gun line-up, combo, in-game views. Run guns.py first.
from shot import *
from PIL import Image,ImageDraw,ImageFont
import subprocess,glob
FT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def lab(d,x,y,t,s=26):d.text((x,y),t,font=ImageFont.truetype(FT,s),fill='#e9eef2')
with sync_playwright() as p:
 b=p.chromium.launch(args=A)
 g=b.new_page(viewport={'width':1600,'height':700});g.goto('file:///tmp/gv.html');g.wait_for_function("document.title=='ok'")
 M=Image.new('RGB',(1800,1500),'#3b444d');d=ImageDraw.Draw(M)
 rows=[('pistol','Service pistol','9 mm, 375 m/s, semi-auto',.62,.05,.02,0,0,900,420),('shotgun','Pump shotgun','12 gauge, one pump per tap',1.62,.16,.25,900,0,900,420),('smg','Submachine gun','9 mm, 400 m/s, semi-auto',1.16,.03,.25,0,440,900,420),('sniper','Sniper rifle','.338, 900 m/s, bolt action',2.0,.3,.25,900,440,900,420),('rifle','Service rifle','5.56, 920 m/s, fully automatic',1.3,.2,.3,0,880,1800,620)]
 for k,n,t,sc,cx,a,x,y,w,h in rows:
  g.set_viewport_size({'width':w,'height':h});g.evaluate(f"go('{k}','',{w},{h},{sc},{cx},{a})");g.locator('canvas').screenshot(path='/tmp/gg.png');M.paste(Image.open('/tmp/gg.png').convert('RGB'),(x,y));lab(d,x+28,y+22,n);lab(d,x+28,y+56,t,17)
 M.save(ROOT+'/docs/guns.jpg',quality=91);g.close()
 g=mk(b,'high',1170,540);g.click('#go');g.evaluate("""()=>{const f=__fb;document.querySelector('#toast').style.visibility='hidden';f.setS({lvl:50});window.Y0=f.P.yaw;f.P.pitch=-.03;f.P.inv=1e9;f.P.hp=100;f.P.wep=0;f.opt.tp=true}""");fr(g,10)
 W,H=960,540;cs=[];T=[.44,.44,.5,.52]
 for k in range(4):
  g.evaluate("()=>{const f=__fb;for(const z of[...f.Zs.values()])f.drop(z);f.gore.clear();f.P.x=f.W3.START.x;f.P.z=f.W3.START.z;f.P.yaw=Y0;f.P.sw=0;f.P.click=1;f.frame(.012)}")
  for i in range(90):
   s=g.evaluate("(()=>{const q=__fb.me.swing;return q?[q.kind,q.t]:null})()")
   if not s or s[1]>=T[k]:break
   g.evaluate('for(const z of[...__fb.Zs.values()])__fb.drop(z)');fr(g,1,.012)
  g.evaluate("""()=>{const f=__fb;for(const i of['#hud','#pad','#stick'])document.querySelector(i).style.display='none';const c=f.X.cam,P=f.P,y=P.yaw,fx=-Math.sin(y),fz=-Math.cos(y),rx=Math.cos(y),rz=-Math.sin(y);c.clearViewOffset();c.position.set(P.x+fx*2.9+rx*1.1,1.45,P.z+fz*2.9+rz*1.1);c.lookAt(P.x+fx*.4,1.2,P.z+fz*.4);c.fov=54;c.updateProjectionMatrix();f.X.vm.visible=false;for(const z of f.Zs.values())if(z.rig)z.rig.root.visible=false}""");sh(g,f'q{k}');cs.append(f'/tmp/q{k}.png')
  while g.evaluate("__fb.P.sw>0"):fr(g,1,.012)
 M=Image.new('RGB',(2340,1080));d=ImageDraw.Draw(M)
 for i,c in enumerate(cs):M.paste(Image.open(c).convert('RGB'),(i%2*1170,i//2*540));lab(d,i%2*1170+26,i//2*540+22,['1  Slash','2  Backhand','3  Rising cut','4  Spinning finisher'][i],30)
 M.save(ROOT+'/docs/combo.jpg',quality=90);g.close()
 g=mk(b,'high',1170,540,device_scale_factor=1.5);g.click('#go');g.evaluate("""()=>{const f=__fb;document.querySelector('#toast').style.visibility='hidden';f.setS({lvl:50});f.P.x=30;f.P.z=8.5;f.P.yaw=-1.25;f.P.pitch=-.03;f.P.inv=1e9;f.P.hp=100;[[7,1],[9,-2],[12,2.5],[15,0],[19,3],[10,.4]].forEach(([a,c],i)=>{const q=f.mkZ(200+i,0,30+a*.95-c*.3,8.5+a*.31+c*.95);q.hp=9e5;f.Zs.set(q.id,q)})}""");im=[]
 for k,ad in[('rifle',0),('shotgun',0),('sniper',1),('smg',1)]:
  g.evaluate(f"__fb.setGun('{k}');__fb.P.wep=1;__fb.P.aimT={ad}");fr(g,16)
  if not ad:g.evaluate("__fb.P.sw=0;__fb.shoot()");fr(g,1,.012)
  if k=='sniper':g.evaluate("(()=>{const f=__fb,P=f.P,z=[...f.Zs.values()].filter(z=>z.id>=200&&z.id<206).sort((a,b)=>Math.hypot(b.x-P.x,b.z-P.z)-Math.hypot(a.x-P.x,a.z-P.z))[1],d=Math.hypot(z.x-P.x,z.z-P.z);window.YY=P.yaw;P.yaw=Math.atan2(-(z.x-P.x),-(z.z-P.z));P.pitch=Math.atan2(1.15-1.66,d)})()");fr(g,2,.005)
  sh(g,'v'+k)
  if k=='sniper':g.evaluate('__fb.P.yaw=YY;__fb.P.pitch=-.03')
  im.append('/tmp/v%s.png'%k)
 M=Image.new('RGB',(2340,1080))
 for i,c in enumerate(im):M.paste(Image.open(c).convert('RGB').resize((1170,540)),(i%2*1170,i//2*540))
 M.save(ROOT+'/docs/firstperson.jpg',quality=90);b.close()
