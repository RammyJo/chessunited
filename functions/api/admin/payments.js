import {json,fail,readJson,isAdmin,requireAdmin} from '../_utils.js';
import {paymentConfig,validatePaymentConfig} from '../_payment-options.js';
export async function onRequestGet({request,env}){if(!(await isAdmin(request,env)))return requireAdmin(env);return json({ok:true,config:await paymentConfig(env)});}
export async function onRequestPost({request,env}){
 if(!(await isAdmin(request,env)))return requireAdmin(env);
 const body=await readJson(request);if(!body)return fail('Send the payment settings as JSON.');const {config,error}=validatePaymentConfig(body);if(error)return fail(error,422);
 await env.DB.prepare("INSERT INTO payment_settings(id,config_json) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET config_json=excluded.config_json,updated_at=datetime('now')").bind(JSON.stringify(config)).run();
 return json({ok:true,config});
}
