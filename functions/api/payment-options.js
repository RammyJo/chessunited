import {json} from './_utils.js';
import {paymentConfig,availablePayments,publicPaymentInfo} from './_payment-options.js';
export async function onRequestGet({env}){const config=await paymentConfig(env);return json({ok:true,currency:'PHP',methods:availablePayments(config),receiving:publicPaymentInfo(config)});}
