// Couche 3 — code Electron : fenêtre, menus, accès disque.
// Aucune logique de jeu ici.

const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const estDev = !app.isPackaged || process.argv.includes('--dev');

function creerFenetre() {
  const fenetre = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'Plage Propre',
    icon: path.join(__dirname, '..', '..', 'build', 'icone.png'),
    backgroundColor: '#7ec8e3',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged, // désactivés dans la version finale
    },
  });

  Menu.setApplicationMenu(null);
  fenetre.once('ready-to-show', () => fenetre.show());
  fenetre.loadFile(path.join(__dirname, '..', 'rendu', 'index.html'));

  if (!app.isPackaged) {
    fenetre.webContents.on('before-input-event', (_e, input) => {
      if (input.type === 'keyDown' && input.key === 'F12') fenetre.webContents.toggleDevTools();
    });
  }
}

// Modèles Blender présents (assets/models/<id>.glb) : le rendu n'a pas accès au
// disque, la couche Electron lui donne la liste.
function modelesGlbPresents() {
  try {
    return fs.readdirSync(path.join(__dirname, '..', '..', 'assets', 'models'))
      .filter((f) => f.toLowerCase().endsWith('.glb'))
      .map((f) => f.slice(0, -4));
  } catch {
    return [];
  }
}

ipcMain.on('plateforme:info', (e) => {
  e.returnValue = { dev: estDev, version: app.getVersion(), modelesGlb: modelesGlbPresents() };
});

app.whenReady().then(() => {
  creerFenetre();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) creerFenetre();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

module.exports = { estDev };
