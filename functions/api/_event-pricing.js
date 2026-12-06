export const SALE_CODE='dec7-2026';
// Evaluated inside the INSERT: capacity checks and fee allocation are one
// serialized SQLite write, so simultaneous registrations cannot oversell.
const eligibleSale=`SELECT * FROM event_registration_promotions p WHERE code='${SALE_CODE}' AND enabled=1
 AND datetime('now')>=starts_at AND datetime('now')<ends_at
 AND (SELECT COUNT(*) FROM event_registrations WHERE promotion_code=p.code)<capacity`;
export const EVENT_INSERT=`WITH sale AS MATERIALIZED (${eligibleSale})
 INSERT INTO event_registrations(token_hash,identity_key,fingerprint,full_name,age,date_of_birth,barangay,city,province,tournament_history,chesscom_rating,category,amount,promotion_code)
 SELECT ?,?,?,?,?,?,?,?,?,?,?,?,
 CASE WHEN EXISTS(SELECT 1 FROM sale) THEN (SELECT CASE WHEN ?='Kids' THEN kids_fee ELSE adult_fee END FROM sale) ELSE ? END,
 (SELECT code FROM sale)`;
export async function eventPricing(env,settings){
 const p=await env.DB.prepare(`SELECT *,datetime('now') AS server_now,
 (SELECT COUNT(*) FROM event_registrations WHERE promotion_code=p.code) AS used
 FROM event_registration_promotions p WHERE code=?`).bind(SALE_CODE).first();
 const regularFees={Adult:settings.adult_fee,Kids:settings.kids_fee};
 if(!p)return {fees:regularFees,regularFees,promotion:null};
 const status=!p.enabled?'disabled':p.server_now<p.starts_at?'scheduled':p.server_now>=p.ends_at?'expired':p.used>=p.capacity?'full':'active';
 const active=status==='active';
 return {fees:active?{Adult:p.adult_fee,Kids:p.kids_fee}:regularFees,regularFees,
  promotion:{code:p.code,status,active,limit:p.capacity,remaining:Math.max(0,p.capacity-p.used),
   startsAt:p.starts_at.replace(' ','T')+'Z',endsAt:p.ends_at.replace(' ','T')+'Z',fees:{Adult:p.adult_fee,Kids:p.kids_fee}}};
}
