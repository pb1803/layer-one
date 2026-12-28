import { useEffect, useMemo, useState } from 'react';
import {TabResourcePanel,type ResourcePolicy,type ResourceRow} from './SystemsPanels';
import {Skeleton} from './ui/Primitives';
import { Activity, Cpu, HardDrive, Layers, Play, Rows3, Settings2 } from 'lucide-react';

export type ProcessMetric = {pid:number;type:string;serviceName:string|null;cpuPercent:number|null;memoryBytes:number|null};
export type ScheduleResult = {
  kind:'scheduler';
  data:{
    algorithm:string;quantum:number;
    timeline:{id:string;start:number;end:number}[];
    results:{id:string;arrival:number;burst:number;priority:number;completion:number;waiting:number;turnaround:number}[];
    averageWaiting:number;averageTurnaround:number;makespan:number;utilizationPercent:number;
  };
};
export type MemoryResult = {
  kind:'memory';
  data:{algorithm:string;capacity:number;references:number[];
    steps:{index:number;page:number;hit:boolean;evicted:number|null;frames:number[]}[];
    hits:number;faults:number;hitRatio:number};
};
export type LabResult = ScheduleResult|MemoryResult|null;
function parseJobs(input:string){
  return input.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(line=>{
    const pieces=line.split(/[,\s]+/).map(Number);
    if(pieces.length<2||pieces.length>3||pieces.some(n=>!Number.isFinite(n)))throw Error('Each row needs arrival, burst, optional priority');
    return {arrival:pieces[0],burst:pieces[1],priority:pieces[2]??0};
  });
}
function parsePages(input:string){
  return input.trim().split(/[\s,]+/).map(Number);
}
function MetricTrend({values,label,unit}: {values:number[];label:string;unit:string}) {
  const max=Math.max(1,...values);
  const points=values.length===1?[{x:0,y:40},{x:120,y:40}]:
    values.map((value,index)=>({x:(index/(values.length-1))*120,y:40-(value/max)*35}));
  const path=points.map(point=>point.x.toFixed(2)+','+point.y.toFixed(2)).join(' ');
  return <div className="metric-trend">
    <div><strong>{label}</strong><span>Last {values.length} samples · {unit}</span></div>
    <svg viewBox="0 0 120 45" preserveAspectRatio="none" role="img" aria-label={label+' sparkline'}>
      <polyline points={path} fill="none" stroke="#3d7ad5" strokeWidth="2" strokeLinejoin="round"/>
    </svg>
  </div>;
}
const labels:Record<string,string>={fcfs:'First-Come, First-Served',sjf:'Shortest Job First',srtf:'Shortest Remaining Time First',rr:'Round Robin',priority:'Non-preemptive priority'};
export function OsPanel({metrics,result,runScheduler,runMemory,resources,policy,onPolicy,suspend}:{
  metrics:ProcessMetric[];result:LabResult;
  resources:ResourceRow[];policy:ResourcePolicy;onPolicy:(enabled:boolean)=>void;suspend:()=>void;
  runScheduler:(jobs:{arrival:number;burst:number;priority:number}[],algorithm:string,quantum:number)=>void;
  runMemory:(references:number[],frames:number,algorithm:string)=>void;
}){
  const [tab,setTab]=useState<'process'|'scheduler'|'memory'>('process');
  const [jobs,setJobs]=useState('0, 6, 2\n1, 4, 1\n3, 2, 3\n5, 3, 2');
  const [algorithm,setAlgorithm]=useState('rr');
  const [quantum,setQuantum]=useState(2);
  const [pages,setPages]=useState('7,0,1,2,0,3,0,4,2,3,0,3,2');
  const [capacity,setCapacity]=useState(3);
  const [replacement,setReplacement]=useState('lru');
  const [error,setError]=useState<string|null>(null);
  const totalMemory=useMemo(()=>metrics.reduce((s,m)=>s+(m.memoryBytes||0),0),[metrics]);
  const [samples,setSamples]=useState<{cpu:number;memory:number}[]>([]);
  useEffect(()=>{
    if (!metrics.length) return;
    setSamples(previous=>[...previous.slice(-39),{
      cpu:metrics.reduce((sum,m)=>sum+(m.cpuPercent||0),0),
      memory:metrics.reduce((sum,m)=>sum+(m.memoryBytes||0),0)/1048576
    }]);
  },[metrics]);
  const fmtMemory=(n:number)=>n>=1073741824?(n/1073741824).toFixed(2)+' GB':(n/1048576).toFixed(1)+' MB';
  const onSchedule=()=>{try{setError(null);runScheduler(parseJobs(jobs),algorithm,quantum);}catch(e){setError(String(e));}};
  const onMemory=()=>{try{setError(null);runMemory(parsePages(pages),capacity,replacement);}catch(e){setError(String(e));}};
  return <div className="side-section os-panel">
    <TabResourcePanel rows={resources} policy={policy} toggle={onPolicy} suspend={suspend}/>
    <div className="lab-intro"><span className="lab-logo"><Cpu size={20}/></span><div>
      <strong>Operating Systems Explorer</strong><small>Live process telemetry + simulated algorithms</small></div></div>
    <div className="os-tabs">
      <button className={tab==='process'?'active':''} onClick={()=>setTab('process')}><Activity size={13}/> Processes</button>
      <button className={tab==='scheduler'?'active':''} onClick={()=>setTab('scheduler')}><Cpu size={13}/> Scheduling</button>
      <button className={tab==='memory'?'active':''} onClick={()=>setTab('memory')}><Layers size={13}/> Memory</button>
    </div>
    {tab==='process'&&<>
      <div className="panel-metrics">
        <div><strong>{metrics.length}</strong><span>App processes</span></div>
        <div><strong>{fmtMemory(totalMemory)}</strong><span>Working set total</span></div>
        <div><strong>{metrics.reduce((s,m)=>s+(m.cpuPercent||0),0).toFixed(1)}%</strong><span>CPU total*</span></div>
      </div>
      <p className="exp-footnote">Measured from Electron/Chromium every 1.5 seconds. CPU percentages are interval samples and may exceed 100% across processes/cores; working-set measurements may double-count shared pages.</p>
      {samples.length>1&&<div className="metric-trends">
        <MetricTrend values={samples.map(s=>s.cpu)} label="CPU usage trend" unit="% across app processes"/>
        <MetricTrend values={samples.map(s=>s.memory)} label="Working-set trend" unit="MB across app processes"/>
      </div>}
      <div className="process-table">
        <div className="process-table-header"><span>Process / PID</span><span>CPU %</span><span>Memory</span></div>
        {metrics.map((m,i)=><div key={m.pid+'-'+i} className="process-row">
          <span><strong>{m.serviceName||m.type}</strong><small>PID {m.pid} · {m.type}</small></span>
          <b>{m.cpuPercent===null?'—':m.cpuPercent.toFixed(1)}</b>
          <b>{m.memoryBytes===null?'—':fmtMemory(m.memoryBytes)}</b>
        </div>)}
      </div>
      {metrics.length===0&&<div className="query-skeleton"><Skeleton height={14} width="60%"/>{Array.from({length:5},(_,i)=><div key={i}><Skeleton height={14} width="45%"/><Skeleton height={12} width="19%"/><Skeleton height={12} width="19%"/></div>)}</div>}
    </>}
    {tab==='scheduler'&&<>
      <p className="lab-copy">Our own deterministic CPU scheduling simulator. Each line defines <strong>arrival time, burst length, priority</strong>. A lower priority number runs first.</p>
      <label className="field-label">Processes
        <textarea rows={5} value={jobs} onChange={e=>setJobs(e.target.value)} spellCheck={false}/>
      </label>
      <div className="form-split">
        <label className="field-label">Scheduling algorithm
          <select value={algorithm} onChange={e=>setAlgorithm(e.target.value)}>
            {Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {algorithm==='rr'&&<label className="field-label">Quantum
          <input type="number" min="1" max="30" value={quantum} onChange={e=>setQuantum(Number(e.target.value))}/>
        </label>}
      </div>
      <button className="primary-action" onClick={onSchedule}><Play size={15}/> Simulate scheduling</button>
      {result?.kind==='scheduler'&&<div className="sim-result">
        <div className="section-label"><Rows3 size={14}/> Gantt chart — {labels[result.data.algorithm]}</div>
        <div className="gantt-chart">{result.data.timeline.map((s,i)=><div key={i}
          className={'gantt-segment '+(s.id==='idle'?'gantt-idle':'')}
          style={{flexGrow:s.end-s.start}} title={s.id+': '+s.start+'–'+s.end}>
          <strong>{s.id}</strong><span>{s.start}–{s.end}</span>
        </div>)}</div>
        <div className="panel-metrics">
          <div><strong>{result.data.averageWaiting}</strong><span>Avg. waiting</span></div>
          <div><strong>{result.data.averageTurnaround}</strong><span>Avg. turnaround</span></div>
          <div><strong>{result.data.utilizationPercent}%</strong><span>CPU utilization</span></div>
        </div>
        <div className="sim-table-wrap"><table className="sim-table"><thead><tr><th>PID</th><th>Arrival</th><th>Burst</th><th>Wait</th><th>TAT</th></tr></thead>
          <tbody>{result.data.results.map(j=><tr key={j.id}><td>{j.id}</td><td>{j.arrival}</td><td>{j.burst}</td><td>{j.waiting}</td><td>{j.turnaround}</td></tr>)}</tbody></table></div>
        <p className="exp-footnote">Simulated CPU time units; not a trace of the actual Windows/Linux/macOS scheduler.</p>
      </div>}
    </>}
    {tab==='memory'&&<>
      <p className="lab-copy">Handwritten page replacement simulator showing frame contents after every reference. Compare FIFO, LRU and Optimal.</p>
      <label className="field-label">Page-reference string
        <textarea rows={3} value={pages} onChange={e=>setPages(e.target.value)} spellCheck={false}/>
      </label>
      <div className="form-split">
        <label className="field-label">Strategy
          <select value={replacement} onChange={e=>setReplacement(e.target.value)}>
            <option value="fifo">FIFO</option><option value="lru">LRU</option><option value="optimal">Optimal (offline)</option>
          </select>
        </label>
        <label className="field-label">Frames
          <input type="number" min="1" max="10" value={capacity} onChange={e=>setCapacity(Number(e.target.value))}/>
        </label>
      </div>
      <button className="primary-action" onClick={onMemory}><Play size={15}/> Simulate page replacement</button>
      {result?.kind==='memory'&&<div className="sim-result">
        <div className="section-label"><HardDrive size={14}/> {result.data.algorithm.toUpperCase()} results</div>
        <div className="panel-metrics">
          <div><strong>{result.data.faults}</strong><span>Page faults</span></div>
          <div><strong>{result.data.hits}</strong><span>Page hits</span></div>
          <div><strong>{result.data.hitRatio}%</strong><span>Hit ratio</span></div>
        </div>
        <div className="frame-steps">{result.data.steps.map(step=><div key={step.index} className="frame-step">
          <div className="frame-label">#{step.index+1} · {step.page}</div>
          <div className="frame-blocks">{Array.from({length:result.data.capacity},(_,i)=>
            <span key={i}>{step.frames[i]??'—'}</span>)}</div>
          <strong className={step.hit?'hit':'fault'}>{step.hit?'HIT':'FAULT'}</strong>
          {step.evicted!==null&&<small>evicted {step.evicted}</small>}
        </div>)}</div>
        <p className="exp-footnote">Simulated pages and frame references. Optimal uses future references, so it is a theoretical benchmark, not a deployable online replacement policy.</p>
      </div>}
    </>}
    {error&&<div className="lab-error" role="alert">{error}</div>}
    <p className="privacy-note"><Settings2 size={12}/> Process telemetry is local and read-only. Scheduling and page replacement operate on supplied example workloads.</p>
  </div>;
}
