// Où ranger la sauvegarde ? (couche d'affichage, pas de logique de jeu)
// - Dans Electron : un fichier dans le dossier de données de l'application,
//   avec copie de secours (via window.plateforme.sauvegarde, côté Electron).
// - Dans un navigateur : le stockage local du navigateur, avec copie de secours.
// Le contenu (texte) est produit et vérifié par src/logique/sauvegarde.js.

const CLE = 'pp-sauvegarde';
const CLE_SECOURS = 'pp-sauvegarde-secours';

function ressembleASauvegarde(texte) {
  try { return ['clean-island', 'plage-propre'].includes(JSON.parse(texte)?.format); } catch { return false; }
}

function stockageElectron(api) {
  let dossier = '';
  return {
    lieu: 'fichier',
    get description() { return dossier ? `Fichier : ${dossier}` : 'Fichier dans le dossier du jeu'; },
    async lire() {
      const r = await api.lire();
      dossier = r.dossier ?? '';
      return r;
    },
    ecrire: (texte) => api.ecrire(texte),
    ecrireSync: (texte) => api.ecrireSync(texte),
    effacer: () => api.effacer(),
    exporter: (texte) => api.exporter(texte),
    importer: () => api.importer(),
  };
}

function stockageNavigateur() {
  const lireCle = (cle) => { try { return localStorage.getItem(cle); } catch { return null; } };
  function ecrire(texte) {
    try {
      const ancienne = lireCle(CLE);
      if (ancienne && ressembleASauvegarde(ancienne)) localStorage.setItem(CLE_SECOURS, ancienne);
      localStorage.setItem(CLE, texte);
      return { ok: true };
    } catch (e) {
      return { ok: false, erreur: e.message };
    }
  }
  return {
    lieu: 'navigateur',
    description: 'Navigateur (stockage local de ce navigateur, sur ce PC)',
    async lire() { return { principal: lireCle(CLE), secours: lireCle(CLE_SECOURS) }; },
    async ecrire(texte) { return ecrire(texte); },
    ecrireSync: ecrire,
    async effacer() {
      try { localStorage.removeItem(CLE); localStorage.removeItem(CLE_SECOURS); } catch { /* rien */ }
      return { ok: true };
    },
    async exporter(texte) {
      const lien = document.createElement('a');
      lien.href = URL.createObjectURL(new Blob([texte], { type: 'application/json' }));
      lien.download = `clean-island-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      setTimeout(() => URL.revokeObjectURL(lien.href), 5000);
      return { ok: true };
    },
    importer() {
      return new Promise((resoudre) => {
        const champ = document.createElement('input');
        champ.type = 'file';
        champ.accept = '.json,application/json';
        champ.addEventListener('change', async () => {
          const f = champ.files?.[0];
          if (!f) { resoudre({ ok: false, annule: true }); return; }
          if (f.size > 5 * 1024 * 1024) { resoudre({ ok: false, erreur: 'fichier trop gros' }); return; }
          resoudre({ ok: true, texte: await f.text() });
        });
        champ.click();
      });
    },
  };
}

export function creerStockage() {
  const api = window.plateforme?.sauvegarde;
  return api ? stockageElectron(api) : stockageNavigateur();
}
