import {ownerDriveRequest,encodeImage} from './_owner-drive.js';
import {proofDriveClient} from './_proof-drive.js';
export const PROOF_MAX_BYTES=5*1024*1024;
export function imageType(bytes){
 if(bytes.length>3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
 if(bytes.length>8&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n))return 'image/png';
 if(bytes.length>12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'image/webp';return null;
}
/** Shared owner-authorized storage; callers reserve and lock their own record. */
export async function savePaymentProof(env,{storage,row,entryId,bytes,mime,digest,reserve,kind='registration'}){
 let id=row.payment_proof_file_id,file;
 const client=storage.bridge_url?null:await proofDriveClient(env);
 if(!id){
  if(storage.bridge_url)id=(kind==='order'?'order-':'')+crypto.randomUUID();
  else{id=(await client.request('files/generateIds?count=1&space=drive&type=files')).ids?.[0];if(!id||!/^[A-Za-z0-9_-]+$/.test(id))throw Error('drive_id_failed');}
  await reserve(id);
 }else if(row.payment_proof_digest!==digest)throw Error('drive_retry_same_screenshot');
 if(storage.bridge_url){
  const result=await ownerDriveRequest(env,storage.bridge_url,{action:'upload',folderId:storage.folder_id,jobId:id,entryId,mime,digest,image:encodeImage(bytes)});file=result.file;
 }else{
  try{file=await client.request('files/'+id+'?supportsAllDrives=true&fields=id,size,mimeType,appProperties');}catch(e){if(e.message!=='drive_notFound'&&e.message!=='drive_404')throw e;}
  if(!file){
   const boundary='cu-'+crypto.randomUUID(),meta={id,name:(kind==='order'?'Order-':'Entry-')+entryId+'-payment.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[mime]),mimeType:mime,parents:[storage.folder_id],appProperties:{entryId:String(entryId),receiptDigest:digest}};
   const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+boundary+'\r\nContent-Type: '+mime+'\r\n\r\n',bytes,'\r\n--'+boundary+'--\r\n'],{type:'multipart/related; boundary='+boundary});
   file=await client.request('files?uploadType=multipart&supportsAllDrives=true&fields=id,size,mimeType,appProperties','POST',body,true);
  }
 }
 if(!file?.id||!/^[A-Za-z0-9_-]+$/.test(file.id)||(!storage.bridge_url&&file.id!==id)||Number(file.size)!==bytes.length||file.appProperties?.receiptDigest!==digest||file.mimeType!==mime)throw Error('drive_upload_not_verified');
 return file.id;
}
export const proofLink=record=>record?.payment_proof_uploaded_at&&/^[A-Za-z0-9_-]+$/.test(record.payment_proof_file_id||'')?'https://drive.google.com/file/d/'+record.payment_proof_file_id+'/view':'';
