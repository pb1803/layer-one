'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {summarize,runExperiment,compare,PROFILES}=require('../src/main/experiments.cjs');
test('summarizes only observed completed requests',()=>{
  const r=summarize([
    {state:'finished',size:1024,durationMs:50,status:200,fromDiskCache:false},
    {state:'finished',size:200,durationMs:150,status:304,fromDiskCache:true},
    {state:'failed',size:0,durationMs:20,status:null}
  ],350);
  assert.deepEqual(r,{elapsedMs:350,requests:3,completed:2,failed:1,transferredBytes:1224,meanRequestMs:100,cacheHits:1});
});
test('delta handles division by zero safely',()=>{
  const a=summarize([],0),b=summarize([],100);
  assert.equal(compare(a,b,'cache').elapsedChangePercent,null);
});
test('throttle profiles have stricter latency and bandwidth',()=>{
  assert.ok(PROFILES.slow3g.latency>PROFILES.fast3g.latency);
  assert.ok(PROFILES.slow3g.downloadThroughput<PROFILES.fast3g.downloadThroughput);
});
test('cache experiment runs two passes and resets emulation',async()=>{
  const actions=[];
  const driver={
    configure:async x=>actions.push(['configure',x]),
    measure:async x=>{actions.push(['measure',x]);return {elapsedMs:100,transferredBytes:300};},
    reset:async()=>actions.push(['reset'])
  };
  const r=await runExperiment({mode:'cache',driver});
  assert.equal(r.mode,'cache');
  assert.equal(actions.filter(x=>x[0]==='measure').length,2);
  assert.equal(actions.at(-1)[0],'reset');
  assert.equal(actions[0][1].cacheDisabled,false);
  assert.equal(actions[2][1].cacheDisabled,false);
});
test('failed experiment always resets driver',async()=>{
  let reset=0;
  await assert.rejects(()=>runExperiment({mode:'throttle',driver:{
    configure:async()=>{},
    measure:async()=>{throw Error('fail');},
    reset:async()=>{reset++;}
  }}),/fail/);
  assert.equal(reset,1);
});

test('throttling comparison disables cache on both runs',async()=>{
  const config=[];
  const driver={
    configure:async x=>config.push(x),
    measure:async()=>({elapsedMs:200,transferredBytes:800}),
    reset:async()=>{}
  };
  await runExperiment({mode:'throttle',profile:'slow3g',driver});
  assert.deepEqual(config.map(c=>c.cacheDisabled),[true,true]);
  assert.deepEqual(config.map(c=>c.profile),['normal','slow3g']);
});
