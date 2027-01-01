/** Persistent audio and client navigation regressions. Run against a built local site.
 * API calls are intercepted: this suite never creates customer records or charges.
 */
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const base=(process.env.QA_URL||'http://127.0.0.1:4332').replace(/\/$/,'');
let server;
if(!process.env.QA_URL){
 const root=path.resolve('dist'),headers=await readFile(path.join(root,'_headers'),'utf8'),csp=headers.match(/Content-Security-Policy:\s*(.+)/)[1];
 const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.m4a':'audio/mp4','.mp4':'video/mp4','.m4s':'video/mp4','.m3u8':'application/vnd.apple.mpegurl','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};
 server=createServer(async(req,res)=>{try{let uri=new URL(req.url,base).pathname;if(uri.endsWith('/'))uri+='index.html';const file=path.resolve(root,'.'+decodeURIComponent(uri));if(!file.startsWith(root+path.sep))throw Error();const bytes=await readFile(file),range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');const responseHeaders={'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Security-Policy':csp,'Accept-Ranges':'bytes','Cache-Control':'no-store'};
 if(range){const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),bytes.length-1):bytes.length-1;if(start>end){res.writeHead(416,{'Content-Range':`bytes */${bytes.length}`});return res.end();}res.writeHead(206,{...responseHeaders,'Content-Range':`bytes ${start}-${end}/${bytes.length}`,'Content-Length':end-start+1});res.end(bytes.subarray(start,end+1));}
 else{res.writeHead(200,{...responseHeaders,'Content-Length':bytes.length});res.end(bytes);}
 }catch{res.writeHead(404);res.end();}});
 await new Promise(resolve=>server.listen(4332,'127.0.0.1',resolve));server.unref();
}

if(new URL(base).hostname!=='127.0.0.1'&&new URL(base).hostname!=='localhost')throw Error('Use a local fixture URL for this suite');
const errors=[];
async function browser(policy='document-user-activation-required'){
 return puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox',`--autoplay-policy=${policy}`]});
}
async function route(page,path){
 await page.evaluate(path=>{const a=document.createElement('a');a.href=path;document.body.append(a);a.click();},path);
 await page.waitForFunction(path=>location.pathname===path,{},path);
 await page.waitForNetworkIdle({idleTime:450});
 assert(await page.evaluate(()=>document.getElementById('cu-jingle')===window.__audio),'Audio element must survive navigation');
}
async function playing(page){await page.waitForFunction(()=>!document.getElementById('cu-jingle').paused&&document.getElementById('cu-jingle').currentTime>0);}
let b=await browser();
try{
 const p=await b.newPage();await p.setViewport({width:390,height:844});
 p.on('pageerror',e=>errors.push(e.message));
 await p.evaluateOnNewDocument(()=>document.addEventListener('securitypolicyviolation',e=>console.error('CSP:'+e.violatedDirective)));
 p.on('console',m=>{if(m.text().startsWith('CSP:'))errors.push(m.text());});
 let registrations=0,orders=0,analytics=0,quoteCalls=0;
 
 await p.setRequestInterception(true);p.on('request',req=>{
  const path=new URL(req.url()).pathname;
  const reply=x=>req.respond({status:200,contentType:'application/json',body:JSON.stringify(x)});
  if(path==='/api/club-registrations'){registrations++;const body=JSON.parse(req.postData());assert.equal(body.fullName,'Local Music Fixture');assert.equal(body.guestCount,1);return reply({ok:true,message:'You’re registered.'});}
  if(path==='/api/shipping/quote'){quoteCalls++;return reply({ok:true,quote:{id:'music-quote',shippingFee:0,subtotal:300,total:300,pricingMode:'pickup',pricingMessage:'Local pickup fixture',expiresAt:Date.now()+900000}});}
  if(path==='/api/orders'){orders++;return reply({ok:true,order:{orderNo:'LOCAL-MUSIC',subtotal:300,shippingFee:0,total:300,lines:[{name:'T-shirt',quantity:1,size:'M',lineTotal:300}],submitted:false,paymentStatus:'pending'}});}
  if(path==='/api/orders/payment')return reply({ok:true,order:{orderNo:'LOCAL-MUSIC',subtotal:300,shippingFee:0,total:300,lines:[],submitted:false,paymentStatus:'pending',canPay:true}});
  if(path==='/api/analytics'){analytics++;return reply({ok:true});}
  if(path==='/api/partner-clubs')return reply({ok:true,clubs:[]});
  req.continue();
 });
 await p.goto(base+'/',{waitUntil:'networkidle2'});
 assert(await p.$eval('#cu-entrance',e=>e.open));
 assert.equal(await p.$$eval('[data-cu-music], [data-cu-play], [data-cu-quiet], #cu-music-volume',es=>es.length),0);
 assert.equal(await p.$eval('#cu-jingle',e=>e.controls),false);
 assert.equal(await p.$$eval('#cu-entrance button, #cu-entrance a, [data-cu-enter]',es=>es.length),0);
 assert.doesNotMatch(await p.$eval('#cu-entrance',e=>e.textContent),/music|jingle/i);
 assert(await p.$eval('#cu-jingle',e=>e.paused),'Fresh browser blocks sound until a gesture');
 await p.screenshot({path:'/tmp/chess-jingle-entrance-mobile.png'});
 await p.waitForFunction(()=>!document.getElementById('cu-entrance').open,{timeout:5000});
 assert(await p.$eval('#cu-jingle',e=>e.paused),'Automatic entrance must finish even when audio is blocked');await p.click('main h1');await playing(p);
 await p.evaluate(()=>window.__audio=document.getElementById('cu-jingle'));
 for(const path of ['/events/','/membership/','/shop/','/videos/','/about/','/']){
  const time=await p.$eval('#cu-jingle',e=>e.currentTime);await route(p,path);await playing(p);
  assert(await p.$eval('#cu-jingle',(e,t)=>e.currentTime>=t,time));assert.equal(await p.$eval('#cu-entrance',e=>e.open),false);
 }
 await p.goBack();await p.waitForFunction(()=>location.pathname==='/about/');await p.waitForNetworkIdle({idleTime:450});assert(await p.evaluate(()=>document.getElementById('cu-jingle')===__audio));await playing(p);
 await p.goForward();await p.waitForFunction(()=>location.pathname==='/');await p.waitForNetworkIdle({idleTime:450});await playing(p);
 const time=await p.$eval('#cu-jingle',e=>e.currentTime);const other=await b.newPage();await other.goto('about:blank');await new Promise(r=>setTimeout(r,500));await p.bringToFront();assert(await p.$eval('#cu-jingle',(e,t)=>!e.paused&&e.currentTime>t,time));await other.close();
 assert.equal(await p.$eval('#cu-jingle',e=>e.volume),.45);
 // A real decode near the end must loop without rebuilding the player.
 await p.waitForFunction(()=>{const a=document.getElementById('cu-jingle');return a.seekable.length&&a.seekable.end(0)>=a.duration-.1;});
 await p.$eval('#cu-jingle',e=>e.currentTime=e.duration-.25);await p.waitForFunction(()=>document.getElementById('cu-jingle').currentTime<3);await playing(p);
 // Visit a page twice, then submit once: no duplicate form handlers or router POST.
 await route(p,'/membership/');await route(p,'/about/');await route(p,'/membership/');
 await p.type('#r-name','Local Music Fixture');await p.$eval('#r-birth',e=>{e.value='2010-01-01';e.dispatchEvent(new Event('change',{bubbles:true}));});
 for(const [selector,value] of [['#r-brgy','Barangay Fixture'],['#r-city','San Fernando'],['#r-province','La Union']])await p.type(selector,value);
 await p.select('#r-level','Beginner');await p.$eval('#r-guests',e=>{e.value='1';e.dispatchEvent(new Event('input',{bubbles:true}));});await p.type('#r-guest-names','Local Guest Fixture');
 assert(Number(await p.$eval('#r-age',e=>e.value))>=16);
 await p.click('[data-club-registration] [type="submit"]');await p.waitForSelector('[data-success]:not([hidden])');assert.equal(registrations,1);await playing(p);
 await route(p,'/shop/');await route(p,'/about/');await route(p,'/shop/');
 await p.click('label[for="size-tshirt-M"]');await p.click('[data-add-to-cart="tshirt"]');await p.waitForSelector('[data-cart-open]');
 assert.match(await p.$eval('[data-cart-drawer]',e=>e.textContent),/T-shirt/);await p.click('[data-cart-checkout]');
 await p.type('#o-name','Local Checkout Fixture');await p.type('#o-email','fixture@example.invalid');await p.type('#o-phone','09171234567');await p.select('#o-courier','pickup');
 await p.waitForFunction(()=>!!document.querySelector('[name="quoteId"]').value);await p.click('form[data-api="/api/orders"] [type="submit"]');await p.waitForSelector('[data-order-payment]:not([hidden])');assert.equal(orders,1);assert(quoteCalls>0);await playing(p);
 // Gallery and HLS adapter must initialize again after a route revisit.
 await route(p,'/gallery/');await p.click('[data-lightbox]');await p.waitForSelector('[data-lightbox-dialog][open]');await p.keyboard.press('Escape');await route(p,'/about/');await route(p,'/gallery/');await p.click('[data-lightbox]');await p.waitForSelector('[data-lightbox-dialog][open]');await p.keyboard.press('Escape');
 for(let i=0;i<2;i++){
  await route(p,'/videos/');const launch=await p.$('[data-stream-play]:not([hidden])');if(launch)await launch.click();else await p.$eval('[data-video-kind="hls"]',v=>v.play());{await p.waitForFunction(()=>Array.from(document.querySelectorAll('video')).some(v=>!v.paused&&v.currentTime>0),{timeout:30000});assert(await p.$eval('#cu-jingle',e=>Math.abs(e.volume-.054)<.001));}
  await route(p,'/about/');assert.equal(await p.$eval('#cu-jingle',e=>e.volume),.45);await playing(p);
 }
 await p.$eval('#cu-jingle',e=>e.currentTime=30);await p.waitForFunction(()=>Number(sessionStorage.getItem('cu_jingle_position_jan2027'))>=30);await p.reload({waitUntil:'networkidle2'});assert.equal(await p.$eval('#cu-entrance',e=>e.open),false);if(await p.$eval('#cu-jingle',e=>e.paused))await p.click('main h1');await playing(p);assert(await p.$eval('#cu-jingle',e=>e.currentTime>=30));
 // Playback advances through all four client-supplied tracks and wraps.
 const playlist=await p.$eval('#cu-jingle',e=>JSON.parse(e.dataset.tracks));assert.equal(playlist.length,4);
 for(let i=1;i<=4;i++){
  await p.$eval('#cu-jingle',e=>{e.currentTime=Math.max(0,e.duration-.35);});
  await p.waitForFunction(src=>document.getElementById('cu-jingle').currentSrc.endsWith(src),{timeout:15000},playlist[i%4]);
  await playing(p);
 }
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:'/tmp/chess-jingle-player-mobile.png'});
 assert.equal(analytics,0,'Automated browsers remain excluded from analytics');
 // Reduced motion reveals the website immediately, without input or animation.
 const small=await b.newPage();await small.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await small.setViewport({width:320,height:568});await small.goto(base+'/',{waitUntil:'networkidle2'});assert.equal(await small.$eval('#cu-entrance',e=>e.open),false);await small.click('main h1');await playing(small);await small.reload({waitUntil:'networkidle2'});assert.equal(await small.$eval('#cu-entrance',e=>e.open),false);await small.close();
 const nojs=await b.newPage();await nojs.setJavaScriptEnabled(false);await nojs.goto(base+'/',{waitUntil:'domcontentloaded'});assert.equal(await nojs.$eval('#cu-entrance',e=>e.open),false);assert(await nojs.$('main h1'));await nojs.close();
 const tracked=await b.newPage();await tracked.evaluateOnNewDocument(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});sessionStorage.setItem('cu_entrance_v3','1');});
 const opens=[];await tracked.setRequestInterception(true);tracked.on('request',r=>{if(new URL(r.url()).pathname==='/api/analytics'&&r.method()==='POST'){const body=JSON.parse(r.postData());if(body.kind==='open')opens.push(body.path);return r.respond({status:200,contentType:'application/json',body:'{"ok":true}'});}r.continue();});
 await tracked.goto(base+'/',{waitUntil:'networkidle2'});await tracked.evaluate(()=>window.__audio=document.getElementById('cu-jingle'));for(const path of ['/events/','/membership/','/events/'])await route(tracked,path);assert.deepEqual(opens,['/','/events/','/membership/','/events/']);await tracked.close();
 const stream=await b.newPage();await stream.evaluateOnNewDocument(()=>{sessionStorage.setItem('cu_entrance_v3','1');const native=HTMLMediaElement.prototype.canPlayType;HTMLMediaElement.prototype.canPlayType=function(type){return type.includes('mpegurl')?'':native.call(this,type);};});
 await stream.goto(base+'/videos/',{waitUntil:'networkidle2'});await stream.evaluate(()=>window.__audio=document.getElementById('cu-jingle'));for(let i=0;i<2;i++){await stream.click('[data-stream-play]:not([hidden])');await stream.waitForFunction(()=>Array.from(document.querySelectorAll('video')).some(v=>!v.paused&&v.currentTime>0),{timeout:30000});await route(stream,'/about/');await route(stream,'/videos/');}await stream.close();
 assert.deepEqual(errors,[]);console.log('PASS: blocked autoplay, entrance, navigation/history, background tab, looping, no player controls, reload, repeated registration/checkout/gallery/HLS, CSP, no-JS and reduced motion. API fixtures only.');
}finally{await b.close();}
b=await browser('no-user-gesture-required');try{
 const p=await b.newPage();await p.evaluateOnNewDocument(()=>sessionStorage.setItem('cu_jingle_v1',JSON.stringify({wanted:false,muted:true,volume:0})));
 await p.goto(base+'/',{waitUntil:'networkidle2'});await playing(p);assert(await p.$eval('#cu-entrance',e=>e.open));assert.equal(await p.$eval('#cu-jingle',e=>e.muted),false);const before=await p.$eval('#cu-jingle',e=>e.currentTime);await p.waitForFunction(()=>!document.getElementById('cu-entrance').open,{timeout:5000});assert(await p.$eval('#cu-jingle',(e,t)=>!e.paused&&e.currentTime>=t,before));console.log('PASS: permitted autoplay continues through automatic website reveal; previous player preferences do not disable the new automatic experience.');
}finally{await b.close();}
server?.close();
