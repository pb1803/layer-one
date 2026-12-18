'use strict';
// SQL workloads run off the Electron main thread so a costly SELECT does not
// freeze tab controls, user input or network inspection.
const {parentPort}=require('node:worker_threads');
const {createSqlLab}=require('./sql-lab.cjs');
createSqlLab().then(lab=>{
 parentPort.postMessage({kind:'ready'});
 parentPort.on('message',message=>{
  try{
   let value;
   if(message.command==='execute')value=lab.execute(message.sql);
   else if(message.command==='benchmark')value=lab.benchmark();
   else throw Error('Unknown SQL operation');
   parentPort.postMessage({kind:'result',id:message.id,value});
  }catch(error){
   parentPort.postMessage({kind:'error',id:message.id,error:String(error?.message||error)});
  }
 });
}).catch(error=>{
 parentPort.postMessage({kind:'fatal',error:String(error?.message||error)});
});
