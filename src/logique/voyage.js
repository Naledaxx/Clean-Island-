// Voyage entre les îles : radar (découverte d'une île quand la précédente est
// propre), bateau (achat unique), trajets. Calculs purs sur l'état.

import { EQUILIBRAGE } from '../donnees/equilibrage.js';

function restantIle(etat, ile) {
  return Object.values(etat.iles[ile]?.zones ?? {}).reduce((s, z) => s + z.restant, 0);
}
function stockIle(ile, donnees) {
  return Object.values(donnees.iles[ile]?.zones ?? {}).reduce((s, z) => s + z.stock, 0);
}

/** Fraction nettoyée d'une île (0 à 1). */
export function fractionNettoyee(etat, ile, donnees = EQUILIBRAGE) {
  const stock = stockIle(ile, donnees);
  return stock > 0 ? 1 - restantIle(etat, ile) / stock : 1;
}

/** Trajet entre deux îles (données), ou null s'il n'existe pas. Une île secrète est reliée à toutes les autres. */
export function trajet(a, b, donnees = EQUILIBRAGE) {
  if (a === b || !donnees.iles[a] || !donnees.iles[b]) return null;
  if (donnees.iles[a].secrete || donnees.iles[b].secrete) return { entre: [a, b], ...donnees.secrets.trajet };
  return donnees.voyage.trajets.find((t) => t.entre.includes(a) && t.entre.includes(b)) ?? null;
}

/** Durée du trajet vers `vers` depuis l'île actuelle (voyage rapide si déjà visitée). */
export function dureeTrajet(etat, vers, donnees = EQUILIBRAGE) {
  const t = trajet(etat.ileActuelle, vers, donnees);
  if (!t) return null;
  return etat.iles[vers]?.visitee ? t.dureeRapide : t.duree;
}

/** Ce qui manque pour la découverte d'une île par le radar : { depuis, seuil, fraction } ou null. */
export function conditionRadar(etat, ile, donnees = EQUILIBRAGE) {
  const acces = donnees.iles[ile]?.acces;
  if (!acces) return null;
  return { depuis: acces.depuis, seuil: acces.seuil, fraction: fractionNettoyee(etat, acces.depuis, donnees) };
}

/** Le radar révèle les îles dont l'île d'accès est assez nettoyée. */
export function majDecouvertes(etat, donnees = EQUILIBRAGE) {
  for (const [id, ile] of Object.entries(etat.iles)) {
    if (ile.decouverte) continue;
    const c = conditionRadar(etat, id, donnees);
    if (c && c.fraction >= c.seuil - 1e-12) {
      ile.decouverte = true;
      etat.derniereDecouverte = { ile: id, temps: etat.temps };
    }
  }
}

/** Destinations proposées depuis l'île actuelle (îles découvertes reliées par un trajet). */
export function destinations(etat, donnees = EQUILIBRAGE) {
  return Object.keys(etat.iles)
    .filter((id) => id !== etat.ileActuelle && etat.iles[id].decouverte && trajet(etat.ileActuelle, id, donnees))
    .map((id) => ({ id, duree: dureeTrajet(etat, id, donnees), visitee: Boolean(etat.iles[id].visitee) }));
}

/** Pourquoi on ne peut pas partir vers `vers` (texte), ou null si c'est possible. */
export function empechementDepart(etat, vers, donnees = EQUILIBRAGE) {
  if (etat.voyage) return 'Déjà en mer';
  if (!etat.bateau) return 'Il faut d\'abord acheter le bateau au kiosque';
  if (vers === etat.ileActuelle) return 'Tu es déjà sur cette île';
  if (!etat.iles[vers]?.decouverte) return donnees.iles[vers]?.secrete ? 'Île secrète pas encore trouvée' : 'Île pas encore détectée par le radar';
  if (!trajet(etat.ileActuelle, vers, donnees)) return 'Pas de route vers cette île';
  return null;
}

/** Fait avancer un voyage en cours ; à l'arrivée, le joueur est sur la nouvelle île. */
export function avancerVoyage(etat, dt) {
  const v = etat.voyage;
  if (!v) return;
  v.ecoule = Math.min(v.duree, v.ecoule + dt);
  if (v.ecoule >= v.duree) {
    etat.ileActuelle = v.vers;
    etat.iles[v.vers].visitee = true;
    etat.derniereArrivee = { ile: v.vers, temps: etat.temps };
    etat.voyage = null;
  }
}
