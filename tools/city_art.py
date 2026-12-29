# the pictures in the city: graffiti, shop signs, leaves, rooms and the sky. Run through city.py
FONTS=os.environ.get('FONTS','/tmp/fonts/node_modules/@fontsource')
def canvas(js,w,h,fonts,alpha=True):
  from playwright.sync_api import sync_playwright
  css='';
  for f,wt in fonts:
    d=f'{FONTS}/{f}/files/{f}-latin-{wt}-normal.woff2';css+=f'@font-face{{font-family:"{f}";font-weight:{wt};src:url(data:font/woff2;base64,{base64.b64encode(open(d,"rb").read()).decode()})}}'
  zh=base64.b64encode(open(HERE+'/../src/market.woff2','rb').read()).decode();css+=f'@font-face{{font-family:zh;src:url(data:font/woff2;base64,{zh})}}'
  with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page();g.on('pageerror',lambda e:print('ERR',e.message[:300]));g.set_content(f'<style>{css}</style><canvas id=c width={w} height={h}></canvas>')
    s=g.evaluate('async()=>{await Promise.all([...document.fonts].map(f=>f.load()));const c=document.querySelector("#c"),g=c.getContext("2d");let S=7;const rnd=()=>(S=S*16807%2147483647)/2147483647,R=(a,b)=>a+rnd()*(b-a),pick=a=>a[Math.floor(rnd()*a.length)],PI=Math.PI;'+js+';return c.toDataURL("image/png")}');b.close()
  a=cv2.imdecode(np.frombuffer(base64.b64decode(s.split(',')[1]),np.uint8),-1);return cv2.cvtColor(a,cv2.COLOR_BGRA2RGBA).astype(np.float32)/255
def bleed(a,it=24):
  # push colour out past the edges so nothing glows round a cut-out
  rgb,m=a[...,:3]*a[...,3:],a[...,3].copy();o=rgb.copy();w=m.copy()
  for s in(1.5,4,12,40):
    x,y=cv2.GaussianBlur(rgb,(0,0),s),cv2.GaussianBlur(m,(0,0),s);k=(w<.02)&(y>.002);o[k]=x[k]/y[k][:,None];w[k]=1
  k=m>.02;o[k]=a[...,:3][k];return o
# ---------------------------------------------------------------- graffiti: sixteen pieces, two across, sprayed with a wobble and drips. The last four are drawn, not written
def graffiti():
  a=canvas(r"""
  const N='#00000000',T=[['HB604','chango',['#ff5a2a','#ffd23c'],'#1b1030','#7a1fd0'],['VANDAL','titan-one',['#38d0ff','#1a4fe0'],'#0a0d20','#e8f4ff'],['EASTSIDE','bangers',['#a4ff3a','#1f9a3a'],'#0c1408','#ffe23c'],['GRIM','rubik-wet-paint',['#ff3a5a','#8a0f2a'],'#140408','#ffb0c0'],['REKT','chango',['#ff7ad0','#b02a90'],'#1a0820','#6af0ff'],['no hope','sedgwick-ave-display',['#e8e8e8','#b8c0c8'],N,'#000'],['SKZ','titan-one',['#ffffff','#a8b4c0'],'#0c0c10','#ff4a2a'],['they walk','sedgwick-ave-display',['#e0242a','#a81018'],N,'#000'],
   ['RAIN','bangers',['#8af0ff','#2a6ad8'],'#081226','#c8f4ff'],['ROT','rubik-wet-paint',['#d8ff5a','#5a9a1a'],'#0e1606','#3a1a4a'],['knock twice','permanent-marker',['#f0ece0','#c8c4b8'],N,'#000'],['HEX','chango',['#ffb02a','#e0501a'],'#200c04','#ffef9a'],['*crow'],['*skull'],['*eye'],['*bear']];
  const W=1024,H=512;T.forEach(([t,f,c,o,s3],i)=>{const x=i%2*W,y=(i>>1)*H;g.save();g.beginPath();g.rect(x+4,y+4,W-8,H-8);g.clip();g.translate(x+W/2,y+H/2);const pic=t[0]=='*',tag=o==N;if(pic){c=['#fff','#ccc'];o='#111';s3='#fff'}
   // under-tags
   g.lineCap='round';for(let k=0;k<(tag?1:5);k++){g.globalAlpha=R(.35,.7);g.fillStyle=pick(['#1a1a1e','#c8ccd0','#2a5ab0','#b02a2a']);g.font=`400 ${R(60,120)}px sedgwick-ave-display`;g.save();g.translate(R(-420,240),R(-150,190));g.rotate(R(-.25,.2));g.fillText(pick(['ZEK','crow','604','mox','LOST','ghoul','ACE','RUN','hx']),0,0);g.restore()}g.globalAlpha=1;
   if(pic){g.lineJoin='round';const P=(p,fill,line,lw=12)=>{g.beginPath();p.forEach((q,j)=>j?q.length>2?g.quadraticCurveTo(...q):g.lineTo(...q):g.moveTo(...q));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke()}},C=(u,v,r,fill,line,lw=12,ry=r)=>{g.beginPath();g.ellipse(u,v,r,ry,0,0,7);if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke()}};
    if(t=='*crow'){g.shadowColor='#6ad0ff';g.shadowBlur=40;P([[-330,60],[-250,-60,-120,-70],[-40,-190,70,-170],[150,-160,170,-110],[270,-90],[170,-60],[150,60,20,110],[-60,160,-190,120],[-420,190]],'#10131a','#6ad0ff',10);g.shadowBlur=0;for(let k=0;k<9;k++){g.strokeStyle=k%2?'#2a5a8a':'#3a86b8';g.lineWidth=7;g.beginPath();g.moveTo(-20-k*22,-60+k*6);g.quadraticCurveTo(-90-k*26,20+k*8,-170-k*24,60+k*10);g.stroke()}C(105,-120,15,'#ffd23c');C(108,-120,6,'#000');P([[-40,120],[-60,200],[-30,196],[-10,120]],'#10131a');P([[30,105],[30,200],[58,196],[56,100]],'#10131a')}
    if(t=='*skull'){for(const s of[-1,1]){g.strokeStyle='#e8553a';g.lineWidth=26;g.beginPath();g.moveTo(s*330,-150);g.lineTo(-s*300,180);g.stroke()}g.shadowColor='#000';g.shadowBlur=20;P([[-160,40],[-210,-190,0,-200],[210,-190,160,40],[110,80],[104,170],[-104,170],[-110,80]],'#eceade','#141414',14);g.shadowBlur=0;for(const s of[-1,1]){C(s*74,-20,48,'#141414',null,0,56);C(s*74,-14,13,'#ff4a2a')}P([[0,30],[-22,78],[22,78]],'#141414');for(let k=-3;k<4;k++){g.fillStyle='#141414';g.fillRect(k*28-3,112,6,56)}}
    if(t=='*eye'){g.shadowColor='#d8ff5a';g.shadowBlur=36;P([[-340,0],[0,-260,340,0],[0,260,-340,0]],'#f2f0e4','#161a10',18);g.shadowBlur=0;C(0,-2,118,'#7ab82a','#161a10',12);for(let k=0;k<26;k++){const u=k/26*6.283;g.strokeStyle=k%2?'#c8f05a':'#3a6a14';g.lineWidth=6;g.beginPath();g.moveTo(Math.cos(u)*52,Math.sin(u)*52);g.lineTo(Math.cos(u)*108,Math.sin(u)*108);g.stroke()}C(0,-2,48,'#0a0c06');C(34,-38,18,'#fff');for(const u of[-250,-120,0,120,250]){g.strokeStyle='#161a10';g.lineWidth=16;g.beginPath();g.moveTo(u*.8,-150+Math.abs(u)*.32);g.lineTo(u*1.02,-215+Math.abs(u)*.28);g.stroke()}for(let k=0;k<5;k++){g.strokeStyle='#c8242a';g.lineWidth=4;g.beginPath();g.moveTo(-320+k*18,R(-14,14));g.quadraticCurveTo(-240,R(-50,50),-140,R(-60,60));g.stroke()}}
    if(t=='*bear'){g.shadowColor='#6cc8ff';g.shadowBlur=44;for(const s of[-1,1])C(s*150,-140,52,'#e8f4fb','#123048',12);P([[-190,-20],[-190,-190,0,-190],[190,-190,190,-20],[180,150,70,180],[0,200,-70,180],[-180,150,-190,-20]],'#e8f4fb','#123048',14);g.shadowBlur=0;P([[-86,60],[-70,-10,0,-10],[70,-10,86,60],[70,150,0,154],[-70,150,-86,60]],'#fff');for(const s of[-1,1]){P([[s*128,-66],[s*60,-34],[s*66,-10],[s*120,-28]],'#123048');C(s*88,-34,9,'#6cc8ff')}C(0,28,34,'#123048',null,0,24);P([[-54,84],[0,70,54,84],[40,140],[-40,140]],'#8a1a24','#123048',9);for(const s of[-1,1]){P([[s*42,84],[s*30,118],[s*20,82]],'#fff');P([[s*34,140],[s*24,112],[s*14,140]],'#fff')}}
    for(let q=0;q<9;q++){const u=R(-240,240),v=R(60,150),l=R(30,120);g.strokeStyle=pick(['#e8f4fb','#6cc8ff','#d8ff5a','#e8553a']);g.globalAlpha=.7;g.lineWidth=R(3,6);g.beginPath();g.moveTo(u,v);g.lineTo(u,v+l);g.stroke()}g.restore();return}
   let k=tag?260:330;g.font=`400 ${k}px "${f}"`;k*=Math.min(1.5,(tag?760:830)/g.measureText(t).width);k=Math.min(k,tag?300:370);g.font=`400 ${k}px "${f}"`;g.textAlign='left';g.textBaseline='middle';let w=g.measureText(t).width,X=-w/2;const L=[...t].map(ch=>{const q=g.measureText(ch).width,r={ch,x:X+q/2,y:R(-16,16)*(tag?.4:1),a:R(-.09,.09)*(tag?.3:1),s:R(.94,1.1)};X+=q*.985;return r});g.textAlign='center';g.lineJoin='round';
   const each=fn=>L.forEach(l=>{g.save();g.translate(l.x,l.y);g.rotate(l.a);g.scale(l.s,l.s);fn(l);g.restore()});
   if(!tag){ // halo cloud, 3-D block, outline, fade, shine
    g.shadowColor=s3;g.shadowBlur=26;each(l=>{g.lineWidth=62;g.strokeStyle=s3;g.globalAlpha=.8;g.strokeText(l.ch,0,0)});g.shadowBlur=0;g.globalAlpha=1;for(let d=26;d>0;d-=2)each(l=>{g.lineWidth=24;g.strokeStyle=o;g.strokeText(l.ch,d*.8,d)});
    each(l=>{g.lineWidth=26;g.strokeStyle=o;g.strokeText(l.ch,0,0)});each(l=>{const q=g.createLinearGradient(0,-k*.4,0,k*.4);q.addColorStop(0,c[0]);q.addColorStop(1,c[1]);g.fillStyle=q;g.fillText(l.ch,0,0)});
    each(l=>{g.lineWidth=5;g.strokeStyle='rgba(255,255,255,.85)';g.setLineDash([k*.16,k*.9]);g.lineDashOffset=R(0,200);g.strokeText(l.ch,-5,-6);g.setLineDash([])});for(let q=0;q<10;q++){g.fillStyle='rgba(255,255,255,.75)';const u=R(-w/2,w/2),v=R(-k*.3,k*.3),r=R(3,9);g.beginPath();g.arc(u,v,r,0,7);g.fill()}
   }else{g.shadowColor=c[0];g.shadowBlur=9;each(l=>{g.fillStyle=c[0];g.fillText(l.ch,0,0);g.lineWidth=k*.035;g.strokeStyle=c[0];g.strokeText(l.ch,0,0)});g.shadowBlur=0;g.lineWidth=k*.05;g.strokeStyle=c[0];g.beginPath();g.moveTo(-w*.5,k*.42);g.quadraticCurveTo(0,k*.3,w*.55,k*.46);g.stroke()}
   for(let q=0;q<(tag?16:11);q++){const u=R(-w/2,w/2),v=R(k*.1,k*.34),l=R(30,150);g.strokeStyle=tag?c[0]:pick([o,c[1],s3]);g.lineWidth=R(3,7);g.beginPath();g.moveTo(u,v);g.lineTo(u,v+l);g.stroke();g.beginPath();g.arc(u,v+l,g.lineWidth*.75,0,7);g.fillStyle=g.strokeStyle;g.fill()}
   // overspray
   for(let q=0;q<500;q++){g.globalAlpha=R(.1,.5);g.fillStyle=pick([c[0],s3]);const A=R(0,7),r=R(.5,1)*(w*.55);g.beginPath();g.arc(Math.cos(A)*r,Math.sin(A)*r*.42,R(.6,2.4),0,7);g.fill()}g.restore()})""",2048,4096,[('chango',400),('titan-one',400),('bangers',400),('rubik-wet-paint',400),('sedgwick-ave-display',400),('permanent-marker',400)])
  a=cv2.resize(a,(1024,2048),interpolation=cv2.INTER_AREA);n=fbm(50,oct=4,seed=700,m=2048);al=a[...,3]*(.62+.55*n)*.95;c=np.clip(bleed(a),0,1);colour('graf',c,np.clip(al,0,1))
# ---------------------------------------------------------------- shop signs: sixty-four, two across, 5 m by .62 m each. Ten that belong anywhere, then six for each of nine parts of town (DIST in src/city.js)
SIGNS=[
 # anywhere
 ('SUNRISE GROCERY','oswald','#f4efe0','#1d5a3a'),('Lucky Star Café','lobster','#ffe9b0','#7a1f1a'),('99¢ PIZZA','titan-one','#ffe23c','#b8201a'),('Barber','pacifico','#ffffff','#16365e'),('LAUNDROMAT','oswald','#dff2ff','#1f5a80'),('GREEN LEAF DISPENSARY','righteous','#c8ffb0','#12301c'),('ELECTRONICS REPAIR','oswald','#8adfff','#0c1c2c'),('SUSHI GARDEN','bungee','#ffffff','#8a1226','壽司'),('CORNER STORE','anton','#fff6d8','#234a7a'),('PHO 88','anton','#ffffff','#c8261e'),
 # 0 the old town
 ('Rainy City Books','special-elite','#f0e6d0','#3a2a1e'),('PAWN · LOANS · GOLD','anton','#ffd23c','#101010'),('The Brass Lantern Alehouse','special-elite','#ffd98a','#2a1712'),('TATTOO','monoton','#ff4a6a','#0e0c10'),('Crooked Alley Bikes','permanent-marker','#f6f2e6','#6a2a18'),('COBBLE & CO. COFFEE','oswald','#1c1612','#d8c49a'),
 # 1 Chinatown
 ('JADE TEAPOT','bungee','#ffe7a0','#14523c','茶'),('GOLDEN CRANE BAKERY','oswald','#7a1410','#f2c84a'),('KEEFER BBQ','anton','#ffe27a','#a5150f','燒臘'),('Four Seas Herbs & Tea','righteous','#f4e6c0','#5a1a14'),('NOODLE BOX','bungee','#ffffff','#c2281a','麵'),('PENDER LANTERNS','oswald','#ffd76a','#7d120e'),
 # 2 the business core
 ('RAINCOAST MUTUAL','oswald','#e8f0f4','#10222e'),('INLET SAVINGS & TRUST','special-elite','#e9dcb8','#14281f'),('SAD DESK SALADS','righteous','#1c3a1c','#cfe8a8'),('Espresso Memo','pacifico','#ffe8cc','#2a1a14'),('COPY THAT PRINT','anton','#ffffff','#1a4a9a'),('Suit Yourself Tailors','lobster','#f2e8d8','#1c1c24'),
 # 3 the strip and the West End
 ('VINYL & VICE','righteous','#ff8a3a','#1a1a22'),('NIGHT OWL KARAOKE','monoton','#ff7ae0','#140a1c'),('THE VELVET SEAL','monoton','#ffd06a','#2a0812'),('LAST CALL DONAIR','titan-one','#fff0c0','#c2451a'),('ENCORE COSTUMES','bungee','#fff','#6a1f8a'),('HAIR TODAY','righteous','#1a1a1e','#ff9ac8'),
 # 4 condo country
 ('Seawall Cycles','pacifico','#ffffff','#1a7a8a'),('WET DOG GROOMING','titan-one','#fff','#2f6ab0'),('KOMBUCHA CELLAR','righteous','#f8f2dc','#5a4a1a'),('YOGA FOR RAIN','oswald','#2c3a34','#dfe8dc'),('Tiny Plates','lobster','#f4e8d8','#2a2a2e'),('380 SQ FT FROM $1.9M','oswald','#ffffff','#0f2a44'),
 # 5 Richmond
 ('GOLDEN CARP SEAFOOD','bungee','#ffe27a','#a8181c','海鮮'),('NOODLE HOUSE','titan-one','#fff','#c8501a','麵家'),('BUBBLE TEA LAB','titan-one','#7a2e8f','#f8e2f4','珍珠奶茶'),('DUMPLING DEPOT','bungee','#5a1a0c','#f6cf5a','餃'),('LUCKY 8 PLAZA','anton','#ffe06a','#0e5a46'),('BIG WOK BUFFET','bungee','#fff3d0','#b01e2a'),
 # 6 Burnaby and the mall
 ('MEGA SHOES','anton','#ffffff','#e0262e'),('PHONE HOSPITAL','oswald','#ffffff','#1f8fd8'),('SOCKS & MORE SOCKS','titan-one','#20203a','#ffd23c'),('ANIME ALLEY','bungee','#ffffff','#e0408a'),('PRETZEL THEORY','righteous','#fff0d8','#7a3a14'),('EVERYTHING BUT PARKING','anton','#111','#f4f4f0'),
 # 7 Surrey
 ('KING GEORGE TIRES','anton','#ffffff','#1a1a1a'),('VALLEY MUFFLER','bungee','#ffe23c','#1f3a7a'),('SOFA LIQUIDATION','anton','#ffffff','#d8201a'),('CASH 4 CARS','titan-one','#0f3a1a','#ffe23c'),('DRIVE-THRU VAPE','bungee','#d0ff5a','#241a3a'),('DOUBLE BINGO','titan-one','#ffffff','#7a1f9a'),
 # 8 the North Shore
 ('SUMMIT OUTFITTERS','oswald','#f2ead8','#2a4a38'),('Trailhead Brewing','lobster','#2a1a10','#e0a94a'),('KAYAK & CANOE','righteous','#ffffff','#1a5a7a'),('SHIPYARD CHOWDER','special-elite','#f8f0dc','#7a2a22'),('GRANOLA SUPPLY CO.','oswald','#3a2a1a','#d8c8a0'),('Tall Cedar Books','special-elite','#e8e0c8','#26352a')]
def signs():
  a=canvas('const T='+json.dumps(SIGNS)+r""";
  const W=1024,H=128;g.fillStyle='#000';g.fillRect(0,0,2048,4096);T.forEach(([t,f,c,b,z],i)=>{const x=i%2*W,y=(i>>1)*H;g.save();g.translate(x,y);g.fillStyle=b;g.fillRect(0,0,W,H);const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(255,255,255,.16)');q.addColorStop(.5,'rgba(255,255,255,0)');q.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=q;g.fillRect(0,0,W,H);
   // three kinds of board: a thin frame, planks, a stripe top and bottom
   const kd=i%3;g.strokeStyle=c;g.fillStyle=c;g.globalAlpha=.55;g.lineWidth=4;if(kd==0)g.strokeRect(9,9,W-18,H-18);else if(kd==1){g.fillRect(0,6,W,5);g.fillRect(0,H-11,W,5)}else{g.globalAlpha=.16;g.fillStyle='#000';for(let k=1;k<4;k++)g.fillRect(0,k*H/4,W,3)}g.globalAlpha=1;
   let k=f=='monoton'?92:f=='lobster'||f=='pacifico'?86:f=='permanent-marker'?78:86;g.font=`400 ${k}px "${f}",zh,sans-serif`;const m=g.measureText(t).width+(z?z.length*76+30:0);if(m>W*.9)k*=W*.9/m;g.font=`400 ${k}px "${f}"`;g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';const w=g.measureText(t).width,o=z?(z.length*k*.92+24)/2:0;g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=5;g.shadowOffsetY=4;g.fillText(t,W/2-o,H/2+(f=='anton'?4:2));if(z){g.font=`900 ${k*.88}px "zh","Noto Sans CJK TC","Noto Sans TC",sans-serif`;g.textAlign='left';g.fillText(z,W/2-o+w/2+24,H/2+2)}g.restore();
   g.save();g.beginPath();g.rect(x,y,W,H);g.clip();for(let j=0;j<16;j++){const X=x+R(0,W),l=R(20,110),r=g.createLinearGradient(0,y,0,y+l);r.addColorStop(0,`rgba(20,14,8,${R(.1,.45)})`);r.addColorStop(1,'rgba(20,14,8,0)');g.fillStyle=r;g.fillRect(X,y,R(3,22),l)}g.restore()})""",2048,4096,[(f,400) for f in('oswald','lobster','anton','righteous','bungee','pacifico','monoton','titan-one','special-elite','permanent-marker')])
  colour('sign',a[...,:3])
# ---------------------------------------------------------------- painted walls, eight squares, two across: old advertisements half gone, two murals, and what is still for sale
def walls():
  a=canvas(r"""
  const Z=1024,at=(i,f)=>{g.save();g.beginPath();g.rect(i%2*Z+6,(i>>1)*Z+6,Z-12,Z-12);g.clip();g.translate(i%2*Z+Z/2,(i>>1)*Z+Z/2);f();g.restore()},tx=(t,y,k,c,f,mw=880,al='center')=>{g.font=`400 ${k}px "${f}"`;const m=g.measureText(t).width;if(m>mw)k*=mw/m;g.font=`400 ${k}px "${f}"`;g.fillStyle=c;g.textAlign=al;g.textBaseline='middle';g.fillText(t,0,y)},panel=(c,b,w=940,h=940)=>{g.fillStyle=c;g.fillRect(-w/2,-h/2,w,h);if(b){g.strokeStyle=b;g.lineWidth=16;g.strokeRect(-w/2+30,-h/2+30,w-60,h-60)}};
  at(0,()=>{panel('#e6dcc0','#23405a');tx('CASCADE',-300,150,'#a8281c','anton');tx('FLOUR',-90,300,'#23405a','anton');tx('RICE · TEA · TINNED SALMON',120,90,'#23405a','oswald');tx('Fresh by rail since 1908',300,88,'#a8281c','lobster')});
  at(1,()=>{panel('#7d1f18','#f0dca8');tx('HOTEL',-260,300,'#f0dca8','anton');tx('ROOMS 50¢',10,190,'#f0dca8','anton');tx('HOT WATER ON SUNDAYS',190,90,'#f0dca8','oswald');tx('no questions',330,96,'#f0dca8','pacifico')});
  at(2,()=>{panel('#1f3a34','#d8c48a');tx('BRINE & SONS',-290,150,'#d8c48a','anton');tx('ROPE · NETS · LAMPS',-110,110,'#d8c48a','oswald');g.strokeStyle='#d8c48a';g.lineWidth=26;g.beginPath();g.moveTo(0,-20);g.lineTo(0,250);g.moveTo(-90,40);g.lineTo(90,40);g.stroke();g.beginPath();g.arc(0,120,130,.35,2.8);g.stroke();g.beginPath();g.arc(0,-50,32,0,7);g.stroke();tx('SHIP CHANDLERS',360,110,'#d8c48a','oswald')});
  // a raven, flat shapes in two colours over half a wall
  at(3,()=>{panel('#e9e2d0');const P=(p,c)=>{g.beginPath();p.forEach((q,j)=>j?q.length>4?g.bezierCurveTo(...q):q.length>2?g.quadraticCurveTo(...q):g.lineTo(...q):g.moveTo(...q));g.closePath();g.fillStyle=c;g.fill()};const q=g.createLinearGradient(0,-470,0,470);q.addColorStop(0,'#f0a23a');q.addColorStop(.55,'#d8483a');q.addColorStop(1,'#5a2a6a');g.fillStyle=q;g.fillRect(-470,-470,940,940);g.fillStyle='#ffe2a0';g.beginPath();g.arc(150,-170,190,0,7);g.fill();P([[-470,250],[-330,120],[-230,200],[-90,40],[60,210],[190,110],[330,220],[470,150],[470,470],[-470,470]],'#2a2246');P([[-470,340],[-200,250,0,330],[240,400,470,300],[470,470],[-470,470]],'#17142c');
   P([[-420,60],[-300,-60,-120,-110],[-20,-240,120,-230],[210,-220,230,-150],[360,-120],[240,-90],[220,60,60,150],[-60,230,-230,190],[-460,280],[-300,150]],'#0d0f18');for(let k=0;k<8;k++){g.strokeStyle='#e8f0f4';g.globalAlpha=.75;g.lineWidth=9;g.beginPath();g.moveTo(-10-k*30,-70+k*12);g.quadraticCurveTo(-90-k*30,30+k*14,-190-k*22,80+k*14);g.stroke()}g.globalAlpha=1;g.fillStyle='#ffd23c';g.beginPath();g.arc(150,-168,20,0,7);g.fill()});
  // a whale going under
  at(4,()=>{const q=g.createLinearGradient(0,-470,0,470);q.addColorStop(0,'#bfe6e8');q.addColorStop(.42,'#5ab0c8');q.addColorStop(.43,'#1a6a94');q.addColorStop(1,'#0a2240');g.fillStyle=q;g.fillRect(-470,-470,940,940);for(let k=0;k<13;k++){g.strokeStyle=k%2?'#8ad4e0':'#e8f8f8';g.globalAlpha=.5;g.lineWidth=10;g.beginPath();for(let u=-470;u<=470;u+=20)g.lineTo(u,-60+k*42+Math.sin(u*.018+k*1.3)*14);g.stroke()}g.globalAlpha=1;g.fillStyle='#0c1420';g.beginPath();g.moveTo(-70,470);g.bezierCurveTo(-60,200,-50,60,-40,-60);g.bezierCurveTo(-120,-210,-260,-260,-390,-250);g.bezierCurveTo(-330,-330,-120,-340,0,-190);g.bezierCurveTo(120,-340,330,-330,390,-250);g.bezierCurveTo(260,-260,120,-210,40,-60);g.bezierCurveTo(50,60,60,200,70,470);g.fill();g.fillStyle='#e8f4f8';for(const s of[-1,1]){g.beginPath();g.moveTo(s*60,-120);g.quadraticCurveTo(s*160,-240,s*320,-262);g.quadraticCurveTo(s*170,-210,s*60,-120);g.fill()}});
  at(5,()=>{panel('#f4f4f0');g.fillStyle='#0f2a44';g.fillRect(-470,-470,940,470);tx('THE DRIP',-330,150,'#fff','righteous');tx('LIVE LARGE',-180,130,'#8adfff','oswald');tx('IN 380 SQ FT',-60,110,'#8adfff','oswald');tx('FROM $1.9M',150,190,'#c8261e','anton');tx('parking and door sold separately',300,64,'#333','oswald');tx('NOW 100% VACANT',400,76,'#111','anton')});
  at(6,()=>{panel('#ffd23c');tx('BITTEN?',-280,260,'#111','anton');tx('YOU MAY BE OWED',-60,130,'#111','oswald');tx('MONEY',120,240,'#c8261e','anton');tx('Snell, Grubb & Howe, Lawyers',320,80,'#111','special-elite')});
  at(7,()=>{panel('#1a2a22','#c8ffb0');tx('IT IS ONLY',-270,190,'#e8f4e0','bungee');tx('RAIN',-20,360,'#8adfff','bungee');tx('Umbrellas are for visitors',300,84,'#e8f4e0','lobster')})""",2048,4096,[(f,400) for f in('anton','oswald','lobster','pacifico','righteous','special-elite','bungee')])
  a=cv2.resize(a,(1024,2048),interpolation=cv2.INTER_AREA);n=fbm(9,18,oct=6,seed=810,m=2048);f=fbm(90,180,oct=3,seed=811,m=2048);w=np.ones((2048,1024),np.float32);old=np.zeros((2048,1024),np.float32);old[:512]=1;old[512:1024,:512]=1
  w=np.where(old>0,sm(.30,.62,n*.72+f*.34)*.86,sm(.12,.34,n*.7+f*.3)*.97)
  colour('wall',np.clip(bleed(a),0,1),np.clip(a[...,3]*w,0,1))
# ---------------------------------------------------------------- a spray of maple leaves
def leaves():
  a=canvas(r'''
  const P=[[0,-1],[.1,-.74],[.2,-.6],[.3,-.68],[.46,-.78],[.43,-.55],[.41,-.38],[.6,-.42],[.95,-.44],[.84,-.27],[.68,-.1],[.8,.02],[.9,.14],[.6,.22],[.34,.3],[.4,.42],[.38,.52],[.16,.44],[.03,.42]];
  const C=[['#c8641c','#8a3a12'],['#d98a24','#a85a16'],['#b3441a','#6e2410'],['#8f7a26','#5c5418'],['#a2521a','#5a2c10'],['#6f7a2c','#46501e'],['#e0a03a','#b06a1c']];
  g.lineCap='round';g.strokeStyle='#3a2a1e';for(let i=0;i<11;i++){const a=i*.571+.2,l=R(330,450);g.lineWidth=7;g.beginPath();g.moveTo(512,512);g.quadraticCurveTo(512+Math.cos(a)*180,512+Math.sin(a)*180+30,512+Math.cos(a+.2)*l,512+Math.sin(a+.2)*l);g.stroke();for(let k=1;k<4;k++){g.lineWidth=3;const r=l*k/4,u=512+Math.cos(a+.1)*r,v=512+Math.sin(a+.1)*r+12;g.beginPath();g.moveTo(u,v);g.lineTo(u+Math.cos(a+(k%2?.8:-.7))*90,v+Math.sin(a+(k%2?.8:-.7))*90);g.stroke()}}
  const N=230;for(let i=0;i<N;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*446,z=i/N,r=R(27,54),q=pick(C),sh=.5+.5*z;g.save();g.translate(512+Math.cos(a)*d,512+Math.sin(a)*d);g.rotate(rnd()*6.283);g.scale(r*R(.55,1),r);g.shadowColor='rgba(12,6,2,.55)';g.shadowBlur=9;g.shadowOffsetY=6;const G=g.createLinearGradient(-.8,-.8,.8,.9);const m=(h,k)=>{const n=parseInt(h.slice(1),16);return`rgb(${(n>>16)*k|0},${(n>>8&255)*k|0},${(n&255)*k|0})`};G.addColorStop(0,m(q[0],sh*1.12));G.addColorStop(.55,m(q[0],sh*.86));G.addColorStop(1,m(q[1],sh));g.fillStyle=G;g.beginPath();P.forEach((p,j)=>g[j?'lineTo':'moveTo'](...p));for(let j=P.length-1;j>=0;j--)g.lineTo(-P[j][0],P[j][1]);g.closePath();g.fill();g.shadowColor='transparent';
   g.strokeStyle=m(q[1],sh*.7);g.lineWidth=.035;for(const p of[[0,-.9],[.42,-.7],[-.42,-.7],[.86,-.38],[-.86,-.38],[.8,.1],[-.8,.1]]){g.beginPath();g.moveTo(0,.4);g.quadraticCurveTo(p[0]*.35,p[1]*.35+.1,...p);g.stroke()}g.lineWidth=.06;g.beginPath();g.moveTo(0,.4);g.lineTo(.05,1);g.stroke();for(let k=0;k<3;k++){g.fillStyle=`rgba(50,24,8,${R(.1,.4)})`;g.beginPath();g.arc(R(-.5,.5),R(-.6,.2),R(.03,.12),0,7);g.fill()}g.restore()}''',1024,1024,[])
  c=bleed(a);al=a[...,3].copy();c[:44,:44]=1;al[:44,:44]=1;colour('leaf',np.clip(c,0,1),al)
# ---------------------------------------------------------------- rooms. Boxes: x0 y0 z0 x1 y1 z1 r g b glow
def lin(h):return tuple(float(v)**2.2 for v in hx(h))
def shell(w,h,d,wall,floor,ceil,back=None):
  e=.1;W,F,K,Bk=lin(wall),lin(floor),lin(ceil),lin(back or wall);return[[-e,-e,-e,0,h+e,d+e,*W,0],[w,-e,-e,w+e,h+e,d+e,*W,0],[-e,-e,-e,w+e,0,d+e,*F,0],[-e,h,-e,w+e,h+e,d+e,*K,0],[-e,-e,d,w+e,h+e,d+e,*Bk,0]]
def rooms_shop():
  rs=np.random.RandomState(11);U=rs.uniform;W,H=5.2,3.0;prod=['#c8322c','#e0a020','#2f7ab0','#3f8a4a','#e8e0d0','#8a3a7a','#d86a2a','#f0c84a','#1f3a5a','#b8b0a0','#d83a6a','#5ab0a8']
  def box(x,y,z,w,h,d,c,g=0):return[x,y,z,x+w,y+h,z+d,*lin(c),g]
  def shelf(o,x,z,w,h,d,n,cols=prod,face=0,fill=.93):
    o.append(box(x,0,z+d-.03,w,h,.03,'#6a6258'));
    for s in(0,w-.03):o.append(box(x+s,0,z,.03,h,d,'#5a5248'))
    for k in range(n):
      y=.08+k*(h-.1)/n;o.append(box(x,y-.03,z,w,.03,d,'#8a8276'));u=x+.05;c=cols[rs.randint(len(cols))]
      while u<x+w-.12:
        q=U(.06,.17);
        if rs.rand()<.35:c=cols[rs.randint(len(cols))]
        if rs.rand()<fill:o.append(box(u,y,z+U(.0,.05),q-.012,U(.45,.86)*(h-.1)/n,d*.7,c))
        u+=q
  def lamps(o,k,c='#fff2dc',g=9,z=(1.2,2.8),w=1.3):
    for zz in z:
      for i in range(k):o.append(box(W*(i+.5)/k-w/2,H-.05,zz,w,.03,.16,c,g))
  def person(o,x,z,c='#1c1a1c'):o+= [box(x-.2,.75,z-.1,.4,.65,.2,c),box(x-.17,0,z-.09,.14,.8,.18,'#141418'),box(x+.03,0,z-.09,.14,.8,.18,'#141418'),box(x-.1,1.45,z-.1,.2,.26,.2,'#6a5a48'),box(x-.28,.8,z-.3,.1,.5,.3,c)]
  R=[]
  o=shell(W,H,5,'#cfc8b8','#8a8478','#e0ddd4');[shelf(o,x,z,1.5,1.7,.42,5) for x,z in((.2,1.5),(2.0,1.5),(3.6,1.5))];shelf(o,.1,4.5,5,2.3,.45,6);lamps(o,2);R.append(o)  # grocery
  o=shell(W,H,5,'#8a5a3a','#4a3226','#3a2c24','#6a3a2a');o+=[box(.3,0,3.4,4.4,1.05,.6,'#5a3a24'),box(.2,1.05,3.35,4.6,.06,.7,'#c8a878')];shelf(o,.6,4.55,4,2.4,.35,4,['#e8e0d0','#c8a060','#6a4a2a','#a8c0b0']);[o.append(box(x,2.0,1.6,.22,.2,.22,'#ffc878',26)) for x in(.9,2.5,4.1)];[o.extend([box(x,.72,1.3,.8,.05,.8,'#a87a4a'),box(x+.36,0,1.66,.08,.72,.08,'#2a2624'),box(x+.05,.43,2.2,.35,.05,.35,'#7a2a1a'),box(x+.05,.43,2.55,.35,.5,.05,'#7a2a1a')]) for x in(.4,2.1,3.8)];R.append(o)  # cafe
  o=shell(W,H,5,'#b8302a','#5a5450','#d8d0c4','#d8c8a0');[o.extend([box(x,.72,z,1.2,.04,.7,'#d8d8d4'),box(x+.5,0,z+.3,.1,.72,.1,'#888'),box(x+.1,.42,z+.8,.35,.45,.35,'#2a2a2e'),box(x+.75,.42,z+.8,.35,.45,.35,'#2a2a2e'),box(x+.5,.76,z+.25,.07,.16,.07,'#c8322c'),box(x+.62,.76,z+.25,.07,.2,.07,'#3a7a3a')]) for x in(.4,2.0,3.6) for z in(1.1,2.7)];o+=[box(.5,1.6,4.9,1.2,.8,.05,'#ffe0b0',2.2),box(2,1.6,4.9,1.2,.8,.05,'#ffb060',2.2),box(3.5,1.6,4.9,1.2,.8,.05,'#ffe8c8',2.2)];lamps(o,2,'#fff6e8',7);R.append(o)  # noodles
  o=shell(W,H,5,'#2a2630','#3a2e28','#18161c','#4a2a5a');[o.append(box(.2+i*.33,.55,1.4,.31,.34,.7,prod[rs.randint(12)])) for i in range(15)];o+=[box(.1,0,1.35,5,.55,.8,'#3a2a20')];[o.append(box(.35+i*.62,1.35+j*.66,4.85,.5,.5,.05,prod[(i*5+j*3)%12],.35)) for i in range(7) for j in range(2)];o+=[box(.3,2.75,2.2,4.6,.05,.06,'#ff4ad0',16),box(.3,2.75,3.6,4.6,.05,.06,'#4a9aff',16)];person(o,3.7,2.8);R.append(o)  # records
  o=shell(W,H,5,'#e4e0d8','#d8d4cc','#f0eee8','#7a9ab0');[o.extend([box(x,.45,2.2,.6,.12,.6,'#8a1a1a'),box(x,.55,2.75,.6,.75,.12,'#8a1a1a'),box(x+.24,0,2.45,.12,.45,.12,'#c8ccd0'),box(x-.05,1.0,4.88,.75,1.2,.05,'#a8c0cc',.5),box(x-.1,.85,4.6,.9,.08,.35,'#4a3a30')]) for x in(.6,2.3,4.0)];lamps(o,3,'#f4f8ff',6);person(o,2.0,3.2,'#d8d8d4');R.append(o)  # barber
  o=shell(W,H,5,'#d8e4d8','#c0c4c0','#eef2ee','#2a5a3a');shelf(o,.1,4.5,5,2.4,.4,6,['#f0f0ec','#d8e8d8','#3a8a4a','#a8d0e8','#e8d8a8'],fill=.98);o+=[box(.5,0,3,4.2,.95,.6,'#e8ece8'),box(.6,.4,2.98,4,.45,.03,'#b8ffb8',1.2)];[o.append(box(x,2.35,1.3,.5,.5,.04,'#7aff8a',3)) for x in(.5,4.2)];lamps(o,3,'#f0fff4',6);R.append(o)  # dispensary
  o=shell(W,H,5,'#c8d4d8','#8a9296','#e8ecee');[o.extend([box(.15+i*.82,0,4.1,.76,1.0,.75,'#e4e8ea'),box(.3+i*.82,.3,4.07,.46,.46,.04,'#2a3a48'),box(.15+i*.82,1.02,4.1,.76,1.0,.75,'#dce0e2'),box(.3+i*.82,1.3,4.07,.46,.46,.04,'#2a3a48')]) for i in range(6)];o+=[box(1.2,0,1.8,2.6,.45,.45,'#c87a2a'),box(1.2,.45,2.2,2.6,.45,.05,'#c87a2a')];lamps(o,3,'#e8f4ff',7);R.append(o)  # laundromat
  o=shell(W,H,5,'#5a4a38','#3a2e24','#4a4036','#5a4430');[shelf(o,x,z,1.45,2.2,.35,6,['#6a2a1a','#2a3a5a','#3a4a2a','#a88a4a','#7a6a5a','#4a1a2a','#c8b890'],fill=.97) for x,z in((.15,1.8),(1.9,1.8),(3.65,1.8))];shelf(o,.1,4.5,5,2.6,.4,7,['#6a2a1a','#2a3a5a','#3a4a2a','#a88a4a','#c8b890'],fill=.98);[o.append(box(x,2.45,1.2,.3,.14,.3,'#ffd090',14)) for x in(1,2.6,4.2)];R.append(o)  # books
  # 8 to 15: a tower lobby, a dress shop, a gym, a bar, a phone shop, desks, a tire shop, a bakery
  o=shell(W,H,5,'#d8cfc0','#6a6662','#ece8e0','#8a6a48');o+=[box(1.3,0,3.5,2.6,1.05,.6,'#3a3230'),box(1.25,1.05,3.45,2.7,.05,.7,'#e4dccf')];o+=[box(.35+k*.75,.25,4.92,.68,2.3,.05,'#7a5a3a') for k in range(6)];o+=[box(2.0,1.9,4.86,1.2,.32,.04,'#ffe9c0',4)];o+=[box(.25,.0,1.7,1.0,.42,.8,'#2f3a40'),box(.25,.42,2.3,1.0,.4,.2,'#2f3a40'),box(4.2,0,1.6,.5,.5,.5,'#c9c2b4'),box(4.3,.5,1.7,.3,.9,.3,'#3a6a3a')];lamps(o,2,'#fff0d8',9,(1.0,2.4,3.8),1.5);R.append(o)
  o=shell(W,H,5,'#ece6de','#a88a68','#f4f0ea','#d8a8a0')
  for x,z in((.3,1.7),(2.9,1.7),(.3,3.4),(2.9,3.4)):
    o+=[box(x,1.5,z+.2,1.9,.03,.03,'#1a1a1c'),box(x,0,z+.2,.03,1.5,.03,'#1a1a1c'),box(x+1.87,0,z+.2,.03,1.5,.03,'#1a1a1c')];u=x+.05
    while u<x+1.8:o.append(box(u,U(.55,.8),z+.05,.05,.72,.36,['#2a3a5a','#c8b8a0','#8a2a3a','#e8e4dc','#3a4a3a','#d89a5a','#18181c'][rs.randint(7)]));u+=U(.06,.1)
  for x in(.7,4.3):o+=[box(x-.17,.75,.7,.34,.62,.2,'#8a2a3a' if x<2 else '#2a4a5a'),box(x-.13,0,.72,.1,.78,.14,'#d8d0c8'),box(x+.03,0,.72,.1,.78,.14,'#d8d0c8'),box(x-.09,1.4,.7,.18,.24,.18,'#e8e0d8')]
  lamps(o,3,'#fff4e4',6);R.append(o)
  o=shell(W,H,5,'#e4e4e0','#2a2c30','#d8d8d4','#d8a02a');o+=[box(.4+i*1.55,.0,2.0,.7,.22,1.4,'#1c1e22') for i in range(3)]+[box(.4+i*1.55,.9,1.9,.7,.5,.08,'#26282c') for i in range(3)]+[box(.55+i*1.55,1.05,1.88,.4,.26,.02,'#6ad0ff',2.5) for i in range(3)]+[box(.4+i*1.55+s,.2,1.95,.05,.8,.05,'#9aa0a4') for i in range(3) for s in(0,.65)];o+=[box(.2+k*.42,.35+j*.42,4.7,.34,.16,.22,'#18181a') for k in range(11) for j in range(3)]+[box(.1,.3+j*.42,4.6,4.9,.04,.36,'#7a7e82') for j in range(3)];lamps(o,3,'#f4f8ff',7);R.append(o)
  o=shell(W,H,5,'#5a2a1e','#3a261a','#2a1c16','#3a2016');o+=[box(.2,0,3.2,4.8,1.08,.5,'#4a2a18'),box(.15,1.08,3.1,4.9,.06,.7,'#8a5a30')];o+=[box(.3,1.3+j*.45,4.55,4.6,.03,.3,'#8a6a40') for j in range(3)]
  for j in range(3):
    for i in range(34):o.append(box(.34+i*.134,1.33+j*.45,4.62,.06,U(.2,.34),.08,['#2a5a34','#7a4a14','#c8a24a','#e4e4da','#3a1a14'][rs.randint(5)]))
  o+=[box(.6+i*.95,.0,2.55,.06,.72,.06,'#1c1a18') for i in range(5)]+[box(.45+i*.95,.72,2.4,.36,.07,.36,'#7a2018') for i in range(5)]+[box(.9+i*1.2,2.05,3.2,.2,.2,.2,'#ffb45a',22) for i in range(4)]+[box(.3,2.72,4.8,4.6,.04,.04,'#ff5a3a',9)];person(o,3.3,2.2);person(o,1.4,4.1);R.append(o)
  o=shell(W,H,5,'#f0f2f4','#b8bcc0','#f8f8f8','#3a8ad0');o+=[box(x,.0,z,1.5,.9,.7,'#e4e6e8') for x in(.3,3.3) for z in(1.6,3.2)]+[box(x+.1+i*.28,.92,z+.2,.16,.02,.3,'#1a1c20') for x in(.3,3.3) for z in(1.6,3.2) for i in range(5)]+[box(x+.12+i*.28,.945,z+.22,.12,.01,.26,['#6ad0ff','#ff8a5a','#a8ff8a'][i%3],1.2) for x in(.3,3.3) for z in(1.6,3.2) for i in range(5)]+[box(.4+i*.95,1.5,4.9,.8,.7,.04,['#ff6a8a','#6ad0ff','#ffd25a','#8aff9a','#c08aff'][i],1.5) for i in range(5)];lamps(o,3,'#ffffff',6);R.append(o)
  o=shell(W,H,5,'#c8ccd0','#4a4e54','#e8eaec','#9aa4ac')
  for x in(.3,2.0,3.7):
    for z in(1.4,3.1):o+=[box(x,.7,z,1.3,.05,.7,'#d8d0c0'),box(x+.4,.85,z+.45,.5,.32,.04,'#14181c'),box(x+.43,.88,z+.44,.44,.26,.01,'#7ab0e0',.9),box(x+.35,.4,z-.35,.5,.08,.4,'#22262a'),box(x+.35,.45,z-.38,.5,.6,.07,'#22262a'),box(x,0,z+.65,1.3,1.2,.05,'#7a8a94')]
  lamps(o,3,'#eef6ff',6,(1.2,2.7,4.0));R.append(o)
  o=shell(W,H,5,'#b0aca4','#5a5854','#8a8882','#a8281c')
  for x in(.2,1.2,3.4,4.3):
    for j in range(5):o.append(box(x,.02+j*.24,2.2,.72,.21,.72,'#141416'))
  for k in range(9):o.append(box(.25+k*.55,1.7,4.7,.42,.42,.18,'#1a1a1c'));o.append(box(.37+k*.55,1.82,4.68,.18,.18,.03,'#a8adb0'))
  o+=[box(2.1,0,3.5,1.1,1.0,.5,'#c8281c'),box(2.15,.15,3.48,1.0,.2,.02,'#d8dcdf'),box(2.15,.45,3.48,1.0,.2,.02,'#d8dcdf')];lamps(o,2,'#f0f6ff',7);person(o,2.7,2.9,'#2a3a5a');R.append(o)
  o=shell(W,H,5,'#e8c890','#8a5a3a','#f0e4d0','#b06a34');o+=[box(.2,0,2.4,4.8,.5,.7,'#7a4a2a'),box(.2,1.3,2.4,4.8,.05,.7,'#c8a878')]
  for j in range(2):
    o.append(box(.2,.5+j*.4,2.45,4.8,.02,.6,'#d8d8d4'))
    for i in range(24):o.append(box(.3+i*.195,.53+j*.4,2.5,U(.11,.16),U(.07,.16),.3,['#c8843a','#e0a850','#8a4a20','#f0dcb0','#d86a6a'][rs.randint(5)]))
  o+=[box(.25,.92,2.42,4.7,.04,.05,'#ffe0a8',14)];shelf(o,.3,4.5,4.6,2.4,.4,4,['#c8843a','#e0a850','#a8642a','#f0dcb0']);[o.append(box(x,2.1,2.7,.26,.2,.26,'#ffd090',16)) for x in(.9,2.5,4.1)];person(o,3.6,3.6,'#e8e4dc');R.append(o)
  return R,W,H
def rooms_home():
  rs=np.random.RandomState(5);W,H=3.0,2.6;R=[]
  def box(x,y,z,w,h,d,c,g=0):return[x,y,z,x+w,y+h,z+d,*lin(c),g]
  P=['#b8a890','#8a9aa0','#a87a5a','#c8c0b0','#6a7a6a','#9a6a6a','#d0c8b8','#7a7a8a']
  for i in range(8):
    o=shell(W,H,3.6,P[i],'#5a4432','#d8d4cc');q=i%4
    if q==0:o+=[box(.5,0,2.6,1.9,.42,.8,'#4a5a6a'),box(.5,.42,3.2,1.9,.45,.2,'#4a5a6a'),box(.95,1.35,3.54,1,.7,.05,'#c88a4a'),box(2.55,0,3.0,.06,1.4,.06,'#222'),box(2.42,1.4,2.87,.32,.3,.32,'#ffd9a0',14)]
    if q==1:o+=[box(1.38,2.0,1.6,.24,.2,.24,'#ffe0b0',24),box(1.47,2.2,1.7,.05,.4,.05,'#222'),box(.8,.72,1.3,1.4,.05,.9,'#8a5a34'),box(.9,0,1.4,.08,.72,.08,'#6a4426'),box(2.0,0,2.0,.08,.72,.08,'#6a4426'),box(.1,1.3,3.3,1.2,.8,.3,'#e4e0d6'),box(1.6,1.3,3.3,1.2,.8,.3,'#e4e0d6'),box(.1,0,3.1,2.8,.9,.5,'#d8d0c0')]
    if q==2:o+=[box(1.0,2.54,1.2,1.0,.04,.3,'#f4f8ff',12)]+[box(.2+k*.27,.3+j*.42,3.35,.2,.3,.2,['#7a2a1a','#2a4a6a','#c8b080','#3a5a3a'][(k+j*3)%4]) for k in range(10) for j in range(5)]+[box(.15,.26+j*.42,3.3,2.7,.03,.3,'#6a4a30') for j in range(5)]
    if q==3:o+=[box(.6,.7,3.4,1.7,.95,.05,'#5a9aff',3.5),box(.4,0,3.2,2.1,.5,.4,'#2a2420'),box(.7,0,1.2,1.6,.42,.7,'#3a3230'),box(.7,.42,1.1,1.6,.4,.2,'#3a3230')]
    R.append(o)
  return R,W,H
def atlas(rs,W,H,px,py,cols,ez,spp,gain):
  I=[]
  for i,o in enumerate(rs):
    B=np.array(o,np.float32);im=np.zeros((py,px,3),np.float32);C.room(_p(B),len(B),px,py,ctypes.c_float(W),ctypes.c_float(H),ctypes.c_float(ez),spp,i+3,_p(im));im=np.minimum(im,3);im=cv2.bilateralFilter(im,5,.18,1.6);im*=gain/max(.05,np.percentile(im,82));q=u8(np.clip(im/(1+im*.35),0,1)**(1/2.2));I.append(cv2.fastNlMeansDenoisingColored(q,None,7,9,5,15).astype(np.float32)/255)
  return np.vstack([np.hstack(I[j:j+cols]) for j in range(0,len(I),cols)])
def rooms():
  small=lambda a,w,h:cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA);colour('shopIn',small(atlas(*rooms_shop(),1024,512,2,3.2,150,.55),1536,3072));colour('homeIn',small(atlas(*rooms_home(),512,512,4,2.6,130,.5),1536,768))
# ---------------------------------------------------------------- the sky: a real one over the Atlantic, with the far shore painted out and pulled down to dusk
def sky():
  a=cv2.cvtColor(cv2.imread(SKY,-1),cv2.COLOR_BGR2RGB);h,w=a.shape[:2];lum=a@np.array([.3,.59,.11],np.float32)
  yy=np.arange(h)/h*180;el=90-yy  # degrees above the horizon
  # sun column to the middle of the picture, so the game can point it west
  sx=int(np.argmax(cv2.GaussianBlur(np.where(el[:,None]>1,lum,0),(0,0),8).max(0)));a=np.roll(a,w//2-sx,1);r0=int(np.argmin(abs(el-1.2)))
  t=a[:h//2].copy();m=np.zeros(t.shape[:2],np.uint8);X=(np.arange(w)-(w//2-sx))%w;land=(X>0)&(X<int(w*.485))|(X>int(w*.93));top=np.where((X>int(w*.02))&(X<int(w*.26)),17.,8.);lamp=(X>int(w*.215))&(X<int(w*.255))
  for x in range(w):
    if land[x]:m[int((90-top[x])/180*h):,x]=1
    if lamp[x]:m[int((90-36)/180*h):,x]=1
  m[r0:]=1;m[int((90-11.5)/180*h):,int(w*.075):int(w*.24)]=1;m[int((90-9)/180*h):,int(w*.75):int(w*.87)]=1
  # fill from the sky just above, softened sideways
  up=t.copy()
  for x in range(w):
    y=np.argmax(m[:,x]) if m[:,x].any() else h//2;
    if y<h//2:
      s=np.minimum(np.arange(h//2-y),y-1);up[y:,x]=t[np.maximum(y-2-(s*.55).astype(int),0),x]
  b=cv2.GaussianBlur(np.hstack([up]*3),(0,0),9)[:,w:2*w];mm=cv2.GaussianBlur(np.hstack([m.astype(np.float32)]*3),(0,0),7)[:,w:2*w][...,None];mm=np.clip(mm*1.6,0,1);t=t*(1-mm)+b*mm
  x0,x1=int(w*.035),int(w*.115);u=np.linspace(0,1,x1-x0)[None,:,None];y0=int((90-40)/180*h);k=sm(0,1,np.linspace(0,3,h//2-y0))[:,None,None];A,B=t[y0:,x0-6:x0].mean(1,keepdims=True),t[y0:,x1:x1+6].mean(1,keepdims=True);t[y0:,x0:x1]=t[y0:,x0:x1]*(1-k)+(A*(1-u)+B*u)*k
  t=t/np.median(t);L=(t@np.array([.3,.59,.11],np.float32))[...,None];t=np.maximum(L+(t-L)*1.0,0);e=np.clip(el[:h//2],0,90)[:,None,None]
  # cooler and deeper overhead; keep the fire in the west
  t=t**1.55;t=t*mix(np.float32([1.06,.95,.93]),np.float32([.44,.60,.98]),sm(4,48,e)[...,0][...,None]*1.0).reshape(-1,1,3) if False else t*(np.float32([1.04,1.0,.86])*(1-sm(4,42,e))+np.float32([.40,.62,.80])*sm(4,42,e))
  t=np.minimum(t,9);enc=np.sqrt(t/(1+t*.0))/3;H=512;enc=cv2.resize(enc.astype(np.float32),(2048,H),interpolation=cv2.INTER_AREA);im=u8(enc);SHOW['sky']=im
  ok,j=cv2.imencode('.webp',cv2.cvtColor(im,cv2.COLOR_RGB2BGR),[cv2.IMWRITE_WEBP_QUALITY,93]);D['sky']=base64.b64encode(j).decode()
def cars():
  a=canvas(r'''
  // side 5 m x 1.875 m at 204.8 px/m, front to the right. Then top, front and back views
  const M=204.8;const D=(oy,v)=>{const H=384;g.save();g.translate(0,oy);
   const P='rgba(255,255,255,1)',px=z=>(z+2.5)*M,py=y=>H-y*M;const line=(pts,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](px(p[0]),py(p[1])));g.stroke()};const poly=(pts,c,r=0)=>{g.fillStyle=c;g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](px(p[0]),py(p[1])));g.closePath();g.fill();if(r){g.strokeStyle=c;g.lineWidth=r;g.lineJoin='round';g.stroke()}};
   // paint with soft shading: darker low down
   let q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#fff');q.addColorStop(.55,'#f4f4f4');q.addColorStop(.8,'#c9c9c9');q.addColorStop(1,'#8a8a8a');g.fillStyle=q;g.fillRect(0,0,1024,H);
   const S=v=='car',wb=S?1.36:1.42,wr=S?.345:.38,bl=S?.93:1.12,tp=S?1.375:1.72;
   line([[-2.2,S?.8:.98],[0,S?.77:.95],[2.0,S?.70:.88]],3,'rgba(0,0,0,.28)');line([[-2.2,S?.785:.965],[0,S?.755:.935],[2.0,S?.685:.865]],3,'rgba(255,255,255,.9)');line([[-1.0,.36],[1.0,.36]],5,'rgba(0,0,0,.3)');
   // glasshouse
   const W=S?[[-1.62,bl+.02],[-1.02,tp-.02],[-.72,tp+.01],[.2,tp+.01],[.52,tp-.06],[1.06,bl-.01]]:[[-2.12,bl+.02],[-1.92,tp-.04],[-1.6,tp],[.35,tp],[.62,tp-.06],[1.14,bl]];poly(W,'#050607',16);const gl=g.createLinearGradient(0,py(tp),0,py(bl));gl.addColorStop(0,'#2c363c');gl.addColorStop(.5,'#12181b');gl.addColorStop(1,'#0a0d0f');poly(W,gl);
   for(const z of S?[-.42]:[-.5,-1.42])line([[z-.02,bl],[z+.02,tp]],S?15:17,'#08090a');if(S)line([[-1.18,bl+.01],[-1.0,tp-.05]],13,'#08090a');line([[W[0][0],bl-.0],[W[5][0],bl-.02]],5,'#8d9498');
   // the ghost of seats
   g.globalAlpha=.6;for(const z of S?[.12,-.78]:[.2,-.85]){poly([[z-.12,bl],[z-.16,bl+.26],[z,bl+.28],[z+.06,bl]],'#000')}g.globalAlpha=1;
   // doors
   for(const z of S?[.92,-.42]:[.98,-.5]){line([[z,bl-.02],[z+.0,.62],[z-.04,.33]],4,'rgba(0,0,0,.75)')}line(S?[[-1.28,bl],[-1.2,.78],[-.98,.6],[-.94,.33]]:[[-1.44,bl],[-1.4,.86],[-1.08,.66],[-1.0,.33]],4,'rgba(0,0,0,.75)');line([[S?.88:.94,.33],[S?-.94:-1.0,.33]],4,'rgba(0,0,0,.6)');
   for(const z of S?[-.24,-1.0]:[-.3,-1.12]){line([[z-.1,S?.8:1.0],[z+.08,S?.8:1.0]],9,'rgba(0,0,0,.5)');line([[z-.1,S?.808:1.008],[z+.08,S?.808:1.008]],5,'#fff')}
   // bumpers, lamps that wrap round the corners
   for(const s of[-1,1])line([[s*2.02,.74],[s*2.06,.3]],3,'rgba(0,0,0,.6)');poly(S?[[1.98,.70],[2.4,.62],[2.4,.52],[2.08,.56]]:[[2.0,.92],[2.4,.86],[2.4,.7],[2.1,.74]],'#dcebff');poly(S?[[-2.02,.88],[-2.4,.86],[-2.4,.68],[-2.06,.72]]:[[-2.1,1.1],[-2.4,1.1],[-2.4,.74],[-2.16,.78]],'#a01512');
   // sill and arches
   poly([[-2.5,.0],[2.5,.0],[2.5,.24],[-2.5,.24]],'#0b0c0d');for(const z of[-wb,wb]){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(px(z),py(wr),(wr+.095)*M,0,7);g.fill();g.fillStyle='#030303';g.beginPath();g.arc(px(z),py(wr),(wr+.065)*M,0,7);g.fill()}
   if(!S){poly([[-2.3,.24],[2.3,.24],[2.3,.34],[-2.3,.34]],'#17181a');line([[-1.7,tp+.09],[.3,tp+.09]],7,'#2a2d30')}
   // road dirt
   for(let i=0;i<700;i++){const z=R(-2.4,2.4),y=.2+Math.pow(rnd(),2.4)*.5;g.fillStyle=`rgba(58,48,38,${R(.02,.07)})`;g.beginPath();g.ellipse(px(z),py(y),R(3,34),R(2,6),0,0,7);g.fill()}g.restore();
   // top view: x across 2 m down the page
   g.save();g.translate(0,oy+H);const ty=x=>(x+1)*M,rect=(z0,z1,x,c,r=14)=>{g.fillStyle=c;g.beginPath();g.roundRect(px(z0),ty(-x),(z1-z0)*M,x*2*M,r);g.fill()},trap=(z0,x0,z1,x1,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(px(z0),ty(-x0));g.lineTo(px(z1),ty(-x1));g.lineTo(px(z1),ty(x1));g.lineTo(px(z0),ty(x0));g.fill()};
   g.fillStyle='#fff';g.fillRect(0,0,1024,410);const vg=(a,b)=>{const q=g.createLinearGradient(px(a),0,px(b),0);q.addColorStop(0,'#0a0d0f');q.addColorStop(.6,'#1a2226');q.addColorStop(1,'#2c363c');return q};
   trap(S?.40:.56,S?.60:.68,S?1.17:1.22,S?.73:.78,'#050607');trap(S?.45:.61,S?.56:.64,S?1.13:1.18,S?.68:.73,vg(1.13,.45));if(S){trap(-1.62,.68,-.86,.58,'#050607');trap(-1.57,.63,-.92,.54,vg(-1.57,-.9))}else{trap(-2.3,.68,-2.02,.64,'#050607')}
   rect(-.55,.1,.36,'rgba(0,0,0,.10)');g.strokeStyle='rgba(0,0,0,.7)';g.lineWidth=4;for(const s of[-1,1]){g.beginPath();g.moveTo(px(S?1.2:1.26),ty(s*.74));g.lineTo(px(2.12),ty(s*.62));g.stroke();g.strokeStyle='rgba(0,0,0,.22)';g.beginPath();g.moveTo(px(S?1.25:1.3),ty(s*.36));g.lineTo(px(2.1),ty(s*.28));g.stroke();g.strokeStyle='rgba(0,0,0,.7)'}g.beginPath();g.moveTo(px(2.14),ty(-.7));g.lineTo(px(2.14),ty(.7));g.stroke();if(S){g.beginPath();g.moveTo(px(-1.68),ty(-.74));g.lineTo(px(-1.68),ty(.74));g.stroke()}
   for(const s of[-.3,.25]){g.strokeStyle='#000';g.lineWidth=5;g.beginPath();g.moveTo(px(1.16),ty(s));g.lineTo(px(1.0),ty(s+.42));g.stroke()}g.restore();
   // front and back, 2 m wide, side by side
   for(const f of[0,1]){g.save();g.translate(f*512,oy+H+410);const X=x=>(x+1)*256,Y=y=>230-y*(230/ (S?1.5:1.9))*1;const q=g.createLinearGradient(0,0,0,230);q.addColorStop(0,'#fff');q.addColorStop(1,'#a8a8a8');g.fillStyle=q;g.fillRect(0,0,512,230);const rr=(x0,y0,x1,y1,c,r=8)=>{g.fillStyle=c;g.beginPath();g.roundRect(X(x0),Y(y1),X(x1)-X(x0),Y(y0)-Y(y1),r);g.fill()},u=S?0:.16;
    rr(-1,0,1,.24,'#0b0c0d',0);if(!f){rr(-.42,.5+u,.42,.72+u*1.2,'#0a0b0c');for(let k=0;k<5;k++)rr(-.40,.53+u+k*.04,.40,.545+u+k*.04,'#565c60',2);rr(-.62,.27,.62,.44,'#101214');for(const s of[-1,1]){const a=s<0?-1:.46,b=s<0?-.46:1;rr(a,.54+u,b,.70+u*1.2,'#0c0e10');rr(a+.05,.565+u,b-.05,.675+u*1.2,'#dcebff');rr(s*.78-.07,.3,s*.78+.07,.4,'#c4dcf4')}rr(-.17,.34,.17,.44,'#f2f2dc',3);g.fillStyle='#1a3a8a';g.font='700 20px sans-serif';g.textAlign='center';g.fillText('HB6 04X',X(0),Y(.362))}
    else{for(const s of[-1,1]){const a=s<0?-1:.5,b=s<0?-.5:1;rr(a,.68+u,b,.87+u*1.4,'#5a0a08');rr(a+.03,.70+u,b-.03,.79+u*1.2,'#c81a14');rr(a+.03,.80+u*1.2,b-.03,.85+u*1.3,'#d8d0c8')}rr(-.17,.60+u,.17,.72+u,'#f2f2dc',3);g.fillStyle='#1a3a8a';g.font='700 20px sans-serif';g.textAlign='center';g.fillText('KK9 13R',X(0),Y(.63+u));g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=4;g.beginPath();g.moveTo(X(-.98),Y(.52));g.lineTo(X(.98),Y(.52));g.stroke();if(!S){rr(-.72,1.2,.72,1.74,'#050607');rr(-.68,1.23,.68,1.7,'#161d21')}rr(-.7,.27,-.5,.33,'#222');}g.restore()}};
  D(0,'car');D(1024,'suv')''',1024,2048,[])
  # paint is whatever is grey and light: everything drawn in it keeps its own colour
  c=a[...,:3];mx,mn=c.max(2),c.min(2);paint=sm(.26,.40,mn)*sm(.30,.18,mx-mn);lampy=(np.abs(c[...,2]-c[...,0])>.06)&(mx>.7);paint=np.where(cv2.dilate(lampy.astype(np.uint8),np.ones((3,3)))>0,0,paint);seam=sm(.62,.0,mn)*0
  colour('car',c,np.clip(paint,0,1))
ART=dict(cars=cars,graffiti=graffiti,signs=signs,walls=walls,leaves=leaves,rooms=rooms,sky=sky)
