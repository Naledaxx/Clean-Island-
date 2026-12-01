// Pont sécurisé entre Electron et le rendu. N'expose que le strict nécessaire.
const { contextBridge, ipcRenderer } = require('electron');

const info = ipcRenderer.sendSync('plateforme:info');

contextBridge.exposeInMainWorld('plateforme', {
  electron: true,
  dev: Boolean(info?.dev),
  version: info?.version ?? '?',
  modelesGlb: Array.isArray(info?.modelesGlb) ? info.modelesGlb : [],
  // Multijoueur : héberger une partie (le serveur tourne dans l'application).
  multi: {
    heberger: (options) => ipcRenderer.invoke('multi:heberger', options),
    arreter: () => ipcRenderer.invoke('multi:arreter'),
    etat: () => ipcRenderer.invoke('multi:etat'),
  },
  // Sauvegarde sur disque (dossier de données de l'application)
  sauvegarde: {
    lire: () => ipcRenderer.invoke('sauvegarde:lire'),
    ecrire: (texte) => ipcRenderer.invoke('sauvegarde:ecrire', texte),
    ecrireSync: (texte) => ipcRenderer.sendSync('sauvegarde:ecrireSync', texte),
    effacer: () => ipcRenderer.invoke('sauvegarde:effacer'),
    exporter: (texte) => ipcRenderer.invoke('sauvegarde:exporter', texte),
    importer: () => ipcRenderer.invoke('sauvegarde:importer'),
  },
});
