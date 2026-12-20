'use strict';
const {performance}=require('node:perf_hooks');
function finiteDuration(value){
  return typeof value==='number' && Number.isFinite(value) && value>=0 && value<600000 ? Math.round(value) : null;
}
function phaseNumber(a,b){
  if(typeof a!=='number'||typeof b!=='number'||b<=a)return null;
  return finiteDuration(b-a);
}
function extractTiming(sample){
  if(!sample||typeof sample!=='object')return {};
  const nav=sample.navigation||{};
  return {
    dnsMs:phaseNumber(nav.domainLookupStart,nav.domainLookupEnd),
    tcpMs:phaseNumber(nav.connectStart,nav.connectEnd),
    tlsMs:phaseNumber(nav.secureConnectionStart,nav.connectEnd),
    ttfbMs:finiteDuration(nav.responseStart>0?nav.responseStart:null),
    domContentLoadedMs:finiteDuration(nav.domContentLoadedEventEnd>0?nav.domContentLoadedEventEnd:null),
    pageLoadMs:finiteDuration(nav.loadEventEnd>0?nav.loadEventEnd:null),
    firstContentfulPaintMs:finiteDuration(sample.fcp>0?sample.fcp:null)
  };
}
function createNavigationTimer(now=()=>performance.now()){
  let startedAt=null;
  let lastUrl='';
  let latest={phase:'idle',elapsedMs:null,host:'',dnsMs:null,tcpMs:null,tlsMs:null,ttfbMs:null,domContentLoadedMs:null,pageLoadMs:null,firstContentfulPaintMs:null};
  function begin(url){
    const value=String(url||'');
    if(startedAt!==null && latest.phase==='loading' && lastUrl===value)return;
    startedAt=now();lastUrl=value;
    let host='';
    try{host=new URL(value).hostname;}catch{}
    latest={phase:'loading',elapsedMs:0,host,dnsMs:null,tcpMs:null,tlsMs:null,ttfbMs:null,domContentLoadedMs:null,pageLoadMs:null,firstContentfulPaintMs:null};
  }
  function loaded(){
    if(startedAt===null)return;
    latest={...latest,phase:'loaded',elapsedMs:finiteDuration(now()-startedAt)};
  }
  function fail(){
    if(startedAt===null)return;
    latest={...latest,phase:'failed',elapsedMs:finiteDuration(now()-startedAt)};
  }
  function enrich(sample){
    if(startedAt===null)return;
    latest={...latest,...extractTiming(sample)};
  }
  return {begin,loaded,fail,enrich,
    snapshot:()=>({...latest,elapsedMs:latest.phase==='loading'&&startedAt!==null?finiteDuration(now()-startedAt):latest.elapsedMs}),
    get url(){return lastUrl;}
  };
}
const PAGE_PERFORMANCE_SCRIPT=`(() => {
  const navigation=performance.getEntriesByType('navigation')[0];
  const nav=navigation?{
    domainLookupStart:navigation.domainLookupStart,domainLookupEnd:navigation.domainLookupEnd,
    connectStart:navigation.connectStart,connectEnd:navigation.connectEnd,
    secureConnectionStart:navigation.secureConnectionStart,responseStart:navigation.responseStart,
    domContentLoadedEventEnd:navigation.domContentLoadedEventEnd,loadEventEnd:navigation.loadEventEnd
  }:null;
  const paint=performance.getEntriesByType('paint').find(x=>x.name==='first-contentful-paint');
  return {navigation:nav,fcp:paint?.startTime??null};
})()`;
module.exports={finiteDuration,extractTiming,createNavigationTimer,PAGE_PERFORMANCE_SCRIPT};
