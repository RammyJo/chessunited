/* Background jingle and website welcome are independent, persistent experiences. */
(()=>{
 if(window.CUExperience)return;window.CUExperience=true;
 const audio=document.getElementById('cu-jingle'),dialog=document.getElementById('cu-entrance');if(!audio||!dialog)return;
 const tracks=JSON.parse(audio.dataset.tracks),KEY='cu_jingle_position_jan2027',INDEX='cu_jingle_track_jan2027',SEEN='cu_entrance_v3',master=.45;
 let index=0,position=0,restored=false,navigating=false,leaving=false,awaitingGesture=false,starting=null,introTimer;
 try{index=Math.min(tracks.length-1,Math.max(0,parseInt(sessionStorage.getItem(INDEX),10)||0));position=Math.max(0,Number(sessionStorage.getItem(KEY))||0);}catch{}
 if(index!==0)audio.src=tracks[index];
 const save=()=>{try{sessionStorage.setItem(INDEX,String(index));sessionStorage.setItem(KEY,String(restored?audio.currentTime:position));}catch{}};
 const duck=()=>{const videoPlaying=Array.from(document.querySelectorAll('video')).some(v=>!v.paused&&!v.ended&&!v.muted&&v.volume>0)||!!document.querySelector('[data-youtube-state="playing"],[data-youtube-state="buffering"]');audio.volume=master*(videoPlaying?.12:1);};
 function start(){
  if(!audio.paused||starting)return starting;
  // Audible autoplay is subject to browser policy. Retry on ordinary interaction,
  // without displaying a music prompt or making website entry depend on playback.
  starting=audio.play().then(()=>{awaitingGesture=false;}).catch(error=>{awaitingGesture=error.name==='NotAllowedError';}).finally(()=>{starting=null;});
  return starting;
 }
 function enterWebsite(){
  if(leaving)return;leaving=true;clearTimeout(introTimer);try{sessionStorage.setItem(SEEN,'1');}catch{}
  dialog.classList.add('is-leaving');
  const finish=()=>{if(dialog.open)dialog.close();dialog.hidden=true;const title=document.querySelector('main h1');if(title){title.tabIndex=-1;title.focus({preventScroll:true});}};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();else setTimeout(finish,430);
 }
 function restorePosition(){if(!restored&&audio.readyState>=1){restored=true;if(position>0&&Number.isFinite(audio.duration)&&position<audio.duration)audio.currentTime=position;}}
 // The new automatic experience intentionally ignores the previous player's mute/pause settings.
 audio.muted=false;duck();
 document.addEventListener('cu:external-video',duck);
 audio.addEventListener('loadedmetadata',restorePosition);restorePosition();
 audio.addEventListener('timeupdate',()=>{if(restored){position=audio.currentTime;save();}});
 audio.addEventListener('ended',()=>{index=(index+1)%tracks.length;position=0;restored=false;audio.src=tracks[index];save();void start();});
 audio.addEventListener('pause',()=>{save();if(navigating)setTimeout(()=>void start(),0);});
 dialog.addEventListener('cancel',event=>{event.preventDefault();enterWebsite();});
 for(const event of ['play','pause','ended','volumechange'])document.addEventListener(event,e=>{if(e.target instanceof HTMLVideoElement)duck();},true);
 document.addEventListener('astro:before-swap',()=>{navigating=true;save();});
 document.addEventListener('astro:page-load',()=>{navigating=false;duck();if(audio.paused&&!audio.error)void start();});
 addEventListener('pagehide',save);addEventListener('pageshow',e=>{if(e.persisted)void start();});
 for(const event of ['click','touchend','keydown'])document.addEventListener(event,e=>{if(e.isTrusted&&awaitingGesture&&audio.paused)void start();},{capture:true,passive:true});
 let seen=false;try{seen=sessionStorage.getItem(SEEN)==='1';}catch{}
 if(!seen){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)enterWebsite();
  else if(typeof dialog.showModal==='function'){dialog.hidden=false;dialog.showModal();introTimer=setTimeout(enterWebsite,2400);}
 }
 void start();
})();
