import {Activity, ArrowDownToLine, Clock3, Gauge, Globe2, RotateCw, Server, Wifi, Zap} from 'lucide-react';
import {Skeleton} from './ui/Primitives';

export type NavigationTiming={
 phase:'idle'|'loading'|'loaded'|'failed';
 elapsedMs:number|null;host:string;
 dnsMs:number|null;tcpMs:number|null;tlsMs:number|null;ttfbMs:number|null;
 domContentLoadedMs:number|null;pageLoadMs:number|null;firstContentfulPaintMs:number|null;
};
type Props={timing:NavigationTiming|null;url:string;loading:boolean;reload:()=>void};
const format=(value:number|null)=>value===null?'Not recorded':value>=1000?(value/1000).toFixed(2)+' s':value+' ms';
const grade=(value:number|null)=>value===null?'unknown':value<1000?'fast':value<3000?'moderate':'slow';
export function PerformancePanel({timing,url,loading,reload}:Props){
 const hasPage=/^https?:\/\//.test(url);
 const total=timing?.elapsedMs??null;
 const status=timing?.phase==='loading'?'Loading':timing?.phase==='failed'?'Failed':timing?.phase==='loaded'?'Measured':'Ready';
 const isSlow=total!==null && total>=3000;
 const context= !hasPage?'Open a webpage to capture real navigation timing.':
   !timing||timing.phase==='idle'?'Reload this page to collect timings.':
   timing.phase==='loading'?'The page is still loading. This timer starts at navigation, not application startup.':
   isSlow && timing.ttfbMs!==null && timing.ttfbMs>=1500?
      'The first response byte arrived late. Check the network path, server latency or DNS timings.':
   isSlow && timing.ttfbMs!==null && timing.ttfbMs<800?
      'The initial response was relatively quick. JavaScript, assets or page rendering may account for more of the delay.':
   'These are timings observed in Layer One. Compare with Chrome using the same site and network conditions.';
 const entries=[
  {name:'First response byte',value:timing?.ttfbMs??null,icon:<Server size={16}/>,info:'Time until the main document starts responding; includes connection and server waiting.'},
  {name:'First contentful paint',value:timing?.firstContentfulPaintMs??null,icon:<Zap size={16}/>,info:'First visible text or image, if Chromium reported a paint entry.'},
  {name:'DOM content ready',value:timing?.domContentLoadedMs??null,icon:<Activity size={16}/>,info:'The HTML document has been parsed. Not necessarily fully interactive.'},
  {name:'Page load event',value:timing?.pageLoadMs??null,icon:<ArrowDownToLine size={16}/>,info:'The main frame load event; third-party requests may continue afterward.'}
 ];
 const connection=[
  {name:'DNS lookup',value:timing?.dnsMs??null,icon:<Globe2 size={16}/>},
  {name:'TCP connection',value:timing?.tcpMs??null,icon:<Wifi size={16}/>},
  {name:'TLS handshake',value:timing?.tlsMs??null,icon:<Gauge size={16}/>}
 ];
 return <div className="side-section perf-panel">
  <div className="lab-intro"><span className="lab-logo"><Gauge size={21}/></span>
    <div><strong>Page Performance</strong><small>Measured from the active Chromium tab</small></div></div>
  <div className="perf-hero">
   <div className="perf-hero-head"><span><span className={'perf-live-dot '+(loading?'pulse':'')}/>{status}</span><small title={url}>{timing?.host||'No active website'}</small></div>
   <div className="perf-big-number">{total===null?'—':(total/1000).toFixed(2)}<span>{total===null?'':' s'}</span></div>
   <div className="perf-total-label">Elapsed since navigation started</div>
   {loading&&<div className="perf-skeleton"><Skeleton height={6} width="80%"/></div>}
   <div className={'perf-assessment '+grade(total)}>{context}</div>
   <button className="primary-action perf-reload" disabled={!hasPage||loading} onClick={reload}><RotateCw size={15}/> Reload and measure</button>
  </div>
  <div className="perf-section-title"><Clock3 size={16}/> Document milestones</div>
  <div className="perf-metrics">{entries.map(entry=><div key={entry.name} className="perf-metric">
    <span className="perf-metric-icon">{entry.icon}</span>
    <span className="perf-metric-copy"><strong>{entry.name}</strong><small>{entry.info}</small></span>
    <strong className="perf-metric-value">{format(entry.value)}</strong>
  </div>)}</div>
  <div className="perf-section-title"><Wifi size={16}/> Connection setup</div>
  <div className="perf-connect">{connection.map(entry=><div key={entry.name}>
    {entry.icon}<span>{entry.name}</span><strong>{format(entry.value)}</strong>
  </div>)}</div>
  <p className="privacy-note">A missing measurement may mean a reused connection, a cached response, or browser timing restrictions. These values are obtained from page navigation/paint timing and do not require Network X-Ray to be open.</p>
  <div className="perf-advice"><strong>To compare fairly</strong><p>Open the same page in Chrome and Layer One, with similar cache conditions. Compare the first visit and reload separately. Network X-Ray itself can add overhead, so measure with it closed first.</p></div>
 </div>;
}