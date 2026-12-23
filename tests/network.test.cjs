'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createCapture, displayUrl, publicHeaders, publicRequestHeaders } = require('../src/main/network.cjs');

test('redacts query strings and credentials in traced URLs', () =>
  assert.equal(displayUrl('https://user:pass@example.com/path?api_key=secret#fragment'), 'https://example.com/path'));
test('rejects non-http traced URLs', () =>
  assert.equal(displayUrl('file:///private/document'), '[non-web resource]'));
test('response headers only include safe allowlisted fields', () =>
  assert.deepEqual(publicHeaders({ Authorization: 'Bearer secret', 'Set-Cookie': 'session=abc', 'Content-Type': 'text/html', ETag: '"abc"' }),
    { 'content-type': 'text/html', etag: '"abc"' }));
test('assembles live CDP request lifecycle and duration', () => {
  const tracker = createCapture();
  tracker.ingest('Network.requestWillBeSent', { requestId: '1', request: { url: 'https://example.org?a=3', method: 'GET' }, timestamp: 10 });
  tracker.ingest('Network.responseReceived', { requestId: '1', type: 'Document', response: { status: 200, protocol: 'h2', mimeType: 'text/html', headers: { 'Content-Type': 'text/html' } } });
  tracker.ingest('Network.loadingFinished', { requestId: '1', timestamp: 10.27, encodedDataLength: 8024 });
  const [result] = tracker.list();
  assert.equal(result.status, 200);
  assert.equal(result.durationMs, 270);
  assert.equal(result.size, 8024);
  assert.equal(result.state, 'finished');
  assert.equal(result.url, 'https://example.org/');
});
test('bounded capture keeps newest requests', () => {
  const tracker = createCapture(2);
  for (let id = 1; id <= 3; id++) tracker.ingest('Network.requestWillBeSent', {
    requestId: String(id), timestamp: id, request: { url: 'https://example.org/' + id }
  });
  assert.deepEqual(tracker.list().map(item => item.id), ['3', '2']);
});
test('trace can be cleared explicitly', () => {
  const tracker = createCapture();
  tracker.ingest('Network.requestWillBeSent', { requestId: '1', timestamp: 1, request: { url: 'https://example.com' } });
  tracker.clear();
  assert.equal(tracker.size(), 0);
});

test('request metadata excludes cookies and authentication secrets',()=>{
 assert.deepEqual(publicRequestHeaders({'Accept':'application/json','Sec-Fetch-Mode':'cors',Cookie:'sid=secret',Authorization:'Bearer abc'}),
  {accept:'application/json','sec-fetch-mode':'cors'});
 const cap=createCapture();
 cap.ingest('Network.requestWillBeSent',{requestId:'request',timestamp:1,request:{url:'https://example.org/api',method:'POST',headers:{'Content-Type':'application/json',Cookie:'secret'}}});
 const [item]=cap.list();
 assert.deepEqual(item.requestHeaders,{'content-type':'application/json'});
});

test('redirect counter survives repeated requestWillBeSent for the same CDP ID',()=>{
 const cap=createCapture();
 cap.ingest('Network.requestWillBeSent',{requestId:'same',timestamp:1,request:{url:'http://example.com/a',method:'GET'}});
 cap.ingest('Network.requestWillBeSent',{requestId:'same',timestamp:2,redirectResponse:{status:301},request:{url:'https://example.com/b',method:'GET'}});
 cap.ingest('Network.requestWillBeSent',{requestId:'same',timestamp:3,redirectResponse:{status:302},request:{url:'https://example.com/c',method:'GET'}});
 const [item]=cap.list();
 assert.equal(item.redirectCount,2);
 assert.equal(item.url,'https://example.com/c');
 assert.equal(cap.size(),1);
});
