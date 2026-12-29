"""The page must not be able to reach anything outside the app, while the film, the clip recorder and the sounds inside it still work."""
import http.server,threading,functools,os,re,sys
from shot import *
bad=0
def check(n,ok,i=''):
 global bad;bad+=not ok;print('ok  ' if ok else 'FAIL',n,i if not ok else '')
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=os.path.join(D,'dist')));threading.Thread(target=S.serve_forever,daemon=True).start();U='http://localhost:%d/'%S.server_port
m=open(os.path.join(D,'android/AndroidManifest.xml')).read();P=set(re.findall(r'uses-permission android:name="android\.permission\.(\w+)"',m))
check('the app asks for nothing but Wi-Fi and vibration',P=={'INTERNET','ACCESS_NETWORK_STATE','ACCESS_WIFI_STATE','CHANGE_WIFI_MULTICAST_STATE','VIBRATE'},P)
w=open(os.path.join(D,'.github/workflows/build.yml')).read();check('one job may write to the repository, and only by hand',w.count('contents: write')==1 and "github.event_name == 'workflow_dispatch' && inputs.publish" in w and not re.search(r'uses: \S+@v\d',w))
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=b.new_context(viewport={'width':640,'height':288}).new_page();out=[];v=[];er=[]
 g.on('request',lambda r:out.append(r.url) if not r.url.startswith((U,'data:','blob:')) else 0);g.on('console',lambda c:v.append(c.text[:200]) if 'Content Security' in c.text else 0);g.on('pageerror',lambda e:er.append(e.message[:200]))
 g.goto(U+'index.html?dev&q=low');[g.wait_for_timeout(500) for _ in range(500) if not g.evaluate('!!window.__fb')];g.evaluate("window.__stop=1");g.click('#go');g.evaluate("for(let i=0;i<20;i++)__fb.frame(.04);__fb.render()");g.wait_for_timeout(9000);g.evaluate("__fb.render()")
 check('the game starts without breaking its own rules',not v and not er,[v[:3],er[:3]]);check('and asks nobody outside for anything',not out,out[:3])
 r=g.evaluate("""async()=>{const o={};try{const r=await fetch('film.webm');o.film=(await r.arrayBuffer()).byteLength>1e6}catch(e){o.film=''+e}
  const t=async f=>{try{await f();return'got out'}catch{return'stopped'}};o.fetch=await t(()=>fetch('https://example.com/',{mode:'no-cors'}));o.ws=await new Promise(q=>{try{const w=new WebSocket('wss://example.com/');w.onopen=()=>q('got out');w.onerror=()=>q('stopped')}catch{q('stopped')}});
  o.img=await new Promise(q=>{const i=new Image();i.onload=()=>q('got out');i.onerror=()=>q('stopped');i.src='https://example.com/x.png'});
  const a=new AudioContext();try{await a.audioWorklet.addModule(URL.createObjectURL(new Blob(['registerProcessor("q",class extends AudioWorkletProcessor{process(){return false}})'],{type:'text/javascript'})));o.rec=true}catch(e){o.rec=''+e}return o}""")
 check('the film and the clip recorder still load',r['film'] is True and r['rec'] is True,r);check('a call to the internet is refused',r['fetch']==r['ws']==r['img']=='stopped',r)
 b.close()
print('all passed' if not bad else 'FAILED');sys.exit(bool(bad))
