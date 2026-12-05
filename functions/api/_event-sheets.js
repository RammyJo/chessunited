import {EVENT_TAB,EVENT_HEADERS,eventCells} from './_event-registration.js';
const path=r=>'/values/'+encodeURIComponent(r),equal=(a,b)=>JSON.stringify(a.map(String))===JSON.stringify(b.map(String));
export async function runEventSheetWork(env,client,deadline){
 let processed=0;
 try{
 let meta=await client.request('?fields=sheets.properties'),sheet=meta.sheets?.find(s=>s.properties.title===EVENT_TAB)?.properties;
 if(!sheet){await client.request(':batchUpdate','POST',{requests:[{addSheet:{properties:{title:EVENT_TAB,gridProperties:{rowCount:1000,columnCount:EVENT_HEADERS.length,frozenRowCount:1}}}}]});meta=await client.request('?fields=sheets.properties');sheet=meta.sheets.find(s=>s.properties.title===EVENT_TAB)?.properties;}
 if(!sheet)throw Error('event_sheet_missing');
 const headers=(await client.request(path(`'${EVENT_TAB}'!1:1`))).values?.[0]||[];
 if(!headers.length){const existing=(await client.request(path(`'${EVENT_TAB}'!A2:Q`))).values||[];if(existing.some(r=>r.some(v=>String(v)!=='')))throw Error('event_sheet_header_conflict');await client.request(path(`'${EVENT_TAB}'!A1`)+'?valueInputOption=RAW','PUT',{values:[EVENT_HEADERS]});}
 else if(equal(headers,EVENT_HEADERS.slice(0,-1))){
  if(sheet.gridProperties.columnCount<EVENT_HEADERS.length)await client.request(':batchUpdate','POST',{requests:[{appendDimension:{sheetId:sheet.sheetId,dimension:'COLUMNS',length:EVENT_HEADERS.length-sheet.gridProperties.columnCount}}]});
  const old=(await client.request(path(`'${EVENT_TAB}'!Q1:Q${sheet.gridProperties.rowCount}`))).values||[];
  if(old.some(r=>r.some(v=>String(v)!=='')))throw Error('event_sheet_proof_column_conflict');
  await client.request(path(`'${EVENT_TAB}'!Q1`)+'?valueInputOption=RAW','PUT',{values:[[EVENT_HEADERS.at(-1)]]});
 }else if(!equal(headers,EVENT_HEADERS))throw Error('event_sheet_header_conflict');
 if(!equal((await client.request(path(`'${EVENT_TAB}'!1:1`))).values?.[0]||[],EVENT_HEADERS))throw Error('event_sheet_header_not_verified');
 const jobs=(await env.DB.prepare('SELECT * FROM event_registrations WHERE pending=1 ORDER BY attempts,id LIMIT 5').all()).results||[];
 for(const r of jobs){if(Date.now()>deadline-1500)break;
 try{const row=r.id+1,range=`'${EVENT_TAB}'!A${row}:Q${row}`;
 if(sheet.gridProperties.rowCount<row){await client.request(':batchUpdate','POST',{requests:[{appendDimension:{sheetId:sheet.sheetId,dimension:'ROWS',length:row-sheet.gridProperties.rowCount+100}}]});sheet.gridProperties.rowCount=row+100;}
 const old=(await client.request(path(range))).values?.[0]||[];if(old.some(v=>String(v)!=='')&&String(old[0])!==String(r.id))throw Error('event_sheet_row_conflict');
 const values=eventCells(r);await client.request(path(range)+'?valueInputOption=RAW','PUT',{values:[values]});
 const readback=(await client.request(path(range))).values?.[0]||[];const padded=Array.from({length:values.length},(_,i)=>readback[i]??'');
 if(!equal(padded,values))throw Error('event_sheet_write_not_verified');
 await env.DB.prepare("UPDATE event_registrations SET pending=0,attempts=0,last_error=NULL,synced_at=datetime('now') WHERE id=? AND revision=?").bind(r.id,r.revision).run();processed++;
 }catch(e){await env.DB.prepare('UPDATE event_registrations SET attempts=attempts+1,last_error=? WHERE id=?').bind(/^event_sheet_/.test(e.message)?e.message:'event_sheet_sync_failed',r.id).run();throw e;}}
 return{processed};
 }catch(e){return{processed,issue:/^event_sheet_/.test(e.message)?e.message:'event_sheet_sync_failed'};}
}
