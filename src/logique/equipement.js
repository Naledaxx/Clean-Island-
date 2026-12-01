// Équipement du joueur et améliorations de l'association : achats uniques dont les
// effets se cumulent (voir `equipements` dans equilibrage.js). Module pur, sans
// dépendance à l'état complet pour éviter les imports circulaires.

import { EQUILIBRAGE } from '../donnees/equilibrage.js';

/** Effets cumulés des articles possédés (`possedes` = liste d'identifiants). */
export function cumulerEffets(possedes = [], donnees = EQUILIBRAGE) {
  const e = { capacite: 0, recharge: 1, portee: 0, vitesse: 0, quantite: {}, double: 0, cadence: {}, entretien: 1 };
  for (const id of possedes) {
    const f = donnees.equipements?.[id]?.effet;
    if (!f) continue;
    e.capacite += f.capacite ?? 0;
    e.recharge *= 1 - (f.recharge ?? 0);
    e.portee += f.portee ?? 0;
    e.vitesse += f.vitesse ?? 0;
    e.double += f.double ?? 0;
    e.entretien *= 1 - (f.entretien ?? 0);
    for (const [z, b] of Object.entries(f.quantite ?? {})) e.quantite[z] = (e.quantite[z] ?? 0) + b;
    for (const [c, b] of Object.entries(f.cadence ?? {})) e.cadence[c] = (e.cadence[c] ?? 0) + b;
  }
  return e;
}

/** Effets de l'équipement et de l'association possédés dans un état. */
export function effetsEquipement(etat, donnees = EQUILIBRAGE) {
  return cumulerEffets(etat?.equipements ?? [], donnees);
}

/** Bonus de cadence d'une catégorie d'automatisation (fraction). */
export function bonusCadence(effets, categorie) {
  return (effets.cadence[categorie] ?? 0) + (effets.cadence.toutes ?? 0);
}

/** Pourquoi un article ne peut pas être acheté sur l'île actuelle (texte), ou null. */
export function empechementEquipement(etat, id, donnees = EQUILIBRAGE) {
  const def = donnees.equipements?.[id];
  if (!def) return 'Article inconnu';
  if ((etat.equipements ?? []).includes(id)) return 'Déjà acheté';
  if (def.ile !== etat.ileActuelle) return 'Vendu sur une autre île';
  if (def.requiert && !(etat.equipements ?? []).includes(def.requiert)) {
    return `Il faut d'abord : ${donnees.equipements[def.requiert]?.nom ?? def.requiert}`;
  }
  return null;
}

/** Articles d'une catégorie ('equipement' | 'association') vendus sur une île. */
export function articlesEquipement(ile, categorie, donnees = EQUILIBRAGE) {
  return Object.entries(donnees.equipements ?? {})
    .filter(([, d]) => d.ile === ile && d.categorie === categorie)
    .map(([id]) => id);
}
