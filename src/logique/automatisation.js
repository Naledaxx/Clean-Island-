// Automatisation (bénévoles, machines, véhicules, drones et robots, usine) :
// calculs purs sur l'état. Aucune dépendance d'affichage ni de disque.
// Les valeurs viennent de donnees.automatisation (src/donnees/equilibrage.js).
//
// Chaque article d'automatisation peut avoir :
//   cadence          déchets/s par unité (articles qui ramassent)
//   entretien        capsules/s par unité (carburant) ; panne sans capsules
//   cycle            'fatigue' (bénévoles) ou 'batterie' (drones, robots) : travail puis repos
//   besoinEnergie    énergie par unité (usine) ; fournie par les articles à `energie`
//   niveaux[]        paliers à prix fixes (niveau n = n-ième achat), avec selon l'article :
//                    repos (réduit un cycle), capacite (réserve), energie (fournie), part (vente auto)

import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import { effetsEquipement, bonusCadence } from './equipement.js';
import { facteursGestion, facteurAuto } from './gestion.js';

/** Articles qui ramassent (ont une cadence). */
export function idsUnites(donnees = EQUILIBRAGE) {
  return Object.keys(donnees.automatisation).filter((id) => donnees.automatisation[id].cadence > 0);
}

/** État d'automatisation vide d'une île (niveaux à 0). */
export function creerAutomatisation(donnees = EQUILIBRAGE) {
  const niveaux = Object.fromEntries(Object.keys(donnees.automatisation).map((id) => [id, 0]));
  return {
    niveaux, // id d'article → niveau acheté (bénévoles : nombre de bénévoles, etc.)
    reserve: 0, // déchets en attente de vente au kiosque
    energie: 1, // cycle « fatigue » des bénévoles : énergie (0 à 1)…
    enRepos: false, // … et repos en cours
    batterie: { energie: 1, enRepos: false }, // cycle « batterie » des drones et robots
    panne: false, // machines arrêtées faute de capsules pour le carburant
    accumulateur: 0, // fraction de déchet en cours (production continue)
    ramasseTotal: 0, // déchets ramassés par l'automatisation sur cette île
  };
}

export function niveauAuto(etat, ile, id) {
  return etat.iles[ile]?.auto?.niveaux[id] ?? 0;
}

/** Valeur du niveau acheté d'un article (ex. capacité de la réserve), ou `defaut`. */
function valeurNiveau(niveaux, id, champ, defaut, donnees) {
  const n = niveaux[id] ?? 0;
  return n > 0 ? donnees.automatisation[id].niveaux[n - 1][champ] : defaut;
}

export function capaciteReserve(etat, ile, donnees = EQUILIBRAGE) {
  return valeurNiveau(etat.iles[ile]?.auto?.niveaux ?? {}, 'reserve', 'capacite', donnees.automatisation.reserve.capaciteDeBase, donnees);
}

/** Durée de repos d'un cycle, réduite par l'article qui l'améliore (local de repos, bornes). */
function reposCycle(nomCycle, niveaux, donnees) {
  const c = donnees.cycles[nomCycle];
  return valeurNiveau(niveaux, c.ameliore, 'repos', c.repos, donnees);
}

export function dureeRepos(etat, ile, donnees = EQUILIBRAGE, nomCycle = 'fatigue') {
  return reposCycle(nomCycle, etat.iles[ile]?.auto?.niveaux ?? {}, donnees);
}

/** État d'un cycle sur une île : { energie, enRepos } (la fatigue est rangée à la racine). */
export function etatCycle(auto, nomCycle) {
  return nomCycle === 'fatigue' ? auto : auto.batterie;
}

/** Bonus des bénévoles aux catégories suivantes. */
export function bonusDesBenevoles(etat, ile, donnees = EQUILIBRAGE) {
  return niveauAuto(etat, ile, 'benevoles') * donnees.bonusBenevole;
}

/** Énergie fournie et demandée sur une île (usine). */
function bilanEnergie(niveaux, donnees, solaire = 1) {
  let fournie = 0, besoin = 0;
  for (const [id, def] of Object.entries(donnees.automatisation)) {
    const n = niveaux[id] ?? 0;
    if (!n) continue;
    if (def.niveaux[0].energie !== undefined) fournie += def.niveaux[n - 1].energie * solaire; // nuages et pluie : moins de soleil
    if (def.besoinEnergie) besoin += n * def.besoinEnergie;
  }
  return { fournie, besoin, facteur: besoin > 0 ? Math.min(1, fournie / besoin) : 1 };
}

/** Débit plein (déchets/s) d'un article sur une île, sans repos ni panne. */
function debitPlein(id, niveaux, ile, donnees, effets, gestion = null) {
  const def = donnees.automatisation[id];
  const n = niveaux[id] ?? 0;
  if (!n || !def.cadence) return 0;
  const eff = donnees.iles[ile]?.efficacite?.[def.categorie] ?? 1;
  const bonus = def.categorie === 'benevoles' ? 1 : 1 + (niveaux.benevoles ?? 0) * donnees.bonusBenevole;
  return n * def.cadence * eff * bonus * (1 + bonusCadence(effets, def.categorie)) * (gestion ? facteurAuto(gestion, id, def) : 1);
}

/**
 * Débits théoriques (déchets/s) d'une île, à niveaux donnés (pour l'avant/après des
 * achats). `niveaux` remplace les niveaux de l'état si fourni.
 * Renvoie aussi : benevolesPlein / benevolesMoyen, machines (tout sauf les bénévoles),
 * entretien (capsules/s), energie { fournie, besoin, facteur }, moyen (déchets/s moyens).
 */
export function debitsAuto(etat, ile, donnees = EQUILIBRAGE, niveaux = etat.iles[ile]?.auto?.niveaux ?? {}) {
  const gestion = facteursGestion(etat, donnees);
  const energie = bilanEnergie(niveaux, donnees, gestion.solaire);
  const effets = effetsEquipement(etat, donnees);
  const parId = {};
  let benevolesPlein = 0, benevolesMoyen = 0, machines = 0, entretien = 0;
  for (const id of idsUnites(donnees)) {
    const def = donnees.automatisation[id];
    const plein = debitPlein(id, niveaux, ile, donnees, effets, gestion);
    if (!plein) continue;
    let moyen = plein;
    if (def.cycle) {
      const c = donnees.cycles[def.cycle];
      moyen *= c.travail / (c.travail + reposCycle(def.cycle, niveaux, donnees));
    }
    if (def.besoinEnergie) moyen *= energie.facteur;
    parId[id] = moyen;
    entretien += (niveaux[id] ?? 0) * (def.entretien ?? 0) * effets.entretien;
    if (def.categorie === 'benevoles') { benevolesPlein += plein; benevolesMoyen += moyen; } else machines += moyen;
  }
  return { parId, benevolesPlein, benevolesMoyen, machines, entretien, energie, moyen: benevolesMoyen + machines };
}

/** Prochain niveau achetable d'un article (ou null au maximum). */
export function prochainNiveauAuto(etat, ile, id, donnees = EQUILIBRAGE) {
  const def = donnees.automatisation[id];
  const n = niveauAuto(etat, ile, id);
  return def?.niveaux[n] ? { ...def.niveaux[n], niveau: n + 1 } : null;
}

/** Conditions non remplies pour acheter un article ({ id: niveau requis } manquants). */
export function prerequisManquants(etat, ile, id, donnees = EQUILIBRAGE) {
  const req = donnees.automatisation[id]?.requiert ?? {};
  return Object.fromEntries(Object.entries(req).filter(([r, n]) => niveauAuto(etat, ile, r) < n));
}

/** Retire `k` déchets des zones de l'île, au prorata de ce qui reste. Renvoie le nombre retiré. */
function retirerDesZones(ileEtat, k) {
  const zones = Object.values(ileEtat.zones);
  const total = zones.reduce((s, z) => s + z.restant, 0);
  k = Math.min(k, total);
  if (k <= 0) return 0;
  let reste = k;
  for (const z of zones) {
    const part = Math.min(z.restant, Math.floor((k * z.restant) / total));
    z.restant -= part;
    reste -= part;
  }
  // Le reste (arrondis) va aux zones les plus fournies.
  for (const z of [...zones].sort((a, b) => b.restant - a.restant)) {
    if (reste <= 0) break;
    const part = Math.min(z.restant, reste);
    z.restant -= part;
    reste -= part;
  }
  return k - reste;
}

/** Fait avancer un cycle travail/repos pendant dt ; renvoie le temps de travail effectif. */
function avancerCycle(cycle, dt, dTravail, dRepos) {
  let travail = 0, t = dt;
  for (let garde = 0; t > 1e-9 && garde < 1000; garde++) {
    if (!cycle.enRepos) {
      const d = Math.min(t, cycle.energie * dTravail);
      cycle.energie -= d / dTravail;
      travail += d;
      t -= d;
      if (cycle.energie <= 1e-9) { cycle.energie = 0; cycle.enRepos = true; }
    } else {
      const d = Math.min(t, (1 - cycle.energie) * dRepos);
      cycle.energie += d / dRepos;
      t -= d;
      if (cycle.energie >= 1 - 1e-9) { cycle.energie = 1; cycle.enRepos = false; }
    }
  }
  return travail;
}

/**
 * Fait travailler l'automatisation de toutes les îles pendant `dt` secondes.
 * Cycles (fatigue, batterie) ; carburant payé en capsules (panne sans capsules) ;
 * énergie de l'usine ; arrêt quand la réserve est pleine ; vente automatique.
 */
export function avancerAutomatisation(etat, dt, donnees = EQUILIBRAGE) {
  const A = donnees.automatisation;
  const unites = idsUnites(donnees);
  const effets = effetsEquipement(etat, donnees);
  const gestion = facteursGestion(etat, donnees);
  for (const [idIle, ileEtat] of Object.entries(etat.iles)) {
    const auto = ileEtat.auto;
    if (!auto) continue;
    auto.batterie ??= { energie: 1, enRepos: false };
    const niveaux = auto.niveaux;

    // --- Cycles : temps de travail effectif pendant dt (seulement s'ils servent)
    const travailParCycle = {};
    for (const nomCycle of Object.keys(donnees.cycles)) {
      const utilise = unites.some((id) => A[id].cycle === nomCycle && (niveaux[id] ?? 0) > 0);
      travailParCycle[nomCycle] = utilise
        ? avancerCycle(etatCycle(auto, nomCycle), dt, donnees.cycles[nomCycle].travail, reposCycle(nomCycle, niveaux, donnees))
        : dt;
    }

    const place = capaciteReserve(etat, idIle, donnees) - auto.reserve - auto.accumulateur;
    if (place <= 0) { auto.panne = false; venteAuto(etat, auto, niveaux, donnees); continue; }

    // --- Production potentielle pendant dt, séparée selon le carburant
    const { facteur: facteurEnergie } = bilanEnergie(niveaux, donnees, gestion.solaire);
    let sansCarburant = 0, avecCarburant = 0, cout = 0;
    for (const id of unites) {
      const plein = debitPlein(id, niveaux, idIle, donnees, effets, gestion);
      if (!plein) continue;
      const def = A[id];
      const temps = def.cycle ? travailParCycle[def.cycle] : dt;
      const prod = plein * temps * (def.besoinEnergie ? facteurEnergie : 1);
      if (def.entretien) { avecCarburant += prod; cout += niveaux[id] * def.entretien * effets.entretien * dt; } else sansCarburant += prod;
    }
    // Les unités à carburant ne tournent que pour la place laissée par les autres.
    let fraction = avecCarburant > 0 ? Math.min(1, Math.max(0, place - sansCarburant) / avecCarburant) : 0;
    auto.panne = false;
    if (cout * fraction > etat.capsules) {
      fraction = cout > 0 ? etat.capsules / cout : 0;
      auto.panne = true;
    }
    etat.capsules = Math.max(0, etat.capsules - cout * fraction);
    etat.stats.capsulesDepensees += cout * fraction;

    // --- Déchets réellement ramassés (entiers), versés dans la réserve
    auto.accumulateur += Math.min(place, sansCarburant + avecCarburant * fraction);
    const k = Math.floor(auto.accumulateur);
    if (k > 0) {
      const pris = retirerDesZones(ileEtat, k);
      auto.accumulateur = pris < k ? 0 : auto.accumulateur - k; // île vide : on arrête d'accumuler
      auto.reserve += pris;
      auto.ramasseTotal += pris;
      etat.totalRamasse += pris;
    }
    venteAuto(etat, auto, niveaux, donnees);
  }
}

/** Vente automatique de la réserve d'une île (si achetée), avec la part prévue par le niveau. */
function venteAuto(etat, auto, niveaux, donnees) {
  const n = niveaux.vente_automatique ?? 0;
  if (!n || auto.reserve <= 0) return;
  const part = donnees.automatisation.vente_automatique.niveaux[n - 1].part;
  let m = 1;
  for (const v of donnees.valorisations) if (etat.valorisations.includes(v.id)) m *= v.multiplicateur;
  const gain = auto.reserve * m * part;
  etat.capsules += gain;
  etat.stats.vendus += auto.reserve;
  etat.stats.capsulesGagnees += gain;
  auto.reserve = 0;
}
