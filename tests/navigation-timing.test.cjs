'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createNavigationTimer,extractTiming,finiteDuration}=require('../src/main/navigation-timing.cjs');
test('navigation phases track elapsed time independently of network capture',()=>{
 let clock=100;const timer=createNavigationTimer(()=>clock);
 timer.begin('https://example.com/');
 clock=350;assert.equal(timer.snapshot().elapsedMs,250);
 timer.loaded();clock=400;assert.equal(timer.snapshot().elapsedMs,250);
 assert.equal(timer.snapshot().phase,'loaded');
});
test('repeated navigation starts do not reset progress for same pending address',()=>{
 let clock=0;const timer=createNavigationTimer(()=>clock);
 timer.begin('https://example.com');clock=350;
 timer.begin('https://example.com');assert.equal(timer.snapshot().elapsedMs,350);
 timer.begin('https://other.example');assert.equal(timer.snapshot().elapsedMs,0);
});
test('browser timing fields only show real non-negative measurements',()=>{
 const r=extractTiming({navigation:{domainLookupStart:2,domainLookupEnd:12,connectStart:12,connectEnd:40,secureConnectionStart:16,responseStart:91,domContentLoadedEventEnd:340,loadEventEnd:600},fcp:210});
 assert.equal(r.dnsMs,10);assert.equal(r.tcpMs,28);assert.equal(r.tlsMs,24);assert.equal(r.ttfbMs,91);assert.equal(r.pageLoadMs,600);
 assert.equal(extractTiming({navigation:{domainLookupStart:0,domainLookupEnd:0}}).dnsMs,null);
 assert.equal(finiteDuration(-5),null);
});
