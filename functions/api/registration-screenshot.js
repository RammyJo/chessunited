import {json,fail} from './_utils.js';
import {digest} from './_security.js';
import {eventReceipt} from './_event-registration.js';
import {scheduleSheetsSync} from './_sheets.js';
export {PROOF_MAX_BYTES,imageType} from './_payment-proof.js';
import {PROOF_MAX_BYTES,imageType,savePaymentProof} from './_payment-proof.js';
export async function onRequestPost(context){
 const {request,env}=context;let b;try{const f=await request.formData();b={token:f.get('token'),image:f.get('screenshot')};}catch{return fail('Choose a payment screenshot to upload.',422);}
 if(!b||typeof b.token!=='string'||!/^[a-f0-9]{64}$/.test(b.token))return fail('Use your private registration link before uploading.',422);
 let row=await env.DB.prepare('SELECT * FROM event_registrations WHERE token_hash=?').bind(await digest('dec12:'+b.token)).first();
 if(!row)return fail('Register the player first.',404);
 if(row.payment_proof_uploaded_at)return json({ok:true,registration:eventReceipt(row)});
 if(row.payment_status==='paid'||row.payment_claimed_at||row.payment_reference)return fail('This payment has already been reported. Contact the club before adding another receipt.',409);
 const storage=await env.DB.prepare('SELECT * FROM event_proof_storage WHERE id=1').first();
 if(!storage?.ready||!storage.folder_id)return fail('Screenshot uploads are temporarily unavailable. Keep your receipt and return to your private registration link shortly.',503);
 if(!b.image||typeof b.image.arrayBuffer!=='function'||b.image.size>PROOF_MAX_BYTES)return fail('Choose a JPG, PNG or WebP screenshot up to 5 MB.',422);
 const bytes=new Uint8Array(await b.image.arrayBuffer()),mime=imageType(bytes);
 if(!mime||bytes.length<32||bytes.length>PROOF_MAX_BYTES)return fail('Choose a valid JPG, PNG or WebP screenshot up to 5 MB.',422);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 const lease=Date.now()+90000;
 const locked=await env.DB.prepare('UPDATE event_registrations SET payment_proof_lease_until=? WHERE id=? AND payment_proof_lease_until<? AND payment_proof_uploaded_at IS NULL AND payment_status=\'pending\' AND payment_claimed_at IS NULL RETURNING *').bind(lease,row.id,Date.now()).first();
 if(!locked)return fail('An upload is already in progress. Wait a moment, then retry.',409);
 row=locked;
 try{
  const fileId=await savePaymentProof(env,{storage,row,entryId:row.id,bytes,mime,digest:hash,reserve:async id=>{
   await env.DB.prepare('UPDATE event_registrations SET payment_proof_file_id=?,payment_proof_digest=?,payment_proof_mime=?,payment_proof_size=? WHERE id=? AND payment_proof_lease_until=?').bind(id,hash,mime,bytes.length,row.id,lease).run();
  }});
  const updated=await env.DB.prepare("UPDATE event_registrations SET payment_proof_file_id=?,payment_proof_uploaded_at=datetime('now'),payment_proof_lease_until=0,revision=revision+1,pending=1 WHERE id=? AND payment_proof_lease_until=? RETURNING *").bind(fileId,row.id,lease).first();
  if(!updated)throw Error('drive_upload_retry');scheduleSheetsSync(context);return json({ok:true,registration:eventReceipt(updated)});
 }catch(e){if(e.message==='drive_retry_same_screenshot')return fail('Retry the same screenshot while the previous upload is being recovered.',409);console.error(/^drive_[a-zA-Z_0-9]+$/.test(e.message)?e.message:'receipt_upload_failed');return fail('Your screenshot could not be saved. Keep the original and retry the same file. Do not pay again.',503);}
 finally{await env.DB.prepare('UPDATE event_registrations SET payment_proof_lease_until=0 WHERE id=? AND payment_proof_lease_until=?').bind(row.id,lease).run();}
}
