// Moteur côté client : détient l'état courant, envoie les actions à la logique
// et prévient les abonnés. C'est le SEUL endroit qui remplace l'état.
// (En multijoueur, `envoyer` partira vers le serveur.)

import { appliquerAction } from '../logique/actions.js';
import { creerRng } from '../logique/rng.js';
import { creerEtatInitial } from '../logique/etat.js';

export function creerMoteur(etatDepart = creerEtatInitial(), { dev = false } = {}) {
  let etat = etatDepart;
  const abonnes = new Set();

  return {
    get etat() {
      return etat;
    },
    envoyer(action) {
      const avant = etat;
      etat = appliquerAction(etat, action, { rng: creerRng(etat.graine), dev });
      if (etat !== avant) for (const f of abonnes) f(etat, avant, action);
      return etat;
    },
    abonner(f) {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
  };
}
