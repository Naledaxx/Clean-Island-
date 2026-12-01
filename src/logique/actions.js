// Point d'entrée UNIQUE pour modifier l'état : appliquerAction(etat, action, ctx).
// Renvoie un nouvel état ; l'état reçu n'est jamais modifié.
// ctx = { rng, donnees, dev } — le générateur à graine est injecté par l'appelant ;
// `dev` autorise les actions de développement (préfixe dev_).

import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import { creerRng } from './rng.js';
import { avancerAutomatisation, prochainNiveauAuto, prerequisManquants } from './automatisation.js';
import { majDecouvertes, avancerVoyage, empechementDepart, dureeTrajet } from './voyage.js';
import { tenterSecret, avancerSecrets } from './secrets.js';
import { avancerGestion, facteursGestion } from './gestion.js';
import { majSucces } from './succes.js';
import {
  outilActif, statsEffectives, multiplicateurGain, bonusRamassage, chanceDouble, boutiqueIle, prochaineValorisation,
  inventairePlein, placeRestante, capaciteObjet,
} from './etat.js';
import { empechementEquipement } from './equipement.js';

function payer(etat, prix) {
  if (!(prix >= 0) || etat.capsules < prix) return false;
  etat.capsules -= prix;
  etat.stats.capsulesDepensees += prix;
  etat.stats.achats += 1;
  return true;
}

/** Vend des déchets portés : 1 capsule × produit des multiplicateurs de Valorisation. */
function encaisser(etat, quantite, donnees) {
  if (!(quantite > 0)) return 0;
  const gain = quantite * multiplicateurGain(etat, donnees);
  etat.capsules += gain;
  etat.stats.vendus += quantite;
  etat.stats.capsulesGagnees += gain;
  return gain;
}

// --- Le tick en trois morceaux (le multijoueur fait avancer le monde une fois, et
// chaque joueur à part). Ils modifient l'état reçu (copie déjà faite par l'appelant).

/** Monde, début du tick : horloge et automatisation de toutes les îles. */
export function tickMondeDebut(etat, dt, { donnees }) {
  etat.temps += dt;
  avancerAutomatisation(etat, dt, donnees);
}

/** Joueur : recharge de l'outil et traversée (une île secrète peut être aperçue à l'arrivée). */
export function tickJoueur(etat, dt, { rng, donnees }) {
  etat.recharge = Math.max(0, etat.recharge - dt);
  const enMer = Boolean(etat.voyage);
  avancerVoyage(etat, dt);
  if (enMer && !etat.voyage) tenterSecret(etat, rng, donnees.secrets.chanceTraversee, 'traversee', donnees);
}

/** Monde, fin du tick : garantie des îles secrètes, météo et événements. */
export function tickMondeFin(etat, dt, { rng, donnees }) {
  avancerSecrets(etat, dt, donnees);
  avancerGestion(etat, rng, donnees);
}

const GESTIONNAIRES = {
  tick(etat, { dt }, ctx) {
    if (!(dt > 0)) return etat;
    // Le même ordre qu'avant le multijoueur : monde (début), joueur, monde (fin).
    tickMondeDebut(etat, dt, ctx);
    tickJoueur(etat, dt, ctx);
    tickMondeFin(etat, dt, ctx);
    return etat;
  },

  ramasser(etat, { zone }, { rng, donnees }) {
    if (etat.recharge > 0) return etat; // clic ignoré pendant la recharge
    const objet = outilActif(etat);
    const stats = statsEffectives(etat, objet, donnees);
    if (!stats) return etat;
    const place = placeRestante(objet, donnees, etat);
    if (place <= 0) return etat; // objet plein : il faut vendre au kiosque
    const z = etat.iles[etat.ileActuelle]?.zones[zone];
    if (!z || z.restant <= 0) return etat;

    // Quantité tirée dans la fourchette, puis bonus passifs de l'inventaire.
    // La partie décimale devient une chance d'un déchet en plus.
    // Saison et événement (marée de déchets…) multiplient aussi la quantité.
    const brute = rng.entier(stats.min, stats.max) * (1 + bonusRamassage(etat, zone, donnees)) * facteursGestion(etat, donnees).ramassage;
    let tiree = Math.floor(brute) + (rng.suivant() < brute - Math.floor(brute) ? 1 : 0);
    // Association : petite chance de ramasser le double (tirage seulement si la chance existe).
    const double = chanceDouble(etat, donnees);
    const coupDouble = double > 0 && rng.suivant() < double;
    if (coupDouble) { tiree *= 2; etat.stats.coupsDoubles = (etat.stats.coupsDoubles ?? 0) + 1; }
    const quantite = Math.min(z.restant, tiree, place);
    z.restant -= quantite;
    etat.totalRamasse += quantite;
    objet.charge = (objet.charge ?? 0) + quantite; // porté par l'objet, payé à la vente
    etat.recharge = stats.recharge;
    etat.rechargeMax = stats.recharge;
    etat.stats.actionsManuelles += 1;
    etat.stats.ramasseManuel += quantite;
    etat.dernierRamassage = { quantite, zone, ile: etat.ileActuelle, temps: etat.temps, double: coupDouble };
    // Parfois, une bouteille à la mer contient la carte d'une île secrète.
    tenterSecret(etat, rng, donnees.secrets.chanceBouteille, 'bouteille', donnees);
    return etat;
  },

  /**
   * Rattrape un temps d'absence (progression hors ligne) : l'automatisation de toutes
   * les îles travaille pendant `secondes` (déjà plafonnées par l'appelant), par étapes.
   */
  rattraper(etat, { secondes }, ctx) {
    const total = Math.min(Math.max(0, Number(secondes) || 0), ctx.donnees.horsLigne.plafondHeures * 3600);
    if (total <= 0) return etat;
    const ramasseAvant = etat.totalRamasse, depenseAvant = etat.stats.capsulesDepensees;
    const pas = ctx.donnees.horsLigne.pas;
    for (let t = 0; t < total; t += pas) GESTIONNAIRES.tick(etat, { dt: Math.min(pas, total - t) }, ctx);
    etat.dernierRattrapage = {
      secondes: total,
      ramasse: etat.totalRamasse - ramasseAvant,
      carburant: etat.stats.capsulesDepensees - depenseAvant,
    };
    return etat;
  },

  /** Vend au kiosque de l'île les déchets portés par l'inventaire et la réserve de l'île. */
  vendre(etat, _action, { donnees }) {
    if (!boutiqueIle(etat.ileActuelle, donnees)) return etat;
    const auto = etat.iles[etat.ileActuelle].auto;
    const quantite = etat.inventaire.reduce((s, o) => s + (o.charge ?? 0), 0) + (auto?.reserve ?? 0);
    if (quantite <= 0) return etat;
    const gain = encaisser(etat, quantite, donnees);
    for (const o of etat.inventaire) o.charge = 0;
    if (auto) auto.reserve = 0;
    etat.derniereVente = { quantite, gain, temps: etat.temps };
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
    const objet = { outil, niveau: 1, charge: 0 };
    if (plein) {
      // L'objet remplacé est rendu au kiosque ; les déchets qu'il portait sont vendus.
      const ancien = etat.inventaire[remplacer];
      const quantite = ancien.charge ?? 0;
      if (quantite > 0) etat.derniereVente = { quantite, gain: encaisser(etat, quantite, donnees), temps: etat.temps };
      etat.inventaire[remplacer] = objet;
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

  /** Achète le prochain palier de valorisation de cette île (dans l'ordre de l'île). */
  acheterValorisation(etat, { id }, { donnees }) {
    const v = prochaineValorisation(etat, donnees);
    if (!v || v.id !== id || v.ile !== etat.ileActuelle) return etat;
    if (!payer(etat, v.prix)) return etat;
    etat.valorisations.push(v.id);
    return etat;
  },

  /** Achète un article d'équipement ou de l'association (achat unique, prix fixe). */
  acheterEquipement(etat, { id }, { donnees }) {
    if (empechementEquipement(etat, id, donnees)) return etat;
    if (!payer(etat, donnees.equipements[id].prix)) return etat;
    etat.equipements = [...(etat.equipements ?? []), id];
    return etat;
  },

  /** Dév. : remplit l'objet actif (sans toucher aux stocks des îles) pour tester l'état « plein ». */
  dev_remplirObjet(etat, _a, { dev, donnees }) {
    const objet = outilActif(etat);
    if (dev && objet) objet.charge = capaciteObjet(objet, donnees, etat);
    return etat;
  },

  /** Achète le niveau suivant d'un article d'automatisation sur l'île actuelle. */
  acheterAutomatisation(etat, { id }, { donnees }) {
    const ile = etat.ileActuelle;
    if (!boutiqueIle(ile, donnees)?.automatisation?.includes(id)) return etat;
    const suivant = prochainNiveauAuto(etat, ile, id, donnees);
    if (!suivant) return etat;
    if (Object.keys(prerequisManquants(etat, ile, id, donnees)).length) return etat;
    if (!payer(etat, suivant.prix)) return etat;
    etat.iles[ile].auto.niveaux[id] = suivant.niveau;
    return etat;
  },

  /** Achète le bateau de l'association (une seule fois, prix fixe). */
  acheterBateau(etat, _a, { donnees }) {
    if (etat.bateau || etat.voyage) return etat;
    if (!payer(etat, donnees.voyage.prixBateau)) return etat;
    etat.bateau = true;
    return etat;
  },

  /** Part en bateau vers une île découverte. Le trajet avance avec le temps (tick). */
  partir(etat, { vers }, { donnees }) {
    if (empechementDepart(etat, vers, donnees)) return etat;
    // Pluie et tempête rallongent la traversée.
    const f = facteursGestion(etat, donnees);
    const duree = dureeTrajet(etat, vers, donnees) * f.trajet;
    etat.voyage = { de: etat.ileActuelle, vers, duree, ecoule: 0 };
    if (etat.gestion?.meteo === 'tempete') etat.stats.traverseesTempete = (etat.stats.traverseesTempete ?? 0) + 1;
    etat.recharge = 0;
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
const EN_MER_AUTORISEES = new Set(['tick', 'rattraper', 'choisirEmplacement']);

export function appliquerAction(etat, action, ctx = {}) {
  const gestion = GESTIONNAIRES[action?.type];
  if (!gestion) return etat;
  const donnees = ctx.donnees ?? EQUILIBRAGE;
  const rng = ctx.rng ?? creerRng(etat.graine);
  // En mer, on ne ramasse, n'achète et ne vend rien : seuls le temps et le choix d'objet avancent.
  if (etat.voyage && !EN_MER_AUTORISEES.has(action.type) && !action.type.startsWith('dev_')) return etat;
  const copie = structuredClone(etat);
  const resultat = gestion(copie, action, { rng, donnees, dev: Boolean(ctx.dev) });
  majDecouvertes(resultat, donnees); // radar : une île propre révèle la suivante
  majSucces(resultat, donnees);
  resultat.graine = rng.etat();
  return resultat;
}
