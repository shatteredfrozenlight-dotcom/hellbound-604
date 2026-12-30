// The score and the sound of the city. Nothing here is a recording: synth.js works out the instruments once, in the background, and this
// file plays them. A beat clock looks a third of a second ahead and starts one short sound for each note, so a slow frame never bends the
// tempo and there is little for the phone to do. What to play is read from the game four times a second: main.js only calls tick().
//
// The tune belongs to the hero. Alone, he only ever gets through half of it. The bear finishes it for him.
import {synth} from './synth.js';
const {min,max,abs,hypot,sin,cos,floor,round}=Math,cl=(v,a=0,b=1)=>max(a,min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
const LOOK=.32,VOICES=34;
// notes each instrument is made at; the ones between are the nearest, played a little faster or slower
const ROOT={ice:[52,59,64,71,76],bow:[52,59,64],pad:[40,52,59,64],choir:[52,64,73],brs:[40,52,62],bass:[28,34,40],bell:[71,78,88],scr:[0],dstr:[57,64,71,78],clav:[57,64],org:[47,59,66,73,80],twang:[40,46,52,60],tuba:[36,43]};
// so that the same loudness written down means the same loudness heard
const TRIM={ice:.50,bow:.46,pad:.32,choir:.42,brs:.40,bass:.21,bell:.24,scr:.20,dstr:.40,clav:.36,org:.20,twang:.50,tuba:.26,taiko:.34,tom:.32,crack:.40,tick:.15,shard:.14,crash:.27,anvil:.28,heart:.42,kick:.32,clap:.44,hatO:.13,snr:.38,stomp:.32,ding:.22,rise:.32,boom:.42};
// the longest each may ring when nobody says: a drum's tail is mostly other people's space
const CUT={taiko:.62,tom:.4,crack:.42,kick:.3,clap:.35,stomp:.45,snr:.2,anvil:.7,crash:2.2,bass:.42};
const all=(...n)=>n.flatMap(k=>ROOT[k]?ROOT[k].map(m=>k+':'+m):[k]);
const BASE=['wind','rain',...all('ice','bow','pad','heart','bass','taiko','tick','rise','crash','crack','tom','boom','brs','scr','choir','bell','shard'),'moan:0','moan:1','moan:2','siren','horn','caw:0','caw:1','train'];
const KIT=[all('anvil'),all('kick','clap','hatO','clav','dstr'),all('org','ding','stomp'),all('twang','stomp','clap','ding'),all('tuba','snr')];
// ---------- the tune: [bar, step, note, length in steps], in bars of sixteen. A2 is what he never gets to alone
const A1=[[0,0,66,12],[0,12,64,4],[1,0,59,16],[2,0,67,12],[2,12,66,4],[3,0,62,16]],BROKE=[[4,0,69,11],[4,12,66,24]],A2=[[4,0,69,12],[4,12,71,4],[5,0,76,30],[7,0,74,8],[7,8,71,8],[8,0,67,8],[8,8,69,8],[9,0,71,30]];
const sing=(e,inst,T,b,v,up=0,leg=1.15)=>{for(const[q,s,m,l]of T)if(q==b)e.a(s,inst,m+up,v,l*leg)};
const hits=(e,s,inst,v,m=0)=>{for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(c>48&&c<58)e.a(i,inst,m,v*(c-48)/9)}};
const chord=(e,s,inst,ms,v,l)=>{for(const m of ms)e.a(s,inst,m,v,l)};
const EM=[52,59,66],CM=[48,55,64],AM=[45,57,64],BM=[47,54,62],D_=[50,57,66],G_=[43,59,62];
// Each piece writes one bar into e. b: which bar, k: how hard it is going (0 to 2)
const PIECE={
 // alone. Long gaps are the point
 walk:{bpm:144,n:16,bar(e,b){const i=b%40,P=e.dawn?{0:G_,4:D_,8:EM,10:CM,14:D_,24:G_,26:D_,28:CM,32:EM,36:D_}:{0:EM,4:EM,8:EM,10:CM,12:AM,14:BM,24:EM,26:CM,28:AM,30:BM,34:EM};if(P[i])chord(e,0,'pad',P[i],i>7&&i<16?.40:.31);
   if(i>7&&i<16){sing(e,'bow',A1,i-8,.44);sing(e,'bow',BROKE,i-8,.38)}if(i>23&&i<32){sing(e,'ice',A1,i-24,.42,0,3);sing(e,'ice',BROKE,i-24,.36,0,3);if(i==31)e.a(8,'ice',52,.4)}
   if((i<7||i>17&&i<23||i>33)&&e.r()<.42)e.a([0,6,8,12][e.r()*4|0],'ice',[71,76,78,66,74][e.r()*5|0],.18+.2*e.r());if(i==0||i==16||i==34)e.a(0,'ice',40,.42)}},
 // they have noticed. One note held down, and something ticking
 stalk:{bpm:144,n:16,bar(e,b,k){const i=b%8;if(i%4==0){chord(e,0,'pad',[40,47],.55);if(i==4)e.a(0,'pad',53,.34)}hits(e,'8.....5.........','bass',.52,i==6||i==7?29:28);hits(e,b%2?'5.........3.....':'7...............','taiko',.42);
   for(let s=0;s<16;s+=2)if(s%8==0||e.r()<.55)e.a(s,'tick',0,(s%8?.35:.75)*(.5+.4*k));if(k>0)hits(e,'..3..2..3..2..3.','tick',.6);
   if(i==2)e.a(0,'bow',52,.5,16),e.a(16-.01,'bow',53,.55,14);if(i==6)e.a(0,'bow',59,.42,14),e.a(14,'bow',58,.5,16);if(i==4&&(k>0||e.r()<.5))e.a(0,'scr',0,.5);if(i%4==3)e.a(8,'ice',[77,65,76,64][e.r()*4|0],.34)}},
 // the street wakes up
 fight:{bpm:144,n:16,bar(e,b,k){const i=b%16,R=[40,40,36,38,40,40,33,35,40,40,36,38,33,33,35,35][i]-12*0,lo=R>38?R-12:R;hits(e,i%4==3?'9.79.7.89.7.78.9':'9.79.7.8..7.6.7.','bass',.72,lo);if(R==40&&i%2)e.a(14,'bass',29,.66);
   hits(e,i%2?'9..5..8...7..45.':'9..5..8...6.....','taiko',.74);hits(e,'....9.......9...','crack',.66+.1*k);hits(e,k?'7374637473746375':'6...5...6...5.4.','tick',.95);if(i%4==3)hits(e,'............5679','tom',.8);if(i%8==7)hits(e,'........57586789','tom',.85);if(i%8==0)e.a(0,'crash',0,.6);
   const q=R<37?R+12:R;if(k<2||i<8){if(i%2==0)e.a(0,'brs',q,.6,5),e.a(6,'brs',q+7,.5,3);if(i%4==3)e.a(8,'brs',q,.5,3),e.a(11,'brs',q+1,.55,4)}
   if(k){const t=R%12;[0,3,6,8,11,14].forEach((s,j)=>e.a(s,'ice',[76,71,t==4?67:t==0?72:t==2?74:69][j%3],.40-.04*(j%2),1.6))}
   if(k>1){if(i>7)sing(e,'brs',A1,i-8,.74),sing(e,'choir',A1,i-8,.50);if(i==12)e.a(0,'brs',69,.72,12);if(i==13)e.a(0,'brs',71,.76,16);if(i==14)e.a(0,'brs',66,.8,20);if(i%4==0)chord(e,0,'pad',[40,52,59],.4)}}},
 // the last of them falls. A full stop, and then the quiet comes back
 rest:{bpm:144,n:16,len:6,next:16,bar(e,b){if(!b){e.a(0,'crash',0,.62);e.a(0,'taiko',0,.85);e.a(0,'boom',0,.42);e.a(0,'bass',28,.7);chord(e,0,'brs',[40,47,52],.62,12);chord(e,0,'choir',[52,59],.42);chord(e,0,'ice',[52,59,64],.55);chord(e,0,'pad',[52,59],.45)}if(b==1)e.a(8,'taiko',0,.32);if(b==2)e.a(0,'bow',66,.5,12),e.a(12,'bow',64,.42,6);if(b==3)e.a(0,'bow',59,.5,26);if(b==4)e.a(0,'ice',52,.4),e.a(8,'ice',66,.26)}},
 // Absolute Zero: the bear has the tune, and it knows the rest of it
 bear:{bpm:144,n:16,bar(e,b){if(!b){e.a(0,'boom',0,.8);chord(e,0,'choir',[52,59,64],.66);chord(e,0,'pad',[40,52],.6);hits(e,'........34455689','taiko',.8);hits(e,'............3568','tom',.8);return}
   const i=(b-1)%6,R=[33,40,40,36,38,40][i],T=[[0,0,69,8],[0,8,71,6],[1,0,76,28],[3,0,74,6],[3,6,71,8],[4,0,67,6],[4,6,69,8],[5,0,71,16]];sing(e,'choir',T,i,.80);sing(e,'choir',T,i,.5,-12);sing(e,'brs',T,i,.66,-12);sing(e,'bell',T,i,.42,12);
   if(!(b-1)||i==1||i==4)e.a(0,'crash',0,.7);e.a(0,'boom',0,.52);hits(e,'9.....7.9...6.78','taiko',.86);hits(e,'........9.......','crack',.9);hits(e,'9..7..8...7.8.9.','bass',.8,R>38?R-12:R);chord(e,0,'brs',R<37?[R+12,R+19]:[R,R+7],.58,13);if(i%2)hits(e,'............5789','tom',.85)}},
 thaw:{bpm:144,n:16,len:2,bar(e,b){if(!b){e.a(0,'crash',0,.8);e.a(0,'boom',0,.7);e.a(0,'taiko',0,.95);chord(e,0,'choir',[52,59,64,68],.62);chord(e,0,'brs',[40,52,59],.6,14);chord(e,2,'bell',[76,83],.34);e.a(4,'bell',88,.34);e.a(0,'shard',0,.8)}else e.a(0,'ice',64,.4)}},
 // a city is free: the whole tune at last, home in the major
 won:{bpm:144,n:16,len:12,next:32,bar(e,b){sing(e,'choir',A2,b+4,.66);sing(e,'brs',A2,b+4,.52,-12);sing(e,'ice',A2,b+4,.5,0,3);const C={0:[33,57,64],1:[40,52,59],3:[43,55,62],4:[36,55,64],5:[35,54,59],7:[40,52,59,68]}[b];if(C){chord(e,0,'pad',C,.6);e.a(0,'bass',C[0]>38?C[0]-12:C[0],.6);e.a(0,'taiko',0,.8);if(b!=4)e.a(0,'crash',0,.55)}if(b==6)hits(e,'........34455678','taiko',.8);if(!b)e.a(0,'boom',0,.8);if(b==7){chord(e,0,'choir',[52,59,64,68],.66);chord(e,0,'brs',[40,52,59],.5,26);[64,68,71,76,80,83].forEach((m,j)=>e.a(j*2,j>2?'bell':'ice',m,.4));e.a(0,'boom',0,.7)}}},
 // the end of Kilo
 dawn:{bpm:144,n:16,len:24,next:32,bar(e,b){if(b<8){sing(e,'ice',A1,b,.66,0,3);sing(e,'bow',A1,b-4+4*(b>3),b>3?.0:.5)}if(b==0||b==2)chord(e,0,'pad',b?CM:EM,.5);if(b==4)chord(e,0,'pad',AM,.5),e.a(0,'bow',69,.6,12),e.a(12,'bow',66,.55,14);if(b==6)chord(e,0,'pad',BM,.5);if(b==7)hits(e,'3.3.4.4.5.6.7.89','taiko',.8),e.a(0,'rise',0,.6);
   if(b>7)PIECE.won.bar(e,b-8);if(b==19)chord(e,0,'pad',[43,55,62],.5);if(b==17)chord(e,0,'pad',[48,55,64],.5),e.a(0,'ice',76,.4);if(b==19)e.a(0,'ice',74,.4),e.a(8,'ice',71,.36);if(b==21)chord(e,0,'pad',[40,52,59,68],.5),chord(e,0,'ice',[52,64,68,71],.42)}},
 // he goes down
 fell:{bpm:72,n:8,len:7,next:0,bar(e,b){if(!b){e.a(0,'boom',0,.8);e.a(0,'taiko',0,.9);chord(e,0,'brs',[40,41,47],.6,7);chord(e,0,'pad',[40,53],.55)}if(b<5)e.a([4,4,5,6,6][b],'heart',0,.8-.12*b),b<4&&e.a([5,5,6.2,7.4][b],'heart',0,.55-.1*b);if(b==1)e.a(0,'bow',66,.55,5);if(b==2)e.a(0,'bow',64,.5,3),e.a(3,'bow',59,.5,8);if(b==4)e.a(0,'ice',52,.42),e.a(0,'pad',40,.4)}},
 // ---------- the five who run things
 // Kilo: seven to the bar, iron on iron, and the flat fifth
 b0:{bpm:132,n:14,bar(e,b,k){const i=b%8,x=i%4==3;(x?[[0,40],[4,43],[8,41],[11,39]]:[[0,40],[3,40],[4,41],[8,40],[10,46],[12,45]]).forEach(([s,m])=>{e.a(s,'brs',m,.72,s%4?1.6:2.6);e.a(s,'bass',m-12,.75)});hits(e,'9...8...9..7..','taiko',.85);hits(e,x?'....8.....8.9.':'....8.....9...','anvil',.62);hits(e,k>1?'73536353735373':'6.4.5.4.6.4.4.','tick',.95);
   if(!i)e.a(0,'crash',0,.6),e.a(0,'boom',0,.6);if(i%4==0)chord(e,0,'choir',[40,46],.58);if(i==6)e.a(0,'scr',0,.45);if(k>1){hits(e,'..79.7..79.7.7','bass',.55,28);hits(e,'.......9......','crack',.8);if(x)hits(e,'......67577899','tom',.85);sing(e,'choir',[[0,0,64,8],[0,8,65,6],[1,0,70,12],[2,0,69,8],[2,8,65,6],[3,0,64,12]],i%4,.66)}}},
 // Chairman Fabulous: a disco that will not let you leave. Also plays, politely, when the dead start dancing
 b1:{bpm:122,n:16,bar(e,b,k,z=0){const i=b%8,r=[45,45,38,38,41,41,40,40][i]+z,q=[[57,60,64,67],[57,60,64,67],[54,60,62,69],[54,60,62,69],[57,60,64,65],[57,60,64,65],[56,59,62,64],[56,59,62,64]][i];
   if(k)hits(e,'9...9...9...9...','kick',.8);hits(e,i==7?'....9.......9.79':'....9.......9...','clap',.8);hits(e,'..9...9...9...9.','hatO',.95);hits(e,'6353635363536353','tick',.75);const o=r>40?r-12:r;for(let s=0;s<16;s+=2)e.a(s,'bass',s%4?o+12:o,s%4?.6:.72,1.6);if(i%2)e.a(15,'bass',o+7,.6,1);
   for(const s of i%2?[3,6,11,13]:[3,6,10])chord(e,s,'clav',[q[1]+z,q[3]+z],.55,1);if(z&&!k)return;if(i%2==0)chord(e,0,'dstr',[q[0]+z,q[2]+z],.55,2.4),chord(e,3,'dstr',[q[1]+z,q[3]+z],.55,1.6);
   if(k&&!z)sing(e,'dstr',[[0,8,76,6],[0,14,74,2],[1,0,72,6],[1,6,71,2],[1,8,69,8],[2,8,78,6],[2,14,76,2],[3,0,74,4],[3,4,72,4],[3,8,69,4],[4,8,77,6],[4,14,76,2],[5,0,72,8],[6,8,71,4],[6,12,74,4],[7,0,76,6],[7,8,69,1],[7,9,71,1],[7,10,72,1],[7,11,74,1],[7,12,76,1],[7,13,78,1],[7,14,80,2]],i,.66,0,.95);if(!i&&k)e.a(0,'crash',0,.5);if(k>1){e.a(0,'brs',r>43?r:r+12,.6,6);hits(e,'....7.......7..7','crack',.5);if(i==4)e.a(0,'scr',0,.4)}}},
 // Baron Burgundy: a waltz for a mall with nobody in it, and a sale on
 b2:{bpm:174,n:12,bar(e,b,k){const i=b%16,j=i%8,r=[47,47,40,40,43,43,42,47][j],q=[[62,66],[62,66],[64,67],[64,67],[59,62],[59,62],[58,64],[62,66]][j];e.a(0,'org',i%2?r+7-12*(r+7>50):r,.85,3);for(const s of[4,8])chord(e,s,'org',q,.55,2);
   if(i<15)sing(e,i<8?'bell':'org',[[0,0,78,8],[0,8,76,4],[1,0,74,8],[1,8,71,4],[2,0,79,8],[2,8,78,4],[3,0,76,11],[4,0,83,8],[4,8,81,4],[5,0,79,4],[5,4,78,4],[5,8,76,4],[6,0,78,4],[6,4,76,4],[6,8,70,4],[7,0,71,10]],j,i<8?.95:.8,0,.95);if(i==15)e.a(0,'ding',0,.8);
   if(k){hits(e,'9...........','stomp',.8);hits(e,'....7...7...','crack',.42);hits(e,'6...5.4.5.4.','tick',.95);e.a(0,'bass',r>40?r-12:r,.75,6)}if(k>1){hits(e,'9.....7..7..','taiko',.75);if(j%2==0)chord(e,0,'brs',[r<43?r+12:r,q[1]-12],.6,9);if(j==7)hits(e,'....56577889','tom',.85);if(!i)e.a(0,'crash',0,.6);if(i%4==0)e.a(0,'choir',59,.45)}}},
 // Lowball: a slow swinging hustle. He never plays the same price twice
 b3:{bpm:104,n:12,div:3,bar(e,b,k){const i=b%8,up=i==4||i==5?5:i==6?7:0;hits(e,'9.....9..5..','stomp',.95);hits(e,'...9.....9..','clap',.9);if(!k){if(i%2==0)e.a(0,'ding',0,.7);e.a(0,'bass',28,.6,8);return}hits(e,'7.57.57.57.5','tick',.95);
   [0,3,6,9].forEach((s,j)=>e.a(s,'bass',28+up+[0,3,5,j==3&&i%2?6:7][j],.78,2.4));const L=i%4==0?[[0,40],[2,43],[3,45],[5,46],[6,45],[8,43],[9,40]]:i%4==1?[[0,52],[3,50],[5,47],[6,45],[8,43],[9,40]]:i%4==2?[[3,59],[6,58],[8,57]]:[[0,55],[2,52],[3,50],[6,47],[9,46]];for(const[s,m]of L)e.a(s,'twang',m+(i==4||i==5?5:0),s?.62:.72,3.4);
   if(i==7)hits(e,'......5.6789','stomp',.8);if(k>1){hits(e,'5.45.45.45.4','tom',.6);chord(e,0,'brs',[40+up,47+up],.62,4);e.a(8,'brs',43+up,.55,2);hits(e,'...8.....8..','crack',.7);if(!i)e.a(0,'crash',0,.6)}}},
 // Comrade Porkington: a march in his own honour
 b4:{bpm:112,n:16,bar(e,b,k){const i=b%8,[r,f,q]=[[36,43,[55,60,64]],[41,36,[56,60,65]],[43,38,[55,59,65]],[36,43,[55,60,64]],[41,36,[57,60,65]],[44,39,[56,60,63]],[43,38,[55,59,62]],[43,38,[55,59,65]]][i];e.a(0,'tuba',r,1);e.a(8,'tuba',f,.95);for(const s of[4,12])chord(e,s,'brs',q,.32,.8);if(k){for(const s of[2,6,10,14])chord(e,s,'brs',q,.24,.6)}
   hits(e,i%4==3?'9..5.57.9.678789':'9..57.5.9..57.55','snr',.85);sing(e,'brs',[[0,0,67,3],[0,3,67,1],[0,4,72,6],[0,10,71,2],[0,12,74,4],[1,0,72,6],[1,6,68,10],[2,0,67,3],[2,3,69,1],[2,4,71,6],[2,10,74,2],[2,12,77,4],[3,0,76,8],[3,8,72,6],[4,0,69,3],[4,3,69,1],[4,4,77,6],[4,10,76,2],[4,12,74,4],[5,0,75,6],[5,6,72,2],[5,8,68,8],[6,0,71,4],[6,4,74,4],[6,8,79,8],[7,0,77,4],[7,4,74,4],[7,8,71,8]],i,.70,0,.9);if(i%4<2||k>1)sing(e,'bell',[[0,4,72,6],[0,12,74,4],[1,0,72,6],[4,4,77,6],[4,12,74,4],[5,0,75,6]],i,.55,12);
   hits(e,'9.......7.......','taiko',.8);if(!i)e.a(0,'crash',0,.55);if(k>1){hits(e,'7.7.7.7.7.7.7.79','bass',.6,r>38?r-12:r);chord(e,0,'choir',[q[0]-3+3,q[2]],.55,14);hits(e,'....8.......8...','crack',.8);if(i%4==3)hits(e,'........56677889','tom',.85)}}}};
const CALM=/^(walk|rest|won|dawn|fell)$/,FOE=/^b\d$/;
export class Score{
 // c is what the game lets us see: see main.js
 constructor(c){this.c=c;this.B=new Map();this.V=[];this.ev=Array.from({length:18},()=>[]);this.mode='';this.want='';this.bar=this.step=0;this.tn=0;this.k=0;this.hot=0;this.near=0;this.st=0;this.on=true;this.kit=-1;this.lvl=this.pws=null;this.dk=0;this.dl=1;this.lost=0;this.mus=this.snd=1;this.seed=1;this.at=[];this.nx=9;this.w0=this.r0=-1;this.stage={}}
 r(){this.seed=(this.seed*16807)%2147483647;return this.seed/2147483647}
 // everything goes through here on its way out. Gives back the point the clip recorder listens to: the full mix, whatever the phone's volume
 wire(ac,sfx,out){this.ac=ac;this.still=typeof OfflineAudioContext!='undefined'&&ac instanceof OfflineAudioContext;const g=(v,to)=>{const n=ac.createGain();n.gain.value=v;if(to)n.connect(to);return n},lim=this.lim=ac.createDynamicsCompressor();
  // it only touches the loudest moments; the gain before it undoes the lift it adds
  for(const[k,v]of[['threshold',-5],['knee',0],['ratio',20],['attack',.002],['release',.14]])lim[k].value=v;const mx=g(.72,lim);lim.connect(out);this.out=out;this.sg=g(1,mx);sfx.connect(this.sg);
  this.mg=g(1,mx);this.dg=g(1,this.mg);const f=this.lp=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=17e3;f.Q.value=.3;f.connect(this.dg);this.in=g(1,f);this.stg=g(1,this.mg);
  for(let i=0;i<VOICES;i++)this.V.push({g:g(0,i<VOICES-8?this.in:this.stg),s:null,t:0,end:0});
  this.ag=g(1,this.sg);this.wg=g(0,this.ag);const rf=this.rf=ac.createBiquadFilter();rf.type='lowpass';rf.frequency.value=13e3;rf.connect(this.ag);this.rg=g(0,rf);
  if(ac.createStereoPanner)for(let i=0;i<3;i++){const p=ac.createStereoPanner(),l=ac.createBiquadFilter(),q=g(0,l);l.type='lowpass';l.frequency.value=4000;l.connect(p).connect(this.ag);this.at.push({p,l,g:q,s:null,end:0,x:0,z:0,vx:0,vz:0,v:0})}
  this.vol();if(!this.still)this.load(BASE);return lim}
 // ---------- instruments, made in a worker so that no frame has to wait
 load(keys){keys=keys.filter(k=>!this.B.has(k));for(const k of keys)this.B.set(k,null);if(!keys.length)return;this.todo=(this.todo||0)+keys.length;try{if(!this.w){const u=URL.createObjectURL(new Blob(['const mk=('+synth+')();onmessage=e=>{for(const k of e.data){const q=mk(k);postMessage([k,q],q.ch.map(c=>c.buffer))}}'],{type:'text/javascript'}));this.w=new Worker(u);URL.revokeObjectURL(u);const w=this.w;w.onmessage=e=>this.got(...e.data);w.onerror=e=>{e.preventDefault?.();this.slow()}}this.w.postMessage(keys)}catch{this.slow()}}
 // no worker here: one instrument at a time, between frames
 slow(){this.w=null;const mk=synth(),go=()=>{for(const[k,b]of this.B)if(!b){this.got(k,mk(k));setTimeout(go,120);return}};setTimeout(go,60)}
 got(k,q){if(this.B.get(k)===undefined)return this.fin();const b=this.ac.createBuffer(q.ch.length,q.ch[0].length,q.sr);q.ch.forEach((c,i)=>b.copyToChannel(c,i));this.B.set(k,b);this.fin()}
 fin(){if(--this.todo<=0){this.todo=0;this.w?.terminate();this.w=null}}
 // a boss brings his own band, and takes it with him
 band(f){if(f==this.kit)return;this.kit=f;const keep=f<0?[]:KIT[f];for(const k of new Set(KIT.flat()))if(!keep.includes(k)&&!BASE.includes(k))this.B.delete(k);if(f>=0&&!this.still)this.load(keep)}
 // ---------- playing
 pick(i,m){const R=ROOT[i];if(!R)return this.B.get(i);let b=null,d=99;for(const r of R){const x=abs(r-m),q=x<d&&this.B.get(i+':'+r);if(q){d=x;b=q;this.rt=r}}return b}
 // one note. dur in seconds, or 0 to let it ring; ring: a sting, on its own voices, which nothing else can cut off
 note(i,m,v,t,dur=0,ring=0){this.rt=m;const b=this.pick(i,m);if(!b||v<=.004)return;const now=this.ac.currentTime,V=this.V;let o=null;for(let j=ring?VOICES-8:0,n=ring?VOICES:VOICES-8;j<n;j++){const q=V[j];if(q.end<=now){o=q;break}if(q.t<now&&(!o||q.end<o.end))o=q}
  // no voice free: the one nearest its end makes room
  if(!o){this.lost++;return}if(o.end>now){this.cut=(this.cut||0)+1;try{o.s.stop(t)}catch{}}dur=dur||CUT[i]||0;
  const s=this.ac.createBufferSource(),p=o.g.gain,r=i=='scr'?1:2**((m-this.rt)/12);s.buffer=b;if(r!=1&&ROOT[i])s.playbackRate.value=r;p.cancelScheduledValues(o.end>now?now:0);p.setValueAtTime(v*TRIM[i],t);let end=t+b.duration/(ROOT[i]?r:1);if(dur>0&&t+dur<end){const q=dur>.4&&(i=='pad'||i=='choir'||i=='ice')?.16:.07;p.setTargetAtTime(0,t+dur,q);end=min(end,t+dur+q*6)}s.connect(o.g);s.start(t);s.stop(end);o.s=s;o.t=t;o.end=end;this.sum=(this.sum||0)+1}
 a(s,i,m,v,l=0){const j=floor(s);this.ev[min(j,17)].push([i,m,v,l,s-j])}
 hush1(tau=.06,ring=0){const now=this.ac.currentTime;for(let j=0;j<VOICES-(ring?0:8);j++){const o=this.V[j];if(o.end<=now)continue;const p=o.g.gain;p.cancelScheduledValues(now);try{if(o.t>now)o.s.stop(now);else{p.setTargetAtTime(0,now,tau);o.s.stop(now+tau*6)}}catch{}o.end=now+tau*6}for(const e of this.ev)e.length=0}
 go(m,at){this.mode=m;this.bar=this.step=0;this.tn=at;this.sd=0;this.stage.b=null}
 clock(){const now=this.ac.currentTime;if(!this.mode)return;
  // a long hitch: drop what was missed, stay on the grid
  if(this.sd&&this.tn<now-.02){let k=0;const n=PIECE[this.mode].n;while(this.tn<now+.02&&k++<4000){this.tn+=this.sd;if(++this.step>=n){this.step=0;this.bar++}}for(const e of this.ev)e.length=0;this.stage.b=null}
  let guard=0;while(this.mode&&this.tn<now+LOOK&&guard++<64){if(!this.step||this.stage.b===null)this.write();const P=PIECE[this.mode];if(!P)return;for(const[i,m,v,l,f]of this.ev[this.step])this.note(i,m,v,this.tn+f*this.sd,l*this.sd);this.ev[this.step].length=0;this.tn+=this.sd;if(++this.step>=P.n){this.step=0;this.bar++}}}
 write(){let P=PIECE[this.mode];if(!this.step){const urge=/^(fight|b\d)$/.test(this.want)&&(this.mode=='rest'||P.len&&this.bar>=8&&this.mode!='dawn');if(P.len){if(this.bar>=P.len||urge){const n=P.next||0,cut=this.mode=='fell';this.mode=cut&&this.want=='gone'?'':this.want=='gone'?'walk':this.want;this.bar=this.mode=='walk'?n:0}}
   else if(this.want!=this.mode){const o=this.mode,w=this.want;this.bar=0;if(o=='bear')this.mode='thaw';else if((o=='fight'||FOE.test(o)||o=='disco')&&CALM.test(w))this.mode='rest';else this.mode=w;if(w=='gone')this.mode=''}
   if(!(P=PIECE[this.mode]))return;for(const e of this.ev)e.length=0;P.bar(this,this.bar,this.k,this.key||0);
   if(this.dread&&this.mode!='fell'){const h=P.n>>1;for(const s of[0,h]){this.a(s,'heart',0,.75);this.a(s+(P.div==3?1:2),'heart',0,.5)}if(this.bar%4==1&&P.n>=12)this.a(0,'scr',0,.34)}}
  this.stage.b=this.bar;this.sd=60/P.bpm/(P.div||4)}
 // ---------- short pieces that do not wait for the bar
 sting(k){const t=this.ac.currentTime+.04,n=(i,m,v,d,l=0)=>this.note(i,m,v,t+d,l,1);this.duck(.5,k=='power'?1.8:1.3);
  // the game's own four rising notes come first, in G; this is their echo
  if(k=='level'){n('ice',55,.6,.34);n('ice',62,.5,.34);n('bell',79,.55,.36);n('bell',83,.5,.48);n('bell',86,.6,.60);n('choir',67,.34,.30,1.1)}
  if(k=='power'){n('boom',0,.5,0);n('choir',52,.62,0);n('choir',59,.55,0);n('bell',78,.5,.42);n('bell',76,.5,.58);n('bell',83,.6,.74);n('bell',88,.55,.90)}
  if(k=='meet'){n('boom',0,.95,0);n('brs',40,.7,0,1.2);n('brs',41,.62,0,1.2);n('scr',0,.3,0,2);n('taiko',0,.8,.34);n('taiko',0,.6,.62)}}
 // step back for a moment: to is how far, hold how long
 duck(to,hold,at=0){const now=this.ac?.currentTime+at;if(!(now>=0))return;if(now<this.dk&&to>=this.dl&&now+hold<this.dk+.05)return;if(now<this.dk)to=min(to,this.dl);this.dl=to;this.dk=max(this.dk,now+hold);const p=this.dg.gain;p.cancelScheduledValues(now);p.setTargetAtTime(to,now,.035);p.setTargetAtTime(1,this.dk,.28)}
 heard(k,v){if(!this.ac||v<.3||this.mode=='bear'&&!/^(boom|slam)$/.test(k))return;if(/^(pistol|smg|rifle)$/.test(k))this.duck(.68,.14);else if(/^(shotgun|sniper|auto12|battle|launcher)$/.test(k))this.duck(.52,.3);else if(/^(boom|slam|kroar|roar|nova|thunder|diva|coon|pig|speech)$/.test(k))this.duck(.5,.7);else if(k=='siren')this.duck(.4,1.6);else if(k=='hurt')this.duck(.7,.2);else if(k=='snap'&&v>.6)this.duck(.75,.3)}
 voice(sec,at=0){this.duck(.36,sec+.1,at)}
 // ---------- volumes. Old saves have one volume: it stays the volume of everything but the music
 top(){const o=this.c.opt;return max(o.vol,o.mus)}
 vol(){if(!this.ac)return;const o=this.c.opt,t=this.top();if(!this.still&&!this.film)this.out.gain.value=t;this.sg.gain.value=t?o.vol/t:0;this.mg.gain.value=t?o.mus/t*.9:0}
 // so that a slider can be heard while the game is paused
 taste(music){if(!this.ac||this.film)return;const now=this.ac.currentTime;this.awake=performance.now()+1900;this.ac.resume?.();if(performance.now()-(this.tk||0)<260)return;this.tk=performance.now();if(music){this.note('ice',64,.6,now+.03,1.2,1);this.note('ice',71,.5,now+.03,1.2,1)}else if(this.c.snd)this.c.snd('swing')}
 hush(on){this.film=on;if(!this.ac)return;if(on){this.halt();clearTimeout(this.ft);this.ft=setTimeout(()=>this.film&&this.ac.suspend(),700)}else{clearTimeout(this.ft);this.ac.resume()}}
 halt(){this.hush1(.05,1);this.mode='';this.beds(0,0,1);for(const o of this.at)this.quiet(o)}
 quiet(o){const now=this.ac.currentTime;if(o.end>now){o.g.gain.cancelScheduledValues(now);o.g.gain.setTargetAtTime(0,now,.06);try{o.s.stop(now+.4)}catch{}o.end=now+.4}}
 // ---------- once a frame, from the game
 tick(dt){const ac=this.ac,c=this.c;if(!ac||this.film)return;const pn=performance.now(),run=c.run&&this.top()>0;
  if(run!=this.on){this.on=run;if(run){if(!this.still)ac.resume();this.st=0;this.nx=max(this.nx,4)}else{this.halt();this.idle=pn}}
  if(!run){if(!this.still&&ac.state=='running'&&pn-this.idle>900&&pn>(this.awake||0))ac.suspend();return}
  if(ac.state=='suspended'&&!this.still)return;
  if((this.st-=dt)<=0){this.st=.24;this.look(.24);this.city(.24)}if(c.opt.mus>0)this.clock();else if(this.mode){this.hush1(.05,1);this.mode=''}}
 // what is going on, and what it should sound like
 look(dt){const c=this.c,{P,S,Zs,boss:b}=c,now=this.ac.currentTime,T=this.stage;let w='walk',k=0;
  if(!c.inGame){T.f=-1;this.dread=0;this.lvl=null;this.dead=false;this.hot=this.near=0;w=c.quiet?'gone':'walk'}
  else{let th=0,al=0,zz=0;for(const z of Zs.values()){if(z.type>=3||z.pal||z.die)continue;const d=hypot(z.x-P.x,z.z-P.z);if(d>40)continue;if(z.aw){al=1;const v=z.type==2?2.4:z.type==1?1.3:1;if(!(z.fz>0))th+=d<15?v:d<28?v*.45:0}else if(d<20)zz++}
   if(P.reg<1.5&&al)th+=1;const ho=c.ev=='horde';if(ho)th+=5;if(th>=2.8)this.hot=6;else if(this.hot>0){this.hot-=al?dt:dt*3;if(th>=1)this.hot=max(this.hot,2.5);if(this.hot<=0&&!al)this.near=0}
   // nobody left standing: that is the end of it, and it should sound like one
   if(al||zz>5&&this.hot<=0&&!this.near0)this.near=4.5;else this.near-=dt;this.near0=!al&&(this.mode=='fight'||this.mode=='rest');
   // it takes a crowd to bring in the rest of the band, and a while to send them home
   if(th>=7.5)this.big=7;else this.big=(this.big||0)-dt;const mid=th>4.2;
   const f=b&&PIECE['b'+b.f]&&b.act!='sit'&&b.act!='die'&&hypot(b.x-P.x,b.z-P.z)<95?b.f:-1,af=c.area;this.band(f>=0?f:af>=0?af:c.ev=='disco'?1:-1);
   if(f>=0){w='b'+f;k=b.hp<b.max*.5?2:b.act=='dance'||b.act=='deal'?0:1}else if(c.ev=='disco'){w='disco';k=this.hot>0?1:0}else if(this.hot>0){w='fight';k=this.big>0?2:mid?1:0}else if(this.near>0){w='stalk';k=al?1:0}
   const dr=P.down?2:P.hp<c.maxHp*.32?1:0;if(dr!=this.dread){this.dread=dr;this.lp.frequency.setTargetAtTime(dr==2?420:dr?1500:17e3,now,dr?.25:.5)}
   // things that happen once
   if(this.lvl!=null&&S.lvl>this.lvl)this.sting('level');if(this.pws!=null&&this.lvl!=null&&S.pw.length==this.pws+1)this.sting('power');this.lvl=S.lvl;this.pws=S.pw.length;this.dawn=S.won;
   if(c.dead){w='gone';if(!this.dead){this.dead=true;this.hush1(.12);this.lp.frequency.setTargetAtTime(6e3,now,.1);this.go('fell',now+.12);this.want=w;return}}else if(this.dead){this.dead=false;this.hush1(.25);this.mode='';this.hot=this.near=this.big=0;w='walk'}
   if(!c.dead){if(b?.act=='die'&&T.f>=0){this.hush1(.25);this.go(T.f?'won':'dawn',now+1.1);T.f=-1;this.hot=0}
    else if(f>=0&&T.f!=f){T.f=f;this.hush1(.2);this.sting('meet');this.note('rise',0,.75,now+.85,0,1);this.go(w,now+2.52)}else if(f<0&&b?.act!='die')T.f=-1;
    // the bear does not wait for the end of the bar either
    if(c.bear&&!T.r&&!P.down){const P0=PIECE[this.mode],q=this.sd?this.tn+((4-this.step%4)%4)*this.sd:now+.05;T.r=1;if(P0){this.hush1(.10)}this.go('bear',max(now+.05,min(q,now+.5)))}if(!c.bear){if(T.r)this.hot=min(this.hot,.4);T.r=0}if(c.bear){w='bear';if(th<2.8)this.hot=this.big=0}}}
  this.k=k;const o=this.want;this.want=w;if(!this.mode&&w!='gone'&&!(c.dead)){this.go(w,now+.1);if(w=='walk')this.bar=c.inGame?6:7}
  // into a fight: draw breath first, so that it lands on the bar
  if(w=='fight'&&o!='fight'&&(this.mode=='walk'||this.mode=='stalk')&&this.sd){const n=PIECE[this.mode].n,left=this.tn+(n-this.step)*this.sd-now,L=1.6667;if(left<L-.03&&left>.25)this.riseIn(left,L)}}
 riseIn(left,L){const b=this.B.get('rise');if(!b)return;const now=this.ac.currentTime,o=this.V.find((o,j)=>j<VOICES-8&&o.end<=now);if(!o)return;const s=this.ac.createBufferSource(),p=o.g.gain;s.buffer=b;p.cancelScheduledValues(0);p.setValueAtTime(0,now);p.linearRampToValueAtTime(.8*TRIM.rise,now+min(.2,left*.4));s.connect(o.g);s.start(now+.01,L-left+.01);o.s=s;o.t=now;o.end=now+left}
 // ---------- the city: two long loops and, now and then, something far away
 beds(w,r,stop){const now=this.ac.currentTime;for(const[k,g,v]of[['wind',this.wg,w],['rain',this.rg,r]]){const q=k+'S';if(stop||v<=.001){if(this[q]){const s=this[q];this[q]=null;g.gain.setTargetAtTime(0,now,stop?.06:.4);try{s.stop(now+(stop?.4:2.5))}catch{}}}else{if(!this[q]&&this.B.get(k)){const s=this[q]=this.ac.createBufferSource();s.buffer=this.B.get(k);s.loop=true;s.connect(g);s.start(now,rand(0,5))}g.gain.setTargetAtTime(v,now,.5)}}}
 city(dt){const c=this.c,{P,opt}=c,now=this.ac.currentTime;if(!(opt.vol>0))return this.beds(0,0,1);const R=c.rain,wet=R.sn?0:R.a*(1-c.cold),ci=c.city,x=P.x,z=P.z;
  // under an awning or a bridge the rain is somewhere else
  let dry=0;for(let i=0;i<R.A.length&&!dry;i++){const a=R.A[i],b=R.B[i];if(a.z<0)continue;const u=x-a.x,v=z-a.y;if(P.y+1.6<b.z&&abs(u*b.x-v*b.y)<a.z&&abs(u*b.y+v*b.x)<a.w)dry=1}
  const sea=ci==4?cl((z-2230-60)/130):ci||c.lair?0:cl((-60-z)/120);this.sea=sea;this.beds((.20+.12*sea+.12*cl(P.y/8))*(dry?.7:1)*(1-.6*c.cold),wet*(dry?.10:.22));if(dry!=this.dry){this.dry=dry;this.rf.frequency.setTargetAtTime(dry?1700:13e3,now,.25)}
  const C=cos(P.yaw),Q=sin(P.yaw);for(const o of this.at)if(o.end>now){o.x+=o.vx*dt;o.z+=o.vz*dt;const dx=o.x-x,dz=o.z-z,d=hypot(dx,dz)||1;o.p.pan.setTargetAtTime(cl((dx*C-dz*Q)/d*.8,-1,1),now,.15);o.g.gain.setTargetAtTime(o.v*cl(1.25-d/o.far,.0,1),now,.2);o.l.frequency.setTargetAtTime(600+6000*Math.exp(-d/110),now,.3)}
  // not while there is something nearer to listen to
  if(!c.inGame||this.hot>0||FOE.test(this.mode)||this.mode=='bear'||c.dead||(this.nx-=dt)>0)return;this.nx=rand(9,22);const a=rand(0,6.283),at=(r,k=a)=>[x+cos(k)*r,z+sin(k)*r],W={rail:c.rail(x,z)},L=[['moan',1.6]];
  if(!c.lair)L.push(['siren',ci==4?.5:1]);if(wet<.35)L.push(['caw',1]);if(sea>.05)L.push(['horn',.6+sea]);if(W.rail)L.push(['train',1.5]);let q=Math.random()*L.reduce((s,l)=>s+l[1],0),k=L[0][0];for(const l of L){if((q-=l[1])<=0){k=l[0];break}}if(k==this.lastA&&k!='moan')k='moan';this.lastA=k;
  if(k=='moan')this.far('moan:'+(Math.random()*3|0),at(rand(38,65)),.36,90);if(k=='siren'){const p=at(170);this.far('siren',p,.20,300,rand(-9,9),rand(-9,9))}if(k=='caw')this.far('caw:'+(Math.random()*2|0),at(rand(22,45)),.24,70,rand(-6,6),rand(-6,6));if(k=='horn')this.far('horn',[x+rand(-90,90),ci==4?2230+260:-330],.42,460);if(k=='train'){const r=W.rail;this.far('train',[r[0]-r[2]*50,r[1]-r[3]*50],.32,190,r[2]*13,r[3]*13)}}
 far(k,[x,z],v,far,vx=0,vz=0){const now=this.ac.currentTime,b=this.B.get(k),o=this.at.find(o=>o.end<=now);if(!b||!o)return false;const s=this.ac.createBufferSource();s.buffer=b;o.g.gain.cancelScheduledValues(0);o.g.gain.value=0;s.connect(o.g);s.start(now+.05);Object.assign(o,{x,z,vx,vz,v,far,s,k,end:now+b.duration});this.nA=(this.nA||0)+1;return true}
}
// the dance event is the Chairman's band on a night off, moved into the key of the rest
PIECE.disco={bpm:122,n:16,bar(e,b,k){PIECE.b1.bar(e,b,1,-5);if(k)hits(e,'....7.......7...','crack',.4)}};
// the nearest piece of SkyTrain line within earshot: [x, z, which way it runs]. Downtown it is under the street, so only the stations count
export const railAt=(W3,x,z)=>{const g=W3.regionAt(x,z);let b=null,d=g?150:95;if(g)for(const l of W3.CITY[g-1].rail)for(let i=1;i<l.length;i++){const q=hypot(l[i][0]-x,l[i][1]-z);if(q<d){const X=l[i][0]-l[i-1][0],Z=l[i][1]-l[i-1][1],n=hypot(X,Z)||1;d=q;b=[l[i][0],l[i][1],X/n,Z/n]}}else if(!W3.arenaAt(x,z,20))for(const s of W3.STN){const q=hypot(s.x-x,s.z-z);if(q<d){d=q;b=[s.x,s.z,1,0]}}return b};
export const _={PIECE,BASE,KIT,ROOT,TRIM,VOICES,LOOK};
