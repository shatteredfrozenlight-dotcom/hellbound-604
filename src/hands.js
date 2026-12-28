// What your own hands do in first person besides aiming: the weapon has weight. It trails the view when you turn, tips when you sidestep, lifts and
// drops when you jump and land, comes in close when you sprint, and rises and falls as you breathe. Added to the whole pair of hands at once,
// and almost gone when you look down the sights, so that it never moves where a bullet goes.
const cl=(v,a,b)=>v<a?a:v>b?b:v,N=6,x=new Float32Array(N),v=new Float32Array(N),w=new Float32Array(N);let t=0,ly=0,lp=0,lvy=0,lst=0,lf=0,ls=0,run=0,tired=0,on=0,yr=0,pr=0;
// g: the group both hands hang in. P: the player. a: how far down the sights (0..1). calm: the player asked for less movement
export function sway(g,P,dt,a,calm){dt=cl(dt,.001,.05);if(!g.visible){on=0;return}const first=!on;on=1;t+=dt;const wr=d=>Math.atan2(Math.sin(d),Math.cos(d)),y=wr(P.yaw-ly)/dt,p=(P.pitch-lp)/dt;ly=P.yaw;lp=P.pitch;if(first){x.fill(0);v.fill(0);yr=pr=0;lst=P.stp;lvy=P.vy;return}
 const k=1-Math.exp(-dt*22);yr+=(cl(y,-7,7)-yr)*k;pr+=(cl(p,-5,5)-pr)*k;const s=Math.sin(P.yaw),c=Math.cos(P.yaw),f=-s*P.vx-c*P.vz,d=c*P.vx-s*P.vz,af=cl((f-lf)/dt,-50,50),ad=cl((d-ls)/dt,-50,50),gun=P.wep==1,busy=gun?P.rel>0||P.mf>0||P.cb>0:!!P.vs;lf=f;ls=d;
 run+=((P.run&&P.spd>6&&!busy&&!(a>.05)?1:0)-run)*(1-Math.exp(-dt*(busy?20:8)));tired+=(cl(P.spd/9,0,1)-tired)*(1-Math.exp(-dt*(P.spd>5?.5:.2)));const h=busy&&!gun?.35:1,b=t*(1.5+1.6*tired),br=.0032+.006*tired,B=P.bob||0,m=cl(P.spd/6,0,1.4),up=P.y>(P.fl||0)+.05?1:0;
 // where it wants to be: right, up, back; tip, turn, roll
 w[0]=-d*.0022+run*(gun?-.045:-.02)-.004*Math.sin(b*.5)+Math.sin(B)*.007*m*run;
 w[1]=-cl(P.vy,-9,7)*.0042*up+Math.sin(b)*br-run*(gun?.030:.045)-Math.abs(Math.cos(B))*.012*run;
 w[2]=af*.00075+run*.03;
 w[3]=cl(-pr*.016,-.09,.09)+cl(P.vy,-9,7)*.008*up+Math.cos(b)*br*.9+run*(gun?-.05:-.04);
 w[4]=cl(-yr*.020,-.12,.12)+run*(gun?.34:.10)+Math.sin(B)*.03*run;
 w[5]=cl(yr*.012,-.07,.07)-d*.0075-ad*.0004+run*(gun?.20:.10)+Math.sin(B)*.022*m;
 // each footfall, and the landing after a jump, arrives as a knock and not as a wave
 if(P.stp!==lst){lst=P.stp;if(P.spd>1){v[1]-=.055*m;v[3]-=.10*m;v[5]+=(P.stp%2?1:-1)*.07*m}}if(lvy<-2&&P.vy>=0&&!up){const q=cl(-lvy/9,0,1.2);v[1]-=.62*q;v[3]-=1.15*q;v[5]+=.25*q}lvy=P.vy;
 const q=(1-.92*a)*(calm?.45:1);for(let n=0;n<2;n++){const e=dt/2;for(let i=0;i<N;i++){v[i]+=((w[i]*h-x[i])*170-v[i]*17)*e;x[i]+=v[i]*e}}
 g.position.set(x[0]*q,x[1]*q,x[2]*q);g.rotation.set(x[3]*q,x[4]*q,x[5]*q)}
