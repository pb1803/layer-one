'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {DEFAULT_PREFS,normalizePreferences,searchUrl,validateTabTitle}=require('../src/main/browser-preferences.cjs');
test('safe preference normalization prevents unsupported settings',()=>{
 const p=normalizePreferences({theme:'javascript:',searchEngine:'evil',zoomFactor:99,restoreTabs:'yes'});
 assert.deepEqual(p,DEFAULT_PREFS);
});
test('valid preference changes are respected',()=>{
 const p=normalizePreferences({...DEFAULT_PREFS,theme:'dark',searchEngine:'duckduckgo',zoomFactor:1.4,compactTabs:true});
 assert.equal(p.theme,'dark');assert.equal(p.zoomFactor,1.4);assert.equal(p.compactTabs,true);
});
test('search engine URLs encode quotes and ampersands',()=>{
 assert.equal(searchUrl('C++ & OS','bing'),'https://www.bing.com/search?q=C%2B%2B%20%26%20OS');
 assert.match(searchUrl('hello','duckduckgo'),/^https:\/\/duckduckgo.com\//);
});
test('tab titles reject control characters',()=>{assert.equal(validateTabTitle('My\u0000\u0007 tab'),'My tab');});

test('engineering sidebar can be collapsed independently of lab panels',()=>{
 const defaults=normalizePreferences({});
 assert.equal(defaults.showEngineeringRail,true);
 assert.equal(normalizePreferences({...defaults,showEngineeringRail:false}).showEngineeringRail,false);
});
