'use strict';
const IDLE_MS=120000;
function eligibleForSuspend(tab,activeId,now=Date.now(),options={}){
 if(!tab||tab.id===activeId)return {ok:false,reason:'Active tab cannot be suspended'};
 if(!tab.view||!tab.url||!/^https?:\/\//.test(tab.url))return {ok:false,reason:'No active website view'};
 if(tab.loading||tab.experimentRunning)return {ok:false,reason:'Loading or experiment in progress'};
 if(options.hasDownload)return {ok:false,reason:'A download is in progress'};
 if(options.audioPlaying)return {ok:false,reason:'Audio is playing'};
 if(now-(tab.lastActiveAt||now)<(options.idleMs||IDLE_MS))return {ok:false,reason:'Not idle long enough'};
 return {ok:true,reason:'Eligible'};
}
function summarizeResources(tabs,activeId,now=Date.now(),idleMs=IDLE_MS){
 const result=[];
 for(const tab of tabs){
  const elapsed=Math.max(0,now-(tab.lastActiveAt||now));
  const status=tab.suspended?'Suspended':tab.id===activeId?'Active':elapsed>=idleMs?'Inactive':'Background';
  result.push({id:tab.id,title:tab.title,url:tab.url,suspended:Boolean(tab.suspended),
   idleSeconds:Math.floor(elapsed/1000),status,eligible:eligibleForSuspend(tab,activeId,now,{idleMs}).ok});
 }
 return result;
}
module.exports={IDLE_MS,eligibleForSuspend,summarizeResources};
