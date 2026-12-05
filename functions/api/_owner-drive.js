const enc=new TextEncoder();
export async function ownerDriveRequest(env,url,data,fetcher=fetch){
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url||'')||!env.PAYMENT_PROOF_BRIDGE_SECRET)throw Error('drive_owner_connection_required');
 const payload=JSON.stringify({...data,timestamp:Date.now()});
 const key=await crypto.subtle.importKey('raw',enc.encode(env.PAYMENT_PROOF_BRIDGE_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(payload))),b=>b.toString(16).padStart(2,'0')).join('');
 const response=await fetcher(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload,signature}),signal:AbortSignal.timeout(25000)});
 let result;try{result=await response.json();}catch{throw Error('drive_owner_authorization_required');}
 if(!response.ok||!result.ok)throw Error(/^drive_[a-zA-Z_0-9]+$/.test(result.error||'')?result.error:'drive_owner_upload_failed');return result;
}
export function encodeImage(bytes){let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(raw);}
