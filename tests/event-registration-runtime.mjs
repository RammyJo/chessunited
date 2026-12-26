import {Miniflare,convertV4MiniflareOptions} from 'miniflare';import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {execFileSync} from 'node:child_process';import assert from 'node:assert/strict';
import {onRequestPost as handleEventRequest} from '../functions/api/tournament-registration.js';
import {runEventSheetWork} from '../functions/api/_event-sheets.js';import {EVENT_HEADERS,eventCells} from '../functions/api/_event-registration.js';import {queueEventEmails,drainEventEmails} from '../functions/api/_event-email.js';
const temp=mkdtempSync(join(tmpdir(),'chess-event-'));
execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','pages','functions','build','functions','--outdir',temp,'--compatibility-date','2026-10-01','--compatibility-flags','no_nodejs_compat','no_nodejs_compat_v2'],{stdio:'pipe'});
// Pin only this temporary test Worker before the event. Production still uses
// its real clock; SQLite sale tests keep their own relative `datetime('now')`.
const entry=join(temp,'index.js');
writeFileSync(entry,`const __eventFixtureDate=Date;globalThis.Date=class extends __eventFixtureDate{constructor(...args){super(...(args.length?args:['2026-12-10T04:00:00Z']));}static now(){return __eventFixtureDate.parse('2026-12-10T04:00:00Z');}};\n`+readFileSync(entry,'utf8'));
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,modulesRoot:temp,scriptPath:join(temp,'index.js'),compatibilityDate:'2026-10-01',compatibilityFlags:['no_nodejs_compat','no_nodejs_compat_v2'],d1Databases:['DB'],bindings:{ADMIN_TOKEN:'event-local-fixture'},serviceBindings:{ASSETS:()=>new Response('fixture')}}));
try{const db=await mf.getD1Database('DB');let sql='';for(const line of readFileSync('schema.sql','utf8').split('\n')){if(line.trim().startsWith('--'))continue;sql+=line+'\n';const t=sql.trim();if((t.startsWith('CREATE TRIGGER')&&line.trim()==='END;')||(!t.startsWith('CREATE TRIGGER')&&/;\s*$/.test(t))){await db.prepare(sql).run();sql='';}}
 const post=(path,body,cookie='')=>mf.dispatchFetch('https://example.com'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://example.com',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)}),get=(p,c='')=>mf.dispatchFetch('https://example.com'+p,{headers:c?{Cookie:c}:{}}),api='/api/tournament-registration';
 await db.prepare('UPDATE event_registration_promotions SET enabled=0').run();
 const p={token:'a'.repeat(64),fullName:'Event Fixture',dateOfBirth:'2014-12-10',age:12,barangay:'Fixture Barangay',city:'San Fernando',province:'La Union',tournamentHistory:'5+',chesscomRating:'Unrated',category:'Kids'};
 assert.deepEqual((await(await get(api)).json()).fees,{Adult:350,Kids:300});await db.prepare('UPDATE event_registration_settings SET adult_fee=NULL,kids_fee=NULL').run();assert.equal((await get('/api/admin/tournament-registration')).status,401);
 for(const bad of [{age:11},{dateOfBirth:'2014-02-31'},{tournamentHistory:'6'},{chesscomRating:'javascript:alert(1)'},{token:'guess'}])assert.equal((await post(api,{...p,...bad})).status,422);
 const parallel=await Promise.all([post(api,p),post(api,p)]);for(const r of parallel)assert.equal(r.status,200,await r.clone().text());assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM event_registrations').first()).n,1);
 assert.equal((await post(api,{...p,token:'b'.repeat(64)})).status,409);assert.equal((await post(api,{...p,fullName:'Changed'})).status,409);
 assert.equal((await post(api,{action:'resume',token:'b'.repeat(64)})).status,404);let receipt=(await(await post(api,{action:'resume',token:p.token})).json()).registration;assert.equal(receipt.amount,null);assert(!JSON.stringify(receipt).includes(p.dateOfBirth));
 assert.equal((await post(api,{action:'payment',token:p.token,paymentMethod:'gcash'})).status,409);
 const login=await post('/api/admin/session',{token:'event-local-fixture'}),cookie=login.headers.get('set-cookie').split(';')[0];
 assert.equal((await post('/api/admin/tournament-registration',{action:'settings',adultFee:350,kidsFee:300,recipients:['officer@example.invalid']},cookie)).status,200);
 await db.prepare("UPDATE event_registrations SET payment_proof_uploaded_at=datetime('now'),payment_proof_file_id='local-fixture-proof' WHERE id=1").run();
 const config={rangay:{enabled:true,accountName:'Fixture Receiver',accountNumber:'0001234567'}};await post('/api/admin/payments',config,cookie);
 receipt=(await(await post(api,{action:'payment',token:p.token,paymentMethod:'rangay',amount:1,paymentStatus:'paid'})).json()).registration;assert.equal(receipt.amount,300);assert.equal(receipt.payment.accountNumber,'0001234567');assert.equal(receipt.paymentStatus,'pending');
 await post('/api/admin/tournament-registration',{action:'settings',adultFee:500,kidsFee:450,recipients:[]},cookie);await post('/api/admin/payments',{rangay:{enabled:false,accountName:'Different',accountNumber:'9991234567'}},cookie);
 receipt=(await(await post(api,{action:'resume',token:p.token})).json()).registration;assert.equal(receipt.amount,300);assert.equal(receipt.payment.accountNumber,'0001234567');
 assert.equal((await post(api,{action:'payment',token:p.token,paymentMethod:'rangay'})).status,200);
 // A saved payment must remain usable if its method is later disabled.
 await post('/api/admin/payments',config,cookie);
 assert.equal((await post(api,{action:'payment',token:p.token,paymentMethod:'rangay',submit:true,screenshotSent:true,paymentReference:''})).status,422);
 receipt=(await(await post(api,{action:'payment',token:p.token,paymentMethod:'rangay',submit:true,screenshotSent:true,paymentReference:'FIXTURE-001',paymentStatus:'paid'})).json()).registration;assert.equal(receipt.paymentStatus,'pending');
 await post(api,{action:'payment',token:p.token,paymentMethod:'rangay',submit:true,screenshotSent:true,paymentReference:'OTHER'});assert.equal((await db.prepare('SELECT payment_reference FROM event_registrations').first()).payment_reference,'FIXTURE-001');
 await post('/api/admin/tournament-registration',{action:'verify',id:receipt.id,paid:true},cookie);assert.equal((await(await post(api,{action:'resume',token:p.token})).json()).registration.paymentStatus,'paid');
 const firstSummary=(await(await get('/api/admin/tournament-registration',cookie)).json()).summary;assert.deepEqual(firstSummary,{registered:1,paid:1,reported:0,awaitingPayment:0});
 const csv=await(await get('/api/admin/tournament-registration?format=csv',cookie)).text();assert(csv.includes('Full name'));assert(csv.includes('Fixture Barangay'));assert(!csv.includes(p.token));
 const tab='Dec 12 Registrations',rows=new Map(),sheets=[];let lost=true;const client={async request(path,method='GET',body){if(path==='?fields=sheets.properties')return {sheets};if(path===':batchUpdate'){for(const r of body.requests)if(r.addSheet)sheets.push({properties:{...r.addSheet.properties,sheetId:99}});return{};}
 const range=decodeURIComponent(path.split('/values/')[1]?.split('?')[0]||'');if(method==='PUT'){const key=range.endsWith('A1')?`'${tab}'!1:1`:range;const cells=body.values[0].slice();while(cells.at(-1)==='')cells.pop();rows.set(key,cells);if(!range.endsWith('A1')&&lost){lost=false;throw Error('lost_reply');}return{};}return {values:rows.has(range)?[rows.get(range)]:[]};}};
 let result=await runEventSheetWork({DB:db},client,Date.now()+10000);assert(result.issue);assert.equal((await db.prepare('SELECT pending FROM event_registrations').first()).pending,1);result=await runEventSheetWork({DB:db},client,Date.now()+10000);assert.equal(result.processed,1);assert.equal(rows.size,2);assert.deepEqual(rows.get(`'${tab}'!1:1`),EVENT_HEADERS);assert.equal((await db.prepare('SELECT pending FROM event_registrations').first()).pending,0);
 const r=await db.prepare('SELECT * FROM event_registrations').first();rows.set(`'${tab}'!A2:Q2`,['999','Another player']);await db.prepare('UPDATE event_registrations SET pending=1').run();assert.equal((await runEventSheetWork({DB:db},client,Date.now()+10000)).issue,'event_sheet_row_conflict');
 await db.prepare("UPDATE event_registration_settings SET recipients_json='[\"officer@example.invalid\"]',email_enabled=1").run();await queueEventEmails({DB:db},r.id);await queueEventEmails({DB:db},r.id);let sent=0;const env={DB:db,REGISTRATION_EMAIL:{async send(m){assert.equal(m.to,'officer@example.invalid');assert(m.text.includes('Fixture Barangay'));sent++;return{messageId:'local-fixture'};}}};await drainEventEmails(env);await drainEventEmails(env);assert.equal(sent,1);assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM event_registration_emails').first()).n,1);
 await post('/api/admin/tournament-registration',{action:'settings',adultFee:350,kidsFee:300,kidsMaxAge:12,recipients:[]},cookie);const adult={...p,token:'b'.repeat(64),fullName:'Adult Fixture',dateOfBirth:'1980-12-10',age:46,category:'Adult'};const ar=await post(api,adult);assert.equal(ar.status,200);assert.equal((await ar.json()).registration.amount,350);assert.equal((await post(api,{...adult,token:'c'.repeat(64),category:'Kids'})).status,422);assert.equal((await post(api,{...adult,token:'d'.repeat(64),category:'Other'})).status,422);

 // Existing unpaid bank entries can explicitly switch without losing the old receiving snapshot.
 await post('/api/admin/payments',config,cookie);
 const gcashEntry={...p,token:'e'.repeat(64),fullName:'GCash Switch Fixture'};
 const created=await post(api,gcashEntry);assert.equal(created.status,200);
 await post(api,{action:'payment',token:gcashEntry.token,paymentMethod:'rangay'});
 assert.equal((await post(api,{action:'use-gcash',token:gcashEntry.token})).status,422);
 let switched=await post(api,{action:'use-gcash',confirmUnpaid:true,token:gcashEntry.token});assert.equal(switched.status,200);
 let savedGcash=(await switched.json()).registration;assert.equal(savedGcash.payment.method,'gcash');assert.equal(savedGcash.amount,300);assert.equal(savedGcash.submitted,false);
 const previous=await db.prepare('SELECT payment_history_json FROM event_registrations WHERE id=?').bind(savedGcash.id).first();assert.equal(JSON.parse(previous.payment_history_json)[0].receiving.accountNumber,'0001234567');
 assert.equal((await post(api,{action:'payment',submit:true,token:gcashEntry.token,paymentMethod:'gcash'})).status,422);
 assert.equal((await db.prepare('SELECT payment_claimed_at FROM event_registrations WHERE id=?').bind(savedGcash.id).first()).payment_claimed_at,null);
 assert.equal((await post(api,{action:'payment',submit:true,screenshotSent:true,token:gcashEntry.token,paymentMethod:'gcash',paymentReference:'123'})).status,422);
 await db.prepare("UPDATE event_registrations SET payment_proof_uploaded_at=datetime('now'),payment_proof_file_id='local-gcash-proof' WHERE id=?").bind(savedGcash.id).run();
 const reports=await Promise.all([post(api,{action:'payment',submit:true,screenshotSent:true,token:gcashEntry.token,paymentMethod:'gcash',paymentStatus:'paid'}),post(api,{action:'payment',submit:true,screenshotSent:true,token:gcashEntry.token,paymentMethod:'gcash'})]);for(const r of reports){assert.equal(r.status,200);const d=(await r.json()).registration;assert.equal(d.submitted,true);assert.equal(d.paymentStatus,'pending');assert.equal(d.payment.reference,'');}
 const reported=await db.prepare('SELECT * FROM event_registrations WHERE id=?').bind(savedGcash.id).first();assert(reported.payment_claimed_at);assert.equal(reported.payment_reference,'');assert.equal(reported.payment_status,'pending');assert.match(eventCells(reported)[13],/Payment reported/);
 await post(api,{action:'payment',submit:true,screenshotSent:true,token:gcashEntry.token,paymentMethod:'gcash',paymentReference:'9999999999999'});assert.equal((await db.prepare('SELECT payment_reference FROM event_registrations WHERE id=?').bind(savedGcash.id).first()).payment_reference,'');
 assert.equal((await post(api,{action:'use-gcash',confirmUnpaid:true,token:gcashEntry.token})).status,409);
 rows.set(`'${tab}'!A2:Q2`,eventCells(r));assert.equal((await runEventSheetWork({DB:db},client,Date.now()+10000)).issue,undefined);assert.match(rows.get(`'${tab}'!A${reported.id+1}:Q${reported.id+1}`)[13],/Payment reported/);assert.equal(rows.get(`'${tab}'!A${reported.id+1}:Q${reported.id+1}`)[11],'');const reportCsv=await(await get('/api/admin/tournament-registration?format=csv',cookie)).text();assert.match(reportCsv,/Payment reported/);

 await post('/api/admin/tournament-registration',{action:'verify',id:savedGcash.id,paid:true},cookie);assert.equal((await(await post(api,{action:'resume',token:gcashEntry.token})).json()).registration.paymentStatus,'paid');
 // The new campaign cannot consume or reprice a December 5 allocation.
 const legacySale=await post(api,{...p,token:'9'.repeat(64),fullName:'December 5 saved fixture'});assert.equal(legacySale.status,200);
 const legacyId=(await legacySale.json()).registration.id;
 await db.prepare("UPDATE event_registrations SET amount=200,promotion_code='dec5-2026',payment_status='paid' WHERE id=?").bind(legacyId).run();
 const legacySnapshot=await db.prepare('SELECT id,amount,promotion_code,payment_status FROM event_registrations WHERE id=?').bind(legacyId).first();
 // Sale allocations are atomic across categories, forged fees and concurrent retries.
 const freshEntry=(n,category='Kids')=>({...p,token:n.toString(16).padStart(64,'0'),fullName:'Sale fixture '+n,category,amount:1,promotionCode:'forged'});
 await db.prepare("UPDATE event_registration_promotions SET enabled=1,starts_at=datetime('now','+1 day'),ends_at=datetime('now','+2 days') WHERE code='dec7-2026'").run();
 assert.equal((await(await get(api)).json()).promotion.status,'scheduled');
 const before=(await(await post(api,freshEntry(100))).json()).registration;assert.equal(before.amount,300);assert.equal(before.promotionCode,null);
 await db.prepare("UPDATE event_registration_promotions SET starts_at=datetime('now','-1 hour'),ends_at=datetime('now','+1 hour') WHERE code='dec7-2026'").run();
 let saleConfig=await(await get(api)).json();assert.equal(saleConfig.promotion.active,true);assert.equal(saleConfig.promotion.remaining,20);assert.deepEqual(saleConfig.fees,{Adult:300,Kids:250});
 const start=await Promise.all([post(api,freshEntry(101,'Adult')),post(api,freshEntry(101,'Adult'))]);
 for(const response of start){assert.equal(response.status,200,await response.clone().text());assert.equal((await response.json()).registration.amount,300);}
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM event_registrations WHERE promotion_code='dec7-2026'").first()).n,1);
 const concurrent=await Promise.all(Array.from({length:24},(_,i)=>post(api,freshEntry(102+i,i%2?'Adult':'Kids'))));
 const entries=[];for(const response of concurrent){assert.equal(response.status,200,await response.clone().text());entries.push((await response.json()).registration);}
 assert.equal(entries.filter(e=>e.promotionCode==='dec7-2026').length,19);assert.equal(entries.filter(e=>!e.promotionCode).length,5);
 for(const e of entries)assert.equal(e.amount,e.promotionCode?(e.category==='Kids'?250:300):(e.category==='Kids'?300:350));
 saleConfig=await(await get(api)).json();assert.equal(saleConfig.promotion.status,'full');assert.equal(saleConfig.promotion.remaining,0);assert.deepEqual(saleConfig.fees,{Adult:350,Kids:300});
 // Expiry is exclusive, and never reprices a saved promotional entry.
 await db.prepare("UPDATE event_registration_promotions SET capacity=30,ends_at=datetime('now') WHERE code='dec7-2026'").run();
 saleConfig=await(await get(api)).json();assert.equal(saleConfig.promotion.status,'expired');
 const after=(await(await post(api,freshEntry(130,'Adult'))).json()).registration;assert.equal(after.amount,350);assert.equal(after.promotionCode,null);
 const saved=(await(await post(api,{action:'payment',token:freshEntry(101).token,paymentMethod:'gcash'})).json()).registration;
 assert.equal(saved.amount,300);assert.equal(saved.promotionCode,'dec7-2026');assert.equal(saved.paymentStatus,'pending');
 const locked=await db.prepare('SELECT * FROM event_registrations WHERE id=?').bind(saved.id).first();assert.equal(eventCells(locked)[9],'300');
 assert.equal((await(await post(api,{action:'resume',token:p.token})).json()).registration.amount,300);
 assert.deepEqual(await db.prepare('SELECT id,amount,promotion_code,payment_status FROM event_registrations WHERE id=?').bind(legacyId).first(),legacySnapshot);
 // The correction is forward-only and preserves all previously saved fees.
 const migration=readFileSync('migrations/0022_correct_dec7_registration_sale.sql','utf8');
 const oldPromo={adult_fee:250,kids_fee:200};
 await db.prepare("UPDATE event_registration_promotions SET adult_fee=?,kids_fee=? WHERE code='dec7-2026'").bind(oldPromo.adult_fee,oldPromo.kids_fee).run();
 await db.prepare("UPDATE event_registrations SET amount=250 WHERE id=?").bind(saved.id).run();
 const recordsBefore=(await db.prepare('SELECT id,amount,promotion_code,payment_status FROM event_registrations ORDER BY id').all()).results;
 await db.prepare(migration).run();
 await db.prepare(migration).run();
 assert.deepEqual(await db.prepare("SELECT adult_fee,kids_fee FROM event_registration_promotions WHERE code='dec7-2026'").first(),{adult_fee:300,kids_fee:250});
 assert.deepEqual(await db.prepare("SELECT adult_fee,kids_fee FROM event_registration_promotions WHERE code='dec5-2026'").first(),{adult_fee:250,kids_fee:200});
 assert.deepEqual((await db.prepare('SELECT id,amount,promotion_code,payment_status FROM event_registrations ORDER BY id').all()).results,recordsBefore);
 // Closed events reject new entries but keep existing private receipts usable.
 const actualDate=globalThis.Date;
 try{
  globalThis.Date=class extends actualDate{constructor(...args){super(...(args.length?args:['2026-12-13T04:00:00Z']));}static now(){return actualDate.parse('2026-12-13T04:00:00Z');}};
  let found=null;
  const closedEnv={DB:{prepare(sql){assert.match(sql,/^SELECT \* FROM event_registrations/);return{bind(){return{async first(){return found;}};}};}}};
  const request=body=>new Request('https://example.com/api/tournament-registration',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await handleEventRequest({env:closedEnv,request:request(freshEntry(999))})).status,409);
  found=r;const existing=await handleEventRequest({env:closedEnv,request:request({action:'resume',token:p.token})});assert.equal(existing.status,200);assert.equal((await existing.json()).registration.id,r.id);
 }finally{globalThis.Date=actualDate;}
 console.log('PASS sale: scheduled/active/full/expired, combined 20-place atomic cap under concurrent mixed-category submissions, retry uses one slot, forged amount ignored, saved fees retained after expiry, existing entries unchanged, exact Sheet amount; closed events reject new entries and retain private receipts.');
 console.log('PASS: new reference-free GCash reports remain pending, switching preserves original bank details, concurrent reports are idempotent, Sheet/CSV distinguish reported from paid; real Workers/D1 registration validation, concurrent retries, private receipts, fee gating, immutable payment snapshots, claim verification, private CSV, safe Sheets retry/conflicts, deduplicated officer email. No production records or real emails.');
}finally{await mf.dispose();rmSync(temp,{recursive:true,force:true});}
