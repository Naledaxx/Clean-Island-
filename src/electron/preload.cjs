// Pont sécurisé entre Electron et le rendu. N'expose que le strict nécessaire.
const { contextBridge, ipcRenderer } = require('electron');

const info = ipcRenderer.sendSync('plateforme:info');

contextBridge.exposeInMainWorld('plateforme', {
  electron: true,
  dev: Boolean(info?.dev),
  version: info?.version ?? '?',
  modelesGlb: Array.isArray(info?.modelesGlb) ? info.modelesGlb : [],
});
