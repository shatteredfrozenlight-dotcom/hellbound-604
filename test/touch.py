from shot import *
with sync_playwright() as p:
 b=p.chromium.launch(args=A);c=b.new_context(viewport={'width':900,'height':415},has_touch=True,is_mobile=True);g=c.new_page();g.on('pageerror',lambda e:print('ERR',e.message))
 g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=190000);g.tap('#go');cd=c.new_cdp_session(g);T=lambda t,pts:cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,x,y in pts]})
 T('touchStart',[(0,150,300)]);T('touchMove',[(0,150,220)]);g.wait_for_timeout(1500);print(g.evaluate('[__fb.stick,__fb.P.x.toFixed(1),__fb.P.z.toFixed(1)]'));T('touchEnd',[])
 g.evaluate("window.__stop=1;const s=__fb.W3.STN[0];__fb.P.x=s.px+1.5;__fb.P.z=s.pz+1.5");fr(g,8);print('stn',g.locator('#stn button').count(),g.inner_text('#stn p'));sh(g,'stn');g.locator('#stn button',has_text='Yaletown').tap();fr(g,4);print(g.evaluate('__fb.W3.district(__fb.P.x,__fb.P.z)+" / "+__fb.W3.streetName(__fb.P.x,__fb.P.z)'));b.close()
