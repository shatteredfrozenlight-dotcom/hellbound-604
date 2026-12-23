"""Pairing two phones by pasted codes, with a slow human in the middle."""
from shot import *
import subprocess,sys
IP=subprocess.check_output("hostname -I",shell=True,text=True).split()[0]
with sync_playwright() as p:
 b=p.chromium.launch(args=A);P=[]
 for i in range(2):
  c=b.new_context(viewport={'width':800,'height':360},has_touch=True);g=c.new_page();c.add_init_script("window.Native={ip:()=>'%s',send(){},beacon(){},buzz(){},copy(){}}"%IP);g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=120000);g.evaluate('window.__stop=1');P.append(g)
 a=P[0].evaluate("__fb.net.offer()");r=P[1].evaluate("c=>__fb.net.answer(c)",a);P[0].wait_for_timeout(16000)
 P[0].evaluate("c=>__fb.net.accept(c)",r);P[0].wait_for_timeout(4000);n=[g.evaluate('__fb.net.links.size') for g in P];print('ok  ' if n==[1,1] else 'FAIL','codes still pair after a 16 second pause',n);b.close();sys.exit(n!=[1,1])
