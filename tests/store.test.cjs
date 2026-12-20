'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createStore } = require('../src/main/store.cjs');

test('SQLite store persists bookmarks, history, downloads and sessions', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'layer-one-test-'));
  try {
    const first = await createStore(directory);
    first.addBookmark('https://example.com/', 'Example');
    first.visit('https://example.com/', 'Example');
    first.download('notes.txt', 'https://example.com/file', 'completed');
    first.saveSession([{url:'https://example.com/'}], 0);
    first.flush();
    assert.ok(fs.existsSync(path.join(directory, 'layer-one.sqlite')));
    const second = await createStore(directory);
    assert.equal(second.bookmarks()[0].title, 'Example');
    assert.equal(second.history()[0].url, 'https://example.com/');
    assert.equal(second.downloads()[0].filename, 'notes.txt');
    assert.deepEqual(second.getSession(), {tabs:['https://example.com/'],activeIndex:0});
    second.deleteBookmark('https://example.com/');
    second.clearHistory();
    assert.equal(second.bookmarks().length, 0);
    assert.equal(second.history().length, 0);
    second.flush();
  } finally {
    fs.rmSync(directory, { recursive:true, force:true });
  }
});

test('Workspace reports persist and can be deleted',async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'layer-one-reports-'));
 try{
  const first=await createStore(folder);
  first.saveReport({kind:'os',title:'Scheduler',notes:'FCFS comparison',data:{algorithm:'fcfs'},createdAt:Date.now()});
  first.flush();
  const second=await createStore(folder);
  assert.equal(second.reports().length,1);
  assert.equal(second.reports()[0].title,'Scheduler');
  const id=second.reports()[0].id;
  second.deleteReport(id);
  assert.equal(second.reports().length,0);
  second.flush();
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});

test('cached lists invalidate only on relevant writes',async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'layer-one-cache-'));
 try{
  const store=await createStore(folder);
  assert.equal(store.history().length,0);
  store.visit('https://example.org/','Example');
  assert.equal(store.history().length,1);
  const cachedHistory=store.history();
  store.saveSession([{url:'https://example.org/'}],0);
  assert.equal(store.history(),cachedHistory);
  assert.equal(store.bookmarks().length,0);
  store.addBookmark('https://example.org/','Example');
  assert.equal(store.bookmarks().length,1);
  store.deleteBookmark('https://example.org/');
  assert.equal(store.bookmarks().length,0);
  store.flush();
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});

test('site tracker settings persist between browser launches',async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'layer-one-site-rules-'));
 try{
   const initial=await createStore(folder);
   assert.deepEqual(initial.getSiteRules(),{});
   initial.saveSiteRules({'imdb.com':true,'example.org':true});
   initial.flush();
   const next=await createStore(folder);
   assert.deepEqual(next.getSiteRules(),{'imdb.com':true,'example.org':true});
   next.saveSiteRules({'example.org':true});
   next.flush();
   const final=await createStore(folder);
   assert.deepEqual(final.getSiteRules(),{'example.org':true});
   final.flush();
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
