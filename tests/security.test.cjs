'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {safeWebUrl,sanitizeDestination,installSessionGuards,guardRemoteView}=require('../src/main/security.cjs');
test('web URL allowlist blocks privileged schemes and embedded credentials',()=>{
 assert.equal(safeWebUrl('https://example.com/docs?x=1'),true);
 for(const x of ['file:///etc/passwd','javascript:alert(1)','data:text/html,test','chrome://settings','about:blank','https://user:pass@example.com','ftp://example.com','not a url'])assert.equal(safeWebUrl(x),false,x);
 assert.equal(sanitizeDestination('https://example.com'), 'https://example.com/');
});
test('permission guard denies requests, checks and hardware permissions',()=>{
 const handlers={};const ses={
  setPermissionRequestHandler(cb){handlers.request=cb;},
  setPermissionCheckHandler(cb){handlers.check=cb;},
  setDevicePermissionHandler(cb){handlers.device=cb;}
 };
 installSessionGuards(ses);
 let allowed=null;handlers.request({},'media',x=>allowed=x);
 assert.equal(allowed,false);assert.equal(handlers.check({},'geolocation'),false);
 assert.equal(handlers.device({}),false);
});
test('remote navigation denies blocked redirects and unsafe popups',()=>{
 const handlers={};let popup=null;
 const contents={on(k,fn){handlers[k]=fn;},setWindowOpenHandler(fn){handlers.open=fn;}};
 guardRemoteView(contents,url=>popup=url);
 assert.deepEqual(handlers.open({url:'file:///tmp/secret'}),{action:'deny'});
 assert.equal(popup,null);
 handlers.open({url:'https://example.org/new'});
 assert.equal(popup,'https://example.org/new');
 let prevented=false;handlers['will-redirect']({preventDefault:()=>{prevented=true;}},'file:///tmp/secret');
 assert.equal(prevented,true);
});
