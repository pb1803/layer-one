'use strict';
const path = require('node:path');
const { app, BrowserWindow, WebContentsView, ipcMain, shell } = require('electron');
const { parseAddress } = require('./address.cjs');

const CHROME_HEIGHT = 112;
const START_PAGE = 'layerone://newtab';
let windowRef = null;
let tabs = [];
let activeId = null;
let nextId = 1;

function safeId(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}
function currentTab() { return tabs.find(t => t.id === activeId) || null; }
function tabSnapshot(tab) {
  return { id: tab.id, title: tab.title, url: tab.url, loading: tab.loading,
    canGoBack: Boolean(tab.view?.webContents.navigationHistory.canGoBack()),
    canGoForward: Boolean(tab.view?.webContents.navigationHistory.canGoForward()),
    error: tab.error || null };
}
function snapshot() { return { tabs: tabs.map(tabSnapshot), activeId }; }
function broadcast() {
  if (windowRef && !windowRef.isDestroyed()) windowRef.webContents.send('layer-one:state', snapshot());
}
function sizeView(view) {
  if (!windowRef || windowRef.isDestroyed()) return;
  const [width, height] = windowRef.getContentSize();
  view.setBounds({ x: 0, y: CHROME_HEIGHT, width: Math.max(0, width), height: Math.max(0, height - CHROME_HEIGHT) });
}
function layout() {
  const tab = currentTab();
  for (const item of tabs) {
    if (!item.view) continue;
    if (item.id === activeId) {
      if (item.view.webContents.isDestroyed()) continue;
      if (item.view._attached !== true) {
        windowRef.contentView.addChildView(item.view);
        item.view._attached = true;
      }
      sizeView(item.view);
    } else if (item.view._attached) {
      windowRef.contentView.removeChildView(item.view);
      item.view._attached = false;
    }
  }
  if (!tab?.view) broadcast();
}
function updateTab(tab) {
  if (!tabs.includes(tab)) return;
  if (tab.view && !tab.view.webContents.isDestroyed()) {
    const wc = tab.view.webContents;
    tab.url = wc.getURL() || tab.url;
    tab.title = wc.getTitle() || tab.title || 'New tab';
    tab.loading = wc.isLoading();
  }
  broadcast();
}
function attachBrowser(tab) {
  if (tab.view) return tab.view;
  const view = new WebContentsView({ webPreferences: {
    sandbox: true, contextIsolation: true, nodeIntegration: false,
    webSecurity: true, javascript: true
  } });
  tab.view = view;
  const wc = view.webContents;
  wc.on('before-input-event', (event, input) => {
    if (!(input.control || input.meta) || input.type !== 'keyDown') return;
    const key = input.key.toLowerCase();
    if (key === 'l') {
      event.preventDefault();
      windowRef?.webContents.focus();
      windowRef?.webContents.send('layer-one:focus-address');
    } else if (key === 't') {
      event.preventDefault();
      createTab();
    } else if (key === 'w') {
      event.preventDefault();
      closeTab(tab.id);
    } else if (key === 'r') {
      event.preventDefault();
      wc.reload();
    }
  });
  wc.setWindowOpenHandler(({ url }) => {
    const parsed = parseAddress(url);
    if (parsed.kind === 'url') createTab(parsed.url);
    return { action: 'deny' };
  });
  wc.on('will-navigate', (event, url) => {
    const parsed = parseAddress(url);
    if (parsed.kind !== 'url') event.preventDefault();
  });
  wc.on('page-title-updated', (_e, title) => { tab.title = title || 'Untitled'; updateTab(tab); });
  wc.on('did-start-loading', () => { tab.loading = true; tab.error = null; updateTab(tab); });
  wc.on('did-stop-loading', () => { tab.loading = false; updateTab(tab); });
  wc.on('did-navigate', () => updateTab(tab));
  wc.on('did-navigate-in-page', () => updateTab(tab));
  wc.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
    if (code !== -3 && isMainFrame) { tab.error = description; tab.loading = false; broadcast(); }
  });
  return view;
}
async function navigate(tab, input) {
  if (!tab || typeof input !== 'string' || input.length > 4096) return;
  const result = parseAddress(input);
  if (result.kind === 'empty') return;
  if (result.kind === 'blocked') {
    tab.error = result.reason;
    broadcast();
    return;
  }
  tab.error = null;
  const view = attachBrowser(tab);
  tab.url = result.url;
  tab.title = result.kind === 'search' ? 'Search' : new URL(result.url).hostname;
  layout();
  broadcast();
  try { await view.webContents.loadURL(result.url); }
  catch (error) { tab.error = String(error.message || error); broadcast(); }
}
function createTab(url = null) {
  const tab = { id: nextId++, title: 'New tab', url: START_PAGE, loading: false, error: null, view: null };
  tabs.push(tab);
  activeId = tab.id;
  layout();
  broadcast();
  if (url) void navigate(tab, url);
  return tab;
}
function activateTab(id) {
  if (!tabs.some(tab => tab.id === id)) return;
  activeId = id; layout(); broadcast();
}
function closeTab(id) {
  const index = tabs.findIndex(tab => tab.id === id);
  if (index < 0) return;
  const [tab] = tabs.splice(index, 1);
  if (tab.view) {
    if (tab.view._attached) windowRef.contentView.removeChildView(tab.view);
    if (!tab.view.webContents.isDestroyed()) tab.view.webContents.close();
  }
  if (!tabs.length) { createTab(); return; }
  if (activeId === id) activeId = tabs[Math.min(index, tabs.length - 1)].id;
  layout(); broadcast();
}
async function dispatch(command, payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) payload = {};
  const tab = currentTab();
  switch (command) {
    case 'new-tab': createTab(); break;
    case 'close-tab': closeTab(safeId(payload.id) || activeId); break;
    case 'activate-tab': activateTab(safeId(payload.id)); break;
    case 'navigate': await navigate(tab, payload.input); break;
    case 'home': if (tab) { const id = tab.id; closeTab(id); /* fresh local start tab */ } break;
    case 'back':
      if (tab?.view?.webContents.navigationHistory.canGoBack()) tab.view.webContents.navigationHistory.goBack();
      break;
    case 'forward':
      if (tab?.view?.webContents.navigationHistory.canGoForward()) tab.view.webContents.navigationHistory.goForward();
      break;
    case 'reload': if (tab?.view) tab.view.webContents.reload(); break;
    case 'stop': if (tab?.view) tab.view.webContents.stop(); break;
    case 'toggle-devtools':
      if (tab?.view) tab.view.webContents.toggleDevTools();
      break;
    default: throw new Error('Unsupported command');
  }
  return snapshot();
}
function createWindow() {
  windowRef = new BrowserWindow({
    width: 1380, height: 880, minWidth: 760, minHeight: 500,
    backgroundColor: '#f6f8fc', title: 'Layer One',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  windowRef.on('resize', layout);
  windowRef.on('closed', () => { windowRef = null; tabs = []; activeId = null; });
  windowRef.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  if (process.env.LAYER_ONE_DEV_URL) {
    void windowRef.loadURL(process.env.LAYER_ONE_DEV_URL);
  } else {
    void windowRef.loadFile(path.join(__dirname, '../../dist/index.html'));
  }
  windowRef.webContents.on('did-finish-load', broadcast);
  createTab();
}
app.whenReady().then(() => {
  ipcMain.handle('layer-one:get-state', () => snapshot());
  ipcMain.handle('layer-one:command', (_event, command, payload) => {
    if (_event.sender !== windowRef?.webContents) throw new Error('Unauthorized caller');
    return dispatch(command, payload);
  });
  app.on('web-contents-created', (_event, contents) => {
    contents.on('will-attach-webview', event => event.preventDefault());
  });
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
