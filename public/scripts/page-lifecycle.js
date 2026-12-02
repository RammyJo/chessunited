/* Page enhancements are initialized once per body and disposed before a route swap. */
(()=>{
 if(window.CUPage)return;
 const entries=new Map();
 const combine=signals=>{
  const present=signals.filter(Boolean);if(present.length===1)return present[0];
  if(AbortSignal.any)return AbortSignal.any(present);
  const controller=new AbortController();for(const signal of present){if(signal.aborted)controller.abort();else signal.addEventListener('abort',()=>controller.abort(),{once:true});}return controller.signal;
 };
 function start(entry){
  if(entry.body===document.body||!document.body)return;
  const controller=new AbortController(),timers=new Set(),intervals=new Set(),cleanups=[];
  const life={
   signal:controller.signal,
   on(target,type,callback,options={}){target.addEventListener(type,callback,{...(typeof options==='boolean'?{capture:options}:options),signal:combine([controller.signal,options?.signal])});},
   timeout(fn,delay,...args){const id=setTimeout(()=>{timers.delete(id);if(!controller.signal.aborted)fn(...args);},delay);timers.add(id);return id;},
   interval(fn,delay,...args){const id=setInterval(fn,delay,...args);intervals.add(id);return id;},
   fetch(input,options={}){return fetch(input,{...options,...(!options.keepalive?{signal:combine([controller.signal,options.signal])}:{})});},
   cleanup(fn){cleanups.push(fn);}
  };
  entry.body=document.body;entry.dispose=()=>{for(const fn of cleanups.reverse()){try{fn();}catch{}}controller.abort();timers.forEach(clearTimeout);intervals.forEach(clearInterval);entry.body=null;};
  try{entry.init(life);}catch(error){console.error('Page enhancement failed:',entry.name,error);}
 }
 window.CUPage={register(name,init){let entry=entries.get(name);if(!entry){entry={name,init,body:null};entries.set(name,entry);}else entry.init=init;start(entry);}};
 document.addEventListener('astro:before-swap',event=>{for(const entry of entries.values())entry.dispose?.();event.newDocument.documentElement.classList.add('js');});
 document.addEventListener('astro:page-load',()=>{for(const entry of entries.values())start(entry);});
})();
