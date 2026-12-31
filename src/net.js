// Serverless mesh over WebRTC data channels. One code exchange joins the mesh; remaining links form by themselves.
const b64=s=>btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ub64=s=>atob(s.replace(/-/g,'+').replace(/_/g,'/'));
const grab=(s,re)=>(s.match(re)||[])[1]||'';
function pack(kind,id,rank,sdp){
 const c=[...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].map(m=>(/\.local$/.test(m[1])&&window.Native?window.Native.ip()||m[1]:m[1])+' '+m[2]).filter((v,i,a)=>a.indexOf(v)==i).slice(0,6);
 const fp=grab(sdp,/a=fingerprint:sha-256 (\S+)/i).split(':').map(h=>String.fromCharCode(parseInt(h,16))).join('');
 return 'HB6.'+b64(JSON.stringify([kind,id,+rank.toFixed(3),grab(sdp,/a=ice-ufrag:(\S+)/),grab(sdp,/a=ice-pwd:(\S+)/),btoa(fp),c]));}
function unpack(code){
 const m=String(code).replace(/\s+/g,'').match(/HB6\.([\w-]+)/); if(!m)throw Error(/HB\d\./.test(code)?'That code is from a different version of Hellbound. Update both phones.':'That is not a Hellbound code.');
 let a;try{a=JSON.parse(ub64(m[1]))}catch{throw Error('The code is incomplete. Copy all of it.')}
 const [kind,id,rank,u,p,f,c]=a, ok=/^[\w+/=-]+$/;
 if(!/^[oa]$/.test(kind)||!/^\w{4,12}$/.test(id)||!isFinite(rank)||!ok.test(u)||!ok.test(p)||!Array.isArray(c)||c.some(x=>!/^[\w.:-]+ \d+$/.test(x)))throw Error('The code is damaged. Copy it again.');
 const fp=[...atob(f)].map(x=>x.charCodeAt(0).toString(16).padStart(2,'0').toUpperCase()).join(':');
 const sdp=['v=0','o=- 1 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0','m=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',
  ...c.map((x,i)=>`a=candidate:${i+1} 1 udp ${2113937151-i} ${x} typ host`),'a=ice-ufrag:'+u,'a=ice-pwd:'+p,'a=fingerprint:sha-256 '+fp,
  'a=setup:'+(kind=='o'?'actpass':'active'),'a=mid:0','a=sctp-port:5000','a=max-message-size:262144',''].join('\r\n');
 return {kind,id,rank,desc:{type:kind=='o'?'offer':'answer',sdp}};}
const N=()=>window.Native; // Android bridge: real LAN address and nearby-player discovery
export class Mesh{
 constructor(){this.id=Math.random().toString(36).slice(2,8).padEnd(6,'0');this.rank=0;this.peers=new Map();this.links=new Map();this.pend=new Map();this.seen=new Set();this.n=0;this.on=()=>{};this.changed=()=>{};this.ok=typeof RTCPeerConnection!='undefined'&&window.top===window;
  setInterval(()=>this.tick(),1000);}
 pc(){const pc=new RTCPeerConnection({iceServers:[]});return pc}
 async gathered(pc){if(pc.iceGatheringState!='complete')await new Promise(r=>{const t=setTimeout(r,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState=='complete'){clearTimeout(t);r()}})});
  const s=pc.localDescription.sdp;if(!/typ host/.test(s))throw Error('No local network found. Join the same Wi-Fi or hotspot first.');return s}
 async offer(key='invite'){this.pend.get(key)?.pc.close();const pc=this.pc(),ch=pc.createDataChannel('m');const e={pc,ch,t:Date.now()};this.pend.set(key,e);
  await pc.setLocalDescription(await pc.createOffer());return pack('o',this.id,this.rank,await this.gathered(pc))}
 async answer(code,auto,lan){const o=unpack(code);if(o.kind!='o')throw Error('That is a reply code. Paste it under "Invite" on the device that sent the invite.');
  if(o.id==this.id)throw Error('This is your own invite. Send it to another device.');
  if(this.pend.size>9)throw Error('Too many players are trying to link at once. Try again in a moment.');const pc=this.pc();if(!auto&&!this.links.size)this.rank=o.rank+1+Math.random();
  pc.ondatachannel=e=>this.wire(o.id,pc,e.channel);
  try{await pc.setRemoteDescription(o.desc);await pc.setLocalDescription(await pc.createAnswer())}catch(e){pc.close();throw e}
  this.pend.set('a'+o.id,{pc,t:Date.now(),keep:auto||lan?12e3:6e5});return pack('a',this.id,this.rank,await this.gathered(pc))}
 async accept(code,key='invite'){const o=unpack(code);if(o.kind!='a')throw Error('That is an invite code. Paste it under "Join" instead.');
  const e=this.pend.get(key);if(!e)throw Error('Create an invite first.');
  this.pend.delete(key);this.wire(o.id,e.pc,e.ch);await e.pc.setRemoteDescription(o.desc)}
 wire(id,pc,ch){const l={pc,ch,up:false};const open=()=>{if(l.up)return;l.up=true;this.pend.delete('a'+id);const old=this.links.get(id);this.links.set(id,l);if(old&&old!=l)old.pc.close();this.hello&&this.hello();this.changed()};
  ch.onopen=open;if(ch.readyState=='open')open();
  const drop=()=>{pc.close();if(this.links.get(id)==l){this.links.delete(id);this.changed()}};
  ch.onclose=drop;pc.onconnectionstatechange=()=>{if(/failed|closed/.test(pc.connectionState))drop()};
  ch.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}try{this.recv(m,id)}catch{/* a broken message must never stop the game */}}}
 raw(m,skip){const s=JSON.stringify(m);for(const [id,l] of this.links)if(!(skip&&skip(id))&&l.ch.readyState=='open'&&l.ch.bufferedAmount<4e5)try{l.ch.send(s)}catch{}}
 send(t,d,to){const m={i:this.id+(this.n++),f:this.id,t,d,h:3};if(to)m.to=to;const l=to&&this.links.get(to);if(l&&l.up){try{l.ch.send(JSON.stringify(m))}catch{}return}this.raw(m)}
 recv(m,via){if(!m||typeof m.f!='string'||m.f==this.id||this.seen.has(m.i))return;this.seen.add(m.i);if(this.seen.size>4000)this.seen=new Set([...this.seen].slice(2000));
  if(m.to!=this.id&&m.h>0){const p=this.peers.get(m.f),lk=p?p.links:[];this.raw({...m,h:Math.min(3,m.h)-1},id=>id==via||id==m.f||(lk.includes(id)&&m.t!='h'))}
  if(m.to&&m.to!=this.id)return;
  if(m.t=='h'){if(!m.d||typeof m.d!='object')return;let p=this.peers.get(m.f);if(!p&&this.peers.size>11)return;const isNew=!p;if(!p)this.peers.set(m.f,p={id:m.f});Object.assign(p,{name:String(m.d.n).slice(0,14),load:m.d.load,links:Array.isArray(m.d.links)?m.d.links.slice(0,12):[],rank:+m.d.rank||0,act:!!m.d.act,seen:Date.now()});
   if(isNew){this.hello&&this.hello();this.changed()}
   if(!this.links.has(m.f)&&this.id<m.f&&!this.pend.has('x'+m.f)&&this.pend.size<8)this.offer('x'+m.f).then(c=>this.send('sig',c,m.f)).catch(()=>{});}
  else if(m.t=='sig'){const c=m.d;try{const k=unpack(c).kind;if(k=='o')this.answer(c,true).then(a=>this.send('sig',a,m.f)).catch(()=>{});else this.accept(c,'x'+m.f).catch(()=>{})}catch{}}
  else{const p=this.peers.get(m.f);if(p){p.seen=Date.now();this.on(m.t,m.d,m.f)}}}
 tick(){this.hello&&this.links.size&&this.hello();const now=Date.now();let ch=false;
  for(const [id,p] of this.peers)if(now-p.seen>6000){this.peers.delete(id);this.on('gone',null,id);ch=true}
  for(const [k,e] of this.pend)if(k!='invite'&&now-e.t>(e.keep||9000)){e.pc.close();this.pend.delete(k)}
  if(ch)this.changed()}
}
