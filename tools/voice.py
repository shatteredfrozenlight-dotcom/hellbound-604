"""Records the bosses' lines (the `l` lists in src/data.js) into src/voice.json, as Opus audio.

Only needed when a line changes. Needs ffmpeg, `pip install piper-tts`, and the LibriTTS voice from
https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-en-us-libritts-high.tar.gz
Usage: python3 tools/voice.py path/to/en-us-libritts-high.onnx
Each character is a speaker number plus effects: personality, not an accent.
"""
import base64,json,os,subprocess,sys,wave
import numpy as np
from piper_tts import PiperVoice,SynthesisConfig
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));M=sys.argv[1]
lines=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import fs from 'fs';const D=await import('data:text/javascript,'+encodeURIComponent(fs.readFileSync('src/data.js','utf8')));console.log(JSON.stringify(D.BOSS.map(b=>b.l)))"],cwd=ROOT))
R=22050
sh=lambda st:f'asetrate={R*2**(st/12):.0f},aresample={R}'   # moves pitch and size of the speaker together
# speaker, pace (higher is slower), expression, effects
CAST=[
 (498,1.12,.6,sh(-1.9)+',bass=g=4:f=110,treble=g=4:f=2600,acompressor=threshold=-20dB:ratio=4:makeup=2,aecho=.8:.5:60:.16'),         # Kilo: slow, deep, gangster
 (594,1.14,.85,sh(.8)+',vibrato=f=5.6:d=.07,treble=g=3:f=4200,aecho=.8:.5:70:.15'),                                  # Chairman Fabulous: theatrical diva
 (90,1.12,.6,sh(-.6)+',equalizer=f=300:t=q:w=1:g=2,aecho=.8:.5:110:.1'),                                             # Baron Burgundy: pompous, over the mall speakers
 (78,.92,.8,sh(2.4)+',equalizer=f=1700:t=q:w=1:g=5,highpass=f=170,acompressor=threshold=-22dB:ratio=6:makeup=3'),            # Lowball: fast-talking hustler
 (204,1.18,.75,sh(-1)+',equalizer=f=950:t=q:w=1.4:g=5,equalizer=f=420:t=q:w=1.2:g=-2,aecho=.8:.5:38:.1'),                   # Comrade Porkington: nasal and smug
]
v=PiperVoice.load(M,config_path=M+'.json');out={}
for b,(sp,ls,ns,fx) in enumerate(CAST):
 for k,ls_ in lines[b].items():
  for i,t in enumerate(ls_):
   t=t.capitalize() if t.isupper() else t.replace('DOORBUSTER','Doorbuster').replace('NO DEAL','No deal').replace('YOUR','your').replace('MY','my').replace('FABULOUS','fabulous').replace('IS?','is?')
   np.random.seed(1);a=np.concatenate([c.audio_float_array for c in v.synthesize(t,SynthesisConfig(speaker_id=sp,length_scale=ls,noise_scale=ns,noise_w_scale=.8))])
   on=np.where(np.abs(a)>.02)[0];a=a[max(0,on[0]-300):on[-1]+2200]
   p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af',fx+',loudnorm=I=-15:TP=-1.5,aresample=24000','-c:a','libopus','-b:a','24k','-f','ogg','-'],input=a.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True)
   out[f'{b}{k}{i}']=base64.b64encode(p.stdout).decode()
json.dump(out,open(ROOT+'/src/voice.json','w'),separators=(',',':'));print(len(out),'lines',sum(map(len,out.values()))//1024,'KB')
