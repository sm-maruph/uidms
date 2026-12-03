import {libraryLabel,supportsAdditionalFunction} from './requestCatalog.js';
import {supportsSimilarId} from './similarIdSystems.js';

export function systemRequestFields(system,{includeLibrary=true,includePrinter=true}={}){
 const fields=[];
 if(supportsAdditionalFunction(system))fields.push({id:'additionalFunction',name:'Additional Function',required:false,maxLength:500});
 if(includeLibrary&&libraryLabel(system))fields.push({id:'library',name:libraryLabel(system),required:true,maxLength:500});
 if(system==='CITRIX_R')fields.push({id:'mentionId',name:'Mention ID',required:true,maxLength:500});
 if(includePrinter&&system==='ICBS')fields.push({id:'sessionPrinter',name:'Session Printer',required:true,maxLength:150});
 if(supportsSimilarId(system))fields.push({id:'similarId',name:'Similar ID',required:true,maxLength:500});
 return fields;
}

export function losDepartmentFields(department){
 return [
  {id:'unit',name:'Unit',departments:['Corporate Banking']},
  {id:'reference',name:'Reference',departments:['Corporate Banking','Credit Admin','Islamic Banking']},
 ].filter(field=>!department||field.departments.includes(department));
}

export function requestFieldSetting(field,configuration){
 return {...field,enabled:true,...configuration?.builtIns?.[field.id]};
}
