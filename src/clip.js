// The clip button. While you play, the picture and sound are squeezed by the phone's own video chip into a small rolling
// store in memory, and anything older than about ten seconds is let go. A tap wraps what is left into an MP4. Nothing is
// written or sent anywhere until then. If keeping the store costs this phone too much, it stops, and a tap films the next ten seconds.
import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
export const LEN=10;
const SIZE=[[1280,30,5e6],[960,30,3.2e6],[848,24,2.4e6]],VC=[['avc1.42E01F','avc'],['avc1.4D401F','avc'],['avc1.42001F','avc'],['vp09.00.31.08','vp9']],AC=[['mp4a.40.2','aac'],['opus','opus']],r16=v=>Math.max(16,Math.round(v/16)*16);
const WK=`registerProcessor('tap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0}process(i){const a=i[0];if(a&&a[0]){const l=a[0],r=a[1]||l;this.b.set(l,this.n);this.b.set(r,2048+this.n);this.n+=l.length;if(this.n>=2048){this.port.postMessage(this.b);this.n=0}}return true}})`;
export class Clips{
 constructor(canvas){this.c=canvas;this.ok=typeof VideoEncoder=='function'&&typeof VideoFrame=='function'&&typeof OffscreenCanvas=='function';this.mode='last';this.lvl=0;this.V=[];this.A=[];this.t=0;this.last=0;this.cost=0;this.n=0;this.until=0;this.epoch=0;this.live=false;this.busy=false;this.slow=false;this.list=[]}
 get rolling(){return this.ok&&this.mode=='last'&&!this.slow&&!this.weak}
 // a slow phone gives up clip size before it gives up anything in the game
 ease(){if(!this.live||this.until||this.saving||this.lvl>=SIZE.length-1)return false;this.lvl=SIZE.length-1;this.stop();return true}
 // the phone is already struggling to draw the game: do not make it film all the time as well
 heavy(on){this.weak=on;if(on&&this.live&&!this.until&&!this.saving)this.stop()}
 // ---------- start and stop
 async start(){if(this.live||this.busy||!this.ok)return;this.busy=true;const e=++this.epoch;try{const asp=this.c.width/this.c.height,[W,fps,br]=SIZE[this.lvl],w=r16(W),h=Math.min(r16(w/asp),720);let cfg=null;
   for(const hw of['prefer-hardware','no-preference']){for(const[codec,kind]of VC){const q={codec,width:w,height:h,bitrate:br,framerate:fps,latencyMode:'realtime',hardwareAcceleration:hw,...(kind=='avc'?{avc:{format:'avc'}}:{})};const s=await VideoEncoder.isConfigSupported(q).catch(()=>null);if(s?.supported&&!this.bad?.has(codec+hw)){cfg=q;this.kind=kind;this.tag=codec+hw;break}}if(cfg)break}
   if(!cfg){this.ok=false;return}if(e!=this.epoch)return;
   this.w=w;this.h=h;this.fps=fps;this.V=[];this.A=[];this.key=0;this.at=this.t;this.off=new OffscreenCanvas(w,h);this.g=this.off.getContext('2d',{alpha:false});this.g.imageSmoothingQuality='medium';
   this.ve=new VideoEncoder({output:(k,m)=>{if(e!=this.epoch)return;if(m?.decoderConfig)this.vm=m.decoderConfig;this.V.push(this.chunk(k));this.trim()},error:x=>this.fail(e,x)});this.ve.configure(cfg);
   if(this.ac)await this.sound(e);if(e==this.epoch)this.live=true}catch(x){this.fail(e,x)}finally{this.busy=false}}
 fail(e,x){if(e!=this.epoch)return;console.warn('clip',x?.message||x);(this.bad??=new Set()).add(this.tag);this.stop();if(this.bad.size>5)this.ok=false}
 stop(){this.epoch++;this.live=false;for(const k of['ve','ae']){try{if(this[k]&&this[k].state!='closed')this[k].close()}catch{}this[k]=null}try{this.node&&this.src.disconnect(this.node)}catch{}this.node=null;this.V=[];this.A=[]}
 async sound(e){if(typeof AudioEncoder!='function'||typeof AudioData!='function'||!this.ac.audioWorklet)return;const sr=this.ac.sampleRate;let cfg=null;for(const[codec,kind]of AC){const q={codec,sampleRate:sr,numberOfChannels:2,bitrate:128e3},s=await AudioEncoder.isConfigSupported(q).catch(()=>null);if(s?.supported){cfg=q;this.ak=kind;break}}if(!cfg)return;
  if(!this.mod)this.mod=this.ac.audioWorklet.addModule(URL.createObjectURL(new Blob([WK],{type:'text/javascript'})));await this.mod;if(e!=this.epoch)return;
  this.sr=sr;this.ae=new AudioEncoder({output:(k,m)=>{if(e!=this.epoch)return;if(m?.decoderConfig)this.am=m.decoderConfig;this.A.push(this.chunk(k))},error:x=>{console.warn('clip sound',x?.message||x);this.ae=null}});this.ae.configure(cfg);
  const n=this.node=new AudioWorkletNode(this.ac,'tap',{numberOfInputs:1,numberOfOutputs:0,channelCount:2,channelCountMode:'explicit'});this.src.connect(n);
  n.port.onmessage=v=>{const a=this.ae;if(e!=this.epoch||!a||a.state!='configured'||performance.now()-this.seen>700||a.encodeQueueSize>20)return;const len=2048/sr*1e6;if(Math.abs(this.at-this.t)>15e4)this.at=Math.max(this.at,this.t);const d=new AudioData({format:'f32-planar',sampleRate:sr,numberOfFrames:2048,numberOfChannels:2,timestamp:Math.round(this.at),data:v.data});this.at+=len;a.encode(d);d.close()}}
 listen(ac,node){this.ac=ac;this.src=node;if(this.live&&!this.until)this.stop()}
 chunk(k){const d=new Uint8Array(k.byteLength);k.copyTo(d);return{d,k:k.type,t:k.timestamp,l:k.duration||0}}
 trim(){if(this.until)return;const cut=this.t-(LEN+1.6)*1e6;let i=-1;for(let j=0;j<this.V.length&&this.V[j].t<=cut;j++)if(this.V[j].k=='key')i=j;if(i>0){const t=this.V[i].t;this.V.splice(0,i);let a=0;while(a<this.A.length&&this.A[a].t<t-1e5)a++;if(a)this.A.splice(0,a)}}
 // ---------- one frame, straight after the game has drawn it
 grab(now,paint){if(!this.live){if(this.rolling||this.until)this.start();return}const dt=now-this.last;if(dt<1000/this.fps-4)return;this.last=now;this.seen=performance.now();const v=this.ve;if(!v||v.state!='configured')return;
  // the clip's own clock only runs while the game does, so a pause leaves no frozen gap
  this.t+=Math.min(dt,400)*1e3;if(v.encodeQueueSize>3)return;
  const t0=performance.now(),{g,w,h,c}=this,k=Math.max(w/c.width,h/c.height),W=c.width*k,H=c.height*k;g.drawImage(c,(w-W)/2,(h-H)/2,W,H);paint?.(g,w,h,innerWidth?W/innerWidth:1,(w-W)/2,(h-H)/2);
  const f=new VideoFrame(this.off,{timestamp:Math.round(this.t),duration:Math.round(1e6/this.fps)}),key=this.t-this.key>=1e6||!this.V.length&&!this.asked;if(key){this.key=this.t;this.asked=1}try{v.encode(f,{keyFrame:key})}finally{f.close()}
  const ms=performance.now()-t0;this.cost+=(ms-this.cost)*.05;if(++this.n>90&&this.cost>5&&!this.until){this.n=0;this.cost=0;if(this.lvl<SIZE.length-1){this.lvl++;this.stop()}else{this.slow=true;this.stop()}}
  if(this.until&&this.t>=this.until){const u=this.done;this.until=0;this.done=null;u?.()}}
 get left(){return this.until?Math.max(0,Math.ceil((this.until-this.t)/1e6)):0}
 // ---------- the tap
 async take(){if(!this.ok||this.until||this.saving)return null;this.saving=true;try{
   if(!this.rolling){if(!this.live){await this.start();if(!this.live)return null}this.until=this.t+LEN*1e6;await new Promise(r=>this.done=r)}
   const e=this.epoch;if(!this.live||!this.V.length)return null;await Promise.all([this.ve.flush(),this.ae?.state=='configured'?this.ae.flush():0]);if(e!=this.epoch)return null;this.key=-1e12;
   const end=this.t,V=this.V,A=this.A;let i=0;for(let j=0;j<V.length;j++)if(V[j].k=='key'&&V[j].t<=end-(LEN-.4)*1e6)i=j;const v=V.slice(i),t=v[0].t,a=this.am?A.filter(q=>q.t>=t&&q.t<=end):[];if(!this.rolling)this.stop();
   const m=new Muxer({target:new ArrayBufferTarget(),fastStart:'in-memory',firstTimestampBehavior:'cross-track-offset',video:{codec:this.kind,width:this.w,height:this.h,frameRate:this.fps},...(a.length?{audio:{codec:this.ak,sampleRate:this.sr,numberOfChannels:2}}:{})});
   v.forEach((q,j)=>m.addVideoChunkRaw(q.d,q.k,q.t-t,(v[j+1]?.t??q.t+q.l)-q.t,j?undefined:{decoderConfig:this.vm}));a.forEach((q,j)=>m.addAudioChunkRaw(q.d,q.k,q.t-t,q.l,j?undefined:{decoderConfig:this.am}));m.finalize();
   const d=new Date,p=n=>String(n).padStart(2,'0'),clip={name:`Hellbound604_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.mp4`,blob:new Blob([m.target.buffer],{type:'video/mp4'}),sec:(end-t)/1e6,frames:v.length,sound:a.length>0,at:d};
   this.list.unshift(clip);for(const o of this.list.splice(3))o.url&&URL.revokeObjectURL(o.url);return clip}catch(x){console.warn('clip',x?.message||x);return null}finally{this.saving=false}}}
