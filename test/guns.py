import subprocess,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
open('/tmp/gv.js','w').write("""import * as T from 'three';import {buildGun} from 'ROOTDIR/src/guns.js';
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});document.body.append(R.domElement);R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.25;R.shadowMap.enabled=true;const s=new T.Scene();s.background=new T.Color('#3b444d');const e=new T.Scene();e.background=new T.Color('#2a333c');const b=(c,x,y,z,w,h,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};b('#dfeaff',0,14,4,20,12,3);b('#ffb070',14,3,-4,5,9,2);b('#9fc8ff',-12,3,6,5,9,2.4);s.environment=new T.PMREMGenerator(R).fromScene(e,.03).texture;s.add(new T.HemisphereLight('#cfe0f5','#3a3028',.8));const k=new T.DirectionalLight('#fff',2.6);k.position.set(3,5,2);s.add(k);
window.go=(kd,mod,w,h,sc,cx,ang,tri)=>{R.setSize(w,h);const g=buildGun(kd,'#6cc8ff',mod);let n=0;g.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3});const c=new T.PerspectiveCamera(20,w/h,.01,20);const p=new T.Vector3(Math.cos(ang)*sc,.12*sc,-cx+Math.sin(ang)*sc);c.position.copy(p);c.lookAt(0,.02,-cx);s.add(g);R.render(s,c);s.remove(g);return n};document.title='ok'""".replace('ROOTDIR',ROOT))
os.makedirs(ROOT+'/dist',exist_ok=True);os.replace('/tmp/gv.js',ROOT+'/dist/_gv.js');subprocess.run(['node','build.mjs','./dist/_gv.js','/tmp/gvb.js'],check=True,cwd=ROOT);os.remove(ROOT+'/dist/_gv.js');open('/tmp/gv.html','w').write('<body style="margin:0"><script src="gvb.js"></script>')
from PIL import Image
with sync_playwright() as p:
 b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page(viewport={'width':1200,'height':700});g.on('pageerror',lambda e:print('ERR',e.message,e.stack[:400]));g.on('console',lambda m:m.type=='error' and print(m.text[:500]));g.goto('file:///tmp/gv.html');g.wait_for_function("document.title=='ok'")
 M=Image.new('RGB',(2000,2000))
 for i,(k,sc,cx) in enumerate([('pistol',.42,.05),('shotgun',1.75,.16),('smg',1.12,.03),('sniper',2.1,.3),('rifle',1.62,.2)]):
  for j,a in enumerate([.25,-2.5]):
   n=g.evaluate(f"go('{k}','{'' if j==0 else 'cryo'}',1000,400,{sc},{cx},{a})");g.locator('canvas').screenshot(path='/tmp/gg.png');M.paste(Image.open('/tmp/gg.png').convert('RGB'),(j*1000,i*400))
  print(k,n)
 M.save('/tmp/guns.jpg',quality=90)
