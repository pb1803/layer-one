'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {schedule,replacePages}=require('../src/main/os-lab.cjs');
const {rng,fcfsReference,fifoReference,jobsFor,pagesFor}=require('../evals/run.cjs');

test('deterministic workload generator uses stable fixed seed',()=>{
 assert.deepEqual(jobsFor(8,20261223),jobsFor(8,20261223));
 assert.deepEqual(pagesFor(50,20261223),pagesFor(50,20261223));
 assert.notDeepEqual(pagesFor(50,20261223),pagesFor(50,20261224));
 assert.equal(typeof rng(1)(),'number');
});
test('FCFS results match independent reference across 50 varied workloads',()=>{
 for(let seed=1;seed<=50;seed++){
  const jobs=jobsFor(1+seed%16,20261223+seed);
  const actual=schedule(jobs,'fcfs');
  const baseline=fcfsReference(jobs);
  for(const row of actual.results){
   assert.equal(row.completion,baseline[row.id].completion);
   assert.equal(row.waiting,baseline[row.id].waiting);
  }
 }
});
test('FIFO matches independent queue implementation across 50 workload seeds',()=>{
 for(let seed=1;seed<=50;seed++){
  const pages=pagesFor(1+seed%80,20261223+seed);
  const capacity=1+seed%10;
  assert.equal(replacePages(pages,capacity,'fifo').faults,fifoReference(pages,capacity));
 }
});
test('OPT page-replacement faults never exceed FIFO or LRU for identical bounded workload',()=>{
 for(let seed=1;seed<=35;seed++){
  const pages=pagesFor(20+seed%61,20261223+seed);
  const capacity=1+seed%8;
  const optimal=replacePages(pages,capacity,'optimal').faults;
  const fifo=replacePages(pages,capacity,'fifo').faults;
  const lru=replacePages(pages,capacity,'lru').faults;
  assert.ok(optimal<=fifo,{seed,capacity,optimal,fifo});
  assert.ok(optimal<=lru,{seed,capacity,optimal,lru});
 }
});
test('all schedulers conserve CPU time and have valid turnaround accounting on 35 workloads',()=>{
 for(let seed=1;seed<=35;seed++){
  const jobs=jobsFor(1+seed%16,20261223+seed);
  const total=jobs.reduce((n,x)=>n+x.burst,0);
  for(const algorithm of ['fcfs','sjf','srtf','rr','priority']){
   const result=schedule(jobs,algorithm,2);
   const busy=result.timeline.filter(x=>x.id!=='idle').reduce((n,x)=>n+x.end-x.start,0);
   assert.equal(busy,total,algorithm+' '+seed);
   assert.equal(result.results.length,jobs.length);
   assert.ok(result.results.every(x=>x.waiting>=0&&x.waiting===x.turnaround-x.burst));
  }
 }
});
