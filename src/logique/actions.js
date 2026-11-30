// Point d'entrée UNIQUE pour modifier l'état : appliquerAction(etat, action, ctx).
// Renvoie un nouvel état ; l'état reçu n'est jamais modifié.
// ctx = { rng, donnees, dev } — le générateur à graine est injecté par l'appelant ;
// `dev` autorise les actions de développement (préfixe dev_).

import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import { creerRng } from './rng.js';
import {
  outilActif, statsOutil, multiplicateurGain, bonusZone, boutiqueIle, prochaineValorisation, inventairePlein,
} from './etat.js';

function payer(etat, prix) {
  if (!(prix >= 0) || etat.capsules < prix) return false;
  etat.capsules -= prix;
  etat.stats.capsulesDepensees += prix;
  etat.stats.achats += 1;
  return true;
}

const GESTIONNAIRES = {
  tick(etat, { dt }) {
    if (!(dt > 0)) return etat;
    etat.temps += dt;
    etat.recharge = Math.max(0, etat.recharge - dt);
    return etat;
  },

  ramasser(etat, { zone }, { rng, donnees }) {
    if (etat.recharge > 0) return etat; // clic ignoré pendant la recharge
    const stats = statsOutil(outilActif(etat), donnees);
    if (!stats) return etat;
    const z = etat.iles[etat.ileActuelle]?.zones[zone];
    if (!z || z.restant <= 0) return etat;

    // Quantité tirée dans la fourchette, puis bonus passifs de l'inventaire.
    // La partie décimale devient une chance d'un déchet en plus.
    const brute = rng.entier(stats.min, stats.max) * (1 + bonusZone(etat.inventaire, zone, donnees));
    const tiree = Math.floor(brute) + (rng.suivant() < brute - Math.floor(brute) ? 1 : 0);
    const quantite = Math.min(z.restant, tiree);
    const gain = quantite * multiplicateurGain(etat, donnees);
    z.restant -= quantite;
    etat.totalRamasse += quantite;
    etat.capsules += gain;
    etat.recharge = stats.recharge;
    etat.rechargeMax = stats.recharge;
    etat.stats.actionsManuelles += 1;
    etat.stats.ramasseManuel += quantite;
    etat.dernierRamassage = { quantite, gain, zone, ile: etat.ileActuelle, temps: etat.temps };
    return etat;
  },

  // --- Actions de développement : refusées hors mode développeur (ctx.dev). ---
  dev_definirRestant(etat, { zone, restant }, { dev }) {
    if (!dev) return etat;
    const z = etat.iles[etat.ileActuelle]?.zones[zone];
    if (!z) return etat;
    const delta = z.restant - Math.max(0, Math.floor(restant));
    z.restant -= delta;
    etat.totalRamasse += delta; // garde « total + restant = stock » cohérent
    return etat;
  },

  /** Achète un nouvel outil au shop de l'île. `remplacer` : emplacement à libérer si l'inventaire est plein. */
  acheterOutil(etat, { outil, remplacer }, { donnees }) {
    const boutique = boutiqueIle(etat.ileActuelle, donnees);
    const def = donnees.outils[outil];
    if (!def || !boutique?.outils.includes(outil)) return etat;
    if (etat.inventaire.some((o) => o.outil === outil)) return etat; // déjà possédé : on l'améliore
    const plein = inventairePlein(etat, donnees);
    if (plein && !(Number.isInteger(remplacer) && remplacer >= 0 && remplacer < etat.inventaire.length)) return etat;
    if (!payer(etat, def.niveaux[0].prix)) return etat;
    const objet = { outil, niveau: 1 };
    if (plein) {
      etat.inventaire[remplacer] = objet; // l'objet remplacé est perdu
      etat.emplacementActif = remplacer;
    } else {
      etat.inventaire.push(objet);
      etat.emplacementActif = etat.inventaire.length - 1;
    }
    return etat;
  },

  /** Améliore l'outil d'un emplacement d'un niveau (prix fixe du niveau suivant). */
  ameliorerOutil(etat, { index }, { donnees }) {
    const objet = etat.inventaire[index];
    if (!objet) return etat;
    const suivant = donnees.outils[objet.outil]?.niveaux[objet.niveau];
    if (!suivant) return etat; // niveau max
    if (!payer(etat, suivant.prix)) return etat;
    objet.niveau += 1;
    return etat;
  },

  /** Achète le prochain palier de valorisation, s'il est vendu sur cette île. */
  acheterValorisation(etat, { id }, { donnees }) {
    const v = prochaineValorisation(etat, donnees);
    if (!v || v.id !== id || v.ile !== etat.ileActuelle) return etat;
    if (!payer(etat, v.prix)) return etat;
    etat.valorisations.push(v.id);
    return etat;
  },

  dev_ajouterCapsules(etat, { quantite }, { dev }) {
    if (dev && quantite > 0) etat.capsules += quantite;
    return etat;
  },

  choisirEmplacement(etat, { index }) {
    if (index >= 0 && index < etat.inventaire.length) etat.emplacementActif = index;
    return etat;
  },
};

export const TYPES_ACTIONS = Object.keys(GESTIONNAIRES);

export function appliquerAction(etat, action, ctx = {}) {
  const gestion = GESTIONNAIRES[action?.type];
  if (!gestion) return etat;
  const donnees = ctx.donnees ?? EQUILIBRAGE;
  const rng = ctx.rng ?? creerRng(etat.graine);
  const copie = structuredClone(etat);
  const resultat = gestion(copie, action, { rng, donnees, dev: Boolean(ctx.dev) });
  resultat.graine = rng.etat();
  return resultat;
}
