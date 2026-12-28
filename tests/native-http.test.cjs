'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {binary,probe,runNativeExperiment}=require('../src/main/native-http.cjs');
test('native binary is optionally discoverable without breaking normal browsing',()=>{
 const result=binary();
 assert.ok(result===null||typeof result==='string');
});
test('C++ engine handles response framing and chunked data on loopback',async t=>{
 const executable=binary();
 if(!executable){t.skip('Native CMake executable not built (desktop fallback remains safe)');return;}
 const output=await runNativeExperiment();
 assert.equal(output.status,'passed');
 assert.equal(output.results.length,3);
 assert.equal(output.results[0].bytes,9);
 assert.equal(output.results[1].chunked,true);
 assert.equal(output.results[2].status,204);
});
test('C++ engine blocks remote HTTP targets even when invoked directly',async t=>{
 const executable=binary();
 if(!executable){t.skip('Native CMake executable not built');return;}
 await assert.rejects(()=>probe(executable,'http://example.com/'),/127.0.0.1/);
});
test('C++ engine handles error HTTP status and rejects incomplete responses',async t=>{
 const executable=binary();
 if(!executable){t.skip('Native CMake executable not built');return;}
 const server=http.createServer((req,res)=>{
  if(req.url==='/broken'){res.writeHead(200,{'Content-Length':20});res.end('short');}
  else{res.writeHead(404,{'Content-Length':3});res.end('bad');}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const port=server.address().port;
  const missing=await probe(executable,'http://127.0.0.1:'+port+'/notfound');
  assert.equal(missing.status,404);assert.equal(missing.bytes,3);
  await assert.rejects(()=>probe(executable,'http://127.0.0.1:'+port+'/broken'),/Truncated/);
 }finally{await new Promise(resolve=>server.close(resolve));}
});

test('C++ engine rejects ambiguous response framing and malformed chunk headers',async t=>{
 const exe=binary();
 if(!exe){t.skip('Native engine not compiled');return;}
 const net=require('node:net');
 const server=net.createServer(sock=>{
  sock.once('data',chunk=>{
   if(chunk.toString().includes('/ambiguous')){
    sock.end('HTTP/1.1 200 OK\\r\\nContent-Length: 3\\r\\nTransfer-Encoding: chunked\\r\\nConnection: close\\r\\n\\r\\n0\\r\\n\\r\\n');
   }else if(chunk.toString().includes('/badchunk')){
    sock.end('HTTP/1.1 200 OK\\r\\nTransfer-Encoding: chunked\\r\\nConnection: close\\r\\n\\r\\nXG\\r\\nchunk\\r\\n0\\r\\n\\r\\n');
   }else{
    sock.end('HTTP/1.1 200 OK\\r\\nContent-Length: 3garbage\\r\\nConnection: close\\r\\n\\r\\nbad');
   }
  });
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const base='http://127.0.0.1:'+server.address().port;
  await assert.rejects(()=>probe(exe,base+'/ambiguous'),/Ambiguous/);
  await assert.rejects(()=>probe(exe,base+'/badchunk'),/chunk length/);
  await assert.rejects(()=>probe(exe,base+'/badlength'),/Content-Length/);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
