import {requestTypeLabel} from './requestTitle.js';

const ticketSlaLabels={met:'Within target',missed:'Missed target',overdue:'Overdue',waiting:'Waiting'};
export const formatTicketSla=(outcome,hours)=>ticketSlaLabels[outcome]?`${ticketSlaLabels[outcome]} (${hours} h)`:'N/A';

export function formatReportSummary(summary){
 const slaStats=sla=>{
  const measured=sla.met+sla.missed;
  return {...sla,measured,rate:measured?Math.round(sla.met/measured*100):null};
 };
 const rank=rows=>rows.map(({name,total})=>[name,total]).sort(([aLabel,aCount],[bLabel,bCount])=>bCount-aCount||aLabel.localeCompare(bLabel));
 const counts=new Map();
 for(const type of summary.types){
  const label=requestTypeLabel(type.name);
  counts.set(label,(counts.get(label)||0)+type.total);
 }
 return {
  total:summary.Total,openQueries:summary.OpenQueries,completed:summary.Completed,
  approvalCount:summary.ApprovalCount,averageHours:summary.AverageHours,
  completionRate:summary.Total?Math.round(summary.Completed/summary.Total*100):null,
  types:rank([...counts].map(([name,total])=>({name,total}))),
  statuses:rank(summary.statuses),branches:rank(summary.branches),departments:rank(summary.departments),months:summary.months,
  responseSla:slaStats(summary.responseSla),resolutionSla:slaStats(summary.resolutionSla)
 };
}
