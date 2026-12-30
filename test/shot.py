import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright,BrowserContext
# a slow machine draws a frame in seconds: give every page time to answer, or a test fails that has nothing wrong with it
_new=BrowserContext.new_page
def _page(c):g=_new(c);g.set_default_timeout(240000);return g
BrowserContext.new_page=_page
F='file://'+ROOT+'/dist/index.html'
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
def mk(b,q='med',w=1170,h=540,**k):
 c=b.new_context(viewport={'width':w,'height':h},has_touch=True,**k);g=c.new_page();g.on('console',lambda m:m.type in('error','warning') and 'GPU stall' not in m.text and print(m.type,m.text[:1300]));g.on('pageerror',lambda e:print('ERR',e.message,(e.stack or '')[:600]))
 g.goto(F+'?dev&q='+q);g.wait_for_function('window.__fb',timeout=120000);g.evaluate('window.__stop=1');return g
def fr(g,n,dt=.033):g.evaluate(f'for(let i=0;i<{n};i++)__fb.frame({dt})')
def sh(g,n):g.evaluate('__fb.render()');g.screenshot(path=f'/tmp/{n}.png',timeout=120000)
