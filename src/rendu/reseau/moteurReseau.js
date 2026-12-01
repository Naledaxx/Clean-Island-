// Moteur réseau du client : même interface que le moteur solo (etat, envoyer, abonner),
// mais l'état vient de l'hôte. Le client envoie ses actions numérotées et reçoit sa vue
// (état complet, puis seulement les changements). Il ne modifie jamais l'état lui-même :
// le « tick » local ne fait qu'avancer l'affichage de la recharge et de la traversée.

import { appliquerDiff } from '../../reseau/protocole.js';
import { transportWebSocket, adresseVersUrl } from './transport.js';

const PERIODE_PING = 2000;

function rappels() {
  const l = new Set();
  return { ajouter: (f) => (l.add(f), () => l.delete(f)), appeler: (...a) => { for (const f of l) f(...a); } };
}

/**
 * Se connecte à une partie. Renvoie le moteur une fois le premier état reçu.
 * Lève une Error en français si l'hôte refuse (version, partie complète…) ou ne répond pas.
 */
export async function connecterPartie({ adresse, pseudo, jeton, version, transport = transportWebSocket }) {
  const url = adresseVersUrl(adresse);
  if (!url) throw new Error('Adresse invalide. Exemple : 192.168.1.20 ou 192.168.1.20:4747');
  let t;
  try { t = await transport(url); } catch (e) {
    throw new Error(`${e.message} Vérifie l'adresse, que l'hôte a bien lancé la partie et le pare-feu de son PC.`);
  }

  let etat = null;
  let numero = 0;
  let n = 0;
  let id = null;
  let joueurs = [];
  let latence = null;
  const abonnes = rappels(), journal = rappels(), chat = rappels(), listeJoueurs = rappels(), deconnexion = rappels(), refus = rappels();
  const tapisRecu = rappels(), positions = rappels(), recaler = rappels();
  const journaux = {}; // île → ramassages du tapis, dans l'ordre du serveur
  let couleur = null;
  let hote = false; // droits de l'hôte (retirer un joueur absent)
  const pings = new Map();

  function nouvelEtat(suivant) {
    const avant = etat;
    etat = suivant;
    if (avant) abonnes.appeler(etat, avant, { type: 'reseau' });
  }

  const pret = new Promise((ok, ko) => {
    t.surMessage = (m) => {
      switch (m?.t) {
        case 'bienvenue': id = m.id; couleur = m.couleur; hote = m.hote === true; joueurs = m.joueurs ?? []; break;
        case 'tapis': {
          if (typeof m.ile !== 'string' || !Array.isArray(m.ops) || !Number.isInteger(m.debut)) return;
          const j = (journaux[m.ile] ??= []);
          if (m.debut === 0) { journaux[m.ile] = [...m.ops]; tapisRecu.appeler(m.ile, journaux[m.ile], true); } // journal complet
          else if (m.debut === j.length) { j.push(...m.ops); tapisRecu.appeler(m.ile, m.ops, false); }
          else if (m.debut > j.length) t.envoyer({ t: 'demandeTapis', ile: m.ile }); // trou : tout reprendre
          break;
        }
        case 'refus': ko(new Error(m.raison ?? 'Connexion refusée par l\'hôte.')); break;
        case 'etat':
          numero = m.numero;
          nouvelEtat(m.vue);
          ok();
          break;
        case 'changements':
          if (!etat) return;
          if (m.numero !== numero + 1) { t.envoyer({ t: 'demandeEtat' }); return; } // envoi manqué : état complet
          numero = m.numero;
          nouvelEtat(appliquerDiff(etat, m.diff));
          break;
        case 'reponse': if (!m.accepte) refus.appeler(m); break;
        case 'joueurs': joueurs = m.liste ?? []; listeJoueurs.appeler(joueurs); break;
        case 'journal': journal.appeler(m); break;
        case 'positions': if (Array.isArray(m.liste)) positions.appeler(m.liste); break;
        case 'recaler': if ([m.x, m.z].every(Number.isFinite)) recaler.appeler(m); break;
        case 'chat': chat.appeler(m); break;
        case 'pong': { const d = pings.get(m.n); if (d) { latence = Math.round(performance.now() - d); pings.delete(m.n); } break; }
        default: break;
      }
    };
    t.surFermeture = (code) => { ko(new Error('L\'hôte a fermé la connexion.')); deconnexion.appeler(code); };
  });
  t.envoyer({ t: 'bonjour', version, pseudo, jeton });
  await pret;

  let k = 0;
  const minuterie = setInterval(() => { k++; pings.set(k, performance.now()); t.envoyer({ t: 'ping', n: k }); if (pings.size > 20) pings.clear(); }, PERIODE_PING);

  return {
    multijoueur: true,
    get etat() { return etat; },
    get id() { return id; },
    get joueurs() { return joueurs; },
    get latence() { return latence; },
    adresse,
    /** Action de jeu : envoyée à l'hôte (le résultat arrive avec le prochain état). */
    envoyer(action) {
      if (action.type === 'tick') {
        // Affichage seulement : la recharge et la traversée avancent entre deux envois de l'hôte.
        if (!(action.dt > 0) || (!(etat.recharge > 0) && !etat.voyage)) return etat;
        const suivant = { ...etat, recharge: Math.max(0, etat.recharge - action.dt) };
        if (etat.voyage) suivant.voyage = { ...etat.voyage, ecoule: Math.min(etat.voyage.duree, etat.voyage.ecoule + action.dt) };
        const avant = etat;
        etat = suivant;
        abonnes.appeler(etat, avant, action);
        return etat;
      }
      t.envoyer({ t: 'action', n: ++n, action });
      return etat;
    },
    abonner: (f) => abonnes.ajouter(f),
    get couleur() { return couleur; },
    get hote() { return hote; },
    /** Ramassages du tapis d'une île (pour la redessiner en y arrivant). */
    journalTapis: (ile) => journaux[ile] ?? [],
    /** (ile, ops, complet) : nouveaux ramassages, ou journal complet à rejouer. */
    surTapis: (f) => tapisRecu.ajouter(f),
    /** Positions des joueurs proches (même île), environ 10 fois par seconde. */
    surPositions: (f) => positions.ajouter(f),
    /** L'hôte a refusé un déplacement (trop rapide, hors de l'île) : revenir à cette position. */
    surRecaler: (f) => recaler.ajouter(f),
    surJournal: (f) => journal.ajouter(f),
    surChat: (f) => chat.ajouter(f),
    surJoueurs: (f) => listeJoueurs.ajouter(f),
    surRefus: (f) => refus.ajouter(f),
    surDeconnexion: (f) => deconnexion.ajouter(f),
    envoyerChat(texte) { t.envoyer({ t: 'chat', texte: String(texte).slice(0, 200) }); },
    /** Hôte : retirer un joueur absent de la partie (libère sa place). */
    retirerJoueur(idJoueur) { t.envoyer({ t: 'retirer', id: idJoueur }); },
    envoyerPosition(p) { t.envoyer({ t: 'position', ...p }); },
    fermer() { clearInterval(minuterie); t.fermer(); },
  };
}

/** Version du jeu (Electron : application ; navigateur : petit serveur local). */
export async function versionDuJeu() {
  if (window.plateforme?.version) return window.plateforme.version;
  try { return (await (await fetch('/version.json', { cache: 'no-store' })).json()).version; } catch { return 'inconnue'; }
}

/**
 * Jeton secret de ce PC (pour retrouver sa place dans une partie), créé une fois.
 * `profil` : pour tester plusieurs joueurs sur le même PC (un jeton par profil).
 */
export function jetonDuPc(profil = '') {
  const cle = `ci-jeton-multijoueur${profil ? `-${String(profil).replace(/[^A-Za-z0-9]/g, '').slice(0, 8)}` : ''}`;
  try {
    let j = localStorage.getItem(cle);
    if (j && /^[A-Za-z0-9_-]{16,64}$/.test(j)) return j;
    const octets = crypto.getRandomValues(new Uint8Array(24));
    j = btoa(String.fromCharCode(...octets)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    localStorage.setItem(cle, j);
    return j;
  } catch {
    return `jeton-temporaire-${Math.random().toString(36).slice(2, 14)}`;
  }
}
