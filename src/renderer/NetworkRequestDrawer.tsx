import {useEffect,useState} from 'react';
import {ArrowLeft,Check,Clipboard,Clock3,FileCode2,Info,ShieldCheck,Timer,Wifi} from 'lucide-react';
export type RequestDetailsRecord={
 id:string;url:string;method:string;type:string;status:number|null;mimeType:string;protocol:string;
 fromDiskCache:boolean;fromServiceWorker:boolean;size:number;durationMs:number|null;
 state:string;headers:Record<string,string>;requestHeaders:Record<string,string>;error?:string;redirectCount:number;
};
function bytes(n:number){return n>=1048576?(n/1048576).toFixed(2)+' MB':n>=1024?(n/1024).toFixed(1)+' KB':n+' B';}
export function statusExplanation(status:number|null,error?:string){
 if(error)return 'Chromium reported a network failure: '+error+'. It may be caused by network connectivity, DNS, TLS or the server.';
 if(status===null)return 'A response has not been reported yet. The request may still be loading.';
 if(status>=200&&status<300)return status===204?'Successful request, with no response body. Often used for CORS checks.':'Success: the server accepted the request.';
 if(status===304)return 'Not modified: Chromium can use a cached copy of the resource.';
 if(status>=300&&status<400)return 'Redirect: the browser is instructed to load a different URL.';
 if(status===401)return 'Authentication required: the server expects valid login credentials.';
 if(status===403)return 'Forbidden: the server refuses access to this resource.';
 if(status===404)return 'Not found: the requested resource does not exist at this address.';
 if(status===429)return 'Too many requests: the server is rate-limiting this client.';
 if(status>=400&&status<500)return 'Client error: the request could not be fulfilled.';
 if(status>=500)return 'Server error: the server could not complete the request.';
 return 'An HTTP status returned by the server.';
}
function resourceExplanation(item:RequestDetailsRecord){
 if(item.method==='OPTIONS'||item.type==='Preflight')return 'This is a CORS preflight. Before sending certain cross-origin requests, Chromium asks the destination whether the method and headers are allowed. It is not traffic from any separate Preflight project.';
 switch(item.type){
  case 'Document':return 'This is a web document, usually the HTML that defines a page.';
  case 'Script':return 'JavaScript code requested by the page, often used for interactive behavior.';
  case 'Stylesheet':return 'A CSS stylesheet controlling the page layout, colors and typography.';
  case 'Image':return 'An image resource. Large images can increase transfer size and delay visual completeness.';
  case 'Fetch':case 'XHR':return 'An application data request, often made by JavaScript to a REST or GraphQL endpoint.';
  case 'Font':return 'A font loaded by the page to render text.';
  case 'Media':return 'Audio or video resource requested by the page.';
  default:return 'A resource requested by the page or its dependencies. The browser reported its type as '+item.type+'.';
 }
}
const explain=(item:RequestDetailsRecord)=>resourceExplanation(item);
export function NetworkRequestDrawer({item,onClose}: {item:RequestDetailsRecord;onClose:()=>void}){
 const [tab,setTab]=useState<'overview'|'headers'|'timing'>('overview');
 const [copied,setCopied]=useState(false);
 useEffect(()=>{setTab('overview');setCopied(false);},[item.id]);
 useEffect(()=>{
  const listener=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.stopPropagation();onClose();}};
  window.addEventListener('keydown',listener);
  return ()=>window.removeEventListener('keydown',listener);
 },[onClose]);
 const domain=(()=>{try{return new URL(item.url).hostname;}catch{return 'Unknown host';}})();
 const failed=item.status!==null&&item.status>=400||item.state==='failed';
 const meta=[['Method',item.method],['Status code',String(item.status??'Pending')],['Domain',domain],
  ['Resource type',item.type],['Protocol',item.protocol||'Not reported'],['MIME type',item.mimeType||'Not reported'],
  ['Transfer size',bytes(item.size)],['Request time',item.durationMs===null?'Still loading':item.durationMs+' ms'],
  ['Cache',item.fromDiskCache?'Disk cache':item.fromServiceWorker?'Service worker':'Not reported'],
  ['Redirect count',String(item.redirectCount)]];
 return <div className="request-drawer" role="region" aria-label={'Details for '+domain}>
  <div className="request-drawer-top">
   <button className="request-drawer-back" onClick={onClose} aria-label="Back to requests"><ArrowLeft size={16}/> All requests</button>
   <button className="request-drawer-close" onClick={onClose} aria-label="Close request details">Close</button>
  </div>
  <div className="request-drawer-title">
   <span className="request-drawer-resource"><FileCode2 size={18}/></span>
   <div><strong>{domain}</strong><small>{item.method==='OPTIONS'?'CORS preflight':item.type+' resource'}</small></div>
   <span className={'request-drawer-status '+(failed?'is-error':'')}>{item.status??item.state}</span>
  </div>
  <div className="request-drawer-url"><span title={item.url}>{item.url}</span>
   <button onClick={()=>{void navigator.clipboard.writeText(item.url).then(()=>setCopied(true)).catch(()=>setCopied(false));}} aria-label="Copy sanitized request URL">{copied?<Check size={15}/>:<Clipboard size={15}/>} {copied?'Copied':'Copy'}</button>
  </div>
  <div className="request-drawer-tabs" role="tablist" aria-label="Request details">
   {(['overview','headers','timing'] as const).map(name=><button role="tab" aria-selected={tab===name} key={name}
     className={tab===name?'active':''} onClick={()=>setTab(name)}>{name==='overview'?'Overview':name==='headers'?'Headers':'Timing'}</button>)}
  </div>
  <div className="request-drawer-scroll">
  {tab==='overview'&&<>
   <div className="request-explain-card"><Info size={17}/><div><strong>What is this request?</strong><p>{explain(item)}</p></div></div>
   <div className={'request-explain-card '+(failed?'is-error':'')}><ShieldCheck size={17}/><div><strong>What does {item.status??'pending'} mean?</strong><p>{statusExplanation(item.status,item.error)}</p></div></div>
   <h3 className="request-drawer-heading">Request information</h3>
   <dl className="request-details-grid">{meta.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </>}
  {tab==='headers'&&<>
   <div className="request-explain-card"><ShieldCheck size={17}/><div><strong>Only safe request and response metadata is shown</strong>
    <p>Layer One intentionally does not record cookies, authorization tokens, request bodies, raw API payloads, or sensitive URL query parameters.</p></div></div>
   <h3 className="request-drawer-heading">Request headers (safe subset)</h3>
   {Object.keys(item.requestHeaders||{}).length===0?<p className="request-empty">No allowlisted request headers available.</p>:
     <dl className="request-header-list">{Object.entries(item.requestHeaders).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}
   <h3 className="request-drawer-heading">Response headers</h3>
   {Object.keys(item.headers).length===0?<p className="request-empty">No allowlisted response headers are available for this request.</p>:
     <dl className="request-header-list">{Object.entries(item.headers).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}
   <p className="request-note">For full, sensitive debugging, use Chromium DevTools intentionally. This learning panel displays a privacy-conscious subset.</p>
  </>}
  {tab==='timing'&&<>
   <div className="request-explain-card"><Timer size={17}/><div><strong>How long did it take?</strong>
     <p>The observed request duration is {item.durationMs===null?'not complete yet':item.durationMs+' ms'}. This is not the total webpage loading time.</p></div></div>
   <dl className="request-details-grid"><div><dt>Request duration</dt><dd>{item.durationMs===null?'Pending':item.durationMs+' ms'}</dd></div>
     <div><dt>Transferred bytes</dt><dd>{bytes(item.size)}</dd></div>
     <div><dt>Protocol</dt><dd>{item.protocol||'Unknown'}</dd></div>
     <div><dt>Cache source</dt><dd>{item.fromDiskCache?'Disk':item.fromServiceWorker?'Service worker':'Not reported'}</dd></div></dl>
   <div className="request-timing-visual"><Clock3 size={16}/><span>Resource request lifetime</span>
    <div><span style={{width:'100%'}}/></div><strong>{item.durationMs===null?'Loading':item.durationMs+' ms'}</strong></div>
   <p className="request-note"><Wifi size={14}/> This version captures request-level duration, not every DNS/TCP/TLS phase for individual resources. Open Page Performance for main-document timing milestones.</p>
  </>}
  </div>
 </div>;
}
