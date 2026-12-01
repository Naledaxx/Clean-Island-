// Décor de chaque île (purement visuel) : où arrive le joueur, quai, bateau,
// kiosque, emplacements de l'automatisation, et éléments de décor.
// Les modèles sont demandés par identifiant : le décor ne connaît pas leur forme.
// Tout est posé dans un groupe, retiré d'un bloc quand on change d'île.

import * as THREE from 'three';
import { obtenirModele, geometrieInstanciable } from '../modeles/chargeur.js';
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

  grande: {
    depart: { x: 0, z: 268, lacet: Math.PI },
    quai: { x: -10, z: 300 },
    shop: { modele: 'shop_touristique', x: 9, z: 258, rotation: Math.PI, rayon: 2.6 },
    emplacements: {
      localRepos: { x: -16, z: 256, rotation: Math.PI * 0.9, rayon: 2.4 },
      bacs: { x: -5, z: 257, rotation: Math.PI, rayon: 1.1 },
      bornes: { x: 22, z: 252, rotation: Math.PI, rayon: 0.6 },
      usine: { x: 215, z: 95, rotation: -Math.PI / 2, rayon: 10 },
      centrale: { x: 190, z: -105, rotation: 0.4, rayon: 7 },
    },
    plage: { angleMin: 1.15, angleMax: 2.0, dMin: 245, dMax: 290 },
    toursMachines: { aspirateur: 282, cribleuse: 272, camion: 205, robot: 235, bateau_collecteur: 350, drone: 140 },
    reposSansLocal: { x: 0, z: 252 },
    decor(poser, poserEnSerie) {
      // Points au hasard dans un biome donné (zone logique), à distance du départ.
      const tirer = (zone, nombre, graine, filtre = () => true) => {
        const r = [];
        for (let i = 0; r.length < nombre && i < nombre * 40; i++) {
          const a = hasard(graine + i * 2) * Math.PI * 2, d = 20 + hasard(graine + i * 2 + 1) * 330;
          const x = Math.cos(a) * d, z = Math.sin(a) * d;
          if (zoneA(x, z) !== zone || !filtre(x, z) || Math.hypot(x, z - 262) < 14) continue;
          r.push({ x, z, rotation: hasard(graine + i * 3) * 6.28, echelle: 0.75 + hasard(graine + i * 5) * 0.6 });
        }
        return r;
      };
      poserEnSerie('decor_palmier', tirer('plage_tropicale', 150, 1000).map((p) => ({ ...p, rayon: 0.35 })));
      poserEnSerie('decor_paletuvier', tirer('mangrove', 160, 2000).map((p) => ({ ...p, rayon: 0.6 })));
      poserEnSerie('decor_arbre_tropical', tirer('foret', 320, 3000).map((p) => ({ ...p, rayon: 0.5 })));
      poserEnSerie('decor_rocher', tirer('falaises', 150, 4000).map((p) => ({ ...p, echelle: 0.6 + p.echelle, rayon: 1 })));
      poserEnSerie('decor_oyat', tirer('dunes', 280, 5000));
      poserEnSerie('decor_conteneur', tirer('port', 70, 6000).map((p) => ({ ...p, rotation: Math.round(p.rotation / 1.57) * 1.57, echelle: 1, rayon: 2.6 })));
      poserEnSerie('decor_immeuble', tirer('port', 26, 7000, (x, z) => Math.hypot(x, z) < 250).map((p) => ({ ...p, echelle: 0.8 + p.echelle * 0.4, rayon: 5 })));
      poserEnSerie('decor_cabane', tirer('foret', 14, 8000, (x, z) => Math.hypot(x, z) < 120).map((p) => ({ ...p, echelle: 1, rayon: 2 })));
      // Falaises de calcaire le long de la côte nord, grues et phare au port.
      for (let i = 0; i < 16; i++) {
        const a = -1.8 + (i / 15) * 0.9, d = 300;
        poser('decor_falaise', Math.cos(a) * d, Math.sin(a) * d, -a + Math.PI / 2, 0.9 + hasard(i) * 0.3, 0);
      }
      for (let i = 0; i < 4; i++) {
        const a = 0.1 + i * 0.2;
        poser('decor_grue', Math.cos(a) * 285, Math.sin(a) * 285, -a, 1, 3);
      }
      poser('shop_port', 250, 40, -Math.PI / 2, 1, 4);
      poser('decor_phare', 300, -20, 0, 1, 2.5);
    },
  },
  // ---- Îles secrètes : petites, sans déchets, un kiosque d'objets légendaires ----
  tortues: {
    depart: { x: 0, z: 20, lacet: Math.PI },
    quai: { x: -4, z: 27 },
    shop: { modele: 'shop_mini_ile', x: 6, z: 14, rotation: Math.PI * 1.1, rayon: 2.0 },
    emplacements: {},
    plage: { angleMin: Math.PI * 0.15, angleMax: Math.PI * 0.85, dMin: 18, dMax: 25 },
    toursMachines: {},
    reposSansLocal: { x: 0, z: 14 },
    decor(poser, poserEnSerie) {
      const palmiers = [], tortues = [];
      for (let i = 0; palmiers.length < 14 && i < 300; i++) {
        const a = hasard(i + 50) * Math.PI * 2, d = 4 + hasard(i + 60) * 14;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (Math.hypot(x - 6, z - 14) < 5 || Math.hypot(x, z - 20) < 4) continue;
        palmiers.push({ x, z, rotation: hasard(i) * 6.28, echelle: 0.7 + hasard(i + 1) * 0.5, rayon: 0.35 });
      }
      for (let i = 0; tortues.length < 6 && i < 200; i++) { // tortues qui se reposent sur le sable
        const a = Math.PI * (0.1 + hasard(i + 700) * 1.8), d = 22 + hasard(i + 710) * 4;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (!estMarchable(x, z) || Math.hypot(x + 4, z - 27) < 5) continue;
        tortues.push({ x, z, rotation: hasard(i + 3) * 6.28, echelle: 0.8 + hasard(i + 4) * 0.5, rayon: 0.5 });
      }
      poserEnSerie('decor_palmier', palmiers);
      poserEnSerie('decor_tortue', tortues);
      poser('decor_rocher', -16, -14, 1, 1.2, 1.2);
      poser('decor_rocher', 18, -10, 2, 0.8, 0.8);
      poser('decor_cabane', -9, 4, 0.6, 0.9, 2.0); // la cabane de l'ermite
    },
  },
  corail: {
    depart: { x: 0, z: 17, lacet: Math.PI },
    quai: { x: -4, z: 23 },
    shop: { modele: 'shop_oceanique', x: 6, z: 11, rotation: Math.PI * 1.1, rayon: 2.0 },
    emplacements: {},
    plage: { angleMin: Math.PI * 0.15, angleMax: Math.PI * 0.85, dMin: 14, dMax: 21 },
    toursMachines: {},
    reposSansLocal: { x: 0, z: 11 },
    decor(poser, poserEnSerie) {
      const palmiers = [];
      for (let i = 0; palmiers.length < 8 && i < 300; i++) {
        const a = hasard(i + 150) * Math.PI * 2, d = 3 + hasard(i + 160) * 12;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (Math.hypot(x - 6, z - 11) < 5 || Math.hypot(x, z - 17) < 4) continue;
        palmiers.push({ x, z, rotation: hasard(i) * 6.28, echelle: 0.6 + hasard(i + 1) * 0.5, rayon: 0.35 });
      }
      poserEnSerie('decor_palmier', palmiers);
      poser('decor_parasol', -6, 12, 0, 1, 0.4);
      poser('decor_transat', -7.5, 13.5, 0.4, 1, 0.6);
    },
  },
  phare: {
    depart: { x: 0, z: 26, lacet: Math.PI },
    quai: { x: -3, z: 32 },
    shop: { modele: 'shop_mini_ile', x: 7, z: 21, rotation: Math.PI * 1.1, rayon: 2.0 },
    emplacements: {},
    plage: { angleMin: Math.PI * 0.3, angleMax: Math.PI * 0.7, dMin: 22, dMax: 28 },
    toursMachines: {},
    reposSansLocal: { x: 0, z: 20 },
    decor(poser, poserEnSerie) {
      const rochers = [];
      for (let i = 0; rochers.length < 18 && i < 400; i++) {
        const a = -Math.PI * (0.05 + hasard(i + 250) * 0.9), d = 18 + hasard(i + 260) * 14;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (!estMarchable(x, z)) continue;
        rochers.push({ x, z, rotation: hasard(i) * 6.28, echelle: 0.6 + hasard(i + 1) * 1.1, rayon: 0.8 });
      }
      poserEnSerie('decor_rocher', rochers);
      poser('decor_phare', 0, -6, 0, 1, 2.5); // le phare oublié, en haut du rocher
      poser('decor_cabane', -8, 2, 0.3, 0.9, 2.0); // maison du gardien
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

  /** Pose beaucoup d'exemplaires d'un même modèle en une seule fois (instanciation : rapide). */
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  function poserEnSerie(id, liste) {
    if (!liste.length) return;
    const { geometrie, materiau } = geometrieInstanciable(id);
    const im = new THREE.InstancedMesh(geometrie, materiau, liste.length);
    im.name = `serie_${id}`;
    im.castShadow = true;
    im.receiveShadow = true;
    liste.forEach((p, i) => {
      e.set(0, p.rotation ?? 0, 0);
      q.setFromEuler(e);
      sc.setScalar(p.echelle ?? 1);
      pos.set(p.x, hauteur(p.x, p.z), p.z);
      im.setMatrixAt(i, m4.compose(pos, q, sc));
      if (p.rayon) obstacles.push({ x: p.x, z: p.z, rayon: p.rayon * (p.echelle ?? 1) });
    });
    im.computeBoundingSphere();
    groupe.add(im);
  }

  conf.decor(poser, poserEnSerie);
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
    /** Emplacement nommé déjà occupé ? */
    aPose: (nom) => dejaPoses.has(nom),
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
