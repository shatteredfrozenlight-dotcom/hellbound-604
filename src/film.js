// The opening film. A 66 second video that ships beside the game (film.webm), with the hero's words under it. Can be skipped, and the game
// begins where it ends. If a phone cannot play it, the game simply starts. Nothing here touches the save.
// when he speaks, for how long, and what he says
const SAY=[[1.25,4.3,'Same alarm. Same coffee. Same city.'],[7.35,2.9,'I used to know every face on this street.'],[12.25,4.1,"Then, one morning, there's a man folded in half on the corner."],[16.95,2,'Everybody walked around him.'],[20.25,1.2,'So did I.'],[22.15,2.5,'Then the stores stopped opening.'],[25.35,2.6,'And the sirens never stopped.'],[28.75,4.7,'Out in Surrey, you could smell them before you saw them.'],[35.5,3.1,'I called for help. Nobody came.'],[40.45,1.2,'Enough.'],[43,1.8,'So I trained.'],[51.35,3.2,'And something, out in the cold, trained with me.'],[55.55,1.9,'This is my city.'],[58.85,1.6,"I'm not leaving."]];
export class Film{
 // c: vol() how loud, hush(on) quiet the game underneath
 constructor(c){this.c=c;this.on=false}
 // the app only answers for whole files, so take it whole and play it from memory
 async src(){try{const r=await fetch('film.webm');if(!r.ok)throw 0;return URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:'video/webm'}))}catch{return'film.webm'}}
 start(done){if(this.on)return;this.done=done;this.on=true;this.moved=performance.now();this.at=0;this.c.hush(true);
  const e=this.el=document.createElement('div');e.id='intro';e.innerHTML='<video playsinline disablepictureinpicture disableremoteplayback></video><p class="cap" aria-live="polite"></p><button>Skip</button>';document.body.append(e);document.body.classList.add('film');
  const v=this.v=e.querySelector('video');this.cap=e.querySelector('.cap');this.line=-1;e.querySelector('button').onclick=()=>this.stop();v.volume=Math.min(1,Math.max(0,this.c.vol()));v.onended=v.onerror=()=>this.v==v&&this.stop();
  this.vis=()=>{if(!this.on||!v.src)return;if(document.hidden)v.pause();else{this.moved=performance.now();v.play().catch(()=>{})}};document.addEventListener('visibilitychange',this.vis);
  this.src().then(u=>{if(this.v!=v){if(u[0]=='b')URL.revokeObjectURL(u);return}this.url=u;v.src=u;if(!document.hidden)v.play().catch(()=>this.v==v&&this.stop())})}
 tick(){if(!this.on)return;const v=this.v,t=v.currentTime,now=performance.now();if(t!=this.at||document.hidden){this.at=t;this.moved=now}else if(now-this.moved>8000)return this.stop();// stuck: never keep anyone from the game
  const i=SAY.findIndex(([a,d])=>t>=a&&t<a+d);if(i!=this.line){this.line=i;if(i>=0)this.cap.textContent=SAY[i][2];this.cap.classList.toggle('on',i>=0)}}
 stop(){if(!this.on)return;this.on=false;const e=this.el,v=this.v,u=this.url;this.v=this.url=null;v.onended=v.onerror=null;v.pause();document.removeEventListener('visibilitychange',this.vis);document.body.classList.remove('film');this.c.hush(false);e.classList.add('off');setTimeout(()=>{v.removeAttribute('src');v.load();if(u?.[0]=='b')URL.revokeObjectURL(u);e.remove()},700);this.done?.()}
}
