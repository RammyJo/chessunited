import {clean} from './_utils.js';
import {ageOnDate,manilaToday} from './_club-registration.js';
import {paymentForOrder} from './_payment-options.js';
export const EVENT={name:'Chess United Tournament 3.0',date:'2026-12-12',venue:'SM City La Union'};
export const EVENT_TAB='Dec 12 Registrations';
export const EVENT_HEADERS=['Entry ID','Full name','Age on Dec 12','Date of birth','Barangay','City','Province','Tournaments played','Chess.com rating','Entry fee (PHP)','Payment method','Payment reference','Sender details','Payment status','Registered date','Entry category','Payment screenshot (Drive)'];
export const eventCells=r=>[String(r.id),r.full_name,String(r.age),r.date_of_birth,r.barangay,r.city,r.province,r.tournament_history,r.chesscom_rating,r.amount===null?'To be confirmed':String(r.amount),r.payment_method||'',r.payment_reference,r.payment_sender_details,r.payment_status==='paid'?'Paid':r.payment_review_note?'Needs attention':r.payment_claimed_at||r.payment_reference?'Payment reported — awaiting verification':'Not yet confirmed',r.created_at.slice(0,10),r.category||'',r.payment_proof_uploaded_at&&r.payment_proof_file_id?'https://drive.google.com/file/d/'+r.payment_proof_file_id+'/view':''];
export async function eventSettings(env){return await env.DB.prepare('SELECT * FROM event_registration_settings WHERE id=1').first();}
export function eventValidation(body){
 const fields={},p={};for(const [key,max]of[['fullName',120],['barangay',100],['city',100],['province',100]]){p[key]=clean(body[key],max);if(p[key].length<2)fields[key]='Please enter this detail.';}
 p.dateOfBirth=clean(body.dateOfBirth,10);const dob=new Date(p.dateOfBirth+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(p.dateOfBirth)||!Number.isFinite(+dob)||dob.toISOString().slice(0,10)!==p.dateOfBirth||p.dateOfBirth>manilaToday()||p.dateOfBirth<'1906-12-12')fields.dateOfBirth='Enter a valid date of birth.';
 p.age=ageOnDate(p.dateOfBirth,EVENT.date);if(!Number.isInteger(p.age)||p.age<0||p.age>120||String(body.age)!==String(p.age))fields.age='Age must match the date of birth on December 12, 2026.';
 p.category=clean(body.category,10);if(!['Adult','Kids'].includes(p.category))fields.category='Choose Adult or Kids.';
 p.tournamentHistory=clean(body.tournamentHistory,3);if(!['0','1','2','3','4','5+'].includes(p.tournamentHistory))fields.tournamentHistory='Choose 0 to 5+ tournaments.';
 p.chesscomRating=clean(body.chesscomRating,20);if(p.chesscomRating.toLowerCase()==='unrated')p.chesscomRating='Unrated';else if(!/^\d{1,4}$/.test(p.chesscomRating)||Number(p.chesscomRating)>4000)fields.chesscomRating='Enter a rating from 0–4000, or Unrated.';
 return {payload:p,fields};
}
export function eventReceipt(r){return {id:r.id,event:EVENT,reviewNote:r.payment_review_note||'',fullName:r.full_name,age:r.age,category:r.category,amount:r.amount,promotionCode:r.promotion_code||null,paymentStatus:r.payment_status,proofUploaded:!!r.payment_proof_uploaded_at,submitted:!!(r.payment_claimed_at||r.payment_reference),payment:r.payment_method?paymentForOrder({...r,total:r.amount}):null};}
export function csvCell(v){const s=String(v??'');return '"'+(/^[\s]*[=+@-]/.test(s)?"'"+s:s).replaceAll('"','""')+'"';}
