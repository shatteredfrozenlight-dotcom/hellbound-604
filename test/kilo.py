# Kilo in his own yard: suit on, half his health gone, jacket off in pieces, and off for good. Writes /tmp/kilo_fight.jpg
from shot import *
import cv2,numpy as np
S=[]
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=mk(b,'high');E=[];g.on('pageerror',lambda e:E.append(str(e)[:300]));g.click('#go');g.add_style_tag(content='body>*:not(#c):not(#scope){display:none!important}')
 g.evaluate("""()=>{const f=__fb,L=f.W3.LAIR,P=f.P;f.opt.story=false;f.setS({lvl:50});f.setGun('rifle');f.jobs.next=9999;f.opt.tp=false;P.wep=1;for(let i=0;i<9;i++){if(f.offer)f.choose(0)};const s=L.seat;{const z=f.boss,o=z||{x:s[0],z:s[1]};const a=Math.atan2(L.x-o.x,L.z-o.z);P.x=o.x+Math.sin(a)*9;P.z=o.z+Math.cos(a)*9};window.go=(n,dt=.04)=>{for(let i=0;i<n;i++){P.hp=150;{const z=f.boss,o=z||{x:s[0],z:s[1]};const a=Math.atan2(L.x-o.x,L.z-o.z);P.x=o.x+Math.sin(a)*9;P.z=o.z+Math.cos(a)*9};const z=f.boss;if(z){P.yaw=Math.atan2(-(z.x-P.x),-(z.z-P.z));P.pitch=.10}f.frame(dt)}}}""")
 def snap():g.evaluate('__fb.render()');g.screenshot(path='/tmp/_k.png',timeout=200000);S.append(cv2.imread('/tmp/_k.png'))
 st=lambda:g.evaluate("()=>{const f=__fb,z=f.boss;return z&&{act:z.act,q:+(z.q||0).toFixed(2),hp:+(z.hp/z.max).toFixed(2),fight:z.fight}}")
 g.evaluate("go(60)");print(st());g.evaluate("go(90)");print(st());snap()
 g.evaluate("()=>{const z=__fb.boss;z.hp=z.max*.49;let n=0;while(!(z.act=='beat'&&z.q>.30)&&n++<400)go(1)}");print(st());snap();g.evaluate("go(12)");snap();g.evaluate("go(75)");print(st());snap()
 g.evaluate("()=>{const z=__fb.boss;z.hp=z.max*.8;go(60)}");print('errors',E);b.close();assert not E
cv2.imwrite('/tmp/kilo_fight.jpg',np.vstack([np.hstack(S[:2]),np.hstack(S[2:4])]),[1,90])
