import test from 'node:test';
import assert from 'node:assert/strict';
import {formatReportSummary} from './reportMetrics.js';

test('report cards and chart use totals for the entire filtered result',()=>{
 const result=formatReportSummary({Total:24,OpenQueries:2,Completed:6,ApprovalCount:12,AverageHours:3,
  types:[{name:'Email creation',total:8},{name:'ID reset / unlock',total:10},{name:'Unlock / Reset',total:6}],
  statuses:[{name:'Completed',total:6}],branches:[],departments:[],months:[],
  responseSla:{hours:4,met:12,missed:4,overdue:2,waiting:1,averageHours:2},
  resolutionSla:{hours:48,met:3,missed:3,overdue:7,waiting:1,averageHours:30}});
 assert.deepEqual(result,{total:24,openQueries:2,completed:6,approvalCount:12,averageHours:3,completionRate:25,
  types:[['Unlock / Reset',16],['Email creation',8]],statuses:[['Completed',6]],branches:[],departments:[],months:[],
  responseSla:{hours:4,met:12,missed:4,overdue:2,waiting:1,averageHours:2,measured:16,rate:75},
  resolutionSla:{hours:48,met:3,missed:3,overdue:7,waiting:1,averageHours:30,measured:6,rate:50}});
});

test('empty report summary leaves rates and averages unavailable',()=>{
 const result=formatReportSummary({Total:0,OpenQueries:0,Completed:0,ApprovalCount:0,AverageHours:null,types:[],
  statuses:[],branches:[],departments:[],months:[],
  responseSla:{hours:4,met:0,missed:0,overdue:0,waiting:0,averageHours:null},
  resolutionSla:{hours:48,met:0,missed:0,overdue:0,waiting:0,averageHours:null}});
 assert.equal(result.completionRate,null);
 assert.equal(result.averageHours,null);
 assert.deepEqual(result.types,[]);
 assert.equal(result.responseSla.rate,null);
 assert.equal(result.resolutionSla.rate,null);
});
