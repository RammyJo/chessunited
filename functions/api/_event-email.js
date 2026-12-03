import {eventSettings,eventCells,EVENT_HEADERS,EVENT} from './_event-registration.js';
// Recipients are configured by officers only. Browser form data cannot select recipients.
export async function queueEventEmails(env,id){
 const config=await eventSettings(env);if(!config?.email_enabled)return;
 const row=await env.DB.prepare('SELECT revision FROM event_registrations WHERE id=?').bind(id).first();
 const recipients=JSON.parse(config.recipients_json||'[]');
 for(const recipient of recipients)await env.DB.prepare('INSERT OR IGNORE INTO event_registration_emails(registration_id,revision,recipient) VALUES(?,?,?)').bind(id,row.revision,recipient).run();
}
export async function drainEventEmails(env){
 if(!env.REGISTRATION_EMAIL)return {configured:false};
 const config=await eventSettings(env);if(!config?.email_enabled)return {configured:true};const allowed=new Set(JSON.parse(config.recipients_json||'[]'));
 if(!allowed.size)return {configured:true};
 const jobs=(await env.DB.prepare('SELECT * FROM event_registration_emails WHERE sent_at IS NULL AND retry_at<? AND lease_until<? AND recipient IN ('+[...allowed].map(()=>'?').join(',')+') ORDER BY id LIMIT 3').bind(Date.now(),Date.now(),...allowed).all()).results||[];
 for(const job of jobs){if(!allowed.has(job.recipient))continue;const claim=await env.DB.prepare('UPDATE event_registration_emails SET lease_until=? WHERE id=? AND sent_at IS NULL AND lease_until<? RETURNING id').bind(Date.now()+120000,job.id,Date.now()).first();if(!claim)continue;
 try{const r=await env.DB.prepare('SELECT * FROM event_registrations WHERE id=?').bind(job.registration_id).first();if(!r)throw Error('missing_registration');
 const values=eventCells(r),text=EVENT.name+' · 12 December 2026 · '+EVENT.venue+'\n\n'+EVENT_HEADERS.map((h,i)=>h+': '+values[i]).join('\n')+'\n\nPrivate officer roster: https://chessunitedglobal.com/admin/#dec12-roster\nPayment references require officer verification.';
 await env.REGISTRATION_EMAIL.send({from:{email:'registrations@notify.chessunitedglobal.com',name:'Chess United registrations'},to:job.recipient,subject:'Dec 12 registration · '+r.full_name,text});
 await env.DB.prepare("UPDATE event_registration_emails SET sent_at=datetime('now'),lease_until=0,last_error=NULL WHERE id=?").bind(job.id).run();
 }catch{await env.DB.prepare("UPDATE event_registration_emails SET attempts=attempts+1,retry_at=?,lease_until=0,last_error='email_delivery_failed' WHERE id=?").bind(Date.now()+Math.min(3600000,60000*2**Math.min(job.attempts,6)),job.id).run();}}
 return {configured:true};
}
export function scheduleEventEmail(context,id){context.waitUntil((async()=>{await queueEventEmails(context.env,id);await drainEventEmails(context.env);})().catch(()=>console.error('event_email_deferred')));}
