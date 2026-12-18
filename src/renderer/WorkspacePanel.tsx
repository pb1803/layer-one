import {useState} from 'react';
import {FileText,Download,Trash2,Save} from 'lucide-react';
export type SavedReport={id:number;kind:'network'|'sql'|'os';title:string;notes:string;data:Record<string,unknown>;createdAt:number};
export function WorkspacePanel({reports,latestExperiment,latestOs,latestSql,save,remove,exportFile}:{
 reports:SavedReport[];latestExperiment:Record<string,unknown>|null;latestOs:Record<string,unknown>|null;latestSql:Record<string,unknown>|null;
 save:(kind:'network'|'sql'|'os',title:string,notes:string,data:Record<string,unknown>)=>void;
 remove:(id:number)=>void;exportFile:(id:number)=>void;
}){
 const [title,setTitle]=useState('Engineering experiment');
 const [notes,setNotes]=useState('');
 const [source,setSource]=useState<'network'|'os'|'sql'>('network');
 const [active,setActive]=useState<number|null>(null);
 const sources={network:latestExperiment,os:latestOs,sql:latestSql};
 const selected=reports.find(r=>r.id===active);
 return <div className="side-section">
  <div className="lab-intro"><span className="lab-logo"><FileText size={19}/></span><div><strong>Engineering Workspace</strong><small>Local reports, notes and Markdown export</small></div></div>
  <div className="exp-details"><p>Save measured network comparisons, OS simulations or SQL benchmarks. Stored in SQLite on your device.</p></div>
  <label className="field-label">Source module
    <select value={source} onChange={event=>setSource(event.target.value as 'network'|'os'|'sql')}>
     <option value="network">Network experiment</option><option value="sql">SQL indexing benchmark</option><option value="os">OS algorithm simulation</option>
    </select>
  </label>
  <label className="field-label">Report title<input maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label>
  <label className="field-label">Findings and explanation<textarea rows={4} maxLength={2000} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="What did you observe?"/></label>
  <button className="primary-action" disabled={!sources[source]||!title.trim()} onClick={()=>{if(sources[source])save(source,title,notes,sources[source]);}}><Save size={14}/> Save report</button>
  {!sources[source]&&<p className="exp-footnote">Run an experiment in this module first.</p>}
  <div className="lab-history-head"><span><FileText size={15}/> Saved reports ({reports.length})</span></div>
  {reports.length===0?<div className="panel-empty compact"><FileText size={24}/><strong>No reports saved yet</strong><span>Results appear here after saving a snapshot.</span></div>:
   <div className="lab-history">{reports.map(report=><button className={report.id===active?'selected':''} key={report.id} onClick={()=>setActive(report.id)}>
    <strong>{report.title}</strong><span>{report.kind.toUpperCase()} · {new Date(report.createdAt).toLocaleString()}</span>
   </button>)}</div>}
  {selected&&<div className="sim-result">
    <div className="section-label">{selected.title}</div>
    <p className="lab-copy">{selected.notes||'No notes saved.'}</p>
    <p className="exp-footnote">Snapshot created {new Date(selected.createdAt).toLocaleString()}</p>
    <div className="workspace-actions"><button onClick={()=>exportFile(selected.id)}><Download size={15}/> Export Markdown</button>
    <button className="danger" onClick={()=>{remove(selected.id);setActive(null);}}><Trash2 size={15}/> Delete</button></div>
   </div>}
 </div>;
}
