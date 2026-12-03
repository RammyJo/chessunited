import {paymentForOrder,BANK_LABELS,REMITTANCE_METHODS} from './_payment-options.js';
import {COURIERS} from './_catalog.js';
export async function tokenHash(token) {
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return null;
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),x=>x.toString(16).padStart(2,'0')).join('');
}
export function orderResult(row) {
 const pickup=row.courier==='pickup',payment=paymentForOrder(row);
 let shipping={};try{shipping=JSON.parse(row.shipping_quote_json||'{}');}catch{}
 return {
  payment,
  orderNo:row.order_no,subtotal:row.subtotal,shippingFee:row.shipping_fee,total:row.total,
  courier:COURIERS[row.courier]?.label||row.courier,lines:JSON.parse(row.items_json),
  fulfilmentMessage:pickup?'Pick up — no shipping fee. The club will arrange the place and time.':`Delivery to ${row.ship_city}, ${row.ship_province} by ${COURIERS[row.courier]?.label||row.courier}.`,
  shippingMessage:shipping.pricingMessage||'',
  paymentStatus:row.payment_status,submitted:!!row.payment_claimed_at,
  fulfilmentStatus:row.fulfilment_status,
  trackingNo:pickup?'':row.tracking_no||'',
  trackingUrl:!pickup&&row.tracking_no?(row.courier==='jt'?'https://www.jtexpress.ph/track-and-trace?waybillNo='+encodeURIComponent(row.tracking_no):row.courier==='lbc'?'https://www.lbcexpress.com/track/':null):null,
  canPay:(row.payment_method==='gcash'||!row.payment_method||BANK_LABELS[row.payment_method]&&!!payment.accountNumber||row.payment_method==='paypal'&&!!payment.payUrl||REMITTANCE_METHODS.includes(row.payment_method)&&!!payment.recipientName)&&row.payment_status==='pending' && row.fulfilment_status!=='cancelled' && !row.payment_claimed_at,
 };
}
