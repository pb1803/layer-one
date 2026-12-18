'use strict';
function sanitizeMetrics(raw){
  if(!Array.isArray(raw))return [];
  return raw.slice(0,100).map(m=>({
    pid:Number(m.pid)||0,
    type:String(m.type||'Unknown').slice(0,30),
    serviceName:typeof m.serviceName==='string'?m.serviceName.slice(0,60):null,
    cpuPercent:Number.isFinite(m.cpu?.percentCPUUsage)?Number(m.cpu.percentCPUUsage.toFixed(2)):null,
    // Electron reports workingSetSize in kilobytes; convert for display.
    memoryBytes:Number.isFinite(m.memory?.workingSetSize)?Math.max(0,Math.round(m.memory.workingSetSize*1024)):null
  }));
}
module.exports={sanitizeMetrics};
