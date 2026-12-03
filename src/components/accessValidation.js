import { requestRoles,libraryLabel } from './requestCatalog.js';
import { supportsSimilarId } from './similarIdSystems.js';
import {losDepartmentFields,requestFieldSetting,systemRequestFields} from './selfRequestFields.js';

export function validateTransferAccess(value,catalog) {
  let selectedCount=0;
  for (const key of ['currentAccess','currentOtherAccess','currentTestSystems','newAccess','newOtherAccess','newTestSystems','additionalTestSystems']) {
    const selected=value[key]||{};
    const flags=value[`${key}Systems`]||{};
    for (const system of new Set([...Object.keys(selected),...Object.keys(flags)])) {
      const roles=selected[system]||[];
      if (!(flags[system]??Boolean(roles.length))) continue;
      selectedCount++;
      const record=catalog?.systems?.find(row=>row.Name===system);
      if(catalog?.systems&&!record)return `${system} is no longer available. Reopen the form and select an active system.`;
      const available=record?catalog.systemRoles.filter(role=>role.SystemId===record.Id).map(role=>role.Name):requestRoles[system]||[];
      const missing=record?.selfRequestConfig?.fields.find(field=>field.required&&!value[`${key}Extra`]?.[system]?.configuredValues?.[field.id]?.trim());
      if(missing)return `Enter ${missing.name} for ${system}.`;
      if (available.length && !roles.some(role=>available.includes(role))) return `Select a role for ${system}.`;
      const config=record?.selfRequestConfig;
      const extra=value[`${key}Extra`]?.[system];
      if(system==='LOS'){
        const selectedDepartment=value[`${key}Departments`]?.LOS;
        const department=requestFieldSetting({id:'department',name:'Department',required:true},config);
        if(department.enabled&&department.required&&!selectedDepartment)return `Select ${department.name} for LOS.`;
        if(department.enabled&&selectedDepartment&&!roles.some(role=>role.startsWith(selectedDepartment)))return 'Select the matching role for LOS.';
        if(department.enabled&&selectedDepartment){
          const absent=losDepartmentFields(selectedDepartment).map(field=>requestFieldSetting({...field,required:true},config)).find(field=>field.enabled&&field.required&&!extra?.[field.id]?.trim());
          if(absent)return `Enter ${absent.name} for LOS.`;
        }
      }
      const fields=systemRequestFields(system,{includeLibrary:!key.startsWith('current'),includePrinter:Boolean(catalog)&&key.startsWith('new')});
      for(const field of fields.map(field=>requestFieldSetting(field,config))){
        const fieldValue=field.id==='similarId'?value.similarIds?.[system]:extra?.[field.id];
        if(field.enabled&&field.required&&!fieldValue?.trim())return `Enter ${field.name} for ${system}.`;
      }
    }
  }
  return selectedCount ? '' : 'Select at least one system to continue.';
}

export function validateBatchAccess(value) {
  if (!value.people?.length || value.people.some(person=>!(person.systems||[]).some(entry=>entry.system?.trim()))) return 'Select at least one system for each user to continue.';
  for (const person of value.people||[]) for (const entry of person.systems||[]) {
    if (!entry.system) continue;
    const roles=requestRoles[entry.system]||[];
    if (roles.length && !roles.includes(entry.role)) return `Select a role for ${entry.system}.`;
    if (supportsSimilarId(entry.system) && !entry.similarId?.trim()) return `Enter a similar ID for ${entry.system}.`;
    if(libraryLabel(entry.system)&&!entry.library?.trim())return `Enter the ${libraryLabel(entry.system).toLowerCase()} for ${entry.system}.`;
  }
  return '';
}
