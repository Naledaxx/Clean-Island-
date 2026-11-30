// Point d'entrée UNIQUE pour modifier l'état : appliquerAction(etat, action, ctx).
// Renvoie un nouvel état ; l'état reçu n'est jamais modifié.
// ctx = { rng, donnees, dev } — le générateur à graine est injecté par l'appelant ;
// `dev` autorise les actions de développement (préfixe dev_).

import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import { creerRng } from './rng.js';
import { outilActif, statsOutil, multiplicateurGain } from './etat.js';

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

    const quantite = Math.min(z.restant, rng.entier(stats.min, stats.max));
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
