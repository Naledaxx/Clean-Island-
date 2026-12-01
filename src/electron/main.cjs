// Couche 3 — code Electron : fenêtre, menus, accès disque.
// Aucune logique de jeu ici.

const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

// Mode développeur (galerie F3, actions de test) : seulement avec `npm run dev`,
// jamais dans la version installée (.exe), même avec --dev.
const estDev = !app.isPackaged && process.argv.includes('--dev');

// Tests automatiques : dossier de données séparé (ne touche pas à la vraie sauvegarde).
if (process.env.PLAGE_PROPRE_DONNEES) app.setPath('userData', process.env.PLAGE_PROPRE_DONNEES);

function creerFenetre() {
  const fenetre = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'Clean Island',
    icon: path.join(__dirname, '..', '..', 'assets', 'icone.png'),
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

// ---------------------------------------------------------------- sauvegarde
// Fichier principal + copie de secours dans le dossier de données de l'application.
// Écriture atomique : fichier temporaire puis renommage (jamais de fichier à moitié écrit).
// Le contenu (texte JSON) est produit et vérifié par la logique du jeu ; ici on vérifie
// seulement que c'est bien une sauvegarde avant d'écraser quoi que ce soit.
const TAILLE_MAX = 5 * 1024 * 1024;
const fichiers = () => {
  const dossier = app.getPath('userData');
  return {
    dossier,
    principal: path.join(dossier, 'sauvegarde.json'),
    secours: path.join(dossier, 'sauvegarde-secours.json'),
    temporaire: path.join(dossier, 'sauvegarde.tmp'),
  };
};

function estSauvegarde(texte) {
  if (typeof texte !== 'string' || texte.length > TAILLE_MAX) return false;
  // « plage-propre » : anciennes sauvegardes, d'avant le changement de nom
  try { return ['clean-island', 'plage-propre'].includes(JSON.parse(texte)?.format); } catch { return false; }
}

function lireSiPresent(chemin) {
  try { return fs.readFileSync(chemin, 'utf8'); } catch { return null; }
}

function ecrireSauvegarde(texte) {
  if (!estSauvegarde(texte)) return { ok: false, erreur: 'contenu invalide' };
  const f = fichiers();
  try {
    fs.mkdirSync(f.dossier, { recursive: true });
    fs.writeFileSync(f.temporaire, texte, 'utf8');
    // L'ancienne sauvegarde, si elle est valide, devient la copie de secours.
    const ancienne = lireSiPresent(f.principal);
    if (ancienne && estSauvegarde(ancienne)) fs.copyFileSync(f.principal, f.secours);
    fs.renameSync(f.temporaire, f.principal);
    return { ok: true };
  } catch (e) {
    return { ok: false, erreur: e.message };
  }
}

ipcMain.handle('sauvegarde:lire', () => {
  const f = fichiers();
  return { principal: lireSiPresent(f.principal), secours: lireSiPresent(f.secours), dossier: f.dossier };
});
ipcMain.handle('sauvegarde:ecrire', (_e, texte) => ecrireSauvegarde(texte));
// Version synchrone, pour la fermeture de la fenêtre (pas le temps d'attendre).
ipcMain.on('sauvegarde:ecrireSync', (e, texte) => { e.returnValue = ecrireSauvegarde(texte); });
ipcMain.handle('sauvegarde:effacer', () => {
  const f = fichiers();
  for (const c of [f.principal, f.secours, f.temporaire]) { try { fs.rmSync(c, { force: true }); } catch { /* rien */ } }
  return { ok: true };
});
ipcMain.handle('sauvegarde:exporter', async (e, texte) => {
  if (!estSauvegarde(texte)) return { ok: false, erreur: 'contenu invalide' };
  const date = new Date().toISOString().slice(0, 10);
  const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), {
    title: 'Exporter la sauvegarde', defaultPath: `clean-island-${date}.json`,
    filters: [{ name: 'Sauvegarde Clean Island', extensions: ['json'] }],
  });
  if (r.canceled || !r.filePath) return { ok: false, annule: true };
  try { fs.writeFileSync(r.filePath, texte, 'utf8'); return { ok: true, chemin: r.filePath }; } catch (err) { return { ok: false, erreur: err.message }; }
});
ipcMain.handle('sauvegarde:importer', async (e) => {
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), {
    title: 'Importer une sauvegarde', properties: ['openFile'],
    filters: [{ name: 'Sauvegarde Clean Island', extensions: ['json'] }],
  });
  if (r.canceled || !r.filePaths[0]) return { ok: false, annule: true };
  try {
    if (fs.statSync(r.filePaths[0]).size > TAILLE_MAX) return { ok: false, erreur: 'fichier trop gros' };
    return { ok: true, texte: fs.readFileSync(r.filePaths[0], 'utf8') };
  } catch (err) { return { ok: false, erreur: err.message }; }
});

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
