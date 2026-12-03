import {json,isAdmin,requireAdmin} from '../_utils.js';
export async function onRequestGet({request,env}){
 if(!(await isAdmin(request,env)))return requireAdmin(env);
 const totals=await env.DB.prepare(`SELECT COUNT(*) AS orders,COALESCE(SUM(CASE WHEN payment_status='paid' THEN 1 ELSE 0 END),0) AS paidOrders,COALESCE(SUM(CASE WHEN payment_status='paid' AND total IS NULL THEN 1 ELSE 0 END),0) AS unpricedPaidOrders,COALESCE(SUM(CASE WHEN payment_status='paid' THEN total ELSE 0 END),0) AS received,COALESCE(SUM(CASE WHEN payment_status='paid' THEN shipping_fee ELSE 0 END),0) AS shipping,COALESCE(SUM(CASE WHEN payment_status='pending' AND fulfilment_status!='cancelled' THEN 1 ELSE 0 END),0) AS unpaidOrders,COALESCE(SUM(CASE WHEN payment_status='refunded' THEN 1 ELSE 0 END),0) AS refundedOrders FROM orders`).first();
 const methods=(await env.DB.prepare("SELECT payment_method AS method,COUNT(*) AS orders,COALESCE(SUM(total),0) AS received FROM orders WHERE payment_status='paid' GROUP BY payment_method ORDER BY payment_method").all()).results;
 return json({ok:true,currency:'PHP',totals,methods});
}
