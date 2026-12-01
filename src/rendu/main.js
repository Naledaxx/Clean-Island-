// Point d'entrée du rendu : assemble la scène, le joueur, les déchets, le HUD
// et la boucle de jeu. Les actions passent toutes par le moteur (appliquerAction).

import * as THREE from 'three';
import { creerMoteur } from './moteur.js';
import { creerAvatars } from './scene/avatars.js';
import { connecterPartie, jetonDuPc, versionDuJeu } from './reseau/moteurReseau.js';
import { partieDemandee, brancherMenuMulti, brancherPartieMulti, afficherEchecConnexion } from './ui/multijoueur.js';
import { appliquerThemeCss } from './theme.js';
import { remplirIcones, activerInfobulles } from './ui/ecrans.js';
import { prechargerModeles } from './modeles/chargeur.js';
import { creerTerrain, activerForme } from './scene/terrain.js';
import { obtenirModele } from './modeles/chargeur.js';
import { creerCarte } from './ui/carte.js';
import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import { creerEnvironnement } from './scene/environnement.js';
import { creerDecor } from './scene/decor.js';
import { creerJoueur } from './scene/joueur.js';
import { creerDechets } from './scene/dechets.js';
import { creerParticules } from './scene/particules.js';
import { creerAutomatisationVisible } from './scene/automatisation.js';
import { creerAudio } from './audio.js';
import { creerRetours } from './retours.js';
import { creerGalerie } from './dev/galerie.js';
import { creerHud } from './ui/hud.js';
import { creerInventaire } from './ui/inventaire.js';
import { creerBoutique } from './ui/boutique.js';
import { creerStockage } from './stockage.js';
import { chargerPartie, brancherPartie } from './ui/partie.js';
import { saison, meteo } from '../logique/gestion.js';
import { creerSucces } from './ui/succes.js';
import { brancherPleinEcran } from './ui/pleinEcran.js';
import { outilActif, statsOutil, statsEffectives, restantZone, stockInitialZone, jeuTermine, placeRestante, facteurVitesse } from '../logique/etat.js';

appliquerThemeCss();
remplirIcones();
activerInfobulles();

// Qualité graphique (réglage d'affichage, propre à ce PC, hors sauvegarde de partie).
const QUALITES = ['basse', 'moyenne', 'haute'];
let qualite = (() => {
  try { const q = localStorage.getItem('pp-qualite'); return QUALITES.includes(q) ? q : 'moyenne'; } catch { return 'moyenne'; }
})();

// ---------------------------------------------------------------- rendu 3D
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: qualite !== 'basse' });
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 1200);

function redimensionner() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', redimensionner);
redimensionner();

// Modèles Blender (.glb) éventuels, avant de construire la scène.
await prechargerModeles();

// ---------------------------------------------------------------- état
const modeDev = Boolean(window.plateforme?.dev);
// Multijoueur (?multi=adresse) : l'état vient de l'hôte ; sinon partie solo sauvegardée.
const demandeMulti = partieDemandee();
let stockage = null;
let partieChargee = { etat: null, enregistreLe: 0, avertissement: null };
let moteur;
if (demandeMulti) {
  try {
    moteur = await connecterPartie({ adresse: demandeMulti.adresse, pseudo: demandeMulti.pseudo,
      jeton: jetonDuPc(demandeMulti.profil), version: await versionDuJeu() });
  } catch (e) {
    afficherEchecConnexion(e.message);
    await new Promise(() => {}); // le jeu ne démarre pas : l'écran propose de réessayer ou le solo
  }
} else {
  // Sauvegarde : fichier (Electron) ou stockage du navigateur ; copie de secours si besoin.
  stockage = creerStockage();
  partieChargee = await chargerPartie(stockage);
  moteur = creerMoteur(partieChargee.etat ?? undefined, { dev: modeDev });
}

// ---------------------------------------------------------------- monde
// L'île affichée est celle où se trouve le joueur ; en traversée, la pleine mer.
const ileVoulue = (etat) => (etat.voyage ? 'mer' : etat.ileActuelle);
activerForme(ileVoulue(moteur.etat));
const environnement = creerEnvironnement(scene, renderer, qualite);
const joueur = creerJoueur(camera, canvas, []);
const dechets = creerDechets(scene, qualite);
const particules = creerParticules(scene);
const avatars = creerAvatars(scene); // les autres joueurs (multijoueur)
const audio = creerAudio();
const bateauTraversee = obtenirModele('bateau_1'); // le bateau sous nos pieds pendant la traversée
bateauTraversee.visible = false;
scene.add(bateauTraversee);
let monde = null; // { id, terrain, decor, auto }
const POS_TRAVERSEE = new THREE.Vector3(0, 0, 150); // où se trouve la barque pendant la traversée

// Multijoueur : le tapis de l'île est redessiné à partir du journal des ramassages.
const rejouerTapis = (id) => {
  if (moteur.multijoueur) for (const [cle, q] of moteur.journalTapis(id)) dechets.appliquerOp(cle, q);
};

function construireIle(id) {
  if (monde) {
    scene.remove(monde.terrain);
    monde.terrain.geometry.dispose();
    monde.decor?.detruire();
  }
  activerForme(id);
  const terrain = creerTerrain(qualite);
  scene.add(terrain);
  dechets.reinitialiser();
  rejouerTapis(id);
  avatars.vider();
  environnement.changerIle();
  if (id === 'mer') {
    monde = { id, terrain, decor: null, auto: null };
    terrain.visible = false; // pleine mer : pas de fond visible sous l'eau
    dechets.afficher(false);
    bateauTraversee.visible = true;
    joueur.orienter(0, -0.3); // regard vers l'avant de la barque (avant = -Z)
    return;
  }
  const decor = creerDecor(scene, id);
  monde = { id, terrain, decor, auto: creerAutomatisationVisible(decor, dechets) };
  dechets.afficher(true);
  bateauTraversee.visible = false;
  const d = decor.conf.depart;
  joueur.placer(d.x, d.z, d.lacet, decor.obstacles);
}
construireIle(ileVoulue(moteur.etat));
const envoyer = (action) => moteur.envoyer(action);
const hud = creerHud();
const inventaire = creerInventaire({ envoyer });
const boutique = creerBoutique({ envoyer, surFermeture: (reprendre) => fermerMenu(reprendre) });
const retours = creerRetours({ audio, hud, particules, camera, qualite });
const carte = creerCarte({ envoyer, surFermeture: (motif) => fermerMenu(motif === true) });
const ecranSucces = creerSucces({ surFermeture: (reprendre) => fermerMenu(reprendre) });
environnement.surEclair = () => retours.eclair(); // le tonnerre suit l'éclair
hud.afficher(moteur.etat);
inventaire.afficher(moteur.etat);
joueur.facteurVitesse = facteurVitesse(moteur.etat);
moteur.abonner((etat, avant, action) => {
  hud.afficher(etat);
  inventaire.afficher(etat);
  if (etat.equipements !== avant.equipements) joueur.facteurVitesse = facteurVitesse(etat); // équipement : vitesse de marche
  boutique.afficher(etat);
  if (action.type !== 'tick') retours.changement(etat, avant); // achats, ventes, paliers…
  if (action.type === 'tick' || action.type === 'reseau') retours.automatisation(etat, avant); // réserve pleine, panne
  // Ramassage confirmé (tout de suite en solo, à la réponse de l'hôte en multijoueur) :
  // les tas visés disparaissent ou rétrécissent.
  // (En multijoueur, les tas tombent avec le journal du tapis envoyé par l'hôte : voir surTapis.)
  const r = etat.dernierRamassage;
  if (ramassageEnAttente && r && r.quantite > 0 && JSON.stringify(r) !== JSON.stringify(avant.dernierRamassage)) {
    if (!moteur.multijoueur) retours.ramassage(dechets.retirer(ramassageEnAttente.cible, r.quantite), r.quantite, r.double);
    ramassageEnAttente = null;
    cible = null;
  }
  retours.voyage(etat, avant); // radar, arrivée sur une île
  retours.gestion(etat, avant); // saison, tempête, événements, succès
  carte.afficher(etat);
  ecranSucces.afficher(etat);
  if (jeuTermine(etat) && !jeuTermine(avant)) {
    document.getElementById('fin').classList.remove('cache');
    joueur.liberer();
  }
});

function lectureZones(etat) {
  const densites = {}, restants = {};
  for (const id of Object.keys(etat.iles[etat.ileActuelle].zones)) {
    restants[id] = restantZone(etat, etat.ileActuelle, id);
    densites[id] = restants[id] / Math.max(1, stockInitialZone(etat.ileActuelle, id));
  }
  return { densites, restants };
}

// ---------------------------------------------------------------- menus
// Un seul menu ouvert à la fois, par-dessus le jeu, souris libérée.
const accueil = document.getElementById('accueil');
const boutonJouer = document.getElementById('jouer');
const ecranFin = document.getElementById('fin');
let menuOuvert = null; // 'boutique' | 'carte' | 'succes' | 'galerie' | null

function majAccueil() {
  const fini = !ecranFin.classList.contains('cache');
  const enMer = Boolean(moteur.etat.voyage);
  accueil.classList.toggle('cache', joueur.actif || fini || menuOuvert !== null || enMer);
  if (!joueur.actif) boutonJouer.textContent = 'Reprendre';
}

function ouvrirBoutique() {
  menuOuvert = 'boutique';
  boutique.ouvrir(moteur.etat);
  joueur.liberer();
  majAccueil();
}

function ouvrirCarte(auBateau) {
  menuOuvert = 'carte';
  carte.ouvrir(moteur.etat, auBateau);
  joueur.liberer();
  majAccueil();
}

function ouvrirSucces() {
  menuOuvert = 'succes';
  ecranSucces.ouvrir(moteur.etat);
  joueur.liberer();
  majAccueil();
}

// Mode développeur : galerie des modèles (F3), seulement avec --dev.
const galerie = modeDev ? creerGalerie(renderer) : null;
document.body.classList.toggle('mode-dev', modeDev);
function ouvrirGalerie() {
  menuOuvert = 'galerie';
  galerie.ouvrir();
  document.body.classList.add('mode-galerie');
  joueur.liberer();
  majAccueil();
}

/** Ferme le menu ; `reprendre` = re-verrouiller la souris (sinon écran de pause). */
function fermerMenu(reprendre) {
  boutique.fermer();
  carte.fermer();
  ecranSucces.fermer();
  galerie?.fermer();
  document.body.classList.remove('mode-galerie');
  menuOuvert = null;
  if (reprendre) joueur.verrouiller();
  majAccueil();
}

boutonJouer.addEventListener('click', () => joueur.verrouiller());

// Choix de la qualité graphique (écran d'accueil / pause), appliqué tout de suite.
// Seul le détail du terrain change au prochain lancement.
function majBoutonsQualite() {
  for (const b of document.querySelectorAll('#qualite button[data-qualite]')) b.classList.toggle('actif', b.dataset.qualite === qualite);
}
for (const b of document.querySelectorAll('#qualite button[data-qualite]')) {
  b.addEventListener('click', () => {
    qualite = b.dataset.qualite;
    try { localStorage.setItem('pp-qualite', qualite); } catch { /* réglage non mémorisé */ }
    environnement.appliquerQualite(qualite);
    dechets.appliquerQualite(qualite);
    retours.appliquerQualite(qualite);
    redimensionner();
    majBoutonsQualite();
  });
}
majBoutonsQualite();
brancherPleinEcran(document.getElementById('plein-ecran'));
document.addEventListener('pointerlockchange', majAccueil);

// Volumes (écran d'accueil / pause) : réglages propres au PC, hors sauvegarde.
for (const curseur of document.querySelectorAll('#volumes input[data-canal]')) {
  curseur.value = Math.round(audio.volumes[curseur.dataset.canal] * 100);
  curseur.addEventListener('input', () => audio.definirVolume(curseur.dataset.canal, curseur.value / 100));
  curseur.addEventListener('change', () => audio.jouer('ramassage'));
}

window.addEventListener('keydown', (e) => {
  if (e.repeat || e.target instanceof HTMLInputElement) return; // on écrit (chat, pseudo…) : pas de raccourci
  if (e.code === 'F3' && galerie) {
    e.preventDefault();
    if (menuOuvert === 'galerie') fermerMenu(false);
    else if (!menuOuvert) ouvrirGalerie();
    return;
  }
  if (e.code === 'KeyM') {
    if (menuOuvert === 'carte') fermerMenu(true);
    else if (joueur.actif || (!menuOuvert && moteur.etat.voyage)) ouvrirCarte(false);
    return;
  }
  if (e.code === 'KeyJ') {
    if (menuOuvert === 'succes') fermerMenu(true);
    else if (joueur.actif) ouvrirSucces();
    return;
  }
  if (e.code === 'KeyE' && joueur.actif && pretAEmbarquer) {
    ouvrirCarte(true);
    return;
  }
  if (e.code === 'KeyB') {
    if (menuOuvert === 'galerie' || menuOuvert === 'carte' || menuOuvert === 'succes' || moteur.etat.voyage) return;
    if (menuOuvert === 'boutique') fermerMenu(true);
    else if (joueur.actif) ouvrirBoutique();
    return;
  }
  if (e.code === 'Escape' && menuOuvert) {
    // Échap ferme d'abord la fenêtre de remplacement, puis le menu (→ pause).
    if (boutique.remplacementOuvert) boutique.fermerRemplacement();
    else fermerMenu(false);
    return;
  }
  if (!joueur.actif) return;
  const m = /^Digit([1-5])$/.exec(e.code);
  if (m) inventaire.choisir(moteur.etat, Number(m[1]) - 1);
});

window.addEventListener('wheel', (e) => {
  if (!joueur.actif || e.deltaY === 0) return;
  inventaire.decaler(moteur.etat, e.deltaY > 0 ? 1 : -1);
}, { passive: true });

let cible = null;
let ramassageEnAttente = null; // { cible } : en attente de la confirmation du ramassage
canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || menuOuvert || moteur.etat.voyage) return; // la galerie utilise la souris librement
  if (!joueur.actif) { joueur.verrouiller(); return; }
  if (moteur.etat.recharge > 0) { hud.refus(); retours.refus(); return; } // clic ignoré pendant la recharge
  const objet = outilActif(moteur.etat);
  if (placeRestante(objet, undefined, moteur.etat) <= 0) { hud.refus(); retours.plein(statsOutil(objet).nom); return; } // objet plein
  if (!cible) return;
  ramassageEnAttente = { cible };
  moteur.envoyer({ type: 'ramasser', zone: cible.zone, cible: cible.cle });
});

// ---------------------------------------------------------------- voyage
let pretAEmbarquer = false;
const invite = document.getElementById('invite');
let inviteActuelle = null;
function majInvite(type) {
  if (type === inviteActuelle) return;
  inviteActuelle = type;
  invite.classList.toggle('cache', !type);
  if (type === 'bateau') invite.innerHTML = '<kbd>E</kbd> Monter dans le bateau';
  else if (type === 'pasDeBateau') invite.textContent = 'Achète le bateau au kiosque (B, onglet Voyage) pour partir';
}
const traversee = document.getElementById('traversee');
function majTraversee(etat) {
  const v = etat.voyage;
  traversee.classList.toggle('cache', !v);
  if (!v) return;
  document.getElementById('traversee-texte').textContent = `Traversée vers ${EQUILIBRAGE.iles[v.vers].nom}`;
  document.getElementById('traversee-temps').textContent = `${Math.ceil(v.duree - v.ecoule)} s`;
  document.getElementById('traversee-barre').style.width = `${(v.ecoule / v.duree) * 100}%`;
}

// ---------------------------------------------------------------- boucle
const horloge = new THREE.Timer();
let envoiPosition = 0;
function boucle(t) {
  horloge.update(t);
  const dt = Math.min(horloge.getDelta(), 0.1);
  moteur.envoyer({ type: 'tick', dt });
  const etat = moteur.etat;

  // Changement d'île (départ en mer, arrivée) : on reconstruit le monde affiché.
  if (ileVoulue(etat) !== monde.id) {
    construireIle(ileVoulue(etat));
    if (!etat.voyage) { menuOuvert = null; majAccueil(); } // arrivée : « Reprendre » pour rejouer
  }
  document.body.classList.toggle('en-mer', Boolean(etat.voyage));
  majTraversee(etat);

  if (etat.voyage) {
    // Traversée : on est debout dans le bateau, qui tangue ; la souris permet de regarder.
    const t = horloge.getElapsed();
    // (loin du centre : la mer y est dessinée en entier ; un peu au-dessus des vagues)
    const houle = Math.sin(t * 1.4) * 0.12;
    bateauTraversee.position.set(POS_TRAVERSEE.x, 0.45 + houle, POS_TRAVERSEE.z);
    bateauTraversee.rotation.set(Math.sin(t * 1.1) * 0.03, 0, Math.sin(t * 0.8) * 0.05);
    camera.position.set(POS_TRAVERSEE.x, 2.2 + houle, POS_TRAVERSEE.z + 1.2);
    camera.rotation.set(joueur.tangage, joueur.lacet, Math.sin(t * 0.8) * 0.03, 'YXZ');
    cible = null;
    pretAEmbarquer = false;
  } else {
    joueur.mettreAJour(dt);
    const { densites, restants } = lectureZones(etat);
    dechets.mettreAJour(joueur.position, densites, restants, camera);
    const stats = statsEffectives(etat, outilActif(etat));
    cible = joueur.actif && stats ? dechets.viser(camera, stats.portee) : null;
    monde.auto.mettreAJour(etat, dt, horloge.getElapsed());
    // Bateau amarré au quai : visible une fois acheté ; invite à embarquer quand on est tout près.
    monde.decor.bateau.visible = etat.bateau;
    monde.decor.animer(horloge.getElapsed());
    const pres = joueur.actif && joueur.position.distanceTo(monde.decor.pointEmbarquement.clone().setY(joueur.position.y)) < 4.5;
    pretAEmbarquer = pres && etat.bateau;
    majInvite(pres ? (etat.bateau ? 'bateau' : 'pasDeBateau') : null);
  }
  hud.cible(Boolean(cible));

  particules.mettreAJour(dt);
  avatars.animer(dt);
  // Multijoueur : ma position, ~10 fois par seconde (l'hôte la vérifie et la relaie aux proches).
  if (moteur.multijoueur && !etat.voyage) {
    envoiPosition += dt;
    if (envoiPosition >= 1 / EQUILIBRAGE.multijoueur.positionsParSeconde) {
      envoiPosition = 0;
      const p = joueur.position;
      moteur.envoyerPosition({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2),
        lacet: +joueur.lacet.toFixed(3), tangage: +joueur.tangage.toFixed(3), outil: etat.emplacementActif });
    }
  }
  // Sons d'ambiance (pluie, machines de l'île…) et musique de la saison.
  const nivAuto = etat.iles[etat.ileActuelle].auto?.niveaux ?? {};
  const machines = Object.entries(nivAuto).reduce((n, [id, k]) => n + (EQUILIBRAGE.automatisation[id]?.cadence && id !== 'benevoles' ? k : 0), 0);
  retours.ambiance(joueur.position, joueur.actif, { pluie: environnement.pluie, machines: machines * 0.04, enMer: Boolean(etat.voyage) });
  audio.musique(saison(etat)?.id);
  environnement.ambiance(meteo(etat)?.id, saison(etat)?.id);
  environnement.mettreAJour(dt, etat.voyage ? POS_TRAVERSEE : joueur.position);
  if (galerie?.actif) galerie.rendre(dt);
  else renderer.render(scene, camera);
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

// Solo : sauvegarde automatique, export / import / nouvelle partie, progression hors ligne,
// et menu multijoueur. Multijoueur : salle d'attente, journal, chat, latence (l'hôte sauvegarde).
let partie = null;
if (moteur.multijoueur) {
  brancherPartieMulti({ moteur, demande: demandeMulti, joueur });
  moteur.surRefus(() => { ramassageEnAttente = null; });
  // Tapis partagé : chaque ramassage accepté par l'hôte est rejoué ici, dans le même ordre.
  moteur.surPositions((liste) => { if (!moteur.etat.voyage) avatars.maj(liste, moteur.joueurs); });
  moteur.surRecaler((p) => joueur.placer(p.x, p.z, joueur.lacet, monde?.decor?.obstacles ?? []));
  moteur.surTapis((ile, ops, complet) => {
    if (ile !== monde?.id) return; // une autre île : rejouée en y arrivant
    if (complet) { dechets.reinitialiser(); for (const [cle, q] of ops) dechets.appliquerOp(cle, q); return; }
    for (const [cle, q, couleur] of ops) {
      const retires = dechets.appliquerOp(cle, q);
      if (couleur === moteur.couleur) retours.ramassage(retires, q, moteur.etat.dernierRamassage?.double);
      else retours.ramassageAutre(retires);
    }
  });
} else {
  partie = brancherPartie({ moteur, stockage });
  partie.rattraper(partieChargee.enregistreLe, partieChargee.avertissement);
  brancherMenuMulti();
}

// Accès de débogage pour les tests : lecture de l'état ; envoi d'actions
// seulement en mode développeur (les actions dev_ sont refusées sinon).
window.__plagePropre = {
  get etat() { return moteur.etat; },
  camera,
  scene,
  joueur,
  audio: modeDev ? audio : undefined,
  dechets: modeDev ? dechets : undefined,
  retours: modeDev ? retours : undefined,
  galerie: galerie ?? undefined,
  get automatisation() { return modeDev ? monde.auto : undefined; },
  get decor() { return modeDev ? monde.decor : undefined; },
  envoyer: modeDev ? envoyer : undefined,
  sauvegarder: modeDev && partie ? () => partie.sauvegarder() : undefined,
  get multijoueur() { return moteur.multijoueur ? { id: moteur.id, joueurs: moteur.joueurs, latence: moteur.latence, tapis: dechets.empreinte(), avatars: avatars.compter() } : null; },
};
