// Décor de chaque île (purement visuel) : où arrive le joueur, quai, bateau,
// kiosque, emplacements de l'automatisation, et éléments de décor.
// Les modèles sont demandés par identifiant : le décor ne connaît pas leur forme.
// Tout est posé dans un groupe, retiré d'un bloc quand on change d'île.

import * as THREE from 'three';
import { obtenirModele } from '../modeles/chargeur.js';
import { hauteurAffichee as hauteur, zoneA, estMarchable } from './terrain.js';

function hasard(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// ---------------------------------------------------------------- recettes des îles
// angle : 0 = est (+X), π/2 = sud (+Z, côté où le joueur arrive), -π/2 = nord.
export const ILES_VISUELLES = {
  village: {
    depart: { x: 0, z: 40, lacet: Math.PI }, // face à la mer
    quai: { x: -6, z: 55 },
    shop: { modele: 'shop_village', x: -7, z: 31, rotation: Math.PI, rayon: 1.9 },
    emplacements: {
      localRepos: { x: 9, z: 29, rotation: Math.PI * 0.9, rayon: 2.4 },
      bacs: { x: -2.5, z: 30.5, rotation: Math.PI, rayon: 1.1 },
    },
    // Automatisation : où marchent les bénévoles (secteur d'angles, distances), tours des machines.
    plage: { angleMin: Math.PI * 0.15, angleMax: Math.PI * 0.85, dMin: 26, dMax: 50 },
    toursMachines: { aspirateur: 47, cribleuse: 43 },
    reposSansLocal: { x: -1, z: 27 },
    decor(poser) {
      let n = 0;
      for (let i = 0; n < 34 && i < 400; i++) { // palmiers sur les dunes et le haut de plage
        const a = hasard(i) * Math.PI * 2, d = 8 + hasard(i + 50) * 42;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        const zone = zoneA(x, z);
        if (zone !== 'dune' && !(zone === 'sable' && hauteur(x, z) > 1)) continue;
        if (Math.hypot(x, z - 40) < 5) continue; // dégager le point de départ
        poser('decor_palmier', x, z, hasard(i + 9) * 6.28, 0.8 + hasard(i + 3) * 0.5, 0.35);
        n++;
      }
      n = 0;
      for (let i = 0; n < 26 && i < 400; i++) { // rochers à l'est
        const a = -0.7 + hasard(i + 700) * 1.2, d = 38 + hasard(i + 800) * 26;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (zoneA(x, z) !== 'rochers') continue;
        poser('decor_rocher', x, z, hasard(i) * 6.28, 0.6 + hasard(i + 5) * 1.3, 1.0);
        n++;
      }
      for (const [x, z, r] of [[-10, -6, 0.3], [-2, -12, -0.2], [7, -8, -0.6], [-14, 4, 1.2]]) {
        poser('decor_cabane', x, z, r, 1, 2.0); // petit village au centre
      }
    },
  },

  mouettes: {
    depart: { x: 0, z: 36, lacet: Math.PI },
    quai: { x: -6, z: 47 },
    shop: { modele: 'shop_falaises', x: 7, z: 29, rotation: Math.PI * 1.1, rayon: 2.3 },
    emplacements: {
      localRepos: { x: -9, z: 28, rotation: Math.PI * 0.9, rayon: 2.4 },
      bacs: { x: 2.5, z: 28, rotation: Math.PI, rayon: 1.1 },
    },
    plage: { angleMin: Math.PI * 0.12, angleMax: Math.PI * 0.88, dMin: 33, dMax: 46 },
    toursMachines: { aspirateur: 42, cribleuse: 38 },
    reposSansLocal: { x: 0, z: 26 },
    decor(poser) {
      let n = 0;
      for (let i = 0; n < 22 && i < 400; i++) { // galets : gros blocs au nord
        const a = -2.6 + hasard(i + 300) * 2, d = 36 + hasard(i + 310) * 18;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (zoneA(x, z) !== 'galets') continue;
        poser('decor_rocher', x, z, hasard(i + 2) * 6.28, 0.4 + hasard(i + 7) * 0.9, 0.8);
        n++;
      }
      n = 0;
      for (let i = 0; n < 14 && i < 400; i++) { // arbres du marais
        const a = hasard(i + 900) * Math.PI * 2, d = 6 + hasard(i + 910) * 22;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (zoneA(x, z) !== 'marais' || hauteur(x, z) < 0.55) continue;
        poser('decor_arbre_tropical', x, z, hasard(i + 5) * 6.28, 0.6 + hasard(i + 8) * 0.5, 0.5);
        n++;
      }
      n = 0;
      for (let i = 0; n < 8 && i < 200; i++) { // quelques palmiers en haut de plage
        const a = Math.PI * (0.1 + hasard(i + 400) * 0.8), d = 30 + hasard(i + 410) * 8;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (zoneA(x, z) !== 'plage' || Math.hypot(x, z - 36) < 6) continue;
        poser('decor_palmier', x, z, hasard(i) * 6.28, 0.7 + hasard(i + 1) * 0.4, 0.35);
        n++;
      }
      poser('decor_phare', -44, -16, 0, 0.8, 2.2); // phare sur la pointe ouest
      poser('decor_cabane', 14, -4, 2.2, 0.9, 2.0); // maison du gardien
    },
  },
};

/** Construit le décor d'une île dans `parent` ; renvoie de quoi le gérer. */
export function creerDecor(parent, idIle) {
  const conf = ILES_VISUELLES[idIle] ?? ILES_VISUELLES.village;
  const groupe = new THREE.Group();
  groupe.name = `decor_${idIle}`;
  parent.add(groupe);
  const obstacles = [];

  function poser(id, x, z, rotation = 0, echelle = 1, rayon = 0) {
    const o = obtenirModele(id);
    o.position.set(x, hauteur(x, z), z);
    o.rotation.y = rotation;
    o.scale.setScalar(echelle);
    groupe.add(o);
    if (rayon > 0) obstacles.push({ x, z, rayon: rayon * echelle });
    return o;
  }

  conf.decor(poser);
  const s = conf.shop;
  poser(s.modele, s.x, s.z, s.rotation, 1, s.rayon);

  // Quai vers la mer, et le bateau amarré au bout (visible dès qu'il est acheté).
  const quai = obtenirModele('decor_quai');
  quai.position.set(conf.quai.x, 0, conf.quai.z);
  quai.rotation.y = Math.PI;
  groupe.add(quai);
  const bateau = obtenirModele('bateau_1');
  const posBateau = new THREE.Vector3(conf.quai.x + 2.3, 0, conf.quai.z + 8.5);
  bateau.position.copy(posBateau);
  bateau.rotation.y = Math.PI / 2;
  bateau.visible = false;
  groupe.add(bateau);

  const dejaPoses = new Map();
  function poserA(nom, id) {
    if (dejaPoses.has(nom)) return dejaPoses.get(nom);
    const e = conf.emplacements[nom];
    const o = poser(id, e.x, e.z, e.rotation, 1, e.rayon);
    dejaPoses.set(nom, o);
    return o;
  }

  return {
    groupe,
    conf,
    obstacles,
    emplacements: conf.emplacements,
    poserA,
    bateau,
    /** Où l'on monte dans le bateau : au pied du quai, dernier point où l'on a pied. */
    pointEmbarquement: (() => {
      for (let dz = 10; dz >= -12; dz -= 0.5) {
        if (estMarchable(conf.quai.x, conf.quai.z + dz)) return new THREE.Vector3(conf.quai.x, 0, conf.quai.z + dz);
      }
      return new THREE.Vector3(conf.quai.x, 0, conf.quai.z);
    })(),
    animer(temps) {
      bateau.position.y = posBateau.y + Math.sin(temps * 1.3) * 0.06;
      bateau.rotation.z = Math.sin(temps * 0.9) * 0.03;
    },
    detruire() {
      parent.remove(groupe);
    },
  };
}
