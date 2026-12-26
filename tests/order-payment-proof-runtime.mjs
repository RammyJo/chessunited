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
 const migration=readFileSync('migrations/0023_order_payment_proof.sql','utf8');await sql(readFileSync('schema.sql','utf8').replace(migration,''));
 await db.prepare("INSERT INTO orders(order_no,full_name,email,phone,ship_address,ship_city,ship_province,courier,items_json,subtotal,total,payment_status,payment_claimed_at) VALUES('ORD-LEGACY-FIXTURE','Legacy Fixture','legacy@example.invalid','09171234567','','','','pickup','[]',300,300,'paid',datetime('now'))").run();
 const legacy=await db.prepare('SELECT * FROM orders WHERE id=1').first();await sql(migration);await sql(migration);assert.deepEqual(await db.prepare('SELECT * FROM orders WHERE id=1').first(),legacy);
 const post=(path,body,cookie='')=>mf.dispatchFetch('https://example.com'+path,{method:'POST',headers:{Origin:'https://example.com','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
 const create=async(char)=>{const token=char.repeat(64);const q=(await(await post('/api/shipping/quote',{courier:'pickup',items:[{id:'cap',qty:1}]})).json()).quote;const r=await post('/api/orders',{checkoutToken:token,quoteId:q.id,paymentMethod:'gcash',fullName:'Order Proof Fixture',email:'proof@example.invalid',phone:'09171234567',courier:'pickup',items:[{id:'cap',qty:1}],total:1,paymentStatus:'paid'});assert.equal(r.status,200,await r.clone().text());return {token,order:(await r.json()).order};};
 const entry=await create('a');assert.equal(entry.order.total,150);assert.equal(entry.order.proofUploaded,false);assert.equal(entry.order.proofUploadReady,false);
 const submit=(extra={})=>post('/api/orders/payment',{action:'submit',checkoutToken:entry.token,screenshotSent:true,proofUploaded:true,paymentStatus:'paid',...extra});
 assert.equal((await submit()).status,422,'client booleans do not replace a transaction reference');
 const upload=async(bytes=image,token=entry.token,origin='https://example.com')=>{const f=new FormData();f.set('checkoutToken',token);f.set('screenshot',new Blob([bytes],{type:'image/png'}),'receipt.png');const q=new Request('https://example.com/api/orders/screenshot',{method:'POST',headers:{Origin:origin},body:f});return mf.dispatchFetch(q.url,{method:'POST',headers:q.headers,body:await q.arrayBuffer()});};
 assert.equal((await upload(image,'b'.repeat(64))).status,404);assert.equal((await upload(image,entry.token,'https://evil.example')).status,403);assert.equal((await upload()).status,503);
 await db.prepare("UPDATE event_proof_storage SET ready=1,folder_id='restricted-fixture-folder',bridge_url='https://script.google.com/macros/s/order-fixture/exec'").run();
 assert.equal((await upload(Buffer.from('<svg><script>not an image</script></svg>'))).status,422);
 assert.equal((await upload(Buffer.alloc(5*1024*1024+1))).status,422);
 assert.equal((await post('/api/orders/screenshot',{})).status,415);
 assert.equal((await upload()).status,503,'lost response must be recoverable');assert.equal(jobs.size,1);
 const parallel=await Promise.all([upload(),upload()]);assert(parallel.some(r=>r.status===200));for(const r of parallel)assert([200,409].includes(r.status));assert.equal(jobs.size,1);
 const row=await db.prepare('SELECT * FROM orders WHERE order_no=?').bind(entry.order.orderNo).first();const proof=await db.prepare('SELECT * FROM order_payment_proofs WHERE order_id=?').bind(row.id).first();assert(proof.payment_proof_uploaded_at);assert.equal(proof.payment_proof_lease_until,0);assert.equal(row.payment_status,'pending');assert.equal(row.payment_claimed_at,null);
 const resumed=await post('/api/orders/payment',{action:'resume',checkoutToken:entry.token});const receipt=(await resumed.json()).order;assert.equal(receipt.proofUploaded,true);assert.equal(receipt.proofUploadReady,true);assert(!JSON.stringify(receipt).includes(proof.payment_proof_file_id));
 assert.equal((await upload()).status,200);assert.equal(jobs.size,1);assert(calls<=3);
 let paid=await submit({paymentReference:'1234567890123'});assert.equal(paid.status,200);assert.equal((await paid.json()).order.paymentStatus,'pending');
 const submitted=await db.prepare('SELECT * FROM orders WHERE id=?').bind(row.id).first();assert(submitted.payment_claimed_at);assert.equal(submitted.payment_reference,'1234567890123');
 assert.equal((await submit({paymentReference:'9999999999999'})).status,200);assert.equal((await db.prepare('SELECT payment_reference FROM orders WHERE id=?').bind(row.id).first()).payment_reference,'1234567890123');
 assert.equal((await db.prepare("SELECT pending FROM sheets_sync WHERE kind='order' AND record_id=?").bind(row.id).first()).pending,1);
 // The Orders mirror safely extends Z to AA and never overwrites an occupied column.
 const account={type:'service_account',client_email:'proof@fixture.iam.gserviceaccount.com',private_key:generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'})};
 let header=SHEET_COLUMNS.order.fields.slice(0,-1),columnCount=26,written,occupied=false;
 const fetcher=async(url,init)=>{
  if(String(url).includes('oauth2.googleapis.com'))return respond({access_token:'fixture-only'});
  const u=new URL(url);if(u.search==='?fields=sheets.properties')return respond({sheets:[{properties:{sheetId:9,title:'Orders',gridProperties:{rowCount:1000,columnCount}}}]});
  if(u.pathname.endsWith(':batchUpdate')){const b=JSON.parse(init.body);for(const r of b.requests||[])if(r.appendDimension)columnCount+=r.appendDimension.length;return respond({});}
  if(u.pathname.endsWith('/values:batchGet')){assert(u.searchParams.getAll('ranges').every(r=>r.includes(':AA')));return respond({valueRanges:[{values:[]}]});}
  const range=decodeURIComponent(u.pathname.split('/values/')[1]||'');
  if(range==="'Orders'!1:1")return respond({values:[header]});
  if(range==="'Orders'!AA1:AA1000")return respond({values:occupied?[['Keep owner data']]:[]});
  if(init.method==='PUT'){assert.equal(u.searchParams.get('valueInputOption'),'RAW');const values=JSON.parse(init.body).values;if(range==="'Orders'!A1")header=values[0];else{assert(range.endsWith(':AA'+(row.id+1)));written=values[0];}return respond({});}
  return respond({values:[]});
 };
 const client=await createSheetsClient({DB:db,GOOGLE_SHEETS_SERVICE_ACCOUNT:JSON.stringify(account)},fetcher);await client.write('order',submitted);assert.equal(header.length,27);assert.equal(written.at(-1),'https://drive.google.com/file/d/'+proof.payment_proof_file_id+'/view');await client.readPaymentMarks([{kind:'order',record_id:row.id}]);assert.equal(sheetColumn(26),'Z');assert.equal(sheetColumn(27),'AA');assert.equal(sheetColumn(52),'AZ');
 header=SHEET_COLUMNS.order.fields.slice(0,-1);occupied=true;const conflict=await createSheetsClient({DB:db,GOOGLE_SHEETS_SERVICE_ACCOUNT:JSON.stringify(account)},fetcher);await assert.rejects(conflict.write('order',submitted),/sheet_new_column_conflict/);
 const login=await post('/api/admin/session',{token:'order-proof-officer-fixture'});const cookie=login.headers.get('set-cookie').split(';')[0];const queue=await mf.dispatchFetch('https://example.com/api/admin/queue',{headers:{Cookie:cookie}});const privateOrder=(await queue.json()).orders.find(r=>r.id===row.id);assert.equal(privateOrder.paymentProofUrl,'https://drive.google.com/file/d/'+proof.payment_proof_file_id+'/view');
 const mark=await post('/api/admin/update',{kind:'order',id:row.id,paymentStatus:'paid'},cookie);assert.equal(mark.status,200);assert.equal((await db.prepare('SELECT payment_status FROM orders WHERE id=?').bind(row.id).first()).payment_status,'paid');
 const legacyToken='f'.repeat(64);await db.prepare('UPDATE orders SET payment_token_hash=? WHERE id=1').bind(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(legacyToken)).then(b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join(''))).run();assert.equal((await post('/api/orders/payment',{action:'submit',checkoutToken:legacyToken})).status,200);assert.equal((await db.prepare('SELECT total,payment_status FROM orders WHERE id=1').first()).total,300);
 console.log('PASS order screenshots: additive/idempotent migration; validated optional private upload; image/origin/token/size checks; recovery and concurrent retries produce one file; no public file IDs; no automatic paid state; immutable reports; private admin/Sheets link in AA; occupied-column protection; existing paid records preserved. Local fixtures only.');
}finally{await mf.dispose();rmSync(temp,{recursive:true,force:true});}
