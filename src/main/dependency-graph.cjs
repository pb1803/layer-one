'use strict';
// Request dependency graph reconstructed from CDP initiators.
// Edges represent observed parser/script initiator evidence, not guaranteed causality.
function host(url){try{return new URL(url).hostname;}catch{return 'unknown';}}
function normalized(url){try{const value=new URL(url);value.search='';value.hash='';return value.toString();}catch{return url;}}
function analyzeDependencies(requests,limit=250){
 const input=Array.isArray(requests)?requests.slice(0,limit):[];
 const ordered=input.filter(x=>x&&typeof x.id==='string'&&x.url&&x.url.startsWith('http'));
 const ids=new Map(ordered.map(x=>[x.id,x]));
 const byUrl=new Map();
 for(const request of ordered){
  const key=normalized(request.url);
  if(!byUrl.has(key))byUrl.set(key,[]);
  byUrl.get(key).push(request);
 }
 const edges=[],nodeCosts={};
 for(const request of ordered){
  nodeCosts[request.id]=Math.max(0,Number(request.durationMs)||0);
  let parent=null,confidence='unknown';
  // When available, direct CDP requestId is stronger than URL matching.
  if(typeof request.initiatorRequestId==='string'&&ids.has(request.initiatorRequestId)&&request.initiatorRequestId!==request.id){
   parent=request.initiatorRequestId;confidence='high';
  }else if(typeof request.initiatorUrl==='string'){
   const candidates=byUrl.get(normalized(request.initiatorUrl))||[];
   // Only consider earlier requests and prefer closest available initiator.
   const preceding=candidates.filter(p=>p.id!==request.id&&p.startedAt<=request.startedAt).sort((a,b)=>b.startedAt-a.startedAt);
   if(preceding.length){parent=preceding[0].id;confidence='inferred';}
  }
  if(parent)edges.push({from:parent,to:request.id,confidence});
 }
 // Time-order the observed edges to prevent unintentional cycles from reused IDs.
 const adjusted=edges.filter(e=>ids.get(e.from).startedAt<=ids.get(e.to).startedAt);
 const children=new Map(ordered.map(x=>[x.id,[]]));
 const parentOf=new Map();
 for(const edge of adjusted){
  if(parentOf.has(edge.to))continue;
  if(edge.from===edge.to)continue;
  parentOf.set(edge.to,edge.from);children.get(edge.from).push(edge.to);
 }
 const memo=new Map();
 function chain(id,seen=new Set()){
  if(memo.has(id))return memo.get(id);
  if(seen.has(id))return {cost:nodeCosts[id]||0,path:[id]};
  seen.add(id);
  const parent=parentOf.get(id);
  const prev=parent?chain(parent,seen):{cost:0,path:[]};
  seen.delete(id);
  const next={cost:prev.cost+(nodeCosts[id]||0),path:[...prev.path,id]};
  memo.set(id,next);return next;
 }
 const scored=ordered.map(item=>({...item,impact:chain(item.id)})).sort((a,b)=>b.impact.cost-a.impact.cost);
 const slowest=ordered.filter(x=>Number.isFinite(x.durationMs)).sort((a,b)=>b.durationMs-a.durationMs).slice(0,5);
 const roots=ordered.filter(x=>!parentOf.has(x.id));
 return {nodes:ordered.map(x=>({id:x.id,host:host(x.url),url:x.url,type:x.type,status:x.status,durationMs:x.durationMs,depth:chain(x.id).path.length-1})),
  edges:adjusted,rootCount:roots.length,edgeCount:adjusted.length,
  likelyChain:scored[0]?scored[0].impact.path.map(id=>{const item=ids.get(id);return {id,host:host(item.url),type:item.type,durationMs:item.durationMs};}):[],
  chainDurationMs:scored[0]?Math.round(scored[0].impact.cost):0,
  slowest:slowest.map(x=>({host:host(x.url),type:x.type,durationMs:x.durationMs,url:x.url})),
  note:'Longest accumulated request duration along an observed/inferred initiator chain. Overlapping requests and CPU rendering are not modeled; this is a diagnostic hypothesis, NOT a proven render critical path.'};
}
module.exports={analyzeDependencies};
