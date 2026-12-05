window.CUPage.register('gcash-receiver',life=>{
 document.querySelectorAll('[data-gcash-panel]').forEach(panel=>{
  const button=panel.querySelector('[data-gcash-copy]'),status=panel.querySelector('[data-gcash-copy-status]');if(!button)return;
  life.on(button,'click',async()=>{const number=panel.dataset.gcashPhone;if(!/^09\d{9}$/.test(number||''))return;
   try{await navigator.clipboard.writeText(number);if(!life.signal.aborted)status.textContent='GCash number copied: '+number;}
   catch{if(life.signal.aborted)return;const text=panel.querySelector('[data-gcash-number]'),range=document.createRange();range.selectNodeContents(text);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);status.textContent='Select and copy the GCash number above.';}
  });
 });
});
