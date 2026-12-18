'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {schedule,replacePages}=require('../src/main/os-lab.cjs');
const {sanitizeMetrics}=require('../src/main/os-metrics.cjs');
test('FCFS accounts for idle intervals and arrival time',()=>{
  const r=schedule([{arrival:2,burst:3},{arrival:3,burst:2}],'fcfs');
  assert.deepEqual(r.timeline,[{id:'idle',start:0,end:2},{id:'P1',start:2,end:5},{id:'P2',start:5,end:7}]);
  assert.equal(r.results[1].waiting,2);
});
test('SJF favors shorter ready jobs after current finishes',()=>{
  const r=schedule([{arrival:0,burst:4},{arrival:1,burst:9},{arrival:1,burst:2}],'sjf');
  assert.deepEqual(r.timeline.map(t=>t.id),['P1','P3','P2']);
});
test('SRTF preempts longer remaining process',()=>{
  const r=schedule([{arrival:0,burst:6},{arrival:2,burst:1}],'srtf');
  assert.deepEqual(r.timeline.map(t=>t.id),['P1','P2','P1']);
  assert.equal(r.results[1].waiting,0);
});
test('Round Robin enqueues newly arrived processes before requeueing',()=>{
  const r=schedule([{arrival:0,burst:5},{arrival:1,burst:2}],'rr',2);
  assert.deepEqual(r.timeline.map(t=>t.id),['P1','P2','P1']);
  assert.equal(r.results[0].completion,7);
});
test('Priority is non-preemptive and lower number means higher priority',()=>{
  const r=schedule([{arrival:0,burst:3,priority:4},{arrival:0,burst:1,priority:1}],'priority');
  assert.equal(r.timeline[0].id,'P2');
});
test('Reject invalid workloads and unsafe capacities',()=>{
  assert.throws(()=>schedule([{arrival:-1,burst:2}]));
  assert.throws(()=>schedule([{arrival:0,burst:2}],'rr',0));
  assert.throws(()=>replacePages([1,2],0));
});
test('FIFO, LRU and optimal produce known page faults',()=>{
  const seq=[7,0,1,2,0,3,0,4,2,3,0,3,2];
  assert.equal(replacePages(seq,3,'fifo').faults,10);
  assert.equal(replacePages(seq,3,'lru').faults,9);
  assert.equal(replacePages(seq,3,'optimal').faults,7);
});
test('page hit snapshots retain immutable values',()=>{
  const r=replacePages([1,2,1,3],2,'lru');
  assert.deepEqual(r.steps[0].frames,[1]);
  assert.equal(r.steps[2].hit,true);
  assert.equal(r.steps[3].evicted,2);
});
test('process metrics sanitized and KB converted to bytes',()=>{
  assert.deepEqual(sanitizeMetrics([{pid:2,type:'Browser',cpu:{percentCPUUsage:2.345},memory:{workingSetSize:512}}]),
    [{pid:2,type:'Browser',serviceName:null,cpuPercent:2.35,memoryBytes:524288}]);
});
