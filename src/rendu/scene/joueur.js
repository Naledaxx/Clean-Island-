// Contrôle à la première personne : souris pour regarder (verrouillage du
// pointeur), ZQSD/WASD pour se déplacer (codes physiques des touches, donc
// AZERTY et QWERTY fonctionnent), collisions simples avec le terrain.

import * as THREE from 'three';
import { hauteur, estMarchable } from './terrain.js';

const HAUTEUR_YEUX = 1.65;
const VITESSE = 5.5; // m/s
const SENSIBILITE = 0.0022;

export function creerJoueur(camera, canvas, obstaclesDepart = []) {
  let obstacles = obstaclesDepart;
  const position = new THREE.Vector3(0, 0, 40);
  let lacet = Math.PI; // rotation gauche/droite (départ : face à la mer, vers +Z)
  let tangage = -0.25; // rotation haut/bas
  const touches = new Set();
  let actif = false;
  let balancement = 0;

  document.addEventListener('pointerlockchange', () => {
    actif = document.pointerLockElement === canvas;
    if (!actif) touches.clear();
  });
  document.addEventListener('mousemove', (e) => {
    if (!actif) return;
    lacet -= e.movementX * SENSIBILITE;
    tangage -= e.movementY * SENSIBILITE;
    tangage = Math.max(-1.45, Math.min(1.45, tangage));
  });
  window.addEventListener('keydown', (e) => actif && touches.add(e.code));
  window.addEventListener('keyup', (e) => touches.delete(e.code));
  window.addEventListener('blur', () => touches.clear());

  function bloque(x, z) {
    if (!estMarchable(x, z)) return true;
    for (const o of obstacles) {
      if ((x - o.x) ** 2 + (z - o.z) ** 2 < o.rayon ** 2) return true;
    }
    return false;
  }

  let facteur = 1;

  function mettreAJour(dt) {
    let avant = 0, cote = 0;
    if (touches.has('KeyW') || touches.has('ArrowUp')) avant += 1;
    if (touches.has('KeyS') || touches.has('ArrowDown')) avant -= 1;
    if (touches.has('KeyD') || touches.has('ArrowRight')) cote += 1;
    if (touches.has('KeyA') || touches.has('ArrowLeft')) cote -= 1;

    const bouge = avant !== 0 || cote !== 0;
    if (bouge) {
      const n = Math.hypot(avant, cote);
      const v = (VITESSE * facteur * (touches.has('ShiftLeft') ? 1.6 : 1) * dt) / n;
      const sin = Math.sin(lacet), cos = Math.cos(lacet);
      const dx = (-sin * avant + cos * cote) * v;
      const dz = (-cos * avant - sin * cote) * v;
      // Glissement le long des obstacles : on teste chaque axe séparément.
      if (!bloque(position.x + dx, position.z)) position.x += dx;
      if (!bloque(position.x, position.z + dz)) position.z += dz;
      balancement += dt * 9;
    }
    const sol = hauteur(position.x, position.z);
    const cibleY = sol + HAUTEUR_YEUX + (bouge ? Math.sin(balancement) * 0.04 : 0);
    position.y += (cibleY - position.y) * Math.min(1, dt * 14);

    camera.position.copy(position);
    camera.rotation.set(tangage, lacet, 0, 'YXZ');
  }

  return {
    position,
    get actif() { return actif; },
    /** Vitesse relative donnée par l'équipement (baskets, vélo…), lue dans l'état. */
    get facteurVitesse() { return facteur; },
    set facteurVitesse(v) { facteur = v > 0 ? v : 1; },
    verrouiller: () => {
      // Peut échouer (ex. juste après Échap) : l'écran de pause reste alors affiché.
      try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* ignoré */ }
    },
    liberer: () => document.exitPointerLock(),
    mettreAJour,
    /** Arrivée sur une île : position de départ, regard, et obstacles de cette île. */
    placer(x, z, regard, nouveauxObstacles) {
      position.set(x, hauteur(x, z) + HAUTEUR_YEUX, z);
      lacet = regard;
      tangage = -0.2;
      obstacles = nouveauxObstacles;
      touches.clear();
    },
    /** Oriente le regard (ex. vers l'avant du bateau au départ). */
    orienter(regard, inclinaison = -0.25) {
      lacet = regard;
      tangage = inclinaison;
    },
    /** Regard actuel (pour la traversée en bateau). */
    get lacet() { return lacet; },
    get tangage() { return tangage; },
  };
}
