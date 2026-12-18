'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const channel = 'layer-one:state';
const commands = new Set(['new-tab', 'close-tab', 'activate-tab', 'navigate', 'back', 'forward', 'reload', 'stop', 'home', 'toggle-devtools']);
contextBridge.exposeInMainWorld('layerOne', Object.freeze({
  dispatch: (command, payload = {}) => {
    if (!commands.has(command)) return Promise.reject(new Error('Unknown browser command'));
    return ipcRenderer.invoke('layer-one:command', command, payload);
  },
  getState: () => ipcRenderer.invoke('layer-one:get-state'),
  onFocusAddress: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = () => callback();
    ipcRenderer.on('layer-one:focus-address', listener);
    return () => ipcRenderer.removeListener('layer-one:focus-address', listener);
  },
  onState: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, state) => callback(state);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  }
}));
