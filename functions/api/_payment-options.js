import {isEmail} from './_utils.js';
export const BANK_LABELS={rangay:'Rang-Ay Bank',producers:'Producers Bank'};
export const REMITTANCE_METHODS=['western-union','palawan','cebuana'];
export const PAYMENT_LABELS={rangay:'Rang-Ay Bank · preferred local option',producers:'Producers Bank',gcash:'GCash',paypal:'PayPal','western-union':'Western Union',palawan:'Palawan Express',cebuana:'Cebuana Lhuillier'};
export const defaultPaymentConfig=()=>({rangay:{enabled:false,accountName:'',accountNumber:''},producers:{enabled:false,accountName:'',accountNumber:''},paypal:{enabled:false,businessName:'',email:'',link:'',businessConfirmed:false},remittance:{enabled:false,recipientName:'',phone:'',email:'',address:''}});
export function paypalBase(value){try{const u=new URL(value);if(u.protocol!=='https:'||u.hostname!=='paypal.me'||u.username||u.password||u.port||u.search||u.hash||!/^\/[A-Za-z0-9]{3,60}\/?$/.test(u.pathname))return '';return 'https://paypal.me/'+u.pathname.split('/')[1];}catch{return '';}}
export function validatePaymentConfig(raw){
 const config=defaultPaymentConfig(),text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
 for(const id of Object.keys(BANK_LABELS)){const b=raw?.[id]||{};config[id]={enabled:b.enabled===true,accountName:text(b.accountName,120),accountNumber:text(b.accountNumber,40).replace(/[\s-]/g,'')};if(config[id].enabled&&(!/^[0-9]{6,20}$/.test(config[id].accountNumber)||config[id].accountName.length<3))return {error:'To enable '+BANK_LABELS[id]+', enter the real receiving account name and bank account number.'};}
 const p=raw?.paypal||{},r=raw?.remittance||{};
 config.paypal={enabled:p.enabled===true,businessName:text(p.businessName,120),email:text(p.email,160).toLowerCase(),link:p.link?paypalBase(p.link):'',businessConfirmed:p.businessConfirmed===true};
 if(p.link&&!config.paypal.link)return {error:'Use an HTTPS PayPal.Me profile link without an amount, query or fragment, or leave it blank for payment by email.'};
 if(config.paypal.email&&!isEmail(config.paypal.email))return {error:'Enter a valid receiving PayPal email address.'};
 if(config.paypal.enabled&&(config.paypal.businessName.length<3||(!isEmail(config.paypal.email)&&(!config.paypal.link||!config.paypal.businessConfirmed))))return {error:'To enable PayPal, provide the receiving name and email. A PayPal.Me checkout link instead requires confirmation of the business account.'};
 config.remittance={enabled:r.enabled===true,recipientName:text(r.recipientName,120),phone:text(r.phone,30),email:text(r.email,160).toLowerCase(),address:text(r.address,600)};
 if(config.remittance.enabled&&(config.remittance.recipientName.length<3||!/^\+?[0-9 ]{10,20}$/.test(config.remittance.phone)||!isEmail(config.remittance.email)||config.remittance.address.length<15))return {error:'To enable remittances, provide the recipient name, phone, email and full receiving address.'};
 return {config};
}
export async function paymentConfig(env){const row=await env.DB.prepare('SELECT config_json FROM payment_settings WHERE id=1').first();if(!row)return defaultPaymentConfig();try{return validatePaymentConfig(JSON.parse(row.config_json)).config||defaultPaymentConfig();}catch{return defaultPaymentConfig();}}
export function availablePayments(config){const ids=[...(config.rangay?.enabled?['rangay']:[]),'gcash',...(config.producers?.enabled?['producers']:[]),...(config.paypal?.enabled?['paypal']:[]),...(config.remittance?.enabled?REMITTANCE_METHODS:[])];return ids.map(id=>({id,label:PAYMENT_LABELS[id]}));}
export function publicPaymentInfo(config){const info={};for(const id of Object.keys(BANK_LABELS))if(config[id]?.enabled)info[id]={accountName:config[id].accountName,accountNumber:config[id].accountNumber};if(config.paypal?.enabled)info.paypal={name:config.paypal.businessName,email:config.paypal.email};if(config.remittance?.enabled)info.remittance={...config.remittance};return info;}
export function paymentSnapshot(method,config){return BANK_LABELS[method]?{bank:BANK_LABELS[method],accountName:config[method].accountName,accountNumber:config[method].accountNumber}:method==='paypal'?{businessName:config.paypal.businessName,email:config.paypal.email,link:config.paypal.link}:REMITTANCE_METHODS.includes(method)?{recipientName:config.remittance.recipientName,phone:config.remittance.phone,email:config.remittance.email,address:config.remittance.address}:{};}
export function paymentForOrder(row){
 const method=row.payment_method||'gcash';let s={};try{s=JSON.parse(row.payment_details_json||'{}')||{};}catch{}
 const payment={method,label:PAYMENT_LABELS[method]||'Payment',currency:'PHP',reference:row.payment_reference||row.gcash_ref||'',senderDetails:row.payment_sender_details||''};
 if(BANK_LABELS[method]&&/^[0-9]{6,20}$/.test(s.accountNumber||'')&&s.accountName)Object.assign(payment,{bank:BANK_LABELS[method],accountName:s.accountName,accountNumber:s.accountNumber});
 if(method==='paypal'){if(isEmail(s.email||''))Object.assign(payment,{businessName:s.businessName,email:s.email,payUrl:'https://www.paypal.com/'});else if(paypalBase(s.link)&&Number.isFinite(row.total)&&row.total>0)Object.assign(payment,{businessName:s.businessName,payUrl:paypalBase(s.link)+'/'+row.total.toFixed(2)+'PHP'});}
 if(REMITTANCE_METHODS.includes(method)&&s.recipientName&&s.phone&&s.address)Object.assign(payment,{recipientName:s.recipientName,phone:s.phone,email:s.email,address:s.address});
 return payment;
}
