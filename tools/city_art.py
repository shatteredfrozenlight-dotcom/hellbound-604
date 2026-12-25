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
# ---------------------------------------------------------------- graffiti: eight pieces, two across, sprayed with a wobble and drips
def graffiti():
  a=canvas(r'''
  const T=[['HB604','chango',['#ff5a2a','#ffd23c'],'#1b1030','#7a1fd0'],['VANDAL','titan-one',['#38d0ff','#1a4fe0'],'#0a0d20','#e8f4ff'],['EASTSIDE','bangers',['#a4ff3a','#1f9a3a'],'#0c1408','#ffe23c'],['GRIM','rubik-wet-paint',['#ff3a5a','#8a0f2a'],'#140408','#ffb0c0'],['REKT','chango',['#ff7ad0','#b02a90'],'#1a0820','#6af0ff'],['no hope','sedgwick-ave-display',['#e8e8e8','#b8c0c8'],'#00000000','#000'],['SKZ','titan-one',['#ffffff','#a8b4c0'],'#0c0c10','#ff4a2a'],['they walk','sedgwick-ave-display',['#e0242a','#a81018'],'#00000000','#000']];
  const W=1024,H=512;T.forEach(([t,f,c,o,s3],i)=>{const x=i%2*W,y=(i>>1)*H;g.save();g.beginPath();g.rect(x+4,y+4,W-8,H-8);g.clip();g.translate(x+W/2,y+H/2);const tag=o=='#00000000';
   // under-tags
   g.lineCap='round';for(let k=0;k<(tag?1:5);k++){g.globalAlpha=R(.35,.7);g.fillStyle=pick(['#1a1a1e','#c8ccd0','#2a5ab0','#b02a2a']);g.font=`400 ${R(60,120)}px sedgwick-ave-display`;g.save();g.translate(R(-420,240),R(-150,190));g.rotate(R(-.25,.2));g.fillText(pick(['ZEK','crow','604','mox','LOST','ghoul','ACE','RUN','hx']),0,0);g.restore()}g.globalAlpha=1;
   let k=tag?260:330;g.font=`400 ${k}px "${f}"`;k*=Math.min(1.5,(tag?760:830)/g.measureText(t).width);k=Math.min(k,tag?300:370);g.font=`400 ${k}px "${f}"`;g.textAlign='left';g.textBaseline='middle';let w=g.measureText(t).width,X=-w/2;const L=[...t].map(ch=>{const q=g.measureText(ch).width,r={ch,x:X+q/2,y:R(-16,16)*(tag?.4:1),a:R(-.09,.09)*(tag?.3:1),s:R(.94,1.1)};X+=q*.985;return r});g.textAlign='center';g.lineJoin='round';
   const each=fn=>L.forEach(l=>{g.save();g.translate(l.x,l.y);g.rotate(l.a);g.scale(l.s,l.s);fn(l);g.restore()});
   if(!tag){ // halo cloud, 3-D block, outline, fade, shine
    g.shadowColor=s3;g.shadowBlur=26;each(l=>{g.lineWidth=62;g.strokeStyle=s3;g.globalAlpha=.8;g.strokeText(l.ch,0,0)});g.shadowBlur=0;g.globalAlpha=1;for(let d=26;d>0;d-=2)each(l=>{g.lineWidth=24;g.strokeStyle=d>20?o:o;g.strokeText(l.ch,d*.8,d)});
    each(l=>{g.lineWidth=26;g.strokeStyle=o;g.strokeText(l.ch,0,0)});each(l=>{const q=g.createLinearGradient(0,-k*.4,0,k*.4);q.addColorStop(0,c[0]);q.addColorStop(1,c[1]);g.fillStyle=q;g.fillText(l.ch,0,0);g.save();g.globalAlpha=.28;g.globalCompositeOperation='source-atop';g.restore()});
    each(l=>{g.lineWidth=5;g.strokeStyle='rgba(255,255,255,.85)';g.setLineDash([k*.16,k*.9]);g.lineDashOffset=R(0,200);g.strokeText(l.ch,-5,-6);g.setLineDash([])});for(let q=0;q<10;q++){g.fillStyle='rgba(255,255,255,.75)';const u=R(-w/2,w/2),v=R(-k*.3,k*.3),r=R(3,9);g.beginPath();g.arc(u,v,r,0,7);g.fill()}
   }else{g.shadowColor=c[0];g.shadowBlur=9;each(l=>{g.fillStyle=c[0];g.fillText(l.ch,0,0);g.lineWidth=k*.035;g.strokeStyle=c[0];g.strokeText(l.ch,0,0)});g.shadowBlur=0;g.lineWidth=k*.05;g.strokeStyle=c[0];g.beginPath();g.moveTo(-w*.5,k*.42);g.quadraticCurveTo(0,k*.3,w*.55,k*.46);g.stroke()}
   for(let q=0;q<(tag?16:11);q++){const u=R(-w/2,w/2),v=R(k*.1,k*.34),l=R(30,150);g.strokeStyle=tag?c[0]:pick([o,c[1],s3]);g.lineWidth=R(3,7);g.beginPath();g.moveTo(u,v);g.lineTo(u,v+l);g.stroke();g.beginPath();g.arc(u,v+l,g.lineWidth*.75,0,7);g.fillStyle=g.strokeStyle;g.fill()}
   // overspray
   for(let q=0;q<500;q++){g.globalAlpha=R(.1,.5);g.fillStyle=pick([c[0],s3]);const A=R(0,7),r=R(.5,1)*(w*.55);g.beginPath();g.arc(Math.cos(A)*r,Math.sin(A)*r*.42,R(.6,2.4),0,7);g.fill()}g.restore()})''',2048,2048,[('chango',400),('titan-one',400),('bangers',400),('rubik-wet-paint',400),('sedgwick-ave-display',400)])
  a=cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA);n=fbm(50,oct=4,seed=700);al=a[...,3]*(.62+.55*n)*.95;c=np.clip(bleed(a),0,1);colour('graf',c,np.clip(al,0,1))
# ---------------------------------------------------------------- shop signs: sixteen, two across, 5 m by .62 m each
def signs():
  a=canvas(r'''
  const T=[['SUNRISE GROCERY','oswald','#f4efe0','#1d5a3a'],['Lucky Star Café','lobster','#ffe9b0','#7a1f1a'],['PHO 88','anton','#ffffff','#c8261e','河粉'],['VINYL & VICE','righteous','#ff8a3a','#1a1a22'],['RAMEN YA','bungee','#fff3d8','#141416'],['Barber','pacifico','#ffffff','#16365e'],['PAWN · LOANS · GOLD','anton','#ffd23c','#101010'],['GREEN LEAF DISPENSARY','righteous','#c8ffb0','#12301c'],['HASTINGS LAUNDROMAT','oswald','#dff2ff','#1f5a80'],['TATTOO','monoton','#ff4a6a','#0e0c10'],['99¢ PIZZA','titan-one','#ffe23c','#b8201a'],['Rainy City Books','special-elite','#f0e6d0','#3a2a1e'],['CHEQUES CASHED','anton','#111','#f0c21e'],['SUSHI GARDEN','bungee','#ffffff','#8a1226','壽司'],['BUBBLE TEA','titan-one','#7a2e8f','#f8e2f4','珍珠奶茶'],['ELECTRONICS REPAIR','oswald','#8adfff','#0c1c2c']];
  const W=1024,H=128;g.fillStyle='#000';g.fillRect(0,0,2048,1024);T.forEach(([t,f,c,b,z],i)=>{const x=i%2*W,y=(i>>1)*H;g.save();g.translate(x,y);g.fillStyle=b;g.fillRect(0,0,W,H);const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(255,255,255,.16)');q.addColorStop(.5,'rgba(255,255,255,0)');q.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=q;g.fillRect(0,0,W,H);g.strokeStyle=c;g.globalAlpha=.55;g.lineWidth=4;g.strokeRect(9,9,W-18,H-18);g.globalAlpha=1;let k=f=='monoton'?92:f=='lobster'||f=='pacifico'?80:82;g.font=`400 ${k}px "${f}",zh`;const m=g.measureText(t).width+(z?z.length*76+30:0);if(m>W*.88)k*=W*.88/m;g.font=`400 ${k}px "${f}",zh`;g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';const w=g.measureText(t).width;const o=z?(z.length*k*.92+24)/2:0;g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=5;g.shadowOffsetY=4;g.fillText(t,W/2-o,H/2+(f=='anton'?4:2));if(z){g.font=`${k*.9}px zh`;g.textAlign='left';g.fillText(z,W/2-o+w/2+24,H/2+2)}g.restore();
   g.save();g.beginPath();g.rect(x,y,W,H);g.clip();for(let j=0;j<16;j++){const X=x+R(0,W),l=R(20,110),r=g.createLinearGradient(0,y,0,y+l);r.addColorStop(0,`rgba(20,14,8,${R(.1,.45)})`);r.addColorStop(1,'rgba(20,14,8,0)');g.fillStyle=r;g.fillRect(X,y,R(3,22),l)}g.restore()})''',2048,1024,[(f,400) for f in('oswald','lobster','anton','righteous','bungee','pacifico','monoton','titan-one','special-elite')])
  colour('sign',a[...,:3])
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
  colour('shopIn',atlas(*rooms_shop(),512,256,2,3.2,420,.55));colour('homeIn',atlas(*rooms_home(),256,256,4,2.6,300,.5))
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
ART=dict(cars=cars,graffiti=graffiti,signs=signs,leaves=leaves,rooms=rooms,sky=sky)
