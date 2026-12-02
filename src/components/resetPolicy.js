export const isResetRequestType=type=>type==='ID reset / unlock';
export const adResetForOthers='Unlock / Reset for Others (AD)';
export const managesResetEmployee=(manager,employee)=>Boolean(employee&&employee.active!==false&&employee.employeeId!==manager?.employeeId&&
 (manager?.managedScopes||[]).some(scope=>
  scope.Role==='Branch manager'&&scope.ScopeId===employee.branchId||
  scope.Role==='Department head'&&scope.ScopeId===employee.departmentId));
export const requiresBusinessJustification=type=>!isResetRequestType(type)&&type!=='e-GP / A-Challan ID';
export const resetApprovalFlow=()=>['Requester','CITO'];
