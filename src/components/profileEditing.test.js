import test from 'node:test';
import assert from 'node:assert/strict';
import {accessInventory,profileAccessRows,profileUpdatePayload,reportedAccessUpdate} from './profileEditing.js';

const records=[{Id:'grant-a',SystemId:'system-a',SystemRoleId:'role-a',Username:'employee.id',SystemName:'ICBS',RoleName:'Inquiry'},
 {Id:'grant-b',SystemId:'system-b',SystemRoleId:null,Username:null,SystemName:'Email',RoleName:null}];
const initialAccess=profileAccessRows(records);

test('inventory displays completed grant details and labels standalone self-reported services',()=>{
 const grant={...records[0],AdditionalFunction:'Reporting'};
 const reportedAccess=[
  {systemId:grant.SystemId,systemRoleId:grant.SystemRoleId,systemName:'ICBS',roleName:'Inquiry',additionalFunction:'Old function',similarId:'Account 3'},
  {systemId:'drive',systemName:'N Drive',driveName:'Operations'},
 ];
 const result={access:[grant],reportedAccess};
 const inventory=accessInventory(result,null,true);
 assert.deepEqual(inventory.systemRoles.ICBS,['Inquiry']);
 assert.match(inventory.specialInfo.ICBS,/Reporting.*Account 3/);
 assert.doesNotMatch(inventory.specialInfo.ICBS,/Old function/);
 assert.match(inventory.specialInfo['N Drive'],/Operations/);
 assert.deepEqual(inventory.selfReportedSystems,['N Drive']);
 assert.deepEqual(accessInventory(result,null).enabledSystems,[]);
});

test('only material changes produce a reported access update',()=>{
 const original=[{systemId:'drive',driveName:'Operations'},{systemId:'email',username:'person@example.com'}];
 assert.equal(reportedAccessUpdate([...original].reverse(),original),undefined);
 assert.equal(reportedAccessUpdate([{...original[0],driveName:' Finance '},original[1]],original)[0].driveName,'Finance');
 assert.deepEqual(reportedAccessUpdate([],original),[]);
});
const options=()=>({designationId:'designation-id',version:'0000000000000001',access:initialAccess,initialAccess,canEditAccess:true,signature:'',initialSignature:''});

test('profile edit preserves access usernames and excludes unchanged access even after reordering',()=>{
 assert.equal(initialAccess[0].username,'employee.id');
 const payload=profileUpdatePayload({...options(),access:[...initialAccess].reverse()});
 assert.deepEqual(payload,{designationId:'designation-id',version:'0000000000000001'});
});
test('changed current access includes only typed assignment fields and supports removing every assignment',()=>{
 const updated=profileUpdatePayload({...options(),access:[{...initialAccess[0],systemRoleId:'role-b',role:'Super Admin',userId:'someone-else'}]});
 assert.deepEqual(updated.access,[{systemId:'system-a',systemRoleId:'role-b',username:'employee.id'}]);
 assert.deepEqual(profileUpdatePayload({...options(),access:[]}).access,[]);
 assert.equal(profileUpdatePayload({...options(),designationId:''}).designationId,null);
});
test('access cannot be sent from the read-only editor and duplicate/incomplete entries are rejected',()=>{
 assert.equal(profileUpdatePayload({...options(),canEditAccess:false,access:[]}).access,undefined);
 assert.throws(()=>profileUpdatePayload({...options(),access:[initialAccess[0],initialAccess[0]]}),/only once/);
 assert.throws(()=>profileUpdatePayload({...options(),access:[{systemId:''}]}),/Choose a system/);
});
test('signature payload accepts a changed PNG and does not resend unchanged images',()=>{
 const image='data:image/png;base64,aGVsbG8=';
 assert.equal(profileUpdatePayload({...options(),signature:image}).signatureBase64,'aGVsbG8=');
 assert.equal(profileUpdatePayload({...options(),signature:image,initialSignature:image}).signatureBase64,undefined);
 assert.throws(()=>profileUpdatePayload({...options(),signature:'data:image/jpeg;base64,aGVsbG8='}),/PNG/);
});
test('profile email is normalized and only changed values are submitted',()=>{
 assert.equal(profileUpdatePayload({...options(),email:' Employee@COMBANKBD.COM ',initialEmail:''}).email,'employee@combankbd.com');
 assert.equal(profileUpdatePayload({...options(),email:'Employee@combankbd.com',initialEmail:'employee@combankbd.com'}).email,undefined);
 assert.equal(profileUpdatePayload({...options(),email:'',initialEmail:'employee@combankbd.com'}).email,null);
 assert.equal(profileUpdatePayload(options()).email,undefined);
});
