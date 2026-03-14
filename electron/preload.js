const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Document CRUD
  getAllDocuments: () => ipcRenderer.invoke('db:getAll'),
  getDocument: (id) => ipcRenderer.invoke('db:get', id),
  addDocument: (doc) => ipcRenderer.invoke('db:add', doc),
  updateDocument: (doc) => ipcRenderer.invoke('db:update', doc),
  deleteDocument: (id) => ipcRenderer.invoke('db:delete', id),
  // Check if running in Electron
  isElectron: true,
});
