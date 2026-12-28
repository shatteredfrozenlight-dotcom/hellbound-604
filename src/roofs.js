// What stands on the roofs, and so what the skyline is made of. Worked out from the building's own number: it never touches the dice that lay out the streets
const {floor,max,min,PI}=Math;
export function roof(k,m,sd,x,z,w,h,d,y,D){const{box,cyl,cone,beam}=k;let s=sd*7919+floor(w*31)*13+floor(h*7);for(let i=0;i<3;i++)s=s*16807%2147483647;const r=()=>(s=s*16807%2147483647)/2147483647,at=(a,q)=>[x+(r()-.5)*(w-q)*.8*a,z+(r()-.5)*(d-q)*.8*a],T=y+h+.4,wood='#6a4a34',grey='#7f8482';
 if(min(w,d)<5)return;
 if(m=='brick'){
  // chimneys, a stair head, and here and there a cedar water tank on legs
  for(let i=0;i<1+floor(r()*2);i++){const e=r()<.5?-1:1,Z=z+(r()-.5)*d*.7;box('flat',x+e*(w/2-.7),T-.2,Z,.7,1.9,1.1,'#7a4a3a');box('flat',x+e*(w/2-.7),T+1.6,Z,.86,.16,1.26,'#5c5148');cyl('flat',x+e*(w/2-.7),T+1.75,Z,.12,.14,.4,'#8a4a34',6)}
  if(w*d>90){const[a,b]=at(.6,3);box('flat',a,T-.3,b,2.2,2.6,2.8,'#6f675d');box('metal',a,T-.2,b+1.42,.9,2,.06,'#3a3f42')}
  if(h>12&&r()<(D<1?.42:.16)){const[a,b]=at(.55,3);for(const p of[-.9,.9])for(const q of[-.9,.9])box('metal',a+p,T-.2,b+q,.13,2.6,.13,'#33302c');cyl('flat',a,T+2.3,b,1.45,1.5,2.6,wood,14);for(const g of[2.6,3.5,4.4])cyl('metal',a,T+g,b,1.53,1.53,.07,'#2c2a28',14);cone('flat',a,T+4.9,b,1.7,1.1,'#4a3a2e',14)}
 }else if(h>16){
  // plant rooms, cooling towers, masts
  const g=min(w,d);if(r()<.6)for(let i=0;i<2;i++){const[a,b]=at(.8,3);box('metal',a,T-.1,b,2.6,1.9,2.2,grey);cyl('metal',a,T+1.8,b,.85,.95,.5,'#54595a',12)}
  if(h>30&&r()<.38){const[a,b]=at(.3,2),q=6+r()*9;cyl('metal',a,T,b,.07,.22,q,'#c9cdcd',6);box('metal',a,T+q*.6,b,1.3,.08,.08,'#c9cdcd');cyl('glow',a,T+q,b,.22,.22,.35,'#ff3b2f',6)}
  if(r()<.45){// a crown: a screen round the top, or a slanted cap
   if(r()<.5)for(const[a,b,p,q]of[[0,1,w,.2],[0,-1,w,.2],[1,0,.2,d],[-1,0,.2,d]])box('metal',x+a*(w/2-.3),T-.3,z+b*(d/2-.3),p*.96,2.7,q*.96,m=='glass'?'#9fb0b6':'#a39c90');else{box('metal',x,T,z,w*.72,3.4,d*.72,m=='glass'?'#8fa2aa':'#8a8478',0,1,null,[1,.35]);box('glow',x,T+.02,z,w*.725,.16,d*.725,'#ffd9a0',0,.9)}}
 }else if(w*d>60){for(let i=0;i<2;i++){const[a,b]=at(.8,3);box('metal',a,T-.1,b,1.9,1.1,1.5,grey);cyl('metal',a,T+1,b,.45,.45,.14,'#4a4f50',10)}const[a,b]=at(.7,2);cyl('metal',a,T,b,.18,.18,1.1,'#9aa0a0',8)}}
