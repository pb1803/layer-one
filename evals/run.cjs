'use strict';
/**
 * Repeatable evaluations for Layer One's original OS algorithms and SQLite query lab.
 * Deterministic workload, no external sites or private data, no marketing speedup claims.
 * Run: node evals/run.cjs [--out evals/results/latest.json]
 */
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {performance}=require('node:perf_hooks');
const {schedule,replacePages}=require('../src/main/os-lab.cjs');
const {createSqlLab}=require('../src/main/sql-lab.cjs');

const SEED=20261223,REPETITIONS=80;
function rng(seed){let x=seed>>>0;return ()=>{x=(1664525*x+1013904223)>>>0;return x/4294967296;};}
function stats(samples){
 const sorted=samples.slice().sort((a,b)=>a-b);
 if(!sorted.length)throw Error('Empty timing sample');
 const quantile=p=>sorted[Math.min(sorted.length-1,Math.ceil(sorted.length*p)-1)];
 const round=x=>Number(x.toFixed(6));
 return {n:sorted.length,medianMs:round((sorted[(sorted.length-1)>>1]+sorted[sorted.length>>1])/2),p95Ms:round(quantile(.95)),minMs:round(sorted[0]),maxMs:round(sorted.at(-1))};
}
function assert(condition,message){if(!condition)throw Error('Evaluation failed: '+message);}
function jobsFor(size,seed){const next=rng(seed);return Array.from({length:size},()=>({
 arrival:Math.floor(next()*15),burst:1+Math.floor(next()*12),priority:Math.floor(next()*6)
}));}
function pagesFor(length,seed){const next=rng(seed);return Array.from({length},()=>Math.floor(next()*12));}

// Intentionally independent reference implementation for FCFS turnaround/waiting.
function fcfsReference(input){
 const jobs=input.map((job,i)=>({...job,id:'P'+(i+1),i})).sort((a,b)=>a.arrival-b.arrival||a.i-b.i);
 let now=0;const out={};
 for(const job of jobs){now=Math.max(now,job.arrival)+job.burst;out[job.id]={completion:now,waiting:now-job.arrival-job.burst};}
 return out;
}
// Intentionally independent FIFO baseline using an explicit ordered queue.
function fifoReference(sequence,capacity){
 const queue=[],present=new Set();let misses=0;
 for(const page of sequence){
  if(present.has(page))continue;
  misses++;
  if(queue.length===capacity)present.delete(queue.shift());
  queue.push(page);present.add(page);
 }
 return misses;
}
function validateSchedule(result,input,algorithm){
 assert(result.results.length===input.length,'process-count mismatch for '+algorithm);
 const total=input.reduce((sum,p)=>sum+p.burst,0);
 const busy=result.timeline.filter(x=>x.id!=='idle').reduce((sum,x)=>sum+x.end-x.start,0);
 assert(busy===total,'executed CPU burst mismatch for '+algorithm);
 assert(result.timeline.every(x=>x.end>x.start),'invalid timeline segment');
 assert(result.results.every((r,i)=>r.waiting>=0&&r.turnaround===r.completion-r.arrival&&r.waiting===r.turnaround-r.burst),'invalid waiting or turnaround');
 if(algorithm==='fcfs'){
  const expected=fcfsReference(input);
  for(const item of result.results){
   assert(item.completion===expected[item.id].completion&&item.waiting===expected[item.id].waiting,'FCFS disagrees with independent reference');
  }
 }
}
function validatePaging(result,pages,capacity,algorithm){
 assert(result.hits+result.faults===pages.length,'page accounting mismatch');
 assert(result.steps.length===pages.length,'step count mismatch');
 assert(result.steps.every(step=>step.frames.length<=capacity&&new Set(step.frames).size===step.frames.length),'invalid frame state');
 if(algorithm==='fifo')assert(result.faults===fifoReference(pages,capacity),'FIFO disagrees with independent reference');
}
function evaluateAlgorithms(){
 const rows=[];
 for(const size of [4,8,16])for(const algorithm of ['fcfs','sjf','srtf','rr','priority']){
  const input=jobsFor(size,SEED+size*23);
  for(let k=0;k<4;k++)validateSchedule(schedule(input,algorithm,2),input,algorithm);
  const samples=[];
  for(let k=0;k<REPETITIONS;k++){
   const start=performance.now();
   const result=schedule(input,algorithm,2);
   samples.push(performance.now()-start);
   if(k===0)validateSchedule(result,input,algorithm);
  }
  rows.push({family:'CPU scheduling',algorithm,workload:size+' processes',...stats(samples)});
 }
 for(const length of [20,50,80])for(const algorithm of ['fifo','lru','optimal']){
  const pages=pagesFor(length,SEED+length*17),capacity=4;
  for(let k=0;k<4;k++)validatePaging(replacePages(pages,capacity,algorithm),pages,capacity,algorithm);
  const samples=[];
  for(let k=0;k<REPETITIONS;k++){
   const start=performance.now();
   const result=replacePages(pages,capacity,algorithm);
   samples.push(performance.now()-start);
   if(k===0)validatePaging(result,pages,capacity,algorithm);
  }
  rows.push({family:'Page replacement',algorithm,workload:length+' references / 4 frames',...stats(samples)});
 }
 return {workloadSeed:SEED,repetitions:REPETITIONS,rows};
}
async function evaluateSql(){
 const lab=await createSqlLab();
 try{
  const result=lab.execute('SELECT COUNT(*) FROM employees');
  assert(result.rows.length===1&&result.rows[0][0]===12000,'SQL seeded data count mismatch');
  let rejected=false;
  try{lab.execute('DELETE FROM employees');}catch{rejected=true;}
  assert(rejected,'SQL read-only gate failed');
  const comparisons=[];
  for(let trial=0;trial<3;trial++){
   const experiment=lab.benchmark();
   assert(experiment.before.count===experiment.after.count,'SQL baseline mismatch');
   assert(experiment.before.timedSamplesMs.length===8&&experiment.after.timedSamplesMs.length===8,'missing timed samples');
   assert(experiment.after.plan.flat().join(' ').includes('INDEX'),'index not in SQLite indexed plan');
   comparisons.push({trial:trial+1,query:experiment.query,rows:experiment.rows,
    noIndex:{...experiment.before},withIndex:{...experiment.after}});
  }
  return {data:'Synthetic deterministic 12,000 employees / 5 departments; identical datasets for baseline and index.',trials:comparisons.length,timedSamplesPerCondition:8,
   comparisons,baselineMediansMs:stats(comparisons.map(x=>x.noIndex.medianMs)),
   indexedMediansMs:stats(comparisons.map(x=>x.withIndex.medianMs))};
 }finally{lab.close();}
}
function markdownReport(report){
 const table=['| Family | Algorithm | Workload | Samples | Median (ms) | P95 (ms) |',
 '|---|---|---|---:|---:|---:|',...report.algorithms.rows.map(x=>
 '| '+x.family+' | '+x.algorithm+' | '+x.workload+' | '+x.n+' | '+x.medianMs+' | '+x.p95Ms+' |')].join('\n');
 const sqlTable=['| Trial | No index median (ms) | Index median (ms) | Same result? |',
 '|---|---:|---:|---|',...report.sql.comparisons.map(x=>
 '| '+x.trial+' | '+x.noIndex.medianMs+' | '+x.withIndex.medianMs+' | '+(x.noIndex.count===x.withIndex.count?'Yes':'No')+' |')].join('\n');
 return '# Layer One — Controlled Engineering Evaluation\n\n'+
 '**Date:** '+report.timestamp+'  \n**Commit:** '+(report.commit||'local/untracked')+'  \n'+
 '**Node:** '+report.environment.node+'  \n**OS:** '+report.environment.platform+' '+report.environment.arch+' ('+report.environment.release+')  \n'+
 '**CPU:** '+report.environment.cpuModel+' ('+report.environment.logicalCpuCount+' logical cores)  \n**RAM:** '+report.environment.ramGiB+' GiB\n\n'+
 '## Methodology\n\nDeterministic synthetic workloads (seed '+SEED+'), '+REPETITIONS+' repetitions per OS case and a fixed quantum of 2. '+ 
 'All OS algorithms share the same generated workload for a given size. Query benchmarking uses separate SQLite/WASM databases seeded identically with 12,000 rows; each trial contains one warmup plus eight timed samples per condition. Three independent trials are reported. Measurement code is in `evals/run.cjs`.\n\n'+
 '## Functional checks\n\n- FCFS matches an independent sequential reference.\n- FIFO page faults match an independent explicit-queue baseline.\n- For every scheduling algorithm, executed time equals total input burst and waiting-time invariants hold.\n- Page hits/faults add to reference count and frame capacity is respected.\n- SQL SELECT returns 12,000 employee rows in aggregate; DELETE is rejected; index and non-index results agree.\n\n'+
 '## OS algorithms: measured execution time\n\n'+table+'\n\n'+
 '## SQLite index comparison: measured execution time\n\n'+sqlTable+'\n\n'+
 '**SQL query:** `'+report.sql.comparisons[0].query+'`\n\n'+
 '**No-index plan:** `'+report.sql.comparisons[0].noIndex.plan.flat().join(' | ')+'`  \n'+
 '**Indexed plan:** `'+report.sql.comparisons[0].withIndex.plan.flat().join(' | ')+'`\n\n'+
 '## Interpretation and limitations\n\nThese are **synthetic**, local benchmarks, not Chrome/Brave browser-speed benchmarks or a production workload. Sub-millisecond runs are noisy. Runtime depends on CPU, Node V8 JIT, OS scheduling and SQL.js cache state. Each new SQL trial rebuilds the demo databases; a fixed loop order (no index then index) can cause cache/order bias. We do **not** assert universal speedup or compare against a web browser without matched real-world navigation data.\n\n'+
 'Raw timing arrays are in the paired JSON file. Re-run `npm run eval` on another machine before extrapolating.\n';
}
async function main(){
 const arg=process.argv.indexOf('--out');
 const out=arg<0?path.join(__dirname,'results','latest.json'):path.resolve(process.argv[arg+1]||'');
 if(!out)throw Error('Missing --out value');
 const algorithm=evaluateAlgorithms();
 const sql=await evaluateSql();
 const cpu=os.cpus()[0]?.model||'unknown';
 const report={schemaVersion:1,timestamp:new Date().toISOString(),commit:process.env.GITHUB_SHA||null,environment:{
 node:process.version,platform:process.platform,arch:process.arch,release:os.release(),cpuModel:cpu,
 logicalCpuCount:os.cpus().length,ramGiB:Number((os.totalmem()/1024**3).toFixed(2))
 },algorithms:algorithm,sql};
 fs.mkdirSync(path.dirname(out),{recursive:true});
 fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
 const md=out.replace(/\.json$/i,'.md');fs.writeFileSync(md,markdownReport(report));
 console.log('EVALUATION_PASS: 24 OS benchmark cases, FCFS and FIFO independent references, 3 SQL trials, read-only gate');
 console.log('OS benchmark cases:',algorithm.rows.length);
 console.log('SQLite trial median ms (no-index / indexed):',sql.comparisons.map(x=>x.noIndex.medianMs+' / '+x.withIndex.medianMs).join('; '));
 console.log('Results:',out,'and',md);
}
if(require.main===module)main().catch(err=>{console.error('EVALUATION_FAIL:',err.stack||err);process.exitCode=1;});
module.exports={rng,stats,jobsFor,pagesFor,fcfsReference,fifoReference,evaluateAlgorithms,evaluateSql};
