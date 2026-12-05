import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createHash,createHmac} from 'node:crypto';
import {ownerDriveRequest} from '../functions/api/_owner-drive.js';
const secret='local-test-key-only',folderId='1VBS1E4o-NjLNJYGMLTIdeGdzqb9U5irO',image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=','base64');
function setup(){let restricted=true,created=0;const files=[];
 const folder={getSharingAccess:()=>restricted?'private':'anyone',createFile:blob=>{created++;const file={id:'fixture-drive-file-'+created,blob,getId(){return this.id},getSize:()=>blob.bytes.length,getMimeType:()=>blob.type,getBlob:()=>({getBytes:()=>Array.from(blob.bytes)}),setDescription(){},setTrashed(){this.trashed=true;return this;}};files.push(file);return file;},getFilesByName:name=>{const found=files.filter(f=>f.blob.name===name&&!f.trashed);return {hasNext:()=>found.length>0,next:()=>found.shift()};}};
 const context=vm.createContext({Utilities:{computeHmacSha256Signature:(text,key)=>Array.from(createHmac('sha256',key).update(text).digest()),computeDigest:(_,bytes)=>Array.from(createHash('sha256').update(Buffer.from(bytes)).digest()),DigestAlgorithm:{SHA_256:'SHA_256'},base64Decode:s=>Array.from(Buffer.from(s,'base64')),newBlob:(bytes,type,name)=>({bytes:Buffer.from(bytes),type,name})},DriveApp:{Access:{PRIVATE:'private'},getFolderById:id=>{assert.equal(id,folderId);return folder;}},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({text,setMimeType(){return this;}})}});
 vm.runInContext(readFileSync('integrations/google-drive-owner-uploader.gs','utf8').replace('REPLACE_WITH_PRIVATE_UPLOAD_KEY',secret),context);
 const invoke=data=>{const payload=JSON.stringify({...data,timestamp:Date.now(),folderId});const signature=createHmac('sha256',secret).update(payload).digest('hex');return JSON.parse(context.doPost({postData:{contents:JSON.stringify({payload,signature})}}).text);};
 return {invoke,context,files,created:()=>created,makePublic:()=>restricted=false};
}
test('owner uploader authenticates, saves exact bytes once, checks storage and refuses public folders',()=>{
 const s=setup();const d={action:'upload',jobId:'local-fixture-job-id',entryId:10,mime:'image/png',image:image.toString('base64'),digest:createHash('sha256').update(image).digest('hex')};
 assert.equal(JSON.parse(s.context.doPost({postData:{contents:JSON.stringify({payload:'{}',signature:'0'.repeat(64)})}}).text).ok,false);assert.equal(s.created(),0);
 const first=s.invoke(d),retry=s.invoke(d);assert.equal(first.ok,true);assert.deepEqual(first.file,retry.file);assert.equal(s.created(),1);assert.deepEqual(s.files[0].blob.bytes,image);
 const checked=s.invoke({action:'check'});assert.equal(checked.writeVerified,true);assert(s.files.at(-1).trashed);
 s.makePublic();assert.equal(s.invoke(d).error,'drive_folder_must_be_restricted');
});
test('website signs the owner request and rejects unapproved URLs and failed authorization',async()=>{
 const env={PAYMENT_PROOF_BRIDGE_SECRET:secret},url='https://script.google.com/macros/s/local-fixture/exec';
 const response=await ownerDriveRequest(env,url,{action:'check',folderId},async(target,init)=>{assert.equal(target,url);const b=JSON.parse(init.body);assert.equal(b.signature,createHmac('sha256',secret).update(b.payload).digest('hex'));return new Response(JSON.stringify({ok:true,restricted:true}));});assert.equal(response.restricted,true);
 await assert.rejects(()=>ownerDriveRequest(env,'https://example.com',{action:'check'}),/connection_required/);
 await assert.rejects(()=>ownerDriveRequest(env,url,{action:'check'},async()=>new Response('<html>sign in</html>')),/authorization_required/);
});
