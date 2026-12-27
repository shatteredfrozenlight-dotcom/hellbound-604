from shot import *
BOT="""(maxT)=>{__fb.setGun('rifle');const f=__fb,P=f.P,W=f.W3,G=W.G,log=[],N=G.w*G.h;let cop=new Int16Array(N),goal=null,lastG='',t=0,deaths=0,lv=f.S.lvl,acts={},hurt0=0,maxZ=0,rigless=0;const t0=performance.now();let i=0,stuck=0,px=P.x,pz=P.z;
 const step=()=>{f.frame(.04);t+=.04;i++};
 while(t<maxT){if(f.offer)f.choose(0);if(f.dead){deaths++;document.querySelector('#again').click();}
  if(f.offer?.deal)f.choose(2);if(f.S.won){log.push(['WON',t|0]);break}
  if(f.ramps().length){f.stick.x=f.stick.y=0;step();continue}const L=f.labs.filter(l=>!l.done);let g;if(f.S.lvl>=f.D.GATE)g=W.inDock(P.x,P.z,-3)?{x:W.LAIR.x,z:W.LAIR.z,k:'dock'}:{x:W.GATE.x+6,z:W.GATE.z,k:'gate'};else if(L.length){const l=L.sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0],v=l.v.find(v=>v.hp>0);g={x:l.x,z:l.z,k:'lab'+l.n,v}}else{let q=null,qd=1e9;for(const z of f.Zs.values()){if(z.pal)continue;const d=Math.hypot(z.x-P.x,z.z-P.z);if(d<qd){qd=d;q=z}}g=q?{x:q.x,z:q.z,k:'r'+q.id}:{x:4,z:2,k:'h'}}
  if(g.k!=lastG||i%250==0){lastG=g.k;W.flow([g],9999);cop.set(W.field)}
  let b=null,bd=1e9;for(const z of f.Zs.values()){if(z.act=='sit'||z.act=='die'||z.type==4||z.pal)continue;const d=Math.hypot(z.x-P.x,z.z-P.z)-(z.type==3?1.7:0);if(d<bd){bd=d;b=z}}if(g.v&&Math.hypot(g.v.x-P.x,g.v.z-P.z)<9&&bd>3.5){b=g.v;bd=Math.hypot(b.x-P.x,b.z-P.z)-.5}
  f.stick.x=f.stick.y=0;f.mb[0]=0;f.keys.clear();
  if(b&&bd<(b.type==3?40:9)){P.yaw=Math.atan2(-(b.x-P.x),-(b.z-P.z));const fr=b.fz>0;const mel=bd<3.4;P.wep=mel||(P.ammo+P.res<=0)?0:1;P.pitch=mel?0:Math.atan2((b.type==3?2.4:1.0)-1.66,bd);f.mb[0]=1;P.click=1;if(b.type==3){if(fr)f.stick.y=bd>2?-1:0;else if(bd<9)f.stick.y=1;f.stick.x=Math.sin(t*.7)>0?1:-1;if(b.act=='slam'&&b.q>.58)f.keys.add('Space')}else if(!mel&&b.box==null&&P.wep)f.stick.y=0;else if(bd>2.2)f.stick.y=-1;if(bd<5)f.ability();if(P.ult>=1&&(bd<8))f.ultimate();acts[b.act||'-']=(acts[b.act||'-']||0)+1}
  else{const k=Math.floor((P.z-G.z0)/2)*G.w+Math.floor((P.x-G.x0)/2),ci=k%G.w,cj=(k/G.w)|0;let bv=cop[k]<0?9999:cop[k],bx=0,bz=0;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const v=cop[(cj+c)*G.w+ci+a];if(v>=0&&v<bv&&(!a||!c||(cop[cj*G.w+ci+a]>=0&&cop[(cj+c)*G.w+ci]>=0))){bv=v;bx=G.x0+(ci+a+.5)*2-P.x;bz=G.z0+(cj+c+.5)*2-P.z}}if(bx||bz){P.yaw=Math.atan2(-bx,-bz);f.stick.y=-1;f.stick.run=true}else if(f.S.lvl>=f.D.GATE){P.yaw=-1.57;f.stick.y=-1}}
  step();if(i%100==0){if(Math.hypot(P.x-px,P.z-pz)<.3&&bd>9)stuck++;px=P.x;pz=P.z;maxZ=Math.max(maxZ,f.Zs.size);rigless+=[...f.Zs.values()].filter(z=>z.type<3&&!z.rig).length}
  if(f.S.lvl!=lv){lv=f.S.lvl;log.push([lv,(t/60).toFixed(1)+'m','k'+f.S.kills,'labs'+f.S.labs.length,'d'+deaths,f.load.gun])}if(f.boss&&i%500==0&&W.inDock(P.x,P.z))log.push(['boss',f.boss.hp|0,'hp'+(P.hp|0),(t/60).toFixed(1)])}
 return{log,deaths,stuck,acts,maxZ,rigless,ms:((performance.now()-t0)/i).toFixed(2),pos:[P.x|0,P.z|0],caches:f.S.caches.length,xp:f.S.xp,inf:f.S.inf.map(Math.round),up:f.S.up,nan:!isFinite(P.x)}}"""
# the whole game, level 1 to Kilo, in stages of five minutes. An optional number sets how many minutes to allow
import sys
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=mk(b,'low');g.click('#go');T=0;won=False
 while T<60*int((sys.argv+['150'])[1]) and not won:
  r=g.evaluate('('+BOT+')(300)');T+=300;won=g.evaluate("__fb.S.won");print('minute',T//60,g.evaluate("(({lvl,kills,pw,jobs,labs})=>({lvl,kills,powers:pw.length,jobs,labs:labs.length}))(__fb.S)"),'deaths',r['deaths'],'stuck',r['stuck'],'ms a step',r['ms'],[q for q in r['log'] if q[0] in(2,10,25,'boss','WON')],flush=True)
 fr(g,200);sh(g,'win');b.close();sys.exit(0 if won else 1)
