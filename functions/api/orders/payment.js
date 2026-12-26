import {json,fail,readJson,hasDb,noDb,clean,isGcashRef} from '../_utils.js';
import {tokenHash,orderReceipt} from '../_checkout.js';
import {REMITTANCE_METHODS} from '../_payment-options.js';
import {scheduleSheetsSync} from '../_sheets.js';
export async function onRequestPost(context) {
 const {request,env}=context;if(!hasDb(env))return noDb();const body=await readJson(request);
 const hash=await tokenHash(body?.checkoutToken);if(!hash)return fail('Payment session not found.',404);
 const row=await env.DB.prepare('SELECT * FROM orders WHERE payment_token_hash=?').bind(hash).first();
 if(!row)return fail('Payment session not found.',404);
 if(body.action==='submit'){
  if(row.payment_claimed_at||row.payment_status!=='pending')return json({ok:true,order:await orderReceipt(env,row)});
  const proof=await env.DB.prepare('SELECT payment_proof_uploaded_at FROM order_payment_proofs WHERE order_id=?').bind(row.id).first();
  if(!proof?.payment_proof_uploaded_at)return fail('Upload your successful payment screenshot before confirming your payment.',422);
  const method=row.payment_method||'gcash';
  const ref=clean(body.paymentReference??body.gcashRef,100);
  if(method==='gcash'&&ref&&!isGcashRef(ref.replace(/[\s-]/g,'')))return fail('The optional GCash reference must contain 13 digits.',422);
  const sender=clean(body.senderDetails,180);
  if(REMITTANCE_METHODS.includes(method)&&sender.length<5)return fail('Enter the sender’s full name and sending country from the remittance receipt.',422);
  if(method==='western-union'&&!/^[0-9]{10}$/.test(ref.replace(/[\s-]/g,'')))return fail('Western Union uses a 10-digit MTCN. Enter the tracking number from your receipt.',422);
  if(method!=='gcash'&&!/^[A-Za-z0-9][A-Za-z0-9 /._-]{5,79}$/.test(ref))return fail('Enter the transfer reference or PayPal transaction ID from your payment receipt (6–80 characters).',422);
  // A buyer claim never changes trusted payment_status. Repeated claims keep
  // the original timestamp/reference and never reset packing or staff decisions.
  await env.DB.prepare("UPDATE orders SET payment_claimed_at=datetime('now'),gcash_ref=?,payment_reference=?,payment_sender_details=?,fulfilment_status=CASE WHEN fulfilment_status='awaiting_payment' THEN 'new' ELSE fulfilment_status END WHERE id=? AND payment_claimed_at IS NULL AND payment_status='pending'").bind(method==='gcash'?ref.replace(/[\s-]/g,''):'',ref,sender,row.id).run();
  scheduleSheetsSync(context);
 }else if(body.action!=='resume')return fail('Unknown payment action.',422);
 const current=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(row.id).first();
 return json({ok:true,order:await orderReceipt(env,current)});
}
