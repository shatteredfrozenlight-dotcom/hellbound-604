// Every instrument in the score and every noise the city makes, worked out from nothing when the game starts. It runs once in a
// background worker (see music.js), so playing a note later is only playing a short recording. Nothing here may refer to anything outside
// this function: it is turned into text and sent to the worker.
export function synth(){
 const PI2=Math.PI*2,{sin,cos,exp,min,max,floor,tanh,abs,sqrt}=Math,hz=m=>440*2**((m-69)/12);
 let seed=1;const R=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},W=()=>R()*2-1;
 const buf=(d,sr)=>new Float32Array(floor(d*sr));
 // ---- parts
 // a sawtooth without the harsh edge, adding into o. f may be a number or f(t)
 const saw=(o,sr,f,g,ph=R(),pw=0)=>{const fn=typeof f=='function',gn=typeof g=='function';let p=ph,F=fn?f(0):f,G=gn?g(0):g;for(let i=0;i<o.length;i++){if(!(i&31)){if(fn)F=f(i/sr);if(gn)G=g(i/sr)}const d=F/sr;p+=d;if(p>=1)p-=1;const bl=p=>p<d?(p=p/d,p+p-p*p-1):p>1-d?(p=(p-1)/d,p*p+p+p+1):0;let v=2*p-1-bl(p);if(pw){let q=p+pw;if(q>=1)q-=1;v-=2*q-1-bl(q)}o[i]+=v*G}return o};
 const tone=(o,sr,f,g,ph=0)=>{const fn=typeof f=='function',gn=typeof g=='function';let p=ph,F=fn?0:f,G=gn?0:g;for(let i=0;i<o.length;i++){if(!(i&15)){if(fn)F=f(i/sr);if(gn)G=g(i/sr)}p+=F/sr;o[i]+=sin(p*PI2)*G}return o};
 // a decaying partial, cheap: a turning vector that shrinks
 const ping=(o,sr,f,a,tau,at=0,ph=0)=>{if(f>sr*.46)return;const k=exp(-1/(tau*sr)),c=cos(PI2*f/sr)*k,s=sin(PI2*f/sr)*k,n0=floor(at*sr),n1=min(o.length,n0+floor(tau*sr*8));let x=cos(ph)*a,y=sin(ph)*a;for(let i=n0;i<n1;i++){const u=x*c-y*s;y=x*s+y*c;x=u;o[i]+=y}};
 const noise=(o,g)=>{const gn=typeof g=='function';let G=gn?g(0):g;for(let i=0;i<o.length;i++){if(gn&&!(i&15))G=g(i);o[i]+=W()*G}return o};
 // state-variable filter: low, band or high; cutoff a number or f(t)
 const flt=(x,sr,ty,f,q=.7)=>{const fn=typeof f=='function';let a=0,b=0,g=0,k=1/q,a1=0,a2=0,a3=0;const set=F=>{g=Math.tan(Math.PI*min(F,sr*.45)/sr);a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2};set(fn?f(0):f);for(let i=0;i<x.length;i++){if(fn&&!(i&31))set(f(i/sr));const v3=x[i]-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3;a=2*v1-a;b=2*v2-b;x[i]=ty==0?v2:ty==1?v1*k:x[i]-k*v1-v2}return x};
 const env=(x,sr,e)=>{for(let i=0;i<x.length;i++)x[i]*=e(i/sr);return x};
 const mix=(o,x,g=1,at=0)=>{const n=min(o.length-at,x.length);for(let i=0;i<n;i++)o[at+i]+=x[i]*g;return o};
 const drive=(x,k)=>{const t=tanh(k);for(let i=0;i<x.length;i++)x[i]=tanh(x[i]*k)/t;return x};
 const dec=(tau,att=.002)=>t=>min(1,t/att)*exp(-t/tau);
 const swell=(a,b,d)=>t=>{const u=min(1,t/a),v=min(1,max(0,(d-t)/b));return u*u*(3-2*u)*v*v*(3-2*v)};
 // a hall of ice and wet concrete: eight delays that feed each other, two ways out
 const hall=(L,Rr,sr,{t60=2.8,wet=.4,dry=1,damp=.35,pre=.018,size=1,lo=140}={})=>{const n=L.length,T=[.0297,.0371,.0411,.0437,.0533,.0617,.0683,.0797].map(t=>floor(t*size*sr)|1),D=T.map(t=>new Float32Array(t)),I=new Int32Array(8),G=T.map(t=>10**(-3*t/sr/t60)),S=new Float32Array(8),Y=new Float32Array(8),P=floor(pre*sr),oL=new Float32Array(n),oR=new Float32Array(n),h=1-exp(-PI2*lo/sr);let hl=0,hr=0;
  for(let i=0;i<n;i++){const a=i>=P?L[i-P]:0,b=i>=P?Rr[i-P]:0;let s=0;for(let k=0;k<8;k++){const y=D[k][I[k]];S[k]+=(y-S[k])*(1-damp);Y[k]=S[k]*G[k];s+=Y[k]}s*=.25;for(let k=0;k<8;k++){D[k][I[k]]=Y[k]-s+(k&1?b:a)*.5;if(++I[k]>=T[k])I[k]=0}
   let l=Y[0]-Y[2]+Y[4]-Y[6]+Y[1]*.4,r=Y[1]-Y[3]+Y[5]-Y[7]+Y[0]*.4;hl+=(l-hl)*h;hr+=(r-hr)*h;oL[i]=L[i]*dry+(l-hl)*wet;oR[i]=Rr[i]*dry+(r-hr)*wet}return[oL,oR]};
 // level the finished sound and take the clicks off both ends
 const done=(ch,sr,peak=.8,fi=.001,fo=.05)=>{let m=1e-9;for(const c of ch)for(let i=0;i<c.length;i++)m=max(m,abs(c[i]));const n=ch[0].length,a=floor(fi*sr),b=floor(fo*sr);for(const c of ch){for(let i=0;i<n;i++)c[i]*=peak/m;for(let i=0;i<a;i++)c[i]*=i/a;for(let i=0;i<b;i++)c[n-1-i]*=i/b}return{sr,ch}};
 const loop=(ch,sr,d,x,peak)=>{const n=floor(d*sr),k=floor(x*sr);let m=1e-9;const o=ch.map(c=>{const q=c.slice(0,n);for(let i=0;i<k;i++){const u=i/k;q[i]=c[i]*sqrt(u)+c[n+i]*sqrt(1-u)}for(let i=0;i<n;i++)m=max(m,abs(q[i]));return q});for(const c of o)for(let i=0;i<n;i++)c[i]*=peak/m;return{sr,ch:o,loop:1}};
 // ---- instruments that hold a note
 // a piano left out in the frost: struck strings, slightly stiff, with a rim of glass
 const ice=m=>{const sr=24e3,d=m>70?3.4:4.2,f=hz(m),mk=e=>{const o=buf(d,sr);for(let k=1;k<13;k++){const F=f*k*sqrt(1+.00045*k*k),a=k**-1.12*(k==7?.4:1)*exp(-F/6500);ping(o,sr,F*(1+e*.0006),a,2.6/k**.75*(262/f)**.35,0,k);ping(o,sr,F*(1-e*.0009),a*.6,1.7/k**.75*(262/f)**.35,0,k*2)}ping(o,sr,f*5.43,.09,.6);ping(o,sr,f*8.9,.05,.3,.004);const h=flt(noise(buf(.05,sr),.5),sr,1,f*3+500,1);env(h,sr,dec(.008));mix(o,h,.25);return flt(o,sr,0,5600,.6)};
  const[l,r]=[mk(1),mk(-1)];for(let i=0;i<l.length;i++){const a=l[i],b=r[i];l[i]=a*.8+b*.35;r[i]=b*.8+a*.35}return done(hall(l,r,sr,{t60:4.2,wet:.62,damp:.28,size:1.25}),sr,.8,.0008,.9)};
 // one player, bowing with a bad hand: thin, breathy, never quite steady
 const bow=m=>{const sr=24e3,d=3.9,f=hz(m),vb=t=>f*2**((min(1,max(0,t-.5)/1.1)*.24*sin(PI2*5.1*t+.6*sin(t*2.1))+.06*sin(t*3.7)-.28*exp(-t*9))/12),o=buf(d,sr);saw(o,sr,vb,.5,0);saw(o,sr,t=>vb(t)*1.002,.18,.4);const n=flt(noise(buf(d,sr),.5),sr,1,f*4,1.2);env(n,sr,t=>.55*exp(-t*3)+.16);mix(o,n,.5);
  flt(o,sr,0,t=>700+f*2.4+500*min(1,t/.8),.7);const b1=flt(o.slice(),sr,1,295,2.2),b2=flt(o.slice(),sr,1,520,2.6),b3=flt(o.slice(),sr,1,1180,3);for(let i=0;i<o.length;i++)o[i]=o[i]*.45+b1[i]*.5+b2[i]*.5+b3[i]*.45;
  env(o,sr,t=>{const s=swell(.32,1.3,3.1)(t);return s*(.82+.10*sin(t*7.3+sin(t*3.1)*2)+.08*sin(t*1.9))});return done(hall(o,o.slice(),sr,{t60:3.6,wet:.6,dry:.75,damp:.4,pre:.03,size:1.2}),sr,.8,.01,.5)};
 const uni=(o1,o2,sr,f,n,det,g)=>{for(let i=0;i<n;i++){const u=n>1?i/(n-1)*2-1:0,x=buf(o1.length/sr,sr);saw(x,sr,f*2**(u*det/1200),g/n);mix(o1,x,.5-u*.42);mix(o2,x,.5+u*.42)}};
 // cold strings, a long way off
 const pad=m=>{const sr=22050,d=7.2,f=hz(m),l=buf(d,sr),r=buf(d,sr);uni(l,r,sr,f,5,11,1.2);uni(l,r,sr,f*2,3,14,.28);for(const o of[l,r]){const a=flt(noise(buf(d,sr),.7),sr,1,f*4,5);mix(o,a,.10);flt(o,sr,0,t=>360+f*1.5+650*sin(min(1,t/d)*Math.PI),.6);env(o,sr,swell(1.9,2.9,6.6))}return done(hall(l,r,sr,{t60:4.5,wet:.5,dry:.7,damp:.5,size:1.4}),sr,.8,.01,.6)};
 // the bear's own voice: a choir that opens from oo to ah
 const choir=m=>{const sr=22050,d=4.4,f=hz(m),l=buf(d,sr),r=buf(d,sr);for(let i=0;i<7;i++){const x=buf(d,sr),dt=(i-3)*4.5+W()*3,p=R()*6,v=4.6+R()*1.2;saw(x,sr,t=>f*2**((dt+13*min(1,t)*sin(PI2*v*t+p)-40*exp(-t*14))/1200),.2);mix(l,x,.5-(i-3)*.13);mix(r,x,.5+(i-3)*.13)}
  const F=[[360,680,1],[750,1120,.8],[2400,2650,.32],[3300,3500,.16]];const out=[l,r].map(o=>{mix(o,flt(noise(buf(d,sr),.1),sr,2,1500),1);const y=buf(d,sr);for(const[a,b,g]of F)mix(y,flt(o.slice(),sr,1,t=>a+(b-a)*min(1,t/.7),6),g);mix(y,flt(o.slice(),sr,0,f*1.6),.5);return env(y,sr,swell(.16,1.4,3.5))});return done(hall(out[0],out[1],sr,{t60:3.4,wet:.5,damp:.3,size:1.3}),sr,.8,.004,.5)};
 // nails down a frozen window
 const scr=()=>{const sr=32e3,d=5.4,l=buf(d,sr),r=buf(d,sr);[83,84,89,90].forEach((m,i)=>{for(const[o,e]of[[l,1],[r,-1]]){const x=buf(d,sr);saw(x,sr,t=>hz(m)*(1+.004*e*sin(t*(2.1+i*.7)))*(1+.012*t/d*(i-1.5)),.25);env(x,sr,t=>.55+.45*sin(PI2*(9.5+i*1.3)*t+i*2+e));mix(o,x,.5)}});for(const o of[l,r]){flt(o,sr,1,t=>1500+900*t/d,1.1);env(o,sr,t=>(t/4.6)**2*(t>4.6?exp(-(t-4.6)*9):1))}return done(hall(l,r,sr,{t60:2.6,wet:.7,dry:.5,damp:.2}),sr,.8,.01,.3)};
 // low brass with its teeth showing
 const brs=(m,d=1.7)=>{const sr=24e3,f=hz(m),l=buf(d,sr),r=buf(d,sr);uni(l,r,sr,f,4,9,1);uni(l,r,sr,f*1.003,2,4,.5);for(const o of[l,r]){tone(o,sr,f,.08);flt(o,sr,0,t=>f*2.4+3400*exp(-t*2.6)*min(1,t/.045)+500,1.2);env(o,sr,t=>min(1,t/.03)*(t<d-.75?.75+.25*exp(-t*5):.75*exp(-(t-d+.75)*7)));drive(o,1.8);flt(o,sr,2,60)}return done(hall(l,r,sr,{t60:1.9,wet:.32,damp:.45}),sr,.8,.002,.12)};
 const bass=m=>{const sr=24e3,d=1.3,f=hz(m),o=buf(d,sr);saw(o,sr,f,.6,.1);saw(o,sr,f*1.006,.4,.6);saw(o,sr,f*2.003,.22,.3,.5);flt(o,sr,0,t=>420+3400*exp(-t*13)+1100*exp(-t*3),1.4);drive(o,2.8);tone(o,sr,f,.10);tone(o,sr,f*2,.16);flt(o,sr,2,58);env(o,sr,t=>min(1,t/.003)*exp(-t*1.7));return done([o],sr,.8,.001,.15)};
 const bell=m=>{const sr=32e3,d=2.6,f=hz(m),mk=e=>{const o=buf(d,sr);[[1,1,1.5],[2.005,.35,.9],[2.76,.42,.7],[5.4,.2,.32],[8.9,.09,.14]].forEach(([k,a,t],i)=>ping(o,sr,f*k*(1+e*.0008*i),a,t*(700/f)**.3,0,i));return o};return done(hall(mk(1),mk(-1),sr,{t60:3,wet:.45,damp:.15}),sr,.8,.0006,.6)};
 // ---- for one boss each
 // disco strings, and a clavinet with somewhere to be
 const dstr=m=>{const sr=28e3,d=1.5,f=hz(m),l=buf(d,sr),r=buf(d,sr);uni(l,r,sr,f,4,13,1);uni(l,r,sr,f*2,4,15,.8);for(const o of[l,r]){flt(o,sr,2,420);flt(o,sr,0,t=>1400+3600*exp(-t*3),.7);env(o,sr,t=>min(1,t/.028)*(t<.75?1:exp(-(t-.75)*8)))}return done(hall(l,r,sr,{t60:1.5,wet:.3,damp:.3}),sr,.8,.002,.15)};
 const clav=m=>{const sr=28e3,d=.5,o=buf(d,sr),f=hz(m);saw(o,sr,f,.7,.2,.18);saw(o,sr,f*2,.2,.5,.3);flt(o,sr,1,t=>900+2600*exp(-t*13),1.6);drive(o,2);flt(o,sr,2,160);env(o,sr,dec(.15));return done([o],sr,.8,.001,.05)};
 // the organ in a mall that never closed, on a tired tape
 const org=m=>{const sr=22050,d=1.8,f=hz(m),mk=e=>{const o=buf(d,sr),w=t=>1+.0045*sin(PI2*6.1*t+e)+.004*sin(PI2*.8*t);[[.5,.35],[1,1],[2,.55],[3,.32],[4,.22],[6,.12]].forEach(([k,a],i)=>tone(o,sr,t=>f*k*w(t),a,i*.17));mix(o,env(flt(noise(buf(d,sr),.4),sr,2,2500),sr,dec(.006)),.5);return env(drive(o,.8),sr,t=>min(1,t/.006)*(.8+.2*sin(PI2*6.1*t+e))*(t<1.1?1:exp(-(t-1.1)*7)))};return done(hall(mk(0),mk(1.8),sr,{t60:2.2,wet:.35,damp:.4,size:1.5}),sr,.8,.001,.15)};
 // a steel string on a used truck: plucked, pulled up to the note, and left buzzing
 const twang=m=>{const sr=28e3,d=2.2,f=hz(m),o=buf(d,sr),N=ceil2(sr/f*1.3),D=new Float32Array(N);let w=0,lp=0;const n0=floor(sr/f);for(let i=0;i<o.length;i++){const t=i/sr,F=f*2**(-(1.9*exp(-t*13))/12)*(1+.006*min(1,max(0,t-.35)*3)*sin(PI2*5.6*t)),L=sr/F-.5,x=i<n0?W()*(1-i/n0*.3):0,rp=w-L+N*4,a=floor(rp),u=rp-a,y=D[a%N]*(1-u)+D[(a+1)%N]*u;lp+=(y-lp)*.72;const v=x+lp*.9965;D[w]=v;w=(w+1)%N;o[i]=v}flt(o,sr,2,90);const b=flt(o.slice(),sr,1,850,1.4);mix(o,b,.9);drive(done([o],sr,1).ch[0],3.2);flt(o,sr,0,3400,.8);env(o,sr,t=>exp(-t*1.1));return done(hall(o,o.slice(),sr,{t60:1.3,wet:.25,damp:.3}),sr,.8,.0008,.3)};function ceil2(v){return floor(v)+4}
 const tuba=m=>{const sr=22050,d=.62,f=hz(m),o=buf(d,sr);saw(o,sr,f,1,.2);tone(o,sr,f,.3);tone(o,sr,f*2,.3);flt(o,sr,0,t=>420+1900*min(1,t/.02)*exp(-t*9),.9);drive(o,1.5);flt(o,sr,2,45);env(o,sr,t=>min(1,t/.016)*(t<.26?1:exp(-(t-.26)*14)));return done(hall(o,o.slice(),sr,{t60:1.1,wet:.22,damp:.5}),sr,.8,.001,.06)};
 // ---- things that are hit
 const one=(d,sr,f,t60,wet,peak=.85)=>{const o=buf(d,sr);f(o,sr);return wet?done(hall(o,o.slice(),sr,{t60,wet,damp:.4,pre:.008}),sr,peak,.0005,.12):done([o],sr,peak,.0005,.04)};
 const bpn=(o,sr,f,q,a,tau,at=0,att=.001,ty=1)=>mix(o,env(flt(noise(buf(min(tau*7,o.length/sr),sr),1),sr,ty,f,q),sr,dec(tau,att)),ty==1&&f<3000?a*sqrt(sr*q/f)*.45:a,floor(at*sr));
 const drum=(o,sr,f0,f1,k,tau,a)=>{const x=buf(o.length/sr,sr);tone(x,sr,t=>f1+(f0-f1)*exp(-t*k),1);env(x,sr,dec(tau,.0015));mix(o,x,a)};
 const metal=(o,sr,fs,a,tau,at=0)=>fs.forEach((f,i)=>ping(o,sr,f,a/(1+i*.35),tau/(1+i*.3),at,i*1.7));
 const M={
  taiko:()=>one(2,24e3,(o,s)=>{drum(o,s,150,68,24,.22,.8);drum(o,s,270,150,30,.13,.75);bpn(o,s,360,.8,1.2,.08);bpn(o,s,800,.9,1.1,.05);bpn(o,s,2100,.7,1,.02);drive(o,1.8);flt(o,s,2,75)},1.7,.4),
  tom:()=>one(1.1,24e3,(o,s)=>{drum(o,s,230,122,26,.14,.8);drum(o,s,400,245,30,.09,.7);bpn(o,s,950,.7,1.2,.035);bpn(o,s,500,1,1.1,.06);drive(o,1.6)},1.1,.32),
  // the snare is a sheet of ice giving way
  crack:()=>one(1.1,32e3,(o,s)=>{drum(o,s,260,175,40,.075,.8);bpn(o,s,1900,.5,1.2,.055);bpn(o,s,6200,.6,.8,.09,.002);for(let i=0;i<9;i++)ping(o,s,2300+R()*5200,.10,.03+R()*.09,R()*.05,R()*6);drive(o,1.6)},.8,.4),
  tick:()=>one(.09,44100,(o,s)=>{bpn(o,s,8800,.8,1,.012,0,.0004);metal(o,s,[6120,8230,10350],.12,.02)}),
  shard:()=>one(.5,44100,(o,s)=>{bpn(o,s,9500,.7,1,.07,0,.001,2);metal(o,s,[5230,7410,9870,12100],.16,.12)}),
  crash:()=>one(3,32e3,(o,s)=>{for(let i=0;i<46;i++)ping(o,s,900+R()*R()*11e3,.05,.25+R()*1.1,0,R()*6);bpn(o,s,5200,.4,.8,.5,0,.003,2);bpn(o,s,1400,.5,.7,.12)},2.2,.35),
  anvil:()=>one(1.5,32e3,(o,s)=>{metal(o,s,[411,823,1277,1730,2611,3490,5120,7010],.5,.42);bpn(o,s,3200,.6,.9,.02);drum(o,s,170,85,30,.1,.7);drive(o,1.8)},1.8,.4),
  heart:()=>one(.42,16e3,(o,s)=>{drum(o,s,92,47,22,.085,1);drum(o,s,230,165,30,.06,.7);bpn(o,s,330,.8,.5,.035);drive(o,2)}),
  kick:()=>one(.45,28e3,(o,s)=>{drum(o,s,230,58,34,.11,1);bpn(o,s,2500,.6,1.4,.009);bpn(o,s,420,.8,1.3,.035);drive(o,2);flt(o,s,2,62)}),
  clap:()=>one(.55,32e3,(o,s)=>{for(const t of[0,.011,.023])bpn(o,s,1500,1.1,.8,.007,t);bpn(o,s,1450,.9,1,.07,.03)},.7,.3),
  hatO:()=>one(.32,44100,(o,s)=>{bpn(o,s,8200,.6,1,.09,0,.002,2);metal(o,s,[4130,6270,8420,11300],.12,.08)}),
  snr:()=>one(.34,32e3,(o,s)=>{drum(o,s,320,210,40,.045,.7);bpn(o,s,3600,.4,1.1,.055);bpn(o,s,7800,.6,.5,.04)},.5,.18),
  stomp:()=>one(.7,24e3,(o,s)=>{drum(o,s,150,74,24,.09,.8);bpn(o,s,420,.7,1.5,.06);bpn(o,s,1500,.7,1.1,.03,.018);drive(o,1.6);flt(o,s,2,75)},.7,.25),
  ding:()=>one(1.6,28e3,(o,s)=>{for(const[f,t]of[[784,0],[622,.42]]){ping(o,s,f,.6,.45,t);ping(o,s,f*2.01,.2,.3,t);ping(o,s,f*3.98,.08,.12,t)}},2.6,.6),
  // a breath drawn in before the blow: 1.667 s, ends dead on the bar
  rise:()=>{const sr=32e3,d=1.6667,l=buf(d,sr),r=buf(d,sr);for(const[o,e]of[[l,0],[r,1]]){noise(o,.5);flt(o,sr,1,t=>300*2**(t/d*4.2),1.4);const x=buf(d,sr);saw(x,sr,t=>hz(40)*2**(t/d+e*.006),.35);flt(x,sr,0,t=>200+1800*(t/d)**2);mix(o,x,1);env(o,sr,t=>(t/d)**2.4)}return done([l,r],sr,.8,.01,.012)},
  boom:()=>one(3.6,22050,(o,s)=>{drum(o,s,120,44,5,.7,.7);drum(o,s,340,124,7,.6,.6);bpn(o,s,280,.6,1.4,.45);bpn(o,s,1100,.5,1.3,.16);drive(o,1.8);flt(o,s,2,50)},3,.4),
  // ---- the city
  wind:()=>{const sr=16e3,d=13,x=2,n=d+x,o=[0,1].map(e=>{const a=flt(noise(buf(n,sr),.6),sr,1,t=>330+170*sin(PI2*t/d*2+e*1.1)+90*sin(PI2*t/d*5+e*2),1.1),b=flt(noise(buf(n,sr),.6),sr,1,t=>880+260*sin(PI2*t/d*3+e),7),lo=flt(noise(buf(n,sr),.9),sr,0,115,.8),g=t=>.55+.27*sin(PI2*t/d+e*.5)+.18*sin(PI2*t/d*3+1);env(a,sr,g);env(b,sr,t=>.24*max(0,sin(PI2*t/d*2-.6))**2);mix(a,b);mix(a,lo,.9);
    // power lines and dead signs: a hum with no lights to go with it
    tone(a,sr,120,.010);tone(a,sr,240,.007);return a});return loop(o,sr,d,x,.7)},
  rain:()=>{const sr=28e3,d=7,x=.8,n=d+x,o=[0,1].map(()=>{const a=flt(noise(buf(n,sr),.35),sr,1,2300,.35),b=flt(noise(buf(n,sr),.3),sr,2,6200),lo=flt(noise(buf(n,sr),.4),sr,1,420,.5);mix(a,b,.55);mix(a,lo,.6);for(let i=0;i<n*85;i++)ping(a,sr,900+R()*R()*6500,.04+.22*R()**4,.002+R()*.007,R()*n,R()*6);return a});return loop(o,sr,d,x,.6)},
  siren:()=>{const sr=16e3,d=9,o=buf(d,sr),f=t=>t<5.2?640+470*(.5-.5*cos(PI2*t/3.4)):700+330*(((t-5.2)*3.1)%1<.5?1:.2);saw(o,sr,f,.5,0,.5);flt(o,sr,1,950,.9);env(o,sr,swell(2.6,3.2,8.2));return done(hall(o,o.slice(),sr,{t60:4.2,wet:.9,dry:.22,damp:.6,pre:.07,size:1.7}),sr,.7,.02,.4)},
  train:()=>{const sr=16e3,d=8,o=buf(d,sr),sp=t=>t<3?.35+.65*(t/3)**.7:t<5?1:1-.5*((t-5)/3)**1.3;for(const[k,g]of[[1,.4],[2,.28],[3.01,.18],[5,.10]])tone(o,sr,t=>150*k*(.55+sp(t)*.9)*(1+.004*sin(t*31)),g);const n=flt(noise(buf(d,sr),1),sr,1,t=>240+420*sp(t),.8);mix(o,n,.8);for(let t=.3;t<d;t+=.62/(.5+sp(t)))for(const e of[0,.09])mix(o,env(flt(noise(buf(.08,sr),1),sr,1,700,1.2),sr,dec(.014)),.35,floor(min(d-.1,t+e)*sr));env(o,sr,swell(2.8,3,7.7));return done(hall(o,o.slice(),sr,{t60:2.4,wet:.5,dry:.6,damp:.55,size:1.5}),sr,.7,.02,.4)},
  // someone, streets away, who does not know they are dead
  moan:i=>{const sr=16e3,d=4.2,o=buf(d,sr),f0=[96,128,82][i],a=[2.1,1.5,2.7][i];saw(o,sr,t=>f0*2**((2.5*sin(min(1,t/a)*Math.PI)-3*max(0,t-a*.7))/12)*(1+.02*sin(t*37)+.03*sin(t*4.3)),.6);noise(o,.10);const x=flt(o.slice(),sr,1,t=>430+230*sin(min(1,t/a)*Math.PI),4),y=flt(o.slice(),sr,1,t=>950+120*sin(t*2),5);for(let j=0;j<o.length;j++)o[j]=x[j]+y[j]*.4;env(o,sr,swell(.4,1.1,a+.7));return done(hall(o,o.slice(),sr,{t60:3.4,wet:.95,dry:.25,damp:.6,pre:.06,size:1.6}),sr,.7,.01,.4)},
  caw:i=>{const sr=24e3,d=2.6,o=buf(d,sr),n=[3,2][i];for(let k=0;k<n;k++){const L=.30-.03*k,x=buf(L,sr),f=t=>(560-30*k-i*60)*(1+.13*sin(min(1,t/L)*Math.PI)-.12*t/L);saw(x,sr,f,t=>.6*(.62+.38*sin(PI2*74*t)));noise(x,.22);const a=flt(x.slice(),sr,1,1350,2.2),b=flt(x.slice(),sr,1,2500,3);for(let j=0;j<x.length;j++)x[j]=a[j]+b[j]*.6;env(x,sr,swell(.03,.12,L));mix(o,x,1-.13*k,floor((.05+k*(.44+i*.07))*sr))}return done(hall(o,o.slice(),sr,{t60:1.8,wet:.5,dry:.6,damp:.4,pre:.05,size:1.5}),sr,.7,.002,.3)},
  horn:()=>{const sr=16e3,d=8,o=buf(d,sr);for(const[f,g]of[[82.4,.6],[82.9,.3],[123.5,.5],[164.8,.2]])saw(o,sr,t=>f*(1-.03*exp(-t*5)),g);noise(o,.08);flt(o,sr,0,620,1);env(o,sr,t=>swell(.22,.5,2.6)(t)+.6*swell(.2,.5,1.2)(max(0,t-3.3)));return done(hall(o,o.slice(),sr,{t60:5,wet:.9,dry:.3,damp:.55,pre:.09,size:1.9}),sr,.7,.01,.5)}};
 // name, or name:note. Each name always comes out the same
 const HOLD={ice,bow,pad,choir,brs,bass,bell,dstr,clav,org,twang,tuba,scr};
 return key=>{seed=604;for(const c of key)seed=Math.imul(seed^c.charCodeAt(0),16777619);const[n,m]=key.split(':');return HOLD[n]?HOLD[n](+m):M[n](+m||0)};
}
