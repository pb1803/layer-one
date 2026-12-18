'use strict';

const PROFILES = Object.freeze({
  normal: Object.freeze({ name:'Unthrottled', latency:0, downloadThroughput:-1, uploadThroughput:-1, offline:false }),
  fast3g: Object.freeze({ name:'Fast 3G', latency:150, downloadThroughput:1.6*1024*1024/8, uploadThroughput:750*1024/8, offline:false }),
  slow3g: Object.freeze({ name:'Slow 3G', latency:400, downloadThroughput:400*1024/8, uploadThroughput:400*1024/8, offline:false })
});
function summarize(events, elapsedMs) {
  const completed = events.filter(x=>x.state==='finished');
  const failures = events.filter(x=>x.state==='failed' || (x.status!==null && x.status>=400)).length;
  return {
    elapsedMs:Math.max(0,Math.round(elapsedMs)),
    requests:events.length,
    completed:completed.length,
    failed:failures,
    transferredBytes:completed.reduce((sum,x)=>sum+Math.max(0,Number(x.size)||0),0),
    meanRequestMs:completed.length?Math.round(completed.reduce((sum,x)=>sum+(Number(x.durationMs)||0),0)/completed.length):null,
    cacheHits:completed.filter(x=>x.fromDiskCache || x.fromServiceWorker).length
  };
}
function compare(first,second,mode){
  return {
    mode,first,second,
    elapsedDeltaMs:second.elapsedMs-first.elapsedMs,
    transferredDeltaBytes:second.transferredBytes-first.transferredBytes,
    elapsedChangePercent:first.elapsedMs>0?Math.round((second.elapsedMs-first.elapsedMs)/first.elapsedMs*100):null,
    transferredChangePercent:first.transferredBytes>0?Math.round((second.transferredBytes-first.transferredBytes)/first.transferredBytes*100):null
  };
}
const DEFAULT_TIMEOUT_MS=45000;
function onceLoaded(wc, initiate, timeoutMs=DEFAULT_TIMEOUT_MS){
  return new Promise((resolve,reject)=>{
    let ended=false;
    const finish=(err)=>{
      if(ended)return;
      ended=true;
      clearTimeout(timer);
      wc.removeListener('did-stop-loading',done);
      wc.removeListener('destroyed',destroyed);
      err?reject(err):resolve();
    };
    const done=()=>finish();
    const destroyed=()=>finish(new Error('Tab closed during experiment'));
    const timer=setTimeout(()=>finish(new Error('Page load exceeded '+timeoutMs+' ms')),timeoutMs);
    wc.once('did-stop-loading',done);
    wc.once('destroyed',destroyed);
    try {
      const result=initiate();
      if(result && typeof result.catch==='function') result.catch(err=>finish(err));
    }catch(err){finish(err);}
  });
}
async function runExperiment({ mode, profile='fast3g', driver, onProgress=()=>{}, timeoutMs=DEFAULT_TIMEOUT_MS }){
  if(!['cache','throttle'].includes(mode))throw Error('Unknown experiment mode');
  if(mode==='throttle' && !['fast3g','slow3g'].includes(profile))throw Error('Invalid throttle profile');
  if(!driver || typeof driver.configure!=='function' || typeof driver.measure!=='function' || typeof driver.reset!=='function')throw Error('Invalid experiment driver');
  let first,second, primaryError=null;
  try{
    onProgress('Preparing baseline');
    await driver.configure({cacheDisabled:mode==='throttle',profile:'normal'});
    first=await driver.measure({ignoreCache:mode==='cache',timeoutMs});
    onProgress(mode==='cache'?'Measuring with cache enabled':'Measuring under '+PROFILES[profile].name);
    await driver.configure({cacheDisabled:mode==='throttle',profile:mode==='cache'?'normal':profile});
    second=await driver.measure({ignoreCache:false,timeoutMs});
    return {...compare(first,second,mode),profile:mode==='throttle'?profile:null};
  }catch(error){
    primaryError=error;
    throw error;
  }finally{
    try{await driver.reset();}catch(error){if(!primaryError)throw error;}
    onProgress('idle');
  }
}
module.exports={ PROFILES, summarize, compare, onceLoaded, runExperiment };
