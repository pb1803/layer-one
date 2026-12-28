import {useState} from 'react';
import {Activity,ArrowDown,ArrowRight,CheckCircle2,Cpu,GitBranch,LoaderCircle,Play,ShieldAlert,Terminal} from 'lucide-react';
export type GraphResult={nodes:{id:string;host:string;type:string;durationMs:number|null;depth:number}[];edges:{from:string;to:string;confidence:string}[];rootCount:number;edgeCount:number;chainDurationMs:number;likelyChain:{id:string;host:string;type:string;durationMs:number|null}[];slowest:{host:string;type:string;durationMs:number|null}[];note:string};
export type NativeResult={engine:string;scope:string;status:string;note:string;results:{endpoint:string;status:number;bytes:number;firstByteMs:number;totalMs:number;chunked:boolean;wallMs:number}[]};
export type NativeState={status:string;result:NativeResult|null;error:string|null};
export type ResourceRow={id:number;title:string;url:string;suspended:boolean;idleSeconds:number;status:string;eligible:boolean};
export type ResourcePolicy={enabled:boolean;suspendedCount:number;lastResult:{at:number;suspended:number;skipped:number;mode:string}|null};

export function DependencyGraphPanel({graph}:{graph:GraphResult|null}){
 const [expanded,setExpanded]=useState(false);
 return <section className="systems-card" aria-label="Request dependency analyzer">
  <button className="systems-collapse" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded}>
    <GitBranch size={17}/><span><strong>Request dependency analyzer</strong><small>Our graph algorithm · CDP initiator evidence</small></span>
    <span>{graph?.edgeCount||0} edges</span><ArrowDown size={14}/>
  </button>
  {expanded&&<div className="systems-body">
   <p>Construct a bounded request graph using Chromium's initiator metadata. We find a high-duration initiator chain and highlight slow resources. Edges can be inferred: this is <b>not</b> a proven render critical path.</p>
   {graph&&!graph.nodes.length?<div className="systems-info">Open this panel, reload a webpage, then inspect its request relationships.</div>:
    <><div className="systems-stats"><div><b>{graph?.nodes.length||0}</b><small>Resources</small></div><div><b>{graph?.edgeCount||0}</b><small>Dependencies</small></div><div><b>{graph?.chainDurationMs||0} ms</b><small>Chain sum*</small></div></div>
      <h4>Potentially slow initiator chain</h4>
      <div className="systems-chain">{graph?.likelyChain.map((node,index)=><div key={node.id} className="systems-chain-node">
       {index>0&&<ArrowDown size={13}/>}<span><strong>{node.host}</strong><small>{node.type} · {node.durationMs??'Pending'} ms</small></span>
      </div>)}</div>
      <h4>Slowest observed resources</h4>
      {graph?.slowest.map((item,index)=><div className="systems-rank" key={index}><span>{index+1}</span><strong>{item.host}</strong><small>{item.durationMs} ms</small></div>)}
      <p className="systems-footnote">*Summed request durations may overlap and exclude CPU/layout/paint. Use Performance or Chromium trace data before asserting causality.</p>
    </>}
  </div>}
 </section>;
}
export function NativeProbePanel({state,available,run}:{state:NativeState;available:boolean;run:()=>void}){
 return <section className="systems-card" aria-label="C++ transport engine">
  <div className="systems-heading"><Terminal size={18}/><div><strong>Native C++ HTTP engine</strong><small>Original C++17 code · Winsock/POSIX raw TCP</small></div></div>
  <p>Independently sends HTTP/1.1 requests to a temporary local test server. Measures first-byte and full-response time, validates Content-Length/chunked framing, HTTP 204 and errors. It never intercepts Chromium's real browsing.</p>
  <div className="systems-info">Security boundary: the native probe accepts <b>only 127.0.0.1</b> HTTP test URLs. It does not implement TLS or access remote sites.</div>
  <button className="primary-action" disabled={!available||state.status==='running'} onClick={run}>
   {state.status==='running'?<LoaderCircle size={15} className="spin"/>:<Play size={15}/>}
   {state.status==='running'?'Running native requests…':available?'Run native HTTP self-test':'Native C++ binary unavailable'}</button>
  {!available&&<p className="systems-footnote">A CMake-built binary is required. Windows release packaging and Linux CI include it when native compilation succeeds.</p>}
  {state.error&&<div className="lab-error" role="alert">{state.error}</div>}
  {state.result&&<div className="systems-body"><div className="systems-success"><CheckCircle2 size={16}/> C++ transport self-test passed</div>
   <table className="systems-table"><thead><tr><th>Endpoint</th><th>HTTP</th><th>Bytes</th><th>TTFB</th></tr></thead><tbody>
    {state.result.results.map(item=><tr key={item.endpoint}><td>{item.endpoint}</td><td>{item.status}</td><td>{item.bytes}</td><td>{item.firstByteMs.toFixed(2)} ms</td></tr>)}
   </tbody></table><p className="systems-footnote">{state.result.note}</p></div>}
 </section>;
}
export function TabResourcePanel({rows,policy,toggle,suspend}:{rows:ResourceRow[];policy:ResourcePolicy;toggle:(enabled:boolean)=>void;suspend:()=>void}){
 return <section className="systems-card" aria-label="Live browser tab resource manager">
  <div className="systems-heading"><Cpu size={18}/><div><strong>Real tab resource manager</strong><small>Opt-in inactive tab suspension · actual Chromium views</small></div></div>
  <p>Layer One can close an eligible idle Chromium tab view to release its resources and reload its URL when selected again. This is <b>not</b> Windows CPU scheduling or memory paging. Tabs with form inputs, audio, downloads or active loading are guarded.</p>
  <label className="systems-toggle"><input type="checkbox" checked={policy.enabled} onChange={e=>toggle(e.target.checked)}/>
    <span><strong>Automatically suspend eligible inactive tabs</strong><small>Off by default. Scans every 30 seconds; a tab must be inactive for at least two minutes.</small></span></label>
  <button className="primary-action" onClick={suspend} disabled={rows.length<2}><Play size={15}/> Check and suspend eligible background tabs now</button>
  {policy.lastResult&&<p className="systems-info">Last {policy.lastResult.mode} check: {policy.lastResult.suspended} suspended, {policy.lastResult.skipped} skipped.</p>}
  <div className="systems-stats"><div><b>{rows.length}</b><small>Open tabs</small></div><div><b>{policy.suspendedCount}</b><small>Suspended</small></div></div>
  <div className="systems-tab-list">{rows.map(row=><div key={row.id}><span><strong>{row.title||'Tab '+row.id}</strong><small>{row.status} · {row.idleSeconds}s inactive</small></span>{row.suspended&&<span className="systems-status">Reload on selection</span>}</div>)}</div>
  <p className="systems-footnote">Important: suspending a tab discards its in-memory JavaScript state and navigation stack; restoring reloads the URL. Pages with dynamic unsaved state may still be affected, so keep auto-suspension disabled for important work.</p>
 </section>;
}
