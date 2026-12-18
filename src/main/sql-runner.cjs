'use strict';
const path=require('node:path');
const {Worker}=require('node:worker_threads');
function createSqlRunner(options={}){
 const timeoutMs=Number(options.timeoutMs)||10000;
 let worker=null,ready=false,closed=false,active=null,nextId=0;
 const readiness=[];
 function rejectActive(error){
  if(!active)return;
  const pending=active;active=null;clearTimeout(pending.timer);pending.reject(error);
 }
 function spawn(){
  ready=false;
  const current=new Worker(path.join(__dirname,'sql-worker.cjs'));
  worker=current;
  current.on('message',message=>{
   if(current!==worker)return;
   if(message.kind==='ready'){
    ready=true;
    for(const callback of readiness.splice(0))callback.resolve();
   }else if(message.kind==='fatal'){
    const error=new Error(message.error);
    for(const callback of readiness.splice(0))callback.reject(error);
    rejectActive(error);current.terminate();
   }else if(active&&message.id===active.id){
    const pending=active;active=null;clearTimeout(pending.timer);
    if(message.kind==='result')pending.resolve(message.value);
    else pending.reject(new Error(message.error||'Query failed'));
   }
  });
  current.on('error',error=>rejectActive(error));
  current.on('exit',code=>{
   if(current!==worker)return;
   worker=null;ready=false;
   const error=new Error('SQL worker exited (code '+code+')');
   rejectActive(error);
   for(const callback of readiness.splice(0))callback.reject(error);
   if(!closed)spawn();
  });
 }
 spawn();
 function waitReady(){
  if(closed)return Promise.reject(Error('SQL engine closed'));
  if(ready)return Promise.resolve();
  return new Promise((resolve,reject)=>readiness.push({resolve,reject}));
 }
 async function invoke(command,sql){
  await waitReady();
  if(closed||!worker)throw Error('SQL engine unavailable');
  if(active)throw Error('Another SQL operation is running');
  return new Promise((resolve,reject)=>{
   const id=++nextId;
   const timer=setTimeout(()=>{
    rejectActive(Error('SQL operation exceeded '+timeoutMs+' ms and was stopped'));
    const old=worker;worker=null;ready=false;
    if(old)void old.terminate();
    if(!closed)spawn();
   },timeoutMs);
   active={id,resolve,reject,timer};
   worker.postMessage({id,command,sql});
  });
 }
 return {
  ready:waitReady(),
  execute:sql=>invoke('execute',sql),
  benchmark:()=>invoke('benchmark'),
  close(){
   closed=true;
   rejectActive(Error('SQL engine closed'));
   if(worker)void worker.terminate();
   worker=null;
  }
 };
}
module.exports={createSqlRunner};
