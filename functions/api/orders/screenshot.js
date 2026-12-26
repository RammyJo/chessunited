import {json,fail,hasDb,noDb} from '../_utils.js';
import {tokenHash,orderReceipt} from '../_checkout.js';
import {PROOF_MAX_BYTES,imageType,savePaymentProof} from '../_payment-proof.js';
import {scheduleSheetsSync} from '../_sheets.js';
export async function onRequestPost(context){
 const {request,env}=context;if(!hasDb(env))return noDb();
 let form;try{form=await request.formData();}catch{return fail('Choose a payment screenshot to upload.',422);}
 const hash=await tokenHash(form.get('checkoutToken'));if(!hash)return fail('Use your private order link before uploading.',422);
 const order=await env.DB.prepare('SELECT * FROM orders WHERE payment_token_hash=?').bind(hash).first();if(!order)return fail('Payment session not found.',404);
 let proof=await env.DB.prepare('SELECT * FROM order_payment_proofs WHERE order_id=?').bind(order.id).first();
 if(proof?.payment_proof_uploaded_at)return json({ok:true,order:await orderReceipt(env,order)});
 if(order.payment_status!=='pending'||order.payment_claimed_at)return fail('This payment has already been reported. Contact the club before adding another receipt.',409);
 const storage=await env.DB.prepare('SELECT * FROM event_proof_storage WHERE id=1').first();
 if(!storage?.ready||!storage.folder_id)return fail('Screenshot uploads are temporarily unavailable. Keep your receipt and return to your private order link shortly.',503);
 const image=form.get('screenshot');if(!image||typeof image.arrayBuffer!=='function'||image.size>PROOF_MAX_BYTES)return fail('Choose a JPG, PNG or WebP screenshot up to 5 MB.',422);
 const bytes=new Uint8Array(await image.arrayBuffer()),mime=imageType(bytes);if(!mime||bytes.length<32||bytes.length>PROOF_MAX_BYTES)return fail('Choose a valid JPG, PNG or WebP screenshot up to 5 MB.',422);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 await env.DB.prepare('INSERT OR IGNORE INTO order_payment_proofs(order_id) VALUES(?)').bind(order.id).run();
 const lease=Date.now()+90000;
 proof=await env.DB.prepare("UPDATE order_payment_proofs SET payment_proof_lease_until=? WHERE order_id=? AND payment_proof_lease_until<? AND payment_proof_uploaded_at IS NULL AND EXISTS(SELECT 1 FROM orders WHERE id=order_id AND payment_status='pending' AND payment_claimed_at IS NULL) RETURNING *").bind(lease,order.id,Date.now()).first();
 if(!proof)return fail('An upload is already in progress or the payment was updated. Refresh your private order link before retrying.',409);
 try{
  const fileId=await savePaymentProof(env,{storage,row:proof,entryId:order.id,bytes,mime,digest,kind:'order',reserve:async id=>{
   await env.DB.prepare('UPDATE order_payment_proofs SET payment_proof_file_id=?,payment_proof_digest=?,payment_proof_mime=?,payment_proof_size=? WHERE order_id=? AND payment_proof_lease_until=?').bind(id,digest,mime,bytes.length,order.id,lease).run();
  }});
  const saved=await env.DB.prepare("UPDATE order_payment_proofs SET payment_proof_file_id=?,payment_proof_uploaded_at=datetime('now'),payment_proof_lease_until=0 WHERE order_id=? AND payment_proof_lease_until=? RETURNING order_id").bind(fileId,order.id,lease).first();
  if(!saved)throw Error('drive_upload_retry');scheduleSheetsSync(context);
  const current=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(order.id).first();return json({ok:true,order:await orderReceipt(env,current)});
 }catch(e){if(e.message==='drive_retry_same_screenshot')return fail('Retry the same screenshot while the previous upload is being recovered.',409);console.error(/^drive_[a-zA-Z_0-9]+$/.test(e.message)?e.message:'order_receipt_upload_failed');return fail('Your screenshot could not be saved. Keep the original and retry the same file. Do not pay again.',503);}
 finally{await env.DB.prepare('UPDATE order_payment_proofs SET payment_proof_lease_until=0 WHERE order_id=? AND payment_proof_lease_until=?').bind(order.id,lease).run();}
}
