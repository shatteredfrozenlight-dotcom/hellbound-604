export const MELEE={
 longsword:{name:'Runic longsword',dmg:52,reach:3.1,arc:1.0,time:.42,note:'Balanced. Clean three-hit chain.'},
 katana:{name:'Katana',dmg:38,reach:2.9,arc:.9,time:.29,note:'Fast cuts, short windup.'},
 axe:{name:'Splitting axe',dmg:88,reach:2.7,arc:.8,time:.66,note:'Slow. Cracks brutes open.'},
 stick:{name:'Hockey stick',dmg:34,reach:3.5,arc:1.35,time:.4,push:3,note:'Widest sweep, sends them flying.'}};
// the four-hit chain: slash, backhand, rising cut, spinning finisher
export const CHAIN=[{k:0,d:1,t:1,r:0,a:0,p:1},{k:1,d:1.15,t:.88,r:.1,a:0,p:1},{k:3,d:1.5,t:1.05,r:.3,a:.15,p:1.4},{k:4,d:2.7,t:1.6,r:1,a:3.2,p:2.6,fin:1}];
export const EDGE={
 frost:{name:'Frost edge',note:'Every hit chills. Three hits freeze.',chill:.36},
 heavy:{name:'Weighted',note:'+35% damage, 15% slower.',dmg:1.35,time:1.15},
 leech:{name:'Bloodletter',note:'Heal 3 per enemy hit.',heal:3}};
export const GUNS={
 pistol:{name:'Service pistol',lvl:1,dmg:36,rpm:330,mag:15,res:90,spread:.008,pel:1,reload:1.2,fov:52,loud:26,note:'9 mm sidearm. Semi-auto, quick to reload.'},
 shotgun:{name:'Pump shotgun',lvl:2,dmg:21,rpm:72,mag:7,res:42,spread:.055,pel:9,reload:2.2,push:2,fov:56,loud:34,note:'12 gauge. Clears a doorway, one pump at a time.'},
 smg:{name:'Submachine gun',lvl:4,dmg:44,rpm:520,mag:30,res:150,spread:.011,pel:1,reload:1.7,fov:46,loud:22,note:'9 mm, semi-auto. As fast as you can tap.'},
 sniper:{name:'Sniper rifle',lvl:6,dmg:330,rpm:46,mag:5,res:35,spread:.0008,hip:.05,pel:1,reload:2.6,pierce:5,fov:13,scope:1,loud:46,note:'.338 bolt action. Goes through a whole line of them.'},
 rifle:{name:'Service rifle',lvl:8,dmg:50,rpm:720,mag:30,res:210,spread:.013,pel:1,reload:2,auto:1,scope:2,fov:24,loud:38,note:'5.56, fully automatic. Hold it down.'}};
export const GORD=['pistol','shotgun','smg','sniper','rifle'];
export const GMOD={
 ext:{name:'Extended mag',note:'+50% magazine.',mag:1.5},
 hollow:{name:'Hollow point',note:'+25% damage.',dmg:1.25},
 cryo:{name:'Cryo rounds',note:'Each hit chills.',chill:.14}};
export const ABIL={
 claw:{name:'Bear claw',cd:7,note:'The bear rakes everything in front of you.'},
 wall:{name:'Ice wall',cd:12,note:'Raise a barrier that blocks the horde for 9 s.'},
 dash:{name:'Frost dash',cd:5,note:'Slide through enemies and freeze them.'}};
export const ULT={
 wide:{name:'Whiteout',r:32,dur:5,note:'32 m radius, frozen 5 s.'},
 deep:{name:'Deep freeze',r:22,dur:9,note:'22 m radius, frozen 9 s.'},
 burst:{name:'Shatterpoint',r:20,dur:6,dmg:90,note:'20 m radius, and the cold itself wounds.'}};
export const COATS={'Tactical black':'#1b2026','Harbour navy':'#1c3150','Cedar':'#4a2f22','Rescue red':'#8c1d22','Glacier white':'#b9c7cf','Rainforest':'#23402f'};
export const HAIRS={'Sandy':'#7d5a3c','Black':'#1b191b','Auburn':'#6b2c1c','Frost white':'#c3d2dc'};
export const AURAS={'Polar blue':'#6cc8ff','Glacier teal':'#5ff0dc','Aurora green':'#7dffa0','Violet ice':'#b79bff'};
export const DEF={name:'Bear',melee:'longsword',edge:'frost',gun:'pistol',gmod:'ext',abil:'claw',ult:'deep',coat:'Tactical black',hair:'Sandy',aura:'Polar blue',patch:true};
export const UPS=[
 {k:'melee',t:'Sharpened steel',d:'+20% blade damage'},{k:'gun',t:'Hot loads',d:'+20% gun damage'},
 {k:'hp',t:'Thick hide',d:'+25 max health and a full heal'},{k:'spd',t:'Seawall runner',d:'+10% move speed'},
 {k:'aura',t:'Colder still',d:'+1.5 m cold aura'},{k:'ult',t:'Restless bear',d:'Absolute Zero charges 30% faster'},
 {k:'cd',t:'Second wind',d:'Ability cooldown -20%'},{k:'ammo',t:'Resupply',d:'Refill ammo, +25% reserve'}];
export const ZT=[
 {n:'walker',hp:85,sp:1.9,dmg:9,s:1,r:.42,xp:9},
 {n:'runner',hp:55,sp:5.1,dmg:7,s:.98,r:.38,xp:14},
 {n:'brute',hp:420,sp:2.3,dmg:24,s:1.5,r:.75,xp:45},
 {n:'kilo',hp:11000,sp:3.6,dmg:30,s:2.7,r:1.9,xp:0}];
export const MAXL=10,need=l=>90+80*l;
