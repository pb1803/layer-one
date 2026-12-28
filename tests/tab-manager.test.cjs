'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {IDLE_MS,eligibleForSuspend,summarizeResources}=require('../src/main/tab-manager.cjs');
const fake={id:1,url:'https://example.org',view:{},loading:false,lastActiveAt:1000,experimentRunning:false};
test('never suspend active, audio, downloading or loading tabs',()=>{
 assert.equal(eligibleForSuspend(fake,1,IDLE_MS+4000).ok,false);
 assert.equal(eligibleForSuspend(fake,2,IDLE_MS+4000,{audioPlaying:true}).ok,false);
 assert.equal(eligibleForSuspend(fake,2,IDLE_MS+4000,{hasDownload:true}).ok,false);
 assert.equal(eligibleForSuspend({...fake,loading:true},2,IDLE_MS+4000).ok,false);
 assert.equal(eligibleForSuspend(fake,2,IDLE_MS+4000,{idleMs:IDLE_MS}).ok,true);
});
test('resource summary preserves original URL and marks suspended tabs',()=>{
 const rows=summarizeResources([{...fake,suspended:true},{...fake,id:2,lastActiveAt:120000}],2,130000);
 assert.equal(rows[0].status,'Suspended');assert.equal(rows[0].url,fake.url);
 assert.equal(rows[1].status,'Active');
});
