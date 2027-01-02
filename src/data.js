export const MELEE={
 longsword:{name:'Runic longsword',dmg:52,reach:3.1,arc:1.0,time:.42,note:'Balanced. Steady through all four hits.'},
 katana:{name:'Katana',dmg:38,reach:2.9,arc:.9,time:.29,note:'Fast cuts, short windup.'},
 axe:{name:'Splitting axe',dmg:88,reach:2.7,arc:.8,time:.66,note:'Slow. Cracks brutes open.'},
 stick:{name:'Hockey stick',dmg:34,reach:3.5,arc:1.35,time:.4,push:3,note:'Widest sweep, sends them flying.'}};
// the five-hit chain: slash, backhand, rising cut, whirl, and the leaping finisher. Each throws force past the blade: w how far it flies,
// f its share of the swing's damage, h half its width
export const CHAIN=[{k:0,d:1,t:1,r:0,a:0,p:1,w:5.5,f:.35,h:1.5},{k:1,d:1.1,t:.88,r:.1,a:0,p:1,w:6.5,f:.4,h:1.6},{k:3,d:1.35,t:1.05,r:.3,a:.15,p:1.4,w:8.5,f:.5,h:1.1},{k:4,d:1.7,t:1.35,r:.8,a:3.2,p:2,w:5,f:.5,ring:1},{k:5,d:3.4,t:2,r:1.6,a:.3,p:3.2,w:11,f:.75,h:1.9,fin:1}];
export const EDGE={
 frost:{name:'Frost edge',note:'Every hit chills. Three hits freeze.',chill:.36},
 heavy:{name:'Weighted',note:'+35% damage, 15% slower.',dmg:1.35,time:1.15},
 leech:{name:'Bloodletter',note:'Heal 3 per enemy hit.',heal:3}};
// Real ballistics. v0 muzzle speed m/s, m projectile mass kg, kd speed lost per metre (drag), kg loaded weight,
// acc mechanical spread rad, hip extra aim error from the hip, rec muzzle climb rad, zero sighted distance m,
// rl tactical reload s, re reload from empty s (rack the action), shell seconds per shell, stop energy lost per body J,
// ap goes through soft armour
export const GUNS={
 pistol:{name:'Service pistol',dmg:38,rpm:330,mag:15,res:75,v0:375,m:.008,kd:.0032,kg:.85,acc:.003,hip:.02,rec:.026,zero:25,pel:1,rl:1.7,re:2.1,stop:480,fov:52,loud:28,note:'9 mm, 375 m/s. Light and quick to draw. Police vests stop it.'},
 shotgun:{name:'Pump shotgun',dmg:19,rpm:72,mag:7,res:35,v0:400,m:.0035,kd:.0105,kg:3.6,acc:.021,hip:.018,rec:.038,zero:25,pel:9,shell:.55,stop:400,push:.9,fov:56,loud:38,note:'12 gauge, nine 00 pellets a shell. Deadly close, weak past 30 m. Loads one shell at a time.'},
 smg:{name:'Submachine gun',dmg:42,rpm:520,mag:30,res:120,v0:400,m:.008,kd:.0032,kg:2.9,acc:.0024,hip:.017,rec:.0095,zero:50,pel:1,rl:2.3,re:2.8,stop:480,fov:46,loud:26,note:'9 mm, 400 m/s, semi-auto. Barely kicks. Police vests stop it.'},
 sniper:{name:'Sniper rifle',dmg:340,rpm:46,mag:5,res:30,v0:900,m:.0162,kd:.0006,kg:7.3,acc:.00025,hip:.06,rec:.042,zero:100,pel:1,rl:3,re:3.6,stop:1400,push:2,ap:1,fov:13,scope:1,loud:54,note:'.338 bolt action, 900 m/s. Passes through several bodies. Heavy and slow to bring up.'},
 rifle:{name:'Service rifle',dmg:62,rpm:700,mag:30,res:150,v0:920,m:.004,kd:.0012,kg:3.9,acc:.0012,hip:.02,rec:.014,zero:100,pel:1,rl:2.5,re:3,stop:1100,ap:1,auto:1,scope:2,fov:24,loud:44,note:'5.56, 920 m/s, fully automatic. Punches through vests. Climbs if you hold it down.'},
 auto12:{name:'Breacher 12',snr:.93,dmg:17,rpm:270,mag:10,res:40,v0:400,m:.0035,kd:.0105,kg:4.6,acc:.026,hip:.02,rec:.034,zero:25,pel:9,stop:400,push:.75,fov:50,loud:40,big:1,rl:2.6,re:3.2,note:'12 gauge, semi-auto, ten in a box magazine. As fast as you can pull the trigger. Kicks hard and empties quickly.'},
 battle:{name:'C1 battle rifle',snr:.78,dmg:128,rpm:330,mag:20,res:80,v0:840,m:.0095,kd:.00085,kg:4.9,acc:.0009,hip:.026,rec:.030,zero:100,pel:1,rl:2.6,re:3.2,stop:900,push:1.3,ap:1,scope:2,fov:24,loud:50,gib:1,note:'7.62, 840 m/s, semi-auto. One shot, one body, and often the one behind it.'},
 // blast: how far it reaches in metres, the damage at the middle, how big it looks
 launcher:{name:'40 mm launcher',dmg:0,rpm:110,mag:6,res:12,v0:62,m:.23,kd:.0012,kg:6,acc:.004,hip:.018,rec:.05,zero:20,pel:1,shell:.62,stop:9999,fov:52,loud:46,big:1,nade:1,fix:1,blast:[6.8,330,.95],note:'Six high-explosive grenades in a turning drum. They drop as they fly. Cars, windows and crowds do not survive it. Neither do you, up close.'}};
export const GORD=['pistol','shotgun','auto12','smg','rifle','battle','sniper','launcher'];
export const GMOD={
 ext:{name:'Extended mag',note:'+50% magazine.',mag:1.5},
 hollow:{name:'Hollow point',note:'+25% damage. Stops in the first body, worse against vests.',dmg:1.25,hp:1},
 cryo:{name:'Cryo rounds',note:'Each hit chills.',chill:.14}};
export const ABIL={
 claw:{name:'Bear claw',cd:7,note:'The bear rakes everything in front of you.'},
 wall:{name:'Ice wall',cd:12,note:'Raise a barrier that blocks the horde for 9 s.'},
 dash:{name:'Frost dash',cd:5,note:'Slide through enemies and freeze them.'},
 storm:{name:'Blizzard',cd:14,lv:9,note:'A storm rolls down the street, drags them in and freezes them.'},
 spears:{name:'Ice spears',cd:8,lv:18,note:'Five spears find the five nearest targets.'},
 leap:{name:'Bear leap',cd:9,lv:30,note:'Leap over the crowd and bring the bear down on it.'}};
// ---- spirit powers: pick one of three at each of these levels. They are always on, and yours for good
export const PWAT=[2,6,11,15,20,26,32,38,44];
export const PW={
 orbit:{t:'Winter blades',d:'Three blades of ice circle you and cut whatever comes close.'},
 cub:{t:'Spirit cub',d:'A small bear runs at your side and claws the nearest zombie.'},
 sky:{t:'Sky jump',d:'Jump again in the air. The landing freezes everyone around you.'},
 chain:{t:'Chain shatter',d:'A frozen zombie that breaks throws shards into three more.'},
 dawn:{t:'Northern lights',d:'Every 7 seconds a pillar of light strikes the toughest one near you.'},
 heart:{t:'Second heart',d:'A killing blow wakes the bear instead. Once every 90 seconds.'},
 rounds:{t:'Bear rounds',d:'Every sixth shot bursts into ice where it lands.'},
 trail:{t:'Winter road',d:'Run 8% faster. Sprinting leaves ice that slows and freezes.'},
 fury:{t:'Cold fury',d:'Eight quick kills: 7 seconds of faster, harder attacks.'},
 breath:{t:'Two breaths',d:'Your ability can be used twice in a row.'},
 blood:{t:'Cold blood',d:'Every frozen zombie you break heals you and feeds Absolute Zero.'},
 great:{t:'The Great Bear',d:'Level 50. The bear strikes along with every finishing move.'}};
export const ULT={
 wide:{name:'Whiteout',r:32,dur:5,note:'32 m radius, frozen 5 s.'},
 deep:{name:'Deep freeze',r:22,dur:9,note:'22 m radius, frozen 9 s.'},
 burst:{name:'Shatterpoint',r:20,dur:6,dmg:90,note:'20 m radius, and the cold itself wounds.'}};
export const COATS={'Tactical black':'#1b2026','Harbour navy':'#1c3150','Cedar':'#4a2f22','Rescue red':'#8c1d22','Glacier white':'#b9c7cf','Rainforest':'#23402f'};
export const HAIRS={'Dark brown':'#96694a','Light brown':'#7d5a3c','Black':'#1b191b','Auburn':'#6b2c1c','Frost white':'#c3d2dc'};
export const AURAS={'Polar blue':'#6cc8ff','Glacier teal':'#5ff0dc','Aurora green':'#7dffa0','Violet ice':'#b79bff'};
// Clair. Her colours sit in the same lists, so that one check covers both of them: `own` says which are whose
export const LOOKS={rowan:{coat:'#34452b',sleeve:'#1d4433',hair:'#96603f',aura:'#a8e05a',scale:.93}};
Object.assign(COATS,{'Moss leather':'#34452b','Black leather':'#1c1b1f','Garden crimson':'#7a1428','Fern':'#2c5a34','Bark':'#5a3a22','Heather':'#5a3a64'});
Object.assign(HAIRS,{'Chestnut':'#96603f','Copper':'#da9060','Dark copper':'#a84a24','Strawberry':'#e8a068'});
Object.assign(AURAS,{'New leaf':'#a8e05a','Moss':'#6fc24a','Amber':'#ffb84a'});
export const HERS={coat:['Moss leather','Black leather','Garden crimson','Fern','Bark','Heather'],hair:['Chestnut','Copper','Dark copper','Strawberry'],aura:['New leaf','Moss','Amber']};
// only the names that belong to whoever is played, and the first of them if it is somebody else's
export const mine=(who,k)=>{const h=HERS[k],a={coat:COATS,hair:HAIRS,aura:AURAS}[k];return Object.fromEntries(Object.entries(a).filter(([n])=>h.includes(n)==(who=='rowan')))};
export const suit=l=>{const d=l.who=='rowan'?{coat:'Moss leather',hair:'Chestnut',aura:'New leaf'}:DEF;for(const k of['coat','hair','aura'])if(!Object.hasOwn(mine(l.who,k),l[k]))l[k]=d[k];return l};
const EARTH=new Set(HERS.aura.map(k=>AURAS[k]));
export const isEarth=c=>EARTH.has(c);
export const DEF={who:'bear',name:'Bear',melee:'longsword',edge:'frost',gun:'pistol',gmod:'ext',abil:'claw',ult:'deep',coat:'Tactical black',hair:'Dark brown',aura:'Polar blue',patch:true};
export const UPS=[
 {k:'melee',t:'Sharpened steel',d:'+20% blade damage'},{k:'gun',t:'Hot loads',d:'+20% gun damage'},
 {k:'hp',t:'Thick hide',d:'+25 max health and a full heal'},{k:'spd',t:'Seawall runner',d:'+10% move speed'},
 {k:'aura',t:'Colder still',d:'+1.5 m cold aura'},{k:'ult',t:'Restless bear',d:'Absolute Zero charges 30% faster'},
 {k:'cd',t:'Second wind',d:'Ability cooldown -20%'},{k:'ammo',t:'Resupply',d:'Refill ammo, +25% reserve'}];
export const ZT=[
 {n:'walker',hp:85,sp:1.9,dmg:9,s:1,r:.42,xp:9},
 {n:'runner',hp:55,sp:5.1,dmg:7,s:.98,r:.38,xp:14},
 {n:'brute',hp:420,sp:2.3,dmg:24,s:1.5,r:.75,xp:45},
 {n:'kilo',hp:13000,sp:3.6,dmg:30,s:2.7,r:1.9,xp:0},
 {n:'influencer',hp:55,sp:4.7,dmg:0,s:1,r:.36,xp:6}];
export const FACT=[['The Folded','Hastings is bent in half. Step softly.'],['Office Dead','Wake one and the whole floor follows.'],['Public Servants','Vests stop 9 mm, so aim high. Politicians draw a crowd.']];
export const BAIT=['Unpopular opinion: rain is a mindset','I moved here Tuesday. Here is what is wrong with Vancouver','Hot take: the seawall is mid','Toronto does it better. Fight me','Ranking every bridge by vibes','Zombies just need a morning routine','Tip 40% or stay home','If you rent, you are renting your life','Nobody actually likes sushi. You like soy sauce','Skiing is just falling with a subscription','Umbrellas are for quitters','I woke up at 3 a.m. and so should you','The mountains are overrated','Got bit. Not sponsored','Your coffee order is a cry for help','Raccoons pay no taxes. Let that sink in','Comment APOCALYPSE for my course','Hockey is just angry ice dancing'];
export const PANIC=['Chat, clip this!','Do NOT unfollow!','My ring light!','Is this a prank?','I will make a video about you!','Wait, get my good side!'];
export const GATE=25;// Kilo's gate
// a slow climb: about four times the old one to level 10, five times to Kilo's gate, seven to 50. Labs, calls for help and
// bosses pay far more than kills, so the way up leads through the city and not round in circles
export const MAXL=50,need=l=>Math.round(180+60*l+2.2*l*l);
// how far up the climb a level is, on the 1 to 10 scale the fights are tuned in; and how many upgrade picks it has earned
export const pl=l=>1+9*(Math.max(1,Math.min(MAXL,l||1))-1)/(MAXL-1),picks=l=>Math.floor((l-1)/3);
const LATE=Object.keys(ABIL).filter(k=>ABIL[k].lv);
// powers due by a level, abilities open by a level, and the next thing worth looking forward to
export const powers=l=>PWAT.filter(q=>q<=l).length,opened=l=>LATE.filter(k=>ABIL[k].lv<=l),next=l=>{const a=PWAT.find(q=>q>l)??(l<MAXL?MAXL:99),b=ABIL[LATE.find(k=>ABIL[k].lv>l)]?.lv??99,u=l+3-(l-1)%3,m=Math.min(a,b,u);return m>MAXL?null:{l:m,t:m==MAXL?'the Great Bear':m==a?'a spirit power':m==b?'a new ability':'an upgrade'}};
// ---- influence. Each group of the dead has an opinion of you from -100 to 100. Pleasing one annoys the others
export const GRP=[{n:'The Folded',s:'Folded',c:'#9fd46a'},{n:'Office Dead',s:'Office',c:'#7fb4ff'},{n:'Public Servants',s:'Public',c:'#ffb25a'}];
export const INF={kill:[-1.2,.7],star:[-4,1.5],credit:[26,-13],vouch:[25,-10],love:55,hate:-45,
 // the more one group loves you, the lower the ceiling for the others: 100 with one means -60 or worse with the rest
 cap:top=>50-1.1*top};
export const MOOD=v=>v>=INF.love?'Loves you':v>=20?'Likes you':v<=INF.hate?'Hates you':v<=-18?'Dislikes you':'Neutral';

// ---- one boss per area. f is the index into the arenas; lv is only a suggestion. hd: head height and offset for hits
export const BOSS=[{n:'Kilo',t:'Kingpin of the Fold',a:'Vancouver',lv:50,s:2.7,sp:3.6,dm:1,hd:[2.35,3.0,3.6,.75],
  l:{wake:['You walked into my dock. You will not walk out.'],roar:['This is my city!'],beat:['You think that hurt me?'],slam:['Stay down!','Break!'],swipe:['Out of my way!'],throw:['Catch!'],charge:['Run, little man.'],die:['The Fold... never ends...']}},
 {n:'Chairman Fabulous',t:'Richmond is a one-party state. The party is fabulous.',a:'Richmond',lv:6,hp:8200,s:2.45,sp:3.7,dm:.5,hd:[.5,4.15,4.15,.72],perk:'aura',won:'He bows, blows a kiss, and is carried out by his own backup dancers.',trophy:'Sequin jacket',
  l:{wake:['Darling. You are late and underdressed.'],dance:['Lantern show! Attendance is mandatory.','Under the lanterns, darling. Now.'],throw:['Refreshments!'],slam:['Drop it low!'],swipe:['Jazz hands!'],beat:['This fight has been reviewed and found FABULOUS.'],stun:['Whew. Hold my boa.'],charge:['Coming through, gorgeous!'],die:['Tell them... I wore it... better...']}},
 {n:'Baron Burgundy',t:'Lord of the Mega Mall. Doors open at six.',a:'Burnaby',lv:17,hp:12500,s:2.45,sp:3.8,dm:.6,hd:[.75,4.15,4.15,.7],perk:'spd',won:'He is marked down to nothing and rolled to the clearance aisle.',trophy:'Velvet robe',
  l:{wake:['Welcome, valued customer. The exits are decorative.'],sale:['DOORBUSTER! One per household!','Everything must go. Through you.'],charge:['Express checkout!','No running in the mall! Except me!'],throw:['Your gift with purchase!'],slam:['Clean-up on aisle you!'],swipe:['No returns!'],beat:['I will speak to YOUR manager!'],stun:['Which way... is the food court...'],die:['Final... sale...']}},
 {n:'Lowball',t:'Surrey\'s king of the deal. Every favour is negotiable.',a:'Surrey',lv:28,hp:12500,s:2.35,sp:4.6,dm:.66,hd:[.55,4.05,4.05,.72],perk:'ammo',won:'He offers to trade you his own trophy. You just take it.',trophy:'Gold chain',
  l:{wake:['My friend! You look like somebody who needs a favour.'],deal:['Hold on, hold on. Let us be reasonable.','I scratch your back, you stop shooting mine.'],charge:['Test drive!','Low kilometres! Mostly!'],throw:['Free tires! Today only!'],slam:['Big drop!'],swipe:['Hands off the merchandise!'],beat:['You are killing me here! Literally!'],stun:['Okay okay. Let me talk to my manager.'],mad:['No deal? NO DEAL?'],die:['We could have been... partners...']}},
 {n:'Comrade Porkington',t:'What is yours is ours. What is his is his.',a:'North Vancouver',lv:39,hp:16500,s:2.5,sp:3.4,dm:.76,hd:[.6,4.2,4.2,.78],perk:'hp',won:'Every other city on the Lower Mainland cheers. Parking is free again.',trophy:'Gold monocle',
  l:{wake:['Ah. A person from across the bridge.'],tax:['Time to share! Your half first!','From each according to his following!'],bounce:['Trickle down! Trickle down!'],throw:['Let me get that for you!'],slam:['The market has corrected!'],swipe:['Not in MY backyard!'],charge:['Private road!'],beat:['Do you know who my strata council IS?'],stun:['My... champagne...'],die:['Bury me... with the boat...']}}];
// Lowball's opening offers
export const DEALS=[{k:'off',t:'15% off',d:'He loses 15% of his health. You lose half your ammo.'},{k:'heal',t:'Free tune-up',d:'Full health for you. He gets 8% back.'},{k:'dbl',t:'Two for one',d:'You deal double damage for 12 seconds. So does he.'},{k:'war',t:'Extended warranty',d:'Nothing hurts you for 8 seconds. Your bear goes back to zero.'},{k:'crew',t:'Trade in the crew',d:'His whole crew drops dead. You lose 40 health.'},{k:'vouch',t:'A good word',d:'+25 influence with whoever hates you most. He gets 8% back.'}];
// the city swings between horde nights and nonsense
export const EV={horde:{n:'Horde Night',t:'They are all awake. Hold on.',d:56},disco:{n:'Disco Dead',t:'They cannot help it. Double XP while the music plays.',d:22},moon:{n:'Low Gravity',t:'Blame the hole in the sky.',d:26},heads:{n:'Big Heads',t:'Easier to hit. Harder to respect.',d:28},puck:{n:'Power Play',t:'Every swing is a slap shot.',d:26}};

// ---- the same moves in her words. Only names and notes change: numbers are shared, so neither of them is the better fighter
const WORDS={ABIL:{claw:['Wolf fangs','Ash springs and tears into everything in front of you.'],wall:['Root wall','Raise a hedge of roots that blocks the horde for 9 s.'],dash:['Gale dash','Ride the wind through enemies and leave them rooted.'],storm:['Leaf storm','A gale rolls down the street, drags them in and binds them.'],spears:['Thorns','Five thorns find the five nearest targets.'],leap:['Wolf leap','Leap over the crowd and bring the wolf down on it.']},
 ULT:{wide:['Wildwood','32 m radius, rooted 5 s.'],deep:['Deep roots','22 m radius, rooted 9 s.'],burst:['Briar','20 m radius, and the thorns themselves wound.']},
 EDGE:{frost:['Root edge','Every hit slows. Three hits bind.']},GMOD:{cryo:['Thorn rounds','Each hit slows.']},
 PW:{orbit:['Green blades','Three long leaves circle you and cut whatever comes close.'],cub:['Ash\'s pup','A small wolf runs at your side and bites the nearest zombie.'],sky:['Updraft','Jump again in the air. The landing binds everyone around you.'],chain:['Splinters','A rooted zombie that breaks throws splinters into three more.'],heart:['Second heart','A killing blow wakes the wolf instead. Once every 90 seconds.'],rounds:['Seed rounds','Every sixth shot bursts into roots where it lands.'],trail:['Green road','Run 8% faster. Sprinting leaves roots that slow and bind.'],fury:['Wild heart','Eight quick kills: 7 seconds of faster, harder attacks.'],blood:['New growth','Every rooted zombie you break heals you and feeds Overgrowth.'],great:['The Great Wolf','Level 50. The wolf strikes along with every finishing move.']}},HIS={};
const LISTS={ABIL,ULT,EDGE,GMOD,PW};
export function speak(who){for(const l in WORDS)for(const k in WORDS[l]){const o=LISTS[l][k],a=l=='PW'?['t','d']:['name','note'],h=HIS[l+k]??=a.map(q=>o[q]),w=who=='rowan'?WORDS[l][k]:h;o[a[0]]=w[0];o[a[1]]=w[1]}
 const up={aura:['Colder still','+1.5 m cold aura','Deeper roots','+1.5 m root aura'],ult:['Restless bear','Absolute Zero charges 30% faster','Restless wolf','Overgrowth charges 30% faster']};for(const u of UPS)if(up[u.k]){const q=up[u.k],i=who=='rowan'?2:0;u.t=q[i];u.d=q[i+1]}}
// what she can do that he cannot, and how much. Small on purpose
export const GIFT={melee:1.12,rest:2.5,mend:3,ult:35,near:12,friend:30,again:20};

// places the missions and the story send you to: nothing that can be moved is ever left standing on one
export const KEEP=[];export const kept=(x,z,r)=>KEEP.some(q=>Math.abs(q[0]-x)<r&&Math.hypot(q[0]-x,q[1]-z)<r);
