// Multijoueur coopératif : une PARTIE = un monde partagé + une fiche par joueur.
// Module pur (aucun réseau ni disque) : le serveur l'utilise pour valider et calculer.
//
// Principe : pour une action d'un joueur, on recolle le monde et sa fiche en une
// « vue joueur » qui a exactement la forme d'un état solo, on applique la MÊME
// logique (appliquerAction), puis on redécoupe. Le rendu reçoit aussi cette vue.
//
// Différences avec le solo (décisions de l'utilisateur du 01/12/2026) :
//   - l'Association (onglet du kiosque) et le bateau sont partagés ;
//   - la réserve d'une île (bacs de tri), la vente automatique et le carburant sont
//     répartis à parts égales entre les joueurs connectés (chacun payé avec ses propres
//     valorisations) ; hors ligne (rattrapage), entre tous les joueurs de la partie ;
//   - le temps, la saison, la météo et les événements sont communs.

import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import { creerEtatInitial, VERSION_ETAT, multiplicateurGain } from './etat.js';
import { appliquerAction, tickMondeDebut, tickJoueur, tickMondeFin } from './actions.js';
import { majDecouvertes } from './voyage.js';
import { majSucces } from './succes.js';
import { creerRng } from './rng.js';
import { completer } from './sauvegarde.js';

/** Champs d'un état solo qui appartiennent au joueur ; tout le reste est le monde. */
export const CHAMPS_JOUEUR = [
  'capsules', 'ileActuelle', 'inventaire', 'emplacementActif', 'valorisations', 'equipements',
  'recharge', 'rechargeMax', 'stats', 'dernierRamassage', 'derniereVente', 'voyage',
  'derniereArrivee', 'succes', 'dernierSucces',
];

/** Actions qu'un joueur peut envoyer au serveur (le temps et le rattrapage sont calculés par l'hôte). */
export const ACTIONS_JOUEUR = new Set([
  'ramasser', 'vendre', 'acheterOutil', 'ameliorerOutil', 'acheterValorisation', 'acheterAutomatisation',
  'acheterEquipement', 'acheterBateau', 'partir', 'choisirEmplacement',
]);

const estAssociation = (id, donnees) => donnees.equipements?.[id]?.categorie === 'association';

/** Découpe un état solo en { monde, joueur } (copies). */
export function separer(etat, donnees = EQUILIBRAGE) {
  const monde = structuredClone(etat);
  const joueur = {};
  for (const c of CHAMPS_JOUEUR) { joueur[c] = monde[c]; delete monde[c]; }
  // Équipement : individuel ; Association : partagée.
  const tout = joueur.equipements ?? [];
  joueur.equipements = tout.filter((id) => !estAssociation(id, donnees));
  monde.association = tout.filter((id) => estAssociation(id, donnees));
  return { monde, joueur };
}

/** Recolle le monde et la fiche d'un joueur en un état solo (vue joueur). */
export function assembler(monde, joueur) {
  const { association = [], ...reste } = monde;
  const etat = { ...structuredClone(reste), ...structuredClone(joueur) };
  etat.equipements = [...(joueur.equipements ?? []), ...association];
  return etat;
}

/** Fiche de départ d'un nouveau joueur (comme au début d'une partie solo). */
export function ficheDeDepart(donnees = EQUILIBRAGE) {
  const { joueur } = separer(creerEtatInitial(donnees), donnees);
  return joueur;
}

/**
 * Nouvelle partie. `depuisSolo` (état solo) : l'hôte part de sa partie solo (copie).
 * `hote` = { id, pseudo }.
 */
export function creerPartie({ hote, depuisSolo = null, graine, donnees = EQUILIBRAGE } = {}) {
  const base = depuisSolo ? structuredClone(depuisSolo) : creerEtatInitial(donnees, graine ?? donnees.graineInitiale);
  base.voyage = null; // une traversée en cours se termine (comme au chargement d'une sauvegarde)
  const { monde, joueur } = separer(base, donnees);
  const partie = { version: VERSION_ETAT, monde, joueurs: {}, ordre: [] };
  if (hote) ajouterJoueur(partie, hote.id, { pseudo: hote.pseudo, fiche: joueur, donnees });
  return partie;
}

/** Ajoute un joueur (modifie la partie). Renvoie sa fiche publique, ou null si la partie est pleine. */
export function ajouterJoueur(partie, id, { pseudo = 'Joueur', fiche = null, donnees = EQUILIBRAGE } = {}) {
  if (partie.joueurs[id]) return partie.joueurs[id];
  if (partie.ordre.length >= donnees.multijoueur.joueursMax) return null;
  const pris = new Set(Object.values(partie.joueurs).map((j) => j.couleur));
  let couleur = 0;
  while (pris.has(couleur)) couleur++;
  partie.joueurs[id] = { pseudo: nettoyerPseudo(pseudo), couleur, connecte: true, etat: fiche ?? ficheDeDepart(donnees) };
  partie.ordre.push(id);
  return partie.joueurs[id];
}

/** Vue d'un joueur (état solo complet), lue par son interface. */
export function vueJoueur(partie, id) {
  const j = partie.joueurs[id];
  return j ? assembler(partie.monde, j.etat) : null;
}

/** Joueurs qui touchent les revenus partagés et paient le carburant. */
function beneficiaires(partie, tous = false) {
  const connectes = partie.ordre.filter((id) => partie.joueurs[id].connecte);
  return tous || !connectes.length ? [...partie.ordre] : connectes;
}

/** Verse `base` capsules (avant valorisation) à parts égales, chacun à son multiplicateur. */
function verserParts(partie, ids, base, quantite, donnees) {
  const gains = {};
  if (!(base > 0) || !ids.length) return gains;
  for (const id of ids) {
    const e = partie.joueurs[id].etat;
    const gain = (base / ids.length) * multiplicateurGain({ valorisations: e.valorisations }, donnees);
    e.capsules += gain;
    e.stats.capsulesGagnees += gain;
    e.stats.vendus += quantite / ids.length;
    gains[id] = gain;
  }
  return gains;
}

/** Fait payer `montant` à parts égales ; ce qu'un joueur ne peut pas payer passe aux autres. */
function prelever(partie, ids, montant) {
  let reste = montant;
  let payeurs = ids.filter((id) => partie.joueurs[id].etat.capsules > 0);
  for (let tour = 0; reste > 1e-9 && payeurs.length && tour < 8; tour++) {
    const part = reste / payeurs.length;
    for (const id of payeurs) {
      const e = partie.joueurs[id].etat;
      const pris = Math.min(e.capsules, part);
      e.capsules -= pris;
      e.stats.capsulesDepensees += pris;
      reste -= pris;
    }
    payeurs = payeurs.filter((id) => partie.joueurs[id].etat.capsules > 1e-9);
  }
}

/**
 * Applique l'action d'un joueur. Renvoie { partie, accepte, raison }.
 * La partie reçue n'est jamais modifiée (une copie est renvoyée si l'action passe).
 */
export function appliquerActionJoueur(partie, id, action, { donnees = EQUILIBRAGE } = {}) {
  if (!partie.joueurs[id]) return { partie, accepte: false, raison: 'Joueur inconnu' };
  if (!action || typeof action.type !== 'string' || !ACTIONS_JOUEUR.has(action.type)) {
    return { partie, accepte: false, raison: 'Action non autorisée' };
  }
  const vue = vueJoueur(partie, id);
  // Latence : un ramassage arrivé juste avant la fin de la recharge est accepté.
  if (action.type === 'ramasser' && vue.recharge > 0 && vue.recharge <= donnees.multijoueur.toleranceRecharge) vue.recharge = 0;

  // Vente : chacun vend ce qu'il porte ; la réserve de l'île est partagée entre les joueurs.
  let reserve = 0;
  if (action.type === 'vendre') {
    reserve = vue.iles[vue.ileActuelle]?.auto?.reserve ?? 0;
    if (vue.iles[vue.ileActuelle]?.auto) vue.iles[vue.ileActuelle].auto.reserve = 0;
  }
  const rng = creerRng(vue.graine);
  // La logique renvoie toujours une copie : on compare le contenu (hors succès, que la
  // vérification après chaque action peut débloquer sans que l'action ait servi).
  const empreinte = ({ succes, dernierSucces, ...reste }) => JSON.stringify(reste);
  const texteAvant = empreinte(vue);
  let apres = appliquerAction(vue, action, { rng, donnees });
  const aChange = empreinte(apres) !== texteAvant;
  if (!aChange && !(reserve > 0)) return { partie, accepte: false, raison: 'Action refusée' };
  if (!aChange) { // rien à vendre dans les objets, mais une réserve à partager
    apres = structuredClone(vue);
    majDecouvertes(apres, donnees);
    majSucces(apres, donnees);
  }
  const { monde, joueur } = separer(apres, donnees);
  const nouvelle = { ...partie, monde, joueurs: structuredClone(partie.joueurs) };
  nouvelle.joueurs[id].etat = joueur;
  if (reserve > 0) {
    const gains = verserParts(nouvelle, beneficiaires(nouvelle), reserve, reserve, donnees);
    // La vente affichée au vendeur : ses objets (s'il en avait) + la réserve partagée.
    const propre = aChange ? joueur.derniereVente : null;
    joueur.derniereVente = {
      quantite: (propre?.quantite ?? 0) + reserve,
      gain: (propre?.gain ?? 0) + (gains[id] ?? 0),
      temps: monde.temps,
      reservePartagee: reserve,
    };
  }
  majSuccesTous(nouvelle, donnees); // ex. « île propre » : débloqué pour tous les joueurs
  return { partie: nouvelle, accepte: true, raison: null };
}

/**
 * Fait avancer la partie de `dt` secondes : le monde une fois (automatisation, saison,
 * météo, événements), puis chaque joueur (recharge, traversée). Revenus de la vente
 * automatique et carburant : à parts égales. `tous` : partager aussi avec les absents.
 */
export function tickPartie(partie, dt, { donnees = EQUILIBRAGE, tous = false } = {}) {
  if (!(dt > 0)) return partie;
  const p = structuredClone(partie);
  const ids = beneficiaires(p, tous);
  // « Caisse » de l'équipe : la logique solo paie le carburant et touche la vente
  // automatique sur `capsules` ; on lui donne les capsules des bénéficiaires, sans
  // valorisation (le multiplicateur de chacun s'applique à sa part ensuite).
  const caisse = assembler(p.monde, { ...ficheDeDepart(donnees), voyage: null });
  caisse.valorisations = [];
  caisse.capsules = ids.reduce((s, id) => s + p.joueurs[id].etat.capsules, 0);
  const rng = creerRng(caisse.graine);
  const ctx = { rng, donnees };
  tickMondeDebut(caisse, dt, ctx);
  const carburant = caisse.stats.capsulesDepensees;
  const venteBase = caisse.stats.capsulesGagnees;
  const venteQuantite = caisse.stats.vendus;
  // Chaque joueur : recharge et traversée, dans un ordre fixe (déterminisme).
  let monde = separer(caisse, donnees).monde;
  for (const id of p.ordre) {
    const vue = assembler(monde, p.joueurs[id].etat);
    tickJoueur(vue, dt, ctx);
    const r = separer(vue, donnees);
    monde = r.monde;
    p.joueurs[id].etat = r.joueur;
  }
  const fin = assembler(monde, { ...ficheDeDepart(donnees), voyage: null });
  tickMondeFin(fin, dt, ctx);
  if (fin.stats.evenements > 0) for (const id of p.ordre) p.joueurs[id].etat.stats.evenements += fin.stats.evenements;
  fin.graine = rng.etat();
  majDecouvertes(fin, donnees);
  p.monde = separer(fin, donnees).monde;
  prelever(p, ids, carburant);
  verserParts(p, ids, venteBase, venteQuantite, donnees);
  majSuccesTous(p, donnees);
  return p;
}

/** Succès vérifiés pour chaque joueur sur sa vue (île propre, total, saisons…). Modifie la partie. */
function majSuccesTous(p, donnees) {
  for (const id of p.ordre) {
    const vue = assembler(p.monde, p.joueurs[id].etat);
    majSucces(vue, donnees);
    p.joueurs[id].etat.succes = vue.succes;
    p.joueurs[id].etat.dernierSucces = vue.dernierSucces;
  }
}

/** Rattrapage hors ligne (hôte relancé) : par pas, revenus et carburant partagés entre tous. */
export function rattraperPartie(partie, secondes, { donnees = EQUILIBRAGE } = {}) {
  const total = Math.min(Math.max(0, Number(secondes) || 0), donnees.horsLigne.plafondHeures * 3600);
  let p = partie;
  for (let t = 0; t < total; t += donnees.horsLigne.pas) p = tickPartie(p, Math.min(donnees.horsLigne.pas, total - t), { donnees, tous: true });
  return p;
}

/**
 * Retire de la partie un joueur absent (décision de l'hôte) : sa fiche (capsules, outils…)
 * disparaît, ce qu'il a fait pour le monde reste, sa place et sa couleur se libèrent.
 * Renvoie la nouvelle partie, ou null si ce joueur n'existe pas ou est connecté.
 */
export function retirerJoueur(partie, id) {
  const j = partie.joueurs[id];
  if (!j || j.connecte) return null;
  const joueurs = { ...partie.joueurs };
  delete joueurs[id];
  return { ...partie, joueurs, ordre: partie.ordre.filter((x) => x !== id) };
}

/** Marque un joueur connecté ou non (il garde tout ; ses machines continuent). */
export function definirConnexion(partie, id, connecte) {
  if (!partie.joueurs[id]) return partie;
  return { ...partie, joueurs: { ...partie.joueurs, [id]: { ...partie.joueurs[id], connecte } } };
}

// ---------------------------------------------------------------- sauvegarde séparée

export const FORMAT_MULTI = 'clean-island-multi';

/** Texte de sauvegarde d'une partie multijoueur (fichier distinct du solo). */
export function serialiserPartie(partie, maintenant) {
  return JSON.stringify({ format: FORMAT_MULTI, version: partie.version, enregistreLe: maintenant, partie });
}

/**
 * Relit une sauvegarde multijoueur : vérifie, complète chaque joueur avec les valeurs
 * sûres du solo (completer) et renvoie { partie, enregistreLe }. Lève une Error en français.
 */
export function relirePartie(texte, donnees = EQUILIBRAGE) {
  let brut;
  try { brut = JSON.parse(texte); } catch { throw new Error('Fichier de partie multijoueur illisible.'); }
  if (brut?.format !== FORMAT_MULTI || !brut.partie || typeof brut.partie !== 'object') {
    throw new Error('Ce fichier n\'est pas une partie multijoueur de Clean Island.');
  }
  const src = brut.partie;
  const ids = (Array.isArray(src.ordre) ? src.ordre : Object.keys(src.joueurs ?? {}))
    .filter((id) => typeof id === 'string' && src.joueurs?.[id])
    .slice(0, donnees.multijoueur.joueursMax);
  if (!ids.length) throw new Error('Partie multijoueur sans joueur.');
  const partie = { version: VERSION_ETAT, monde: null, joueurs: {}, ordre: [] };
  ids.forEach((id, k) => {
    const j = src.joueurs[id];
    const vue = completer({ ...(src.monde ?? {}), ...(j.etat ?? {}),
      equipements: [...(j.etat?.equipements ?? []), ...(src.monde?.association ?? [])] }, donnees);
    const { monde, joueur } = separer(vue, donnees);
    if (k === 0) partie.monde = monde; // le monde est le même pour tous
    partie.joueurs[id] = {
      pseudo: nettoyerPseudo(j.pseudo),
      couleur: Number.isInteger(j.couleur) && j.couleur >= 0 && j.couleur < donnees.multijoueur.joueursMax ? j.couleur : k,
      connecte: false, // personne n'est connecté au chargement
      etat: joueur,
    };
    partie.ordre.push(id);
  });
  return { partie, enregistreLe: Number(brut.enregistreLe) || 0 };
}

/** Pseudo affichable : texte court, sans caractères de contrôle. */
export function nettoyerPseudo(p) {
  const t = String(p ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16);
  return t || 'Joueur';
}
