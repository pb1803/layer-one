'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { lexAddress, parseAddress } = require('../src/main/address.cjs');

test('scanner categorizes words, separators and whitespace with offsets', () => {
  const tokens = lexAddress('docs.example.com hi');
  assert.equal(tokens[0].kind, 'word');
  assert.equal(tokens[1].value, '.');
  assert.deepEqual(tokens.find(t => t.kind === 'space'), { kind: 'space', value: ' ', start: 16, end: 17 });
});
test('domain auto-upgrades to HTTPS', () => assert.equal(parseAddress('github.com').url, 'https://github.com/'));
test('explicit HTTPS URL retains path', () => assert.equal(parseAddress('https://example.com/docs').url, 'https://example.com/docs'));
test('localhost uses HTTP', () => assert.equal(parseAddress('localhost:3000').url, 'http://localhost:3000/'));
test('IPv4 loopback uses HTTP', () => assert.equal(parseAddress('127.0.0.1:5173').url, 'http://127.0.0.1:5173/'));
test('plain phrase searches Google', () => assert.equal(parseAddress('how does DNS work').url, 'https://www.google.com/search?q=how%20does%20DNS%20work'));
test('single keyword searches Google', () => assert.equal(parseAddress('typescript').kind, 'search'));
test('blocks JavaScript URL', () => assert.equal(parseAddress('javascript:alert(1)').kind, 'blocked'));
test('blocks file URL', () => assert.equal(parseAddress('file:///etc/passwd').kind, 'blocked'));
test('blocks data URL', () => assert.equal(parseAddress('data:text/html,test').kind, 'blocked'));
test('empty input is ignored', () => assert.equal(parseAddress('   ').kind, 'empty'));
test('rejects credentials in URL', () => assert.equal(parseAddress('https://user:pass@example.com').kind, 'blocked'));
