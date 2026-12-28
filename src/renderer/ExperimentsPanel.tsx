import { useState } from 'react';
import {NativeProbePanel,type NativeState} from './SystemsPanels';
import { Activity, ArrowDown, ArrowUp, Beaker, Clock, FlaskConical, History, LoaderCircle, Play, ShieldAlert, Trash2, Wifi } from 'lucide-react';

export type Summary = {
  elapsedMs:number; requests:number; completed:number; failed:number;
  transferredBytes:number; meanRequestMs:number|null; cacheHits:number;
};
export type Comparison = {
  id:number; url:string; createdAt:number; mode:'cache'|'throttle'; profile:string|null;
  first:Summary;second:Summary;elapsedDeltaMs:number;transferredDeltaBytes:number;
  elapsedChangePercent:number|null;transferredChangePercent:number|null;
};
export type ExperimentState = {
  status:'idle'|'running'|'completed'|'error';mode:'cache'|'throttle'|null;
  profile:string|null;message:string|null;error:string|null;result:Comparison|null;
};
export function ExperimentsPanel({experiment,history,hasWebpage,start,clear,native,nativeAvailable,runNative}:{
  experiment:ExperimentState;history:Comparison[];hasWebpage:boolean;
  start:(mode:'cache'|'throttle',profile:string)=>void;clear:()=>void;
  native:NativeState;nativeAvailable:boolean;runNative:()=>void;
}) {
  const [mode,setMode]=useState<'cache'|'throttle'>('cache');
  const [profile,setProfile]=useState('fast3g');
  const [selectedId,setSelectedId]=useState<number|null>(null);
  const isRunning=experiment.status==='running';
  const selected=selectedId===null?experiment.result:history.find(x=>x.id===selectedId)||experiment.result;
  const label=selected?.mode==='cache'?['Forced reload','Normal reload']:['Unthrottled','Throttled'];
  const fmtBytes=(n:number)=>n>=1048576?(n/1048576).toFixed(2)+' MB':n>=1024?(n/1024).toFixed(1)+' KB':n+' B';
  return <div className="side-section exp-panel">
    <NativeProbePanel state={native} available={nativeAvailable} run={runNative}/>
    <div className="lab-intro"><span className="lab-logo"><FlaskConical size={20}/></span><div><strong>Network Experiment Lab</strong><small>Two real page loads · live Chromium measurements</small></div></div>
    <div className="exp-modes">
      <button className={mode==='cache'?'selected':''} disabled={isRunning} onClick={()=>setMode('cache')}><Activity size={15}/> Cache comparison</button>
      <button className={mode==='throttle'?'selected':''} disabled={isRunning} onClick={()=>setMode('throttle')}><Wifi size={15}/> Network profiles</button>
    </div>
    <div className="exp-details">
      {mode==='cache'?<p><strong>Cache comparison</strong> measures a forced network reload against a regular reload with Chromium cache enabled. It may reveal faster loads or fewer transferred bytes when a resource is cacheable.</p>:
      <><p><strong>Network throttling</strong> compares an unthrottled load with a profile using Chromium's DevTools network emulation.</p>
        <label className="field-label">Second measurement profile
          <select value={profile} disabled={isRunning} onChange={event=>setProfile(event.target.value)}>
            <option value="fast3g">Fast 3G — 150ms RTT, 1.6Mbps down</option>
            <option value="slow3g">Slow 3G — 400ms RTT, 400Kbps down</option>
          </select>
        </label></>}
      <p className="exp-footnote">Both passes reload the same active tab. Website content, server latency and connection conditions can vary. Timing includes main-frame load completion and is not a browser benchmark.</p>
    </div>
    <button className="primary-action" disabled={isRunning||!hasWebpage} onClick={()=>start(mode,profile)}>
      {isRunning?<LoaderCircle size={16} className="spin"/>:<Play size={16}/>}
      {isRunning?'Measuring…':'Run two-pass experiment'}
    </button>
    {!hasWebpage&&<div className="lab-notice"><ShieldAlert size={15}/> Open an HTTP/HTTPS website first.</div>}
    {isRunning&&<div className="lab-progress"><span className="live-dot"/>{experiment.message||'Measuring request data…'}</div>}
    {experiment.status==='error'&&<div className="lab-error" role="alert">{experiment.error||'Experiment failed'}</div>}
    {selected&&<div className="exp-result">
      <div className="section-label"><Beaker size={14}/> Comparison result</div>
      <div className="exp-compare">
        <div><small>{label?.[0]}</small><strong>{selected.first.elapsedMs.toLocaleString()} <em>ms</em></strong><span>{fmtBytes(selected.first.transferredBytes)} transferred</span></div>
        <div><small>{label?.[1]}</small><strong>{selected.second.elapsedMs.toLocaleString()} <em>ms</em></strong><span>{fmtBytes(selected.second.transferredBytes)} transferred</span></div>
      </div>
      <div className="exp-deltas">
        <div><Clock size={15}/> Load delta <strong className={selected.elapsedDeltaMs>0?'delta-up':'delta-down'}>
          {selected.elapsedDeltaMs>0?<ArrowUp size={13}/>:<ArrowDown size={13}/>}
          {Math.abs(selected.elapsedDeltaMs)} ms
          {selected.elapsedChangePercent!==null&&' ('+Math.abs(selected.elapsedChangePercent)+'%)'}
        </strong></div>
        <div><Activity size={15}/> Transfer delta <strong className={selected.transferredDeltaBytes>0?'delta-up':'delta-down'}>
          {selected.transferredDeltaBytes>0?'+':''}{fmtBytes(selected.transferredDeltaBytes)}
        </strong></div>
      </div>
      <div className="exp-details-table">
        <span>Measurement</span><b>{label?.[0]}</b><b>{label?.[1]}</b>
        <span>Requests</span><b>{selected.first.requests}</b><b>{selected.second.requests}</b>
        <span>Completed</span><b>{selected.first.completed}</b><b>{selected.second.completed}</b>
        <span>Failures / HTTP errors</span><b>{selected.first.failed}</b><b>{selected.second.failed}</b>
        <span>Cache / worker hits</span><b>{selected.first.cacheHits}</b><b>{selected.second.cacheHits}</b>
        <span>Mean request duration</span><b>{selected.first.meanRequestMs??'—'} ms</b><b>{selected.second.meanRequestMs??'—'} ms</b>
      </div>
      <p className="exp-footnote">Negative deltas mean the second pass took less time or transferred fewer bytes. These observations are page-specific, not guaranteed improvements.</p>
    </div>}
    <div className="lab-history-head"><span><History size={15}/> Saved experiments ({history.length})</span>
      {history.length>0&&<button onClick={clear} title="Clear saved experiment history"><Trash2 size={14}/> Clear</button>}
    </div>
    {history.length===0?<div className="panel-empty compact"><Beaker size={23}/><strong>No experiments saved</strong><span>Run a comparison to keep its results locally in SQLite.</span></div>:
      <div className="lab-history">{history.slice(0,20).map(item=><button key={item.id} className={selectedId===item.id?'selected':''}
        onClick={()=>setSelectedId(item.id)}>
        <strong>{item.mode==='cache'?'Cache experiment':'Throttling: '+item.profile}</strong>
        <span>{(()=>{try{return new URL(item.url).hostname;}catch{return 'Unknown site';}})()} · {new Date(item.createdAt).toLocaleString()}</span>
      </button>)}</div>}
  </div>;
}
