window.CUPage.register('share-registration',life=>{
 for(const panel of document.querySelectorAll('[data-registration-share]')){
  const button=panel.querySelector('[data-copy-registration]'),status=panel.querySelector('[data-registration-share-status]');
  life.on(button,'click',async()=>{try{await navigator.clipboard.writeText(button.dataset.registrationUrl);status.textContent='Public registration link copied. Share it with your team and players.';}catch{status.textContent='Copy the public link shown above to share the registration form.';}});
 }
});
