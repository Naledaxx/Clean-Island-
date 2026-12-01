// Écran des succès (touche J) : succès débloqués et avancement des autres.
// Lit l'état seulement ; les succès sont débloqués par la logique (succes.js).

import { EQUILIBRAGE } from '../../donnees/equilibrage.js';
import { avancementSucces } from '../../logique/succes.js';
import { formaterNombre } from '../../logique/format.js';
import { carteArticle, ligneComparaison } from './cartes.js';

const $ = (id) => document.getElementById(id);

/** Temps de jeu lisible : « 2 h 05 » ou « 12 min ». */
function duree(s) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
}

export function creerSucces({ surFermeture }) {
  const ecran = $('succes');
  const contenu = $('succes-contenu');
  let signature = '';

  function rendre(etat) {
    const liste = EQUILIBRAGE.succes;
    const obtenus = liste.filter((s) => etat.succes?.[s.id] !== undefined).length;
    $('succes-compte').textContent = `${obtenus} / ${liste.length} débloqués`;
    contenu.innerHTML = liste.map((s) => {
      const t = etat.succes?.[s.id];
      const base = { icone: 'trophee', nom: s.nom, description: s.description };
      if (t !== undefined) return carteArticle({ ...base, sous: `débloqué après ${duree(t)} de jeu`, etat: 'acquis', badge: 'Débloqué' });
      const a = avancementSucces(etat, s.condition);
      const chiffre = a.objectif > 1 ? `${formaterNombre(Math.min(a.valeur, a.objectif))} / ${formaterNombre(a.objectif)}` : 'pas encore';
      return carteArticle({ ...base, sous: 'à débloquer', etat: 'verrouille', badge: 'À débloquer', raison: 'Pas encore débloqué',
        comparaison: ligneComparaison('Avancement', null, chiffre) });
    }).join('');
  }

  $('succes-fermer').addEventListener('click', () => surFermeture(true));

  return {
    get ouverte() { return !ecran.classList.contains('cache'); },
    ouvrir(etat) {
      signature = '';
      ecran.classList.remove('cache');
      this.afficher(etat);
    },
    fermer() { ecran.classList.add('cache'); },
    afficher(etat) {
      if (!this.ouverte) return;
      const sig = JSON.stringify([etat.succes, Math.floor(etat.totalRamasse / 1000), Math.floor(etat.stats.capsulesGagnees / 1000)]);
      if (sig === signature) return;
      signature = sig;
      rendre(etat);
    },
  };
}
