from shot import *
with sync_playwright() as p:
 b=p.chromium.launch(args=A);c=b.new_context(viewport={'width':1000,'height':462},has_touch=True);c.add_init_script("if(!localStorage.t){localStorage.t=1;localStorage.setItem('hb_load',JSON.stringify({gun:'carbine',melee:'katana',gmod:'ext'}))}");g=c.new_page();g.on('pageerror',lambda e:print('ERR',e.message))
 g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=190000);g.evaluate("window.__stop=1");print('old save ->',g.evaluate("[__fb.load.gun,__fb.load.melee]"))
 g.click('[data-t=Gun]');print('locked at level 1',g.evaluate("[...document.querySelectorAll('[data-k=gun] button')].map(b=>b.dataset.v+(b.disabled?':locked':':open'))"));sh(g,'menu1')
 g.click('#go');g.evaluate("__fb.setS({lvl:10});__fb.P.inv=1e9")
 for k in['pistol','shotgun','smg','sniper','rifle']:
  print(k,g.evaluate("""k=>{const f=__fb,P=f.P;f.setGun(k);P.wep=1;for(let i=0;i<30;i++)f.frame(.02);const a=P.ammo;P.click=1;f.mb[0]=1;for(let i=0;i<50;i++)f.frame(.02);f.mb[0]=0;const held=a-P.ammo;const b0=P.ammo;for(let i=0;i<40;i++){P.click=1;f.frame(.025)}for(let i=0;i<10;i++)f.frame(.02);return{held_1s:held,tapping_1s:b0-P.ammo,left:P.ammo}}""",k))
 print('ammo kept per gun',g.evaluate("(()=>{const f=__fb;f.setGun('pistol');const a=f.P.ammo;f.setGun('rifle');f.setGun('pistol');return[a,f.P.ammo]})()"))
 print('chain by tapping',g.evaluate("""()=>{const f=__fb,P=f.P;P.wep=0;const o=[];let last=null;for(let i=0;i<260;i++){if(i%12==0)P.click=1;f.frame(.02);const s=f.me.swing;if(s&&s!=last){last=s;o.push(s.kind)}}return o}"""))
 print('chain resets after a pause',g.evaluate("""()=>{const f=__fb,P=f.P;for(let i=0;i<120;i++)f.frame(.02);const a=[P.combo,P.cn];P.click=1;for(let i=0;i<5;i++)f.frame(.02);return[a,f.me.swing.kind]}"""))
 print('damage per hit',g.evaluate("""()=>{const f=__fb,P=f.P;for(let i=0;i<120;i++)f.frame(.02);const o=[];for(let n=0;n<4;n++){for(const z of[...f.Zs.values()])if(z.type<3){z.x=P.x+400}const z=f.mkZ(900+n,0,P.x-Math.sin(P.yaw)*1.6,P.z-Math.cos(P.yaw)*1.6);z.hp=9e4;f.Zs.set(z.id,z);P.click=1;for(let i=0;i<60&&z.hp==9e4;i++)f.frame(.01);o.push([9e4-z.hp,+z.fz>0?'frozen':'']);while(P.sw>0)f.frame(.01);f.Zs.delete(z.id)}return o}"""))
 b.close()
