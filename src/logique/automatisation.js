// Automatisation (bénévoles, machines) : calculs purs sur l'état.
// Aucune dépendance d'affichage ni de disque. Les valeurs viennent de
// donnees.automatisation (src/donnees/equilibrage.js).

import { EQUILIBRAGE } from '../donnees/equilibrage.js';

export const IDS_UNITES = ['benevoles', 'aspirateur', 'cribleuse']; // articles qui ramassent
export const IDS_MACHINES = ['aspirateur', 'cribleuse'];

/** État d'automatisation vide d'une île (niveaux à 0). */
export function creerAutomatisation(donnees = EQUILIBRAGE) {
  const niveaux = Object.fromEntries(Object.keys(donnees.automatisation).map((id) => [id, 0]));
  return {
    niveaux, // id d'article → niveau acheté (bénévoles : nombre de bénévoles, etc.)
    reserve: 0, // déchets en attente de vente au kiosque
    energie: 1, // énergie des bénévoles (0 à 1)
    enRepos: false, // bénévoles partis se reposer
    panne: false, // machines arrêtées faute de capsules pour le carburant
    accumulateur: 0, // fraction de déchet en cours (production continue)
    ramasseTotal: 0, // déchets ramassés par l'automatisation sur cette île
  };
}

export function niveauAuto(etat, ile, id) {
  return etat.iles[ile]?.auto?.niveaux[id] ?? 0;
}

export function capaciteReserve(etat, ile, donnees = EQUILIBRAGE) {
  const def = donnees.automatisation.reserve;
  const n = niveauAuto(etat, ile, 'reserve');
  return n > 0 ? def.niveaux[n - 1].capacite : def.capaciteDeBase;
}

export function dureeRepos(etat, ile, donnees = EQUILIBRAGE) {
  const n = niveauAuto(etat, ile, 'local_repos');
  return n > 0 ? donnees.automatisation.local_repos.niveaux[n - 1].repos : donnees.automatisation.benevoles.fatigue.repos;
}

/** Bonus des bénévoles aux catégories suivantes (machines). */
export function bonusDesBenevoles(etat, ile, donnees = EQUILIBRAGE) {
  return niveauAuto(etat, ile, 'benevoles') * donnees.bonusBenevole;
}

/**
 * Débits théoriques (déchets/s) d'une île, à niveaux donnés (pour l'avant/après des
 * achats). `niveaux` remplace les niveaux de l'état si fourni.
 */
export function debitsAuto(etat, ile, donnees = EQUILIBRAGE, niveaux = etat.iles[ile]?.auto?.niveaux ?? {}) {
  const a = donnees.automatisation;
  const eff = donnees.iles[ile]?.efficacite ?? { benevoles: 1, machines: 1 };
  const nb = niveaux.benevoles ?? 0;
  const fatigue = a.benevoles.fatigue.travail;
  const repos = (niveaux.local_repos ?? 0) > 0 ? a.local_repos.niveaux[niveaux.local_repos - 1].repos : a.benevoles.fatigue.repos;
  const benevolesPlein = nb * a.benevoles.cadence * eff.benevoles; // quand ils travaillent
  const benevolesMoyen = benevolesPlein * (fatigue / (fatigue + repos)); // en tenant compte du repos
  const bonus = 1 + nb * donnees.bonusBenevole;
  let machines = 0, entretien = 0;
  for (const id of IDS_MACHINES) {
    const n = niveaux[id] ?? 0;
    machines += n * a[id].cadence * eff.machines * bonus;
    entretien += n * a[id].entretien;
  }
  return { benevolesPlein, benevolesMoyen, machines, entretien, moyen: benevolesMoyen + machines };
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

/**
 * Fait travailler l'automatisation de toutes les îles pendant `dt` secondes.
 * Bénévoles : cycles travail/repos (fatigue). Machines : carburant payé en capsules,
 * arrêt si les capsules manquent. Tout s'arrête quand la réserve est pleine.
 */
export function avancerAutomatisation(etat, dt, donnees = EQUILIBRAGE) {
  const a = donnees.automatisation;
  for (const [idIle, ileEtat] of Object.entries(etat.iles)) {
    const auto = ileEtat.auto;
    if (!auto) continue;
    const eff = donnees.iles[idIle]?.efficacite ?? { benevoles: 1, machines: 1 };
    const nb = auto.niveaux.benevoles ?? 0;
    const place = capaciteReserve(etat, idIle, donnees) - auto.reserve - auto.accumulateur;

    // --- Bénévoles : temps de travail effectif pendant dt (cycles travail / repos)
    let travail = 0;
    if (nb > 0) {
      const dTravail = a.benevoles.fatigue.travail;
      const dRepos = dureeRepos(etat, idIle, donnees);
      let t = dt;
      for (let garde = 0; t > 1e-9 && garde < 1000; garde++) {
        if (!auto.enRepos) {
          const d = Math.min(t, auto.energie * dTravail);
          auto.energie -= d / dTravail;
          travail += d;
          t -= d;
          if (auto.energie <= 1e-9) { auto.energie = 0; auto.enRepos = true; }
        } else {
          const d = Math.min(t, (1 - auto.energie) * dRepos);
          auto.energie += d / dRepos;
          t -= d;
          if (auto.energie >= 1 - 1e-9) { auto.energie = 1; auto.enRepos = false; }
        }
      }
    }
    if (place <= 0) { auto.panne = false; continue; } // réserve pleine : tout est à l'arrêt

    const prodBenevoles = nb * a.benevoles.cadence * eff.benevoles * travail;

    // --- Machines : production et carburant, limités par la place et les capsules
    const bonus = 1 + nb * donnees.bonusBenevole;
    let prodMachines = 0, cout = 0;
    for (const id of IDS_MACHINES) {
      const n = auto.niveaux[id] ?? 0;
      prodMachines += n * a[id].cadence * eff.machines * bonus * dt;
      cout += n * a[id].entretien * dt;
    }
    // Les machines ne tournent que pour la place laissée par les bénévoles.
    let fraction = prodMachines > 0 ? Math.min(1, Math.max(0, place - prodBenevoles) / prodMachines) : 0;
    auto.panne = false;
    if (cout * fraction > etat.capsules) {
      fraction = cout > 0 ? etat.capsules / cout : 0;
      auto.panne = true;
    }
    etat.capsules = Math.max(0, etat.capsules - cout * fraction);
    etat.stats.capsulesDepensees += cout * fraction;

    // --- Déchets réellement ramassés (entiers), versés dans la réserve
    auto.accumulateur += Math.min(place, prodBenevoles + prodMachines * fraction);
    const k = Math.floor(auto.accumulateur);
    if (k > 0) {
      const pris = retirerDesZones(ileEtat, k);
      auto.accumulateur = pris < k ? 0 : auto.accumulateur - k; // île vide : on arrête d'accumuler
      auto.reserve += pris;
      auto.ramasseTotal += pris;
      etat.totalRamasse += pris;
    }
  }
}
