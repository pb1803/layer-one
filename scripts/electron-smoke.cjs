'use strict';
const http=require('node:http');
const {spawn}=require('node:child_process');
const electron=require('electron');
const path=require('node:path');
const server=http.createServer((req,res)=>{
  if(req.url==='/image.svg'){
    res.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'public, max-age=600'});
    res.end('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="6"/></svg>');
    return;
  }
  res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'public, max-age=600'});
  res.end('<!doctype html><html><head><title>Layer One Smoke</title></head><body><h1>Smoke Test</h1><img src="/image.svg"/></body></html>');
});
server.listen(0,'127.0.0.1',()=>{
  const port=server.address().port;
  const args=process.platform==='linux'?['--no-sandbox','.']:['.'];
  const child=spawn(electron,args,{
    cwd:path.resolve(__dirname,'..'),
    env:{...process.env,LAYER_ONE_SMOKE_URL:'http://127.0.0.1:'+port+'/'},
    stdio:['ignore','pipe','pipe']
  });
  let marker=false,closed=false;
  const timer=setTimeout(()=>{console.error('Electron smoke timed out');child.kill('SIGKILL');},30000);
  function forward(buffer,stream){const value=String(buffer);stream.write(value);if(value.includes('LAYER_ONE_SMOKE_PASS'))marker=true;}
  child.stdout.on('data',data=>forward(data,process.stdout));
  child.stderr.on('data',data=>forward(data,process.stderr));
  child.on('error',error=>{console.error(error);finish(false);});
  child.on('exit',code=>finish(code===0 && marker));
  function finish(ok){
    if(closed)return;
    closed=true;
    clearTimeout(timer);server.close();
    if(!ok){console.error('Desktop smoke test failed');process.exitCode=1;}
  }
});
