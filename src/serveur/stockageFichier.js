// Sauvegarde multijoueur sur disque (Node) : fichier principal + copie de secours,
// écriture atomique (fichier temporaire puis renommage). Séparée de la sauvegarde solo.

import { promises as fs } from 'node:fs';
import { dirname } from 'node:path';

/** Stockage pour le serveur : lire() renvoie le texte (principal, sinon secours) ou null. */
export function stockageFichier(chemin) {
  const secours = chemin.replace(/\.json$/i, '') + '-secours.json';
  return {
    chemin,
    async lire() {
      for (const f of [chemin, secours]) {
        try {
          const t = await fs.readFile(f, 'utf8');
          JSON.parse(t); // fichier abîmé : on essaie le suivant
          return t;
        } catch { /* suivant */ }
      }
      return null;
    },
    async ecrire(texte) {
      await fs.mkdir(dirname(chemin), { recursive: true });
      try { await fs.copyFile(chemin, secours); } catch { /* première sauvegarde */ }
      const tmp = `${chemin}.tmp`;
      await fs.writeFile(tmp, texte, 'utf8');
      await fs.rename(tmp, chemin);
    },
  };
}
