// Îles secrètes : petites îles cachées trouvées AU HASARD (générateur à graine
// injecté), une à la fois. Calculs purs sur l'état ; réglages dans `secrets` et
// `iles.<id>.secrete` (equilibrage.js).

import { EQUILIBRAGE } from '../donnees/equilibrage.js';

/** Identifiants des îles secrètes, dans l'ordre des données. */
export function ilesSecretes(donnees = EQUILIBRAGE) {
  return Object.keys(donnees.iles).filter((id) => donnees.iles[id].secrete);
}

export function estSecrete(ile, donnees = EQUILIBRAGE) {
  return Boolean(donnees.iles[ile]?.secrete);
}

/** Prochaine île secrète qu'on peut trouver maintenant (son île « après » a été visitée), ou null. */
export function secretATrouver(etat, donnees = EQUILIBRAGE) {
  return ilesSecretes(donnees).find((id) => {
    const ile = etat.iles[id];
    return ile && !ile.decouverte && etat.iles[donnees.iles[id].secrete.apres]?.visitee;
  }) ?? null;
}

/** Nombre d'îles secrètes trouvées et total. */
export function compteSecrets(etat, donnees = EQUILIBRAGE) {
  const ids = ilesSecretes(donnees);
  return { trouvees: ids.filter((id) => etat.iles[id]?.decouverte).length, total: ids.length };
}

/** Révèle l'île secrète à trouver. `comment` : 'bouteille' | 'traversee' | 'garantie'. */
function reveler(etat, id, comment) {
  etat.iles[id].decouverte = true;
  etat.secrets = { attente: 0 };
  etat.derniereDecouverte = { ile: id, temps: etat.temps, secrete: true, comment };
  return id;
}

/** Tente de trouver une île secrète avec la chance donnée ; renvoie l'île trouvée ou null. */
export function tenterSecret(etat, rng, chance, comment, donnees = EQUILIBRAGE) {
  const id = secretATrouver(etat, donnees);
  if (!id || !(chance > 0)) return null; // pas de tirage inutile : le hasard reste prévisible
  return rng.suivant() < chance ? reveler(etat, id, comment) : null;
}

/** Le temps passé à pouvoir trouver une île secrète finit par la révéler (garantie). */
export function avancerSecrets(etat, dt, donnees = EQUILIBRAGE) {
  const id = secretATrouver(etat, donnees);
  if (!id || etat.voyage) return;
  etat.secrets ??= { attente: 0 };
  etat.secrets.attente += dt;
  if (etat.secrets.attente >= donnees.secrets.garantie) reveler(etat, id, 'garantie');
}
