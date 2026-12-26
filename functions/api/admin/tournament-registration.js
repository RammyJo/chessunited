import {json,fail,isAdmin,readJson,isEmail} from '../_utils.js';
import {EVENT_HEADERS,eventCells,eventSettings,csvCell} from '../_event-registration.js';
import {scheduleSheetsSync} from '../_sheets.js';
import {scheduleEventEmail} from '../_event-email.js';
export async function onRequestGet({request,env}){
 if(!await isAdmin(request,env))return fail('Sign in to the club dashboard.',401);
 const rows=(await env.DB.prepare('SELECT * FROM event_registrations ORDER BY id').all()).results||[];
 if(new URL(request.url).searchParams.get('format')==='csv')return new Response('\uFEFF'+[EVENT_HEADERS,...rows.map(eventCells)].map(row=>row.map(csvCell).join(',')).join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="chess-united-dec12-roster.csv"','Cache-Control':'no-store'}});
 const history=(await env.DB.prepare("SELECT * FROM payment_review_history WHERE kind='event' ORDER BY id DESC LIMIT 300").all()).results||[];
 const settings=await eventSettings(env);const delivery=await env.DB.prepare('SELECT COUNT(*) AS total,SUM(CASE WHEN sent_at IS NOT NULL THEN 1 ELSE 0 END) AS sent FROM event_registration_emails').first();
 const summary={registered:rows.length,paid:rows.filter(r=>r.payment_status==='paid').length,reported:rows.filter(r=>r.payment_status!=='paid'&&(r.payment_claimed_at||r.payment_reference)).length};summary.awaitingPayment=summary.registered-summary.paid-summary.reported;
 return json({summary,settings:{adultFee:settings.adult_fee,kidsFee:settings.kids_fee,kidsMaxAge:settings.kids_max_age,recipients:JSON.parse(settings.recipients_json),emailEnabled:!!settings.email_enabled,emailReady:!!(env.REGISTRATION_EMAIL||env.REGISTRATION_EMAIL_READY)},headers:EVENT_HEADERS,rows:rows.map(r=>({id:r.id,history:history.filter(h=>h.record_id===r.id),cells:eventCells(r),paid:r.payment_status==='paid',pendingSync:!!r.pending,syncError:r.last_error})),delivery});
}
export async function onRequestPost(context){const {request,env}=context;if(!await isAdmin(request,env))return fail('Sign in to the club dashboard.',401);const b=await readJson(request);if(!b)return fail('Send JSON.');
 if(b.action==='settings'){
 const fees={};for(const key of ['adultFee','kidsFee']){const fee=b[key]===null||b[key]===''?null:Number(b[key]);if(fee!==null&&(!Number.isFinite(fee)||fee<0||fee>100000||Math.abs(Math.round(fee*100)-fee*100)>1e-7))return fail('Enter confirmed entry fees in PHP, or leave blank until confirmed.',422);fees[key]=fee;}
 const max=b.kidsMaxAge===null||b.kidsMaxAge===''||b.kidsMaxAge===undefined?null:Number(b.kidsMaxAge);if(max!==null&&(!Number.isInteger(max)||max<0||max>119))return fail('Enter the confirmed maximum kids’ age, or leave blank.',422);
 const recipients=Array.isArray(b.recipients)?[...new Set(b.recipients.map(v=>String(v).trim().toLowerCase()))]:[];
 if(recipients.length>5||recipients.some(e=>e.length>160||!isEmail(e)))return fail('Use up to five valid recipient email addresses.',422);
 if(b.emailEnabled&&(!(env.REGISTRATION_EMAIL||env.REGISTRATION_EMAIL_READY)||!recipients.length))return fail('Email delivery must be configured with verified recipients before enabling it.',409);
 await env.DB.prepare('UPDATE event_registration_settings SET adult_fee=?,kids_fee=?,kids_max_age=?,recipients_json=?,email_enabled=? WHERE id=1').bind(fees.adultFee,fees.kidsFee,max,JSON.stringify(recipients),b.emailEnabled?1:0).run();
 }else if(b.action==='request-correction'){
 if(!Number.isSafeInteger(b.id)||typeof b.note!=='string'||b.note.trim().length<5)return fail('Enter the correction needed.',422);
 const changed=await env.DB.prepare("UPDATE event_registrations SET payment_review_note=?,payment_reference='',payment_claimed_at=NULL,revision=revision+1,pending=1 WHERE id=? AND payment_status='pending'").bind(b.note.trim().slice(0,500),b.id).run();if(!changed.meta?.changes)return fail('Only pending payments can be returned for correction.',409);
 }else if(b.action==='verify'){
 if(!Number.isSafeInteger(b.id)||typeof b.paid!=='boolean')return fail('Choose a registration and payment status.',422);
 const r=await env.DB.prepare('SELECT * FROM event_registrations WHERE id=?').bind(b.id).first();if(!r)return fail('Registration not found.',404);
 if(b.paid&&r.amount===null)return fail('Confirm the fee and collect payment first.',409);
 try{await env.DB.prepare('UPDATE event_registrations SET payment_status=?,revision=revision+1,pending=1 WHERE id=?').bind(b.paid?'paid':'pending',b.id).run();}catch(e){if(String(e).includes('duplicate_payment_reference'))return fail('This transaction reference is already assigned to another payment.',409);throw e;}scheduleEventEmail(context,b.id);
 }else return fail('Unknown action.',422);
 scheduleSheetsSync(context);return json({ok:true});
}
