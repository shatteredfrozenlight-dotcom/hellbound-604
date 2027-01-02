// The story: thirteen short chapters that lead through the city, told by a few people on a hand-held radio. Whoever starts a chapter runs it;
// friends in the same place see the same step, can do any part of it, and get the same credit. If that phone leaves, another carries on.
// Nothing here is required: walk away and the city is still yours.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {zombie,ipose,ease,CAST,hero} from './rig.js';
import {DEF,KEEP} from './data.js';
import {rowanNpc} from './rig.js';
import {weapon} from './actors.js';
import {soft,strap} from './wardrobe.js';
const PI=Math.PI,hyp=Math.hypot,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),r1=v=>Math.round(v*10)/10,angD=(a,b)=>{let d=(b-a)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d};
const num=(v,a=-1e5,b=1e5)=>{v=typeof v=='number'?v:0;return v>=a&&v<=b?v:v>b?b:a>0?a:v<a?a:0};
// ---------- who is on the radio. June sent ambulances, Tess carries things, Walt drives the train, Danny used to work for the other side
const WHO={J:['June','#ffd79a'],T:['Tess','#a5ecb4'],W:['Walt','#b3cbff'],D:['Danny','#f0b7cf'],Y:['You','#bfe8ff'],L:['The streamer','#ff9ccd'],M:['The man','#e9e4d8'],C:['Somebody','#e9e4d8'],X:['Radio','#aab7c2'],R:['Clair','#f2a56b']};
// who stands in the street, and who plays them: body, number (it decides how they fidget), size, clothes, hair, jacket, what they carry
// who is who: body, number, size, [coat, trousers, hair], what they carry, what is on their head
const CAST_={tess:['cvB',9,.9,['#2c8f7c','#2b3242','#5d4433'],'bag'],june:['cvB',12,1,['#3a5688','#3c4048','#c9ccd4']],danny:['cvA',5,1,['#8a5a36','#3a4252','#6b5140'],0,'cap'],live:['iA',8,1],s1:['cvB',21,1,['#a8433a','#d0b890','#a05a3a'],'shop'],s2:['cvA',13,1.02,['#5a78a8','#8a8474','#3a3430'],'shop'],man:['cvA',16,1,['#6f7580','#3a3d44','#8a8a88']],w1:['cvB',24,1,['#9a8f7c','#33363c','#40302a'],0,'toque'],w2:['cvA',17,1,['#3a4048','#4a5870','#55504a'],0,'toque'],walt:['cvA',4,1.01,['#2a3a5e','#30343c','#b9bcc2'],0,'cap'],rowan:['rowan',4,1],bear:['bear',2,.918]};
// Played as Clair, the story is told from her side: her lines are yours, his are the Bear's, and he stands wherever she would have stood
const HER={Y:['Bear','#bfe8ff'],R:['You','#f2a56b']},SIDE={};
const side=o=>SIDE[o]??=o.replace("Clair's garden",'your garden').replace('Find Clair','Find the Bear').replace('Listen to her','Tell him').replace('Clair','the Bear');
const way=s=>{const p=s.trim().split(' ').map(q=>q.split(',').map(Number)),L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+hyp(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return{p,L,n:L.at(-1)}};
const VAN='4,100 -2,96 -16,94 -52,56 -60,48 -74,56 -100,86 -112,97 -128,112 -170,154 -190,174 ';// Hastings, Cambie, Dunsmuir: then, once he has seen you, the long way to the Granville strip
const SEA='-232,-214 -276,-214 -304,-210 -316,-198 -330,-202 -366,-208 -396,-218 -440,-222 -476,-236 -518,-230 -532,-226 -576,-226 -598,-216 -626,-242 -672,-242 -688,-254 -744,-254 -772,-282 -788,-298';
// ---------- the chapters. A step: k what kind, p where (0 downtown, 5 to 8 the other cities, 1 to 4 their bosses), x z, o the line on the screen,
// in, mid and out what is said (mid: how far along, then who, then what), soft steps can wait for ever
// a line may end in a number: 0 only while Kilo lives, 1 only once he is dead, 2 only if you have met Clair (her own lines always need that)
// calm: nobody attacks, slow: walk, do not run, save: how far along she steps in and clears the street
export const CH=[
{t:'Enough',d:'Gastown, the first night. A radio nobody is answering.',s:[
 {k:'go',p:0,x:36,z:4.4,r:3.2,o:'Somebody left a radio on. Find it',prop:'radio',
  in:[['X','...anyone on this channel. Anyone at all. This is June.'],['X','I have a girl on Water Street and nobody left to send.']],
  out:[['Y',"I'm close."],['J','That is the best thing anyone has said to me in a month.']]},
 {k:'protect',p:0,x:131,z:36,r:15,T:32,n:3,ev:7,cast:['tess'],pose:3,o0:'Get to Maple Tree Square',o:'Keep them off Tess',nm:'Tess',
  in:[['J','Maple Tree Square, other end of Water. Her name is Tess. She is fifteen and she is not good at waiting.']],
  mid:[[.02,'T','Hi! Love the sword. Behind you.'],[.4,'T','This lock is from, like, 1900.'],[.8,'T','Almost. Do not tell anyone I know how to do this.']],
  out:[['T','Got it. My bag was in there. Okay. Now we run.']]},
 {k:'lead',p:0,cast:['tess'],w:'131,36 118,30 104,25 88,20 74,18 32,4 -12,-2 -26,-12 -64,-36 -88,-37 -99,-46',o0:'Meet Tess in Maple Tree Square',o:'Keep up with Tess',nm:'Tess',ev:12,n:2,
  mid:[[.06,'T','I know a way. Step around the bent ones. I used to deliver their lunch.'],[.32,'J','If they come at you, they are gone. If they are breathing, you call me.'],[.5,'T','How do you even tell?'],[.55,'J','You ask them their name, honey.'],[.85,'T','See the big old station? That is us. Do not wipe your feet, it is worse inside.']],
  out:[['J','You got her home. That makes twenty of us down here.'],['J','You could be twenty-one.'],['Y',"I'll stay outside."],['J','Of course you will.']]}]},
{t:'Mind the doors',d:'Waterfront Station. Twenty people and one stubborn train operator.',s:[
 {k:'protect',p:0,x:-112.6,z:-60.4,r:15,T:58,n:5,ev:9,big:1,door:1,prop:'barr',o0:'Get to Waterfront Station',o:'Keep them off the doors',nm:'Doors',
  in:[['W','Good evening. This is Walt, your operator. The 9:40 is delayed due to corpses.'],['J','Something woke them. They are all coming up Cordova at once.']],
  mid:[[.03,'J','There are twenty people behind those doors and one of them is eighty.'],[.4,'W','I need one more minute on the power. I have needed one more minute since 1997.'],[.75,'T','There is a really big one! I am helping by pointing!']],
  out:[['J','They held. The doors held. So did you.'],['W','About that power. It is not a minute. It is a breaker, and it is outside.']]},
 {k:'hold',p:0,x:-68,z:-31,r:6,T:26,n:4,ev:7,prop:'box',o0:'Find the breaker near Harbour Centre',o:'Stay by the breaker',
  mid:[[.05,'W','Big grey box. Pull the lever and keep it down. It likes to be held. Do not we all.'],[.6,'W','Lights! I have lights! I have a rat, and I have lights.']],
  out:[['W','Service has resumed. I would like that written down somewhere.'],['J','That train runs to the other cities now. Because of you. Who are you, anyway?'],['Y','Nobody. I live up the street.'],['J','...Say that again?'],['Y','What?'],['J','Nothing. I thought I knew your voice.']]}]},
{t:'Special delivery',d:'Follow the barrels and you find the labs.',s:[
 {k:'go',p:0,x:20,z:97,r:9,o:'Go to Hastings and Cambie',
  in:[['J','There is a man here who wants to talk to you. His name is Danny. Be nice.'],['D','I used to carry for them. Barrels. Every night the same black van, off Hastings.'],['D','It feeds the labs. If you hit it here, you get one van. If you follow it, you get the lab.']]},
 {k:'tail',p:0,w:VAN,u0:3,u1:236,o0:'Find the black van off Hastings',o:'Follow the van. Not too close',
  mid:[[.05,'D','There. That is it. Hang back.'],[.35,'T','I am on a roof. He is using his turn signals. Kilo\'s guy uses his turn signals.'],[.5,'D','That is Gary. Gary is very careful.'],[.8,'T','He is slowing down. I think he is looking at you in the mirror.']],
  out:[['D','He has seen you. Do not let him reach the strip!']]},
 {k:'stop',p:0,w:VAN+'-206,164 -232,142 -248,122 -278,93 -302,110 -324,131 -346,156 -354,165',u0:236,hp:900,ev:12,n:3,o0:'Get back to the van',o:'Stop the van',
  mid:[[.3,'D','Hit the wheels! Hit the anything!'],[.7,'T','He is still signalling. This is incredible.']],
  out:[['D','And there goes Gary. Run, Gary. Good for Gary.'],['D','The sheet on the dash says Granville strip. That is your lab.']]},
 {k:'lab',p:0,i:0,o:'Destroy the Granville Strip lab',
  mid:[[.1,'J','Danny. How do you know where everything is?'],[.2,'D','I told you. I was very good at a very bad job.']],
  out:[['D','That is one street that gets to sleep tonight.'],['J','You are shaking. Sit. I will make tea.'],['D','It is week five. I am supposed to shake.']]}]},
{t:'The gardener',d:'Coal Harbour. Somebody else has been clearing streets, and tidying up after.',s:[
 {k:'go',p:0,x:-560,z:-345,r:14,o:'Find out who is clearing Coal Harbour',
  in:[['T','Somebody else is clearing streets. Coal Harbour, every morning. The dead are in piles. Neat piles.'],['W','There are fresh flowers by my south door, in a coffee tin. I have stopped asking.'],['J','If they are friendly, I want them on this radio. If they are not, be polite first.']],
  mid:[[.8,'T','Okay, I can see the piles. They are sorted by height.']]},
 {k:'hold',p:0,x:-560,z:-345,r:10,T:38,n:7,ev:6,cast:['rowan'],apos:[[-572,-351]],pose:6,save:.5,o0:'Go to the square in Coal Harbour',o:'Hold the square',
  mid:[[.02,'T','Um. The piles are getting up.'],[.22,'J','That is far too many. Get out of there.'],[.33,'Y','Which way is out?'],[.48,'R','Duck.'],[.56,'R','You are standing in my pile.'],[.66,'Y','Who are you?'],[.72,'R','Busy. Left. Your other left.'],[.86,'R','You drop that shoulder before every swing. They are going to notice.']],
  out:[['Y','You saved my life.'],['R','You were doing all right. You were just doing it in the middle of everything.'],['R','I am Clair. The wolf is Ash. He does not bite. That is a lie, he bites constantly.'],['Y',"I'm..."],['R','The bear. I know. The whole park has heard you roaring at midnight. Some of us have work in the morning.']]},
 {k:'lead',p:0,x:-836,z:-496,cast:['rowan'],w:'-560,-345 -581,-381 -637,-437 -727,-483 -813,-495 -829,-494',prop:'garden',o0:'Meet Clair in the square',o:'Keep up with Clair',nm:'Clair',ev:14,n:2,
  mid:[[.04,'R','Keep up, Bear. I have tomatoes to get back to.'],[.14,'Y','Tomatoes.'],[.18,'R','I was the gardener here. Stanley Park, eleven years. Nobody ever told me to stop.'],[.34,'R','Ash turned up the night they all got up. Sat down by my door and stayed. I do not know whose he was.'],[.46,'Y','Same. Mine is a bear.'],[.51,'R','I noticed. Subtle.'],[.62,'R','You know what a rowan tree is for? You plant one by the door and it keeps evil out.'],[.73,'Y','Does it work?'],[.77,'R','Look around.'],[.9,'R','Here we are. Mind the beds. Step on a seedling and I will feed you to him.']],
  out:[['R','Take a tomato. It is the last good thing in the city.'],['Y','...That is really good.'],['R','I know. Off you go, Bear. Save somebody.'],['T','Your voice went funny just now.'],['Y','No, it did not.'],['T','It is doing it again.'],['W','If I may. It is.']]}]},
{t:'Free samples',d:'Richmond. The first one costs nothing. That is the trick of it.',deed:1,s:[
 {k:'ride',p:5,o:'Take the SkyTrain to Richmond',
  in:[['D','You want to know how it starts? It starts free. There is a market in Richmond, all lights and music.'],['D','A big fellow in sequins hands you a cup. He calls you darling. Nobody had called me anything in a year.'],['J','Then we close his stall.']],
  out:[['W','Bridgeport. End of the line. I mean that several ways.'],['R','June gave me a radio. This is Clair. Do I say over?'],['J','You can say whatever you like, honey.',2],['R','Over.']]},
 {k:'smash',p:5,at:[[-962,2266.5],[-1008,2278],[-1052,2266.5]],prop:'stall',hp:240,n:4,ev:14,o:'Smash the free sample stalls',
  mid:[[.2,'D','Green cups. If it glows, it goes.'],[.6,'T','There is a sign that says ask about our loyalty card. For THAT.']],
  out:[['J','Good. Now the one in the sequins.']]},
 {k:'boss',p:1,o:'Shut down Chairman Fabulous',
  out:[['D','That is where I started. That market. Somebody handed me a cup.'],['J','Nobody will hand anyone a cup there tonight. I am making coffee.'],['D','Please do not. I have been through enough.'],['R','You went to a market and brought me nothing. No basil. Nothing. Over.'],['Y','There was a panda.',2],['R','That is not a no on the basil.']]}]},
{t:'Unit 14',d:'June asks for something that is of no use to anybody.',s:[
 {k:'go',p:0,x:346,z:147,r:7,prop:'amb',o:'Find Unit 14 on Hastings. Walk softly',
  in:[['J','I need to ask you for something that is not useful.'],['J','Before the doors I did dispatch. Ambulances. The night it all went, I sent Unit 14 out and they never called in.'],['T','I found their truck. Hastings, past Main. I did not open it.'],['J','I would like to know. That is all.']],
  mid:[[.45,'T','That whole street is asleep standing up. Walk. Do not run.']]},
 {k:'hold',p:0,x:346,z:147,r:9,T:42,n:6,ev:7,siren:1,big:1,prop:'amb',o0:'Go back to Unit 14',o:'Hold on until the siren dies',
  in:[['Y','The radio still works.'],['Y','So does the siren.']],
  mid:[[.04,'J','Turn that off!'],[.1,'Y',"I'm trying."],[.4,'T','Every head on Hastings just came up. Every one. At the same time. I hate it.'],[.75,'W','Batteries on those last about a minute. I have read the manual. I have read all the manuals.']],
  out:[['Y','It stopped. There is a logbook.']]},
 {k:'go',p:0,x:346,z:147,r:9,prop:'amb',wait:4,o:'Read the logbook',
  in:[['Y','Last page. 4:12 in the morning. Water Street. One caller, male. Wants to know if somebody is coming.'],['J','Read me the number of the house.'],['Y',"...It's mine."],['J','I told you help was on the way. I have heard your voice every night since.'],['Y','I thought nobody came.'],['J','They were four blocks out. They stopped for somebody on a corner.'],['Y','He is in the log. Male. Breathing. Put him in the back, locked the door.'],['Y','The door was opened from the inside.'],['J','...Then somebody walked away from that truck.'],['R','Bear. I am on this channel too. I do not have anything clever to say. I am just here.'],['Y','That helps.',2]]}]},
{t:'Members only',d:'Burnaby. Everything Kilo makes, somebody has to store.',deed:2,s:[
 {k:'ride',p:6,o:'Take the SkyTrain to Burnaby',
  in:[['D','Kilo cooks it. The Baron keeps it. Under the big mall in Burnaby, where it is cold enough.'],['T','There are people in there. Real ones. They have been in line since October.'],['R','Wait for me. I can be there in an hour.'],['Y','There are people in there. I am not waiting an hour.',2]],
  out:[['W','Metrotown. Exit on the left. Please hold on to your receipts.']]},
 {k:'escort',p:6,x:-332,z:2180,r:4,tx:-392,tz:2264,cast:['s1','s2'],ev:15,n:4,o0:'Find the shoppers who got out',o:'Walk them to Metrotown station',nm:'Shoppers',say:['Is this still the line?','He said there would be a gift card','I just want to return a kettle','I was next. I was NEXT'],
  in:[['J','Two of them made it out a side door. They are standing in the road, in single file.']],
  mid:[[.1,'J','Tell them they do not need to queue for you.'],[.6,'W','I am at the platform with the doors open. It is against several rules.']],
  out:[['W','Two aboard. Both holding bags. Neither of them paid. Good for them.'],['J','Now let the rest of them out.']]},
 {k:'boss',p:2,o:'Close the Baron\'s mall',
  out:[['D','The cold store is off. Everything he had down there is soup.'],['W','Eleven more on my train. One of them asked if I price match.'],['R','You went in alone.'],['Y','It worked.',2],['R','So does running across a highway. Once.'],['Y','I did not want you hurt.',2],['R','I did not ask you to choose that for me. I was keeping myself alive before you could hold that sword.'],['Y','Clair.',2],['R','I am going to go and water something.']]}]},
{t:'Great content',d:'Somebody keeps telling Kilo where you are. He has a ring light.',s:[
 {k:'go',p:0,x:-240,z:-213,r:9,cast:['live'],apos:[[-233,-214]],pose:1,o:'Find the streamer on the seawall',
  in:[['Y','Has Clair said anything?',2],['T','She says to tell you she is not talking to you.',2],['T','Found out how Kilo always knows where you are. There is a guy. He livestreams it.'],['T','Forty thousand people watching you eat a sandwich. He is on the seawall right now, by the convention centre.'],['J','Nobody hurt him. He is an idiot, he is not dead.']]},
 {k:'chase',p:0,w:SEA,u0:2,cast:['live'],o0:'Find the streamer on the seawall',o:'Catch the streamer',say:['Chat, he is still behind me!','Cardio stream! Drop a heart!','He has a SWORD, chat','Subscribe before I die!','I have a sponsor for these shoes!'],
  in:[['L','Oh no. Chat. It is him. It is HIM. We are doing a run!']],
  mid:[[.12,'T','He is going along the water. He never does cardio. You have got this.']],
  out:[['L','Okay! Okay! You win! Can you say hi to forty thousand people?'],['Y','No.']]},
 {k:'protect',p:0,x:-300,z:-212,keep:1,r:20,T:30,n:5,ev:7,cast:['live'],pose:2,o0:'Get back to the streamer',o:'Keep him alive. Somehow',nm:'Streamer',say:['Guys, not the face!','This is my most watched ever','Please keep doing that','I take back episode nine'],fail:[['L','I am fine! I am live from under a bench! Come back!']],
  in:[['T','Um. His last post woke up all of Coal Harbour.']],
  mid:[[.5,'L','Why are you helping me? I called you mid!'],[.78,'L','Chat wants to know if you and the gardener made up!',2],[.88,'Y','Tell chat to look behind you.',2]],
  out:[['Y','Phone.'],['L','...Fine. There is a message from the ape. I did not read it. I read it.'],['T','It is a photo of Danny. It says: found the one who talks. Chinatown.'],['J','Danny went out for milk an hour ago.']]}]},
{t:'Milk',d:'Danny is seven weeks clean, and he is in a room full of it.',s:[
 {k:'smash',p:0,at:[[277,193],[283.5,201],[275.5,222]],prop:'pump',hp:330,n:5,ev:9,cast:['danny'],apos:[[283.5,215]],pose:4,near:26,o0:'Get to the Chinatown lab',o:'Break the pumps. Watch Danny',nm:'Danny',labd:3,
  in:[['J','Seven weeks clean, and they have him in a room full of it. Please run.'],['R','I am closer than you are. I will hold the street. We are still fighting, by the way.'],['Y','I know.',2]],
  mid:[[.01,'D','Hey. I am fine. I am chained to a sink, but I am fine.'],[.3,'D','Three pumps. No pumps, no pressure. No pressure, no lab.'],[.6,'D','I did not touch it. I want that on the record.']],
  out:[['J','It is on the record.'],['D','The chain was on the pump. I am loose. Can we go? I would really like to go.']]},
 {k:'escort',p:0,x:283.5,z:215,r:4,tx:128,tz:190,cast:['danny','rowan'],ev:13,n:4,o0:'Go back for Danny',o:'Get Danny to the Millennium Gate',nm:'Danny',
  in:[['R','The street is clear as far as the gate. I will walk behind. Go slow, he is worn out.']],
  mid:[[.12,'D','You found that truck. Unit 14. June told me.'],[.25,'D','The one they put in the back? That was me.'],[.42,'D','Two of them. One held my head. They used the last of it on me, and then they stood up and locked me in.'],[.6,'D','They were shouting at the dead to come this way. Away from the truck.'],[.78,'D','Somebody had called an ambulance. It was not for me. I have always wondered who.'],[.86,'Y','That was me.']],
  out:[['D','Oh.'],['D','Then thank you. I guess. For calling.'],['J','Danny. The milk.'],['D','I have it. It is oat.'],['R','Bear. Which street was it? Where you called from?'],['Y','Water Street.',2],['R','...Right.']]}]},
{t:'Things that grow',d:'Behind Lost Lagoon. An apology, and some lettuce.',s:[
 {k:'go',p:0,x:-836,z:-496,r:9,cast:['rowan'],apos:[[-833.6,-498.2]],prop:'garden',o:"Go to Clair's garden",
  in:[['J','Nobody has a job for you tonight. I checked twice.'],['T','She is at the garden. I am only saying where she is. I am not saying anything else.']],
  mid:[[.3,'W','A word of advice. I was married for thirty-one years. Say the thing first. Then say why.'],[.45,'Y','What if I say it wrong?'],[.5,'W','Oh, you will.']],
  out:[['Y','I was wrong.'],['R','That was quick. I had a whole speech.'],['Y','I should have waited for you.'],['R','You should have. I was scared, Bear. I do it loudly.'],['R','Hold this watering can. You can be sorry and useful.']]},
 {k:'hold',p:0,x:-836,z:-496,r:11,T:34,n:5,ev:7,cast:['rowan'],apos:[[-833.6,-498.2]],pose:6,prop:'garden',o0:"Go back to Clair's garden",o:'Keep them off the lettuce',
  mid:[[.03,'R','Of course. Of course they come now.'],[.3,'R','Not the beans! Anything but the beans!'],[.56,'Y','Behind you.'],[.62,'R','I know. I was saving that one for you.']],
  out:[['R','Eleven beds, and we lost one lettuce. The city did not do that well.'],['R','Walk with me. The light is going.']]},
 {k:'lead',p:0,calm:1,slow:1,cast:['rowan'],w:'-833,-497 -789,-489 -776,-489 -731,-488',o0:"Go back to Clair's garden",o:'Walk with Clair to the water',
  mid:[[.06,'R','My mother named me after the tree. Keeps evil away. Then she met me at fifteen and wanted her money back.'],[.42,'Y','What did you do before? When it was quiet.'],[.6,'R','This. Exactly this. Nobody walked with me, though.']]},
 {k:'hold',p:0,x:-729,z:-488,r:7,T:50,calm:1,cast:['rowan'],apos:[[-727.6,-489]],pose:7,face:-1.9,o0:'Stand with Clair by the water',o:'Stay a while',
  mid:[[.02,'R','That is the whole city, that dark bit over there. I used to think it was noisy.'],[.15,'Y','I used to know every face on my street.'],[.24,'R','What happened to them?'],[.31,'Y','I stopped looking.'],[.42,'R','Me too. Before any of this. That is the part I do not tell people.'],[.58,'R','You have dirt on your nose, Bear.'],[.66,'Y','Is it gone?'],[.71,'R','No. Leave it. It suits you.'],[.82,'R','You can hold my hand. I am not going to make a speech about it.']],
  out:[['T','Are you two on a date? You left the button down.'],['R','Go to bed, Tess.'],['T','The whole station is listening. Walt is crying.'],['W','It is the dust.']]}]},
{t:"What's yours is ours",d:'Lowball drives it. Somebody very rich owns the building.',deed:[3,4],s:[
 {k:'ride',p:7,skip:3,o:'Take the SkyTrain to Surrey',
  in:[['D','Kilo cooks. The panda gives it out, the stag keeps it cold. Two left.'],['D','Lowball drives it, out of Surrey. And the pig on the North Shore owns the docks. He charges Kilo rent.'],['T','So the end of the world has a landlord.'],['J','It always did.']]},
 {k:'stop',p:7,skip:3,w:'392,2144 394,2148 392,2174 390,2232 384,2274 374,2282 344,2284 306,2282 290,2277 270,2265 250,2256 226,2276 206,2310 198,2334 192,2354 180,2359 160,2347',u0:4,hp:1500,ev:12,n:4,gold:1,o0:"Find Lowball's last truck",o:"Stop Lowball's last truck",
  in:[['T','Gold van. Tires on the roof. It is, no, it cannot be. He is signalling.']],
  mid:[[.1,'T','Is that GARY?'],[.35,'D','Gary needed the money.']],
  out:[['D','There he goes again. He is getting faster.'],['T','I am kind of rooting for him.']]},
 {k:'boss',p:3,o:'Do not make a deal with Lowball',out:[['J','No trucks. What did he offer you?'],['Y','Fifteen percent off.'],['R','And you said no? We need a new hose.']]},
 {k:'ride',p:8,skip:4,o:'Take the train to North Vancouver',in:[['W','For the North Shore I am bringing a boat. I am not certified for boats.']]},
 {k:'hold',p:8,skip:4,x:832,z:2362,r:8,T:34,n:6,ev:7,o0:'Get to the pier at Lonsdale Quay',o:'Hold the pier for Walt',
  in:[['J','If he can land there, we can get everyone off the North Shore. Clear him a spot.'],['R','I am on the next pier with Ash. He has found a fish. He is very proud.']],
  mid:[[.1,'W','I can see your light. Or a fire. I am heading for the light or the fire.'],[.55,'W','I have touched the dock. Gently. Twice.'],[.85,'W','She is in. Ladies and gentlemen, please mind the gap. It is the ocean.']],
  out:[['J','Forty-one people, and Walt wants a captain\'s hat.'],['J','Now go and see the landlord.']]},
 {k:'boss',p:4,o:'Evict Comrade Porkington',out:[['D','That is the stall, the shelf, the trucks and the rent.'],['J','He is cooking for nobody now. He will be angry.'],['Y','Good.'],['R','Eat something first. Be angry on a full stomach.']]}]},
{t:'6:04',d:'Water Street, early. Something Clair has not said.',s:[
 {k:'go',p:0,x:18,z:3,r:5.5,cast:['rowan'],apos:[[16.6,3.4]],prop:'tray',o:'Find Clair on Water Street',
  in:[['J','Clair left before it was light. No radio. She took a tray of seedlings with her.'],['T','Ash is sitting on the corner of Water Street. He will not come when I call.'],['Y','I know that corner.']],
  out:[['R','You found me. What time is it?'],['Y','Just gone six.'],['R','Four minutes past. It is always four minutes past here.']]},
 {k:'hold',p:0,x:18,z:3,r:6,T:62,calm:1,cast:['rowan'],apos:[[16.6,3.4]],prop:'tray',o0:'Go back to Clair on Water Street',o:'Listen to her',
  mid:[[.01,'R','I used to cut through here on delivery days. I had a tray of seedlings, just like that one.'],[.12,'R','One morning there was a man on this corner. Folded in half.'],[.21,'R','Everybody was walking around him. I had my hands full. That is what I told myself.'],[.31,'R','So I walked around him too. I said excuse me. To him, Bear. I said excuse me.'],[.45,'Y','What time was it?'],[.50,'R','6:04. The clock is right there.'],[.58,'Y','Same alarm. Same coffee. I was on the other side of him.'],[.68,'R','...You were there?'],[.75,'Y','I walked around him too, Clair.'],[.84,'R','All this time. I thought if you knew, you would look at me differently.'],[.94,'Y','I do. Not worse.']],
  out:[['R','I come back and look for him. He is never here.',0],['Y','Then we look together.',0],['Y','He is alive. His name is Paul.',1],['R','I know. I have been bringing him soup. I could not tell him why.',1],['R','We both walked past.'],['Y','We both stopped.']]},
 {k:'hold',p:0,x:18,z:3,r:9,T:34,n:6,ev:7,cast:['rowan'],apos:[[16.6,3.4]],pose:6,prop:'tray',o0:'Go back to Clair on Water Street',o:'Back to back',
  mid:[[.03,'R','Here they come. Mind the seedlings.'],[.28,'R','Nobody walks around anybody today.'],[.56,'T','You two are really scary together. In a cute way.'],[.82,'R','You are still dropping that shoulder.']],
  out:[['R','There is a planter on this corner nobody has touched in a year. These are for that.'],['Y','What are they?'],['R','Apple trees. They take five years. I am planning on us being here.'],['J','Are you two coming home?'],['R','In a minute, June. We are planting something.']]}]},
{t:'Somebody came',d:'The docks, and then the walk home.',s:[
 {k:'lab',p:0,i:-1,soft:1,o:'Destroy the last Fold labs',in:[['D','Whatever labs he has left, take them. Do not leave him a stove.']],out:[['D','That is all of them. It smells different out already. It smells like rain.']]},
 {k:'level',soft:1,o:'',in:[['J','The dock gate only opens for somebody he thinks is worth it. So be worth it.'],['J','I have calls coming in all night. Take some. It is good for you, and it is better for them.']]},
 {k:'go',p:0,gate:1,r:10,soft:1,cast:['rowan'],apos:[[500.5,-101]],pose:6,o:"Go to Kilo's gate",out:[['R','This is my bit. I hold the gate. Nothing gets in behind you.'],['Y','Clair.',2],['R','Say it after. Then you have to come back.']],
  in:[['J','That is the gate.'],['T','If you die I get the sword.'],['W','Service to the docks is suspended. I will wait at the end of the line with the lights on.'],['D','He is not a genius, you know. He is a guy who found out people hurt, and put a price on it.'],['J','Come back. That is not dispatch talking.']]},
 {k:'boss',p:0,i:0,o:'Bring down Kilo',out:[['J','...Say something. Please say something.'],['Y','He is done.'],['R','Gate held. You took your time.'],['Y','I was going to say something.',2],['R','Not on the radio. Tess is listening.'],['T','I am SO listening.',2],['J','It is getting light. I forgot it did that.'],['J','Come home. Walk. You have earned a walk.']]},
 {k:'vigil',p:0,x:18,z:3,r:4.2,calm:1,cast:['man','danny','june','w1','w2','rowan'],o0:'Walk home to Water Street',o:'Stay with him',wait:1,
  mid:[[.02,'Y','There is a man on the corner. Folded in half.'],[.08,'J','One of them?'],[.12,'Y',"No. He's breathing."],[.18,'J','Is anybody with him?'],[.23,'Y','They are walking around him.'],[.32,'J','And you?'],[.37,'Y','I stopped.'],[.46,'Y',"Hey. What's your name?"],[.56,'D','I have got him. Sir? This part is awful. Then it is a bit less awful. Every day, a bit.'],[.64,'R','Bear. Same corner. Same coat. That is him.'],[.70,'D','That is it. Breathe. You are doing the hard one.'],[.78,'M','...Paul.'],[.84,'Y','Hi, Paul.']],
  out:[['C','Hello? Is anyone on this channel? There are people outside our door. Is somebody coming?'],['J','This is dispatch.'],['J','Help is on the way.'],['Y','It is.']]}]}];
for(const c of CH)for(const s of c.s){if(s.x!=null)KEEP.push([s.x,s.z]);for(const q of s.apos||[])KEEP.push([q[0],q[1]])}
const N=CH.length,SHARE=s=>!s.soft&&!/ride|boss|lab|level/.test(s.k);
for(const c of CH)for(const s of c.s){if(s.w)s.w=way(s.w);if(s.k=='boss')s.i??=s.p}
// ---------- what is saved: chapters done, and the step reached in the one under way
// v 2: Clair came into the story, and three chapters with her. A save without v counts the old way, ten chapters: OLD says where each of them is now.
// Steps inside a chapter did not move. e: the ending has been seen
// KNOW: they have told each other about 6:04
export const MET=3,KNOW=11;const OLD=[0,1,2,4,5,6,7,8,10,12];
export function mendStory(o){const q=o&&typeof o=='object'&&!Array.isArray(o)?o:{},old=q.v!==2,at=i=>old?OLD[i]:i,okC=i=>Number.isInteger(i)&&i>=0&&i<(old?OLD.length:N);const d=[...new Set((Array.isArray(q.d)?q.d:[]).filter(okC).map(at))],c=okC(q.c)?at(q.c):0,s=okC(q.c)&&Number.isInteger(q.s)&&q.s>=0&&q.s<CH[c].s.length?q.s:0;return{v:2,d,c,s,e:!old&&q.e===1?1:0}}
// ---------- things that stand in the street: one shared material for bodies, one for whatever glows
const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;const k=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=k.r;a[i*3+1]=k.g;a[i*3+2]=k.b}g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
const Bx=(w,h,d,x,y,z,c,ry=0,rx=0)=>paint(new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).translate(x,y,z),c),Cy=(a,b,h,x,y,z,c,rx=0,rz=0,n=14)=>paint(new T.CylinderGeometry(a,b,h,n).rotateX(rx).rotateZ(rz).translate(x,y,z),c);
function vanGeo(body,trim,extra=[]){// nose to -z, like everybody else
 const s=new T.Shape();s.moveTo(-2.55,.42);s.lineTo(-2.62,1.02);s.lineTo(-2.42,1.22);s.lineTo(-1.72,1.42);s.lineTo(-.98,2.2);s.lineTo(-.72,2.3);s.lineTo(2.42,2.34);s.lineTo(2.56,2.2);s.lineTo(2.6,.42);s.lineTo(-2.55,.42);
 const b=new T.ExtrudeGeometry(s,{depth:1.78,bevelEnabled:true,bevelSize:.07,bevelThickness:.09,bevelSegments:2,steps:1}).translate(0,0,-.89).rotateY(-PI/2);
 const G=[paint(b,body)],L=[],dk='#090b0e',gl='#141c24';
 // windscreen, cab windows, seams, handles, bumpers, arches, plates
 {const w=new T.PlaneGeometry(1.62,1.0).rotateX(-.76).rotateY(PI).translate(0,1.83,-1.405);G.push(paint(w,gl))}
 for(const q of[-1,1]){const x=q*1.0;G.push(Bx(.02,.52,.78,x,1.74,-.72,gl),Bx(.02,1.6,.025,x,1.3,-.26,dk),Bx(.02,1.6,.025,x,1.3,.95,dk),Bx(.03,.05,.16,x,1.3,-.38,'#30363c'),Bx(.03,.05,.16,x,1.3,.84,'#30363c'),Bx(.022,.16,5.0,x,.56,0,dk),Bx(.2,.2,.1,q*1.12,1.55,-1.25,dk));for(const z of[-1.62,1.62])G.push(Cy(.47,.47,.06,q*.985,.42,z,dk,0,PI/2,20),Cy(.36,.36,.24,q*.9,.36,z,'#0c0c0d',0,PI/2,18),Cy(.19,.19,.02,q*1.03,.36,z,'#7b8288',0,PI/2,12));L.push(Bx(.34,.15,.04,q*.66,.92,-2.70,'#fff0cf'),Bx(.11,.3,.04,q*.86,1.15,2.70,'#ff2a18'))}
 G.push(Bx(1.96,.2,.12,0,.5,-2.70,dk),Bx(1.96,.2,.12,0,.5,2.70,dk),Bx(.9,.22,.03,0,.92,-2.70,dk),Bx(.02,1.7,.02,0,1.4,2.71,dk),Bx(.36,.16,.02,.3,.74,2.72,'#d8d8d2'),...trim,...extra);return[mergeGeometries(G),mergeGeometries(L)]}
const PROPS={
 van:()=>vanGeo('#16181b',[Bx(.012,.05,2.6,1.0,1.02,.9,'#2f6a17'),Bx(.012,.05,2.6,-1.0,1.02,.9,'#2f6a17'),Bx(.012,.42,.07,1.0,.82,1.9,'#3f8a1f'),Bx(.012,.3,.05,1.0,.88,1.4,'#3f8a1f'),Bx(.012,.36,.06,-1.0,.85,.6,'#3f8a1f'),Cy(.29,.29,.75,-.42,2.72,.6,'#23421a'),Cy(.29,.29,.75,.3,2.72,1.2,'#23421a'),Cy(.29,.29,.75,.32,2.72,.35,'#23421a')]),
 gold:()=>vanGeo('#a8772a',[...[0,1,2].flatMap(i=>[paint(new T.TorusGeometry(.36,.15,8,16).rotateX(PI/2).translate(-.35,2.5+i*.27,1.4),'#121314'),paint(new T.TorusGeometry(.36,.15,8,16).rotateX(PI/2).translate(.42,2.5+i*.27,.4+i*.05),'#121314')]),Bx(.014,.34,2.7,1.0,1.5,1.3,'#f2ead2'),Bx(.014,.34,2.7,-1.0,1.5,1.3,'#f2ead2')]),
 amb:()=>vanGeo('#d4d8d8',[Bx(.014,.24,4.9,1.0,1.08,.05,'#c4451b'),Bx(.014,.24,4.9,-1.0,1.08,.05,'#c4451b'),Bx(.014,.05,4.9,1.0,.88,.05,'#1f3c66'),Bx(.014,.05,4.9,-1.0,.88,.05,'#1f3c66'),Bx(1.75,.24,.03,0,1.5,2.72,'#c4451b'),Bx(1.5,.12,.36,0,2.4,-.35,'#22262a'),Bx(.9,1.62,.05,1.42,1.3,2.78,'#c9cdcd',-.55),Bx(.86,.05,1.7,-.2,.3,3.7,'#3a4046'),Bx(.8,.12,1.6,-.2,.42,3.7,'#c9c2b4'),Bx(.12,.2,.12,-.55,.12,3.1,dkk),Bx(.12,.2,.12,.12,.12,4.3,dkk)]),
 radio:()=>[mergeGeometries([Bx(.62,.5,.5,0,.25,0,'#4a3524'),Bx(.66,.04,.54,0,.5,0,'#5d442e'),Bx(.66,.05,.03,0,.32,.26,'#33251a'),Bx(.17,.36,.09,.05,.7,.0,'#22262a',.4),Bx(.02,.34,.02,.11,1.0,-.03,'#0e1012'),Bx(.12,.1,.012,.032,.64,.047,'#0c0d0e',.4)]),mergeGeometries([Bx(.1,.05,.014,.03,.79,.045,'#9fe8ff',.4),Bx(.028,.028,.028,.0,.895,.0,'#ff3a20')])],
 barr:()=>[mergeGeometries([Bx(3.6,.24,.06,0,1.05,0,'#7a5a38',.03),Bx(3.5,.22,.06,.1,.68,.03,'#6a4c2e',-.05),Bx(3.4,.2,.06,-.1,1.42,0,'#86643f',.02),Bx(.12,1.7,.12,-1.4,.85,-.1,'#4a4f54'),Bx(.12,1.7,.12,1.4,.85,-.1,'#4a4f54'),Bx(1.7,.08,.45,-.8,.45,.65,'#5b3f28',.12),Bx(.08,.45,.4,-1.4,.22,.7,'#33373b'),Bx(.08,.45,.4,-.2,.22,.56,'#33373b'),Bx(.9,.6,.6,1.1,.3,.55,'#3d5a6a',-.3),Bx(.7,.45,.5,1.0,.82,.5,'#7a2f28',.2),Cy(.03,.03,2.1,1.75,1.05,.1,'#c9a23a'),Bx(.34,.24,.1,1.75,2.1,.16,'#2a2d30')]),mergeGeometries([Bx(.28,.18,.02,1.75,2.1,.22,'#ffe2a8')])],
 box:()=>[mergeGeometries([Bx(1.3,1.7,.7,0,.95,0,'#6f7a78'),Bx(1.4,.08,.8,0,1.82,0,'#5a6462'),Bx(1.4,.12,.8,0,.06,0,'#8b8d88'),Bx(.02,1.5,.02,0,.95,.36,'#2b3130'),Bx(.3,.44,.03,-.32,1.2,.36,'#d8b21f'),Bx(.09,.34,.1,.32,1.28,.42,'#b3261a'),Cy(.05,.05,.12,.32,1.12,.4,'#23282a',PI/2)]),mergeGeometries([Bx(.05,.05,.02,.5,1.58,.36,'#7dff8a'),Bx(.05,.05,.02,.38,1.58,.36,'#ffb13a')])],
 stall:()=>{const g=[Bx(2.3,.08,.9,0,.95,0,'#d8c6a8'),Bx(2.2,.86,.05,0,.5,.42,'#c0357c'),Bx(2.24,.1,.06,0,.86,.43,'#e8c25a')],l=[];for(const x of[-1.05,1.05])for(const z of[-.4,.4])g.push(Cy(.03,.03,2.4,x,1.2,z,'#8d8f92'));for(let i=0;i<8;i++)g.push(Bx(.3,.05,1.35,-1.05+i*.3,2.44-.0*i,0,i%2?'#f0e6d2':'#c0357c',0,.16));for(let i=0;i<8;i++)l.push(Cy(.055,.042,.13,-.85+i*.24,1.06,(i%3-1)*.2,'#6fe02c',0,0,8));for(let i=0;i<5;i++)l.push(paint(new T.SphereGeometry(.1,8,6).translate(-1+i*.5,2.14,.62),['#ff5a4a','#ffc04a'][i%2]));g.push(Cy(.3,.3,.8,1.45,.4,-.1,'#23421a'));return[mergeGeometries(g),mergeGeometries(l)]},
 garden:()=>garden(),tray:()=>tray(),
 pump:()=>[mergeGeometries([Bx(1.3,.14,.9,0,.07,0,'#33383b'),Cy(.42,.42,1.1,-.2,.7,0,'#4c5558',0,PI/2),Cy(.47,.47,.1,.33,.7,0,'#2c3134',0,PI/2),Cy(.47,.47,.1,-.7,.7,0,'#2c3134',0,PI/2),Cy(.09,.09,1.5,.55,1.1,.1,'#7a3a1c'),Cy(.09,.09,1.1,.0,1.82,.1,'#7a3a1c',0,PI/2),Bx(.4,.5,.3,.5,.4,.3,'#8a2a1c'),paint(new T.TorusGeometry(.17,.03,6,14).translate(.55,1.45,.24),'#b3261a')]),mergeGeometries([Cy(.13,.13,.5,-.62,1.55,.1,'#7dff3a'),Cy(.03,.03,.02,.5,.55,.46,'#ff5a1c',PI/2)])]};
const dkk='#101214';
// her garden: raised beds, a cold frame, a lantern, and a young rowan with its berries on
const leaf=(x,y,z,s,c,n=4)=>Array.from({length:n},(_,i)=>{const a=i/n*6.283+x*3;return paint(new T.ConeGeometry(.05*s,.26*s,4).scale(1,1,.35).rotateX(.75).rotateY(a).translate(x+Math.sin(a)*.07*s,y+.09*s,z+Math.cos(a)*.07*s),c)});
function garden(){const g=[],l=[],wd=['#6b4a30','#7a5538','#5e4029'],gr=['#4f8a3a','#6aa548','#3f7a44','#87a84a'];let k=0;for(let j=0;j<2;j++)for(let i=0;i<3;i++){const x=-4.4+i*2.9,z=-3.2-j*2.3;for(const e of[-1,1])g.push(Bx(2.3,.34,.07,x,.17,z+e*.6,wd[(i+j)%3]),Bx(.07,.34,1.2,x+e*1.13,.17,z,wd[(i+j+1)%3]));g.push(Bx(2.2,.04,1.14,x,.29,z,'#2c2018'));for(let a=0;a<5;a++)for(let b=0;b<3;b++){const X=x-.88+a*.44,Z=z-.36+b*.36,q=(k++*7)%5;g.push(...leaf(X,.31,Z,.8+q*.12,gr[(i+j*2+(q>3?1:0))%4]));if(i==1&&!j&&(a+b)%2)g.push(paint(new T.SphereGeometry(.05,7,5).translate(X+.05,.46,Z+.05),'#c8341f'))}}
 // canes for the beans
 for(let i=0;i<4;i++)for(const e of[-1,1])g.push(Cy(.012,.012,1.7,1.4-.8+i*.55,1.05,-5.5+e*.16,'#a98a5a',e*.19));for(let i=0;i<14;i++)g.push(...leaf(.6+(i%4)*.55,.5+i*.085,-5.5+(i%2-.5)*.2,1,gr[i%4],3));
 // the tree
 g.push(Cy(.035,.06,1.7,4.7,.85,-3.4,'#6d6258'),Cy(.02,.03,.8,4.55,1.75,-3.4,'#6d6258',0,.5),Cy(.02,.03,.8,4.9,1.75,-3.35,'#6d6258',.3,-.5),Cy(.4,.32,.36,4.7,.18,-3.4,'#8a5a3a'));for(let i=0;i<46;i++){const a=i*2.4,r=.18+.62*Math.sqrt((i%13)/13),y=1.55+((i*37)%46)/46*1.15;g.push(paint(new T.SphereGeometry(.17,5,4).scale(1,.45,.7).rotateY(a).translate(4.7+Math.cos(a)*r,y,-3.4+Math.sin(a)*r),['#5d8f3c','#79a043','#b8752c','#4c7d38'][i%4]))}for(let i=0;i<13;i++){const a=i*1.9,r=.4+.3*((i*5)%7)/7,y=1.6+(i*29%13)/13*.9;for(let b=0;b<4;b++)g.push(paint(new T.SphereGeometry(.038,5,4).translate(4.7+Math.cos(a)*r+(b%2)*.05,y-(b>1)*.05,-3.4+Math.sin(a)*r+(b%3)*.03),'#d8321c'))}
 // watering can, crate, lantern
 g.push(Cy(.13,.15,.28,2.9,.14,-1.9,'#4f7d78'),Cy(.018,.03,.36,3.12,.2,-1.9,'#4f7d78',0,-.9),paint(new T.TorusGeometry(.12,.014,5,12,3.2).translate(2.9,.28,-1.9),'#4f7d78'),Bx(.7,.36,.45,-6.6,.18,-2.7,'#7a5a3a',.3),Bx(.05,1.3,.05,-6.6,.65,-3.6,'#3a2c20'),Bx(.3,.05,.05,-6.46,1.28,-3.6,'#3a2c20'));l.push(Cy(.06,.07,.16,-6.34,1.13,-3.6,'#ffc46a',0,0,8));return[mergeGeometries(g),mergeGeometries(l)]}
function tray(){const g=[Bx(.72,.09,.42,1.1,.045,1.0,'#33383b'),Bx(.66,.03,.36,1.1,.085,1.0,'#2a1e16')];for(let a=0;a<6;a++)for(let b=0;b<3;b++)g.push(...leaf(.83+a*.108,.1,.89+b*.11,.5,['#6aa548','#87a84a'][(a+b)%2],3));g.push(Bx(.12,.09,.002,1.36,.17,.8,'#f0e6d2'));return[mergeGeometries(g),mergeGeometries([Bx(.004,.004,.004,1.1,.05,1.0,'#ffffff')])]}
const CARRY={bag:()=>mergeGeometries([soft(0,-.02,0,.18,.115,.075,'#a8431f'),soft(0,.075,0,.172,.018,.07,'#7c2f16'),soft(0,-.05,-.082,.115,.062,.016,'#8d3819'),...[[.05,.016],[.016,.05]].map(q=>soft(0,-.04,-.099,...q,.004,'#e8e4da')),strap([[-.15,.07,0],[-.10,.20,-.01],[.10,.20,-.01],[.15,.07,0]],.010,'#23252a')]),
 shop:()=>mergeGeometries([soft(0,-.33,0,.135,.155,.055,'#b9a27c'),soft(0,-.185,0,.125,.022,.044,'#a08a66'),soft(.03,-.165,0,.035,.05,.03,'#5f7a3a'),soft(-.05,-.17,.005,.03,.04,.026,'#c8a04a'),...[-.045,.045].map(z=>strap([[-.07,-.18,z],[-.05,-.06,z*.3],[.05,-.06,z*.3],[.07,-.18,z]],.005,'#8a7650'))])};
// ---------- how each kind of step goes. ini sets it up, run moves it along (1 done, -1 lost). Only the phone in charge runs these.
// m: ph 0 on the way there, 1 under way; n what is left; f how far along, 0 to 1; a people; v the van; h what can be broken
const K={
 go:{run(q,m,s,dt){const d=q.near(m.x,m.z);m.w0??=Math.max(d,20);m.f=cl(1-d/m.w0);if(d<s.r)return(m.n+=dt)>=(s.wait||0)&&(!s.wait||!q.R.length)?1:0}},
 ride:{run:(q,m,s)=>q.c.here()==s.p?1:0},
 level:{run:q=>q.c.S.lvl>=q.c.GATE?1:0},
 lab:{run(q,m,s){const L=q.c.S.labs;return s.i<0?L.length>=q.c.W3.LABS.length:L.includes(s.i)?1:0}},
 boss:{run(q,m,s){m.f=q.c.here()==s.p?.5:0;return m.won||q.c.S.bs.includes(s.i)&&!q.replay||s.i==0&&q.c.S.won&&!q.replay?1:0}},
 hold:{ini(m,s){m.n=s.T},run(q,m,s,dt){const d=q.near(m.x,m.z);if(!m.ph){if(d<s.r)q.hot(m,s);return 0}if(d<s.r)m.n-=dt;m.f=1-m.n/s.T;q.waves(m,s,dt,d<s.r?1:.5);if(m.a[0])q.beside(m,s,dt);if(s.siren&&(m.w2=(m.w2||0)-dt)<0){m.w2=4.4;q.c.wake(m.x,m.z,46)}return m.n<=0?1:0}},
 protect:{ini(m,s){m.n=s.T;if(!m.a.length)m.a=[q0(m.x,m.z)]},run(q,m,s,dt){const a=m.a[0],d=q.near(a.x,a.z);if(!m.ph){if(d<s.r)q.hot(m,s);return 0}m.n-=dt;m.f=1-m.n/s.T;q.waves(m,s,dt);q.bitten(a,dt,s.door?2.6:1.7,s.door?3.2:4.4);return a.hp<=0?-1:m.n<=0?1:0}},
 lead:{ini(m,s){m.u=0;m.a=[q0(...s.w.p[0])]},run(q,m,s,dt){const a=m.a[0],d=q.near(a.x,a.z);if(!m.ph){if(d<8)q.hot(m,s);return 0}
   // she knows the way and waits if you do not keep up
   const go=s.slow?(d>9?0:2.1):d>15?0:d>9?3:5.2;a.v+=(go-a.v)*Math.min(1,dt*4);if(m.u<s.w.n){m.u=Math.min(s.w.n,m.u+a.v*dt);const p=q.at(s.w,m.u,1.6);q.walk(a,p[0],p[1],dt,d>15&&q.nb)}else a.v*=Math.exp(-5*dt);
   m.f=m.u/s.w.n;q.waves(m,s,dt,1,a);if(s.cast[0]=='rowan')q.strike(a,dt);else q.bitten(a,dt,1.6,4);return a.hp<=0?-1:m.u>=s.w.n&&d<12?1:0}},
 escort:{ini(m,s){m.a=s.cast.map((_,i)=>q0(m.x+i*1.1,m.z-i*.9))},run(q,m,s,dt){const a=m.a[0],d=q.near(a.x,a.z);if(!m.ph){if(d<s.r)q.hot(m,s);return 0}m.w0??=hyp(a.x-s.tx,a.z-s.tz);m.f=cl(1-(hyp(a.x-s.tx,a.z-s.tz)-9)/(m.w0-9));
   m.a.forEach((o,i)=>q.follow(o,i?m.a[i-1]:q.nb||q.c.P,dt,i?1.5:2.5));q.waves(m,s,dt,1,q.nb);let lo=9;m.a.forEach((o,i)=>{if(s.cast[i]=='rowan')q.strike(o,dt);else{q.bitten(o,dt,1.6,3.6);lo=Math.min(lo,o.hp)}});return lo<=0?-1:hyp(a.x-s.tx,a.z-s.tz)<9?1:0}},
 smash:{ini(m,s,q){m.h=s.at.map(()=>1);m.n=s.at.length;if(s.cast)m.a=s.apos.map(p=>q0(...p))},run(q,m,s,dt){let d=1e9;s.at.forEach((p,i)=>{if(m.h[i]>0)d=Math.min(d,q.near(...p))});if(!m.ph){if(d<(s.near||22)||m.h.some(h=>h<1))q.hot(m,s);return 0}m.n=m.h.filter(h=>h>0).length;m.f=1-m.h.reduce((a,b)=>a+Math.max(0,b),0)/m.h.length;q.waves(m,s,dt,1,m.a[0]);if(m.a[0])q.bitten(m.a[0],dt,1.7,2.6);if(m.a[0]?.hp<=0)return-1;if(!m.n){if(s.labd!=null)q.c.blow(s.labd);return 1}return 0}},
 tail:{ini(m,s){m.v={u:s.u0,x:0,z:0,yaw:0,v:0,hp:1,h:0};m.j=0},run(q,m,s,dt){const v=m.v;q.drive(m,s);const d=q.near(v.x,v.z);if(!m.ph){if(d<34)q.hot(m,s);return 0}
   // three deliveries on the way: he stops, looks round, and goes on
   const L=s.u1-s.u0,st=[.3,.62][m.j];if(st&&v.u>s.u0+L*st){m.j++;v.h=5}const go=v.h>0?0:d>48?3.4:d<16?7.4:5.6;v.h-=dt;v.v+=(go-v.v)*Math.min(1,dt*1.6);v.u+=v.v*dt;m.f=(v.u-s.u0)/L;m.lost=d>62?(m.lost||0)+dt:0;m.seen=d<7.5?(m.seen||0)+dt:Math.max(0,(m.seen||0)-dt);
   q.waves(m,s,dt,.4,v);return m.lost>9?-1:v.u>=s.u1||m.seen>1.4?1:0}},
 stop:{ini(m,s,q){const o=q.old;m.v={u:o&&o.s==m.s-1&&o.c==m.c&&o.v&&o.v.u>s.u0-240?o.v.u:s.u0,x:0,z:0,yaw:0,v:0,hp:1,h:0};m.j=0;m.w1=0},run(q,m,s,dt){const v=m.v;q.drive(m,s);const d=q.near(v.x,v.z);if(!m.ph){if(d<30||v.hp<1)q.hot(m,s);return 0}
   // flat out, then stuck behind something: that is when a sword catches up
   m.w1-=dt;if(m.w1<=0){m.j^=1;m.w1=m.j?5.5:4.6}const go=m.j?(d>40?5:8.4)*(.55+.45*v.hp):.6;v.v+=(go-v.v)*Math.min(1,dt*2.2);v.u=Math.min(s.w.n,v.u+v.v*dt);m.f=1-v.hp;q.waves(m,s,dt,.8,v);return v.hp<=0?1:v.u>=s.w.n-1||d>95?-1:0}},
 chase:{ini(m,s){m.u=s.u0;const p=s.w.p[0];m.a=[q0(p[0],p[1])]},run(q,m,s,dt){const a=m.a[0],d=q.near(a.x,a.z);if(!m.ph){if(d<13)q.hot(m,s);return 0}
   // he films over his shoulder, so he is never as fast as he could be, and he has to stop for breath
   m.w1=(m.w1||0)+dt;const puff=m.w1%11>8.6,go=(d>34?4.2:d>20?6:7)*(puff?.55:1)*(1-.22*cl(m.u/s.w.n));a.v+=(go-a.v)*Math.min(1,dt*3);m.u=Math.min(s.w.n,m.u+a.v*dt);const p=q.at(s.w,m.u,1.2);q.walk(a,p[0],p[1],dt,1);m.f=m.u/s.w.n;m.lost=d>70?(m.lost||0)+dt:0;return d<2.4||m.u>=s.w.n&&d<9?1:m.lost>5?-1:0}},
 vigil:{ini(m,s,q){m.n=52;m.a=[q0(m.x,m.z),q0(m.x+30,m.z+9),q0(m.x+32,m.z+10),q0(m.x-19,m.z+3),q0(m.x+24,m.z-4),q0(m.x-24,m.z-1)];m.a.forEach((a,i)=>{const p={x:a.x,z:a.z};q.c.W3.collide(p,.5);a.x=p.x;a.z=p.z});m.a[0].yaw=2.2;m.a[0].p=5},run(q,m,s,dt){const d=q.near(m.x,m.z),[z,D,J,A,B,O]=m.a;if(!m.ph){if(d<s.r+1)q.hot(m,s);return 0}if(d<s.r+3)m.n-=dt;const t=52-m.n;m.f=cl(t/52);
   // people pass, and do not stop. Then two of them do
   const to=(a,x,z,v)=>{const l=hyp(x-a.x,z-a.z);const g=l>.4?v:0;a.v+=(g-a.v)*Math.min(1,dt*5);if(l>.05){const k=a.v*dt/l;q.walk(a,a.x+(x-a.x)*Math.min(1,k),a.z+(z-a.z)*Math.min(1,k),dt)}return l};
   if(t<17){to(A,m.x+(A.x<m.x-2.5?-1.5:26),m.z+(A.x<m.x+3?2.8:3),1.5);to(B,m.x-26,m.z+(B.x>m.x-3?-2.4:-3),1.35)}if(t>21){const l=to(D,m.x+1.0,m.z+.55,3.4);if(l<.6)D.p=4;if(l<2)D.yaw+=angD(D.yaw,Math.atan2(D.x-m.x,D.z-m.z))*Math.min(1,dt*6);const j=to(J,m.x+1.9,m.z-.9,3.1);if(j<1)J.yaw+=angD(J.yaw,Math.atan2(J.x-m.x,J.z-m.z))*Math.min(1,dt*6)}z.v=cl((t-36)/9);if(O&&t>25){const l=to(O,m.x-1.7,m.z-.7,3.2);if(l<1)O.yaw+=angD(O.yaw,Math.atan2(O.x-m.x,O.z-m.z))*Math.min(1,dt*6)}
   return m.n<=0?1:0}}};
const q0=(x,z)=>({x,z,yaw:0,v:0,hp:1,p:0,ph:0});
const FAIL={protect:[['J','Get back in there. She is still talking, so she is still alive.']],door:[['W','That was one set of doors. We have a second set. We do not have a third.']],lead:[['J','She is hiding. She is good at that. Go back and find her.']],escort:[['J','They ran back to where you found them. Try again. Slower.']],tail:[['T','He lost you. He does the same loop every night. Go back to the start.']],stop:[['T','He got away. He will be back in a minute. He forgot something. He always forgets something.']],chase:[['T','He lost you, and he is so happy. He is going back to do it again for the camera.']],smash:[['D','I passed out for a second there. I am all right. Try it again.']]};
const NAME={0:'downtown',5:'Richmond',6:'Burnaby',7:'Surrey',8:'North Vancouver'};
export class Story{
 // c: what the game lends us, see main.js
 constructor(c){this.c=c;this.m=null;this.R=[];this.said='';this.gap=3;this.tr=0;this.lure_={x:0,z:0,y:0,d:0,st:1,npc:{id:0,type:4}};this.tg=[];this.rigs={};this.t=0;this.msgT=0;this.nb=null;this.play=null;this.cr=[];
  const S=c.scene,mat=this.mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.18,side:2}),glow=this.glow=new T.MeshBasicMaterial({vertexColors:true});glow.color.setScalar(1.5);
  this.props={};for(const k in PROPS){const[a,b]=PROPS[k](),n=k=='stall'||k=='pump'?3:1;this.props[k]=Array.from({length:n},()=>{const g=new T.Group(),q=new T.Mesh(a,mat);q.castShadow=q.receiveShadow=true;g.add(q,new T.Mesh(b,glow));g.visible=false;S.add(g);return g})}
  // light the van throws ahead of itself, and the two lamps on the ambulance
  const beam=new T.Mesh(new T.PlaneGeometry(4.6,9).rotateX(-PI/2).translate(0,.07,-7),new T.MeshBasicMaterial({map:c.W3.L.rad,color:'#c9a877',transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}));beam.visible=false;S.add(beam);this.beam=beam;
  this.lamp=[-1,1].map(s=>{const l=new T.Mesh(new T.BoxGeometry(.52,.17,.3),new T.MeshBasicMaterial({color:'#ff2a1a'}));l.position.set(s*.44,2.53,-.35);this.props.amb[0].add(l);return l});
  const ring=this.ring=new T.Mesh(new T.CylinderGeometry(1,1,1.1,48,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{uC:{value:new T.Color('#9fdcff')}},vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 uC;void main(){gl_FragColor=vec4(uC*1.2,.45*pow(1.-h,2.2));}'}));ring.visible=false;ring.layers.set(1);S.add(ring);
  if(typeof document!='undefined'){const st=document.createElement('style');st.textContent='#hud>#radio{left:calc(50% - 43px);bottom:12px;transform:translateX(-50%);width:max-content;max-width:min(440px,calc(100vw - 444px));padding:5px 13px 7px;background:rgba(6,12,18,.72);border-left:3px solid var(--w,#fff);border-radius:3px;font-size:19px;font-weight:600;line-height:1.15;opacity:0;transition:opacity .22s}#hud>#radio.on{opacity:1}#radio b{display:block;color:var(--w,#fff);font-size:14px;font-weight:700;line-height:1.2}.pick #card.sm{opacity:0}.pick #hud>#radio{bottom:auto;top:27%;left:44%;max-width:min(440px,calc(100vw - 280px))}@media(max-height:400px){#hud>#radio{font-size:17px}}@media(max-width:760px){#hud>#radio{font-size:15px;padding:4px 9px 5px}}.chs{list-style:none;margin:0;padding:0}.chs li{display:grid;grid-template-columns:30px 1fr auto;gap:2px 10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--ln)}.chs i{font:900 26px/1 "Big Shoulders Stencil Display",sans-serif;font-style:normal;color:#5f7382}.chs .ok i,.chs .now i{color:var(--ice)}.chs b{font-size:19px;font-weight:700}.chs span{grid-column:2;color:var(--dim)}.chs .b{grid-column:3;grid-row:1/3;margin:0}.chs .hid b{color:#5f7382}';document.head.append(st);
   const e=this.el=document.createElement('div');e.id='radio';e.setAttribute('aria-live','polite');e.append(document.createElement('b'),document.createElement('span'));document.querySelector('#hud').append(e)}}
 get CH(){return CH}
 get st(){return this.c.S.st}
 on(){return this.c.opt.story!==false}
 // the next chapter not done yet, giving credit for bosses that were beaten without it. One that is under way comes first,
 // so an old save finishes what it was doing before it goes back to meet somebody new
 next(){const o=this.st,S=this.c.S;if(o.s>0&&!o.d.includes(o.c))return o.c;for(let c=0;c<N;c++){if(o.d.includes(c))continue;const d=CH[c].deed;if(d&&!(o.c==c&&o.s>0)&&[].concat(d).every(i=>S.bs.includes(i))){o.d.push(c);continue}return c}return-1}
 get step(){return this.m?CH[this.m.c].s[this.m.s]:null}
 get lead(){return!!this.m&&this.m.by==this.c.net.id}
 get replay(){return!!this.m&&this.st.d.includes(this.m.c)}
 // is something going on that a phone call would spoil?
 get busy(){return!!this.m&&this.m.ph>0}
 // the docks fight can be had again from the Story view
 get kilo(){return!!this.m&&this.step.k=='boss'&&this.step.i==0}
 // ---------- everybody who is here and standing. near() also remembers who it was
 crew(){const L=this.cr;L.length=0;const{c}=this;if(!c.P.down&&!c.dead())L.push(c.P);for(const o of c.pl.values())if(!o.down&&c.together(o.id)&&c.net.peers.get(o.id)?.act)L.push(o);return L}
 near(x,z){let b=1e9;this.nb=null;for(const p of this.cr){const px=p==this.c.P?p.x:p.tx,pz=p==this.c.P?p.z:p.tz,d=hyp(px-x,pz-z);if(d<b){b=d;this.nb=p}}return b}
 at(w,u,r=0){if(r){const a=this.at(w,u-r),b=this.at(w,u),d=this.at(w,u+r);return[(a[0]+b[0]+d[0])/3,(a[1]+b[1]+d[1])/3]}u=cl(u,0,w.n);let i=1;while(i<w.L.length-1&&w.L[i]<u)i++;const k=(u-w.L[i-1])/(w.L[i]-w.L[i-1]||1),a=w.p[i-1],b=w.p[i];return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]}
 // move somebody one step, round walls, facing the way they go
 walk(a,x,z,dt){const p={x,z},ox=a.x,oz=a.z;this.c.W3.collide(p,.35);a.x=p.x;a.z=p.z;const dx=a.x-ox,dz=a.z-oz;if(dx*dx+dz*dz>1e-6)a.yaw+=angD(a.yaw,Math.atan2(-dx,-dz))*Math.min(1,dt*9)}
 follow(a,o,dt,gap){const{c}=this,me=o==c.P||o.tx==null,X=me?o.x:o.tx,Z=me?o.z:o.tz,dx=X-a.x,dz=Z-a.z,l=hyp(dx,dz)||1,go=l>gap?Math.min(6.2,(l-gap+.5)*1.9):0;a.v+=(go-a.v)*Math.min(1,dt*6);const ox=a.x,oz=a.z;this.walk(a,a.x+dx/l*a.v*dt,a.z+dz/l*a.v*dt,dt);a.stk=l>gap+3&&hyp(a.x-ox,a.z-oz)<a.v*dt*.35?(a.stk||0)+dt:0;
  // lost behind something: they catch up while nobody is looking
  if(l>36||a.stk>2.2&&!c.sees(a.x,a.z)){const w=(o.yaw??o.tyaw??0)+(Math.random()-.5),x=X+Math.sin(w)*3.5,z=Z+Math.cos(w)*3.5;if(!c.W3.solidAt(x,z)&&c.W3.inLand(x,z)){a.x=x;a.z=z;a.stk=0}}}
 drive(m,s){const v=m.v,p=this.at(s.w,v.u,3.4),a=this.at(s.w,v.u-2),b=this.at(s.w,v.u+3);v.x=p[0];v.z=p[1];v.yaw=v.yw=v.yw==null?Math.atan2(a[0]-b[0],a[1]-b[1]):v.yw+angD(v.yw,Math.atan2(a[0]-b[0],a[1]-b[1]))*.12}
 // the dead close enough to bite. hp runs from 1 to 0, and mends slowly when they are left alone
 bitten(a,dt,r,per){let n=0;for(const z of this.c.Zs.values())if(z.aw&&z.type<3&&!z.pal&&!(z.fz>0)&&hyp(z.x-a.x,z.z-a.z)<r+(z.type==2?.5:0))n++;a.sc=n>0;if(n)a.hp-=dt*.01*per*Math.min(3,n);else a.hp=Math.min(1,a.hp+dt*.012)}
 // she looks after herself, and after you: whatever comes within reach of her gets the flat of it. Costs nothing if nothing is near
 strike(a,dt,r=2.3){a.cd=(a.cd||0)-dt;a.sw=Math.max(0,(a.sw||0)-dt);if(a.cd>0)return null;let b=null,d=r;for(const z of this.c.Zs.values()){if(!z.aw||z.type>2||z.pal||z.act=='die')continue;const q=hyp(z.x-a.x,z.z-a.z);if(q<d){d=q;b=z}}if(!b)return null;a.cd=1.05;a.sw=.55;a.yaw=Math.atan2(a.x-b.x,a.z-b.z);this.c.hit(b,34+9*this.c.lv10(),b.x-a.x,b.z-a.z);return b}
 // holding a place with her: she goes for what is nearest, and comes back to your side
 beside(m,s,dt){const a=m.a[0];if(s.calm||s.cast?.[0]!='rowan')return;if(s.save&&m.f<s.save)return;if(s.save&&!m.gale){m.gale=1;this.gale(a,m)}a.p=6;let b=null,d=13;for(const z of this.c.Zs.values()){if(!z.aw||z.type>2||z.pal||hyp(z.x-m.x,z.z-m.z)>s.r+7)continue;const q=hyp(z.x-a.x,z.z-a.z);if(q<d){d=q;b=z}}
  const h=s.apos[0],X=b?b.x:h[0]*.35+m.x*.65+2.2,Z=b?b.z:h[1]*.35+m.z*.65+1.2,l=hyp(X-a.x,Z-a.z),go=l>(b?1.6:.7)&&!(a.sw>.1)?Math.min(5.4,l*2.2):0;a.v+=(go-a.v)*Math.min(1,dt*7);if(l>.05)this.walk(a,a.x+(X-a.x)/l*a.v*dt,a.z+(Z-a.z)/l*a.v*dt,dt);this.strike(a,dt)}
 // her entrance: the wind comes up with leaves in it, and the ones round you go down
 gale(a,m){const{fx,snd}=this.c;snd('roar',a.x,a.z,.5);for(const z of[...this.c.Zs.values()]){const d=hyp(z.x-m.x,z.z-m.z);if(d<15&&z.type<3&&!z.pal)this.c.hit(z,3000,z.x-a.x,z.z-a.z)}this.leaves(m.x,m.z,70,9)}
 leaves(x,z,n,r){const{fx}=this.c;for(let i=0;i<n;i++){const w=Math.random()*6.283,q=r*Math.sqrt(Math.random());fx.spark(x+Math.cos(w)*q,.3+Math.random()*2,z+Math.sin(w)*q,1,['#7fd06a','#c9a13c','#a8d86a'][i%3],5,1.3,1.5)}}
 waves(m,s,dt,k=1,at){if(!s.n||(m.w-=dt*k)>0)return;m.w=s.ev;const np=this.cr.length||1,x=at?at.tx??at.x:m.x,z=at?at.tz??at.z:m.z;m.wn=(m.wn||0)+1;this.c.wave(x,z,Math.min(8,s.n+(np-1)*2),7,22)}
 hot(m,s){if(this.c.job()||this.c.ev())return;m.ph=1;this.live=m.c;this.c.quiet();m.w=s.siren?.5:1.6}
 // ---------- starting, finishing, losing a step
 begin(c,s,soft){const st=CH[c].s[s];if(!st){this.m=null;return}this.old=this.m;const m={c,s,by:this.c.net.id,t:0,ph:0,n:0,f:0,w:2,x:st.x??0,z:st.z??0,a:[],v:null,h:[],said:0,seen:0};
  if(st.gate){m.x=this.c.W3.GATE.x-9;m.z=this.c.W3.GATE.z}if(st.keep&&this.old?.a?.[0]&&this.old.c==c&&(this.old.s==s-1||this.old.s==s)){m.x=this.old.a[0].x;m.z=this.old.a[0].z}else if(st.x!=null&&st.k!='vigil'){const p={x:m.x,z:m.z};this.c.W3.collide(p,.9);m.x=p.x;m.z=p.z}
  if(st.apos&&!st.at)m.a=st.apos.map(p=>q0(...p));K[st.k].ini?.(m,st,this);if(m.v)this.drive(m,st);this.m=m;
  if(!s&&this.cardC!=c&&!soft){this.cardC=c;this.c.card(CH[c].t,'Chapter '+(c+1),1)}this.voice(m,st);this.tgSync()}
 voice(m,st){const k=m.c+'.'+m.s;if(this.said==k)return;this.said=k;this.R=this.R.filter(r=>!r.mid);if(st.in)this.say(st.in);const B=st.k=='ride'&&st.p>4?this.c.BOSS[st.p-4]:null;if(B&&this.c.S.lvl<B.lv-3&&!this.replay)this.say([['J','You could go now. You could also answer a few calls first, get stronger, and live. No rush.']])}
 // does he know her yet?
 // (or he is in a friend's chapter that is about her)
 get met(){const c=this.m?.c;return this.st.d.includes(MET)||c==MET||c==9||c==KNOW}
 get hers(){return this.c.who?.()=='rowan'}
 tells(w,f){return!((w=='R'||f===2)&&!this.met||f===0&&this.c.S.won||f===1&&!this.c.S.won)}
 say(L,mid){for(const[w,t,f]of L)if(this.R.length<16&&this.tells(w,f))this.R.push({w,t,mid})}
 done(m,st){if(st.out)this.say(st.out);this.gh={m,s:st,t:0};const e=m.s>=CH[m.c].s.length-1;this.send({k:'ok',c:m.c,s:m.s});this.credit(m.c,m.s,e);if(!e)this.begin(m.c,m.s+1);else{this.old=null;this.m=null;this.play=null;this.gap=9}}
 credit(c,s,e){const o=this.st,C=this.c;if(e){const nu=!o.d.includes(c);if(nu){o.d.push(c);if(o.c==c)o.s=0;C.gain(Math.round(150*(1+.12*C.lv10())))}if(c<N-1){C.toast('Chapter done: '+CH[c].t,3400);C.snd('level')}C.drop(C.P.x+1.3,C.P.z);C.drop(C.P.x-1.3,C.P.z);if(c==N-1)this.fin=1}
  else if(!o.d.includes(c)&&(this.next()==c||this.lead)&&!(o.c==c&&o.s>s+1)){o.c=c;o.s=s+1;C.snd('pick')}C.save()}
 // everything told, Kilo beaten, and nobody else to wait for: the last scene (ending.js), once. With friends it waits, and stays in the menu
 last(dt){const o=this.st,c=this.c;if(o.e||!c.ending||!c.S.won||this.play!=null||this.next()>=0||c.here()||c.dead()||c.menu()||c.job()||c.ev()||c.P.down)return;if(c.net.links.size){if(!this.told){this.told=1;c.toast('There is one more scene. It waits for you in the menu, under Story.',5200)}return}c.ending()}
 end(){this.fin=0;this.c.card('Same city','Somebody came.',2);this.c.snd('level');this.c.call(16)}
 fail(m,st){const L=st.fail||FAIL[st.door?'door':st.k];this.c.toast('Not this time. Go again',2200);this.c.snd('groan');this.R.length=0;if(L&&this.tr++<6)this.say(L);this.send({k:'no',c:m.c,s:m.s});this.old=null;this.begin(m.c,m.s,1)}
 drop(){this.m=null;this.gh=null;this.old=null;this.tgSync();this.hide()}
 // the player got back up somewhere else: put him where the step begins, and set it up again
 back(){const m=this.m,c=this.c,s=this.step;if(!m||!this.on()||m.ph<1&&!this.kilo)return;if(this.kilo){this.put(c.W3.GATE.x-13,c.W3.GATE.z);return}if(c.home()!=s.p)return;const L=s.at?s.at[0]:s.w?this.at(s.w,s.u0||0):s.x==null?[this.m.x,this.m.z]:[s.x,s.z];if(this.lead){this.old=null;this.begin(m.c,m.s,1)}const o=this.m.a[0]&&s.keep?this.m.a[0]:null;this.put(o?o.x:L[0],o?o.z:L[1],s.k=='go'?18:s.k=='chase'?17:24)}
 put(x,z,r=2){const{c}=this,W=c.W3;for(let t=0;t<60;t++){const a=Math.random()*6.283,q=r*(1-t*.012),X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(!W.inLand(X,Z,1)||W.solidAt(X,Z))continue;const l=hyp(x-X,z-Z)||1;if(r>3&&t<45&&W.ray({x:X,y:1.4,z:Z},{x:(x-X)/l,y:0,z:(z-Z)/l},l)<l-3)continue;c.P.x=X;c.P.z=Z;c.P.y=0;c.P.yaw=Math.atan2(X-x,Z-z);c.P.inv=3;c.fresh();return}}
 // ---------- from the menu
 again(i){if(!Number.isInteger(i)||i<0||i>=N||!this.c.go())return;const S=CH[i].s[0];this.drop();this.R.length=0;this.said=this.mk='';this.cardC=-1;this.gap=.6;this.play=i;const p=S.k=='ride'?0:S.p||0;if(this.c.home()!=p||this.c.here()!=p)this.c.ride(p);const f=S.at?S.at[0]:[S.x,S.z];if(S.x!=null||S.at)this.put(f[0],f[1],S.k=='smash'?46:40);this.c.fade()}
 pane(){const o=this.st,n=this.next(),L=CH.map((h,i)=>{const ok=o.d.includes(i),now=i==n||this.play==i;return ok||now?`<li class="${ok?'ok':'now'}"><i>${i+1}</i><b>${h.t}</b>${ok?`<button class="b" data-ch="${i}">Play again</button>`:''}<span>${ok&&!now?h.d:this.play==i?'Playing it again now.':h.d+(o.c==i&&o.s?` Step ${o.s+1} of ${h.s.length}.`:'')}</span></li>`:`<li class="hid"><i>${i+1}</i><b>Not yet</b></li>`});
  return`<label class="ck"><input type="checkbox" id="sto" ${this.on()?'checked':''}> Follow the story</label><p>${n<0?'You have seen it through. The calls keep coming, and you keep answering.':'The pale marker is the next step. It waits for you as long as you like.'}</p><ul class="chs">${L.join('')}</ul>${this.hers?"<p>You are playing as Clair, so you see the story from her side: her lines are yours, and the Bear is there where she would be.</p>":''}${n<0&&this.c.S.won?this.c.net.links.size?'<p>The last scene plays when you are on your own.</p>':`<button class="b" id="endgo">${o.e?'Watch the ending again':'Watch the ending'}</button>`:''}`}
 // ---------- what the screen says
 // the way there: a station if it is another city, a gate if it is a boss
 trip(s){const{c}=this,h=c.here(),W=c.W3,arena=s.k=='boss'&&s.i>0,want=arena?4+s.i:s.p;if(h>0&&h<5)return null;if(h==want){if(!arena)return null;const g=W.CITY[s.i-1].gate;return{x:g[0],z:g[1],o:'Find '+c.BOSS[s.i].n}}const rg=h>4?h-4:0;let b=null,d=1e9;for(const t of W.STN)if(t.rg==rg){const q=hyp(t.px-c.P.x,t.pz-c.P.z);if(q<d){d=q;b=t}}return b&&{x:b.px,z:b.pz,o:want?'Take the SkyTrain to '+NAME[want]:'Take the SkyTrain downtown'}}
 // the quiet before a chapter begins: no marker at all, or the old one would show first and then jump away
 lull(){return this.on()&&!this.m&&!this.c.here()&&this.t<400&&(this.play!=null||this.next()>=0)&&!this.c.job()}
 // where the next chapter starts
 ahead(){const s=this.on()&&CH[this.next()]?.s[0];return s&&s.x!=null?{x:s.x,z:s.z}:null}
 goal(){const m=this.m,s=this.step;if(!m||!this.on()||s.k=='level'||this.c.job()&&!m.ph)return null;const g=this.trip(s),h=this.c.here();
  // he came to this city on his own account: its boss comes first, the story can wait
  if(g&&h>4&&!m.ph&&h!=(s.k=='boss'&&s.i>0?4+s.i:s.p)&&!this.c.S.bs.includes(h-4))return null;if(g)return this.G(g.x,g.z,g.o);if(this.c.here()&&this.c.here()<5)return null;
  if(s.k=='lab'){let b=null,d=1e9;this.c.W3.LABS.forEach((l,i)=>{if(s.i>=0?i!=s.i:this.c.S.labs.includes(i))return;const q=hyp(l.x-this.c.P.x,l.z-this.c.P.z);if(q<d){d=q;b=l}});return b&&this.G(b.x,b.z,s.i<0?'Destroy the '+b.n:s.o,'#8dff3a')}
  if(s.k=='boss'){const W=this.c.W3;return W.inDock(this.c.P.x,this.c.P.z,-2)?null:this.G(W.GATE.x+6,W.GATE.z,s.o,'#ff4a2a')}
  const o=m.ph||!s.o0?s.o:s.o0;if(m.v)return this.G(m.v.x,m.v.z,o+(s.k=='stop'&&m.ph?`: ${Math.ceil(m.v.hp*100)}%`:m.lost>1.5?'. You are losing him!':m.seen>.4?'. Too close!':''));
  if(s.k=='smash'){let b=null,d=1e9;s.at.forEach((p,i)=>{if(!(m.h[i]>0))return;const q=hyp(p[0]-this.c.P.x,p[1]-this.c.P.z);if(q<d){d=q;b=p}});const a=m.a[0];return b&&this.G(b[0],b[1],m.ph?`${o}: ${m.h.filter(h=>h>0).length} left${a&&a.hp<.97?`. ${s.nm} ${Math.ceil(a.hp*100)}%`:''}`:o)}
  if(s.k=='escort'&&m.ph){const lo=Math.min(...m.a.map(a=>a.hp));return this.G(s.tx,s.tz,o+(lo<.97?`. ${s.nm} ${Math.ceil(lo*100)}%`:''))}
  const a=m.a[0],hp=a&&m.ph&&s.nm&&a.hp<.97?`. ${s.nm} ${Math.ceil(a.hp*100)}%`:'';if(/lead|chase|protect/.test(s.k)&&a)return this.G(a.x,a.z,o+(s.k=='protect'&&m.ph?`: ${Math.ceil(m.n)} s`:'')+hp);
  return this.G(m.x,m.z,o+(s.k=='hold'&&m.ph&&!s.calm?`: ${Math.ceil(m.n)} s`:''))}
 G(x,z,o,c='#c9ecff'){if(o&&this.hers)o=side(o);const g=this.g_??={n:'',st:1};g.x=x;g.z=z;g.o=o;g.c=c;return g}
 text(){return this.g_?.o||''}
 // ---------- hooks the game calls
 // somebody the dead would rather have than you
 lure(z,bd){const m=this.m,s=this.step;if(!m||!m.ph||z.pal||!s.nm||z.type>2)return null;const L=this.lure_;let d=Math.min(bd*.9,18);L.d=0;for(const a of m.a){const q=hyp(a.x-z.x,a.z-z.z);if(q<d&&(q<3||this.c.W3.ray({x:z.x,y:1.1,z:z.z},{x:(a.x-z.x)/q,y:0,z:(a.z-z.z)/q},q)>q-1.6)){d=q;L.d=q;L.x=a.x;L.z=a.z}}return L.d?L:null}
 // what can be broken: boxes, like the vats in a lab. The van is three of them in a row
 tgSync(){const m=this.m,s=this.step,L=this.tg;L.length=0;if(!m)return;const add=(id,x,z,r)=>L.push({id,x,z,hp:1,box:{x0:x-r,x1:x+r,z0:z-r,z1:z+r,h:2.4}});if(s.k=='smash')s.at.forEach((p,i)=>add('s'+i,p[0],p[1],.8));if(s.k=='stop')for(let i=0;i<3;i++)add('s'+i,0,0,.8)}
 tgts(a){const m=this.m,s=this.step;if(!m||!this.tg.length||!this.on())return a;if(s.k=='smash'){for(let i=0;i<this.tg.length;i++)if(m.h[i]>0&&hyp(this.tg[i].x-this.c.P.x,this.tg[i].z-this.c.P.z)<60)a.push(this.tg[i])}else if(m.v&&m.v.hp>0&&hyp(m.v.x-this.c.P.x,m.v.z-this.c.P.z)<80)this.tg.forEach((t,i)=>{const k=(i-1)*1.65;t.x=m.v.x-Math.sin(m.v.yaw)*k;t.z=m.v.z-Math.cos(m.v.yaw)*k;a.push(t)});return a}
 // damage goes to whoever runs the dead; if that is not who runs the story, it is passed on
 dmg(d){if(!d||typeof d.id!='string'||!/^s[0-2]$/.test(d.id))return false;const m=this.m;if(m&&this.lead)this.hit(+d.id[1],num(d.d,0,4000));else this.send({k:'hit',i:+d.id[1],d:num(d.d,0,4000)});return true}
 hit(i,d){const m=this.m,s=this.step;if(!m||!s.hp)return;const k=d/(s.hp*(1+.09*(this.c.lv10()-1))*(1+.5*((this.cr.length||1)-1)));if(s.k=='smash'&&m.h[i]>0){m.h[i]=Math.max(0,m.h[i]-k);if(!m.h[i])this.burst(...s.at[i])}else if(s.k=='stop'&&m.v&&i<3){m.v.hp=Math.max(0,m.v.hp-k);if(!m.v.hp)this.burst(m.v.x,m.v.z)}}
 burst(x,z){const{fx,snd}=this.c;snd('boom',x,z,.8);snd('glass',x,z);fx.spark(x,1.2,z,40,'#7dff3a',8,1);fx.spark(x,1,z,24,'#ffb060',7,.9);for(let i=0;i<14;i++)fx.breath(x+Math.random()*3-1.5,.4+Math.random()*2,z+Math.random()*3-1.5,'#4a4a48',.7)}
 boss(d){if(d?.k=='die'){const m=this.m,s=this.step;if(m&&s.k=='boss'&&(d.f|0)==s.i)m.won=1}}
 // no wandering dead while a man is getting his breath back
 hush(){const m=this.m,s=this.step;if(!m||!s.calm||s.p!=this.c.here()||m.ph<1&&s.k!='vigil')return;const{c}=this;for(const z of[...c.Zs.values()])if(hyp(z.x-m.x,z.z-m.z)<58)c.lose(z)}
 // ---------- co-op
 // chapters are numbered from 100 on the wire: a phone with the old ten chapters means something else by the same numbers
 send(d){if(d.c!=null)d.c+=100;if(this.c.net.links.size)this.c.net.send('st',d)}
 share(){const m=this.m,L=a=>[r1(a.x),r1(a.z),r1(a.yaw%(2*PI)),r1(a.v),Math.round(a.hp*100)/100,a.sw>.1?9:a.p|0];this.send({c:m.c,s:m.s,p:m.ph,n:r1(m.n),f:Math.round(m.f*1000)/1000,x:r1(m.x),z:r1(m.z),a:m.a.map(L),v:m.v?[r1(m.v.x),r1(m.v.z),r1(m.v.yaw%(2*PI)),r1(m.v.v),Math.round(m.v.hp*100)/100,r1(m.v.u)]:0,h:m.h.map(h=>Math.round(h*100)/100)})}
 // everything here comes from another phone: only known steps, only sane numbers, only from somebody standing in this city
 recv(d,f){if(!d||typeof d!='object'||!this.c.pl.has(f)||!this.c.together(f)||!this.on()||!this.c.go())return;let m=this.m;
  if(Number.isInteger(d.c))d={...d,c:d.c-100};
  if(d.k=='hit'){if(this.lead)this.hit(num(d.i,0,2)|0,num(d.d,0,4000));return}
  if(d.k=='ok'||d.k=='no'){if(!m||m.by!=f||d.c!==m.c||d.s!==m.s)return;const st=this.step;if(d.k=='no'){this.c.toast('Not this time. Go again',2200);this.R.length=0;return}if(m.seen<1.2)return;if(st.out)this.say(st.out);this.gh={m,s:st,t:0};const e=m.s>=CH[m.c].s.length-1;this.credit(m.c,m.s,e);if(e||!SHARE(CH[m.c].s[m.s+1])){this.m=null;this.gap=e?9:1.5;this.tgSync()}else m.seen=0;return}
  if(d.k!==undefined)return;const c=d.c,s=d.s;if(!Number.isInteger(c)||!Number.isInteger(s)||!CH[c]?.s[s]||c<0||s<0)return;const st=CH[c].s[s];if(!SHARE(st))return;
  // two people running something in one city: the lower name leads, the other joins in
  if(m&&m.by!=f&&(this.lead?m.ph>0&&this.c.net.id<f:m.age<2.5&&m.by<f))return;
  const nu=!m||m.c!=c||m.s!=s||m.by!=f;if(nu){if(this.t-(this.nuT??-9)<.4)return;this.nuT=this.t;const was=m&&m.c==c&&m.by==f,same=m&&m.c==c&&m.s==s?m.seen:0;this.old=null;m=this.m={c,s,by:f,t:0,ph:0,n:0,f:0,w:3,x:0,z:0,a:[],v:null,h:[],said:0,seen:same?same:was?1.2:0,age:0};K[st.k].ini?.(m,st,this);if(!was)this.c.toast(`${this.c.pl.get(f).n||'A friend'}: ${CH[c].t}`,2600);this.voice(m,st)}
  m.age=0;m.ph=d.p?1:0;m.n=num(d.n,0,999);m.f=num(d.f,0,1);const ok=(x,z)=>{const q=this.c.place(x,z);return q==st.p};if(ok(num(d.x),num(d.z))){m.x=num(d.x);m.z=num(d.z)}const want=st.cast?st.cast.length:st.door?1:0;
  if(Array.isArray(d.a))for(let i=0;i<want;i++){const a=d.a[i];if(!Array.isArray(a)||!ok(num(a[0]),num(a[1])))continue;const o=m.a[i]??=q0(num(a[0]),num(a[1]));o.tx=num(a[0]);o.tz=num(a[1]);o.tw=num(a[2],-7,7);o.v=num(a[3],0,9);o.hp=num(a[4],0,1);o.p=num(a[5],0,9)|0;if(o.p==9&&!(o.sw>0))o.sw=.55}
  if(Array.isArray(d.v)&&(st.k=='tail'||st.k=='stop')&&ok(num(d.v[0]),num(d.v[1]))){const v=m.v;v.tx=num(d.v[0]);v.tz=num(d.v[1]);v.tw=num(d.v[2],-7,7);v.v=num(d.v[3],0,12);v.hp=num(d.v[4],0,1);v.u=num(d.v[5],0,st.w.n)}
  if(Array.isArray(d.h)&&st.at)m.h=st.at.map((_,i)=>num(d.h[i],0,1));if(nu)this.tgSync()}
 mirror(m,dt){const k=1-Math.exp(-10*dt),go=o=>{if(o.sw>0)o.sw-=dt;if(o.tx==null)return;if(hyp(o.tx-o.x,o.tz-o.z)>12){o.x=o.tx;o.z=o.tz}o.x+=(o.tx-o.x)*k;o.z+=(o.tz-o.z)*k;o.yaw+=angD(o.yaw,o.tw)*k};m.a.forEach(go);if(m.v)go(m.v)}
 // ---------- every frame
 update(dt){const c=this.c,P=c.P;this.t+=dt;{const o=c.S.st.d.includes(N-1)&&c.S.won?.6:0;if(o!=this.op)c.open(this.op=o)}if(this.S_!=c.S){this.S_=c.S;this.drop();this.R.length=0;this.said=this.mk='';this.play=null;this.live=-1}this.speak(dt);if(!c.go()){return}if(!this.on()){if(this.m)this.drop();return}
  this.crew();let m=this.m;if(this.fin&&!this.R.length&&!this.now)this.end();
  if(!m){if(!this.R.length&&(this.gap-=dt)<=0&&!c.dead()&&!c.menu()){this.gap=1;const i=this.play??this.next();if(i>=0){const o=this.st;this.begin(i,this.play==null&&o.c==i?o.s:0)}else this.last()}return}
  const s=this.step;m.t+=dt;
  // in the middle of a chapter nobody else rings, unless you have clearly gone off to do something else
  if(m.ph||m.s&&!s.soft&&m.t<150)c.quiet();
  if(!this.lead){m.seen+=dt;m.age+=dt;this.mirror(m,dt);
   // the one in charge has gone quiet: the lowest name still here carries on from what everybody saw
   if(m.age>2.5){let id=c.net.id;for(const p of this.cr)if(p.id&&p.id<id)id=p.id;if(!c.together(m.by)&&s.p!=c.here()||m.age>7){this.drop();this.R.length=0;this.gap=2;return}if(id==c.net.id&&s.p==c.here()){m.by=id;m.w=2;for(const a of m.a)a.tx=null;if(m.v)m.v.tx=null;if(s.w&&!m.v)m.u=m.f*s.w.n;if(s.k=='escort')m.w0=null}}}
  else{const away=s.p!=null&&s.k!='boss'&&s.k!='ride'&&s.k!='level'&&c.here()!=s.p;
   if(away){if(m.ph){this.begin(m.c,m.s,1);return}m.f=0}
   else if(!s.skip||!c.S.bs.includes(s.skip)||this.replay){const r=!this.cr.length&&s.k!='boss'?0:K[s.k].run(this,m,s,dt);
    // walked off and left it: it goes back to waiting
    if(m.ph&&this.cr.length&&!m.v){const o=m.a[0]||(s.at?{x:s.at[0][0],z:s.at[0][1]}:m);if(this.near(o.x,o.z)>(s.at?140:95)){this.begin(m.c,m.s,1);return}}
    if(r>0){this.done(m,s);return}if(r<0){this.fail(m,s);return}}
   else{this.said=m.c+'.'+m.s;this.credit(m.c,m.s,false);this.begin(m.c,m.s+1);return}
   if((m.ph||this.live==m.c&&m.s)&&SHARE(s)&&c.net.links.size&&(this.msgT-=dt)<0){this.msgT=.12;this.share()}}
  if(this.m!=m)return;
  // things said along the way, at the same moment for everyone
  if(s.mid&&(m.ph||/go|lab/.test(s.k))){if(s.k=='lab')m.f=cl(m.t/40);while(m.said<s.mid.length&&m.f>=s.mid[m.said][0]){const q=s.mid[m.said++],k=m.c+'.'+m.s;if(this.mk!=k){this.mk=k;this.mn=0}if(m.said>this.mn){this.mn=m.said;this.say([q.slice(1)],1)}}}
  if(s.say&&m.ph&&m.a[0]&&(this.sayT=(this.sayT??2)-dt)<0){this.sayT=4.5+Math.random()*3;const a=m.a[Math.random()*m.a.length|0];if(a&&hyp(a.x-P.x,a.z-P.z)<26)c.float(a.x,a.z,s.say[Math.random()*s.say.length|0])}
  if(s.siren&&m.ph&&(this.sirT=(this.sirT||0)-dt)<0){this.sirT=3.4;c.snd('siren',m.x,m.z,1)}
  // vans are solid
  if(m.v){const v=m.v,dx=P.x-v.x,dz=P.z-v.z,s_=Math.sin(v.yaw),c_=Math.cos(v.yaw),lx=dx*c_-dz*s_,lz=dx*s_+dz*c_,ex=1.42-Math.abs(lx),ez=3.05-Math.abs(lz);if(ex>0&&ez>0&&P.y<2.2){if(ex<ez){const k=(lx<0?-1:1)*ex;P.x+=k*c_;P.z-=k*s_}else{const k=(lz<0?-1:1)*ez;P.x+=k*s_;P.z+=k*c_}}}}
 speak(dt){const e=this.el;if(!e)return;const c=this.c,q=this.now;if(!c.go()){if(q){this.now=null;e.classList.remove('on')}return}if(q){if((q.d-=dt)<.25)e.classList.remove('on');if(q.d<=0)this.now=null;return}if(!this.R.length||c.quietNow())return;const r=this.R.shift(),w=this.hers&&HER[r.w]||WHO[r.w];r.d=1.35+r.t.length*.052;this.now=r;e.style.setProperty('--w',w[1]);e.firstChild.textContent=w[0];e.lastChild.textContent=r.t;e.classList.add('on');if(r.w!='Y'&&this.lastW!=r.w)c.snd('radio');this.lastW=r.w}
 // ---------- drawing
 hide(){for(const k in this.props)for(const g of this.props[k])g.visible=false;for(const k in this.rigs)this.rigs[k].root.visible=false;this.beam.visible=this.ring.visible=false}
 rig(k){let r=this.rigs[k];if(r)return r;const[b,i,s,c,has,hat]=CAST_[k];r=b=='bear'?hero(DEF):b=='rowan'?rowanNpc():zombie(b,i);if(b=='bear'){r.mel.visible=r.gun.visible=false;r.lod=()=>{}}if(r.far)CAST.add(r);r.sc=s;r.id=i;if(r.stick)r.stick.visible=k=='live';
  if((b=='rowan'||b=='bear')&&!r.arm){const w=r.arm=weapon('longsword',b=='bear'?'#6cc8ff':'#8fe07a');w.position.set(0,-.07,-.02);w.rotation.x=-1.35;w.visible=false;r.B.hR.add(w)}
  if(b=='rowan'||b=='bear')r.worn=[];else r.worn=hat?[{n:hat,c:new T.Color(hat=='cap'?'#3a4a5c':'#7a3a34')}]:[];if(c){const u=r.mat.userData.u;u.uCoat.value.set(c[0]).multiplyScalar(b=='cvB'?1.35:1.55);u.uLeg.value.set(c[1]).multiplyScalar(1.7);u.uHair.value.set(c[2]).multiplyScalar(1.1);u.uPat.value.w=0}
  if(has){const o=new T.Mesh((this.bags??={})[has]??=CARRY[has](),this.mat);if(has=='bag'){o.position.set(-.21,-.02,.05);o.rotation.set(0,PI/2,.08);r.B.hips.add(o)}else r.B.hL.add(o)}
  r.root.visible=false;this.c.scene.add(r.root);return this.rigs[k]=r}
 // people do not vanish when a step is over: they stay until you look away
 draw(dt,t,settle){this.settle=settle||ease;this.hide();const c=this.c,g=this.gh;if(!this.on()||!c.go())return;if(this.m)this.show(this.m,this.step,dt,t);if(!g)return;g.t+=dt;const o=g.m.a[0]||g.m.v||g.m,d=hyp(o.x-c.cam.position.x,o.z-c.cam.position.z);if(d>80||g.t>4&&d>14&&!c.sees(o.x,o.z)&&!(g.s.k=='vigil'&&(this.R.length||this.fin||this.now))||g.s.k=='boss'){this.gh=null;return}for(const a of g.m.a){if(a.sw>0)a.sw-=dt;if(!a.p||a.p>5)a.v*=Math.exp(-6*dt)}if(g.m.v)g.m.v.v*=Math.exp(-3*dt);this.show(g.m,g.s,dt,t,1)}
 show(m,s,dt,t,old){const c=this.c,cx=c.cam.position.x,cz=c.cam.position.z,W=c.W3;const far=(x,z)=>hyp(x-cx,z-cz)>150;if(s.p!=null&&s.p!=c.here())return;
  if(s.prop){const L=this.props[s.prop];(s.at||[[m.x,m.z]]).forEach((p,i)=>{if(far(...p)||s.at&&!(m.h[i]>0))return;const g=L[i];if(g.visible)return;g.visible=true;g.position.set(p[0],W.gy(...p),p[1]);g.rotation.y=s.prop=='garden'||s.prop=='tray'?.3:s.prop=='amb'?.35:s.prop=='barr'?-.785:s.prop=='stall'?(i%2?PI:0):i*1.3+.4;if(s.prop=='amb'){g.position.x+=1;g.position.z-=4.6;const on=s.siren&&m.ph&&!old;this.lamp.forEach((l,j)=>l.material.color.set('#ff2a1a').multiplyScalar(on?(Math.sin(t*13+j*PI)>0?3.2:.12):.10))}if(s.prop=='pump'){const w=1+.012*Math.sin(t*26+i);g.scale.set(w,1/w,w)}})}
  if(m.v){const v=m.v,g=this.props[s.gold?'gold':'van'][0];if(!far(v.x,v.z)&&!g.visible){g.visible=true;const y=W.gy(v.x,v.z);g.position.set(v.x,y*.4+.02*Math.sin(t*17)*cl(v.v/5),v.z);g.rotation.set(0,v.yaw,.012*Math.sin(t*6)*cl(v.v/5));this.beam.visible=!old;this.beam.position.set(v.x,y,v.z);this.beam.rotation.y=v.yaw;if(s.k=='stop'&&v.hp<.7&&Math.random()<dt*20*(1-v.hp))c.fx.breath(v.x-Math.sin(v.yaw)*2.2,1.3,v.z-Math.cos(v.yaw)*2.2,'#55504a',.7)}}
  if(s.k=='hold'&&!old&&!s.calm){const g=this.ring;g.visible=true;g.position.set(m.x,.55+W.gy(m.x,m.z),m.z);g.scale.set(s.r,1,s.r)}
  if(s.cast)m.a.forEach((a,i)=>{const k=s.cast[i]=='rowan'&&this.hers?'bear':s.cast[i];if(!k||hyp(a.x-cx,a.z-cz)>75||old&&this.rigs[k]?.root.visible)return;if(s.k=='vigil'&&(i==1||i==2)&&m.f<.39||s.k=='vigil'&&i==5&&m.f<.5||s.save&&m.f<s.save||(k=='rowan'||k=='bear')&&!this.met)return;this.body(k,a,s,m,dt,t,old)})}
 body(k,a,s,m,dt,t,old){const r=this.rig(k),W=this.c.W3,B=r.B;r.root.visible=true;// nobody stands inside you: whoever is that close takes a step back
  const P=this.c.P;let X=a.x-P.x,Z=a.z-P.z,D=hyp(X,Z);if((k=='rowan'||k=='bear')&&a.v<.3&&!(a.sw>0)&&s.k!='vigil')a.yaw+=angD(a.yaw,s.face??Math.atan2(X,Z))*(1-Math.exp(-4*dt));if(D<1.05){if(D<.05){X=-Math.sin(P.yaw);Z=-Math.cos(P.yaw);D=1}X=P.x+X/D*1.05;Z=P.z+Z/D*1.05}else{X=a.x;Z=a.z}r.root.position.set(X,W.gy(X,Z)-.01,Z);r.root.rotation.y=a.yaw;
  r.root.scale.setScalar(r.sc);r.lod?.(hyp(a.x-this.c.cam.position.x,a.z-this.c.cam.position.z)>this.c.lodAt());const pose=a.p==9?6:a.p||(old?0:m.ph||s.pose==1||s.pose==3||s.pose==4||s.pose>5?s.pose||0:0),fold=pose==5?1-a.v:0,v=pose==5?0:a.v;a.ph+=dt*(1.5+v*(v>2?1.7:3.8));
  ipose(r,PZ_(r.id,a.ph,v,pose!=1&&s.k!='chase'),t);if(k=='live')r.stick.visible=true;const w=Math.min(1,v/1.2),i=1-w,sh=Math.sin(t*17)*.03;
  // 2 hands up and shaking, 3 busy with a lock, 4 down on one knee, 5 folded in half
  if(a.sc&&pose<4&&w<.6||pose==2){B.shL.rotation.set(.75*i+1.2,0,.45+sh);B.shR.rotation.set(.75*i+1.2,0,-.45+sh);B.elL.rotation.set(1.7,0,0);B.elR.rotation.set(1.7,0,0);B.spine.rotation.x-=.24;B.head.rotation.y=.6*Math.sin(t*1.9+r.id)}
  else if(pose==3){B.shL.rotation.set(1.05+.05*Math.sin(t*9),0,.12);B.shR.rotation.set(1.05+.07*Math.sin(t*11),0,-.12);B.elL.rotation.set(.75,0,0);B.elR.rotation.set(.8+.1*Math.sin(t*13),0,0);B.spine.rotation.x-=.2;B.head.rotation.set(-.25,.5*Math.max(0,Math.sin(t*.7)),0)}
  else if(pose==4){B.hips.position.y-=.40;B.hips.rotation.x-=.08;B.thL.rotation.set(1.52,0,-.1);B.knL.rotation.set(-1.55,0,0);B.ftL.rotation.set(.05,0,0);B.thR.rotation.set(.06,0,.06);B.knR.rotation.set(-1.62,0,0);B.ftR.rotation.set(-.7,0,0);B.spine.rotation.x-=.22;B.shR.rotation.set(.85,0,-.15);B.elR.rotation.set(.75+.05*Math.sin(t*2.1),0,0);B.shL.rotation.set(.7,0,.12);B.elL.rotation.set(.9,0,0);B.head.rotation.set(.12,0,0)}
  else if(pose==5){const f=fold*fold*(3-2*fold),br=Math.sin(t*1.3)*.025;B.hips.rotation.x-=.62*f;B.spine.rotation.x-=.66*f+br;B.chest.rotation.x-=.62*f+br+.12;B.head.rotation.set(-.55*f-.12,0,.1*f);B.hips.position.z=.16*f;B.thL.rotation.x+=.72*f;B.thR.rotation.x+=.70*f;B.knL.rotation.x-=.30*f;B.knR.rotation.x-=.26*f;B.shL.rotation.set(1.62*f+.1,0,-.08);B.shR.rotation.set(1.70*f+.1,0,.08);B.elL.rotation.set(.15+.2*(1-f),0,0);B.elR.rotation.set(.12+.9*(1-f),0,0)}
  // 6 a sword in her hand, 7 standing at the water with her arms folded. A swing goes over the top of either
  if(r.arm)r.arm.visible=pose==6||a.sw>0;if(pose==6&&w<.6){B.shR.rotation.set(.42,0,.16);B.elR.rotation.set(.75,0,0);B.spine.rotation.y=-.12}
  if(pose==7&&w<.4){B.shL.rotation.set(.62,.55,.05);B.elL.rotation.set(1.75,0,0);B.shR.rotation.set(.58,-.55,-.05);B.elR.rotation.set(1.75,0,0);B.head.rotation.y=.28*Math.sin(t*.35)}
  if(a.sw>0){const u=cl(1-a.sw/.55),e=1-(1-cl((u-.2)/.45))**2.6,on=cl(u*6)*cl((1-u)*4);B.shR.rotation.set((1.45-.3*e)*on+.4*(1-on),0,(1.2-2.1*e)*on);B.elR.rotation.set(.3,0,0);B.spine.rotation.y=(-.5+1.0*e)*on;B.chest.rotation.y=(-.3+.6*e)*on}
  PZ.mo=pose>3&&pose<6?1.5:0;this.settle(r,1-Math.exp(-14*dt),PZ);PZ.mo=0}}
const PZ={id:0,ph:0,v:0,die:0,calm:1},PZ_=(id,ph,v,calm)=>{PZ.id=id;PZ.ph=ph;PZ.v=v;PZ.calm=calm;return PZ};
