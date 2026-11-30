// Interface par-dessus la vue 3D. Lit l'état, ne le modifie jamais.

import { formaterNombre } from '../../logique/format.js';
import { EQUILIBRAGE } from '../../donnees/equilibrage.js';

const $ = (id) => document.getElementById(id);

export function creerHud() {
  const capsules = $('capsules');
  const ileNom = $('ile-nom');
  const viseur = $('viseur');
  const bulles = $('bulles');
  let dernierTexte = '';

  return {
    afficher(etat) {
      const texte = formaterNombre(etat.capsules);
      if (texte !== dernierTexte) {
        capsules.textContent = texte;
        dernierTexte = texte;
      }
      ileNom.textContent = EQUILIBRAGE.iles[etat.ileActuelle]?.nom ?? '';
    },
    cible(active) {
      viseur.classList.toggle('cible', active);
    },
    bulle(texte) {
      const b = document.createElement('div');
      b.className = 'bulle';
      b.textContent = texte;
      b.style.left = `${(Math.random() - 0.5) * 40}px`;
      bulles.appendChild(b);
      setTimeout(() => b.remove(), 950);
    },
  };
}
