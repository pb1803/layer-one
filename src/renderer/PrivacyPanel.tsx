import {Globe2,Shield,ShieldCheck,ShieldOff,LockKeyhole,AlertTriangle,CheckCircle2,Info,RefreshCcw} from 'lucide-react';
import {Toggle} from './ui/Primitives';
export type ProtectionState={domain:string;enabled:boolean;blocked:number;https:boolean;supported:boolean;knownRules:number};
export function PrivacyPanel({state,onToggle,reload}:{
 state:ProtectionState;onToggle:(enabled:boolean)=>void;reload:()=>void;
}){
 return <div className="side-section privacy-panel">
  <div className="lab-intro"><span className="lab-logo"><ShieldCheck size={20}/></span>
   <div><strong>Site controls</strong><small>Privacy and connection information</small></div></div>
  <div className="privacy-site-card">
   <div className="privacy-site-header"><span className="privacy-site-icon"><Globe2 size={19}/></span>
     <div><strong>{state.domain||'New tab'}</strong><small>{state.https?'HTTPS connection':'No HTTPS connection to inspect'}</small></div>
     {state.https?<LockKeyhole size={17}/>:<AlertTriangle size={17}/>}
   </div>
   <div className="privacy-blocked"><strong>{state.blocked}</strong><span>known tracker requests blocked<br/><small>in this tab since its last navigation</small></span></div>
  </div>
  <section className="privacy-control-card"><div className="privacy-control-title">{state.enabled?<ShieldCheck size={19}/>:<ShieldOff size={19}/>}<strong>Basic tracker blocking</strong></div>
    <p>Optional protection against a small built-in list of known third-party tracking hosts. This is a real request blocker, but it is not a complete ad blocker or Brave Shields.</p>
    <Toggle checked={state.enabled} onChange={onToggle} label="Block known trackers for this website"
      description={state.enabled?'Enabled for this site. Reload to apply to all new requests.':'Disabled for this site. Turn on to block matching third-party requests.'}/>
    <button className="privacy-reload" onClick={reload} disabled={!state.supported}><RefreshCcw size={15}/> Reload website</button>
  </section>
  <section className="privacy-status-grid">
   <div><CheckCircle2 size={17}/><strong>Remote pages sandboxed</strong><small>Node.js is disabled for websites.</small></div>
   <div><Shield size={17}/><strong>Device permissions denied</strong><small>Camera, microphone and location access are denied in this alpha.</small></div>
   <div><Info size={17}/><strong>Basic domain filtering</strong><small>{state.knownRules} tracker domain rules included; no fingerprinting protection.</small></div>
  </section>
  <p className="privacy-note">Inspired by the clarity of Brave's site controls—not a replica of Brave's security engine. Tracking hosts that aren't in this small list are not blocked. Some websites may stop working if their dependencies are filtered. This browser is still an educational alpha.</p>
 </div>;
}
