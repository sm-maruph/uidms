export const profileAccessRows=records=>records.map(row=>({key:row.Id,systemId:row.SystemId,systemRoleId:row.SystemRoleId||'',username:row.Username||'',systemName:row.SystemName,roleName:row.RoleName||''}));
const reportedKey=row=>row.systemId+':'+(row.systemRoleId||'');
export function reportedAccessUpdate(rows, initialRows) {
 const normalizeRows=entries=>entries.map(row=>({
  systemId:row.systemId,systemRoleId:row.systemRoleId||null,
  username:(row.username||'').trim(),additionalFunction:(row.additionalFunction||'').trim(),
  similarId:(row.similarId||'').trim(),driveName:(row.driveName||'').trim(),
 })).sort((a,b)=>reportedKey(a).localeCompare(reportedKey(b)));
 const next=normalizeRows(rows);
 if(next.some(row=>!row.systemId))throw new Error('Choose a system for each access entry.');
 if(new Set(next.map(reportedKey)).size!==next.length)throw new Error('Each system and role can be listed only once.');
 return JSON.stringify(next)===JSON.stringify(normalizeRows(initialRows))?undefined:next;
}

export function accessInventory(result, catalog, includeReported=false) {
 const access={systemRoles:{},enabledSystems:[],otherAccess:[],specialInfo:{},selfReportedSystems:[]};
 const approved=new Map();
 const approvedSystems=new Set();
 const add=(system,role,description)=>{
  if(!system)return;
  if(role){
   const roles=access.systemRoles[system]||=[];
   if(!roles.includes(role))roles.push(role);
  }else if(!access.enabledSystems.includes(system))access.enabledSystems.push(system);
  if(description)access.specialInfo[system]=[access.specialInfo[system],description].filter(Boolean).join(' · ');
 };
 const describe=({accountName,additionalFunction,similarId,driveName})=>[
  accountName&&`Account / name: ${accountName}`,
  additionalFunction&&`Additional function: ${additionalFunction}`,
  similarId&&`Similar ID: ${similarId}`,driveName&&`Drive: ${driveName}`,
 ].filter(Boolean).join(' · ');
 for(const grant of result.access){
  approvedSystems.add(grant.SystemName);
  const detail={accountName:grant.AccountName||grant.Username,additionalFunction:grant.AdditionalFunction,similarId:grant.SimilarId,driveName:grant.DriveName};
  approved.set(reportedKey({systemId:grant.SystemId,systemRoleId:grant.SystemRoleId}),detail);
  add(grant.SystemName,grant.RoleName,describe(detail));
 }
 if(includeReported)for(const row of result.reportedAccess||[]){
  const system=row.systemName||catalog?.systems.find(item=>item.Id===row.systemId)?.Name;
  const role=row.roleName||catalog?.systemRoles.find(item=>item.Id===row.systemRoleId)?.Name;
  const grant=approved.get(reportedKey(row));
  const detail={accountName:row.username,additionalFunction:row.additionalFunction,similarId:row.similarId,driveName:row.driveName};
  if(grant)for(const key of Object.keys(detail))if(grant[key])delete detail[key];
  const description=describe(detail);
  if(system&&!approvedSystems.has(system)&&!access.selfReportedSystems.includes(system))access.selfReportedSystems.push(system);
  add(system,role,[!grant&&'Self-reported',description].filter(Boolean).join(' · '));
 }
 return access;
}
const normalize=rows=>rows.map(row=>({systemId:row.systemId,systemRoleId:row.systemRoleId||null,username:String(row.username||'').trim()})).sort((a,b)=>`${a.systemId}:${a.systemRoleId||''}`.localeCompare(`${b.systemId}:${b.systemRoleId||''}`));

export function profileUpdatePayload({designationId,version,email,initialEmail,access,initialAccess,canEditAccess,signature,initialSignature}){
 const payload={designationId:designationId||null,version};
 if(email!==undefined){const next=email.trim().toLowerCase();if(next!==String(initialEmail||'').trim().toLowerCase())payload.email=next||null;}
 if(canEditAccess){
  const selected=normalize(access);
  if(selected.some(row=>!row.systemId))throw new Error('Choose a system for each access entry.');
  if(new Set(selected.map(row=>`${row.systemId}:${row.systemRoleId||''}`)).size!==selected.length)throw new Error('Each system and role can be listed only once.');
  if(JSON.stringify(selected)!==JSON.stringify(normalize(initialAccess)))payload.access=selected;
 }
 if(signature&&signature!==initialSignature){
  if(!signature.startsWith('data:image/png;base64,'))throw new Error('Choose a PNG signature image.');
  payload.signatureBase64=signature.slice('data:image/png;base64,'.length);
 }
 return payload;
}
