// Création de l'état initial et lectures (sélecteurs) sur l'état.
// L'état est un objet JSON pur : pas de classes, pas de fonctions, pas de Map.

import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import { creerAutomatisation } from './automatisation.js';

export const VERSION_ETAT = 4; // 2 : déchets portés par objet ; 3 : automatisation par île ; 4 : voyage

export function creerEtatInitial(donnees = EQUILIBRAGE, graine = donnees.graineInitiale) {
  const iles = {};
  for (const [idIle, ile] of Object.entries(donnees.iles)) {
    const zones = {};
    for (const [idZone, zone] of Object.entries(ile.zones)) {
      zones[idZone] = { restant: zone.stock };
    }
    const depart = idIle === donnees.ileDepart;
    iles[idIle] = { decouverte: depart, visitee: depart, zones, auto: creerAutomatisation(donnees) };
  }
  return {
    version: VERSION_ETAT,
    graine: graine >>> 0,
    temps: 0, // secondes de jeu écoulées
    capsules: 0,
    totalRamasse: 0,
    ileActuelle: donnees.ileDepart,
    iles,
    // 5 emplacements maximum. `charge` = déchets portés par l'objet, à vendre au kiosque.
    inventaire: [{ outil: 'mains', niveau: 1, charge: 0 }],
    emplacementActif: 0,
    valorisations: [], // identifiants des paliers achetés
    recharge: 0, // secondes restantes avant la prochaine action manuelle
    rechargeMax: 0, // durée totale de la recharge en cours (pour la barre)
    stats: { actionsManuelles: 0, ramasseManuel: 0, capsulesDepensees: 0, achats: 0, vendus: 0, capsulesGagnees: 0 },
    dernierRamassage: null, // { quantite, zone, ile, temps } — lu par le rendu
    derniereVente: null, // { quantite, gain, temps } — lu par le rendu
    dernierRattrapage: null, // { secondes, ramasse, carburant } — progression hors ligne
    bateau: false, // bateau de l'association acheté ?
    voyage: null, // { de, vers, duree, ecoule } pendant une traversée
    derniereDecouverte: null, // { ile, temps } — le radar a détecté une île
    derniereArrivee: null, // { ile, temps } — arrivée sur une île
  };
}

// ---------------------------------------------------------------- sélecteurs

export function outilActif(etat) {
  return etat.inventaire[etat.emplacementActif] ?? null;
}

/** Statistiques d'un objet d'inventaire à son niveau (ou à `niveau` si donné). */
export function statsOutil(objet, donnees = EQUILIBRAGE, niveau = objet?.niveau) {
  if (!objet) return null;
  const def = donnees.outils[objet.outil];
  const n = def?.niveaux[niveau - 1];
  if (!n) return null;
  return {
    ...n,
    id: objet.outil,
    niveau,
    niveauMax: def.niveaux.length,
    nom: def.nom,
    icone: def.icone,
    description: def.description,
  };
}

/** Produit des multiplicateurs de Valorisation achetés : le gain par déchet. */
export function multiplicateurGain(etat, donnees = EQUILIBRAGE) {
  let m = 1;
  for (const v of donnees.valorisations) if (etat.valorisations.includes(v.id)) m *= v.multiplicateur;
  return m;
}

/** Somme des bonus passifs des objets de l'inventaire pour une zone. */
export function bonusZone(inventaire, zone, donnees = EQUILIBRAGE) {
  let b = 0;
  for (const objet of inventaire) {
    const p = statsOutil(objet, donnees)?.passif;
    if (p && (p.zone === zone || p.zone === 'partout')) b += p.bonus;
  }
  return b;
}

/** Quantité moyenne ramassée par seconde avec un outil, bonus passifs compris. */
export function debitMoyen(stats, bonus = 0) {
  if (!stats) return 0;
  return (((stats.min + stats.max) / 2) * (1 + bonus)) / stats.recharge;
}

export function boutiqueIle(ile, donnees = EQUILIBRAGE) {
  return donnees.boutiques[ile] ?? null;
}

/** Prochain palier de valorisation (dans l'ordre), ou null si tout est acheté. */
export function prochaineValorisation(etat, donnees = EQUILIBRAGE) {
  return donnees.valorisations.find((v) => !etat.valorisations.includes(v.id)) ?? null;
}

/** Nombre de déchets qu'un objet peut porter (à son niveau). */
export function capaciteObjet(objet, donnees = EQUILIBRAGE) {
  return statsOutil(objet, donnees)?.capacite ?? 0;
}

/** Place libre dans un objet avant qu'il soit plein. */
export function placeRestante(objet, donnees = EQUILIBRAGE) {
  if (!objet) return 0;
  return Math.max(0, capaciteObjet(objet, donnees) - (objet.charge ?? 0));
}

/** Total des déchets portés par tous les objets de l'inventaire (à vendre). */
export function chargeTotale(etat) {
  return etat.inventaire.reduce((s, o) => s + (o.charge ?? 0), 0);
}

/** Déchets de la réserve de l'île (ramassés par bénévoles et machines), à vendre. */
export function reserveIle(etat, ile = etat.ileActuelle) {
  return etat.iles[ile]?.auto?.reserve ?? 0;
}

/** Tout ce qui peut être vendu maintenant au kiosque : objets portés + réserve de l'île. */
export function aVendre(etat) {
  return chargeTotale(etat) + reserveIle(etat);
}

/** Capsules que rapporterait la vente de `quantite` déchets maintenant. */
export function valeurVente(etat, quantite = aVendre(etat), donnees = EQUILIBRAGE) {
  return quantite * multiplicateurGain(etat, donnees);
}

export function inventairePlein(etat, donnees = EQUILIBRAGE) {
  return etat.inventaire.length >= donnees.emplacementsInventaire;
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
