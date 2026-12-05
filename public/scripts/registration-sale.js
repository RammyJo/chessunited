window.CUPage.register('registration-sale',life=>{
 const banner=document.querySelector('[data-registration-sale]');if(!banner)return;let busy=false,endsAt=0;
 const hideExpired=()=>{if(endsAt&&Date.now()>=endsAt)banner.hidden=true;};
 async function refresh(){if(busy||document.hidden)return;busy=true;try{const response=await life.fetch('/api/tournament-registration');if(!response.ok)throw Error();const config=await response.json(),p=config.promotion;endsAt=p?Date.parse(p.endsAt):0;banner.hidden=!config.open||!p?.active||Date.now()>=endsAt;if(banner.hidden)return;banner.querySelector('[data-sale-adult]').textContent='₱'+p.fees.Adult;banner.querySelector('[data-sale-kids]').textContent='₱'+p.fees.Kids;banner.querySelector('[data-sale-remaining]').textContent=p.remaining+' of '+p.limit+' sale places available.';}catch{banner.hidden=true;}finally{busy=false;}}
 life.interval(hideExpired,1000);life.interval(refresh,30000);life.on(document,'visibilitychange',()=>{hideExpired();void refresh();});void refresh();
});
