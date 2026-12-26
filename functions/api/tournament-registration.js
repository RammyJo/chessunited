import {json,fail,readJson} from './_utils.js';
import {digest} from './_security.js';
import {eventValidation,eventSettings,eventReceipt,EVENT} from './_event-registration.js';
import {eventPricing,EVENT_INSERT} from './_event-pricing.js';
import {manilaToday} from './_club-registration.js';
import {paymentConfig,availablePayments,paymentSnapshot,REMITTANCE_METHODS} from './_payment-options.js';
import {scheduleSheetsSync} from './_sheets.js';
import {scheduleEventEmail} from './_event-email.js';
export async function onRequestGet({env}){const s=await eventSettings(env),proof=await env.DB.prepare('SELECT ready FROM event_proof_storage WHERE id=1').first();return json({event:EVENT,proofUploadReady:!!proof?.ready,...await eventPricing(env,s),kidsMaxAge:s.kids_max_age,open:manilaToday()<=EVENT.date,methods:availablePayments(await paymentConfig(env))});}
export async function onRequestPost(context){
 const {env,request}=context,b=await readJson(request);if(!b||typeof b.token!=='string'||!/^[a-f0-9]{64}$/.test(b.token))return fail('Reload the form and try again.',422);
 const hash=await digest('dec12:'+b.token);let row=await env.DB.prepare('SELECT * FROM event_registrations WHERE token_hash=?').bind(hash).first();
 if(b.action==='resume')return row?json({ok:true,registration:eventReceipt(row)}):fail('No registration was found for this private link.',404);
 if(manilaToday()>EVENT.date)return fail('Online registration for this event has closed.',409);
 if(b.action==='use-gcash'){
  if(!row)return fail('Register the player first.',404);
  if(row.payment_status==='paid'||row.payment_claimed_at||row.payment_reference)return fail('This entry already has a payment report or confirmation. Contact the club before changing payment method.',409);
  if(row.payment_method==='gcash')return json({ok:true,registration:eventReceipt(row)});
  if(b.confirmUnpaid!==true)return fail('Confirm that you have not already paid using the previous instructions.',422);
  const settings=await eventSettings(env),amount=row.amount??settings[row.category==='Kids'?'kids_fee':'adult_fee'];if(amount===null)return fail('The entry fee is awaiting confirmation. Your registration is saved; please check back before paying.',409);
  const history=row.payment_method?[{method:row.payment_method,amount:row.amount,receiving:JSON.parse(row.payment_details_json||'{}'),changedAt:new Date().toISOString()}]:[];
  const changed=await env.DB.prepare("UPDATE event_registrations SET payment_method='gcash',amount=?,payment_details_json='{}',payment_history_json=?,revision=revision+1,pending=1 WHERE id=? AND revision=? AND payment_status='pending' AND payment_reference='' AND payment_claimed_at IS NULL RETURNING *").bind(amount,JSON.stringify(history),row.id,row.revision).first();
  if(!changed){const latest=await env.DB.prepare('SELECT * FROM event_registrations WHERE id=?').bind(row.id).first();if(latest?.payment_method!=='gcash'||latest.payment_status==='paid'||latest.payment_claimed_at||latest.payment_reference)return fail('The payment details changed. Refresh before retrying.',409);row=latest;}else row=changed;
  scheduleSheetsSync(context);return json({ok:true,registration:eventReceipt(row)});
 }
 if(b.action==='payment'){
  if(!row)return fail('Register the player first.',404);if(row.payment_status==='paid'||row.payment_claimed_at||row.payment_reference)return json({ok:true,registration:eventReceipt(row)});

  const config=await paymentConfig(env),settings=await eventSettings(env);
  if(row.amount===null&&settings[row.category==='Kids'?'kids_fee':'adult_fee']===null)return fail('The entry fee is awaiting confirmation. Your registration is saved; please check back before paying.',409);
  if(!row.payment_method&&!availablePayments(config).some(m=>m.id===b.paymentMethod))return fail('Choose an available payment method.',422);
  if(!row.payment_method){await env.DB.prepare('UPDATE event_registrations SET amount=?,payment_method=?,payment_details_json=?,revision=revision+1,pending=1 WHERE id=? AND payment_method IS NULL').bind(row.amount??settings[row.category==='Kids'?'kids_fee':'adult_fee'],b.paymentMethod,JSON.stringify(paymentSnapshot(b.paymentMethod,config)),row.id).run();row=await env.DB.prepare('SELECT * FROM event_registrations WHERE id=?').bind(row.id).first();}
  if(row.payment_method!==b.paymentMethod)return fail('Use the receiving instructions already saved for this registration.',409);
  if(b.submit===true){const reference=String(b.paymentReference||'').trim(),sender=String(b.senderDetails||'').trim();
   if(!reference||reference.length>120||/[\r\n\x00-\x1f]/.test(reference))return fail('Enter the payment reference from your receipt.',422);
   if(row.payment_method==='gcash'&&reference&&!/^\d{13}$/.test(reference))return fail('GCash references have 13 digits.',422);
   if(row.payment_method==='western-union'&&!/^\d{10}$/.test(reference))return fail('Western Union MTCNs have 10 digits.',422);
   if(REMITTANCE_METHODS.includes(row.payment_method)&&(sender.length<3||sender.length>300))return fail('Enter the sender’s name and sending country.',422);
   try{await env.DB.prepare("UPDATE event_registrations SET payment_review_note='',payment_reference=?,payment_sender_details=?,payment_claimed_at=datetime('now'),revision=revision+1,pending=1 WHERE id=? AND payment_reference='' AND payment_claimed_at IS NULL AND payment_status='pending'").bind(reference,sender.slice(0,300),row.id).run();}catch(e){if(String(e).includes('duplicate_payment_reference'))return fail('This transaction reference has already been reported. Contact the club before paying again.',409);throw e;}
  }
 }else{
  const {payload:p,fields}=eventValidation(b);if(Object.keys(fields).length)return fail('Please check the registration details.',422,fields);
  const settings=await eventSettings(env);if(p.category==='Kids'&&settings.kids_max_age!==null&&p.age>settings.kids_max_age)return fail('The kids’ category is for players aged '+settings.kids_max_age+' and under on December 12. Choose Adult.',422,{category:'Choose the correct entry category.'});
  const amount=settings[p.category==='Kids'?'kids_fee':'adult_fee'];
  const fingerprint=await digest(JSON.stringify(p));if(row){if(row.fingerprint!==fingerprint)return fail('These details differ from your saved entry. Choose Register another player to start a new form.',409);}
  else{const identity=await digest('dec12:'+p.fullName.toLocaleLowerCase('en')+':'+p.dateOfBirth);
   try{await env.DB.prepare(EVENT_INSERT).bind(hash,identity,fingerprint,p.fullName,p.age,p.dateOfBirth,p.barangay,p.city,p.province,p.tournamentHistory,p.chesscomRating,p.category,p.category,amount).run();}
   catch{row=await env.DB.prepare('SELECT * FROM event_registrations WHERE token_hash=?').bind(hash).first();if(!row)return fail('This player may already be registered. Use the saved private registration link or contact the club.',409);if(row.fingerprint!==fingerprint)return fail('This submission changed. Please reload.',409);}
  }
 }
 row=await env.DB.prepare('SELECT * FROM event_registrations WHERE token_hash=?').bind(hash).first();scheduleSheetsSync(context);scheduleEventEmail(context,row.id);return json({ok:true,registration:eventReceipt(row)});
}
