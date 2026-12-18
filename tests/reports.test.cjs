'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {validateReport,reportMarkdown}=require('../src/main/reports.cjs');
test('invalid reports rejected',()=>{assert.throws(()=>validateReport({title:'Bad',kind:'unknown',notes:'',data:{}}));});
test('report exports strip URL secrets',()=>{const report=validateReport({kind:'network',title:'Cache',notes:'Report',data:{url:'https://user:pass@example.com/a?token=SECRET',first:{elapsedMs:10},second:{elapsedMs:9}}});const md=reportMarkdown(report);assert.match(md,/example.com\/a/);assert.doesNotMatch(md,/SECRET|user:pass/);});

test('network snapshots redact URL secrets before persisting',()=>{
 const report=validateReport({kind:'network',title:'Privacy',notes:'',data:{url:'https://example.com/path?secret=hello'}});
 assert.equal(report.data.url,'https://example.com/path');
});
