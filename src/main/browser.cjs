'use strict';
const path = require('node:path');
const { app, BrowserWindow, WebContentsView, ipcMain, session } = require('electron');
const { parseAddress } = require('./address.cjs');
const {DEFAULT_PREFS,normalizePreferences,searchUrl,validateTabTitle}=require('./browser-preferences.cjs');
const { createStore } = require('./store.cjs');
const { createCapture } = require('./network.cjs');
const {createNavigationTimer,PAGE_PERFORMANCE_SCRIPT}=require('./navigation-timing.cjs');
const { runExperiment, summarize, onceLoaded, PROFILES } = require('./experiments.cjs');
const { schedule, replacePages } = require('./os-lab.cjs');
const { sanitizeMetrics } = require('./os-metrics.cjs');
const {safeWebUrl,installSessionGuards,guardRemoteView}=require('./security.cjs');
const {webContents}=require('electron');
const {KNOWN_TRACKER_HOSTS,hostOf,shouldBlockTracker,normalizeRules}=require('./site-protection.cjs');
const {createSqlRunner}=require('./sql-runner.cjs');
const {runNativeExperiment,binary:nativeBinary}=require('./native-http.cjs');
const {analyzeDependencies}=require('./dependency-graph.cjs');
const {eligibleForSuspend,summarizeResources,IDLE_MS}=require('./tab-manager.cjs');
const {validateReport,reportMarkdown}=require('./reports.cjs');
const fs=require('node:fs');
const {dialog}=require('electron');

const BASE_CHROME_HEIGHT = 112;
function chromeHeight(){return preferences.showBookmarksBar?144:BASE_CHROME_HEIGHT;}
const SIDE_RAIL_WIDTH = 66;
function effectiveRailWidth(){return preferences.showEngineeringRail?SIDE_RAIL_WIDTH:0;}
const MAX_TABS = 30;
let panelWidth = 400;
const START_PAGE = 'layerone://newtab';
let windowRef = null;
let tabs = [];
let activeId = null;
let nextId = 1;
let store = null;
let preferences={...DEFAULT_PREFS};
let findState={visible:false,query:'',matches:0,active:0};
let currentDownload=null;
let siteRules={};
const blockedTrackerCounts=new Map();
const recentlyClosed=[];
let panel = null; // 'network', 'bookmarks', 'history', 'downloads'
let refreshTimer = null;
let osMetricsTimer = null;
let osMetrics = [];
let osLabResult = null;
let experiment = { status:'idle', mode:null, profile:null, message:null, error:null, result:null };
let experimentRunning = false;
let nativeState={status:'idle',result:null,error:null};
let resourcePolicy={enabled:false,lastResult:null,suspendedCount:0};
let resourceTimer=null;
let sqlLab=null,sqlState={status:'ready',queryResult:null,benchmark:null,error:null};
let workspaceSelection=null;

const allowedCommands = new Set([
  'new-tab', 'close-tab', 'activate-tab', 'navigate', 'back', 'forward', 'reload',
  'stop', 'home', 'toggle-devtools', 'toggle-bookmark', 'delete-bookmark',
  'clear-history', 'open-panel', 'clear-network',
  'start-experiment', 'run-scheduler', 'run-memory', 'clear-experiments',
  'sql-query', 'sql-benchmark', 'save-report', 'delete-report', 'export-report',
  'set-preferences', 'zoom', 'find', 'clear-browsing-data', 'duplicate-tab', 'toggle-mute', 'get-page-details',
  'reopen-closed-tab', 'export-bookmarks', 'import-bookmarks', 'capture-page', 'reorder-tab', 'toggle-panel-size',
  'set-site-protection','run-native-probe','suspend-background-tabs','set-tab-policy'
]);
function safeId(value) { return Number.isSafeInteger(value) && value > 0 ? value : null; }
function currentTab() { return tabs.find(t => t.id === activeId) || null; }
function tabSnapshot(tab) {
  const wc = tab.view?.webContents;
  return {
    id: tab.id, title: validateTabTitle(tab.title), url: tab.url, loading: tab.loading,
    muted: Boolean(wc && !wc.isDestroyed() && wc.isAudioMuted()),
    zoom: wc && !wc.isDestroyed() ? wc.getZoomFactor() : preferences.zoomFactor,
    canGoBack: Boolean(wc && !wc.isDestroyed() && wc.navigationHistory.canGoBack()),
    canGoForward: Boolean(wc && !wc.isDestroyed() && wc.navigationHistory.canGoForward()),
    error: tab.error || null,
    suspended:Boolean(tab.suspended),
    timing: tab.timing?.snapshot() || null
  };
}
function protectionSnapshot(tab){
  const domain=hostOf(tab?.url);
  return {
    domain:domain||'',
    https:Boolean(tab?.url?.startsWith('https:')),
    supported:Boolean(domain),
    enabled:Boolean(domain&&siteRules[domain]),
    blocked:tab?blockedTrackerCounts.get(tab.id)||0:0,
    knownRules:KNOWN_TRACKER_HOSTS.length
  };
}
function installTrackerRules(){
 const ses=session.fromPartition('persist:layer-one');
 ses.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(details,callback)=>{
   if (!Object.keys(siteRules).length){callback({});return;}
   const contents=webContents.fromId(details.webContentsId);
   const tab=tabs.find(item=>item.view?.webContents===contents);
   if(!tab){callback({});return;}
   const pageUrl=tab.url;
   const pageHost=hostOf(pageUrl);
   if(shouldBlockTracker({url:details.url,pageUrl,resourceType:details.resourceType,enabled:Boolean(pageHost&&siteRules[pageHost])})){
     blockedTrackerCounts.set(tab.id,(blockedTrackerCounts.get(tab.id)||0)+1);
     scheduleBroadcast();
     callback({cancel:true});
   }else callback({});
 });
}
function snapshot() {
  return {
    tabs: tabs.map(tabSnapshot), activeId, panel, panelWidth,
    protection:protectionSnapshot(currentTab()),
    bookmarks: store?.bookmarks() || [], history: store?.history() || [],
    downloads: store?.downloads() || [],
    network: panel === 'network' || panel === 'experiments' ? currentTab()?.capture.list() || [] : [],
    networkGraph:panel==='network'?analyzeDependencies(currentTab()?.capture.list()||[]):null,
    nativeState:panel==='experiments'?nativeState:{status:'idle',result:null,error:null},
    nativeAvailable:Boolean(nativeBinary()),
    resourcePolicy:{...resourcePolicy,suspendedCount:tabs.filter(x=>x.suspended).length},
    tabResources:panel==='os'?summarizeResources(tabs,activeId):[],
    experiment, experimentHistory:panel==='experiments'?store?.experiments()||[]:[],
    osMetrics:panel === 'os' ? osMetrics : [],
    osLabResult:panel==='os'||panel==='workspace'?osLabResult:null,
    sqlState:panel==='sql'||panel==='workspace'?sqlState:{status:'ready',queryResult:null,benchmark:null,error:null},
    reports:panel==='workspace'?store?.reports()||[]:[],
    preferences,findState,currentDownload,
    browserInfo:{version:app.getVersion(),engine:process.versions.chrome,electron:process.versions.electron},
    recentlyClosedCount:recentlyClosed.length
  };
}
function broadcast() {
  if (windowRef && !windowRef.isDestroyed() && !windowRef.webContents.isDestroyed()) {
    windowRef.webContents.send('layer-one:state', snapshot());
  }
}
function scheduleBroadcast() {
  if (refreshTimer) return;
  refreshTimer = setTimeout(() => { refreshTimer = null; broadcast(); }, 180);
}
function saveSession() {
  if (!store || !tabs.length) return;
  const activeIndex = tabs.findIndex(t => t.id === activeId);
  store.saveSession(tabs, activeIndex);
}
function sizeView(view) {
  if (!windowRef || windowRef.isDestroyed()) return;
  const [width, height] = windowRef.getContentSize();
  const reserve = panel ? Math.min(panelWidth, Math.floor(width * 0.48)) : 0;
  view.setBounds({
    x: effectiveRailWidth(), y: chromeHeight(), width: Math.max(0, width - reserve - effectiveRailWidth()),
    height: Math.max(0, height - chromeHeight())
  });
}
function layout() {
  if (!windowRef || windowRef.isDestroyed()) return;
  for (const tab of tabs) {
    const view = tab.view;
    if (!view || view.webContents.isDestroyed()) continue;
    if (tab.id === activeId) {
      if (!tab.attached) { windowRef.contentView.addChildView(view); tab.attached = true; }
      sizeView(view);
    } else if (tab.attached) {
      windowRef.contentView.removeChildView(view);
      tab.attached = false;
    }
  }
}
let inspectionQueue=Promise.resolve();
function configureInspection() {
  const task=async()=>{
  for (const tab of tabs) {
    const wc = tab.view?.webContents;
    if (!wc || wc.isDestroyed()) continue;
    const shouldInspect = (panel === 'network' || panel === 'experiments' || tab.experimentRunning) && tab.id === activeId;
    if (!shouldInspect) {
      if (wc.debugger.isAttached()) {
        try { await wc.debugger.sendCommand('Network.disable'); } catch { /* closing */ }
        try { wc.debugger.detach(); } catch { /* closing */ }
      }
      continue;
    }
    if (wc.debugger.isAttached()) continue;
    try {
      wc.debugger.attach('1.3');
      await wc.debugger.sendCommand('Network.enable', {
        maxTotalBufferSize: 4 * 1024 * 1024,
        maxResourceBufferSize: 512 * 1024
      });
      scheduleBroadcast();
    } catch (error) {
      tab.error = 'Network inspector unavailable: ' + String(error.message || error);
      broadcast();
    }
  }
  };
  inspectionQueue=inspectionQueue.catch(()=>{}).then(task);
  return inspectionQueue;
}
async function suspendInactiveTabs(manual=false){
 const now=Date.now();let suspended=0,skipped=0;
 for(const tab of tabs){
  if(tab.id===activeId||tab.suspended)continue;
  const wc=tab.view?.webContents;
  const candidate=eligibleForSuspend(tab,activeId,now,{
    idleMs:manual?1000:IDLE_MS,
    audioPlaying:Boolean(wc&&!wc.isDestroyed()&&!wc.isAudioMuted()&&wc.isCurrentlyAudible()),
    hasDownload:currentDownload?.state==='progressing'||currentDownload?.state==='paused'
  });
  if(!candidate.ok){skipped++;continue;}
  // Conservative guard: do not discard pages with edit controls or user entry.
  let hasInputs=true;
  try{hasInputs=await wc.executeJavaScript("Boolean(document.querySelector('input:not([type=hidden]),textarea,select,[contenteditable=true],form'))");}
  catch{skipped++;continue;}
  if(hasInputs){skipped++;continue;}
  if(!tabs.includes(tab)||tab.id===activeId||tab.suspended||wc.isDestroyed()){skipped++;continue;}
  if(tab.attached){windowRef.contentView.removeChildView(tab.view);tab.attached=false;}
  wc.close();
  tab.view=null;tab.suspended=true;tab.loading=false;
  suspended++;
 }
 resourcePolicy={...resourcePolicy,lastResult:{at:now,suspended,skipped,mode:manual?'manual':'automatic'}};
 if(suspended)saveSession();
 layout();broadcast();
 return resourcePolicy.lastResult;
}
function setPanel(value) {
  panel = panel === value ? null : value;
  if (osMetricsTimer) clearInterval(osMetricsTimer);
  osMetricsTimer=null;
  if (panel === 'os') {
    const poll=()=>{
      if (!windowRef || windowRef.isDestroyed()) return;
      try { osMetrics=sanitizeMetrics(app.getAppMetrics()); } catch { osMetrics=[]; }
      broadcast();
    };
    poll();
    osMetricsTimer=setInterval(poll,1500);
  }
  layout();
  void configureInspection();
  broadcast();
}
function updateTab(tab) {
  if (!tabs.includes(tab)) return;
  const wc = tab.view?.webContents;
  if (wc && !wc.isDestroyed()) {
    tab.url = wc.getURL() || tab.url;
    tab.title = wc.getTitle() || tab.title || 'New tab';
    tab.loading = wc.isLoading();
  }
  broadcast();
}
function attachBrowser(tab) {
  if (tab.view) return tab.view;
  const view = new WebContentsView({ webPreferences: {
    sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true,
    javascript: true, partition: 'persist:layer-one'
  } });
  tab.view = view;
  const wc = view.webContents;
  wc.debugger.on('message', (_event, method, params) => {
    if ((panel === 'network' || panel === 'experiments' || tab.experimentRunning) && tab.id === activeId && tab.capture.ingest(method, params)) scheduleBroadcast();
  });
  wc.debugger.on('detach', () => scheduleBroadcast());
  wc.setZoomFactor(preferences.zoomFactor);
  wc.on('found-in-page', (_event,result)=>{
    findState={...findState,matches:result.matches||0,active:result.activeMatchOrdinal||0};broadcast();
  });
  wc.on('before-input-event', (event, input) => {
    if(input.type!=='keyDown')return;
    if(input.alt && !input.control && !input.meta){
      const current=view.webContents;
      if(input.key==='ArrowLeft'&&current.navigationHistory.canGoBack()){event.preventDefault();current.navigationHistory.goBack();}
      if(input.key==='ArrowRight'&&current.navigationHistory.canGoForward()){event.preventDefault();current.navigationHistory.goForward();}
      return;
    }
    if(!(input.control||input.meta))return;
    const key = input.key.toLowerCase();
    if (key === 'tab' && !input.shift) {
      event.preventDefault();
      if(tabs.length>1){
        const index=tabs.findIndex(t=>t.id===activeId);
        activateTab(tabs[(index+1)%tabs.length].id);
      }
    }else if (key === 'tab' && input.shift) {
      event.preventDefault();
      if(tabs.length>1){
        const index=tabs.findIndex(t=>t.id===activeId);
        activateTab(tabs[(index+tabs.length-1)%tabs.length].id);
      }
    }else if (key === 'l') {
      event.preventDefault();
      windowRef?.webContents.focus();
      windowRef?.webContents.send('layer-one:focus-address');
    } else if (key === 't' && input.shift) {
      event.preventDefault();reopenClosedTab();
    } else if (key === 't') {
      event.preventDefault(); createTab();
    } else if (key === 'w') {
      event.preventDefault(); closeTab(tab.id);
    } else if (key === 'r') {
      event.preventDefault(); wc.reload();
    } else if (key === 'k') {
      event.preventDefault();
      windowRef?.webContents.send('layer-one:show-command');
      windowRef?.webContents.focus();
    } else if (key === 'h') {
      event.preventDefault();setPanel('history');
    } else if (key === 'j') {
      event.preventDefault();setPanel('downloads');
    } else if (key === 'f') {
      event.preventDefault();
      windowRef?.webContents.send('layer-one:show-find');
      windowRef?.webContents.focus();
    } else if (key === 'd') {
      event.preventDefault();bookmarkCurrent();
    } else if (input.alt && key === 'arrowleft') {
      event.preventDefault();if(wc.navigationHistory.canGoBack())wc.navigationHistory.goBack();
    }
  });
  guardRemoteView(wc, url => createTab(url));
  wc.on('render-process-gone', (_event, details) => {
    tab.error='Website renderer stopped ('+String(details?.reason||'unknown')+'). Try reloading or opening a new tab.';
    tab.loading=false;
    broadcast();
  });
  wc.on('unresponsive', () => {
    tab.error='This website is not responding. You can stop loading or close the tab.';
    broadcast();
  });
  wc.on('page-title-updated', (_e, title) => { tab.title = title || 'Untitled'; broadcast(); });
  wc.on('did-start-navigation', (_event, details) => {
    if (details?.isMainFrame && !details.isInPlace) {
      tab.timing.begin(details.url);
      blockedTrackerCounts.delete(tab.id);
      tab.capture.clear();
      scheduleBroadcast();
    }
  });
  wc.on('did-finish-load', () => {
    tab.timing.loaded();
    const finishedUrl=wc.getURL();
    void wc.executeJavaScript(PAGE_PERFORMANCE_SCRIPT).then(sample=>{
      if (tabs.includes(tab) && !wc.isDestroyed() && wc.getURL()===finishedUrl) {
        tab.timing.enrich(sample);
        scheduleBroadcast();
      }
    }).catch(()=>{});
    scheduleBroadcast();
  });
  wc.on('did-start-loading', () => { tab.loading = true; tab.error = null; updateTab(tab); });
  wc.on('did-stop-loading', () => { tab.loading = false; tab.timing.loaded(); updateTab(tab); });
  wc.on('did-navigate', (_event, url) => {
    updateTab(tab);
    if (/^https?:\/\//.test(url)) store?.visit(url, tab.title);
    saveSession();
    broadcast();
  });
  wc.on('did-navigate-in-page', (_event, _url, isMainFrame) => {
    if (isMainFrame) { updateTab(tab); saveSession(); }
  });
  wc.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
    if (code !== -3 && isMainFrame) { tab.error = description; tab.loading = false; tab.timing.fail(); broadcast(); }
  });
  void configureInspection();
  return view;
}
async function navigate(tab, input) {
  if (!tab || typeof input !== 'string' || input.length > 4096) return;
  const result = parseAddress(input);
  if (result.kind === 'empty') return;
  if (result.kind==='url' && !safeWebUrl(result.url)) {
    tab.error='Blocked unsupported or unsafe destination.';
    broadcast();
    return;
  }
  if (result.kind === 'blocked') { tab.error = result.reason; broadcast(); return; }
  tab.error = null;
  const view = attachBrowser(tab);
  const target = result.kind==='search' ? searchUrl(input,preferences.searchEngine) : result.url;
  if(!target)return;
  tab.url = target;
  tab.timing.begin(target);
  tab.title = result.kind === 'search' ? 'Search' : new URL(target).hostname;
  layout();
  saveSession();
  broadcast();
  // Start navigation without waiting for every remote resource to finish.
  // Page lifecycle events update the chrome independently.
  tab.capture.clear();
  void view.webContents.loadURL(target).catch(error => {
    if (!tabs.includes(tab) || view.webContents.isDestroyed()) return;
    tab.error = String(error.message || error);
    tab.loading = false;
    broadcast();
  });
}
function createTab(url = null) {
  if(tabs.length>=MAX_TABS){
    const current=currentTab();
    if(current){current.error='Maximum 30 tabs reached. Close a tab before opening another.';broadcast();}
    return null;
  }
  const tab = {
    id: nextId++, title: 'New tab', url: START_PAGE, suspended:false,lastActiveAt:Date.now(),
    loading: false, error: null, view: null, attached: false, capture: createCapture(),
    timing:createNavigationTimer(), experimentRunning:false
  };
  tabs.push(tab);
  activeId = tab.id;
  tab.lastActiveAt=Date.now();
  layout();
  saveSession();
  void configureInspection();
  broadcast();
  if (url) void navigate(tab, url);
  return tab;
}
function activateTab(id) {
  const chosen=tabs.find(tab=>tab.id===id);
  if (!chosen) return;
  activeId = id;
  chosen.lastActiveAt=Date.now();
  if(chosen.suspended){const url=chosen.url;chosen.suspended=false;void navigate(chosen,url);}
  layout();
  saveSession();
  void configureInspection();
  broadcast();
}
function reorderTab(fromId,toId){
  if(!safeId(fromId)||!safeId(toId)||fromId===toId)return;
  const from=tabs.findIndex(t=>t.id===fromId);
  const to=tabs.findIndex(t=>t.id===toId);
  if(from<0||to<0)return;
  const [tab]=tabs.splice(from,1);
  tabs.splice(to,0,tab);
  saveSession();broadcast();
}
function reopenClosedTab(){
  const url=recentlyClosed.pop();
  if(url)createTab(url);
}
function closeTab(id) {
  const index = tabs.findIndex(tab => tab.id === id);
  if (index < 0) return;
  const [tab] = tabs.splice(index, 1);
  blockedTrackerCounts.delete(tab.id);
  if(/^https?:\/\//.test(tab.url)){
    recentlyClosed.push(tab.url);
    while(recentlyClosed.length>25)recentlyClosed.shift();
  }
  if (tab.view) {
    const wc = tab.view.webContents;
    if (tab.attached) windowRef.contentView.removeChildView(tab.view);
    if (!wc.isDestroyed()) wc.close();
  }
  if (!tabs.length) { createTab(); return; }
  if (activeId === id) activeId = tabs[Math.min(index, tabs.length - 1)].id;
  layout();
  saveSession();
  void configureInspection();
  broadcast();
}
function bookmarkCurrent() {
  const tab = currentTab();
  if (!tab || !/^https?:\/\//.test(tab.url)) return;
  const existing = store.bookmarks().some(item => item.url === tab.url);
  if (existing) store.deleteBookmark(tab.url);
  else store.addBookmark(tab.url, tab.title);
  broadcast();
}
function experimentStatus(update) {
  experiment={...experiment,...update};
  broadcast();
}
async function launchExperiment(mode,profile) {
  const tab=currentTab();
  const wc=tab?.view?.webContents;
  if (!tab || !wc || wc.isDestroyed() || !/^https?:\/\//.test(tab.url)) throw Error('Open an HTTP or HTTPS website before running experiments.');
  if (experimentRunning) throw Error('Another experiment is still running');
  if (!['cache','throttle'].includes(mode)) throw Error('Invalid experiment');
  if (mode === 'throttle' && !['fast3g','slow3g'].includes(profile)) throw Error('Invalid network profile');
  const originalUrl=tab.url;
  experimentRunning=true;tab.experimentRunning=true;
  experimentStatus({status:'running',mode,profile:mode==='throttle'?profile:null,error:null,message:'Attaching to Chromium',result:null});
  const debuggerApi=wc.debugger;
  try {
    await configureInspection();
    if (!debuggerApi.isAttached()) throw Error('Chromium debugger could not be attached');
    const driver={
      async configure({cacheDisabled,profile:networkProfile}){
        if (wc.isDestroyed()) throw Error('Tab was closed');
        await debuggerApi.sendCommand('Network.setCacheDisabled',{cacheDisabled});
        await debuggerApi.sendCommand('Network.emulateNetworkConditions',{offline:PROFILES[networkProfile].offline,latency:PROFILES[networkProfile].latency,downloadThroughput:PROFILES[networkProfile].downloadThroughput,uploadThroughput:PROFILES[networkProfile].uploadThroughput});
      },
      async measure({ignoreCache,timeoutMs}){
        if (wc.isDestroyed() || tab.url !== originalUrl || tab.id !== activeId) throw Error('Tab changed during experiment');
        tab.capture.clear();
        broadcast();
        const began=performance.now();
        await onceLoaded(wc,()=> ignoreCache?wc.reloadIgnoringCache():wc.reload(),timeoutMs);
        await new Promise(resolve=>setTimeout(resolve,250));
        return summarize(tab.capture.list(),performance.now()-began);
      },
      async reset(){
        if (!wc.isDestroyed() && debuggerApi.isAttached()){
          try{await debuggerApi.sendCommand('Network.setCacheDisabled',{cacheDisabled:false});}catch{}
          try{await debuggerApi.sendCommand('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});}catch{}
        }
      }
    };
    const comparison=await runExperiment({
      mode,profile,driver,
      onProgress:message=>{if(message!=='idle')experimentStatus({message});}
    });
    const result={...comparison,id:Date.now(),url:originalUrl,createdAt:Date.now()};
    store.saveExperiment(result);
    experimentStatus({status:'completed',message:'Both measurements completed',result,error:null});
  } catch(error) {
    experimentStatus({status:'error',message:null,error:String(error.message||error),result:null});
  } finally {
    tab.experimentRunning=false;
    experimentRunning=false;
    void configureInspection();
  }
}
async function dispatch(command, payload = {}) {
  if (!allowedCommands.has(command)) throw new Error('Unsupported browser command');
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) payload = {};
  const tab = currentTab();
  if (experimentRunning && ['new-tab','close-tab','activate-tab','navigate','home','back','forward','reload','stop'].includes(command)) {
    throw Error('Navigation is disabled while an experiment is running.');
  }
  switch (command) {
    case 'new-tab': createTab(); break;
    case 'duplicate-tab': if(tab && /^https?:\/\//.test(tab.url))createTab(tab.url);break;
    case 'reopen-closed-tab':reopenClosedTab();break;
    case 'reorder-tab':reorderTab(safeId(payload.fromId),safeId(payload.toId));break;
    case 'toggle-panel-size': panelWidth=panelWidth===400?520:400;layout();break;
    case 'toggle-mute': if(tab?.view){
      const wc=tab.view.webContents;wc.setAudioMuted(!wc.isAudioMuted());break;
    }break;
    case 'zoom': {
      const value=Number(payload.value);
      if(!Number.isFinite(value)||value<0.5||value>2)throw Error('Zoom must be between 50% and 200%');
      preferences=normalizePreferences({...preferences,zoomFactor:value});
      store.savePreferences(preferences);
      layout();
      for(const item of tabs)if(item.view&&!item.view.webContents.isDestroyed())item.view.webContents.setZoomFactor(preferences.zoomFactor);
      break;
    }
    case 'set-preferences':{
      preferences=normalizePreferences({...preferences,...payload.updates});
      store.savePreferences(preferences);
      layout();
      for(const item of tabs)if(item.view&&!item.view.webContents.isDestroyed())item.view.webContents.setZoomFactor(preferences.zoomFactor);
      break;
    }
    case 'find':{
      if(!tab?.view)break;
      const wc=tab.view.webContents;
      if(payload.close){
        wc.stopFindInPage('clearSelection');findState={visible:false,query:'',matches:0,active:0};
      }else{
        const query=typeof payload.query==='string'?payload.query.slice(0,160):'';
        findState={...findState,visible:true,query};
        if(query)wc.findInPage(query,{forward:payload.forward!==false,findNext:Boolean(payload.next)});
        else {wc.stopFindInPage('clearSelection');findState={visible:true,query:'',matches:0,active:0};}
      }
      break;
    }
    case 'clear-browsing-data':{
      if(!Array.isArray(payload.kinds)||!payload.kinds.length)throw Error('Choose data to clear');
      const kinds=payload.kinds.filter(x=>['history','cache','cookies'].includes(x));
      if(!kinds.length)throw Error('Unsupported data type');
      if(kinds.includes('history'))store.clearHistory();
      const ses=session.fromPartition('persist:layer-one');
      if(kinds.includes('cache'))await ses.clearCache();
      if(kinds.includes('cookies'))await ses.clearStorageData({storages:['cookies','localstorage','indexdb','serviceworkers']});
      break;
    }
    case 'get-page-details':break;
    case 'set-site-protection':{
      const host=hostOf(tab?.url);
      if(!host)throw Error('Open a website before changing its protection');
      if(typeof payload.enabled!=='boolean')throw Error('Protection must be enabled or disabled');
      if(payload.enabled)siteRules[host]=true;
      else delete siteRules[host];
      siteRules=normalizeRules(siteRules);
      store.saveSiteRules(siteRules);
      blockedTrackerCounts.delete(tab.id);
      break;
    }
    case 'export-bookmarks':{
      const output=await dialog.showSaveDialog(windowRef,{title:'Export bookmarks',defaultPath:'layer-one-bookmarks.json',filters:[{name:'JSON',extensions:['json']}]});
      if(!output.canceled&&output.filePath){
        fs.writeFileSync(output.filePath,JSON.stringify({format:'layer-one-bookmarks-v1',bookmarks:store.bookmarks().map(b=>({title:b.title,url:b.url}))},null,2),'utf8');
      }
      break;
    }
    case 'import-bookmarks':{
      const result=await dialog.showOpenDialog(windowRef,{title:'Import Layer One bookmarks',properties:['openFile'],filters:[{name:'JSON',extensions:['json']}]});
      if(result.canceled||!result.filePaths[0])break;
      const file=fs.statSync(result.filePaths[0]);
      if(file.size>512000)throw Error('Bookmark file too large');
      const contents=JSON.parse(fs.readFileSync(result.filePaths[0],'utf8'));
      if(contents.format!=='layer-one-bookmarks-v1'||!Array.isArray(contents.bookmarks))throw Error('Not a Layer One bookmarks export');
      for(const b of contents.bookmarks.slice(0,500)){
        if(safeWebUrl(b?.url))store.addBookmark(b.url,String(b.title||b.url).slice(0,120));
      }
      break;
    }
    case 'capture-page':{
      if(!tab?.view||tab.view.webContents.isDestroyed())throw Error('Open a website first');
      const out=await dialog.showSaveDialog(windowRef,{title:'Save page screenshot',defaultPath:'layer-one-capture.png',filters:[{name:'PNG image',extensions:['png']}]});
      if(!out.canceled&&out.filePath){
        const shot=await tab.view.webContents.capturePage();
        fs.writeFileSync(out.filePath,shot.toPNG());
      }
      break;
    }
    case 'close-tab': closeTab(safeId(payload.id) || activeId); break;
    case 'activate-tab': activateTab(safeId(payload.id)); break;
    case 'navigate': await navigate(tab, payload.input); break;
    case 'home': createTab(); break;
    case 'back':
      if (tab?.view?.webContents.navigationHistory.canGoBack()) tab.view.webContents.navigationHistory.goBack();
      break;
    case 'forward':
      if (tab?.view?.webContents.navigationHistory.canGoForward()) tab.view.webContents.navigationHistory.goForward();
      break;
    case 'reload': if (tab?.view) tab.view.webContents.reload(); break;
    case 'stop': if (tab?.view) tab.view.webContents.stop(); break;
    case 'toggle-devtools': if (tab?.view) tab.view.webContents.toggleDevTools(); break;
    case 'toggle-bookmark': bookmarkCurrent(); break;
    case 'delete-bookmark':
      if (typeof payload.url === 'string') store.deleteBookmark(payload.url);
      break;
    case 'clear-history': store.clearHistory(); break;
    case 'open-panel':
      if (payload.name === null) { panel=null; setPanel(null); }
      else if (['network', 'performance', 'experiments', 'os', 'sql', 'workspace', 'privacy', 'learn', 'bookmarks', 'history', 'downloads','settings'].includes(payload.name)) setPanel(payload.name);
      break;
    case 'clear-network': tab?.capture.clear(); break;
    case 'start-experiment':
      await launchExperiment(payload.mode,payload.profile || 'fast3g');
      break;
    case 'clear-experiments':store.clearExperiments();break;
    case 'run-native-probe':{
      if(nativeState.status==='running')throw Error('C++ probe already running');
      nativeState={status:'running',result:null,error:null};broadcast();
      try{nativeState={status:'completed',result:await runNativeExperiment(),error:null};}
      catch(error){nativeState={status:'error',result:null,error:String(error.message||error)};}
      break;
    }
    case 'set-tab-policy':
      if(typeof payload.enabled!=='boolean')throw Error('Policy enabled must be boolean');
      resourcePolicy={...resourcePolicy,enabled:payload.enabled};break;
    case 'suspend-background-tabs':
      await suspendInactiveTabs(true);break;
    case 'sql-query':
      sqlState={...sqlState,status:'running',error:null};broadcast();
      try{
        sqlState={...sqlState,status:'ready',queryResult:await sqlLab.execute(payload.sql),error:null};
      }catch(error){sqlState={...sqlState,status:'error',error:String(error.message||error)};}
      break;
    case 'sql-benchmark':
      sqlState={...sqlState,status:'running',error:null};broadcast();
      try{
        sqlState={...sqlState,status:'ready',benchmark:await sqlLab.benchmark(),error:null};
      }catch(error){sqlState={...sqlState,status:'error',error:String(error.message||error)};}
      break;
    case 'save-report':store.saveReport(validateReport(payload.report));break;
    case 'delete-report':
      if(!Number.isSafeInteger(payload.id)||payload.id<1)throw Error('Invalid report ID');
      store.deleteReport(payload.id);break;
    case 'export-report':{
      if(!Number.isSafeInteger(payload.id)||payload.id<1)throw Error('Invalid report ID');
      const report=store.reports().find(x=>x.id===payload.id);
      if(!report)throw Error('Report not found');
      const output=await dialog.showSaveDialog(windowRef,{
        title:'Export Layer One report',defaultPath:'layer-one-report.md',
        filters:[{name:'Markdown',extensions:['md']}]
      });
      if(!output.canceled&&output.filePath)fs.writeFileSync(output.filePath,reportMarkdown(report),'utf8');
      break;
    }
    case 'run-scheduler':
      osLabResult={kind:'scheduler',data:schedule(payload.jobs,payload.algorithm,payload.quantum===undefined?2:payload.quantum)};
      break;
    case 'run-memory':
      osLabResult={kind:'memory',data:replacePages(payload.references,payload.frames,payload.algorithm)};
      break;
  }
  return snapshot();
}
function registerDownloads() {
  const ses = session.fromPartition('persist:layer-one');
  ses.on('will-download', (_event, item) => {
    currentDownload={filename:item.getFilename(),url:item.getURL(),percent:0,state:'progressing'};
    broadcast();
    item.on('updated',()=>{
      const total=item.getTotalBytes();
      currentDownload={...currentDownload,percent:total>0?Math.min(100,Math.round(100*item.getReceivedBytes()/total)):0,state:item.isPaused()?'paused':'progressing'};
      scheduleBroadcast();
    });
    // Let Electron display the operating system Save dialog: no silent writes.
    if (typeof item.setSaveDialogOptions === 'function') {
      item.setSaveDialogOptions({ title: 'Save file — Layer One' });
    }
    const source = item.getURL();
    const filename = item.getFilename();
    item.once('done', (_e, state) => {
      currentDownload={filename,url:source,state,percent:state==='completed'?100:currentDownload?.percent||0};
      store.download(filename, source, state);
      broadcast();
    });
  });
}
function createWindow() {
  windowRef = new BrowserWindow({
    width: 1380, height: 880, minWidth: 760, minHeight: 500,
    backgroundColor: '#f6f8fc', title: 'Layer One', autoHideMenuBar: true,
    ...(process.platform==='win32' ? {titleBarStyle:'hidden',titleBarOverlay:{color:'#eef1f7',symbolColor:'#506181',height:46}} : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  windowRef.on('resize', layout);
  windowRef.on('close', () => { saveSession(); store?.flush(); });
  windowRef.on('closed', () => {
    if(resourceTimer){clearInterval(resourceTimer);resourceTimer=null;}
    if (refreshTimer) clearTimeout(refreshTimer);
    if (osMetricsTimer) clearInterval(osMetricsTimer);
    osMetricsTimer=null;
    refreshTimer = null;
    windowRef = null; tabs = []; activeId = null; panel = null; osMetrics=[];
  });
  windowRef.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  windowRef.webContents.on('will-navigate', event => event.preventDefault());
  windowRef.webContents.on('render-process-gone', (_event, details) => {
    console.error('Browser chrome renderer exited:',details?.reason);
    if (windowRef && !windowRef.isDestroyed())windowRef.webContents.reload();
  });
  windowRef.webContents.on('did-finish-load', broadcast);
  if (!app.isPackaged && process.env.LAYER_ONE_DEV_URL === 'http://127.0.0.1:5173') void windowRef.loadURL(process.env.LAYER_ONE_DEV_URL);
  else void windowRef.loadFile(path.join(__dirname, '../../dist/index.html'));
  const previous = store.getSession();
  if (preferences.restoreTabs && Array.isArray(previous?.tabs) && previous.tabs.length) {
    for (const url of previous.tabs.slice(0, 20)) {
      if (parseAddress(url).kind === 'url') createTab(url);
    }
    const idx = Number(previous.activeIndex) || 0;
    if (tabs.length && idx >= 0 && idx < tabs.length) activateTab(tabs[idx].id);
  }
  if (!tabs.length) createTab();
}
app.whenReady().then(async () => {
  if (process.env.NODE_ENV === 'development') console.log('Layer One development build');
  store = await createStore(app.getPath('userData'));
  preferences=normalizePreferences(store.getPreferences());
  siteRules=normalizeRules(store.getSiteRules());
  sqlLab = createSqlRunner({timeoutMs:15000});
  await sqlLab.ready;
  installSessionGuards(session.defaultSession);
  installSessionGuards(session.fromPartition('persist:layer-one'));
  installTrackerRules();
  registerDownloads();
  ipcMain.handle('layer-one:get-state', event => {
    if (event.sender !== windowRef?.webContents) throw new Error('Unauthorized caller');
    return snapshot();
  });
  ipcMain.handle('layer-one:command', (event, command, payload) => {
    if (event.sender !== windowRef?.webContents) throw new Error('Unauthorized caller');
    return dispatch(command, payload);
  });
  app.on('web-contents-created', (_event, contents) => {
    contents.on('will-attach-webview', event => event.preventDefault());
  });
  createWindow();
  resourceTimer=setInterval(()=>{
    if(resourcePolicy.enabled&&!experimentRunning)void suspendInactiveTabs(false).catch(error=>console.error('Tab resource manager:',error));
  },30000);
async function captureSmokeScreenshot(destination){
  if(!destination)return;
  fs.mkdirSync(path.dirname(destination),{recursive:true});
  // X11 screen capture works even when Electron's GPU screenshot API fails under Xvfb.
  if(process.platform==='linux'&&process.env.DISPLAY){
    try{
      const bounds=windowRef.getBounds();
      const geometry=String(bounds.width)+'x'+String(bounds.height)+'+'+String(bounds.x)+'+'+String(bounds.y);
      require('node:child_process').execFileSync('import',['-window','root','-crop',geometry,'-quality','85',destination],{timeout:8000,stdio:'pipe'});
      if(fs.existsSync(destination)&&fs.statSync(destination).size>5000)return;
    }catch(error){console.warn('X11_PREVIEW_UNAVAILABLE:',String(error?.message||error));}
  }
  try{
    const capture=await windowRef.webContents.capturePage();
    if(!capture.isEmpty())fs.writeFileSync(destination,capture.toPNG());
  }catch(error){console.warn('VISUAL_CAPTURE_UNAVAILABLE:',String(error?.message||error));}
}

  if (process.env.LAYER_ONE_SMOKE_URL) {
    try {
      if(windowRef.webContents.isLoadingMainFrame()){
        await new Promise(resolve=>windowRef.webContents.once('did-finish-load',resolve));
      }
      await new Promise(resolve=>setTimeout(resolve,450));
      const newtabReady=await windowRef.webContents.executeJavaScript("Boolean(document.querySelector('.newtab-layout') && document.querySelector('.browser-rail'))");
      if(!newtabReady)throw Error('New tab UI or engineering rail did not render');
      await captureSmokeScreenshot(process.env.LAYER_ONE_SMOKE_SCREENSHOT_PATH);
      const tab=currentTab();
      await navigate(tab,process.env.LAYER_ONE_SMOKE_URL);
      // Ordinary navigation is nonblocking: wait for commit in this test only.
      const navigateDeadline=Date.now()+10000;
      while(tab.view?.webContents.getURL()!==process.env.LAYER_ONE_SMOKE_URL && Date.now()<navigateDeadline){
        await new Promise(resolve=>setTimeout(resolve,50));
      }
      if (!tab || tab.error || tab.view?.webContents.getURL() !== process.env.LAYER_ONE_SMOKE_URL) {
        throw Error('Failed to navigate smoke test page');
      }
      if (windowRef.webContents.isLoadingMainFrame()) {
        await new Promise(resolve=>windowRef.webContents.once('did-finish-load',resolve));
      }
      const rendered=await windowRef.webContents.executeJavaScript("Boolean(document.querySelector('.browser-chrome') && document.querySelector('.nav-end'))");
      if (!rendered) throw Error('React browser chrome did not render');
      setPanel('performance');
      await new Promise(resolve=>setTimeout(resolve,170));
      const perfVisible=await windowRef.webContents.executeJavaScript("Boolean(document.querySelector('.perf-panel') && document.querySelector('.perf-metrics'))");
      if(!perfVisible)throw Error('Page Performance panel did not render');
      const observed=tab.timing.snapshot();
      if(observed.elapsedMs===null||observed.elapsedMs<0)throw Error('Navigation timing unavailable');
      setPanel('performance');
      setPanel('settings');
      await new Promise(resolve=>setTimeout(resolve,180));
      const settingsVisible=await windowRef.webContents.executeJavaScript("Boolean(document.querySelector('.settings-page') && document.querySelector('.ui-switch'))");
      if(!settingsVisible)throw Error('Settings panel did not render');
      const guideVisible=await windowRef.webContents.executeJavaScript("Boolean(document.querySelector('.guide-card'))");
      if(!guideVisible)throw Error('First-run explanatory guide did not render');
      setPanel('settings');
      setPanel('learn');
      await new Promise(resolve=>setTimeout(resolve,140));
      const helpVisible=await windowRef.webContents.executeJavaScript("Boolean(document.querySelector('.learn-panel') && document.querySelector('.learn-tools'))");
      if(!helpVisible)throw Error('In-app help center did not render');
      setPanel('learn');
      setPanel('privacy');
      await new Promise(resolve=>setTimeout(resolve,140));
      const privacyVisible=await windowRef.webContents.executeJavaScript("Boolean(document.querySelector('.privacy-panel') && document.querySelector('.privacy-control-card'))");
      if(!privacyVisible)throw Error('Site protection controls did not render');
      setPanel('privacy');
      setPanel('network');
      await configureInspection();
      await onceLoaded(tab.view.webContents,()=>tab.view.webContents.reload(),12000);
      await new Promise(resolve=>setTimeout(resolve,300));
      const requestClicked=await windowRef.webContents.executeJavaScript("(()=>{const row=document.querySelector('.network-row');if(!row)return false;row.click();return true;})()");
      if(!requestClicked)throw Error('Network request was not captured on reload');
      await new Promise(resolve=>setTimeout(resolve,150));
      const drawerVisible=await windowRef.webContents.executeJavaScript("Boolean(document.querySelector('.request-drawer') && document.querySelector('.request-drawer-tabs'))");
      if(!drawerVisible)throw Error('Clicking request did not reveal details drawer');
      await captureSmokeScreenshot(process.env.LAYER_ONE_SMOKE_NETWORK_SCREENSHOT_PATH);
      setPanel('network');

      setPanel('experiments');
      await launchExperiment('cache','fast3g');
      if (experiment.status!=='completed' || !experiment.result ||
          experiment.result.first.requests<1 || experiment.result.second.requests<1) {
        throw Error('Real CDP cache experiment failed: '+(experiment.error||'no requests'));
      }
      const result=await sqlLab.execute('SELECT COUNT(*) FROM employees');
      if(result.rows[0][0]!==12000 || !result.plan.length)throw Error('SQL lab smoke failed');
      const benchmark=await sqlLab.benchmark();
      if(benchmark.before.count!==benchmark.after.count)throw Error('SQL index result mismatch');
      store.saveReport(validateReport({kind:'sql',title:'Index',notes:'Measured',data:benchmark}));
      store.flush();
      if(!store.reports().some(x=>x.title==='Index'))throw Error('Workspace report storage failed');
      const cpu=schedule([{arrival:0,burst:5},{arrival:1,burst:2}],'rr',2);
      const memory=replacePages([1,2,1,3],2,'lru');
      if(cpu.results.length!==2 || memory.faults!==3)throw Error('OS algorithm smoke assertion failed');
      const graph=analyzeDependencies(tab.capture.list());
      if(!graph||!Array.isArray(graph.nodes))throw Error('Network dependency graph unavailable');
      const metrics=sanitizeMetrics(app.getAppMetrics());
      if(!metrics.length)throw Error('Could not read Electron process metrics');
      const native=await runNativeExperiment();
      if(native.status!=='passed'||native.results.length!==3)throw Error('Native C++ transport integration failed');
      setPanel(null);
      await configureInspection();
      createTab();
      tab.lastActiveAt=Date.now()-(IDLE_MS+30000);
      const suspended=await suspendInactiveTabs(false);
      if(suspended.suspended<1||!tab.suspended||tab.view)throw Error('Background tab resource manager did not suspend an idle tab');
      activateTab(tab.id);
      const restoredDeadline=Date.now()+10000;
      while(!tab.view&&Date.now()<restoredDeadline)await new Promise(r=>setTimeout(r,50));
      if(tab.suspended||!tab.view)throw Error('Suspended tab URL did not restore');
      console.log('LAYER_ONE_SMOKE_PASS: browser, CDP, native C++ HTTP, dependency graph, safe tab suspension, SQL and OS');
      app.exit(0);
    } catch(error) {
      console.error('LAYER_ONE_SMOKE_FAIL:',error);
      app.exit(1);
    }
    return;
  }
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
}).catch(error => { console.error('Layer One startup failed', error); app.quit(); });
app.on('before-quit', () => { saveSession(); store?.flush(); sqlLab?.close(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
