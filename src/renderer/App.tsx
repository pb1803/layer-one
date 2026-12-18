import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExperimentsPanel, type Comparison, type ExperimentState } from './ExperimentsPanel';
import { OsPanel, type LabResult, type ProcessMetric } from './OsPanel';
import { SqlPanel, type SqlState } from './SqlPanel';
import { WorkspacePanel, type SavedReport } from './WorkspacePanel';
import {
  ArrowLeft, ArrowRight, RotateCw, X, Plus, Search, Globe2, House, LockKeyhole,
  Code2, Command, AlertCircle, LoaderCircle, Star, History,
  Download, Trash2, ExternalLink, Activity, Bookmark, PanelRightClose,
  ArrowUpRight, Database, ListFilter, FlaskConical, Cpu, FileText
} from 'lucide-react';

type BrowserTab = { id: number; title: string; url: string; loading: boolean; canGoBack: boolean; canGoForward: boolean; error: string | null };
type BookmarkRecord = { url: string; title: string; added_at: number };
type VisitRecord = { id: number; url: string; title: string; visited_at: number };
type DownloadRecord = { id: number; filename: string; url: string; state: string; recorded_at: number };
type NetworkRecord = {
  id: string; url: string; method: string; type: string; status: number | null;
  mimeType: string; protocol: string; fromDiskCache: boolean; fromServiceWorker: boolean;
  size: number; durationMs: number | null; state: string; headers: Record<string,string>;
  error?: string; redirectCount: number;
};
type PanelName = 'network' | 'experiments' | 'os' | 'sql' | 'workspace' | 'bookmarks' | 'history' | 'downloads' | null;
type BrowserState = {
  tabs: BrowserTab[]; activeId: number | null; panel: PanelName;
  bookmarks: BookmarkRecord[]; history: VisitRecord[]; downloads: DownloadRecord[];
  network: NetworkRecord[];
  experiment: ExperimentState; experimentHistory: Comparison[];
  osMetrics: ProcessMetric[]; osLabResult: LabResult;
  sqlState: SqlState; reports: SavedReport[];
};
type CommandName =
  | 'new-tab' | 'close-tab' | 'activate-tab' | 'navigate' | 'back' | 'forward'
  | 'reload' | 'stop' | 'home' | 'toggle-devtools' | 'toggle-bookmark'
  | 'delete-bookmark' | 'clear-history' | 'open-panel' | 'clear-network'
  | 'start-experiment' | 'clear-experiments' | 'run-scheduler' | 'run-memory'
  | 'sql-query' | 'sql-benchmark' | 'save-report' | 'delete-report' | 'export-report';
interface Bridge {
  dispatch: (command: CommandName, payload?: Record<string, unknown>) => Promise<BrowserState>;
  getState: () => Promise<BrowserState>;
  onState: (callback: (state: BrowserState) => void) => () => void;
  onFocusAddress: (callback: () => void) => () => void;
}
declare global { interface Window { layerOne: Bridge } }

const empty: BrowserState = {
  tabs: [], activeId: null, panel: null, bookmarks: [], history: [], downloads: [], network: [],
  experiment: { status:'idle', mode:null, profile:null, message:null, error:null, result:null },
  experimentHistory: [], osMetrics: [], osLabResult: null,
  sqlState:{status:'ready',queryResult:null,benchmark:null,error:null},reports:[]
};
const suggestions = [
  { label: 'GitHub', url: 'https://github.com', mark: 'GH' },
  { label: 'MDN Web Docs', url: 'https://developer.mozilla.org', mark: 'MDN' },
  { label: 'Wikipedia', url: 'https://wikipedia.org', mark: 'W' },
  { label: 'Example domain', url: 'https://example.com', mark: 'EX' }
];
function formatBytes(n: number) {
  return n >= 1024 * 1024 ? (n / 1048576).toFixed(1) + ' MB'
    : n >= 1024 ? (n / 1024).toFixed(1) + ' KB' : n + ' B';
}
function formatDate(n: number) { return new Date(n).toLocaleString(); }
function host(url: string) { try { return new URL(url).hostname; } catch { return url; } }
function statusClass(n: number | null) {
  return n === null ? 'status-muted' : n >= 400 ? 'status-bad' : n < 300 ? 'status-good' : 'status-warn';
}
function networkExplanation(item: NetworkRecord) {
  if (item.state === 'failed') return 'The request failed. Inspect the error and check connectivity, DNS or server availability.';
  if (item.status === 304) return 'The server confirmed that a locally cached resource is still valid. The body can be reused.';
  if (item.status && item.status >= 500) return 'The origin or intermediary server reported an error. This is a server-side status.';
  if (item.status && item.status >= 400) return 'The server returned a client-error response. The requested resource may be unavailable or access may be restricted.';
  if (item.fromDiskCache) return 'Chromium served this response from disk cache. This can avoid downloading the same resource again.';
  if (item.fromServiceWorker) return 'A service worker participated in fulfilling this request.';
  if (item.type === 'Document') return 'This is an HTML document request. Chromium uses the response as input to its HTML parser and rendering pipeline.';
  if (item.type === 'Stylesheet') return 'This CSS stylesheet contributes rules to the page style calculation and layout process.';
  if (item.type === 'Script') return 'This JavaScript resource can be parsed and executed by the browser JavaScript engine.';
  if (item.type === 'XHR' || item.type === 'Fetch') return 'This request was initiated by application code to exchange data with a server.';
  return 'A Chromium-observed request. Its timing and size come from the DevTools Protocol, not a simulation.';
}
function NetworkPanel({ items, clear }: { items: NetworkRecord[]; clear: () => void }) {
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const filtered = useMemo(() => items.filter(i =>
    (i.url + ' ' + i.type + ' ' + i.status).toLowerCase().includes(filter.toLowerCase())), [items, filter]);
  const active = filtered.find(i => i.id === selected);
  const completed = filtered.filter(i => i.state === 'finished');
  const bytes = completed.reduce((total, i) => total + i.size, 0);
  const failures = items.filter(i => i.state === 'failed' || (i.status !== null && i.status >= 400)).length;
  const maxDuration = Math.max(1, ...items.map(i => i.durationMs || 0));
  return (
    <div className="side-section">
      <div className="panel-metrics">
        <div><strong>{items.length}</strong><span>Requests</span></div>
        <div><strong>{formatBytes(bytes)}</strong><span>Transferred</span></div>
        <div><strong>{failures}</strong><span>Errors</span></div>
      </div>
      <div className="capture-hint"><span className="live-dot"/> Live CDP capture · active tab only</div>
      <div className="panel-toolbar">
        <div className="filter-wrap"><ListFilter size={14}/><input placeholder="Filter requests" value={filter} onChange={e => setFilter(e.target.value)}/></div>
        <button className="icon-button" title="Clear requests" aria-label="Clear requests" onClick={clear}><Trash2 size={15}/></button>
      </div>
      {items.length === 0 ? <div className="panel-empty"><Activity size={25}/>
        <strong>No captured requests yet</strong><span>Reload the active webpage while Network X-Ray is open.</span></div> :
        <div className="network-list">
          <div className="network-header"><span>Request</span><span>Status</span><span>Time</span></div>
          {filtered.map(item => (
            <button key={item.id} className={'network-row '+(selected===item.id?'active':'')}
              onClick={() => setSelected(selected===item.id?null:item.id)}>
              <div className="network-name">
                <strong title={item.url}>{(() => { try { return new URL(item.url).pathname.split('/').pop() || host(item.url); } catch { return item.url; } })()}</strong>
                <small>{item.method} · {item.type}</small>
                <span className="waterfall" aria-label="request duration">
                  <span style={{ width: Math.max(3,((item.durationMs||0)/maxDuration)*100)+'%' }} />
                </span>
              </div>
              <span className={'http-status '+statusClass(item.status)}>{item.status ?? '—'}</span>
              <span className="timing">{item.durationMs === null ? '…' : item.durationMs+' ms'}</span>
            </button>
          ))}
          {filtered.length === 0 && <p className="subtle-info">No matches.</p>}
        </div>}
      {active && <div className="request-detail">
        <div className="request-detail-heading"><strong>Request details</strong>
          <button aria-label="Close details" className="icon-button" onClick={() => setSelected(null)}><X size={14}/></button></div>
        <p className="break-url">{active.url}</p>
        <dl>
          <dt>Method</dt><dd>{active.method}</dd>
          <dt>Status</dt><dd>{active.status ?? active.state}</dd>
          <dt>Protocol</dt><dd>{active.protocol || 'Not reported'}</dd>
          <dt>Duration</dt><dd>{active.durationMs === null ? 'Pending' : active.durationMs+' ms'}</dd>
          <dt>Transfer</dt><dd>{formatBytes(active.size)}</dd>
          <dt>MIME</dt><dd>{active.mimeType || 'Unknown'}</dd>
          <dt>Cache</dt><dd>{active.fromDiskCache ? 'Disk cache' : active.fromServiceWorker ? 'Service worker' : 'Not reported'}</dd>
        </dl>
        <div className="explain-box"><strong>What's happening?</strong><p>{networkExplanation(active)}</p></div>
        {Object.entries(active.headers).length > 0 && <>
          <strong className="small-heading">Selected response headers</strong>
          {Object.entries(active.headers).map(([key,value]) => <p key={key} className="header-pair"><b>{key}</b><span>{value}</span></p>)}
        </>}
      </div>}
      <p className="privacy-note">Query strings, authorization and cookies are excluded from this diagnostic view. Requests captured while the panel is closed are not recorded.</p>
    </div>
  );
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
  const name = {network:'Network X-Ray',experiments:'Network Lab',os:'OS Explorer',sql:'SQL Laboratory',workspace:'Workspace',bookmarks:'Bookmarks',history:'History',downloads:'Downloads'}[state.panel];
  const icon = {network:<Activity size={17}/>,experiments:<FlaskConical size={17}/>,os:<Cpu size={17}/>,sql:<Database size={17}/>,workspace:<FileText size={17}/>,bookmarks:<Bookmark size={17}/>,history:<History size={17}/>,downloads:<Download size={17}/>} [state.panel];
  return <aside className="engineer-panel" aria-label={name}>
    <div className="side-head">
      <span className="side-head-icon">{icon}</span><div><strong>{name}</strong><small>{state.panel==='network'?'Real Chromium network events':state.panel==='experiments'?'Compare real page loads':state.panel==='os'?'Live process data and interactive simulations':'Stored locally on this device'}</small></div>
      <button className="icon-button" title="Close panel" onClick={()=>command('open-panel',{name:null})}><PanelRightClose size={18}/></button>
    </div>
    <div className="side-scroll">
      {state.panel==='network'
        ? <NetworkPanel items={state.network} clear={()=>command('clear-network')}/>
        : state.panel==='experiments'
        ? <ExperimentsPanel experiment={state.experiment} history={state.experimentHistory}
            hasWebpage={Boolean(state.tabs.find(tab=>tab.id===state.activeId && /^https?:\/\//.test(tab.url)))}
            start={(mode,profile)=>command('start-experiment',{mode,profile})}
            clear={()=>command('clear-experiments')}/>
        : state.panel==='os'
        ? <OsPanel metrics={state.osMetrics} result={state.osLabResult}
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
        : <SavedPanel state={state} command={command}/>}
    </div>
  </aside>;
}

export default function App() {
  const [state, setState] = useState<BrowserState>(empty);
  const [address, setAddress] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const active = state.tabs.find(tab => tab.id === state.activeId);
  const isHome = !active || active.url === 'layerone://newtab';
  const isBookmarked = Boolean(active && state.bookmarks.some(bookmark => bookmark.url === active.url));
  const cmd = useCallback(async (name: CommandName, payload: Record<string, unknown> = {}) => {
    try { setState(await window.layerOne.dispatch(name, payload)); }
    catch (error) { console.error('Browser command failed:', error); }
  }, []);
  const run = (name: CommandName, payload: Record<string, unknown> = {}) => { void cmd(name,payload); };

  useEffect(() => {
    const off = window.layerOne.onState(setState);
    const offFocus = window.layerOne.onFocusAddress(() => { inputRef.current?.focus(); inputRef.current?.select(); });
    void window.layerOne.getState().then(setState);
    return () => { off(); offFocus(); };
  }, []);
  useEffect(() => { if (!focused) setAddress(isHome ? '' : active?.url || ''); }, [active?.id, active?.url, focused, isHome]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) {
        if (event.key === 'Escape' && document.activeElement === inputRef.current) inputRef.current?.blur();
        return;
      }
      const key = event.key.toLowerCase();
      if (key === 'l') { event.preventDefault(); inputRef.current?.focus(); inputRef.current?.select(); }
      else if (key === 't') { event.preventDefault(); void cmd('new-tab'); }
      else if (key === 'w') { event.preventDefault(); void cmd('close-tab'); }
      else if (key === 'r') { event.preventDefault(); void cmd('reload'); }
      else if (key === 'd') { event.preventDefault(); void cmd('toggle-bookmark'); }
      else if (key === 'h') { event.preventDefault(); void cmd('open-panel',{name:'history'}); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cmd]);
  const submit = (value: string) => {
    if (!value.trim()) return;
    inputRef.current?.blur();
    void cmd('navigate', { input: value });
  };
  return <div className={'app-shell '+(state.panel?'has-side-panel':'')}>
    <header className="browser-chrome">
      <div className="tab-row">
        <div className="brand-mark" aria-label="Layer One"><span className="brand-symbol">L<span>1</span></span></div>
        <div className="tab-strip" role="tablist" aria-label="Browser tabs">
          {state.tabs.map(tab => <div key={tab.id} role="tab" aria-selected={tab.id === state.activeId}
            className={'tab '+(tab.id===state.activeId?'selected':'')}>
            <button className="tab-activate" onClick={()=>run('activate-tab',{id:tab.id})}>
              {tab.loading?<LoaderCircle size={14} className="spin"/>:<Globe2 size={14}/>}
              <span className="tab-title">{tab.title || 'New tab'}</span>
            </button>
            <button className="tab-close" title="Close tab" aria-label={'Close '+tab.title} onClick={()=>run('close-tab',{id:tab.id})}><X size={13}/></button>
          </div>)}
        </div>
        <button className="icon-button add-tab" onClick={()=>run('new-tab')} title="New tab (Ctrl+T)" aria-label="New tab"><Plus size={18}/></button>
        <div className="window-label">LAYER ONE <span className="prealpha">ALPHA</span></div>
      </div>
      <div className="nav-row">
        <div className="nav-actions">
          <button className="icon-button" disabled={!active?.canGoBack} title="Back" onClick={()=>run('back')}><ArrowLeft size={18}/></button>
          <button className="icon-button" disabled={!active?.canGoForward} title="Forward" onClick={()=>run('forward')}><ArrowRight size={18}/></button>
          <button className="icon-button" title={active?.loading?'Stop':'Reload'} onClick={()=>run(active?.loading?'stop':'reload')}>
            {active?.loading?<X size={17}/>:<RotateCw size={17}/>}</button>
          <button className="icon-button home-button" title="New tab" onClick={()=>run('home')}><House size={17}/></button>
        </div>
        <form className={'address-bar '+(focused?'is-focused':'')} onSubmit={event=>{event.preventDefault();submit(address);}}>
          {isHome?<Search size={16} className="address-icon"/>:
            active?.url.startsWith('https:')?<LockKeyhole size={15} className="secure-icon"/>:
            <Globe2 size={16} className="address-icon"/>}
          <input ref={inputRef} aria-label="Search or enter address" spellCheck={false}
            placeholder="Search Google or enter a URL" value={address} onFocus={()=>setFocused(true)}
            onBlur={()=>setFocused(false)} onChange={event=>setAddress(event.target.value)}/>
          {!isHome && <button type="button" className={'bookmark-toggle '+(isBookmarked?'bookmarked':'')}
            aria-label={isBookmarked?'Remove bookmark':'Bookmark this page'} title="Bookmark this page (Ctrl+D)"
            onClick={()=>run('toggle-bookmark')}><Star size={17} fill={isBookmarked?'currentColor':'none'}/></button>}
          <span className="shortcut">Ctrl L</span>
        </form>
        <div className="nav-end">
          <button className={'engineer-toggle '+(state.panel==='network'?'active':'')}
            title="Network X-Ray (live Chromium requests)" onClick={()=>run('open-panel',{name:'network'})}>
            <Activity size={16}/><span>Engineer</span></button>
          <button className={'icon-button '+(state.panel==='experiments'?'active':'')} title="Network Experiment Lab" onClick={()=>run('open-panel',{name:'experiments'})}><FlaskConical size={17}/></button>
          <button className={'icon-button '+(state.panel==='os'?'active':'')} title="OS Explorer" onClick={()=>run('open-panel',{name:'os'})}><Cpu size={17}/></button>
          <button className={'icon-button '+(state.panel==='sql'?'active':'')} title="SQL Laboratory" onClick={()=>run('open-panel',{name:'sql'})}><Database size={17}/></button>
          <button className={'icon-button '+(state.panel==='workspace'?'active':'')} title="Engineering Workspace" onClick={()=>run('open-panel',{name:'workspace'})}><FileText size={17}/></button>
          <button className={'icon-button '+(state.panel==='bookmarks'?'active':'')} title="Bookmarks" onClick={()=>run('open-panel',{name:'bookmarks'})}><Bookmark size={17}/></button>
          <button className={'icon-button '+(state.panel==='history'?'active':'')} title="History (Ctrl+H)" onClick={()=>run('open-panel',{name:'history'})}><History size={17}/></button>
          <button className={'icon-button '+(state.panel==='downloads'?'active':'')} title="Downloads" onClick={()=>run('open-panel',{name:'downloads'})}><Download size={17}/></button>
          <button className="icon-button devtools-button" title="Open Chromium DevTools" onClick={()=>run('toggle-devtools')}><Code2 size={18}/></button>
        </div>
      </div>
    </header>
    {isHome && <main className="start-page">
      <div className="hero">
        <div className="hero-badge"><span className="badge-dot"/> THE BROWSER FOR CURIOUS MINDS</div>
        <div className="hero-logo"><div className="hero-logo-icon">L<span>1</span></div></div>
        <h1>Browse beyond <span>the surface.</span></h1>
        <p>A real Chromium browser, built to explore the computer science behind the web.</p>
        <form className="home-search" onSubmit={event=>{event.preventDefault();submit(address);}}>
          <Search size={21}/>
          <input aria-label="Search the web" placeholder="Search anything, or enter a website…" value={address}
            onChange={event=>setAddress(event.target.value)}/>
          <button type="submit">Explore <ArrowRight size={16}/></button>
        </form>
        <div className="quick-links">{suggestions.map(link=><button key={link.label} className="quick-link" onClick={()=>submit(link.url)}>
          <span className="quick-icon">{link.mark}</span><span>{link.label}</span>
        </button>)}</div>
        <div className="feature-capsules"><span><Database size={14}/> Local SQLite</span><span><Activity size={14}/> Live Network X-Ray</span><span><ExternalLink size={14}/> Real Chromium</span></div>
        {active?.error && <div className="error" role="alert"><AlertCircle size={16}/>{active.error}</div>}
      </div>
      <footer className="start-footer"><span><Command size={13}/> Ctrl+L to search · Ctrl+T for a new tab</span><span>Built on Chromium · Designed for engineers</span></footer>
    </main>}
    {!isHome && active?.error && <div className="error-toast" role="alert"><AlertCircle size={16}/>{active.error}</div>}
    <SidePanel state={state} command={run}/>
  </div>;
}
