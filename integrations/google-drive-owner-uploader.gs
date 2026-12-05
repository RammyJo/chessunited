// Deploy as a Web app: Execute as Me; access Anyone. Keep this secret private.
// The website authenticates every request; screenshots stay in a Restricted folder.
const UPLOAD_SECRET = 'REPLACE_WITH_PRIVATE_UPLOAD_KEY';
const FOLDER_ID = '1VBS1E4o-NjLNJYGMLTIdeGdzqb9U5irO';
function reply(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function hex(bytes) { return bytes.map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join(''); }
function doGet() { return reply({ok:false,error:'Authenticated website requests only.'}); }
function doPost(event) {
 let lock;
 try {
  const envelope = JSON.parse(event.postData.contents);
  if (typeof envelope.payload !== 'string' || typeof envelope.signature !== 'string' || envelope.signature.length !== 64) throw Error('drive_unauthorized');
  const expected = hex(Utilities.computeHmacSha256Signature(envelope.payload, UPLOAD_SECRET));
  let diff=0; for(let i=0;i<64;i++)diff |= expected.charCodeAt(i)^envelope.signature.charCodeAt(i);
  if(diff)throw Error('drive_unauthorized');
  const data=JSON.parse(envelope.payload);
  if(!Number.isFinite(data.timestamp)||Math.abs(Date.now()-data.timestamp)>300000||data.folderId!==FOLDER_ID)throw Error('drive_unauthorized');
  const folder=DriveApp.getFolderById(FOLDER_ID);
  if(folder.getSharingAccess()!==DriveApp.Access.PRIVATE)throw Error('drive_folder_must_be_restricted');
  lock=LockService.getScriptLock();if(!lock.tryLock(15000))throw Error('drive_upload_busy');
  if(data.action==='check'){
   const bytes=Utilities.base64Decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=');
   folder.createFile(Utilities.newBlob(bytes,'image/png','Temporary upload connection check.png')).setTrashed(true);
   return reply({ok:true,folderId:FOLDER_ID,restricted:true,writeVerified:true});
  }
  if(data.action!=='upload'||!Number.isSafeInteger(data.entryId)||data.entryId<1||!/^[a-zA-Z0-9_-]{12,100}$/.test(data.jobId)||!/^[a-f0-9]{64}$/.test(data.digest)||typeof data.image!=='string'||data.image.length>7000000)throw Error('drive_invalid_upload');
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[data.mime];if(!ext)throw Error('drive_invalid_image');
  const bytes=Utilities.base64Decode(data.image),octet=i=>(bytes[i]+256)%256;
  const valid=data.mime==='image/jpeg'?octet(0)===255&&octet(1)===216&&octet(2)===255:data.mime==='image/png'?[137,80,78,71,13,10,26,10].every((v,i)=>octet(i)===v):[82,73,70,70].every((v,i)=>octet(i)===v)&&[87,69,66,80].every((v,i)=>octet(i+8)===v);
  if(bytes.length<32||bytes.length>5*1024*1024||!valid||hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes))!==data.digest)throw Error('drive_invalid_image');
  const name='Entry-'+data.entryId+'-'+data.jobId+'.'+ext,existing=folder.getFilesByName(name);
  let file=existing.hasNext()?existing.next():null;
  if(file){if(file.getSize()!==bytes.length||hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,file.getBlob().getBytes()))!==data.digest)throw Error('drive_file_conflict');}
  else {file=folder.createFile(Utilities.newBlob(bytes,data.mime,name));file.setDescription('Chess United payment screenshot for Entry #'+data.entryId+'. Uploaded by the website; payment awaits officer verification.');}
  return reply({ok:true,file:{id:file.getId(),size:file.getSize(),mimeType:file.getMimeType(),appProperties:{entryId:String(data.entryId),receiptDigest:data.digest}}});
 }catch(error){return reply({ok:false,error:/^drive_[a-zA-Z_0-9]+$/.test(error.message)?error.message:'drive_upload_failed'});}
 finally{if(lock)lock.releaseLock();}
}
