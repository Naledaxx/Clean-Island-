// Création de l'état initial et lectures (sélecteurs) sur l'état.
// L'état est un objet JSON pur : pas de classes, pas de fonctions, pas de Map.

import { EQUILIBRAGE } from '../donnees/equilibrage.js';

export const VERSION_ETAT = 1;

export function creerEtatInitial(donnees = EQUILIBRAGE, graine = donnees.graineInitiale) {
  const iles = {};
  for (const [idIle, ile] of Object.entries(donnees.iles)) {
    const zones = {};
    for (const [idZone, zone] of Object.entries(ile.zones)) {
      zones[idZone] = { restant: zone.stock };
    }
    iles[idIle] = { decouverte: idIle === donnees.ileDepart, zones };
  }
  return {
    version: VERSION_ETAT,
    graine: graine >>> 0,
    temps: 0, // secondes de jeu écoulées
    capsules: 0,
    totalRamasse: 0,
    ileActuelle: donnees.ileDepart,
    iles,
    inventaire: [{ outil: 'mains', niveau: 1 }],
    emplacementActif: 0,
    recharge: 0, // secondes restantes avant la prochaine action manuelle
    rechargeMax: 0, // durée totale de la recharge en cours (pour la barre)
    stats: { actionsManuelles: 0, ramasseManuel: 0 },
    dernierRamassage: null, // { quantite, gain, zone, ile } — lu par le rendu
  };
}

// ---------------------------------------------------------------- sélecteurs

export function outilActif(etat) {
  return etat.inventaire[etat.emplacementActif] ?? null;
}

export function statsOutil(objet, donnees = EQUILIBRAGE) {
  if (!objet) return null;
  const def = donnees.outils[objet.outil];
  return def ? { ...def.niveaux[objet.niveau - 1], nom: def.nom, icone: def.icone } : null;
}

export function multiplicateurGain(_etat) {
  // Produit des multiplicateurs de Valorisation achetés (étape 2).
  return 1;
}

export function restantZone(etat, ile, zone) {
  return etat.iles[ile]?.zones[zone]?.restant ?? 0;
}

export function stockInitialZone(ile, zone, donnees = EQUILIBRAGE) {
  return donnees.iles[ile]?.zones[zone]?.stock ?? 0;
}

export function restantIle(etat, ile) {
  const z = etat.iles[ile]?.zones ?? {};
  return Object.values(z).reduce((s, x) => s + x.restant, 0);
}

export function stockInitialIle(ile, donnees = EQUILIBRAGE) {
  return Object.values(donnees.iles[ile]?.zones ?? {}).reduce((s, z) => s + z.stock, 0);
}

export function dechetsRestantsGlobal(etat, donnees = EQUILIBRAGE) {
  return donnees.totalDechets - etat.totalRamasse;
}

export function ileNettoyee(etat, ile) {
  return restantIle(etat, ile) <= 0;
}

export function jeuTermine(etat, donnees = EQUILIBRAGE) {
  return etat.totalRamasse >= donnees.totalDechets;
}

/** Fraction rechargée de l'outil, de 0 (vient de servir) à 1 (prêt). */
export function fractionRecharge(etat) {
  if (etat.recharge <= 0 || etat.rechargeMax <= 0) return 1;
  return 1 - etat.recharge / etat.rechargeMax;
}

/** Résumé de progression lu par l'interface. */
export function progression(etat, donnees = EQUILIBRAGE) {
  const ile = etat.ileActuelle;
  const initialIle = stockInitialIle(ile, donnees);
  const restant = restantIle(etat, ile);
  const zones = Object.entries(donnees.iles[ile].zones).map(([id, z]) => ({
    id,
    nom: z.nom,
    restant: etat.iles[ile].zones[id].restant,
    initial: z.stock,
  }));
  return {
    total: donnees.totalDechets,
    ramasses: etat.totalRamasse,
    restants: dechetsRestantsGlobal(etat, donnees),
    ile: { id: ile, nom: donnees.iles[ile].nom, restant, initial: initialIle, ramasses: initialIle - restant },
    zones,
  };
}
