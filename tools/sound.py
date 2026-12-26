#!/usr/bin/env python3
"""Records every sound and boss line into src/sfx.json and src/voice.json (Opus).

  python3 tools/sound.py sfx|voice|intro|all    needs ffmpeg, numpy scipy soundfile pyworld kokoro-onnx,
  KK=<folder with kokoro-v1.0.onnx and voices-v1.0.bin>, from github.com/thewh1teagle/kokoro-onnx (Apache 2.0)
Nothing here is a recording: guns, steps and blades are built from layers of shaped noise with a street echo; the dead are a
synthetic voice pushed down into a bigger, rougher throat. Each boss is a personality, not an accent.
"""
import base64,json,os,subprocess,sys
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));SR=48000;rng=np.random.default_rng(604)
T=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo=None,hi=None,o=2):
 if lo and hi:return sosfilt(butter(o,[lo/(SR/2),min(hi/(SR/2),.98)],'band',output='sos'),x)
 return sosfilt(butter(o,(lo or hi)/(SR/2),'high' if lo else 'low',output='sos'),x)
N=lambda d:rng.standard_normal(int(d*SR))
def dec(d,tau,att=.0004):t=T(d);return np.exp(-t/tau)*np.clip(t/att,0,1)
def put(a,b,at=0,g=1):
 i=int(at*SR);n=max(len(a),i+len(b));o=np.zeros(n);o[:len(a)]=a;o[i:i+len(b)]+=b*g;return o
def sweep(d,f0,f1,k=6):t=T(d);f=f1+(f0-f1)*np.exp(-t*k);return np.sin(2*np.pi*np.cumsum(f)/SR)
sat=lambda x,k:np.tanh(x*k)/np.tanh(k)
nrm=lambda x,p=.9:x/np.abs(x).max()*p
def fade(x,a=.001,b=.03):
 x=x.copy();i,j=int(a*SR),int(b*SR);x[:i]*=np.linspace(0,1,i);x[-j:]*=np.linspace(1,0,j)**2;return x
def street(d=1.1,seed=1,bright=3200):
 # brick on both sides: a few hard slaps, then a tail that gets duller as it goes
 r=np.random.default_rng(seed);n=int(d*SR);o=np.zeros(n)
 for t,g in((.031,.5),(.047,.42),(.071,.36),(.098,.30),(.142,.26),(.187,.2),(.263,.16),(.34,.12)):
  i=int((t+r.uniform(-.003,.003))*SR);w=r.standard_normal(200)*np.hanning(200);o[i:i+200]+=w*g*.35
 t=np.arange(n)/SR;tail=r.standard_normal(n);lo,mi,hi=bp(tail,None,500),bp(tail,500,1800),bp(tail,1800,bright);return o+(lo*np.exp(-t/.30)*.09+mi*np.exp(-t/.20)*.07+hi*np.exp(-t/.10)*.06)*np.clip(t/.03,0,1)
def wet(x,g=.5,seed=1,d=1.1,bright=3200):return put(x,fftconvolve(x,street(d,seed,bright)),0,g)
def click(f,d=.03,q=.35):return bp(N(d),f*(1-q),f*(1+q))*dec(d,d/4)
def metal(fs,d,tau):t=T(d);return sum(np.sin(2*np.pi*f*t+i)*np.exp(-t/(tau/(1+i*.4)))/(1+i*.5) for i,f in enumerate(fs))
def gun(crack,body,boom,thump,tail,seed,mech=None,sub=1):
 # crack: the air splitting; body: hot gas; boom: the chest; tail: the street answering
 x=bp(N(.012),2500)*dec(.012,.0022)*crack;x=put(x,bp(N(.18),350,5200)*dec(.18,body),.0004,1.5);x=put(x,bp(N(.4),60,420)*dec(.4,boom),0,2.1);x=put(x,sweep(.35,thump*3.2,thump,26)*dec(.35,boom*1.2),0,.95*sub);x=sat(nrm(x,1),3.2)
 if mech is not None:x=put(x,mech[0],mech[1],mech[2])
 return fade(nrm(wet(x,tail,seed,1.5,3800)),.0003,.25)
def swing(d,lo,hi,seed,ring=0):
 t=T(d);e=np.sin(np.pi*np.clip(t/d,0,1))**3;c=lo+(hi-lo)*np.sin(np.pi*np.clip(t/d*1.05,0,1))**2;n=N(d);o=np.zeros_like(n);ed=np.geomspace(lo*.7,hi*1.4,9)
 for a,b in zip(ed,ed[1:]):m=np.sqrt(a*b);o+=bp(n,a,b)*np.exp(-(np.log(c/m)/.42)**2)
 o=o*e
 if ring:o=nrm(o,1)+metal([2310,3870,5230],d,.16)*np.clip((t-d*.4)*20,0,1)*ring
 return fade(nrm(o),.004,.04)
def flesh(seed,heavy=1):
 x=bp(N(.09),90,900)*dec(.09,.018)*1.6;x=put(x,sweep(.14,150*heavy,48,24)*dec(.14,.04),0,1.1)
 for i in range(5):x=put(x,bp(N(.05),rng.uniform(500,900),rng.uniform(1500,2800))*dec(.05,.010,.003),.012+i*rng.uniform(.008,.02),.55)
 return fade(nrm(sat(x,1.6)),.0005,.03)
def squelch(d=.45):
 x=np.zeros(int(d*SR))
 for i in range(16):f=rng.uniform(260,1100);x=put(x,bp(N(.06),f*.8,f*1.3)*dec(.06,.012,.004),rng.uniform(0,d*.7)**1.3,rng.uniform(.3,1))
 return fade(nrm(put(x,flesh(1),0,.9)),.001,.08)
def step(k):
 # sole on wet asphalt: heel, scuff, and the water thrown out
 x=bp(N(.05),70,360)*dec(.05,.013)*1.5;x=put(x,bp(N(.05),900,3200)*dec(.05,.008),.001,.5);x=put(x,bp(N(.12),1800,8500)*dec(.12,.030,.012),.018,.42)
 for i in range(6):f=rng.uniform(1400,4200);x=put(x,np.sin(2*np.pi*f*T(.02)*(1+T(.02)*9))*dec(.02,.005,.002),rng.uniform(.03,.11),.10)
 return fade(nrm(wet(x,.12,k,.4)),.001,.05)
def thud(k):x=sweep(.3,95,38,14)*dec(.3,.07);x=put(x,bp(N(.2),60,520)*dec(.2,.035),0,1.3);x=put(x,bp(N(.25),1500,7000)*dec(.25,.05,.02),.02,.25);x=put(x,flesh(k)*.5,.05+rng.uniform(0,.05));return fade(nrm(wet(sat(x,1.5),.16,k,.5)),.001,.08)
def ice(n,d=.7):
 x=bp(N(.05),2500)*dec(.05,.008)*1.3
 for i in range(n):f=rng.uniform(1700,7200);dd=rng.uniform(.06,.34);x=put(x,metal([f,f*1.51,f*2.3],dd,dd*.35)*dec(dd,dd*.4),rng.uniform(0,d*.55)**1.4,rng.uniform(.08,.34))
 x=put(x,bp(N(.3),3500)*dec(.3,.07,.003),.004,.6);return fade(nrm(wet(x,.18,3,.6,7000)),.0005,.1)
def glass():x=ice(34,1.0);return fade(nrm(put(x,bp(N(.1),1200,6000)*dec(.1,.02),0,.9)),.0005,.12)
def thunder(k,d=6.5):
 t=T(d);r=np.random.default_rng(k);x=np.zeros_like(t)
 for i in range(26):at=r.uniform(0,1)**1.7*3.6;dd=r.uniform(.3,1.6);x=put(x,bp(r.standard_normal(int(dd*SR)),28,r.uniform(110,420))*dec(dd,dd*.3,.03),at,r.uniform(.3,1)*np.exp(-at*.32))[:len(t)]
 x=put(x,bp(N(.5),300,3800)*dec(.5,.09,.004),.02,.35)[:len(t)];return fade(nrm(sat(nrm(x,1),1.8)),.004,1.4)
def boom():x=gun(.7,.06,.22,30,.8,9);x=put(x,bp(N(1.6),30,260)*dec(1.6,.35),.01,1.2);return fade(nrm(sat(x,1.7)),.0005,.4)
mag=lambda:fade(nrm(put(put(click(1900,.03)*.8,click(900,.05),.05,1),metal([1450,2620],.08,.02),.052,.25)),.0005,.02)
rack=lambda:fade(nrm(put(put(bp(N(.08),1400,5200)*dec(.08,.03,.02)*.6,click(1500,.04),.085,1.1),put(bp(N(.07),1800,6000)*dec(.07,.025,.02)*.5,put(click(1100,.05),metal([1850,3120,4700],.09,.018),0,.3),.06,1.3),.15)),.0005,.03)
# ---------------- voices
_K=None
def K():
 global _K
 if _K is None:
  from kokoro_onnx import Kokoro
  d=os.environ.get('KK','/tmp/kk');_K=Kokoro(d+'/kokoro-v1.0.onnx',d+'/voices-v1.0.bin')
 return _K
VR=24000
def raw(text,v,speed=1,lang='en-us'):
 st=K().get_voice_style(v) if isinstance(v,str) else sum(K().get_voice_style(k)*w for k,w in v.items());a,_=K().create(text,voice=st,speed=speed,lang=lang);a=a.astype(np.float64);on=np.where(abs(a)>.012)[0];return a[max(0,on[0]-240):on[-1]+900]
def shape(a,st=0,rg=1,fm=1,bend=None,breath=0,growl=0,stretch=1,hz=None):
 import pyworld as pw
 f0,t=pw.harvest(a,VR,f0_floor=55,f0_ceil=520,frame_period=5);sp=pw.cheaptrick(a,f0,t,VR,fft_size=2048);ap=pw.d4c(a,f0,t,VR,fft_size=2048);v=f0>0
 if v.any():
  m=np.exp(np.log(f0[v]).mean());u=np.linspace(0,1,len(f0));b=np.interp(u,np.linspace(0,1,len(bend)),bend) if bend else 0
  if hz:st=12*np.log2(hz/m)
  f0=np.where(v,m*(np.maximum(f0,1)/m)**rg*2**((st+b)/12),0)
  if growl:f0=np.where(v,f0*(1+growl*.05*np.repeat(rng.standard_normal(len(f0)//2+1),2)[:len(f0)]),0)
 if fm!=1:
  x=np.arange(sp.shape[1]);g=np.clip(x/fm,0,sp.shape[1]-1);i=g.astype(int);j=np.minimum(i+1,sp.shape[1]-1);w=g-i;sp=np.ascontiguousarray(sp[:,i]*(1-w)+sp[:,j]*w);ap=np.ascontiguousarray(ap[:,i]*(1-w)+ap[:,j]*w)
 if breath:ap=np.clip(ap+breath*(1-ap),0,1)
 return pw.synthesize(f0,sp,ap,VR,frame_period=5*stretch)
up=lambda a:np.interp(np.arange(len(a)*2)/2,np.arange(len(a)),a)
def dead(text,v,hz,fm,stretch,bend,growl=1.6,breath=.25,rasp=.5,drive=2.6):
 a=raw(text,v,.8);a=up(shape(a,hz=hz,rg=.5,fm=fm,bend=bend,breath=breath,growl=growl,stretch=stretch));a=nrm(a,1);t=np.arange(len(a))/SR
 # a second throat an octave down, wet gravel over both, and lungs that leak
 e=np.convolve(abs(a),np.ones(1200)/1200,'same');e/=e.max();grit=np.repeat(rng.random(len(a)//900+2),900)[:len(a)];fl=.55+.45*np.sin(2*np.pi*np.cumsum(26+16*grit)/SR);x=a*(1-rasp*.6+rasp*.6*fl)+np.sin(2*np.pi*np.cumsum(np.full(len(a),hz*.5))/SR)*e*.20
 x=x+bp(rng.standard_normal(len(a)),350,2600)*e*fl*.16*rasp*2;x=sat(nrm(x,1),drive);x=bp(bp(x,55),None,5200);return fade(nrm(wet(x,.13,5,.6)),.01,.10)
def sfx():
 S={};A=lambda k,x,g=1:S.__setitem__(k,x*g)
 for i in range(2):
  A(f'pistol{i}',gun(1.1,.020,.045,58,.55,11+i));A(f'smg{i}',gun(.9,.014,.034,66,.42,15+i),.86);A(f'rifle{i}',gun(1.7,.018,.050,50,.62,19+i));A(f'shotgun{i}',gun(.8,.045,.100,38,.72,23+i,sub=1.3))
 A('sniper0',gun(2.0,.035,.130,32,1.0,31,sub=1.3));A('boom0',boom())
 for i in range(3):A(f'swing{i}',swing(.26+.03*i,420,2300+300*i,i,.05));A(f'hit{i}',flesh(i,1+.1*i));A(f'thud{i}',thud(i));A(f'groundstep{i}',step(i))
 A('groundstep3',step(7));A('fin0',put(swing(.42,300,3000,8,.12),ice(10,.4)*.35,.2))
 for i in range(2):A(f'gore{i}',squelch());A(f'ice{i}',ice(22+8*i))
 A('glass0',glass());A('mag0',mag());A('rack0',rack());A('thunder0',thunder(3));A('thunder1',thunder(8))
 G=[('Uuuuuuh.','am_onyx',82,.84,1.35,[0,2,-3]),('Aaaaargh.','am_fenrir',92,.86,1.3,[-1,3,-4]),('Mmmmmh, uuuh.','am_adam',74,.80,1.3,[0,1,-2]),('Huuuuh.','af_bella',138,.90,1.35,[0,2,-4]),('Oooooh.','bm_george',86,.82,1.4,[1,-1,-4]),('Eeeeeuuh.','af_nicole',150,.88,1.2,[2,0,-5])]
 for i,(t,v,hz,fm,st,b) in enumerate(G):A(f'groan{i}',dead(t,v,hz,fm,st,b))
 for i,(t,v,hz,fm) in enumerate([('Raaaagh!','am_fenrir',128,.84),('Haaaargh!','am_onyx',112,.82),('Aaaaaagh!','af_bella',205,.9)]):A(f'snarl{i}',dead(t,v,hz,fm,.95,[0,4,-3],2.6,.3,.8,4))
 for i,(t,v,hz,fm) in enumerate([('Uuuugh.','am_onyx',88,.84),('Huuuuh.','am_adam',78,.82),('Aaaah.','af_bella',150,.9)]):A(f'rattle{i}',dead(t,v,hz,fm,1.3,[0,-3,-9],3,.55,.95,2.4),.9)
 A('beast0',dead('Rooooaaaar!','am_onyx',58,.62,2.1,[-3,4,-6],2.4,.35,.9,5));A('beast1',dead('Raaaaaaargh!','am_fenrir',52,.60,2.2,[0,3,-7],2.4,.35,.9,5));A('bear0',dead('Rrraaaaah!','bm_george',66,.58,1.9,[-2,3,-5],2,.45,1,4.5))
 out={}
 for k,x in S.items():
  p=subprocess.run(['ffmpeg','-v','error','-f','f64le','-ar',str(SR),'-ac','1','-i','-','-c:a','libopus','-b:a','40k' if k[:3] in('pis','smg','rif','sho','sni','boo','ice','gla') else '28k','-f','ogg','-'],input=np.clip(x,-1,1).tobytes(),stdout=subprocess.PIPE,check=True);out[k]=base64.b64encode(p.stdout).decode()
 if os.environ.get('WAV'):
  import soundfile as sf
  for k,x in S.items():sf.write(os.environ['WAV']+'/'+k+'.wav',x,SR)
 json.dump(out,open(ROOT+'/src/sfx.json','w'),separators=(',',':'));print(len(out),'sounds',sum(map(len,out.values()))//1024,'KB')
CAST=[({'am_onyx':.7,'am_fenrir':.3},'en-us',.88,dict(st=-3.8,rg=1.3,fm=.87,breath=.04,growl=.3),'bass=g=4:f=95,treble=g=3:f=3000,acompressor=threshold=-22dB:ratio=3:makeup=3,aecho=.8:.5:90:.13'),
 ({'bm_fable':.65,'am_puck':.35},'en-gb',1.0,dict(st=2.5,rg=1.55,fm=1.03),'treble=g=3:f=4500,acompressor=threshold=-20dB:ratio=3:makeup=2,aecho=.8:.4:70:.10'),
 ({'bm_lewis':.6,'bm_daniel':.4},'en-gb',1.0,dict(st=-2.5,rg=1.35,fm=.90),'bass=g=3:f=140,acompressor=threshold=-20dB:ratio=3:makeup=2,aecho=.8:.4:120:.14'),
 ({'am_puck':.6,'am_eric':.4},'en-us',1.18,dict(st=2.2,rg=1.45,fm=1.10),'equalizer=f=1800:t=q:w=1:g=3,highpass=f=140,acompressor=threshold=-22dB:ratio=4:makeup=3'),
 ({'bm_daniel':.7,'am_onyx':.3},'en-gb',1.05,dict(st=-1.5,rg=1.4,fm=.86),'equalizer=f=900:t=q:w=1.2:g=3,acompressor=threshold=-20dB:ratio=3:makeup=2,aecho=.8:.4:55:.10')]
def voice():
 lines=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import fs from 'fs';const D=await import('data:text/javascript,'+encodeURIComponent(fs.readFileSync('src/data.js','utf8')));console.log(JSON.stringify(D.BOSS.map(b=>b.l)))"],cwd=ROOT));out={}
 for b,(v,lang,sp,kw,fx) in enumerate(CAST):
  for k,ls in lines[b].items():
   for i,t in enumerate(ls):
    t=t.capitalize() if t.isupper() else t
    for w in('DOORBUSTER','NO DEAL','YOUR','MY','FABULOUS','IS'):t=t.replace(w,w.lower())
    a=shape(raw(t,v,sp,lang),**kw);a=a/np.abs(a).max()*.8;p=subprocess.run(['ffmpeg','-v','error','-f','f64le','-ar',str(VR),'-ac','1','-i','-','-af','highpass=f=55,'+fx+',loudnorm=I=-15:TP=-1.5,aresample=48000','-c:a','libopus','-b:a','30k','-f','ogg','-'],input=a.tobytes(),stdout=subprocess.PIPE,check=True);out[f'{b}{k}{i}']=base64.b64encode(p.stdout).decode();print(f'{b}{k}{i}',round(len(a)/VR,1),t[:60],flush=True)
 json.dump(out,open(ROOT+'/src/voice.json','w'),separators=(',',':'));print(len(out),'lines',sum(map(len,out.values()))//1024,'KB')
def intro():
 # the hero, telling it plainly: tired, close to the microphone, nobody's idea of a movie trailer
 L=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import fs from 'fs';const D=await import('data:text/javascript,'+encodeURIComponent(fs.readFileSync('src/data.js','utf8')));console.log(JSON.stringify(D.INTRO))"],cwd=ROOT));out={}
 for i,t in enumerate(L):
  a=raw(t,{'am_michael':.75,'am_onyx':.25},.84 if i not in(6,7) else .76);a=np.concatenate([np.zeros(int(.05*VR)),a,np.zeros(int(.12*VR))]);p=subprocess.run(['ffmpeg','-v','error','-f','f64le','-ar',str(VR),'-ac','1','-i','-','-af','highpass=f=70,bass=g=2.5:f=130,treble=g=1.5:f=4200,acompressor=threshold=-20dB:ratio=2.6:makeup=2,aecho=.9:.25:38:.06,loudnorm=I=-16:TP=-1.5,aresample=48000','-c:a','libopus','-b:a','32k','-f','ogg','-'],input=(a/np.abs(a).max()*.8).tobytes(),stdout=subprocess.PIPE,check=True)
  out[f'n{i}']=[round(len(a)/VR,2),base64.b64encode(p.stdout).decode()];print(i,round(len(a)/VR,1),t,flush=True)
 json.dump(out,open(ROOT+'/src/intro.json','w'),separators=(',',':'));print(os.path.getsize(ROOT+'/src/intro.json')//1024,'KB')
if __name__=='__main__':
 w=sys.argv[1] if len(sys.argv)>1 else 'all'
 if w in('sfx','all'):sfx()
 if w in('voice','all'):voice()
 if w in('intro','all'):intro()
