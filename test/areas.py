# A bot rides to each area, clears the crowd and fights the boss at its suggested level. Usage: areas.py [1,2,3,4] [shots]
import sys
from shot import *
BOT="""([i,lv,maxT,snapAct])=>{const f=__fb,P=f.P,W=f.W3,A=W.AR[i],R=window.R_??={};if(R.i!=i){Object.assign(R,{i,t:0,deaths:0,acts:{},log:[],t0:0,dealt:{},min:1e9,ok:0,bad:0,n:0});}
 while(R.t<maxT){R.n++;const b=f.boss,D=Math.hypot;if(f.dead){R.deaths++;R.log.push(['died',R.t|0,b?Math.round(b.hp/b.max*100)+'%':'crowd']);document.querySelector('#again').click();}
  if(f.offer){if(f.offer.deal){if(!R.w)R.w=R.t;if(R.t-R.w>1.2){const k=(Math.random()*3)|0;R.dealt[f.offer[k].t]=(R.dealt[f.offer[k].t]||0)+1;f.choose(k);R.w=0}}else f.choose(0)}
  if(b&&!R.t0){R.t0=R.t;R.log.push(['boss in',R.t|0,Math.round(b.max)])}
  if(f.arDone==i){R.log.push(['WON',R.t|0,'fight '+Math.round(R.t-R.t0)+' s']);R.won=1;break}
  let z=null,bd=1e9;for(const q of f.Zs.values()){if(q.act=='die'||q.type==4||q.pal)continue;const d=D(q.x-P.x,q.z-P.z)-(q.type==3?1.7:0);if(d<bd){bd=d;z=q}}if(b&&(bd>4||b.act=='stun'||b.act=='tax')){z=b;bd=D(b.x-P.x,b.z-P.z)-1.7}
  if(P.ammo+P.res<=0){const k=f.D.GORD.find(k=>k!=f.load.gun&&!(P.am2[k]&&P.am2[k][0]+P.am2[k][1]<=0));if(k)f.setGun(k)}f.stick.x=f.stick.y=0;f.mb[0]=0;f.keys.clear();const dn=f.hz.find(h=>h.k=='dance'&&h.t<0&&h.t>-h.d);
  if(z){P.yaw=Math.atan2(-(z.x-P.x),-(z.z-P.z));const mel=bd<3&&!(z==b&&b.act!='stun');P.wep=mel||P.ammo+P.res<=0?0:1;P.pitch=mel?0:Math.atan2((z.type==3?2.6:1.1)-1.66,Math.max(bd,1));f.mb[0]=1;P.click=1;
   if(z==b){f.stick.x=Math.sin(R.t*.6)>0?1:-1;f.stick.y=b.act=='stun'?(bd>2?-1:0):bd<9?1:bd>17?-1:0;const h=f.hz.find(h=>h.k=='slam'&&h.t>0&&!h.hit&&Math.abs(D(P.x-h.x,P.z-h.z)-(3+h.t/h.life*12)-1)<2.6);if(h)f.keys.add('Space')}else f.stick.y=bd>2.2?-1:0;if(bd<5)f.ability();if(P.ult>=1&&bd<9)f.ultimate()}
  if(!dn&&z==b&&b&&b.act!='stun'){let g=null,gd=26;for(const o of f.drops){const d=D(o.x-P.x,o.z-P.z);if(d<gd&&(o.hp?P.hp<90:P.res<90)){gd=d;g=o}}if(g){const s=Math.sin(P.yaw),k=Math.cos(P.yaw),dx=(g.x-P.x)/gd,dz=(g.z-P.z)/gd;f.stick.x=dx*k-dz*s;f.stick.y=dx*s+dz*k}}
  if(dn){let q=null,qd=1e9;for(let a=-6;a<=6;a+=.5)for(let c=-6;c<=6;c+=.5){const x=P.x+a,y=P.z+c;if(D(x-A.x,y-A.z)>29||W.tileAt(x,y,dn.s)!=dn.c||W.tileAt(x+.6,y,dn.s)!=dn.c||W.tileAt(x-.6,y,dn.s)!=dn.c||W.solidAt(x,y))continue;const d=D(a,c);if(d<qd){qd=d;q=[a,c]}}if(!q)q=[A.x-P.x,A.z-P.z];const l=D(...q)||1,s=Math.sin(P.yaw),k=Math.cos(P.yaw),dx=q[0]/l,dz=q[1]/l;if(l>.35){f.stick.x=dx*k-dz*s;f.stick.y=dx*s+dz*k}else f.stick.x=f.stick.y=0}
  const a0=b?.act;f.frame(.04);R.t+=.04;if(b){R.min=Math.min(R.min,b.hp/b.max);if(b.act&&b.act!=a0)R.acts[b.act]=(R.acts[b.act]||0)+1;if(snapAct&&b.act==snapAct&&b.q>(snapAct=='dance'?.3:.45))return{snap:1}}
  if(!isFinite(P.x))return{nan:1}}
 return{won:!!R.won,t:R.t|0,deaths:R.deaths,log:R.log,acts:R.acts,deals:R.dealt,min:+R.min.toFixed(2),xp:f.S.xp,lvl:f.S.lvl,bs:f.S.bs,up:f.S.up}}"""
LV={1:6,2:17,3:28,4:39}
if __name__=='__main__':
 which=[int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '1,2,3,4').split(',')];snaps=len(sys.argv)>2
 with sync_playwright() as p:
  b=p.chromium.launch(args=A)
  for i in which:
   g=mk(b,'med' if snaps else 'low');g.click('#go');lv=LV[i];g.evaluate("([l,u])=>{__fb.setS({lvl:l,up:{gun:u,melee:u,hp:u}});__fb.P.hp=1e3;__fb.setGun('rifle')}",[lv,[0,0,1,2,3][i]]);g.evaluate('i=>__fb.ride(i)',i)
   if snaps:
    for a in {1:['dance','stun'],2:['sale','charge'],3:['deal','throw'],4:['tax','bounce']}[i]:
     r=g.evaluate('('+BOT+')',[i,lv,240,a])
     if r.get('snap'):sh(g,f'F{i}{a}');print(i,a,'ok')
     else:print(i,a,r)
   r=g.evaluate('('+BOT+')',[i,lv,420,None]);print(i,r)
   g.evaluate("for(let k=0;k<90;k++)__fb.frame(.04)");g.wait_for_timeout(2700);fr(g,5);print('  after:',g.evaluate("[__fb.S.bs,__fb.S.up,document.querySelector('#stn').hidden,document.querySelector('#stn').innerText,document.querySelector('#card').innerText]"))
   if snaps:sh(g,f'F{i}won')
   g.close()
  b.close()
