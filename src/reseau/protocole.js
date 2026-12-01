// Protocole réseau du multijoueur : messages JSON échangés entre le serveur (hôte) et
// les clients. Module pur, utilisé par le serveur (Node) ET par le client (navigateur,
// Electron) : aucun accès au réseau, à l'affichage ni au disque ici.
//
// Client → serveur : bonjour, action, position, chat, ping, demandeEtat, demandeTapis,
//                    retirer (hôte seulement : retirer un joueur absent).
// Serveur → client : bienvenue, refus, reponse, etat, changements, joueurs, journal,
//                    chat, pong, positions, recaler, tapis.
// Positions : le client envoie la sienne ~10 fois par seconde ; l'hôte la vérifie (vitesse,
// île) et ne la relaie qu'aux joueurs de la même île assez proches (equilibrage.multijoueur).
//
// Tapis de déchets : jamais l'état des tas. Le serveur tient, par île, le journal des
// ramassages acceptés [clé du tas visé, quantité, couleur de l'auteur], numérotés dans
// l'ordre de réception ; chaque client les rejoue avec la même règle (scene/dechets.js).
// Message « tapis » : { ile, debut, ops } ; un client qui voit un trou demande le journal
// complet de l'île (« demandeTapis »).
// Toute donnée reçue est vérifiée (types, longueurs, bornes) avant usage ; les champs
// inconnus sont ignorés ; rien n'est jamais exécuté.

import { ACTIONS_JOUEUR } from '../logique/multijoueur.js';

export const PORT_PAR_DEFAUT = 4747;
export const TAILLE_MAX_MESSAGE = 16 * 1024; // octets
export const LIMITES = {
  messagesParSeconde: 30, // débit moyen permis par joueur
  rafale: 60, // messages acceptés d'un coup
  chatIntervalle: 2, // secondes entre deux messages de chat
  chatLongueur: 200,
  pseudoLongueur: 16,
};

const estTexte = (v, max) => typeof v === 'string' && v.length <= max;
const estEntier = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const estNombre = (v, borne) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= borne;
const JETON = /^[A-Za-z0-9_-]{16,64}$/;
export const ID_JOUEUR = /^[0-9a-f]{12}$/;
export const CLE_TAS = /^-?\d{1,5},-?\d{1,5},\d{1,2}$/;

/** Paramètres permis pour chaque action d'un joueur (type → vérification). */
const PARAMETRES = {
  ramasser: (a) => estTexte(a.zone, 32) && (a.cible === undefined || (estTexte(a.cible, 20) && CLE_TAS.test(a.cible)))
    && { zone: a.zone, ...(a.cible !== undefined ? { cible: a.cible } : {}) },
  vendre: () => ({}),
  acheterOutil: (a) => estTexte(a.outil, 32) && (a.remplacer === undefined || estEntier(a.remplacer, 0, 4))
    && { outil: a.outil, ...(a.remplacer !== undefined ? { remplacer: a.remplacer } : {}) },
  ameliorerOutil: (a) => estEntier(a.index, 0, 4) && { index: a.index },
  acheterValorisation: (a) => estTexte(a.id, 40) && { id: a.id },
  acheterAutomatisation: (a) => estTexte(a.id, 40) && { id: a.id },
  acheterEquipement: (a) => estTexte(a.id, 40) && { id: a.id },
  acheterBateau: () => ({}),
  partir: (a) => estTexte(a.vers, 32) && { vers: a.vers },
  choisirEmplacement: (a) => estEntier(a.index, 0, 4) && { index: a.index },
};

/** Action de jeu propre (copie avec seulement les champs permis), ou null. */
export function validerAction(a) {
  if (!a || typeof a !== 'object' || !estTexte(a.type, 32) || !ACTIONS_JOUEUR.has(a.type)) return null;
  const p = PARAMETRES[a.type]?.(a);
  return p ? { type: a.type, ...p } : null;
}

/** Nettoie un texte libre (pseudo, chat) : pas de caractères de contrôle ni de balises. */
export function nettoyerTexte(t, max) {
  return String(t ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max);
}

/**
 * Vérifie un message reçu d'un client (texte brut). Renvoie { ok: true, message } avec un
 * message propre, ou { ok: false, raison }.
 */
export function lireMessageClient(texte) {
  if (typeof texte !== 'string' || texte.length > TAILLE_MAX_MESSAGE) return { ok: false, raison: 'Message trop long' };
  let m;
  try { m = JSON.parse(texte); } catch { return { ok: false, raison: 'JSON illisible' }; }
  if (!m || typeof m !== 'object' || Array.isArray(m)) return { ok: false, raison: 'Message invalide' };
  switch (m.t) {
    case 'bonjour':
      if (!estTexte(m.version, 20) || !estTexte(m.jeton, 64) || !JETON.test(m.jeton)) return { ok: false, raison: 'Bonjour invalide' };
      return { ok: true, message: { t: 'bonjour', version: m.version, jeton: m.jeton,
        pseudo: nettoyerTexte(m.pseudo, LIMITES.pseudoLongueur) || 'Joueur' } };
    case 'action': {
      const action = validerAction(m.action);
      if (!estEntier(m.n, 0, Number.MAX_SAFE_INTEGER) || !action) return { ok: false, raison: 'Action invalide' };
      return { ok: true, message: { t: 'action', n: m.n, action } };
    }
    case 'position':
      if (![m.x, m.y, m.z].every((v) => estNombre(v, 5000)) || !estNombre(m.lacet, 100) || !estNombre(m.tangage, 10)
        || !estEntier(m.outil ?? 0, 0, 4)) return { ok: false, raison: 'Position invalide' };
      return { ok: true, message: { t: 'position', x: m.x, y: m.y, z: m.z, lacet: m.lacet, tangage: m.tangage, outil: m.outil ?? 0 } };
    case 'chat': {
      const texteChat = nettoyerTexte(m.texte, LIMITES.chatLongueur);
      return texteChat ? { ok: true, message: { t: 'chat', texte: texteChat } } : { ok: false, raison: 'Chat vide' };
    }
    case 'ping':
      return estEntier(m.n, 0, Number.MAX_SAFE_INTEGER) ? { ok: true, message: { t: 'ping', n: m.n } } : { ok: false, raison: 'Ping invalide' };
    case 'demandeEtat':
      return { ok: true, message: { t: 'demandeEtat' } };
    case 'demandeTapis':
      return estTexte(m.ile, 32) ? { ok: true, message: { t: 'demandeTapis', ile: m.ile } } : { ok: false, raison: 'Demande invalide' };
    case 'retirer':
      return estTexte(m.id, 12) && ID_JOUEUR.test(m.id) ? { ok: true, message: { t: 'retirer', id: m.id } } : { ok: false, raison: 'Joueur invalide' };
    default:
      return { ok: false, raison: 'Type de message inconnu' };
  }
}

// ---------------------------------------------------------------- changements d'état
// Le serveur n'envoie que ce qui a changé dans la vue d'un joueur depuis le dernier envoi :
// les champs de premier niveau modifiés, et pour `iles`, seulement les îles modifiées.

/** Différence entre deux vues (objets JSON). null si rien n'a changé. */
export function diffVue(ancienne, nouvelle) {
  if (!ancienne) return { complet: nouvelle };
  const champs = {};
  let iles = null;
  for (const k of Object.keys(nouvelle)) {
    if (k === 'iles') {
      for (const [id, ile] of Object.entries(nouvelle.iles)) {
        if (JSON.stringify(ile) !== JSON.stringify(ancienne.iles?.[id])) (iles ??= {})[id] = ile;
      }
    } else if (JSON.stringify(nouvelle[k]) !== JSON.stringify(ancienne[k])) champs[k] = nouvelle[k];
  }
  const supprimes = Object.keys(ancienne).filter((k) => !(k in nouvelle));
  if (!Object.keys(champs).length && !iles && !supprimes.length) return null;
  return { champs, ...(iles ? { iles } : {}), ...(supprimes.length ? { supprimes } : {}) };
}

/** Applique une différence à une vue (renvoie une nouvelle vue). */
export function appliquerDiff(vue, diff) {
  if (diff.complet) return structuredClone(diff.complet);
  const v = { ...vue, ...structuredClone(diff.champs ?? {}) };
  if (diff.iles) v.iles = { ...vue.iles, ...structuredClone(diff.iles) };
  for (const k of diff.supprimes ?? []) delete v[k];
  return v;
}
