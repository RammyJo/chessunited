const VERSION=3;
const columns={
 'Dec 12 Registrations':[13],
 'Orders':[16,19],
 'Memberships':[14],
 'Tournament Entries':[11,13],
};
const letter=n=>String.fromCharCode(65+n);
function rules(sheetId,index){
 const cell=`LOWER(TRIM(TO_TEXT(${letter(index)}2)))`;
 return [
  {values:['paid','verified','confirmed','payment confirmed'],background:{red:.8,green:.94,blue:.84},foreground:{red:.06,green:.31,blue:.14}},
  {values:['awaiting payment','refunded'],background:{red:.9,green:.9,blue:.9},foreground:{red:.2,green:.2,blue:.2}},
  {values:['pending verification','payment reported — awaiting verification'],background:{red:1,green:.95,blue:.7},foreground:{red:.4,green:.28,blue:.01}},
  {values:['awaiting verification','not paid','pending','not confirmed','not yet confirmed','unconfirmed','needs attention'],background:{red:1,green:.83,blue:.83},foreground:{red:.55,green:.04,blue:.04}},
 ].map(t=>({ranges:[{sheetId,startRowIndex:1,startColumnIndex:index,endColumnIndex:index+1}],booleanRule:{condition:{type:'CUSTOM_FORMULA',values:[{userEnteredValue:`=AND(N("cu-payment-status-v1")=0,OR(${t.values.map(v=>`${cell}="${v}"`).join(',')}))`}]},format:{backgroundColor:t.background,textFormat:{foregroundColor:t.foreground,bold:true}}}}));
}
const owned=r=>r.booleanRule?.condition?.values?.[0]?.userEnteredValue?.includes('cu-payment-status-v1');
/** Uses the existing server-side Sheets client; credentials never leave Pages. */
export async function ensurePaymentColors(env,client){
 try{return await applyPaymentColors(env,client);}catch(e){await env.DB.prepare("UPDATE sheets_payment_format SET result_json=json_set(COALESCE(result_json,'{}'),'$.error',?) WHERE id=1").bind(/^[a-z_0-9]+$/.test(e.message)?e.message:"format_internal_error").run();throw e;}
}
async function applyPaymentColors(env,client){
 const state=await env.DB.prepare('SELECT version FROM sheets_payment_format WHERE id=1').first();
 if(state?.version>=VERSION)return;
 const meta=await client.request('?fields=sheets(properties,conditionalFormats)');
 const requests=[],expected=[];
 for(const sheet of meta.sheets||[]){const p=sheet.properties,indices=columns[p.title];if(!indices)continue;
  // Remove only rules installed by this feature. Keep all other formatting.
  for(let i=(sheet.conditionalFormats||[]).length-1;i>=0;i--)if(owned(sheet.conditionalFormats[i]))requests.push({deleteConditionalFormatRule:{sheetId:p.sheetId,index:i}});
  for(const index of indices)for(const rule of rules(p.sheetId,index)){requests.push({addConditionalFormatRule:{index:0,rule}});expected.push({title:p.title,rule});}
 }
 if(!expected.some(e=>e.title==='Dec 12 Registrations'))throw Error('payment_format_event_tab_missing');
 await client.request(':batchUpdate','POST',{requests});
 const verified=await client.request('?fields=sheets(properties,conditionalFormats)');
 const ranges=['A1:A100','J1:J100','N1:N100','P1:P100'].map(r=>encodeURIComponent("'Dec 12 Registrations'!"+r));
 const snapshot=await client.request('/values:batchGet?'+ranges.map(r=>'ranges='+r).join('&'));
 const blocks=snapshot.valueRanges||[];
 const statusSnapshot=(blocks[0]?.values||[]).slice(1).map((v,i)=>({row:i+2,id:v[0],amount:blocks[1]?.values?.[i+1]?.[0]??'',status:blocks[2]?.values?.[i+1]?.[0]??'',category:blocks[3]?.values?.[i+1]?.[0]??''})).filter(r=>r.id);
 await env.DB.prepare("UPDATE sheets_payment_format SET result_json=? WHERE id=1").bind(JSON.stringify({statusSnapshot,actual:verified.sheets?.map(s=>({title:s.properties.title,rules:s.conditionalFormats?.filter(owned)})).filter(s=>s.rules?.length)})).run();
 for(const item of expected){const sheet=verified.sheets?.find(s=>s.properties.title===item.title);
  if(!sheet?.conditionalFormats?.some(r=>r.ranges?.length===1&&['sheetId','startRowIndex','startColumnIndex','endColumnIndex'].every(k=>r.ranges[0][k]===item.rule.ranges[0][k])&&r.booleanRule?.condition?.values?.[0]?.userEnteredValue===item.rule.booleanRule.condition.values[0].userEnteredValue&&Math.abs((r.booleanRule?.format?.backgroundColor?.green??-1)-item.rule.booleanRule.format.backgroundColor.green)<.004))throw Error('payment_format_not_verified');
 }
 // Verify the colors Google actually computes for the payment cells.
 const rendered=await client.request('?ranges='+encodeURIComponent("'Dec 12 Registrations'!N2:N100")+'&includeGridData=true&fields=sheets(data(startRow,rowData(values(formattedValue,effectiveFormat(backgroundColor)))))');
 const cellColors=(rendered.sheets||[]).flatMap(sheet=>(sheet.data||[]).flatMap(grid=>(grid.rowData||[]).map((row,i)=>({row:(grid.startRow||0)+i+1,value:row.values?.[0]?.formattedValue||'',color:row.values?.[0]?.effectiveFormat?.backgroundColor||{}})))).filter(c=>c.value);
 for(const cell of cellColors){const c=cell.color;if(cell.value.toLowerCase()==='paid'&&!(c.green>c.red&&c.green>c.blue))throw Error('payment_green_not_verified');}
 await env.DB.prepare("UPDATE sheets_payment_format SET version=?,verified_at=datetime('now'),result_json=? WHERE id=1").bind(VERSION,JSON.stringify({tabs:[...new Set(expected.map(e=>e.title))],rules:expected.length,verified:true,statusSnapshot,cellColors})).run();
}
