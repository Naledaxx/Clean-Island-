// Point d'entrée du rendu : assemble la scène, le joueur, les déchets, le HUD
// et la boucle de jeu. Les actions passent toutes par le moteur (appliquerAction).

import * as THREE from 'three';
import { creerMoteur } from './moteur.js';
import { creerTerrain } from './scene/terrain.js';
import { creerEnvironnement } from './scene/environnement.js';
import { creerDecor } from './scene/decor.js';
import { creerJoueur } from './scene/joueur.js';
import { creerDechets } from './scene/dechets.js';
import { creerHud } from './ui/hud.js';
import { outilActif, statsOutil, restantZone, stockInitialZone } from '../logique/etat.js';
import { formaterNombre } from '../logique/format.js';

const qualite = (() => {
  try { return localStorage.getItem('pp-qualite') || 'moyenne'; } catch { return 'moyenne'; }
})();

// ---------------------------------------------------------------- rendu 3D
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: qualite !== 'basse' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, qualite === 'haute' ? 2 : 1));
renderer.shadowMap.enabled = qualite !== 'basse';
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

scene.add(creerTerrain(qualite));
const environnement = creerEnvironnement(scene, qualite);
const { obstacles } = creerDecor(scene);
const joueur = creerJoueur(camera, canvas, obstacles);
const dechets = creerDechets(scene, qualite);

// ---------------------------------------------------------------- état
const moteur = creerMoteur();
const hud = creerHud();
hud.afficher(moteur.etat);
moteur.abonner((etat) => hud.afficher(etat));

function lectureZones(etat) {
  const densites = {}, restants = {};
  for (const id of Object.keys(etat.iles[etat.ileActuelle].zones)) {
    restants[id] = restantZone(etat, etat.ileActuelle, id);
    densites[id] = restants[id] / Math.max(1, stockInitialZone(etat.ileActuelle, id));
  }
  return { densites, restants };
}

// ---------------------------------------------------------------- entrées
const accueil = document.getElementById('accueil');
const boutonJouer = document.getElementById('jouer');
boutonJouer.addEventListener('click', () => joueur.verrouiller());
document.addEventListener('pointerlockchange', () => {
  const enJeu = joueur.actif;
  accueil.classList.toggle('cache', enJeu);
  if (!enJeu) boutonJouer.textContent = 'Reprendre';
});

let cible = null;
canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  if (!joueur.actif) { joueur.verrouiller(); return; }
  if (!cible) return;
  const avant = moteur.etat;
  const apres = moteur.envoyer({ type: 'ramasser', zone: cible.zone });
  const r = apres.dernierRamassage;
  if (apres.totalRamasse > avant.totalRamasse && r) {
    const { densites } = lectureZones(apres);
    dechets.retirer(cible, r.quantite, densites[cible.zone] ?? 1, horloge.getElapsed());
    hud.bulle(`+${formaterNombre(r.gain)}`);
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

  environnement.mettreAJour(dt, joueur.position);
  renderer.render(scene, camera);
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

// Accès de débogage (lecture seule) pour les tests.
window.__plagePropre = { get etat() { return moteur.etat; }, camera, joueur };
