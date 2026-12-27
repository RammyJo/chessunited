/* Hosted/manual payments: buyers submit a claim; only officers verify receipt. */
window.CUPage.register('payments',(life)=>{
 'use strict';
 const $=(s,c=document)=>c.querySelector(s);
 const peso=n=>'₱'+Number(n).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2});
 const scrollBehavior=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
 document.querySelectorAll('form[data-api="/api/registrations"]').forEach(form=>{
  const division=$('[name="division"]',form),amount=$('[data-gcash-amount]',form);
  const update=()=>{const fee=Number(division?.selectedOptions[0]?.dataset.entryFee);if(amount)amount.textContent=Number.isFinite(fee)&&fee>0?peso(fee):'Select your division to see the entry fee.';};
  const checkOpen=()=>{if(form.dataset.registrationCloses && Date.now()>=Date.parse(form.dataset.registrationCloses)){form.hidden=true;let notice=form.parentElement.querySelector('[data-registration-closed]');if(!notice){notice=document.createElement('p');notice.dataset.registrationClosed='';notice.className='note-box';notice.textContent='Registration for this tournament has closed. Please choose an upcoming event.';form.after(notice);}}};
  division?.addEventListener('change',update);update();checkOpen();life.interval(checkOpen,60000);
 });
 const member=$('form[data-api="/api/members"]');
 if(member){const checkbox=$('[name="printedId"]',member),panel=$('[data-printed-payment]',member),ref=$('[name="gcashRef"]',member);const update=()=>{if(panel)panel.hidden=!checkbox.checked;if(ref){ref.required=checkbox.checked;ref.closest('.field').hidden=!checkbox.checked;}};checkbox?.addEventListener('change',update);update();}
 const form=$('form[data-api="/api/orders"]');if(!form)return;
 const courier=$('[name="courier"]',form),province=$('[data-shipping-province]',form),city=$('[data-shipping-city]',form),service=$('[data-courier-service]',form);
 const quoteId=$('[data-shipping-quote-id]',form),destination=$('[data-shipping-destination-id]',form),tokenInput=$('[data-checkout-token]',form);
 const shipping=$('[data-cart-shipping]'),grand=$('[data-cart-grand]'),note=$('[data-cart-shipping-note]'),submit=$('[type="submit"]',form);
 const panel=$('[data-order-payment]'),success=$('[data-success]',form.closest('[data-form-shell]'));
 const payStatus=$('[data-order-payment-status]',panel),payButton=$('[data-order-paid]',panel),ref=$('[data-order-payment-ref]',panel);
 const proofInput=$('[data-order-screenshot]',panel),proofButton=$('[data-order-proof-upload]',panel),restartButton=$('[data-order-start-over]',panel);
 const methods=$('[data-payment-method]',form),sendingBank=$('[data-order-sending-bank]',panel),sendingBankOther=$('[data-order-sending-bank-other]',panel);
 if(methods)life.fetch('/api/payment-options').then(async r=>{if(!r.ok)throw Error();const data=await r.json();if(!data.ok||!Array.isArray(data.methods))throw Error();methods.replaceChildren(...data.methods.filter(x=>['rangay','producers','gcash','paypal','western-union','palawan','cebuana'].includes(x.id)).map(x=>{const option=document.createElement('option');option.value=x.id;option.textContent=x.label;return option;}));if(!methods.options.length)throw Error();}).catch(()=>{methods.replaceChildren(new Option('GCash','gcash'));});
 const paymentLabel=order=>order.payment?.label||'GCash';
 const renderPayment=order=>{
  const method=order.payment?.method||'gcash',blocked=(order.canPay===false&&!order.submitted&&order.paymentStatus!=='paid');
  $('[data-payment-total]',panel).textContent=peso(order.total);
  $('[data-gcash-panel]',panel).hidden=blocked||method!=='gcash';
  const bankTransfer=['rangay','producers'].includes(method);$('[data-bank-payment]',panel).hidden=blocked||!bankTransfer;$('[data-bank-sender-field]',panel).hidden=!bankTransfer;
  const remittance=['western-union','palawan','cebuana'].includes(method);$('[data-remittance-payment]',panel).hidden=blocked||!remittance;
  $('[data-paypal-payment]',panel).hidden=blocked||method!=='paypal';
  $('[data-bank-account-name]',panel).textContent=order.payment?.accountName||'';$('[data-bank-account-number]',panel).textContent=order.payment?.accountNumber||'';
  $('[data-bank-name]',panel).textContent=order.payment?.bank||'';
  for(const [key,attribute]of[['label','provider'],['recipientName','name'],['phone','phone'],['email','email'],['address','address']])$('[data-remittance-'+attribute+']',panel).textContent=order.payment?.[key]||'';
  const sender=$('[data-order-payment-sender]',panel);sender.required=remittance;$('[data-remittance-sender-field]',panel).hidden=!remittance;
  $('[data-paypal-email]',panel).textContent=order.payment?.email||'';
  $('[data-paypal-business]',panel).textContent=order.payment?.businessName||'';
  const link=$('[data-paypal-link]',panel);link.removeAttribute('href');
  try{const u=new URL(order.payment?.payUrl);if(u.protocol==='https:'&&(u.hostname==='paypal.me'&&/^\/[A-Za-z0-9]{3,60}\/[0-9]+\.[0-9]{2}PHP$/.test(u.pathname)||u.hostname==='www.paypal.com'&&u.pathname==='/'&&!u.search&&!u.hash))link.href=u.href;}catch{}
  if(method==='paypal'&&!link.hasAttribute('href'))$('[data-paypal-payment]',panel).hidden=true;
  const gcash=method==='gcash';if(sendingBank){sendingBank.value='';sendingBankOther.value='';sendingBankOther.hidden=true;}ref.required=true;ref.maxLength=gcash?13:80;ref.inputMode=gcash?'numeric':'text';if(gcash){ref.pattern='[0-9]{13}';ref.removeAttribute('minlength');}else{ref.removeAttribute('pattern');ref.minLength=6;}
  $('[data-order-reference-field]',panel).hidden=false;
  $('[data-payment-reference-label]',panel).textContent=gcash?'GCash transaction reference *':['rangay','producers'].includes(method)?'Bank transfer reference *':method==='western-union'?'Western Union MTCN (10 digits) *':remittance?'Remittance tracking / reference number *':'PayPal transaction ID *';
 };
 const KEY='cu_payment_session_v1';let locations=null,sequence=0,lastSignature='',timer,expiry,prepared=null,token='',uploadingProof=false,submittingPayment=false;
 try{token=sessionStorage.getItem(KEY)||'';}catch{}
 const makeToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
 const persist=()=>{tokenInput.value=token;try{if(token)sessionStorage.setItem(KEY,token);else sessionStorage.removeItem(KEY);}catch{}};persist();
 const items=()=>Array.from(form.querySelectorAll('[data-item-id]')).map(i=>({id:i.dataset.itemId,qty:Number(i.value),...(i.dataset.itemSize?{size:i.dataset.itemSize}:{})}));
 const payload=()=>({courier:courier.value,serviceId:service.value,destinationId:destination.value,items:items()});
 const SERVICE_OPTIONS={
  jt:[['ez','J&T EZ — regular parcel']],
  lbc:[['auto','LBC — lowest available 1 kg parcel'],['npack-medium','LBC N-Pack Medium'],['kb-mini','LBC Kilobox Mini'],['kb-small','LBC Kilobox Small']],
  pickup:[['pickup','Club pickup (free)']]
 };
 const message=s=>{note.textContent=s;note.hidden=false;};
 const invalidate=()=>{clearTimeout(expiry);quoteId.value='';// Keep the button usable so customers can see an actionable checkout error, not a silent dead end.
  // The form handler refuses to create any order until a valid server quote exists.
  submit.disabled=form.dataset.submitting==='true';shipping.textContent=courier.value==='pickup'?'₱0 — pick up':'—';grand.textContent='—';};
 let activeQuote=null;
 const quote=()=>{
  if(prepared)return Promise.resolve(null);
  const data=payload(),signature=JSON.stringify(data);
  if(activeQuote?.signature===signature)return activeQuote.promise;
  clearTimeout(timer);
  const version=++sequence;lastSignature=signature;invalidate();
  if(!data.items.length)return Promise.resolve(null);
  if(!data.serviceId){message('Select a courier service to calculate shipping.');return Promise.resolve(null);}
  if(data.courier!=='pickup'&&!data.destinationId){message('Choose a delivery province and city to see the full total.');return Promise.resolve(null);}
  message('Calculating the full total…');
  const pending=(async()=>{
   try{
    const response=await life.fetch('/api/shipping/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)});const body=await response.json();
    if(version!==sequence||JSON.stringify(payload())!==signature)return null;
    if(!response.ok||!body.ok)throw new Error(body.error||'Could not calculate shipping. Please retry.');
    quoteId.value=body.quote.id;shipping.textContent=peso(body.quote.shippingFee);grand.textContent=peso(body.quote.total);submit.disabled=form.dataset.submitting==='true';
    const formStatus=form.querySelector('[data-form-status]');if(formStatus&&/shipping total is not ready/i.test(formStatus.textContent||'')){formStatus.textContent='';formStatus.hidden=true;}
    message(data.courier==='pickup'?'Pickup has no shipping fee. This is the amount to pay.':body.quote.pricingMessage||'Courier fee includes valuation. This is the full amount to pay.');
    expiry=life.timeout(()=>{invalidate();message('Refresh the delivery total before continuing.');},Math.max(0,body.quote.expiresAt-Date.now()));
    return body.quote;
   }catch(e){if(version===sequence){message(e.name==='TimeoutError'?'The courier took too long to respond. Please retry the delivery total.':e.message||'Could not reach the shipping calculator. Please retry.');}return null;}
  })();
  activeQuote={signature,promise:pending};
  void pending.then(()=>{if(activeQuote?.promise===pending)activeQuote=null;});
  return pending;
 };
 const schedule=()=>{const signature=JSON.stringify(payload());if(signature===lastSignature)return;lastSignature=signature;++sequence;invalidate();clearTimeout(timer);timer=life.timeout(quote,400);};
 const option=(value,label)=>{const o=document.createElement('option');o.value=value;o.textContent=label;return o;};
 const loadProvinces=()=>{
  const previousService=service.value;
  service.replaceChildren(...(SERVICE_OPTIONS[courier.value]||[]).map(([id,label])=>option(id,label)));
  if((SERVICE_OPTIONS[courier.value]||[]).some(([id])=>id===previousService))service.value=previousService;
  const pickupService=courier.value==='pickup';
  service.required=!pickupService;
  service.disabled=pickupService;
  service.closest('[data-courier-service-field]').hidden=pickupService;
  province.replaceChildren(option('','Choose a province'));city.replaceChildren(option('','Choose province first'));destination.value='';
  const list=locations?.[courier.value]||[];for(const name of [...new Set(list.map(x=>x.province))].sort())province.append(option(name,name.replace(/-/g,' ')));
  const pickup=courier.value==='pickup';for(const select of [province,city]){select.disabled=pickup;select.required=!pickup;select.closest('[data-delivery-field]').hidden=pickup;}
  schedule();
 };
 province.addEventListener('change',()=>{city.replaceChildren(option('','Choose a city / municipality'));destination.value='';for(const location of (locations?.[courier.value]||[]).filter(x=>x.province===province.value).sort((a,b)=>a.city.localeCompare(b.city))){const o=option(location.city,location.city.replace(/-/g,' '));o.dataset.destinationId=location.id;city.append(o);}schedule();});
 city.addEventListener('change',()=>{destination.value=city.selectedOptions[0]?.dataset.destinationId||'';schedule();});
 courier.addEventListener('change',loadProvinces);
 service.addEventListener('change',schedule);
 form.addEventListener('input',schedule);
 $('[data-shipping-refresh]')?.addEventListener('click',quote);
 form.addEventListener('cu:shipping-refresh',event=>{const pending=quote();if(typeof event.detail?.resolve==='function')void pending.then(event.detail.resolve,()=>event.detail.resolve(null));});
 life.fetch('/data/shipping-locations.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{locations=data;loadProvinces();}).catch(()=>message('Delivery locations could not load. Refresh the page or choose pickup.'));
 form.addEventListener('submit',()=>{if(!token){token=makeToken();persist();}},true);
 const setPayStatus=s=>{payStatus.textContent=s;payStatus.hidden=!s;};
 const updateProofControls=()=>{
  const saved=!!prepared?.proofUploaded;
  $('[data-order-proof-picker]',panel).hidden=saved;$('[data-order-proof-uploaded]',panel).hidden=!saved;
  $('[data-order-upload-availability]',panel).textContent=saved?'Your screenshot is saved for the club’s review.':prepared?.proofUploadReady?'You may optionally upload a screenshot after payment.':'Screenshot uploads are temporarily unavailable. You can submit your transaction reference without a screenshot.';
  proofButton.disabled=uploadingProof||submittingPayment||!prepared?.proofUploadReady;proofButton.textContent=uploadingProof?'Uploading picture…':'Upload picture';
  payButton.disabled=uploadingProof||submittingPayment;restartButton.disabled=uploadingProof||submittingPayment;
 };
 const complete=order=>{
  const statusToken=token;
  try{if(statusToken)sessionStorage.setItem('cu_last_order_v1',statusToken);}catch{}
  token='';persist();prepared=null;panel.hidden=true;form.hidden=true;
  success.replaceChildren();const h=document.createElement('h3');h.textContent=order.paymentStatus==='paid'?'Payment verified.':'Order submitted for payment verification.';const p=document.createElement('p');p.textContent=`${order.orderNo} · Total ${peso(order.total)}. ${order.paymentStatus==='paid'?'The club has verified your '+paymentLabel(order)+' payment and will arrange handover.':'The club will verify receipt via '+paymentLabel(order)+' and confirm your handover.'} Do not pay again.`;success.append(h,p);success.hidden=false;success.scrollIntoView({behavior:scrollBehavior(),block:'center'});
  if(statusToken){const link=document.createElement('a');link.className='btn btn--sm mt-2';link.textContent='Check payment and delivery status';link.href='/shop/order/#key='+statusToken;success.append(link);const hint=document.createElement('p');hint.className='hint mt-2';hint.textContent='Bookmark your private status link to follow payment confirmation and delivery.';success.append(hint);}
  document.dispatchEvent(new CustomEvent('cu:order-complete'));
 };
 const showPayment=order=>{
  clearTimeout(expiry);prepared=order;form.hidden=true;success.hidden=true;panel.hidden=false;
  $('[data-order-private-status]',panel).href='/shop/order/#key='+token;
  const list=$('[data-payment-items]',panel);list.replaceChildren();for(const item of order.lines){const li=document.createElement('li');li.textContent=`${item.quantity} × ${item.name}${item.size?' · '+item.size:''} — ${peso(item.lineTotal)}`;list.append(li);}
  $('[data-payment-order-no]',panel).textContent=order.orderNo;$('[data-payment-subtotal]',panel).textContent=peso(order.subtotal);$('[data-payment-shipping]',panel).textContent=peso(order.shippingFee);$('[data-payment-delivery]',panel).textContent=[order.fulfilmentMessage,order.shippingMessage].filter(Boolean).join(' ');$('[data-gcash-amount]',panel).textContent=peso(order.total);setPayStatus(order.reviewNote?'Needs attention: '+order.reviewNote:'');
  const blocked=order.canPay===false && !order.submitted && order.paymentStatus!=='paid';
  renderPayment(order);
  const warning=$('[data-order-payment-warning]',panel);warning.hidden=!blocked;warning.textContent=blocked?'This order is '+(order.fulfilmentStatus==='cancelled'?'cancelled':'closed for payment')+'. Do not send money. If you already paid, submit the payment details below so the club can help.':'';
  payButton.textContent=blocked?'I already paid — submit screenshot for review':'Submit payment for verification';updateProofControls();
  document.dispatchEvent(new CustomEvent('cu:order-payment'));panel.focus();panel.scrollIntoView({behavior:scrollBehavior(),block:'start'});
 };
 life.on(document,'cu:order-prepared',e=>{(e.detail.order.submitted||e.detail.order.paymentStatus==='paid')?complete(e.detail.order):showPayment(e.detail.order);});
 proofButton.addEventListener('click',()=>{if(uploadingProof||submittingPayment||!prepared?.proofUploadReady)return;proofInput.value='';proofInput.click();});
 proofInput.addEventListener('change',async()=>{
  const file=proofInput.files?.[0];if(!file||!prepared||!token||uploadingProof||submittingPayment)return;
  if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){proofInput.value='';setPayStatus('Choose a JPG, PNG or WebP screenshot up to 5 MB.');return;}
  uploadingProof=true;updateProofControls();setPayStatus('Uploading picture… Please keep this page open.');
  try{const data=new FormData();data.set('checkoutToken',token);data.set('screenshot',file);const r=await life.fetch('/api/orders/screenshot',{method:'POST',body:data});const body=await r.json();if(!r.ok||!body.ok||!body.order?.proofUploaded)throw Error(body.error||'Your screenshot could not be saved.');showPayment(body.order);setPayStatus('Screenshot saved. Confirm your payment below; the club will verify receipt.');}catch(e){if(e.name!=='AbortError')setPayStatus((e.message||'Upload failed.')+' Keep the original and retry the same screenshot. Do not pay again.');}finally{uploadingProof=false;updateProofControls();}
 });
 payButton.addEventListener('click',async()=>{
  if(!prepared||!token||uploadingProof||submittingPayment)return;const sender=$('[data-order-payment-sender]',panel),bank=['rangay','producers'].includes(prepared.payment?.method||'gcash'),bankName=sendingBank?.value==='other'?sendingBankOther.value.trim():sendingBank?.value||'';if(bank&&(!bankName||sendingBank.value==='other'&&!bankName)){setPayStatus('Choose or enter the bank or e-wallet you are sending from.');return;}if(!sender.checkValidity()){sender.reportValidity();return;}if(!ref.checkValidity()){ref.reportValidity();return;}
  submittingPayment=true;updateProofControls();setPayStatus('Submitting for verification…');
  try{const r=await life.fetch('/api/orders/payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'submit',checkoutToken:token,paymentReference:ref.value.trim(),senderDetails:[bankName,sender.value.trim()].filter(Boolean).join(' · ')})});const body=await r.json();if(!r.ok||!body.ok)throw Error(body.error||'Could not submit.');complete(body.order);}catch(e){setPayStatus((e.message||'Connection failed.')+' Your payment session is saved. Retry submitting; do not pay again.');}finally{submittingPayment=false;updateProofControls();}
 });
 sendingBank?.addEventListener('change',()=>{sendingBankOther.hidden=sendingBank.value!=='other';if(sendingBank.value!=='other')sendingBankOther.value='';});
 restartButton.addEventListener('click',()=>{if(uploadingProof||submittingPayment)return;prepared=null;token='';persist();panel.hidden=true;ref.value='';proofInput.value='';document.dispatchEvent(new CustomEvent('cu:order-restart'));lastSignature='';schedule();});
 if(token){
  life.fetch('/api/orders/payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'resume',checkoutToken:token})}).then(async r=>{const b=await r.json();if(r.status===404){token='';persist();return;}if(!r.ok)throw Error();(b.order.submitted||b.order.paymentStatus==='paid')?complete(b.order):showPayment(b.order);}).catch(()=>message('A previous payment session is saved on this tab. Continue checkout to resume it. If you already paid, do not pay again.'));
 }
 invalidate();
});
