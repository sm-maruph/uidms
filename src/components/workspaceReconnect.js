export const reconnectDelayMs=15000;
export const initialWorkspaceConnection=()=>({phase:'opening',attempt:1,lastAttempt:Date.now(),firstFailure:null,nextAttempt:null,error:''});
export const beginWorkspaceRetry=(state,now=Date.now())=>state.phase==='waiting'
 ?{...state,phase:'retrying',attempt:state.attempt+1,lastAttempt:now,nextAttempt:null}:state;
export const workspaceConnectionFailed=(state,error,now=Date.now())=>{
 const retryable=!error.status||error.status>=500||[408,429].includes(error.status);
 const delay=Math.max(reconnectDelayMs,(error.retryAfterSeconds||0)*1000);
 return {...state,phase:'waiting',firstFailure:state.firstFailure??now,nextAttempt:retryable?now+delay:null,error:error.message};
};
export const isExtendedOutage=(state,now)=>state.firstFailure!==null&&(state.attempt>=5||now-state.firstFailure>=120000);
