// Gestion : saisons (tirées du temps de jeu), météo et événements aléatoires
// (générateur à graine injecté). Module pur. Sans `donnees.gestion`, tout vaut 1.

import { EQUILIBRAGE } from '../donnees/equilibrage.js';

/** État de départ de la gestion (météo, prochain événement). */
export function creerGestion(donnees = EQUILIBRAGE) {
  const g = donnees.gestion;
  return {
    meteo: 'soleil',
    meteoFin: g ? g.meteo.dureeMin : 0,
    evenement: null, // { id, debut, fin }
    prochainEvenement: g ? g.evenements.premier : 0,
  };
}

/** Saison actuelle (objet de données) et avancement (0 à 1) dans la saison. */
export function saison(etat, donnees = EQUILIBRAGE) {
  const g = donnees.gestion;
  if (!g) return null;
  const n = Math.floor(etat.temps / g.dureeSaison);
  return { ...g.saisons[n % g.saisons.length], avancement: (etat.temps % g.dureeSaison) / g.dureeSaison, annee: Math.floor(n / g.saisons.length) };
}

/** Données de la météo actuelle. */
export function meteo(etat, donnees = EQUILIBRAGE) {
  const g = donnees.gestion;
  if (!g) return null;
  const id = etat.gestion?.meteo ?? 'soleil';
  return { id, ...g.meteo.types[id] };
}

/** Événement en cours (données + temps restant), ou null. */
export function evenementEnCours(etat, donnees = EQUILIBRAGE) {
  const e = etat.gestion?.evenement;
  const def = e && donnees.gestion?.evenements.types[e.id];
  return def ? { id: e.id, ...def, restant: Math.max(0, e.fin - etat.temps) } : null;
}

/**
 * Facteurs de gestion du moment : ramassage (saison × événement), recharge, coups
 * doubles en plus, cadence de l'automatisation, véhicules/bateau, solaire, trajet.
 */
export function facteursGestion(etat, donnees = EQUILIBRAGE) {
  const f = { ramassage: 1, recharge: 1, double: 0, cadence: 1, vehicules: 1, bateau: 1, solaire: 1, trajet: 1 };
  if (!donnees.gestion) return f;
  f.ramassage = saison(etat, donnees).ramassage;
  const m = meteo(etat, donnees);
  f.vehicules = m.vehicules; f.bateau = m.bateau; f.solaire = m.solaire; f.trajet = m.trajet;
  const ev = evenementEnCours(etat, donnees)?.effet;
  if (ev) {
    f.ramassage *= ev.ramassage ?? 1;
    f.recharge *= ev.recharge ?? 1;
    f.double += ev.double ?? 0;
    f.cadence *= ev.cadence ?? 1;
  }
  return f;
}

/** Facteur de gestion pour un article d'automatisation (saison, événement, météo). */
export function facteurAuto(f, id, def) {
  let x = f.ramassage * f.cadence;
  if (id === 'bateau_collecteur') x *= f.bateau;
  else if (def.categorie === 'vehicules') x *= f.vehicules;
  return x;
}

function tirerPondere(rng, poids) {
  const entrees = Object.entries(poids).filter(([, p]) => p > 0);
  const total = entrees.reduce((s, [, p]) => s + p, 0);
  let x = rng.suivant() * total;
  for (const [id, p] of entrees) { x -= p; if (x < 0) return id; }
  return entrees[entrees.length - 1][0];
}

const aDeLAuto = (etat) => Object.values(etat.iles).some((i) => Object.values(i.auto?.niveaux ?? {}).some((n) => n > 0));

/** Fait avancer la météo et les événements (appelé par le tick, après le temps). */
export function avancerGestion(etat, rng, donnees = EQUILIBRAGE) {
  const g = donnees.gestion;
  if (!g) return;
  etat.gestion ??= creerGestion(donnees);
  const ge = etat.gestion;
  // Météo : nouveau temps selon la saison.
  if (etat.temps >= ge.meteoFin) {
    ge.meteo = tirerPondere(rng, saison(etat, donnees).meteo);
    ge.meteoFin = etat.temps + g.meteo.dureeMin + rng.suivant() * (g.meteo.dureeMax - g.meteo.dureeMin);
  }
  // Fin d'un événement.
  if (ge.evenement && etat.temps >= ge.evenement.fin) {
    ge.evenement = null;
    ge.prochainEvenement = etat.temps + g.evenements.intervalleMin + rng.suivant() * (g.evenements.intervalleMax - g.evenements.intervalleMin);
  }
  // Nouvel événement (pas en mer).
  if (!ge.evenement && !etat.voyage && etat.temps >= ge.prochainEvenement) {
    const auto = aDeLAuto(etat);
    const ids = Object.keys(g.evenements.types).filter((id) => auto || !g.evenements.types[id].requiertAuto);
    const id = ids[Math.floor(rng.suivant() * ids.length)];
    ge.evenement = { id, debut: etat.temps, fin: etat.temps + g.evenements.types[id].duree };
    etat.stats.evenements = (etat.stats.evenements ?? 0) + 1;
  }
}
