const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  savePdf: (options) => ipcRenderer.invoke('save-pdf', options),
  getRemoteStatus: () => ipcRenderer.invoke('get-remote-status'),
  discoverTerminalPcs: () => ipcRenderer.invoke('discover-terminal-pcs'),
  setRemoteUrl: (url) => ipcRenderer.invoke('set-remote-url', url)
});
