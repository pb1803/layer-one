'use strict';
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs');
const {spawn}=require('node:child_process');
const {performance}=require('node:perf_hooks');
function binary(){
 const name=process.platform==='win32'?'layer-one-http-probe.exe':'layer-one-http-probe';
 const installed=path.join(process.resourcesPath||'','native',name);
 const local=path.resolve(__dirname,'../../native/build',name);
 return fs.existsSync(installed)?installed:fs.existsSync(local)?local:null;
}
function probe(binaryPath,url){
 return new Promise((resolve,reject)=>{
  const start=performance.now();
  let child;
  try{child=spawn(binaryPath,[url],{windowsHide:true,stdio:['ignore','pipe','pipe']});}
  catch(error){reject(error);return;}
  let output='',errors='',settled=false;
  const timeout=setTimeout(()=>{child.kill();done(Error('Native HTTP probe exceeded 5 seconds'));},5000);
  function done(err,value){
   if(settled)return;settled=true;clearTimeout(timeout);
   if(err)reject(err);else resolve({...value,wallMs:Number((performance.now()-start).toFixed(3))});
  }
  child.stdout.on('data',b=>{output+=b.toString();if(output.length>8192){child.kill();done(Error('Native output exceeded safety limit'));}});
  child.stderr.on('data',b=>{errors+=b.toString().slice(0,1000);});
  child.on('error',e=>done(e));
  child.on('close',code=>{
   if(settled)return;
   let parsed;
   try{parsed=JSON.parse(output.trim());}catch{done(Error('Native probe returned invalid JSON: '+errors.slice(0,150)));return;}
   if(code!==0||parsed.error){done(Error(parsed.error||'Native probe exited '+code));return;}
   if(!Number.isFinite(parsed.status)||!Number.isFinite(parsed.totalMs))return done(Error('Invalid native measurement'));
   done(null,parsed);
  });
 });
}
async function runNativeExperiment(){
 const executable=binary();
 if(!executable)throw Error('C++ engine not installed. Build native target with CMake first.');
 const fixture=http.createServer((req,res)=>{
  if(req.url==='/chunked'){
   res.writeHead(200,{'Content-Type':'text/plain','Transfer-Encoding':'chunked'});
   res.write('Layer ');res.end('One');
  }else if(req.url==='/length'){
   res.writeHead(200,{'Content-Type':'text/plain','Content-Length':'9'});res.end('Layer One');
  }else if(req.url==='/status'){
   res.writeHead(204);res.end();
  }else{res.writeHead(404);res.end('missing');}
 });
 await new Promise((resolve,reject)=>{fixture.once('error',reject);fixture.listen(0,'127.0.0.1',resolve);});
 const port=fixture.address().port;
 try{
  const results=[];
  for(const endpoint of ['/length','/chunked','/status']){
   const value=await probe(executable,'http://127.0.0.1:'+port+endpoint);
   results.push({endpoint,...value});
  }
  if(results[0].status!==200||results[0].bytes!==9||results[1].bytes!==9||!results[1].chunked||results[2].status!==204){
   throw Error('Native HTTP response framing failed self-test');
  }
  return {engine:'C++17 Winsock/POSIX',scope:'Bounded HTTP/1.1 loopback-only fixture (no arbitrary network requests)',status:'passed',
   note:'This independent C++ TCP engine is not Chromium and does not implement TLS or remote website fetching.',
   results};
 }finally{await new Promise(resolve=>fixture.close(resolve));}
}
module.exports={binary,probe,runNativeExperiment};
