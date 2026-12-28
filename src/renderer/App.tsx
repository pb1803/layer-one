import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {PerformancePanel, type NavigationTiming} from './PerformancePanel';
import {GuideCard, type GuideTopic} from './GuideCard';
import {NetworkRequestDrawer} from './NetworkRequestDrawer';
import {PrivacyPanel,type ProtectionState} from './PrivacyPanel';
import {DependencyGraphPanel,type GraphResult, type NativeState,type ResourcePolicy,type ResourceRow} from './SystemsPanels';
import {HelpCenterPanel} from './HelpCenterPanel';
import * as Tooltip from '@radix-ui/react-tooltip';
import {IconAction,Skeleton,Menu} from './ui/Primitives';
import {CommandMenu} from './CommandMenu';
import {NewTabPage} from './NewTabPage';
import {SettingsPanel, type Preferences} from './SettingsPanel';
const TooltipProvider=Tooltip.Provider;
import { ExperimentsPanel, type Comparison, type ExperimentState } from './ExperimentsPanel';
import { OsPanel, type LabResult, type ProcessMetric } from './OsPanel';
import { SqlPanel, type SqlState } from './SqlPanel';
import { WorkspacePanel, type SavedReport } from './WorkspacePanel';
import {
  ArrowLeft, ArrowRight, RotateCw, X, Plus, Search, Globe2, House, LockKeyhole,
  Code2, Command, AlertCircle, LoaderCircle, Star, History,
  Download, Trash2, Activity, Bookmark, PanelRightClose,
  ArrowUpRight, Database, FlaskConical, Cpu, FileText,
  PanelsTopLeft, VolumeX, MoreHorizontal, Copy, Settings2, ChevronDown, ChevronUp, BookOpen,
  Gauge, Maximize2, Minimize2, ShieldCheck, Shield, PanelLeftClose, PanelLeftOpen, CircleHelp
} from 'lucide-react';

type BrowserTab = { id: number; title: string; url: string; loading: boolean; canGoBack: boolean; canGoForward: boolean; error: string | null; muted:boolean; zoom:number; timing:NavigationTiming|null };
type BookmarkRecord = { url: string; title: string; added_at: number };
type VisitRecord = { id: number; url: string; title: string; visited_at: number };
type DownloadRecord = { id: number; filename: string; url: string; state: string; recorded_at: number };
type NetworkRecord = {
  id: string; url: string; method: string; type: string; status: number | null;
  mimeType: string; protocol: string; fromDiskCache: boolean; fromServiceWorker: boolean;
  size: number; durationMs: number | null; state: string; headers: Record<string,string>; requestHeaders:Record<string,string>;
  error?: string; redirectCount: number;
};
type PanelName = 'learn' | 'privacy' | 'network' | 'performance' | 'experiments' | 'os' | 'sql' | 'workspace' | 'settings' | 'bookmarks' | 'history' | 'downloads' | null;
type BrowserState = {
  tabs: BrowserTab[]; activeId: number | null; panel: PanelName; panelWidth:number;
  protection:ProtectionState;
  bookmarks: BookmarkRecord[]; history: VisitRecord[]; downloads: DownloadRecord[];
  network: NetworkRecord[];
  networkGraph:GraphResult|null; nativeState:NativeState; nativeAvailable:boolean;
  resourcePolicy:ResourcePolicy;tabResources:ResourceRow[];
  experiment: ExperimentState; experimentHistory: Comparison[];
  osMetrics: ProcessMetric[]; osLabResult: LabResult;
  sqlState: SqlState; reports: SavedReport[];
  preferences:Preferences;findState:{visible:boolean;query:string;matches:number;active:number};
  currentDownload:{filename:string;percent:number;state:string}|null;
  recentlyClosedCount:number;
  browserInfo:{version:string;engine:string;electron:string};
};
type CommandName =
  | 'new-tab' | 'close-tab' | 'activate-tab' | 'navigate' | 'back' | 'forward'
  | 'reload' | 'stop' | 'home' | 'toggle-devtools' | 'toggle-bookmark'
  | 'delete-bookmark' | 'clear-history' | 'open-panel' | 'clear-network'
  | 'start-experiment' | 'clear-experiments' | 'run-scheduler' | 'run-memory'
  | 'sql-query' | 'sql-benchmark' | 'save-report' | 'delete-report' | 'export-report'
  | 'set-preferences' | 'zoom' | 'find' | 'clear-browsing-data' | 'duplicate-tab' | 'toggle-mute' | 'get-page-details'
  | 'reopen-closed-tab' | 'export-bookmarks' | 'import-bookmarks' | 'capture-page' | 'reorder-tab' | 'toggle-panel-size' | 'set-site-protection' | 'run-native-probe' | 'suspend-background-tabs' | 'set-tab-policy';
interface Bridge {
  dispatch: (command: CommandName, payload?: Record<string, unknown>) => Promise<BrowserState>;
  getState: () => Promise<BrowserState>;
  onState: (callback: (state: BrowserState) => void) => () => void;
  onFocusAddress: (callback: () => void) => () => void;
  onShowFind: (callback: () => void) => () => void;
  onShowCommand: (callback: () => void) => () => void;
}
declare global { interface Window { layerOne: Bridge } }

const empty: BrowserState = {
  tabs: [], activeId: null, panel: null, panelWidth:400,
  protection:{domain:'',enabled:false,blocked:0,https:false,supported:false,knownRules:0},bookmarks: [], history: [], downloads: [], network: [],networkGraph:null,nativeState:{status:'idle',result:null,error:null},nativeAvailable:false,
  resourcePolicy:{enabled:false,suspendedCount:0,lastResult:null},tabResources:[],
  experiment: { status:'idle', mode:null, profile:null, message:null, error:null, result:null },
  experimentHistory: [], osMetrics: [], osLabResult: null,
  sqlState:{status:'ready',queryResult:null,benchmark:null,error:null},reports:[],
  preferences:{theme:'light',searchEngine:'google',restoreTabs:true,showBookmarksBar:false,showEngineeringRail:true,compactTabs:false,zoomFactor:1},
  findState:{visible:false,query:'',matches:0,active:0},currentDownload:null,
  browserInfo:{version:'1.0.0-alpha.6',engine:'Chromium',electron:'Electron'},recentlyClosedCount:0
};
function formatBytes(n: number) {
  return n >= 1024 * 1024 ? (n / 1048576).toFixed(1) + ' MB'
    : n >= 1024 ? (n / 1024).toFixed(1) + ' KB' : n + ' B';
}
function formatDate(n: number) { return new Date(n).toLocaleString(); }
function host(url: string) { try { return new URL(url).hostname; } catch { return url; } }
function statusClass(n: number | null) {
  return n === null ? 'status-muted' : n >= 400 ? 'status-bad' : n < 300 ? 'status-good' : 'status-warn';
}
function NetworkPanel({items,clear,loading,activeUrl}:{items:NetworkRecord[];clear:()=>void;loading:boolean;activeUrl:string}) {
 const [filter,setFilter]=useState('');
 const [category,setCategory]=useState('All');
 const [sort,setSort]=useState('newest');
 const [siteOnly,setSiteOnly]=useState(false);
 const [selected,setSelected]=useState<string|null>(null);
 const siteHost=host(activeUrl).replace(/^www\./,'');
 const siteRelated=(url:string)=>{
  try{const h=new URL(url).hostname;return h===siteHost||h.endsWith('.'+siteHost);}catch{return false;}
 };
 const groups=[
  {key:'All',name:'All'},
  {key:'API',name:'Fetch/XHR'},
  {key:'Document',name:'Docs'},
  {key:'Script',name:'JS'},
  {key:'Stylesheet',name:'CSS'},
  {key:'Image',name:'Images'},
  {key:'Preflight',name:'CORS'},
  {key:'Errors',name:'Errors'}
 ];
 const filtered=useMemo(()=>{
  const matching=items.filter(item=>{
   const term=filter.toLowerCase().trim();
   if(term&&!(item.url+' '+item.method+' '+item.status+' '+item.type).toLowerCase().includes(term))return false;
   if(siteOnly&&!siteRelated(item.url))return false;
   if(category==='API')return item.type==='Fetch'||item.type==='XHR';
   if(category==='Preflight')return item.type==='Preflight'||item.method==='OPTIONS';
   if(category==='Errors')return item.state==='failed'||(item.status!==null&&item.status>=400);
   if(category==='All')return true;
   return item.type===category;
  });
  if(sort==='slowest')matching.sort((a,b)=>(b.durationMs||0)-(a.durationMs||0));
  else if(sort==='largest')matching.sort((a,b)=>b.size-a.size);
  else if(sort==='status')matching.sort((a,b)=>(b.status||0)-(a.status||0));
  return matching;
 },[items,filter,sort,category,siteOnly,activeUrl]);
 const active=items.find(item=>item.id===selected);
 const completed=items.filter(item=>item.state==='finished');
 const bytes=completed.reduce((sum,item)=>sum+item.size,0);
 const failures=items.filter(item=>item.state==='failed'||(item.status!==null&&item.status>=400)).length;
 const preflights=items.filter(item=>item.type==='Preflight'||item.method==='OPTIONS').length;
 const slowest=Math.max(1,...filtered.map(item=>item.durationMs||0));
 const getName=(url:string)=>{
  try{
   const parsed=new URL(url);
   const last=decodeURIComponent(parsed.pathname).split('/').filter(Boolean).at(-1);
   return last&&last.length>2?last.slice(0,64):parsed.hostname;
  }catch{return url;}
 };
 return <div className="side-section network-v2">
  <div className="panel-metrics network-stats">
   <div><strong>{items.length}</strong><span>Requests</span></div>
   <div><strong>{formatBytes(bytes)}</strong><span>Transferred</span></div>
   <div><strong>{failures}</strong><span>Errors</span></div>
  </div>
  <div className="network-ownership"><span className={'live-dot '+(loading?'active':'')}/> <strong>Active tab only</strong><span title={activeUrl}>{siteHost||'No site selected'}</span></div>
  <div className="network-filter-pills">{groups.map(group=><button key={group.key} className={category===group.key?'selected':''} onClick={()=>setCategory(group.key)}>{group.name}</button>)}</div>
  <div className="network-controls">
    <div className="filter-wrap"><Search size={14}/><input aria-label="Filter network requests" placeholder="Search request, method or host" value={filter} onChange={event=>setFilter(event.target.value)}/>{filter&&<button aria-label="Clear request filter" onClick={()=>setFilter('')}><X size={13}/></button>}</div>
    <button className="icon-button" aria-label="Clear captured requests" title="Clear captured requests" onClick={()=>{clear();setSelected(null);}}><Trash2 size={15}/></button>
  </div>
  <div className="network-options">
    <label title="Hide third-party resource hosts"><input type="checkbox" checked={siteOnly} onChange={event=>setSiteOnly(event.target.checked)}/> Site domains only</label>
    <select aria-label="Sort requests" value={sort} onChange={event=>setSort(event.target.value)}><option value="newest">Newest first</option><option value="slowest">Slowest first</option><option value="largest">Largest first</option><option value="status">Status code</option></select>
  </div>
  {preflights>0&&<div className="network-cors-note"><strong>{preflights} CORS preflight {preflights===1?'request':'requests'}</strong><p>These are automatic HTTP OPTIONS checks made by Chromium before certain cross-origin requests. They are not your separate Preflight CLI project.</p></div>}
  <div className="network-summary-row"><span>{filtered.length} shown / {items.length} captured</span><span><strong>Click a row</strong> for full details</span></div>
  {items.length===0&&loading?
   <div className="query-skeleton"><Skeleton height={13} width="38%"/>{Array.from({length:5},(_,i)=><div key={i}><Skeleton height={15} width="48%"/><Skeleton height={12} width="18%"/><Skeleton height={12} width="20%"/></div>)}</div>:
   filtered.length===0?
    <div className="panel-empty"><Activity size={24}/><strong>{items.length?'No matching requests':'No captured requests'}</strong><span>{items.length?'Try another filter or turn off Site domains only.':'Reload the current webpage to inspect its requests.'}</span></div>:
    <div className="network-list network-v2-list">
      <div className="network-header"><span>Resource & domain</span><span>Status</span><span>Time</span></div>
      {filtered.map(item=><button aria-label={'Inspect request from '+host(item.url)+' with status '+(item.status??'pending')} key={item.id} className={'network-row '+(selected===item.id?'active':'')} onClick={()=>setSelected(item.id)}>
       <div className="network-name">
        <strong title={item.url}>{getName(item.url)}</strong>
        <small>{item.method==='OPTIONS'?'CORS preflight':item.method+' · '+item.type} · {host(item.url)}</small>
        <span className="waterfall"><span style={{width:Math.max(3,((item.durationMs||0)/slowest)*100)+'%'}}/></span>
       </div>
       <span className={'http-status '+statusClass(item.status)}>{item.status??'—'}</span>
       <span className="timing">{item.durationMs===null?'…':item.durationMs+' ms'}</span>
      </button>)}
    </div>}
  {active&&<NetworkRequestDrawer item={active} onClose={()=>setSelected(null)}/>}
  <p className="privacy-note">The inspector only receives events from the active Chromium tab, not your terminal or unrelated apps. Sensitive URL query strings, authorization and cookie values are excluded from this diagnostic view.</p>
 </div>;
}
function SavedPanel({ state, command }: { state: BrowserState; command: (name: CommandName, payload?: Record<string,unknown>)=>void }) {
  if (state.panel === 'bookmarks') return <div className="side-section">
    <div className="section-caption">{state.bookmarks.length} saved sites</div>
    {state.bookmarks.length === 0 ? <div className="panel-empty"><Bookmark size={25}/><strong>No bookmarks yet</strong><span>Visit a website and click the star in the address bar.</span></div> :
      state.bookmarks.map(item => <div key={item.url} className="saved-row">
        <button onClick={() => command('navigate',{input:item.url})}><strong>{item.title}</strong><small>{host(item.url)}</small></button>
        <button className="icon-button" title="Remove bookmark" onClick={() => command('delete-bookmark',{url:item.url})}><X size={14}/></button>
      </div>)}
  </div>;
  if (state.panel === 'history') return <div className="side-section">
    <div className="section-caption">{state.history.length} recent visits
      <button className="inline-danger" onClick={() => command('clear-history')}><Trash2 size={13}/> Clear</button>
    </div>
    {state.history.length === 0 ? <div className="panel-empty"><History size={25}/><strong>No history yet</strong><span>Your recent website visits will appear here.</span></div> :
      state.history.map(item => <button key={item.id} className="saved-row history-row" onClick={() => command('navigate',{input:item.url})}>
        <span><strong>{item.title}</strong><small>{host(item.url)} · {formatDate(item.visited_at)}</small></span><ArrowUpRight size={14}/></button>)}
  </div>;
  return <div className="side-section">
    <div className="section-caption">{state.downloads.length} recent downloads</div>
    {state.downloads.length === 0 ? <div className="panel-empty"><Download size={25}/><strong>No downloads</strong><span>Completed and cancelled downloads will appear here.</span></div> :
      state.downloads.map(item => <div key={item.id} className="saved-row download-row">
        <Download size={16}/><span><strong>{item.filename}</strong><small>{item.state} · {formatDate(item.recorded_at)}</small></span>
      </div>)}
  </div>;
}
function SidePanel({state,command}:{state:BrowserState;command:(name:CommandName,payload?:Record<string,unknown>)=>void}) {
  if (!state.panel) return null;
  const name = {learn:'Help & tour',privacy:'Site controls',network:'Network X-Ray',performance:'Page Performance',experiments:'Network Lab',os:'OS Explorer',sql:'SQL Laboratory',workspace:'Workspace',settings:'Settings',bookmarks:'Bookmarks',history:'History',downloads:'Downloads'}[state.panel];
  const icon = {learn:<CircleHelp size={17}/>,privacy:<ShieldCheck size={17}/>,network:<Activity size={17}/>,performance:<Gauge size={17}/>,experiments:<FlaskConical size={17}/>,os:<Cpu size={17}/>,sql:<Database size={17}/>,workspace:<FileText size={17}/>,settings:<Settings2 size={17}/>,bookmarks:<Bookmark size={17}/>,history:<History size={17}/>,downloads:<Download size={17}/>} [state.panel];
  return <aside className="engineer-panel" aria-label={name}>
    <div className="side-head">
      <span className="side-head-icon">{icon}</span><div><strong>{name}</strong><small>{state.panel==='network'?'Real Chromium network events':state.panel==='experiments'?'Compare real page loads':state.panel==='os'?'Live process data and interactive simulations':'Stored locally on this device'}</small></div>
      <button className="icon-button panel-size-toggle" title={state.panelWidth>400?'Compact panel':'Wider panel'} onClick={()=>command('toggle-panel-size')}>{state.panelWidth>400?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</button>
      <button className="icon-button" title="Close panel" onClick={()=>command('open-panel',{name:null})}><PanelRightClose size={18}/></button>
    </div>
    <div className="side-scroll">
      {state.panel!=='learn'&&<GuideCard key={state.panel} topic={state.panel as GuideTopic}/>}
      {state.panel==='learn'
        ? <HelpCenterPanel openPanel={name=>command('open-panel',{name})}/>
        : state.panel==='privacy'
        ? <PrivacyPanel state={state.protection} onToggle={enabled=>command('set-site-protection',{enabled})} reload={()=>command('reload')}/>
        : state.panel==='network'
        ? <><DependencyGraphPanel graph={state.networkGraph}/><NetworkPanel items={state.network} activeUrl={state.tabs.find(t=>t.id===state.activeId)?.url||''} loading={Boolean(state.tabs.find(t=>t.id===state.activeId)?.loading)} clear={()=>command('clear-network')}/></>
        : state.panel==='performance'
        ? <PerformancePanel timing={state.tabs.find(t=>t.id===state.activeId)?.timing||null} url={state.tabs.find(t=>t.id===state.activeId)?.url||''} loading={Boolean(state.tabs.find(t=>t.id===state.activeId)?.loading)} reload={()=>command('reload')}/>
        : state.panel==='experiments'
        ? <ExperimentsPanel native={state.nativeState} nativeAvailable={state.nativeAvailable} runNative={()=>command('run-native-probe')} experiment={state.experiment} history={state.experimentHistory}
            hasWebpage={Boolean(state.tabs.find(tab=>tab.id===state.activeId && /^https?:\/\//.test(tab.url)))}
            start={(mode,profile)=>command('start-experiment',{mode,profile})}
            clear={()=>command('clear-experiments')}/>
        : state.panel==='os'
        ? <OsPanel resources={state.tabResources} policy={state.resourcePolicy} onPolicy={enabled=>command('set-tab-policy',{enabled})} suspend={()=>command('suspend-background-tabs')} metrics={state.osMetrics} result={state.osLabResult}
            runScheduler={(jobs,algorithm,quantum)=>command('run-scheduler',{jobs,algorithm,quantum})}
            runMemory={(references,frames,algorithm)=>command('run-memory',{references,frames,algorithm})}/>
        : state.panel==='sql'
        ? <SqlPanel state={state.sqlState}
            run={sql=>command('sql-query',{sql})}
            benchmark={()=>command('sql-benchmark')}
            save={(kind,title,notes,data)=>command('save-report',{report:{kind,title,notes,data}})}/>
        : state.panel==='workspace'
        ? <WorkspacePanel reports={state.reports}
            latestExperiment={state.experiment.result as unknown as Record<string,unknown>|null}
            latestOs={state.osLabResult?.data as unknown as Record<string,unknown>|null}
            latestSql={state.sqlState.benchmark as unknown as Record<string,unknown>|null}
            save={(kind,title,notes,data)=>command('save-report',{report:{kind,title,notes,data}})}
            remove={id=>command('delete-report',{id})}
            exportFile={id=>command('export-report',{id})}/>
        : state.panel==='settings'
        ? <SettingsPanel preferences={state.preferences} version={state.browserInfo.version}
            onChange={updates=>command('set-preferences',{updates})}
            onClear={kinds=>command('clear-browsing-data',{kinds})}/>
        : <SavedPanel state={state} command={command}/>}
    </div>
  </aside>;
}


export default function App() {
  const [state,setState]=useState<BrowserState>(empty);
  const [ready,setReady]=useState(false);
  const [address,setAddress]=useState('');
  const [focused,setFocused]=useState(false);
  const [paletteOpen,setPaletteOpen]=useState(false);
  const [findOpen,setFindOpen]=useState(false);
  const [findQuery,setFindQuery]=useState('');
  const [omniboxSelected,setOmniboxSelected]=useState(0);
  const [dragTab,setDragTab]=useState<number|null>(null);
  const [toolMessage,setToolMessage]=useState<string|null>(null);
  const addressRef=useRef<HTMLInputElement>(null);
  const findRef=useRef<HTMLInputElement>(null);
  const active=state.tabs.find(tab=>tab.id===state.activeId);
  const isHome=!active||active.url==='layerone://newtab';
  const prefs=state.preferences;
  const isBookmarked=Boolean(active&&state.bookmarks.some(b=>b.url===active.url));
  const theme=prefs.theme==='system'?'system':prefs.theme;
  const onCommand=useCallback(async(name:CommandName,payload:Record<string,unknown>={})=>{
    try{
      const latest=await window.layerOne.dispatch(name,payload);
      setState(latest);setToolMessage(null);
    }catch(error){
      const message=error instanceof Error?error.message:String(error);
      setToolMessage(message);
      console.error('Layer One command failed:',error);
    }
  },[]);
  const run=(name:CommandName,payload:Record<string,unknown>={})=>{void onCommand(name,payload);};
  useEffect(()=>{
    const off=window.layerOne.onState(setState);
    const offAddress=window.layerOne.onFocusAddress(()=>{addressRef.current?.focus();addressRef.current?.select();});
    const offFind=window.layerOne.onShowFind(()=>setFindOpen(true));
    const offCommand=window.layerOne.onShowCommand(()=>setPaletteOpen(true));
    void window.layerOne.getState().then(next=>{setState(next);setReady(true);}).catch(error=>{setReady(true);setToolMessage(String(error));});
    return ()=>{off();offAddress();offFind();offCommand();};
  },[]);
  useEffect(()=>{if(!focused)setAddress(isHome?'':active?.url||'');},[active?.id,active?.url,isHome,focused]);
  useEffect(()=>{if(findOpen)findRef.current?.focus();},[findOpen]);
  useEffect(()=>{document.documentElement.dataset.platform=/Windows/i.test(navigator.userAgent)?'win':'other';},[]);
  useEffect(()=>{
    if(theme!=='system'){document.documentElement.dataset.theme=theme;return;}
    const media=window.matchMedia('(prefers-color-scheme: dark)');
    const update=()=>{document.documentElement.dataset.theme=media.matches?'dark':'light';};
    update();media.addEventListener('change',update);
    return ()=>media.removeEventListener('change',update);
  },[theme]);
  const suggestions=useMemo(()=>{
    const q=address.trim().toLowerCase();
    if(!q)return [];
    const seen=new Set<string>();
    const matches=[...state.bookmarks.map(b=>({url:b.url,title:b.title,kind:'Bookmark'})),...state.history.map(h=>({url:h.url,title:h.title,kind:'History'}))];
    return matches.filter(x=>{
      if(seen.has(x.url)||!(x.title+' '+x.url).toLowerCase().includes(q))return false;
      seen.add(x.url);return true;
    }).slice(0,5);
  },[address,state.bookmarks,state.history]);
  const submit=(value:string)=>{
    if(!value.trim())return;
    addressRef.current?.blur();
    setFocused(false);
    run('navigate',{input:value});
  };
  const performFind=(next=false,forward=true)=>{
    run('find',{query:findQuery,next,forward});
  };
  const closeFind=()=>{setFindOpen(false);run('find',{close:true});};
  useEffect(()=>{
    const handler=(event:KeyboardEvent)=>{
      const ctrl=event.ctrlKey||event.metaKey;
      if(!ctrl){if(event.key==='Escape'){setPaletteOpen(false);setFocused(false);addressRef.current?.blur();}return;}
      const key=event.key.toLowerCase();
      if(key==='k'||key==='p'&&event.shiftKey){event.preventDefault();setPaletteOpen(true);}
      else if(key==='l'){event.preventDefault();addressRef.current?.focus();addressRef.current?.select();}
      else if(key==='t'&&event.shiftKey){event.preventDefault();void onCommand('reopen-closed-tab');}
      else if(key==='t'){event.preventDefault();void onCommand('new-tab');}
      else if(key==='Tab'.toLowerCase()){
        event.preventDefault();
        const index=state.tabs.findIndex(t=>t.id===state.activeId);
        if(index>=0 && state.tabs.length>1){
          const delta=event.shiftKey?-1:1;
          void onCommand('activate-tab',{id:state.tabs[(index+delta+state.tabs.length)%state.tabs.length].id});
        }
      }
      else if(key==='w'){event.preventDefault();void onCommand('close-tab');}
      else if(key==='r'){event.preventDefault();void onCommand('reload');}
      else if(key==='f'){event.preventDefault();setFindOpen(true);}
      else if(key==='d'){event.preventDefault();void onCommand('toggle-bookmark');}
      else if(key==='h'){event.preventDefault();void onCommand('open-panel',{name:'history'});}
      else if(key==='j'){event.preventDefault();void onCommand('open-panel',{name:'downloads'});}
      else if(key==='='||key==='+'){event.preventDefault();void onCommand('zoom',{value:Math.min(2,+(prefs.zoomFactor+.1).toFixed(2))});}
      else if(key==='-'){event.preventDefault();void onCommand('zoom',{value:Math.max(.5,+(prefs.zoomFactor-.1).toFixed(2))});}
      else if(key==='0'){event.preventDefault();void onCommand('zoom',{value:1});}
    };
    document.addEventListener('keydown',handler);
    return ()=>document.removeEventListener('keydown',handler);
  },[onCommand,prefs.zoomFactor,state.tabs,state.activeId]);
  const panelAction=(name:string)=>run('open-panel',{name});
  const showStart=ready && isHome;
  const appClass=['app-shell','browser-v2',state.panel?'has-side-panel':'',prefs.compactTabs?'compact-tabs':'',prefs.showBookmarksBar?'has-bookmarks-bar':'',prefs.showEngineeringRail?'':'rail-collapsed'].filter(Boolean).join(' ');
  const rail=[
    {id:'network',name:'Network X-Ray',icon:<Activity size={19}/>},
    {id:'performance',name:'Page Performance',icon:<Gauge size={19}/>},
    {id:'experiments',name:'Network experiments',icon:<FlaskConical size={19}/>},
    {id:'os',name:'OS Explorer',icon:<Cpu size={19}/>},
    {id:'sql',name:'SQL Laboratory',icon:<Database size={19}/>},
    {id:'workspace',name:'Engineering Workspace',icon:<FileText size={19}/>}
  ];
  return <TooltipProvider delayDuration={300}>
   <div className={appClass} style={{'--tool-panel-width':`${state.panelWidth}px`} as CSSProperties}>
    <header className="browser-chrome">
     <div className="tab-row">
      <button className="brand-mark" onClick={()=>run('home')} aria-label="Layer One start page" title="New tab"><span className="brand-symbol">L<span>1</span></span></button>
      <div className="tab-strip" role="tablist" aria-label="Open browser tabs">
       {!ready?<><Skeleton width={155} height={33}/><Skeleton width={138} height={33}/></>:state.tabs.map(tab=><div key={tab.id} role="tab" draggable
        onDragStart={event=>{setDragTab(tab.id);event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',String(tab.id));}}
        onDragOver={event=>{event.preventDefault();event.dataTransfer.dropEffect='move';}}
        onDrop={event=>{event.preventDefault();if(dragTab&&dragTab!==tab.id)run('reorder-tab',{fromId:dragTab,toId:tab.id});setDragTab(null);}}
        onDragEnd={()=>setDragTab(null)}
        aria-selected={tab.id===state.activeId} className={'tab '+(tab.id===state.activeId?'selected':'')+(dragTab===tab.id?' dragging':'')}>
         <button className="tab-activate" onClick={()=>run('activate-tab',{id:tab.id})} title={tab.title||tab.url}>
          {tab.loading?<LoaderCircle size={14} className="spin"/>:tab.url==='layerone://newtab'?<PanelsTopLeft size={14}/>:<Globe2 size={14}/>}
          <span className="tab-title">{tab.title||'New tab'}</span>
          {tab.muted&&<VolumeX size={12}/>}
         </button>
         <button className="tab-close" onClick={()=>run('close-tab',{id:tab.id})} aria-label={'Close '+tab.title}><X size={13}/></button>
       </div>)}
      </div>
      <IconAction className="add-tab" label="New tab · Ctrl T" onClick={()=>run('new-tab')}><Plus size={18}/></IconAction>
      <div className="chrome-right"><span className="release-pill">ALPHA 6</span>
       <IconAction label="Quick commands · Ctrl K" onClick={()=>setPaletteOpen(true)}><Command size={18}/></IconAction>
      </div>
     </div>
     <div className="nav-row">
      <div className="nav-actions">
       <IconAction label="Back · Alt Left" disabled={!active?.canGoBack} onClick={()=>run('back')}><ArrowLeft size={19}/></IconAction>
       <IconAction label="Forward · Alt Right" disabled={!active?.canGoForward} onClick={()=>run('forward')}><ArrowRight size={19}/></IconAction>
       <IconAction label={active?.loading?'Stop loading':'Reload · Ctrl R'} onClick={()=>run(active?.loading?'stop':'reload')}>{active?.loading?<X size={18}/>:<RotateCw size={18}/>}</IconAction>
       <IconAction label="New tab page" onClick={()=>run('home')}><House size={17}/></IconAction>
      </div>
      <div className={'omnibox-wrap '+(focused?'active':'')}>
       <form className="address-bar" onSubmit={event=>{event.preventDefault();submit(suggestions.length&&omniboxSelected>=0&&omniboxSelected<suggestions.length?suggestions[omniboxSelected].url:address);}}>
        {isHome?<Search size={16} className="address-icon"/>:active?.url.startsWith('https:')?<LockKeyhole size={15} className="secure-icon"/>:<Globe2 size={16} className="address-icon"/>}
        <input ref={addressRef} aria-label="Search or enter website address" spellCheck={false} placeholder="Search or enter a web address"
         value={address} onFocus={()=>{setFocused(true);setOmniboxSelected(-1);}} onBlur={()=>setTimeout(()=>setFocused(false),140)}
         onChange={event=>{setAddress(event.target.value);setOmniboxSelected(-1);}}
         onKeyDown={event=>{
          if(event.key==='ArrowDown'){event.preventDefault();setOmniboxSelected(x=>Math.min(suggestions.length-1,x+1));}
          if(event.key==='ArrowUp'){event.preventDefault();setOmniboxSelected(x=>Math.max(-1,x-1));}
          if(event.key==='Escape'){setFocused(false);addressRef.current?.blur();}
         }}/>
        {!isHome&&<button className={'bookmark-toggle '+(isBookmarked?'bookmarked':'')} type="button" title="Bookmark this page · Ctrl D"
          onClick={()=>run('toggle-bookmark')}><Star size={17} fill={isBookmarked?'currentColor':'none'}/></button>}
        <kbd className="omnibox-shortcut">CTRL L</kbd>
       </form>
       {focused&&suggestions.length>0&&<div className="omnibox-results">
        <div className="omnibox-results-head">SUGGESTED PAGES</div>
        {suggestions.map((item,i)=><button key={item.url} className={'omnibox-result '+(omniboxSelected===i?'selected':'')}
          onMouseDown={event=>{event.preventDefault();submit(item.url);}}><Globe2 size={15}/>
          <span><strong>{item.title}</strong><small>{item.url}</small></span><em>{item.kind}</em>
        </button>)}
       </div>}
      </div>
      <div className="nav-end">
       {!isHome&&active?.timing?.elapsedMs!==null&&active?.timing?.elapsedMs!==undefined&&<button
         className={'nav-speed-chip '+((active.timing.elapsedMs||0)>=3500?'slow':'')}
         title="View page-load timing" onClick={()=>panelAction('performance')}>
         <Gauge size={14}/>{active.loading?'Loading':((active.timing.elapsedMs||0)/1000).toFixed(1)+'s'}
       </button>}
       <IconAction label={prefs.showEngineeringRail?'Hide engineering sidebar':'Show engineering sidebar'} onClick={()=>run('set-preferences',{updates:{showEngineeringRail:!prefs.showEngineeringRail}})}>{prefs.showEngineeringRail?<PanelLeftClose size={17}/>:<PanelLeftOpen size={17}/>}</IconAction>
       <IconAction label={state.protection.enabled?'Site tracker blocking enabled':'Site controls & connection'} className={state.panel==='privacy'?'selected':''} onClick={()=>panelAction('privacy')}>
         {state.protection.enabled?<ShieldCheck size={17}/>:<Shield size={17}/>}
       </IconAction>
       {state.protection.blocked>0&&<span className="privacy-toolbar-count" title="Known tracker requests blocked in active tab">{state.protection.blocked}</span>}
              <IconAction label="Find in page · Ctrl F" onClick={()=>setFindOpen(o=>!o)}><Search size={17}/></IconAction>
       <IconAction label="Bookmarks" className={state.panel==='bookmarks'?'selected':''} onClick={()=>panelAction('bookmarks')}><Bookmark size={17}/></IconAction>
       <IconAction label="Downloads · Ctrl J" className={state.panel==='downloads'?'selected':''} onClick={()=>panelAction('downloads')}><Download size={17}/></IconAction>
       <Menu.Root><Menu.Trigger asChild><button className="chrome-more" aria-label="Browser menu" title="Browser menu"><MoreHorizontal size={20}/></button></Menu.Trigger>
        <Menu.Portal><Menu.Content className="browser-menu" align="end" sideOffset={10}>
         <div className="menu-title">LAYER ONE <span>Browser</span></div>
         <Menu.Item onSelect={()=>setPaletteOpen(true)} className="browser-menu-item"><Command size={16}/> Command palette <kbd>Ctrl K</kbd></Menu.Item>
         <Menu.Item onSelect={()=>run('duplicate-tab')} className="browser-menu-item"><Copy size={16}/> Duplicate tab</Menu.Item>
         <Menu.Item disabled={!state.recentlyClosedCount} onSelect={()=>run('reopen-closed-tab')} className="browser-menu-item"><RotateCw size={16}/> Reopen closed tab <kbd>Ctrl Shift T</kbd></Menu.Item>
         <Menu.Item onSelect={()=>run('capture-page')} className="browser-menu-item"><PanelsTopLeft size={16}/> Save page screenshot</Menu.Item>
         <Menu.Item onSelect={()=>run('toggle-mute')} className="browser-menu-item"><VolumeX size={16}/> {active?.muted?'Unmute':'Mute'} current tab</Menu.Item>
         <Menu.Separator className="browser-menu-separator"/>
         <Menu.Item onSelect={()=>panelAction('history')} className="browser-menu-item"><History size={16}/> History <kbd>Ctrl H</kbd></Menu.Item>
         <Menu.Item onSelect={()=>panelAction('downloads')} className="browser-menu-item"><Download size={16}/> Downloads <kbd>Ctrl J</kbd></Menu.Item>
         <Menu.Item onSelect={()=>panelAction('learn')} className="browser-menu-item"><CircleHelp size={16}/> Help & first-time tour</Menu.Item>
         <Menu.Item onSelect={()=>panelAction('settings')} className="browser-menu-item"><Settings2 size={16}/> Settings</Menu.Item>
         <Menu.Item onSelect={()=>run('export-bookmarks')} className="browser-menu-item"><Bookmark size={16}/> Export bookmarks</Menu.Item>
         <Menu.Item onSelect={()=>run('import-bookmarks')} className="browser-menu-item"><BookOpen size={16}/> Import bookmarks</Menu.Item>
         <Menu.Separator className="browser-menu-separator"/>
         <div className="zoom-menu-row"><span>Page zoom</span>
          <button onClick={()=>run('zoom',{value:Math.max(.5,+(prefs.zoomFactor-.1).toFixed(2))})}>−</button>
          <strong>{Math.round(prefs.zoomFactor*100)}%</strong>
          <button onClick={()=>run('zoom',{value:Math.min(2,+(prefs.zoomFactor+.1).toFixed(2))})}>+</button></div>
         <Menu.Item onSelect={()=>run('toggle-devtools')} className="browser-menu-item"><Code2 size={16}/> Chromium DevTools</Menu.Item>
        </Menu.Content></Menu.Portal>
       </Menu.Root>
      </div>
     </div>
     {prefs.showBookmarksBar&&<div className="bookmark-bar">
       {state.bookmarks.length?state.bookmarks.slice(0,12).map(b=><button key={b.url} onClick={()=>submit(b.url)}><Bookmark size={12}/><span>{b.title}</span></button>):<span><Star size={13}/> Star a page to see it here.</span>}
      </div>}
     {active?.loading&&<div className="browser-loading-line" aria-label="Page loading"/>}
     {findOpen&&<div className="find-popover"><Search size={15}/><input ref={findRef} placeholder="Find in page" value={findQuery} onChange={e=>{setFindQuery(e.target.value);run('find',{query:e.target.value});}}
      onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();performFind(true,!e.shiftKey);}if(e.key==='Escape')closeFind();}}/>
      <small>{state.findState.matches>0?state.findState.active+'/'+state.findState.matches:'—'}</small>
      <button onClick={()=>performFind(true,false)} aria-label="Previous match"><ChevronUp size={15}/></button>
      <button onClick={()=>performFind(true,true)} aria-label="Next match"><ChevronDown size={15}/></button>
      <button onClick={closeFind} aria-label="Close find"><X size={15}/></button></div>}
    </header>
    <aside className="browser-rail" aria-label="Engineering tools">
     <div className="rail-items">
       <IconAction label="New tab" className="rail-home" onClick={()=>run('home')}><House size={19}/></IconAction>
       <div className="rail-rule"/>
       {rail.map(item=><IconAction key={item.id} label={item.name} className={'rail-btn '+(state.panel===item.id?'active':'')} onClick={()=>panelAction(item.id)}>{item.icon}</IconAction>)}
     </div>
     <div className="rail-footer"><div className="rail-rule"/>
       <IconAction label="Help and first-time tour" className={state.panel==='learn'?'active':''} onClick={()=>panelAction('learn')}><CircleHelp size={19}/></IconAction>
       <IconAction label="History" className={state.panel==='history'?'active':''} onClick={()=>panelAction('history')}><History size={19}/></IconAction>
       <IconAction label="Settings" className={state.panel==='settings'?'active':''} onClick={()=>panelAction('settings')}><Settings2 size={19}/></IconAction>
     </div>
    </aside>
    {!ready?<div className="newtab-loading"><Skeleton width={185} height={14}/><Skeleton width="65%" height={48}/><Skeleton width="52%" height={18}/><Skeleton width="82%" height={58}/><div className="skel-inline">{Array.from({length:5},(_,i)=><Skeleton key={i} height={92}/>)}</div></div>:
      showStart&&<NewTabPage ready={ready} navigate={submit} openPanel={panelAction} bookmarks={state.bookmarks}/>}
    {active?.error&&<div className="error-toast" role="alert"><AlertCircle size={16}/><span>{active.error}</span><button onClick={()=>run('reload')}><RotateCw size={14}/></button></div>}
    {toolMessage&&<div className="error-toast tool-error" role="alert"><AlertCircle size={16}/>{toolMessage}<button onClick={()=>setToolMessage(null)}><X size={14}/></button></div>}
    {state.currentDownload?.state==='progressing'&&<div className="download-progress"><Download size={15}/><span>{state.currentDownload.filename}</span><b>{state.currentDownload.percent}%</b><div className="download-progress-track"><span style={{width:state.currentDownload.percent+'%'}}/></div></div>}
    <SidePanel state={state} command={run}/>
    <CommandMenu open={paletteOpen} onOpenChange={setPaletteOpen} onCommand={(name,payload)=>run(name as CommandName,payload)}
      onNavigate={submit} history={state.history} bookmarks={state.bookmarks}/>
   </div>
  </TooltipProvider>;
}
