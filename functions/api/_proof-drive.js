import {ownerDriveRequest} from './_owner-drive.js';
import {sheetsConfig} from './_sheets.js';
const enc=new TextEncoder(),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
export async function proofDriveClient(env,fetcher=fetch){
 const config=sheetsConfig(env);if(!config.configured)throw Error('drive_not_configured');
 const now=Math.floor(Date.now()/1000),key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(config.account.private_key.replace(/-----[^-]+-----|\s/g,'')),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const payload=b64(enc.encode(JSON.stringify({alg:'RS256',typ:'JWT'})))+'.'+b64(enc.encode(JSON.stringify({iss:config.account.client_email,scope:'https://www.googleapis.com/auth/drive',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600})));
 const signature=b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,enc.encode(payload)));
 const auth=await fetcher('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:payload+'.'+signature}),signal:AbortSignal.timeout(10000)});
 const body=await auth.json();if(!auth.ok||!body.access_token)throw Error('drive_auth_failed');
 const request=async(path,method='GET',data,upload=false)=>{const response=await fetcher('https://www.googleapis.com/'+(upload?'upload/drive/v3/':'drive/v3/')+path,{method,headers:{Authorization:'Bearer '+body.access_token,...(data instanceof Blob?{'Content-Type':data.type}:data?{'Content-Type':'application/json'}:{})},...(data?{body:data instanceof Blob?data:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(20000)});
  if(response.status===204)return {};const result=await response.json();if(!response.ok){const reason=result.error?.errors?.[0]?.reason;throw Error('drive_'+(typeof reason==='string'&&/^[a-zA-Z_]+$/.test(reason)?reason:response.status));}return result;};
 return {request,sheetId:config.sheetId,accountEmail:config.account.client_email};
}
export async function checkProofDrive(env){
 const state=await env.DB.prepare('SELECT * FROM event_proof_storage WHERE id=1').first();if(!state?.check_requested)return;
 try{
  if(state.bridge_url){const result=await ownerDriveRequest(env,state.bridge_url,{action:'check',folderId:state.folder_id});if(result.folderId!==state.folder_id||!result.restricted)throw Error('drive_folder_must_be_restricted');await env.DB.prepare("UPDATE event_proof_storage SET ready=1,check_requested=0,checked_at=datetime('now'),last_error=NULL,diagnostic_json=? WHERE id=1").bind(JSON.stringify({ownerAuthorized:true,restricted:true,writeVerified:!!result.writeVerified})).run();return;}
  const client=await proofDriveClient(env),about=await client.request('about?fields=storageQuota');
  let folder=state.folder_id;
  if(!folder){const sheet=await client.request('files/'+client.sheetId+'?supportsAllDrives=true&fields=driveId,parents');if(sheet.driveId&&sheet.parents?.[0])folder=sheet.parents[0];}
  if(!folder){await env.DB.prepare("UPDATE event_proof_storage SET ready=0,check_requested=0,checked_at=datetime('now'),last_error='drive_folder_required',diagnostic_json=? WHERE id=1").bind(JSON.stringify({storageQuota:about.storageQuota,serviceAccount:client.accountEmail})).run();return;}
  const meta=await client.request('files/'+encodeURIComponent(folder)+'?supportsAllDrives=true&fields=id,mimeType,driveId,capabilities(canAddChildren)');
  if(meta.mimeType!=='application/vnd.google-apps.folder'||!meta.capabilities?.canAddChildren)throw Error('drive_folder_not_writable');
  const access=await client.request('files/'+encodeURIComponent(folder)+'/permissions?supportsAllDrives=true&fields=permissions(type),nextPageToken');
  const restricted=!access.nextPageToken&&!(access.permissions||[]).some(p=>p.type==='anyone'||p.type==='domain');
  await env.DB.prepare('UPDATE event_proof_storage SET diagnostic_json=? WHERE id=1').bind(JSON.stringify({driveId:meta.driveId||null,restricted,serviceAccount:client.accountEmail,storageQuota:about.storageQuota})).run();
  if(!meta.driveId&&Number(about.storageQuota?.limit||0)===0){
   const boundary='cu-check-'+crypto.randomUUID(),image=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
   const probe=new Blob(['--'+boundary+'\r\nContent-Type: application/json\r\n\r\n'+JSON.stringify({name:'Chess United upload connection check (temporary).png',parents:[folder]})+'\r\n--'+boundary+'\r\nContent-Type: image/png\r\n\r\n',image,'\r\n--'+boundary+'--\r\n'],{type:'multipart/related; boundary='+boundary});
   const file=await client.request('files?uploadType=multipart&supportsAllDrives=true&fields=id','POST',probe,true);
   await client.request('files/'+file.id+'?supportsAllDrives=true','DELETE');
  }
  if(!restricted)throw Error('drive_folder_must_be_restricted');
  await env.DB.prepare("UPDATE event_proof_storage SET folder_id=?,ready=1,check_requested=0,checked_at=datetime('now'),last_error=NULL,diagnostic_json=? WHERE id=1").bind(folder,JSON.stringify({driveId:meta.driveId||null,serviceAccount:client.accountEmail})).run();
 }catch(e){await env.DB.prepare("UPDATE event_proof_storage SET ready=0,check_requested=0,checked_at=datetime('now'),last_error=? WHERE id=1").bind(/^drive_[a-zA-Z_0-9]+$/.test(e.message)?e.message:'drive_check_failed').run();}
}
