/** Actual local Workers/D1; private Drive and Sheets transports are fixtures. */
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {readFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {generateKeyPairSync,createHmac} from 'node:crypto';
import assert from 'node:assert/strict';
import {createSheetsClient,SHEET_COLUMNS,sheetColumn} from '../functions/api/_sheets.js';
mkdirSync('.wrangler',{recursive:true});const temp=mkdtempSync(join(resolve('.wrangler'),'order-proof-'));
execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','pages','functions','build','functions','--outdir',temp,'--compatibility-date','2026-10-01','--compatibility-flags','no_nodejs_compat','no_nodejs_compat_v2'],{stdio:'pipe'});
const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=','base64');
const jobs=new Map();let loseReply=true,calls=0;
const respond=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,modulesRoot:temp,scriptPath:join(temp,'index.js'),compatibilityDate:'2026-10-01',compatibilityFlags:['no_nodejs_compat','no_nodejs_compat_v2'],d1Databases:['DB'],bindings:{ADMIN_TOKEN:'order-proof-officer-fixture',PAYMENT_PROOF_BRIDGE_SECRET:'order-proof-bridge-fixture'},serviceBindings:{ASSETS:()=>new Response('fixture')},outboundService:async request=>{
 if(new URL(request.url).hostname!=='script.google.com')throw Error('Unexpected external request');
 const envelope=await request.json();assert.equal(envelope.signature,createHmac('sha256','order-proof-bridge-fixture').update(envelope.payload).digest('hex'));
 const data=JSON.parse(envelope.payload);assert.equal(data.folderId,'restricted-fixture-folder');assert(data.jobId.startsWith('order-'));assert.equal(data.mime,'image/png');assert.equal(Buffer.from(data.image,'base64').length,image.length);calls++;
 let file=jobs.get(data.jobId);if(!file){file={id:'order-proof-'+data.entryId,size:image.length,mimeType:data.mime,appProperties:{receiptDigest:data.digest}};jobs.set(data.jobId,file);}
 if(loseReply){loseReply=false;throw Error('Lost reply after saving fixture file');}return respond({ok:true,file});
}}));
try{
 const db=await mf.getD1Database('DB');
 async function sql(source){let statement='';for(const line of source.split('\n')){if(line.trim().startsWith('--'))continue;statement+=line+'\n';const t=statement.trim();if((t.startsWith('CREATE TRIGGER')&&line.trim()==='END;')||(!t.startsWith('CREATE TRIGGER')&&/;\s*$/.test(t))){await db.prepare(statement).run();statement='';}}}
 await sql(readFileSync('schema.sql','utf8'));
 const post=(path,body,cookie='')=>mf.dispatchFetch('https://example.com'+path,{method:'POST',headers:{Origin:'https://example.com','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
 const create=async(char)=>{const token=char.repeat(64);const q=(await(await post('/api/shipping/quote',{courier:'pickup',items:[{id:'cap',qty:1}]})).json()).quote;const r=await post('/api/orders',{checkoutToken:token,quoteId:q.id,paymentMethod:'gcash',fullName:'Payment Fixture',email:'proof@example.invalid',phone:'09171234567',courier:'pickup',items:[{id:'cap',qty:1}]});assert.equal(r.status,200,await r.clone().text());return {token,order:(await r.json()).order};};
 const a=await create('a'),b=await create('b');
 const submit=(x,ref)=>post('/api/orders/payment',{action:'submit',checkoutToken:x.token,paymentReference:ref});
 assert.equal((await submit(a,'')).status,422);
 let r=await submit(a,'1234567890123');assert.equal(r.status,200,await r.clone().text());assert.equal((await r.json()).order.paymentStatus,'pending');
 assert.equal((await submit(a,'9999999999999')).status,200);
 assert.equal((await submit(b,'1234567890123')).status,409);
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM order_payment_proofs').first()).n,0);
 assert.equal((await post('/api/admin/update',{kind:'order',id:1,paymentStatus:'paid'})).status,401);
 const login=await post('/api/admin/session',{token:'order-proof-officer-fixture'}),cookie=login.headers.get('set-cookie').split(';')[0];
 r=await post('/api/admin/update',{kind:'order',id:1,action:'request-correction',note:'The amount does not match. Please check the transaction reference.'},cookie);assert.equal(r.status,200,await r.clone().text());
 const resume=await(await post('/api/orders/payment',{action:'resume',checkoutToken:a.token})).json();assert(resume.order.reviewNote);assert.equal(resume.order.submitted,false);assert.equal(resume.order.total,150);
 assert.equal((await submit(a,'1234567890124')).status,200);
 assert.equal((await post('/api/admin/update',{kind:'order',id:1,paymentStatus:'paid'},cookie)).status,200);
 const history=(await db.prepare('SELECT * FROM payment_review_history WHERE record_id=1').all()).results;assert.equal(history.length,4);assert(history.some(h=>h.previous_reference==='1234567890123'&&h.note));
 const queue=await(await mf.dispatchFetch('https://example.com/api/admin/queue',{headers:{Cookie:cookie}})).json();assert.equal(queue.orders.find(o=>o.id===1).paymentHistory.length,4);
 assert.equal((await post('/api/admin/update',{kind:'order',id:1,action:'request-correction',note:'Bad report'},cookie)).status,409);
 assert.equal((await post('/api/admin/update',{kind:'order',id:1,paymentStatus:'refunded'},cookie)).status,200);
 assert.equal((await(await submit(a,'1111111111111')).json()).order.paymentStatus,'refunded');
 await db.prepare("INSERT INTO event_registrations(token_hash,identity_key,fingerprint,full_name,age,date_of_birth,barangay,city,province,tournament_history,chesscom_rating,category,amount,payment_method) VALUES('event-fixture','event-fixture','fixture','Event Fixture',20,'2006-01-01','Fixture','Fixture','Fixture','0','0','Adult',350,'gcash')").run();
 await assert.rejects(db.prepare("UPDATE event_registrations SET payment_reference='1234567890124' WHERE id=1").run(),/duplicate_payment_reference/);
 await db.prepare("UPDATE event_registrations SET payment_reference='2222222222222',payment_claimed_at=datetime('now') WHERE id=1").run();
 assert.equal((await submit(b,'2222222222222')).status,409);
 assert.equal((await post('/api/admin/tournament-registration',{action:'request-correction',id:1,note:'Please check the reference.'},cookie)).status,200);
 assert.equal((await db.prepare('SELECT payment_reference FROM event_registrations WHERE id=1').first()).payment_reference,'');
 assert.equal((await post('/api/admin/tournament-registration',{action:'verify',id:1,paid:true},cookie)).status,200);
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM payment_review_history WHERE kind='event'").first()).n,3);
 console.log('PASS actual Workers/D1 manual payments: required reference, optional screenshot, duplicate rejection, immutable retries, authenticated correction, private status recovery, unchanged totals, approval, refunds and audit history.');
}finally{await mf.dispose();rmSync(temp,{recursive:true,force:true});}
