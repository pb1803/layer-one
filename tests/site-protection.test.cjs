'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {KNOWN_TRACKER_HOSTS,hostOf,isKnownTracker,isThirdParty,shouldBlockTracker,normalizeRules}=require('../src/main/site-protection.cjs');
test('tracker lists match exact or subdomains, never substring lookalikes',()=>{
 assert.ok(KNOWN_TRACKER_HOSTS.length>4);
 assert.equal(isKnownTracker('https://www.google-analytics.com/collect'),true);
 assert.equal(isKnownTracker('https://totally-google-analytics.com/collect'),false);
 assert.equal(isKnownTracker('https://example.org'),false);
});
test('only optional known third-party subresources are blocked',()=>{
 const base={pageUrl:'https://imdb.com/path',url:'https://www.google-analytics.com/collect',resourceType:'xhr',enabled:true};
 assert.equal(shouldBlockTracker(base),true);
 assert.equal(shouldBlockTracker({...base,enabled:false}),false);
 assert.equal(shouldBlockTracker({...base,resourceType:'mainFrame'}),false);
 assert.equal(shouldBlockTracker({...base,pageUrl:'https://google-analytics.com'}),false);
 assert.equal(shouldBlockTracker({...base,url:'https://imdb.com/content'}),false);
});
test('invalid URLs and malicious preference keys are ignored',()=>{
 assert.equal(hostOf('file:///etc/passwd'),null);
 assert.equal(isThirdParty('about:blank','https://example.com'),false);
 assert.deepEqual(normalizeRules({'site.example':true,'BAD!':true,'example.com':'yes'}),{'site.example':true});
});
