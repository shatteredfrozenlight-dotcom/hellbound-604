import subprocess,sys,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
subprocess.run('npx esbuild src/view.js --bundle --format=iife --outfile=/tmp/v.js --log-level=error',shell=True,check=True,cwd=ROOT);open('/tmp/v.html','w').write('<body style="margin:0"><script src="v.js"></script>')
S={'p1':"window.__nf=1;shot(1600,1100,[-.62,1.66,-1.25],[.05,1.5,0],36,o=>{const h=H.hero(H.DEF);for(let i=0;i<30;i++)h.pose(.03,{spd:0,wep:0,pitch:0,guard:1});h.B.head.rotation.y=-.2;h.B.head.rotation.x=-.06;o.add(h.root)})",'f3':"shot(1000,1100,[.75,1.62,-1.15],[0,1.52,0],34,o=>{const h=H.hero(H.DEF);for(let i=0;i<30;i++)h.pose(.03,{spd:0,wep:0,pitch:0,guard:1});h.B.head.rotation.y=.55;o.add(h.root)})",'f1':"shot(1000,1100,[.12,1.735,-.72],[.01,1.70,0],30,o=>{const h=H.hero(H.DEF);for(let i=0;i<30;i++)h.pose(.03,{spd:0,wep:0,pitch:0,guard:0});h.mel.visible=false;o.add(h.root)})",'f2':"shot(1000,1100,[-.55,1.75,-.62],[.0,1.69,0],30,o=>{const h=H.hero(H.DEF);for(let i=0;i<30;i++)h.pose(.03,{spd:0,wep:0,pitch:0,guard:0});h.mel.visible=false;o.add(h.root)})",'hero':"shot(1000,1000,[1.1,1.35,-2.5],[0,1.0,0],42,o=>{const h=H.hero(H.DEF);h.pose(.5,{spd:0,wep:0,pitch:0,guard:1});for(let i=0;i<30;i++)h.pose(.03,{spd:0,wep:0,pitch:0,guard:1});o.add(h.root)})",
'face':"shot(1000,1000,[.35,1.72,-.95],[0,1.58,0],40,o=>{const h=H.hero(H.DEF);for(let i=0;i<30;i++)h.pose(.03,{spd:0,wep:0,pitch:0,guard:1});o.add(h.root)})",
'zeds':"shot(1500,900,[0,1.3,-4.4],[0,.75,0],42,o=>{for(let i=0;i<5;i++){const z=H.zombie(i);H.zpose(z,{id:i+1,fold:i==3?0:1,ph:2,v:i==3?1:0},i,0);z.root.position.set((i-2)*1.15,0,(i%2)*.4);z.root.rotation.y=[1.1,.5,1.4,0,-1.0][i];o.add(z.root)}})",
'kilo':"shot(1300,1000,[1.6,1.1,-4.6],[0,1.05,0],42,o=>{const k=H.kilo();k.pose(1,{});o.add(k.root)})",
'roar':"shot(1300,1000,[-1.4,.7,-4.6],[0,1.3,0],44,o=>{const k=H.kilo();k.pose(1,{act:'roar',q:.5});o.add(k.root)})"}
want=sys.argv[1].split(',') if len(sys.argv)>1 else S
with sync_playwright() as p:
 b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page();g.on('console',lambda m:m.type=='error' and print(m.text[:1200]));g.on('pageerror',lambda e:print('ERR',e.message,e.stack[:500]));g.goto('file:///tmp/v.html');g.wait_for_function("document.title=='ok'")
 for k in want:
  g.evaluate('()=>{'+S[k]+'}');g.locator('canvas').screenshot(path=f'/tmp/{k}.png')
