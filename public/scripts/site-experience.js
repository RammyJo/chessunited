/* One audio element lives for the whole tab, including Astro route changes. */
(()=>{
 if(window.CUExperience)return;window.CUExperience=true;
 const audio=document.getElementById('cu-jingle'),dialog=document.getElementById('cu-entrance'),player=document.querySelector('[data-cu-music]');if(!audio||!dialog||!player)return;
 const $=selector=>document.querySelector(selector),KEY='cu_jingle_v1',SEEN='cu_entrance_v1';
 let saved={};try{saved=JSON.parse(sessionStorage.getItem(KEY)||'{}');}catch{}
 let wanted=saved.wanted!==false,master=Number.isFinite(saved.volume)?Math.max(0,Math.min(1,saved.volume)):.45,muted=saved.muted===true,position=Number.isFinite(saved.position)?Math.max(0,saved.position):0,navigating=false,leaving=false,restored=false,blocked=false;
 const play=$('[data-cu-play]'),settings=$('[data-cu-settings]'),options=$('#cu-music-options'),mute=$('[data-cu-mute]'),slider=$('#cu-music-volume'),state=$('[data-cu-music-state]'),notice=$('[data-cu-music-notice]');
 const time=n=>{const s=Math.floor(Number.isFinite(n)?n:0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify({wanted,muted,volume:master,position:audio.currentTime||position}));}catch{}};
 const inform=text=>{notice.textContent=text;notice.hidden=!text;};
 const duck=()=>{const videoPlaying=Array.from(document.querySelectorAll('video')).some(v=>!v.paused&&!v.ended&&!v.muted&&v.volume>0);audio.volume=master*(videoPlaying?.12:1);};
 function render(){
  const playing=!audio.paused&&!audio.ended;player.classList.toggle('is-playing',playing&&!audio.muted&&master>0);
  play.setAttribute('aria-label',playing?'Pause Chess United jingle':'Play Chess United jingle');play.setAttribute('aria-pressed',String(playing));$('[data-cu-play-icon]').hidden=playing;$('[data-cu-pause-icon]').hidden=!playing;
  state.textContent=audio.error?'Tap play to retry':playing?(audio.muted||master===0?'Muted · Jingle continues':'Official jingle · Playing'):blocked?'Tap play for music':wanted?'Ready to play':'Music paused';
  mute.textContent=audio.muted?'Unmute':'Mute';mute.setAttribute('aria-pressed',String(audio.muted));slider.value=String(Math.round(master*100));
  $('[data-cu-music-time]').textContent=time(audio.currentTime)+' / '+time(Number.isFinite(audio.duration)?audio.duration:153);
 }
 async function start(){
  wanted=true;save();if(audio.error)audio.load();
  try{await audio.play();blocked=false;inform('');}catch(error){if(error.name==='NotAllowedError'){blocked=true;inform('Tap play to start the music.');}else if(error.name!=='AbortError')inform('The jingle could not load. Check your connection, then press play to retry.');}render();
 }
 function stop(){wanted=false;blocked=false;audio.pause();inform('');save();render();}
 function leave(withMusic){
  if(leaving)return;leaving=true;try{sessionStorage.setItem(SEEN,'1');}catch{}
  if(withMusic)void start();else stop();
  dialog.classList.add('is-leaving');
  const finish=()=>{if(dialog.open)dialog.close();dialog.hidden=true;const title=document.querySelector('main h1');if(title){title.tabIndex=-1;title.focus({preventScroll:true});}};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();else setTimeout(finish,430);
 }
 audio.muted=muted;duck();player.hidden=false;render();
 audio.addEventListener('loadedmetadata',()=>{if(!restored){restored=true;if(position>0&&Number.isFinite(audio.duration)&&position<audio.duration)audio.currentTime=position;}render();});
 audio.addEventListener('timeupdate',()=>{position=audio.currentTime;save();render();});
 audio.addEventListener('play',render);audio.addEventListener('playing',()=>{blocked=false;render();});
 audio.addEventListener('pause',()=>{save();render();if(navigating&&wanted)setTimeout(()=>void start(),0);});
 audio.addEventListener('error',()=>{inform('The jingle is temporarily unavailable. You can keep browsing and retry later.');render();});
 play.addEventListener('click',()=>audio.paused?void start():stop());
 settings.addEventListener('click',()=>{options.hidden=!options.hidden;settings.setAttribute('aria-expanded',String(!options.hidden));});
 mute.addEventListener('click',()=>{muted=!audio.muted;audio.muted=muted;save();render();});
 slider.addEventListener('input',()=>{master=Number(slider.value)/100;if(master>0){muted=false;audio.muted=false;}duck();save();render();});
 $('[data-cu-enter]').addEventListener('click',()=>leave(true));$('[data-cu-quiet]').addEventListener('click',()=>leave(false));
 dialog.addEventListener('cancel',event=>{event.preventDefault();leave(false);});
 for(const event of ['play','pause','ended','volumechange'])document.addEventListener(event,e=>{if(e.target instanceof HTMLVideoElement)duck();},true);
 document.addEventListener('astro:before-swap',()=>{navigating=true;save();options.hidden=true;settings.setAttribute('aria-expanded','false');});
 document.addEventListener('astro:page-load',()=>{navigating=false;duck();if(wanted&&audio.paused&&!audio.error)void start();render();});
 addEventListener('pagehide',save);addEventListener('pageshow',e=>{if(e.persisted&&wanted)void start();});
 // If sound was blocked on a returning visit, a genuine interaction can unlock it.
 document.addEventListener('pointerdown',event=>{if(wanted&&audio.paused&&!dialog.open&&!event.target.closest('[data-cu-music]'))void start();},{passive:true});
 if('mediaSession' in navigator){
  try{navigator.mediaSession.metadata=new MediaMetadata({title:'Chess United Jingle',artist:'Chess United',album:'Chess for everyone',artwork:[{src:new URL('/images/logo.webp',location.origin).href,sizes:'560x560',type:'image/webp'}]});navigator.mediaSession.setActionHandler('play',()=>void start());navigator.mediaSession.setActionHandler('pause',stop);}catch{}
 }
 let seen=false;try{seen=sessionStorage.getItem(SEEN)==='1';}catch{}
 if(!seen&&typeof dialog.showModal==='function'){dialog.hidden=false;dialog.showModal();}
 if(wanted)void start();
})();
