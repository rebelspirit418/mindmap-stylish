'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mindmap', {
  platform: process.platform,
  info: () => ipcRenderer.invoke('app:info'),
  listMaps: () => ipcRenderer.invoke('maps:list'),
  loadMap: (id) => ipcRenderer.invoke('maps:load', id),
  saveMap: (map) => ipcRenderer.invoke('maps:save', map),
  saveMapSync: (map) => ipcRenderer.sendSync('maps:saveSync', map),
  deleteMap: (id) => ipcRenderer.invoke('maps:delete', id),
  openDataFolder: () => ipcRenderer.invoke('app:openDataFolder'),
  openExported: (p) => ipcRenderer.invoke('app:openExported', p),
  showExported: (p) => ipcRenderer.invoke('app:showExported', p),
  saveText: (opts) => ipcRenderer.invoke('export:text', opts),
  exportPDF: (opts) => ipcRenderer.invoke('export:pdf', opts),
  exportPNG: (opts) => ipcRenderer.invoke('export:png', opts),
  importJSON: () => ipcRenderer.invoke('import:json'),
  shortcutStatus: () => ipcRenderer.invoke('shortcut:status'),
  createShortcut: () => ipcRenderer.invoke('shortcut:create'),
  dismissShortcut: () => ipcRenderer.invoke('shortcut:dismiss')
});
