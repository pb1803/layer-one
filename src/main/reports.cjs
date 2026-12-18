'use strict';
function redactUrl(raw){try{const u=new URL(raw);return ['http:','https:'].includes(u.protocol)?u.origin+u.pathname:'[local]';}catch{return '[unavailable]';}}
function validateReport(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid report');
 if(!['network','sql','os'].includes(input.kind))throw Error('Invalid report type');
 if(typeof input.title!=='string'||!input.title.trim()||input.title.length>120)throw Error('Title must be 1-120 characters');
 if(typeof input.notes!=='string'||input.notes.length>2000)throw Error('Notes too long');
 if(!input.data||typeof input.data!=='object'||Array.isArray(input.data))throw Error('Invalid report data');
 const sanitizedData=JSON.parse(JSON.stringify(input.data));
 if(input.kind==='network' && typeof sanitizedData.url==='string')sanitizedData.url=redactUrl(sanitizedData.url);
 const out={kind:input.kind,title:input.title.trim(),notes:input.notes.trim(),data:sanitizedData,createdAt:Date.now()};
 if(JSON.stringify(out).length>10000)throw Error('Report is too large');
 return out;
}
function reportMarkdown(report){
 const d=report.data||{};
 const lines=['# '+report.title,'','Module: '+report.kind,'Saved: '+new Date(report.createdAt).toISOString(),'','## Findings',report.notes||'No notes added.','','## Measurements'];
 if(report.kind==='network')lines.push('Site: '+redactUrl(d.url),'Baseline load (ms): '+(d.first?.elapsedMs??'—'),'Comparison load (ms): '+(d.second?.elapsedMs??'—'),'Baseline requests: '+(d.first?.requests??'—'),'Comparison requests: '+(d.second?.requests??'—'));
 else if(report.kind==='sql')lines.push('SQL query: '+String(d.query||'').slice(0,1000),'Without index median (ms): '+(d.before?.medianMs??'—'),'With index median (ms): '+(d.after?.medianMs??'—'));
 else lines.push('Algorithm: '+String(d.algorithm||''),'Average waiting: '+(d.averageWaiting??'—'),'Average turnaround: '+(d.averageTurnaround??'—'),'Page faults: '+(d.faults??'—'));
 lines.push('','Generated locally by Layer One. Simulations are labeled accordingly.');
 return lines.join('\n')+'\n';
}
module.exports={validateReport,reportMarkdown,redactUrl};
