'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const commands = new Set([
  'new-tab', 'close-tab', 'activate-tab', 'navigate', 'back', 'forward', 'reload',
  'stop', 'home', 'toggle-devtools', 'toggle-bookmark', 'delete-bookmark',
  'clear-history', 'open-panel', 'clear-network',
  'start-experiment', 'run-scheduler', 'run-memory', 'clear-experiments',
  'sql-query', 'sql-benchmark', 'save-report', 'delete-report', 'export-report',
  'set-preferences', 'zoom', 'find', 'clear-browsing-data', 'duplicate-tab', 'toggle-mute', 'get-page-details',
  'reopen-closed-tab', 'export-bookmarks', 'import-bookmarks', 'capture-page', 'reorder-tab', 'toggle-panel-size', 'set-site-protection', 'run-native-probe', 'suspend-background-tabs', 'set-tab-policy'
]);
function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, ...args) => callback(...args);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}
contextBridge.exposeInMainWorld('layerOne', Object.freeze({
  dispatch: (command, payload = {}) => {
    if (!commands.has(command)) return Promise.reject(new Error('Unknown browser command'));
    return ipcRenderer.invoke('layer-one:command', command, payload);
  },
  getState: () => ipcRenderer.invoke('layer-one:get-state'),
  onFocusAddress: callback => subscribe('layer-one:focus-address', callback),
  onShowFind: callback => subscribe('layer-one:show-find', callback),
  onShowCommand: callback => subscribe('layer-one:show-command', callback),
  onState: callback => subscribe('layer-one:state', callback)
}));
