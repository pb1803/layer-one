'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {analyzeDependencies}=require('../src/main/dependency-graph.cjs');
const sample=[
 {id:'doc',url:'https://example.org/',type:'Document',durationMs:90,startedAt:1},
 {id:'js',url:'https://example.org/app.js',type:'Script',durationMs:110,startedAt:2,initiatorUrl:'https://example.org/'},
 {id:'api',url:'https://api.example.org/data',type:'Fetch',durationMs:220,startedAt:3,initiatorUrl:'https://example.org/app.js'},
 {id:'img',url:'https://example.org/image.png',type:'Image',durationMs:35,startedAt:3,initiatorUrl:'https://example.org/'}
];
test('reconstructs evidence-backed request initiator chain',()=>{
 const result=analyzeDependencies(sample);
 assert.equal(result.nodes.length,4);
 assert.equal(result.edgeCount,3);
 assert.deepEqual(result.likelyChain.map(x=>x.id),['doc','js','api']);
 assert.equal(result.chainDurationMs,420);
 assert.equal(result.slowest[0].durationMs,220);
});
test('missing initiators degrade gracefully and cap analysis size',()=>{
 const many=Array.from({length:400},(_,i)=>({id:String(i),url:'https://example.org/'+i,durationMs:3,startedAt:i}));
 const r=analyzeDependencies(many);assert.equal(r.nodes.length,250);assert.equal(r.edgeCount,0);assert.equal(r.rootCount,250);
});
test('cyclic and self initiator records cannot hang analysis',()=>{
 const s=[{id:'x',url:'https://a.org/x',durationMs:4,startedAt:3,initiatorUrl:'https://a.org/y'},
 {id:'y',url:'https://a.org/y',durationMs:5,startedAt:4,initiatorUrl:'https://a.org/x'}];
 const r=analyzeDependencies(s);assert.ok(r.chainDurationMs<=9);
});
