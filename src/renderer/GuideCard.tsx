import {useState} from 'react';
import {BookOpen,Check,ChevronDown,ChevronRight,Lightbulb} from 'lucide-react';

export type GuideTopic='privacy'|'network'|'performance'|'experiments'|'os'|'sql'|'workspace'|'bookmarks'|'history'|'downloads'|'settings';

type ModuleGuide={purpose:string;steps:string[];glossary:{word:string;meaning:string}[];warning?:string};
export const MODULE_GUIDES:Record<GuideTopic,ModuleGuide>={
 privacy:{
  purpose:'Inspect this site’s HTTPS status, blocked-tracker count and an optional small built-in tracker-domain filter.',
  steps:['Open any HTTPS website and click the shield beside the address bar.','Read the site name, connection status and current blocked count.','Optionally enable basic tracker blocking for that site and reload it. Turn off if the site stops working.'],
  glossary:[{word:'HTTPS',meaning:'The site uses an encrypted transport connection; this does not guarantee the site itself is trustworthy.'},
  {word:'Known trackers',meaning:'A limited built-in list of third-party telemetry domains, not a complete adblocking engine.'},
  {word:'Blocked count',meaning:'The number of requests actually cancelled by this optional filter in the active tab.'}],
  warning:'This is not Brave Shields, complete fingerprinting protection, full content filtering or a comprehensive security product.'
 },
 network:{
  purpose:'Inspect the real HTTP requests from this tab and reconstruct approximate initiator relationships using a bounded dependency graph.',
  steps:['Open a website and keep Network X-Ray open. Reload once to capture its initial requests.','Click any request row to open its details drawer. Check the URL, method, status, duration, size and safe response headers.','Use Fetch/XHR for APIs, Images for photos, Errors for failed requests and CORS for automatic OPTIONS preflight checks.'],
  glossary:[
   {word:'GET / POST',meaning:'GET retrieves a resource; POST normally submits data, often to an API.'},
   {word:'OPTIONS / CORS preflight',meaning:'An automatic browser check asking if a cross-origin request is allowed. It is unrelated to any CLI named Preflight.'},
   {word:'200 / 204',meaning:'200 means successful response; 204 means success with no response body.'},
   {word:'304',meaning:'The server indicates a previously cached copy remains valid.'},
   {word:'404 / 500',meaning:'404 is not found; 500 signals a server-side error.'},
   {word:'Transferred',meaning:'Encoded bytes observed for captured requests, not necessarily all memory or page size.'},
   {word:'Response headers',meaning:'Safe metadata such as content-type and cache-control; request bodies and authorization secrets are intentionally not collected.'}
  ],warning:'The inspector only captures activity while enabled. It does not monitor your computer or terminal.'
 },
 performance:{
  purpose:'Measure real navigation and rendering milestones from the current Chromium tab, without running a network experiment.',
  steps:['Open a site such as wikipedia.org and click Reload and measure.','Compare First response byte with First contentful paint and DOM ready to see whether network waiting or rendering dominates.','Check the same site in Chrome; test first load and reload separately.'],
  glossary:[
   {word:'TTFB',meaning:'Time from navigation start until the first byte of the main response.'},
   {word:'First contentful paint',meaning:'Time until the browser paints text or an image.'},
   {word:'DOM ready',meaning:'Time until the HTML document is parsed and DOMContentLoaded fires.'},
   {word:'Load event',meaning:'Time until the main document load event, which may wait for images or scripts.'},
   {word:'DNS / TLS',meaning:'Domain name lookup and encrypted connection setup. Missing values often mean a reused connection.'},
   {word:'Total elapsed',meaning:'Our observed navigation lifecycle time. It may differ from page load event timing.'}
  ],warning:'A long page-load event does not necessarily mean the site was unusable for that entire time.'
 },
 experiments:{
  purpose:'Compare actual Chromium loads, or run an independently compiled C++17 loopback HTTP transport test.',
  steps:['Open a website and select Cache comparison or Network profiles.','Run the experiment. The website reloads twice automatically; avoid interacting with it during measurement.','Compare milliseconds, transferred bytes, cache hits and errors. Repeat once because web content varies.'],
  glossary:[
   {word:'Forced reload',meaning:'Requests resources without relying on normal HTTP cache reuse.'},
   {word:'Normal reload',meaning:'Allows normal caching. If resources are cacheable, fewer bytes may transfer.'},
   {word:'Fast/Slow 3G',meaning:'Chromium DevTools simulated latency and bandwidth; not a real cellular connection.'},
   {word:'Delta',meaning:'Difference between the second and first pass; negative time means the second pass was faster.'}
  ],warning:'This intentionally reloads the active page. Save your form data before running.'
 },
 os:{
  purpose:'Inspect Chromium processes, optionally suspend idle tabs, and separately simulate CPU scheduling and paging.',
  steps:['Processes: read CPU usage, process IDs and working-set memory. These are real Electron measurements.','Scheduling: switch tabs, use the sample arrival/burst/priority rows, select Round Robin and run. Inspect the Gantt chart and waiting times.','Memory: run FIFO, LRU or Optimal on the page-reference string. Compare page faults and hits.'],
  glossary:[
   {word:'Process / PID',meaning:'A real operating-system process and its identifier.'},
   {word:'Burst time',meaning:'Amount of CPU time a simulated job requires.'},
   {word:'Quantum',meaning:'Maximum consecutive CPU time given to a Round Robin process.'},
   {word:'Gantt chart',meaning:'Simulated timeline showing when each process runs.'},
   {word:'Page fault',meaning:'Requested page is not in the available simulated frames and must be loaded.'},
   {word:'LRU / FIFO',meaning:'Least Recently Used removes the least recently accessed page; FIFO removes the oldest-loaded page.'}
  ],warning:'Process telemetry is live. Scheduler and page-replacement results are educational simulations, not your actual Windows scheduler.'
 },
 sql:{
  purpose:'Parse SELECT into an original abstract syntax tree, then execute it using an isolated SQLite/WASM demo database.',
  steps:['Choose Join to load an example SELECT; press Execute SQL and inspect the returned rows.','Read the SQLite query plan below the result: SCAN usually reads many rows; SEARCH ... USING INDEX indicates index-assisted access.','Run the index benchmark and compare real indexed and unindexed timings. Save findings to Workspace.'],
  glossary:[
   {word:'SELECT',meaning:'Fetches rows from the demo database without changing it.'},
   {word:'JOIN',meaning:'Combines rows from related tables, such as employees and departments.'},
   {word:'GROUP BY',meaning:'Groups rows for aggregate functions such as COUNT or AVG.'},
   {word:'EXPLAIN QUERY PLAN',meaning:'Asks SQLite how it plans to execute a query; this is not the query result itself.'},
   {word:'Index',meaning:'A lookup structure that can reduce how many rows SQLite scans.'},
   {word:'Execution time',meaning:'Measured on your computer in SQLite/Wasm; results vary between runs.'}
  ],warning:'This is an isolated seeded demo database, not IMDb’s or your browsing-history database. Queries are read-only.'
 },
 workspace:{
  purpose:'Collect measurements from the labs, write your observations and export a readable Markdown engineering report.',
  steps:['First run a Network experiment, SQL benchmark or OS simulation.','Return here, choose the source module, give your report a title and write what you observed.','Save it, open the saved card, then Export Markdown to your chosen folder.'],
  glossary:[
   {word:'Snapshot',meaning:'A saved copy of the measurement at a particular moment.'},
   {word:'Markdown',meaning:'A plain-text document format that can be read in VS Code, GitHub or most editors.'}
  ],warning:'Reports are local; they are not automatically synced online.'
 },
 bookmarks:{
  purpose:'Save and revisit useful websites without typing their addresses again.',
  steps:['Open a website and select the star in the address bar.','Open Bookmarks to visit or delete a saved page.','Use the browser menu to export bookmarks as JSON or import your backup.'],
  glossary:[{word:'Bookmark',meaning:'A saved URL and page title.'}]
 },
 history:{
  purpose:'Find websites you visited earlier in this local browser profile.',
  steps:['Browse two or three webpages.','Open History and select a saved entry to revisit it.','Use Settings to clear browsing history when needed.'],
  glossary:[{word:'History',meaning:'Records of sites visited within this browser profile, stored locally.'}]
 },
 downloads:{
  purpose:'Review files downloaded with Layer One and their completion state.',
  steps:['Click a downloadable file on a webpage.','Choose its destination through the native Windows Save dialog.','Open Downloads to inspect the recorded file and status.'],
  glossary:[{word:'Completed',meaning:'The browser finished transferring the file.'},{word:'Cancelled',meaning:'The transfer was interrupted or cancelled.'}]
 },
 settings:{
  purpose:'Customize Layer One’s appearance, search provider, session restoration and browsing data.',
  steps:['Pick Light, Dark or System in Appearance.','Set your preferred search engine and optional bookmark bar.','Use Privacy and data to select exactly which local data categories you want to clear.'],
  glossary:[{word:'Search engine',meaning:'The service that receives plain-text searches from the address bar.'},{word:'Site data',meaning:'Cookies and other browser storage websites may save on your device.'}],
  warning:'Layer One is an educational alpha and is not a security-audited replacement for a mainstream browser.'
 }
};
export function GuideCard({topic}:{topic:GuideTopic}){
 const guide=MODULE_GUIDES[topic];
 const key='layer-one-guide-closed-'+topic;
 const [open,setOpen]=useState(()=>{try{return window.localStorage.getItem(key)!=='1';}catch{return true;}});
 const [checked,setChecked]=useState<number[]>([]);
 const toggleOpen=()=>{setOpen(value=>{try{window.localStorage.setItem(key,value?'1':'0');}catch{}return !value;});};
 return <section className={'guide-card '+(open?'expanded':'')} aria-label={'Quick start guide for '+topic}>
  <button className="guide-head" onClick={toggleOpen} aria-expanded={open}>
   <span className="guide-icon"><BookOpen size={16}/></span>
   <span><strong>New here? Start with this</strong><small>How it works · 3 things to try · Definitions</small></span>
   {open?<ChevronDown size={16}/>:<ChevronRight size={16}/>}
  </button>
  {open&&<div className="guide-body">
   <p className="guide-purpose">{guide.purpose}</p>
   <div className="guide-section-label"><Lightbulb size={14}/> Try it yourself</div>
   <div className="guide-checklist">{guide.steps.map((step,index)=><label key={index}>
    <input type="checkbox" checked={checked.includes(index)} onChange={e=>setChecked(current=>e.target.checked?[...current,index]:current.filter(i=>i!==index))}/>
    <span className="guide-check-indicator">{checked.includes(index)&&<Check size={12}/>}</span>
    <span>{step}</span>
   </label>)}</div>
   {checked.length===guide.steps.length&&<p className="guide-complete"><Check size={14}/> You tried all three steps.</p>}
   <details className="guide-glossary"><summary>What do these terms mean? <span>({guide.glossary.length})</span></summary>
    <dl>{guide.glossary.map(entry=><div key={entry.word}><dt>{entry.word}</dt><dd>{entry.meaning}</dd></div>)}</dl>
   </details>
   {guide.warning&&<p className="guide-warning">{guide.warning}</p>}
  </div>}
 </section>;
}
