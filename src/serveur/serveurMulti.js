// Serveur multijoueur de Clean Island (couche Node : réseau et disque, aucune règle de
// jeu ici). Un seul module, utilisé de deux façons :
//   1. intégré à l'application Electron (bouton « Héberger une partie ») ;
//   2. autonome en ligne de commande : `npm run serveur` (tools/serveur-multi.mjs).
//
// L'hôte fait autorité : il reçoit les actions des joueurs, les fait valider et appliquer
// par la logique pure (src/logique/multijoueur.js), calcule le temps (tick) et envoie à
// chaque joueur sa vue (ou seulement ce qui a changé). Aucun client ne modifie l'état.

import { WebSocketServer } from 'ws';
import { createHash, randomBytes } from 'node:crypto';
import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import {
  creerPartie, ajouterJoueur, vueJoueur, appliquerActionJoueur, tickPartie, rattraperPartie,
  definirConnexion, retirerJoueur, serialiserPartie, relirePartie, FORMAT_MULTI,
} from '../logique/multijoueur.js';
import { lireMessageClient, diffVue, LIMITES, TAILLE_MAX_MESSAGE, PORT_PAR_DEFAUT } from '../reseau/protocole.js';

const PERIODE_TICK = 100; // ms : le monde avance 10 fois par seconde
const PERIODE_ENVOI = 250; // ms : changements envoyés 4 fois par seconde
const PERIODE_SAUVEGARDE = 30_000; // ms
const PERIODE_VIE = 5_000; // ms : vérification que les connexions répondent
const ETAT_COMPLET_TOUS_LES = 40; // envois : un état complet de temps en temps (sécurité)

const empreinte = (jeton) => createHash('sha256').update(jeton).digest('hex');

/** L'hôte = un joueur connecté depuis le PC qui fait tourner le serveur. */
const depuisCePc = (req) => /^(127\.|::1$|::ffff:127\.)/.test(req?.socket?.remoteAddress ?? '');

/**
 * @param {object} o
 * @param {string} o.version        version du jeu (package.json) : les clients doivent avoir la même
 * @param {number} [o.port]         port d'écoute (0 = choisi par le système)
 * @param {string} [o.hoteAdresse]  adresse d'écoute ('0.0.0.0' = tout le réseau local)
 * @param {object} [o.stockage]     { lire(): Promise<string|null>, ecrire(texte): Promise<void> } (sauvegarde séparée)
 * @param {object} [o.depuisSolo]   état solo de l'hôte pour démarrer une nouvelle partie à partir de lui
 * @param {boolean} [o.nouvelle]    ignorer la sauvegarde existante et commencer une partie neuve
 * @param {function} [o.journal]    (texte) => void : journal côté hôte (console, fenêtre…)
 * @param {function} [o.estHote]    (requête de connexion) => boolean : droits de l'hôte (retirer un absent)
 */
export function creerServeurMulti({
  version, port = PORT_PAR_DEFAUT, hoteAdresse = '0.0.0.0', stockage = null, depuisSolo = null,
  nouvelle = false, journal = () => {}, donnees = EQUILIBRAGE, maintenant = () => Date.now(), estHote = depuisCePc,
}) {
  let partie = null;
  let acces = {}; // empreinte du jeton → id du joueur (jamais envoyé aux clients)
  let tapis = {}; // île → journal des ramassages [clé du tas, quantité, couleur de l'auteur]
  let wss = null;
  const clients = new Map(); // ws → { id, jeton, vue, envois, seau, dernierChat, vivant, ping }
  const minuteries = [];
  let dernierTick = 0;
  let ficheHote = null; // partie créée depuis un solo : fiche donnée au premier joueur (l'hôte)

  // ---------------------------------------------------------------- partie et sauvegarde
  async function chargerOuCreer() {
    if (!nouvelle && stockage) {
      try {
        const texte = await stockage.lire();
        if (texte) {
          const r = relirePartie(texte, donnees);
          partie = r.partie;
          const brut = JSON.parse(texte);
          acces = brut.acces ?? {};
          tapis = brut.tapis && typeof brut.tapis === 'object' ? brut.tapis : {};
          // L'automatisation a continué pendant l'absence de l'hôte (plafonné) : revenus pour tous.
          const absence = Math.max(0, (maintenant() - r.enregistreLe) / 1000);
          if (absence > 1) partie = rattraperPartie(partie, absence, { donnees });
          journal(`Partie multijoueur reprise (${partie.ordre.length} joueur(s)).`);
          return;
        }
      } catch (e) {
        journal(`Sauvegarde multijoueur illisible (${e.message}) : nouvelle partie.`);
      }
    }
    partie = creerPartie({ depuisSolo, donnees });
    acces = {};
    tapis = {};
    if (depuisSolo) ficheHote = creerPartie({ hote: { id: '_', pseudo: '_' }, depuisSolo, donnees }).joueurs._.etat;
    journal(depuisSolo ? 'Nouvelle partie multijoueur, à partir de la partie solo de l\'hôte.' : 'Nouvelle partie multijoueur.');
  }

  async function sauvegarder() {
    if (!stockage || !partie) return;
    const texte = serialiserPartie(partie, maintenant());
    const avecAcces = JSON.stringify({ ...JSON.parse(texte), acces, tapis });
    try { await stockage.ecrire(avecAcces); } catch (e) { journal(`Échec de la sauvegarde multijoueur : ${e.message}`); }
  }

  // ---------------------------------------------------------------- envois
  const envoyer = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
  const diffuser = (m, filtre = () => true) => { for (const [ws, c] of clients) if (c.id && filtre(c)) envoyer(ws, m); };

  function listeJoueurs() {
    return partie.ordre.map((id) => {
      const j = partie.joueurs[id];
      const c = [...clients.values()].find((x) => x.id === id);
      return { id, pseudo: j.pseudo, couleur: j.couleur, connecte: j.connecte, ping: c?.ping ?? null, ile: j.etat.ileActuelle };
    });
  }
  const annoncerJoueurs = () => diffuser({ t: 'joueurs', liste: listeJoueurs() });
  function annoncer(texte) {
    journal(texte);
    diffuser({ t: 'journal', texte, temps: partie.monde.temps });
  }

  /** Envoie à un joueur ce qui a changé dans sa vue (ou tout, si demandé). */
  function envoyerVue(ws, c, complet = false) {
    const vue = vueJoueur(partie, c.id);
    c.envois++;
    const diff = complet || !c.vue || c.envois % ETAT_COMPLET_TOUS_LES === 0 ? { complet: vue } : diffVue(c.vue, vue);
    c.vue = vue;
    if (!diff) return;
    c.numero++;
    envoyer(ws, diff.complet ? { t: 'etat', numero: c.numero, vue } : { t: 'changements', numero: c.numero, diff });
  }

  // ---------------------------------------------------------------- journal des événements
  function decrireChangements(avant, apres, auteur) {
    const nom = (id) => donnees.iles[id]?.nom ?? id;
    for (const id of Object.keys(apres.monde.iles)) {
      const a = avant.monde.iles[id], b = apres.monde.iles[id];
      if (!a.decouverte && b.decouverte) annoncer(`${auteur ? `${auteur} a ` : ''}débloqué ${nom(id)} !`);
      for (const [u, n] of Object.entries(b.auto.niveaux)) {
        if ((a.auto.niveaux[u] ?? 0) < n && auteur) annoncer(`${auteur} a acheté : ${donnees.automatisation[u]?.nom ?? u} (${nom(id)})`);
      }
    }
    if (!avant.monde.bateau && apres.monde.bateau && auteur) annoncer(`${auteur} a acheté le bateau de l'équipe.`);
    for (const id of apres.monde.association) {
      if (!avant.monde.association.includes(id) && auteur) annoncer(`${auteur} a offert à l'association : ${donnees.equipements[id]?.nom ?? id}`);
    }
    const ev = apres.monde.gestion?.evenement;
    if (ev && ev.id !== avant.monde.gestion?.evenement?.id) annoncer(`Événement : ${donnees.gestion.evenements.types[ev.id]?.nom ?? ev.id}`);
  }

  // ---------------------------------------------------------------- messages
  function seauOk(c) { // limite de débit par joueur (seau à jetons)
    const t = maintenant() / 1000;
    c.seau = Math.min(LIMITES.rafale, c.seau + (t - c.seauT) * LIMITES.messagesParSeconde);
    c.seauT = t;
    if (c.seau < 1) { c.refuses++; return false; }
    c.seau -= 1;
    return true;
  }

  function surBonjour(ws, c, m) {
    if (m.version !== version) {
      envoyer(ws, { t: 'refus', raison: `Version différente : l'hôte a la ${version}, tu as la ${m.version}. Installez la même version.` });
      ws.close(4001, 'version');
      return;
    }
    const cle = empreinte(m.jeton);
    let id = acces[cle];
    const dejaConnecte = id && [...clients.values()].some((x) => x !== c && x.id === id);
    if (dejaConnecte) { envoyer(ws, { t: 'refus', raison: 'Ce joueur est déjà connecté.' }); ws.close(4002, 'double'); return; }
    if (!id) {
      id = randomBytes(6).toString('hex');
      // Le premier joueur d'une partie créée depuis un solo reprend la fiche de l'hôte.
      if (!ajouterJoueur(partie, id, { pseudo: m.pseudo, fiche: ficheHote, donnees })) {
        envoyer(ws, { t: 'refus', raison: `La partie est complète (${donnees.multijoueur.joueursMax} joueurs).` });
        ws.close(4003, 'complet');
        return;
      }
      ficheHote = null;
      acces[cle] = id;
      annoncer(`${partie.joueurs[id].pseudo} rejoint la partie.`);
    } else {
      partie.joueurs[id].pseudo = m.pseudo;
      annoncer(`${m.pseudo} est de retour.`);
    }
    partie = definirConnexion(partie, id, true);
    c.id = id;
    envoyer(ws, { t: 'bienvenue', id, version, couleur: partie.joueurs[id].couleur, hote: c.hote, joueurs: listeJoueurs() });
    envoyerVue(ws, c, true);
    for (const ile of Object.keys(tapis)) envoyerTapis(ws, ile); // journaux complets des îles
    annoncerJoueurs();
  }

  function surAction(ws, c, m) {
    const avant = partie;
    const r = appliquerActionJoueur(partie, c.id, m.action, { donnees });
    envoyer(ws, { t: 'reponse', n: m.n, accepte: r.accepte, raison: r.raison });
    if (!r.accepte) return;
    partie = r.partie;
    decrireChangements(avant, partie, partie.joueurs[c.id].pseudo);
    envoyerVue(ws, c); // l'auteur voit tout de suite le résultat de son action
    // Ramassage : on ajoute l'opération au journal du tapis et on la diffuse à tous.
    const dr = partie.joueurs[c.id].etat.dernierRamassage;
    if (m.action.type === 'ramasser' && m.action.cible && dr?.quantite > 0) {
      const journalIle = (tapis[dr.ile] ??= []);
      const op = [m.action.cible, dr.quantite, partie.joueurs[c.id].couleur];
      journalIle.push(op);
      diffuser({ t: 'tapis', ile: dr.ile, debut: journalIle.length - 1, ops: [op] });
    }
  }

  /** L'hôte retire un joueur absent : sa fiche disparaît, sa place se libère. */
  function surRetirer(ws, c, m) {
    const refus = (texte) => envoyer(ws, { t: 'journal', texte, temps: partie.monde.temps });
    if (!c.hote) return refus('Seul l\'hôte peut retirer un joueur.');
    const pseudo = partie.joueurs[m.id]?.pseudo;
    const suivante = retirerJoueur(partie, m.id);
    if (!suivante) return refus(pseudo ? `${pseudo} est connecté : impossible de le retirer.` : 'Ce joueur n\'est plus dans la partie.');
    partie = suivante;
    for (const [cle, id] of Object.entries(acces)) if (id === m.id) delete acces[cle]; // son jeton ne vaut plus rien
    annoncer(`${pseudo} a été retiré de la partie par l'hôte (place libérée).`);
    annoncerJoueurs();
    sauvegarder();
  }

  /** Journal complet du tapis d'une île (connexion, ou trou détecté par le client). */
  function envoyerTapis(ws, ile) {
    if (!Object.hasOwn(tapis, ile)) return;
    envoyer(ws, { t: 'tapis', ile, debut: 0, ops: tapis[ile] });
  }

  function surMessage(ws, c, brut) {
    if (!seauOk(c)) {
      if (c.refuses > 300) ws.close(4008, 'trop de messages');
      return;
    }
    const lu = lireMessageClient(String(brut));
    if (!lu.ok) return; // message invalide : ignoré
    const m = lu.message;
    if (m.t === 'ping') { envoyer(ws, { t: 'pong', n: m.n }); return; }
    if (!c.id) { if (m.t === 'bonjour') surBonjour(ws, c, m); return; }
    switch (m.t) {
      case 'action': surAction(ws, c, m); break;
      case 'demandeEtat': envoyerVue(ws, c, true); break;
      case 'demandeTapis': envoyerTapis(ws, m.ile); break;
      case 'chat': {
        const t = maintenant() / 1000;
        if (t - c.dernierChat < LIMITES.chatIntervalle) { envoyer(ws, { t: 'journal', texte: 'Doucement : un message toutes les 2 secondes.', temps: partie.monde.temps }); return; }
        c.dernierChat = t;
        diffuser({ t: 'chat', de: c.id, pseudo: partie.joueurs[c.id].pseudo, couleur: partie.joueurs[c.id].couleur, texte: m.texte });
        break;
      }
      case 'position': surPosition(ws, c, m); break;
      case 'retirer': surRetirer(ws, c, m); break;
      default: break;
    }
  }

  // ---------------------------------------------------------------- positions (avatars)
  /** Vérifie une position : sur l'île du joueur, pas en mer, vitesse plausible ; sinon replace. */
  function surPosition(ws, c, m) {
    const e = partie.joueurs[c.id]?.etat;
    if (!e || e.voyage) { c.position = null; return; }
    const reglages = donnees.multijoueur;
    const t = maintenant() / 1000;
    const p = c.position;
    if (Math.hypot(m.x, m.z) > reglages.rayonMaxIle) { envoyer(ws, { t: 'recaler', ...(p ?? { x: 0, y: 0, z: 0 }) }); return; }
    // Nouvelle île (arrivée en bateau) : la première position est acceptée telle quelle.
    if (p && p.ile === e.ileActuelle) {
      const dt = Math.max(0.05, t - p.t);
      if (Math.hypot(m.x - p.x, m.z - p.z) / dt > reglages.vitesseMaxControle) {
        envoyer(ws, { t: 'recaler', x: p.x, y: p.y, z: p.z });
        return;
      }
    }
    c.position = { x: m.x, y: m.y, z: m.z, lacet: m.lacet, tangage: m.tangage, outil: m.outil, ile: e.ileActuelle, t };
    c.positionChangee = true;
  }

  /** Envoie à chacun les positions des joueurs proches sur la même île (si elles ont bougé). */
  function relayerPositions() {
    const d2 = donnees.multijoueur.distanceRelais ** 2;
    const liste = [...clients.values()].filter((c) => c.id && c.position);
    for (const [ws, c] of clients) {
      if (!c.id) continue;
      const moi = c.position;
      const ile = partie.joueurs[c.id]?.etat.ileActuelle;
      const proches = liste.filter((o) => o !== c && o.position.ile === ile && !partie.joueurs[o.id]?.etat.voyage
        && (!moi || (o.position.x - moi.x) ** 2 + (o.position.z - moi.z) ** 2 <= d2));
      const signature = proches.map((o) => `${o.id}:${o.position.t}`).join('|');
      if (signature === c.dernieresPositions) continue;
      c.dernieresPositions = signature;
      envoyer(ws, { t: 'positions', liste: proches.map((o) => ({ id: o.id, x: o.position.x, y: o.position.y, z: o.position.z,
        lacet: o.position.lacet, tangage: o.position.tangage, outil: o.position.outil })) });
    }
  }

  function surDepart(c) {
    clients.delete(c.ws);
    if (!c.id || !partie.joueurs[c.id]) return;
    if ([...clients.values()].some((x) => x.id === c.id)) return;
    partie = definirConnexion(partie, c.id, false);
    annoncer(`${partie.joueurs[c.id].pseudo} s'est déconnecté (sa partie est gardée).`);
    annoncerJoueurs();
  }

  // ---------------------------------------------------------------- boucle
  function tick() {
    const t = maintenant();
    const dt = Math.min(1, Math.max(0, (t - dernierTick) / 1000));
    dernierTick = t;
    if (!(dt > 0)) return;
    const avant = partie;
    partie = tickPartie(partie, dt, { donnees });
    decrireChangements(avant, partie, null);
  }
  const envoyerTous = () => { for (const [ws, c] of clients) if (c.id) envoyerVue(ws, c); };
  function verifierVie() {
    for (const [ws, c] of clients) {
      if (!c.vivant) { ws.terminate(); continue; }
      c.vivant = false;
      try { ws.ping(); } catch { /* déjà fermée */ }
    }
  }

  return {
    /** Démarre l'écoute. Renvoie { port }. */
    async demarrer() {
      await chargerOuCreer();
      wss = new WebSocketServer({ port, host: hoteAdresse, maxPayload: TAILLE_MAX_MESSAGE });
      await new Promise((ok, ko) => { wss.once('listening', ok); wss.once('error', ko); });
      wss.on('connection', (ws, req) => {
        const c = { ws, id: null, hote: Boolean(estHote(req)), vue: null, envois: 0, numero: 0, seau: LIMITES.rafale, seauT: maintenant() / 1000,
          refuses: 0, dernierChat: -Infinity, vivant: true, ping: null };
        clients.set(ws, c);
        ws.on('message', (d) => surMessage(ws, c, d));
        ws.on('pong', () => { c.vivant = true; });
        ws.on('close', () => surDepart(c));
        ws.on('error', () => {});
      });
      dernierTick = maintenant();
      minuteries.push(setInterval(relayerPositions, 1000 / donnees.multijoueur.positionsParSeconde));
      minuteries.push(setInterval(tick, PERIODE_TICK), setInterval(envoyerTous, PERIODE_ENVOI),
        setInterval(sauvegarder, PERIODE_SAUVEGARDE), setInterval(verifierVie, PERIODE_VIE));
      journal(`Serveur multijoueur prêt (port ${wss.address().port}).`);
      return { port: wss.address().port };
    },
    /** Arrête le serveur et sauvegarde la partie. */
    async arreter() {
      for (const m of minuteries.splice(0)) clearInterval(m);
      for (const ws of clients.keys()) { envoyer(ws, { t: 'refus', raison: 'L\'hôte a arrêté la partie (elle est sauvegardée).' }); ws.close(1001, 'arret'); }
      await new Promise((ok) => (wss ? wss.close(() => ok()) : ok()));
      for (const id of partie?.ordre ?? []) partie = definirConnexion(partie, id, false);
      await sauvegarder();
      journal('Serveur multijoueur arrêté, partie sauvegardée.');
    },
    get partie() { return partie; },
    get port() { return wss?.address()?.port ?? null; },
    sauvegarder,
    /** Pour les tests : calculer un tick tout de suite. */
    _tick: tick,
    _relayerPositions: () => relayerPositions(),
  };
}

export { FORMAT_MULTI };
