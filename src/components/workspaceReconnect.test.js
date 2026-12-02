import test from 'node:test';
import assert from 'node:assert/strict';
import {initialWorkspaceConnection,beginWorkspaceRetry,workspaceConnectionFailed,isExtendedOutage} from './workspaceReconnect.js';

test('workspace reconnect waits 15 seconds and collapses overlapping retry triggers into one attempt',()=>{
 const opening=initialWorkspaceConnection();
 const waiting=workspaceConnectionFailed(opening,new Error('Network unavailable'),1000);
 assert.equal(waiting.nextAttempt,16000);
 const retry=beginWorkspaceRetry(waiting,16000);
 assert.equal(retry.attempt,2);
 assert.equal(retry.lastAttempt,16000);
 assert.equal(retry.nextAttempt,null);
 assert.equal(beginWorkspaceRetry(retry,16000),retry);
});

test('outages escalate after five attempts or two minutes, and retries respect server backoff',()=>{
 const waiting=workspaceConnectionFailed(initialWorkspaceConnection(),{status:429,retryAfterSeconds:45},1000);
 assert.equal(waiting.nextAttempt,46000);
 assert.equal(isExtendedOutage(waiting,120999),false);
 assert.equal(isExtendedOutage(waiting,121000),true);
 assert.equal(isExtendedOutage({...waiting,attempt:5},2000),true);
 assert.equal(workspaceConnectionFailed(waiting,{status:403},2000).nextAttempt,null);
});
