// Point d'entrée du rendu : assemble la scène, le joueur, les déchets, le HUD
// et la boucle de jeu. Les actions passent toutes par le moteur (appliquerAction).

import * as THREE from 'three';
import { creerMoteur } from './moteur.js';
import { appliquerThemeCss } from './theme.js';
import { remplirIcones, activerInfobulles } from './ui/ecrans.js';
import { prechargerModeles } from './modeles/chargeur.js';
import { creerTerrain } from './scene/terrain.js';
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
import { outilActif, statsOutil, restantZone, stockInitialZone, jeuTermine, placeRestante } from '../logique/etat.js';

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

scene.add(creerTerrain(qualite));
const environnement = creerEnvironnement(scene, renderer, qualite);
const decor = creerDecor(scene);
const joueur = creerJoueur(camera, canvas, decor.obstacles);
const dechets = creerDechets(scene, qualite);
const particules = creerParticules(scene);
const automatisationVisible = creerAutomatisationVisible(scene, decor, dechets);
const audio = creerAudio();

// ---------------------------------------------------------------- état
const modeDev = Boolean(window.plateforme?.dev);
// Sauvegarde : fichier (Electron) ou stockage du navigateur ; copie de secours si besoin.
const stockage = creerStockage();
const partieChargee = await chargerPartie(stockage);
const moteur = creerMoteur(partieChargee.etat ?? undefined, { dev: modeDev });
const envoyer = (action) => moteur.envoyer(action);
const hud = creerHud();
const inventaire = creerInventaire({ envoyer });
const boutique = creerBoutique({ envoyer, surFermeture: (reprendre) => fermerMenu(reprendre) });
const retours = creerRetours({ audio, hud, particules, camera, qualite });
hud.afficher(moteur.etat);
inventaire.afficher(moteur.etat);
moteur.abonner((etat, avant, action) => {
  hud.afficher(etat);
  inventaire.afficher(etat);
  boutique.afficher(etat);
  if (action.type !== 'tick') retours.changement(etat, avant); // achats, ventes, paliers…
  else retours.automatisation(etat, avant); // réserve pleine, panne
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
let menuOuvert = null; // 'boutique' | 'galerie' | null

function majAccueil() {
  const fini = !ecranFin.classList.contains('cache');
  accueil.classList.toggle('cache', joueur.actif || fini || menuOuvert !== null);
  if (!joueur.actif) boutonJouer.textContent = 'Reprendre';
}

function ouvrirBoutique() {
  menuOuvert = 'boutique';
  boutique.ouvrir(moteur.etat);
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
  for (const b of document.querySelectorAll('#qualite button')) b.classList.toggle('actif', b.dataset.qualite === qualite);
}
for (const b of document.querySelectorAll('#qualite button')) {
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
document.addEventListener('pointerlockchange', majAccueil);

// Volumes (écran d'accueil / pause) : réglages propres au PC, hors sauvegarde.
for (const curseur of document.querySelectorAll('#volumes input[data-canal]')) {
  curseur.value = Math.round(audio.volumes[curseur.dataset.canal] * 100);
  curseur.addEventListener('input', () => audio.definirVolume(curseur.dataset.canal, curseur.value / 100));
  curseur.addEventListener('change', () => audio.jouer('ramassage'));
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'F3' && galerie) {
    e.preventDefault();
    if (menuOuvert === 'galerie') fermerMenu(false);
    else if (!menuOuvert) ouvrirGalerie();
    return;
  }
  if (e.code === 'KeyB') {
    if (menuOuvert === 'galerie') return;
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
canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || menuOuvert) return; // la galerie utilise la souris librement
  if (!joueur.actif) { joueur.verrouiller(); return; }
  if (moteur.etat.recharge > 0) { hud.refus(); retours.refus(); return; } // clic ignoré pendant la recharge
  const objet = outilActif(moteur.etat);
  if (placeRestante(objet) <= 0) { hud.refus(); retours.plein(statsOutil(objet).nom); return; } // objet plein
  if (!cible) return;
  const avant = moteur.etat;
  const apres = moteur.envoyer({ type: 'ramasser', zone: cible.zone });
  const r = apres.dernierRamassage;
  if (apres.totalRamasse > avant.totalRamasse && r) {
    const { densites } = lectureZones(apres);
    const retires = dechets.retirer(cible, r.quantite, densites[cible.zone] ?? 1, horloge.getElapsed());
    retours.ramassage(retires, r.quantite);
    cible = null;
  }
});

// ---------------------------------------------------------------- boucle
const horloge = new THREE.Timer();
function boucle(t) {
  horloge.update(t);
  const dt = Math.min(horloge.getDelta(), 0.1);
  moteur.envoyer({ type: 'tick', dt });
  const etat = moteur.etat;

  joueur.mettreAJour(dt);
  const { densites, restants } = lectureZones(etat);
  dechets.mettreAJour(joueur.position, densites, restants, horloge.getElapsed());

  const stats = statsOutil(outilActif(etat));
  cible = joueur.actif && stats ? dechets.viser(camera, stats.portee) : null;
  hud.cible(Boolean(cible));

  automatisationVisible.mettreAJour(etat, dt, horloge.getElapsed());
  particules.mettreAJour(dt);
  retours.ambiance(joueur.position, joueur.actif);
  environnement.mettreAJour(dt, joueur.position);
  if (galerie?.actif) galerie.rendre(dt);
  else renderer.render(scene, camera);
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

// Sauvegarde automatique, export / import / nouvelle partie, progression hors ligne.
const partie = brancherPartie({ moteur, stockage });
partie.rattraper(partieChargee.enregistreLe, partieChargee.avertissement);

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
  automatisation: modeDev ? automatisationVisible : undefined,
  envoyer: modeDev ? envoyer : undefined,
  sauvegarder: modeDev ? () => partie.sauvegarder() : undefined,
};
