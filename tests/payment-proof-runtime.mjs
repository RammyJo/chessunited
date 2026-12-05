import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {execFileSync} from 'node:child_process';import {generateKeyPairSync,createHmac} from 'node:crypto';import assert from 'node:assert/strict';
import {eventCells} from '../functions/api/_event-registration.js';
const temp=mkdtempSync(join(tmpdir(),'proof-runtime-'));execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','pages','functions','build','functions','--outdir',temp,'--compatibility-date','2026-10-01','--compatibility-flags','no_nodejs_compat','no_nodejs_compat_v2'],{stdio:'pipe'});
const privateKey=generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'}),image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=','base64');
let file,uploads=0,loseReply=true,ownerCalls=0,ownerJob;
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,modulesRoot:temp,scriptPath:join(temp,'index.js'),compatibilityDate:'2026-10-01',compatibilityFlags:['no_nodejs_compat','no_nodejs_compat_v2'],d1Databases:['DB'],bindings:{PAYMENT_PROOF_BRIDGE_SECRET:'local-owner-key-only',GOOGLE_SHEETS_SERVICE_ACCOUNT:JSON.stringify({type:'service_account',client_email:'local-proof@fixture.iam.gserviceaccount.com',private_key:privateKey})},outboundService:async request=>{
 const u=new URL(request.url),respond=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
 if(u.hostname==='script.google.com'){const b=JSON.parse(await request.text());assert.equal(b.signature,createHmac('sha256','local-owner-key-only').update(b.payload).digest('hex'));const data=JSON.parse(b.payload);ownerCalls++;if(ownerJob)assert.equal(ownerJob,data.jobId);ownerJob=data.jobId;return respond({ok:true,file:{id:'local-owner-file',size:image.length,mimeType:'image/png',appProperties:{receiptDigest:data.digest}}});}
 if(u.hostname==='oauth2.googleapis.com')return respond({access_token:'local-fixture-only'});
 if(u.pathname.endsWith('/files/generateIds'))return respond({ids:['local-proof-file-id']});
 if(u.pathname==='/upload/drive/v3/files'){uploads++;const text=await request.text(),meta=JSON.parse(text.split('\r\n\r\n')[1].split('\r\n--')[0]);assert.deepEqual(meta.parents,['local-shared-folder']);file={id:meta.id,size:String(image.length),mimeType:meta.mimeType,appProperties:meta.appProperties};if(loseReply){loseReply=false;throw Error('local lost response');}return respond(file);}
 if(u.pathname==='/drive/v3/files/local-proof-file-id')return file?respond(file):respond({error:{errors:[{reason:'notFound'}]}},404);
 return respond({error:{errors:[{reason:'local_mock_unavailable'}]}},404);
},serviceBindings:{ASSETS:()=>new Response('fixture')}}));
try{const db=await mf.getD1Database('DB');let sql='';for(const line of readFileSync('schema.sql','utf8').split('\n')){if(line.trim().startsWith('--'))continue;sql+=line+'\n';const t=sql.trim();if((t.startsWith('CREATE TRIGGER')&&/END;\s*$/.test(t))||(!t.startsWith('CREATE TRIGGER')&&/;\s*$/.test(t))){await db.prepare(sql).run();sql='';}}
 await db.prepare("UPDATE event_proof_storage SET ready=1,folder_id='local-shared-folder',check_requested=0").run();await db.prepare('UPDATE event_registration_promotions SET enabled=0').run();
 const token='f'.repeat(64),api='/api/tournament-registration',upload='/api/registration-screenshot';
 const post=(body,t=token)=>mf.dispatchFetch('https://example.com'+api,{method:'POST',headers:{Origin:'https://example.com','Content-Type':'application/json'},body:JSON.stringify({...body,token:t})});
 const send=async(bytes=image,t=token)=>{const form=new FormData();form.set('token',t);form.set('screenshot',new Blob([bytes],{type:'image/png'}),'receipt.png');const r=new Request('https://example.com'+upload,{method:'POST',headers:{Origin:'https://example.com'},body:form});return mf.dispatchFetch(r.url,{method:'POST',headers:r.headers,body:await r.arrayBuffer()});};
 let r=await post({fullName:'Local proof fixture',dateOfBirth:'1980-01-01',age:46,category:'Adult',barangay:'Fixture brgy',city:'Fixture city',province:'Fixture province',tournamentHistory:'0',chesscomRating:'Unrated'});assert.equal(r.status,200);
 assert.equal((await post({action:'payment',submit:true,paymentMethod:'gcash',screenshotSent:true})).status,422);
 assert.equal((await send(image,'a'.repeat(64))).status,404);assert.equal((await send(Buffer.concat([image,Buffer.alloc(40000)]),'a'.repeat(64))).status,404);assert.equal((await send(Buffer.from('<svg><script>no</script></svg>'))).status,422);
 r=await send();assert.equal(r.status,503);assert.equal(uploads,1);
 const parallel=await Promise.all([send(),send()]);assert(parallel.some(r=>r.status===200));for(const response of parallel)assert([200,409].includes(response.status));assert.equal(uploads,1,'lost reply recovery must not create duplicate Drive files');
 const row=await db.prepare('SELECT * FROM event_registrations').first();assert(row.payment_proof_uploaded_at);assert.equal(row.payment_status,'pending');assert.equal(row.payment_claimed_at,null);assert.equal(row.payment_proof_lease_until,0);assert.equal(eventCells(row).at(-1),'https://drive.google.com/file/d/local-proof-file-id/view');
 r=await post({action:'resume'});const receipt=(await r.json()).registration;assert.equal(receipt.proofUploaded,true);assert(!JSON.stringify(receipt).includes('local-proof-file-id'));
 r=await post({action:'payment',submit:true,paymentMethod:'gcash'});assert.equal(r.status,200);assert.equal((await r.json()).registration.paymentStatus,'pending');
 assert.equal((await send()).status,200);assert.equal(uploads,1);
 await db.prepare("UPDATE event_proof_storage SET bridge_url='https://script.google.com/macros/s/local-fixture/exec'").run();
 const other='e'.repeat(64);r=await post({fullName:'Local owner fixture',dateOfBirth:'1980-01-01',age:46,category:'Adult',barangay:'Fixture brgy',city:'Fixture city',province:'Fixture province',tournamentHistory:'0',chesscomRating:'Unrated'},other);assert.equal(r.status,200);
 r=await send(image,other);assert.equal(r.status,200,await r.clone().text());assert.equal((await r.json()).registration.proofUploaded,true);assert.equal(ownerCalls,1);
 const ownerRow=await db.prepare("SELECT * FROM event_registrations WHERE full_name='Local owner fixture'").first();assert.equal(ownerRow.payment_proof_file_id,'local-owner-file');assert.equal(ownerRow.payment_status,'pending');assert.equal(eventCells(ownerRow).at(-1),'https://drive.google.com/file/d/local-owner-file/view');
 assert.equal((await send(image,other)).status,200);assert.equal(ownerCalls,1);
 console.log('PASS actual Workers/D1 + mocked private Drive: token guard, image validation, required actual upload, lost reply recovery, single file under concurrent retries, Drive link in Sheet cells, upload does not mark paid, no file IDs in public receipts. No real uploads or customer records.');
}finally{await mf.dispose();rmSync(temp,{recursive:true,force:true});}
