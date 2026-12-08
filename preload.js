const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  savePdf: (options) => ipcRenderer.invoke('save-pdf', options)
});
