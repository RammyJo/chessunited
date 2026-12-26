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

  const method=row.payment_method||'gcash';
  const ref=clean(body.paymentReference??body.gcashRef,100);
  if(method==='gcash'&&!isGcashRef(ref.replace(/[\s-]/g,'')))return fail('The GCash reference must contain 13 digits.',422);
  const sender=clean(body.senderDetails,180);
  if(REMITTANCE_METHODS.includes(method)&&sender.length<5)return fail('Enter the sender’s full name and sending country from the remittance receipt.',422);
  if(method==='western-union'&&!/^[0-9]{10}$/.test(ref.replace(/[\s-]/g,'')))return fail('Western Union uses a 10-digit MTCN. Enter the tracking number from your receipt.',422);
  if(method!=='gcash'&&!/^[A-Za-z0-9][A-Za-z0-9 /._-]{5,79}$/.test(ref))return fail('Enter the transfer reference or PayPal transaction ID from your payment receipt (6–80 characters).',422);
  // A buyer claim never changes trusted payment_status. Repeated claims keep
  // the original timestamp/reference and never reset packing or staff decisions.
  try{await env.DB.prepare("UPDATE orders SET payment_review_note='',payment_claimed_at=datetime('now'),gcash_ref=?,payment_reference=?,payment_sender_details=?,fulfilment_status=CASE WHEN fulfilment_status='awaiting_payment' THEN 'new' ELSE fulfilment_status END WHERE id=? AND payment_claimed_at IS NULL AND payment_status='pending'").bind(method==='gcash'?ref.replace(/[\s-]/g,''):'',ref,sender,row.id).run();}catch(e){if(String(e).includes('duplicate_payment_reference'))return fail('This transaction reference has already been reported. Contact the club before paying again.',409);throw e;}
  scheduleSheetsSync(context);
 }else if(body.action!=='resume')return fail('Unknown payment action.',422);
 const current=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(row.id).first();
 return json({ok:true,order:await orderReceipt(env,current)});
}
