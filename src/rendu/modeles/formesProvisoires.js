// Formes PROVISOIRES des modèles 3D, en attendant les modèles Blender.
// Une forme par identifiant de assets/models/MANIFEST.json, à la taille réelle
// indiquée par le manifeste (vérifié par tests/modeles.test.js).
// Seul le chargeur (chargeur.js) appelle creerModele : le reste du jeu demande
// un modèle par son identifiant et ne dépend jamais de sa forme.
// Convention : mètres, Y vers le haut, avant vers -Z, origine au sol centrée
// (sauf indication du manifeste).

import * as THREE from 'three';
import { PALETTE as P } from '../theme.js';

// ---------------------------------------------------------------- briques
const cacheMateriaux = new Map();
function mat(couleur) {
  if (!cacheMateriaux.has(couleur)) {
    cacheMateriaux.set(couleur, new THREE.MeshLambertMaterial({ color: couleur, flatShading: true }));
  }
  return cacheMateriaux.get(couleur);
}

function maillage(geo, couleur) {
  const m = new THREE.Mesh(geo, mat(couleur));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Boîte de taille (l, h, p), posée avec sa base à `y`, centrée en (x, z). */
function boite(l, h, p, c, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(l, h, p);
  g.translate(x, y + h / 2, z);
  return maillage(g, c);
}

/** Cylindre vertical (rayons haut/bas), base à `y`. */
function cyl(rh, rb, h, c, x = 0, y = 0, z = 0, seg = 8) {
  const g = new THREE.CylinderGeometry(rh, rb, h, seg);
  g.translate(x, y + h / 2, z);
  return maillage(g, c);
}

/** Cylindre couché le long d'un axe ('x' ou 'z'), centré en (x, y, z). */
function tube(r, long, c, axe, x = 0, y = 0, z = 0, seg = 8) {
  const g = new THREE.CylinderGeometry(r, r, long, seg);
  if (axe === 'x') g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  return maillage(g, c);
}

/** Cône (toits, parasols). À 4 pans, il est tourné pour que sa base carrée soit alignée sur X/Z. */
function cone(r, h, c, x = 0, y = 0, z = 0, seg = 6) {
  const g = new THREE.ConeGeometry(r, h, seg);
  if (seg === 4) g.rotateY(Math.PI / 4);
  g.translate(x, y + h / 2, z);
  return maillage(g, c);
}

function boule(r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const g = new THREE.IcosahedronGeometry(r, 0);
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return maillage(g, c);
}

function groupe(...enfants) {
  const g = new THREE.Group();
  for (const e of enfants) g.add(e);
  return g;
}

/** Coque de bateau : boîte dont l'avant (vers -Z) se rétrécit en pointe. */
function coque(l, h, p, c, y = 0) {
  const g = new THREE.BoxGeometry(l, h, p, 1, 1, 4);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i), yy = pos.getY(i);
    const avant = Math.max(0, (-z / (p / 2) - 0.35) / 0.65); // 0 au milieu, 1 à la proue
    pos.setX(i, pos.getX(i) * (1 - 0.85 * avant) * (yy < 0 ? 0.7 : 1)); // fond plus étroit
  }
  g.computeVertexNormals();
  g.translate(0, y + h / 2, 0);
  return maillage(g, c);
}

/** Roues : 4 cylindres couchés le long de X. */
function roues(r, larg, l, c, y = r, empattement = l * 0.6) {
  return [-1, 1].flatMap((sx) => [-1, 1].map((sz) => tube(r, 0.2, c, 'x', sx * (larg / 2), y, sz * empattement / 2, 10)));
}

// ---------------------------------------------------------------- fabriques
const FABRIQUES = {
  // ---- Bateau du joueur (origine : ligne de flottaison) ----
  bateau_1: () => groupe(
    coque(1.5, 0.7, 4.0, P.bleuVif, -0.3),
    boite(1.3, 0.08, 0.35, P.bois, 0, 0.3, 0.2),
    boite(1.2, 0.08, 3.2, P.blancCasse, 0, 0.32, 0.2),
    tube(0.03, 1.4, P.bois, 'x', 0, 0.62, 0.2, 5),
  ),
  bateau_2: () => groupe(
    coque(2.0, 0.9, 5.5, P.blancCasse, -0.4),
    boite(2.0, 0.15, 5.0, P.orange, 0, 0.35, 0.25),
    boite(1.6, 0.6, 0.08, P.sombre, 0, 0.5, -0.6),
    boite(0.4, 0.7, 0.5, P.sombre, 0, -0.1, 2.7),
  ),
  bateau_3: () => groupe(
    coque(3.5, 1.5, 10.0, P.dechetFilet, -0.7),
    boite(2.4, 1.8, 2.6, P.blancCasse, 0, 0.8, -0.5),
    cyl(0.08, 0.08, 3.6, P.sombre, 0, 0.8, -1.5, 6),
    boite(0.3, 2.0, 0.3, P.rouge, 0, 0.8, 4.0),
    boite(0.2, 0.2, 2.2, P.rouge, 0, 2.6, 3.0),
  ),
  bateau_4: () => groupe(
    coque(1.6, 1.2, 12.0, P.blancCasse, -0.6), // coque gauche (décalée ci-dessous)
    coque(1.6, 1.2, 12.0, P.blancCasse, -0.6),
    boite(6.0, 0.25, 8.0, P.blancCasse, 0, 0.6, 0.8),
    boite(4.4, 0.08, 3.0, P.bleuVif, 0, 0.88, 2.5),
    cyl(0.1, 0.1, 7.5, P.sombre, 0, 0.85, -1.0, 6),
    cone(2.4, 6.6, P.blancCasse, 0, 1.6, -0.8, 3),
  ),

  // ---- Outils (origine : point de prise) ----
  outil_mains: () => groupe(
    boule(0.07, P.gantVert, -0.14, 0.05, 0, 1.2, 0.6, 1.6),
    boule(0.07, P.gantVert, 0.14, 0.05, 0, 1.2, 0.6, 1.6),
    tube(0.035, 0.12, P.peau, 'z', -0.14, 0.05, 0.12, 6),
    tube(0.035, 0.12, P.peau, 'z', 0.14, 0.05, 0.12, 6),
  ),
  outil_pince: () => groupe(
    tube(0.018, 0.75, P.metal, 'z', 0, 0.05, -0.32, 6),
    boite(0.04, 0.1, 0.14, P.jaune, 0, 0, 0.07),
    boite(0.07, 0.03, 0.08, P.sombre, 0, 0.035, -0.74),
  ),
  outil_gants: () => groupe(
    boule(0.08, P.orange, -0.08, 0.04, 0, 1, 0.5, 1.5),
    boule(0.08, P.orange, 0.08, 0.04, 0, 1, 0.5, 1.5),
    boite(0.1, 0.02, 0.06, P.beton, -0.08, 0.06, -0.02),
  ),
  outil_rateau: () => groupe(
    tube(0.02, 1.45, P.bois, 'z', 0, 0.06, -0.6, 6),
    boite(0.6, 0.05, 0.06, P.bois, 0, 0.04, -1.32),
    ...[-0.25, -0.15, -0.05, 0.05, 0.15, 0.25].map((x) => boite(0.02, 0.1, 0.02, P.metal, x, 0, -1.38)),
  ),
  outil_sac: () => groupe(
    boite(0.45, 0.42, 0.25, P.bleuVif, 0, -0.55, 0),
    tube(0.012, 0.25, P.blancCasse, 'x', 0, -0.06, 0.06, 5),
    tube(0.012, 0.25, P.blancCasse, 'x', 0, -0.06, -0.06, 5),
  ),
  outil_filet: () => {
    const cerceau = new THREE.TorusGeometry(0.28, 0.02, 4, 12);
    cerceau.rotateX(Math.PI / 2);
    cerceau.translate(0, 0.05, -1.1);
    const poche = new THREE.ConeGeometry(0.26, 0.3, 8, 1, true);
    poche.rotateX(Math.PI);
    poche.translate(0, -0.1, -1.1);
    return groupe(tube(0.02, 0.85, P.bois, 'z', 0, 0.05, -0.4, 6), maillage(cerceau, P.metal), maillage(poche, P.dechetFilet));
  },

  outil_tamis: () => {
    const cadre = new THREE.TorusGeometry(0.33, 0.03, 4, 14);
    cadre.rotateX(Math.PI / 2);
    cadre.translate(0, 0.05, 0);
    return groupe(maillage(cadre, P.bois), cyl(0.31, 0.31, 0.01, P.metal, 0, 0.04, 0, 14),
      boite(0.12, 0.03, 0.03, P.bois, 0.39, 0.04, 0), boite(0.12, 0.03, 0.03, P.bois, -0.39, 0.04, 0));
  },
  outil_aspirateur_dos: () => groupe(
    boite(0.35, 0.3, 0.22, P.orange, 0, 0.02, 0.45),
    tube(0.04, 0.8, P.sombre, 'z', 0, 0.1, -0.05, 6),
    boite(0.3, 0.06, 0.12, P.metal, 0, 0.07, -0.5),
  ),
  outil_bottes: () => groupe(
    boite(0.13, 0.42, 0.13, P.dechetFilet, -0.09, 0.06, 0.04), boite(0.14, 0.07, 0.28, P.sombre, -0.09, 0, -0.01),
    boite(0.13, 0.42, 0.13, P.dechetFilet, 0.09, 0.06, 0.04), boite(0.14, 0.07, 0.28, P.sombre, 0.09, 0, -0.01),
  ),
  outil_baudrier: () => {
    const corde = new THREE.TorusGeometry(0.11, 0.025, 4, 10);
    corde.translate(0.12, 0.15, 0);
    return groupe(boite(0.34, 0.08, 0.22, P.rouge, 0, 0.1, 0), maillage(corde, P.blancCasse), boule(0.04, P.jaune, -0.12, 0.08, -0.1));
  },

  // ---- Outils ajoutés (îles 1 et 2) ----
  outil_pelle: () => groupe(
    tube(0.02, 0.9, P.bois, 'z', 0, 0.05, -0.45, 6),
    boite(0.24, 0.03, 0.3, P.metal, 0, 0.02, -1.05),
  ),
  outil_pique: () => groupe(
    tube(0.015, 1.0, P.bois, 'z', 0, 0.04, -0.5, 6),
    cone(0.02, 0.12, P.metal, 0, 0.04, -1.05),
  ),
  outil_seau: () => groupe(
    cyl(0.16, 0.12, 0.28, P.bleuVif, 0, 0.14, 0, 10),
    tube(0.008, 0.3, P.metal, 'x', 0, 0.3, 0, 4),
  ),
  outil_telescopique: () => groupe(
    tube(0.02, 0.7, P.metal, 'z', 0, 0.06, -0.35, 6),
    tube(0.014, 0.7, P.metal, 'z', 0, 0.06, -1.0, 6),
    boite(0.06, 0.05, 0.08, P.jaune, 0, 0.06, -1.38),
  ),
  outil_pince_double: () => groupe(
    tube(0.018, 0.95, P.bois, 'z', -0.07, 0.05, -0.5, 6),
    tube(0.018, 0.95, P.bois, 'z', 0.07, 0.05, -0.5, 6),
    boite(0.22, 0.05, 0.06, P.metal, 0, 0.05, -1.0),
  ),
  outil_brouette: () => groupe(
    boite(0.6, 0.3, 0.9, P.vert, 0, 0.45, 0),
    cyl(0.18, 0.18, 0.08, P.sombre, 0, 0.18, -0.55, 10),
    tube(0.02, 0.6, P.bois, 'z', -0.22, 0.45, 0.6, 5),
    tube(0.02, 0.6, P.bois, 'z', 0.22, 0.45, 0.6, 5),
  ),
  outil_crible: () => groupe(
    boite(0.7, 0.06, 0.5, P.bois, 0, 0.03, 0),
    boite(0.62, 0.01, 0.42, P.metal, 0, 0.04, 0),
  ),
  outil_pince_pro: () => groupe(
    tube(0.015, 1.1, P.orange, 'z', 0, 0.05, -0.55, 6),
    boite(0.07, 0.04, 0.1, P.metal, 0, 0.05, -1.12),
  ),
  outil_chariot: () => groupe(
    boite(0.7, 0.4, 1.0, P.bleuVif, 0, 0.5, 0),
    cyl(0.2, 0.2, 0.08, P.sombre, -0.38, 0.2, 0, 10),
    cyl(0.2, 0.2, 0.08, P.sombre, 0.38, 0.2, 0, 10),
    tube(0.02, 0.5, P.metal, 'x', 0, 0.85, 0.55, 5),
  ),
  outil_crochet: () => {
    const crochet = new THREE.TorusGeometry(0.06, 0.012, 4, 10, Math.PI);
    crochet.translate(0, 0.06, -0.9);
    return groupe(tube(0.016, 0.85, P.bois, 'z', 0, 0.06, -0.42, 6), maillage(crochet, P.metal));
  },
  outil_hotte: () => groupe(
    cyl(0.22, 0.16, 0.6, P.bois, 0, 0.3, 0, 10),
    boite(0.04, 0.4, 0.02, P.boisFonce, -0.1, 0.35, 0.2),
    boite(0.04, 0.4, 0.02, P.boisFonce, 0.1, 0.35, 0.2),
  ),
  outil_epuisette: () => {
    const cerceau = new THREE.TorusGeometry(0.2, 0.015, 4, 12);
    cerceau.rotateX(Math.PI / 2);
    cerceau.translate(0, 0.05, -1.3);
    const poche = new THREE.ConeGeometry(0.18, 0.25, 8, 1, true);
    poche.rotateX(Math.PI);
    poche.translate(0, -0.08, -1.3);
    return groupe(tube(0.016, 1.1, P.bois, 'z', 0, 0.05, -0.55, 6), maillage(cerceau, P.metal), maillage(poche, P.lagon));
  },

  // ---- Objets légendaires (îles secrètes) ----
  outil_filet_tortues: () => {
    const cerceau = new THREE.TorusGeometry(0.36, 0.025, 4, 14);
    cerceau.rotateX(Math.PI / 2);
    cerceau.translate(0, 0.05, -1.15);
    const poche = new THREE.ConeGeometry(0.34, 0.4, 8, 1, true);
    poche.rotateX(Math.PI);
    poche.translate(0, -0.15, -1.15);
    return groupe(tube(0.022, 0.85, P.boisFonce, 'z', 0, 0.05, -0.4, 6), maillage(cerceau, P.jaune), maillage(poche, P.vert));
  },
  outil_trident_corail: () => groupe(
    tube(0.022, 1.2, P.corail, 'z', 0, 0.05, -0.6, 6),
    boite(0.26, 0.04, 0.04, P.corail, 0, 0.05, -1.2),
    ...[-0.12, 0, 0.12].map((x) => cone(0.025, 0.18, P.corailFonce, x, 0.05, -1.3)),
  ),
  outil_gant_gardien: () => groupe(
    boite(0.14, 0.06, 0.2, P.metal, 0, 0.03, 0),
    ...[-0.05, -0.017, 0.017, 0.05].map((x) => boite(0.025, 0.03, 0.11, P.metal, x, 0.03, -0.15)),
    boite(0.16, 0.08, 0.1, P.jaune, 0, 0.04, 0.14),
  ),
  // ---- Décor des îles secrètes ----
  decor_tortue: () => groupe(
    boule(0.4, P.feuillageFonce, 0, 0.18, 0, 1, 0.45, 1.2),
    boule(0.13, P.vert, 0, 0.16, -0.55),
    ...[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.32], [0.3, 0.32]].map(([x, z]) => boite(0.14, 0.05, 0.18, P.vert, x, 0.04, z)),
  ),

  // ---- Automatisation ----
  benevole: () => groupe(
    boite(0.16, 0.8, 0.18, P.sombre, -0.1, 0),
    boite(0.16, 0.8, 0.18, P.sombre, 0.1, 0),
    boite(0.44, 0.6, 0.24, P.vert, 0, 0.8),
    boule(0.13, P.peau, 0, 1.55, 0),
    cyl(0.15, 0.15, 0.07, P.vert, 0, 1.62, 0, 8),
    boite(0.1, 0.03, 0.14, P.vert, 0, 1.63, -0.15),
  ),
  // ---- Multijoueur : les autres joueurs (pseudo et couleur ajoutés par le jeu) ----
  joueur: () => groupe(
    boite(0.17, 0.85, 0.19, P.bleuVif, -0.1, 0),
    boite(0.17, 0.85, 0.19, P.bleuVif, 0.1, 0),
    boite(0.46, 0.62, 0.26, P.blancCasse, 0, 0.85),
    boite(0.3, 0.4, 0.16, P.orange, 0, 0.95, 0.2),
    boule(0.14, P.peau, 0, 1.62, 0),
  ),
  local_repos: () => groupe(
    boite(3.0, 2.4, 3.0, P.sableDore, 0, 0, 0.4),
    boite(4.0, 0.15, 4.0, P.dechetFilet, 0, 2.6, 0),
    ...[[-1.85, -1.85], [1.85, -1.85]].map(([x, z]) => cyl(0.08, 0.08, 2.6, P.bois, x, 0, z, 5)),
    boite(1.6, 0.45, 0.4, P.blancCasse, 0, 0, -1.5),
  ),
  poubelle_tri: () => groupe(
    boite(0.55, 0.9, 0.55, P.jaune, -0.6, 0),
    boite(0.55, 0.9, 0.55, P.vert, 0, 0),
    boite(0.55, 0.9, 0.55, P.bleuVif, 0.6, 0),
    boite(1.8, 0.06, 0.6, P.bois, 0, 1.04),
    ...[-0.88, 0.88].map((x) => cyl(0.03, 0.03, 1.04, P.bois, x, 0, 0, 5)),
  ),
  aspirateur_plage: () => groupe(
    ...roues(0.22, 1.0, 1.0, P.sombre, 0.22, 0.9),
    cyl(0.4, 0.4, 0.5, P.orange, 0, 0.3, 0.1, 10),
    boite(1.1, 0.15, 0.3, P.metal, 0, 0.05, -0.65),
    tube(0.03, 0.6, P.metal, 'z', 0, 0.9, 0.5, 5),
  ),
  cribleuse: () => groupe(
    ...roues(0.4, 2.2, 3.2, P.sombre, 0.4, 2.2),
    boite(2.0, 0.3, 3.6, P.jaune, 0, 0.5),
    tube(0.6, 2.4, P.beton, 'z', 0, 1.2, 0.2, 10),
    boite(0.3, 0.3, 0.8, P.jaune, 0, 0.5, -2.0),
  ),
  camion: () => groupe(
    ...roues(0.5, 2.3, 6.0, P.sombre, 0.5, 4.5),
    boite(2.4, 1.6, 2.0, P.dechetFilet, 0, 0.8, -2.4),
    boite(2.2, 0.7, 0.1, P.sombre, 0, 1.6, -3.42),
    boite(2.5, 2.0, 4.6, P.blancCasse, 0, 1.0, 1.1),
    boite(2.5, 0.2, 4.6, P.dechetFilet, 0, 2.8, 1.1),
  ),
  bateau_collecteur: () => groupe(
    coque(3.0, 1.0, 8.0, P.orange, -0.5),
    boite(1.8, 1.6, 2.0, P.blancCasse, 0, 0.5, 1.8),
    boite(5.0, 0.15, 0.6, P.jaune, 0, 0.1, -3.2),
    boite(1.4, 0.15, 3.0, P.sombre, 0, 0.5, -1.4),
  ),
  drone: () => groupe(
    boite(0.3, 0.12, 0.3, P.blancCasse, 0, -0.06),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [
      boite(0.32, 0.03, 0.03, P.bleuVif, x * 0.16, 0, z * 0.16),
      cyl(0.13, 0.13, 0.02, P.sombre, x * 0.28, 0.04, z * 0.28, 8),
    ]),
    boite(0.06, 0.12, 0.06, P.sombre, 0, -0.18),
  ),
  robot: () => groupe(
    boite(0.25, 0.3, 1.2, P.sombre, -0.32, 0),
    boite(0.25, 0.3, 1.2, P.sombre, 0.32, 0),
    boite(0.6, 0.45, 0.8, P.metal, 0, 0.3),
    boite(0.7, 0.05, 0.9, P.bleuVif, 0, 0.9, 0.05),
    cyl(0.03, 0.03, 0.15, P.metal, 0, 0.75, 0.05, 5),
    boite(0.08, 0.08, 0.5, P.metal, 0, 0.5, -0.6),
  ),
  usine_recyclage: () => groupe(
    boite(12, 8, 14, P.blancCasse, -3.5, 0),
    boite(12, 0.4, 14, P.herbe, -3.5, 8),
    boite(8, 5, 10, P.metal, 6, 0, 1),
    boite(7, 0.3, 9, P.bleuVif, 6, 5.2, 1),
    cyl(0.8, 1.0, 12, P.beton, -8, 0, -5, 8),
    boite(6, 1, 1.2, P.sombre, 3, 2, -6.5),
  ),

  borne_recharge: () => {
    const panneau = new THREE.BoxGeometry(0.8, 0.05, 0.6);
    panneau.rotateX(-0.5);
    panneau.translate(0, 2.0, 0);
    return groupe(boite(0.35, 1.7, 0.35, P.blancCasse, 0, 0), maillage(panneau, P.bleuVif), boule(0.06, P.vert, 0, 1.4, -0.19));
  },
  centrale_solaire: () => {
    const g = groupe();
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        const p = new THREE.BoxGeometry(2.6, 0.06, 2.0);
        p.rotateX(-0.45);
        p.translate(-4.5 + i * 3, 1.7, -1.5 + j * 3);
        g.add(maillage(p, P.oceanProfond));
        g.add(cyl(0.05, 0.05, 1.5, P.metal, -4.5 + i * 3, 0, -1.5 + j * 3, 5));
      }
    }
    return g;
  },

  // ---- Shops ----
  shop_village: () => groupe(
    boite(2.6, 2.2, 2.6, P.sableDore, 0, 0),
    boite(2.6, 1.0, 0.5, P.bois, 0, 0, -1.55),
    cone(2.1, 1.0, P.toit, 0, 2.2, 0, 4),
    boite(1.6, 0.4, 0.06, P.blancCasse, 0, 2.3, -1.3),
  ),
  shop_touristique: () => groupe(
    boite(3.0, 2.4, 3.0, P.sableDore, 0, 0),
    cone(2.0, 1.1, P.herbeClaire, 0, 2.4, 0, 8),
    boite(1.2, 1.0, 0.4, P.orange, -0.8, 0, -1.8),
    boite(1.2, 1.0, 0.4, P.lagon, 0.8, 0, -1.8),
  ),
  shop_port: () => groupe(
    boite(6.0, 4.0, 4.4, P.bleuVif, 0, 0, 0.3),
    boite(6.0, 0.5, 4.4, P.metal, 0, 4.0, 0.3),
    boite(2.6, 3.0, 0.1, P.metal, 0, 0, -1.95),
    boite(0.8, 0.8, 0.8, P.bois, -2.4, 0, -2.1),
    boite(0.8, 0.8, 0.8, P.bois, 2.4, 0, -2.1),
  ),
  shop_falaises: () => groupe(
    ...[[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].map(([x, z]) => cyl(0.1, 0.1, 0.8, P.boisFonce, x, 0, z, 5)),
    boite(3.2, 1.8, 3.2, P.bois, 0, 0.8),
    cone(2.45, 0.9, P.beton, 0, 2.6, 0, 4),
    boite(1.4, 1.0, 0.05, P.dechetFilet, 0, 1.0, -1.65),
  ),
  shop_oceanique: () => groupe(
    boite(5.0, 0.5, 5.0, P.beton, 0, 0),
    boite(3.6, 2.4, 3.0, P.blancCasse, 0, 0.5),
    boite(3.6, 0.3, 0.4, P.orange, 0, 1.6, -1.6),
    cyl(0.05, 0.05, 1.1, P.sombre, 1.2, 2.9, 0.8, 5),
  ),
  shop_mini_ile: () => groupe(
    cone(1.25, 2.6, P.violet, 0, 0, 0, 8),
    boite(0.6, 0.4, 0.4, P.bois, 0.7, 0, -0.9),
    boule(0.12, P.jaune, 0, 2.65, 0),
  ),

  // ---- Exploration ----
  radar: () => groupe(
    boite(0.7, 0.3, 0.7, P.beton, 0, 0),
    cyl(0.06, 0.06, 2.3, P.metal, 0, 0.3, 0, 6),
    boite(1.0, 0.25, 0.12, P.metal, 0, 2.6),
    boule(0.06, P.rouge, 0, 2.95, 0),
  ),
  coffre: () => groupe(
    boite(0.8, 0.4, 0.5, P.bois, 0, 0),
    tube(0.25, 0.8, P.bois, 'x', 0, 0.4, 0, 6),
    boite(0.82, 0.06, 0.52, P.jaune, 0, 0.36),
    boite(0.1, 0.12, 0.04, P.jaune, 0, 0.3, -0.27),
  ),
  bouee: () => groupe(
    cyl(0.3, 0.3, 0.5, P.rouge, 0, -0.2, 0, 8),
    cyl(0.22, 0.28, 0.35, P.blancCasse, 0, 0.3, 0, 8),
    cyl(0.04, 0.04, 0.3, P.sombre, 0, 0.65, 0, 5),
  ),

  // ---- Déchets (un seul maillage chacun : ils sont instanciés) ----
  dechet_bouteille: () => tube(0.038, 0.26, P.dechetBouteille, 'x', 0, 0.04, 0, 6),
  dechet_sac: () => {
    const geo = new THREE.IcosahedronGeometry(0.15, 0);
    geo.scale(1.2, 0.33, 0.85);
    geo.translate(0, 0.05, 0);
    return maillage(geo, P.dechetSac);
  },
  dechet_canette: () => tube(0.033, 0.12, P.dechetCanette, 'x', 0, 0.033, 0, 7),
  dechet_filet: () => {
    const geo = new THREE.BoxGeometry(0.45, 0.05, 0.32, 2, 1, 2);
    geo.translate(0, 0.025, 0);
    return maillage(geo, P.dechetFilet);
  },
  dechet_bouchon: () => cyl(0.025, 0.025, 0.02, P.dechetBouchon, 0, 0, 0, 6),

  // ---- Décor ----
  decor_palmier: () => {
    const tronc = new THREE.CylinderGeometry(0.12, 0.2, 5, 6, 3);
    tronc.translate(0, 2.5, 0);
    const pos = tronc.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) + (pos.getY(i) / 5) ** 2 * 0.6);
    const g = groupe(maillage(tronc, P.tronc));
    for (let i = 0; i < 6; i++) {
      const feuille = new THREE.ConeGeometry(0.35, 2.4, 4);
      feuille.rotateX(Math.PI / 2);
      feuille.translate(0, 0, 1.1);
      const f = maillage(feuille, i % 2 ? P.feuillage : P.feuillageFonce);
      f.position.set(0.6, 5, 0);
      f.rotation.set(0.35, (i / 6) * Math.PI * 2, 0, 'YXZ');
      g.add(f);
    }
    return g;
  },
  decor_rocher: () => {
    const geo = new THREE.DodecahedronGeometry(1, 0);
    geo.scale(1.2, 0.75, 1);
    geo.translate(0, 0.35, 0);
    return groupe(maillage(geo, P.roche));
  },
  decor_cabane: () => groupe(
    boite(3, 2.2, 2.6, P.mur, 0, 0),
    cone(2.5, 1.5, P.toit, 0, 2.2, 0, 4),
    boite(0.8, 1.5, 0.05, P.porte, 0, 0, -1.32),
  ),
  decor_quai: () => {
    const g = groupe(boite(2, 0.15, 10, P.bois, 0, 0.72, -5));
    for (const z of [-1, -4, -7, -9.6]) {
      for (const x of [-0.85, 0.85]) g.add(cyl(0.1, 0.1, 3, P.boisFonce, x, -2.1, z, 5));
    }
    return g;
  },
  decor_falaise: () => groupe(
    boite(20, 6, 8, P.calcaire, 0, 0),
    boite(18, 5, 7, P.rocheClaire, 0.5, 6, 0.3),
    boite(16, 3.6, 6, P.calcaire, -0.5, 11, 0.6),
    boite(16, 0.4, 6, P.herbe, -0.5, 14.6, 0.6),
  ),
  decor_parasol: () => groupe(
    cyl(0.03, 0.03, 2.2, P.bois, 0, 0, 0, 5),
    cone(1.1, 0.45, P.orange, 0, 1.95, 0, 8),
  ),
  decor_transat: () => groupe(
    boite(0.7, 0.08, 1.2, P.bleuVif, 0, 0.3, 0.3),
    boite(0.7, 0.08, 0.7, P.bleuVif, 0, 0.45, -0.55),
    ...[[-0.3, 0.8], [0.3, 0.8], [-0.3, -0.25], [0.3, -0.25]].map(([x, z]) => boite(0.05, 0.3, 0.05, P.bois, x, 0, z)),
    boite(0.7, 0.05, 0.05, P.bois, 0, 0.75, -0.85),
  ),
  decor_grue: () => groupe(
    ...[[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].map(([x, z]) => boite(0.4, 12, 0.4, P.jaune, x, 0, z)),
    boite(4, 2, 4, P.sombre, 0, 12),
    boite(1, 1, 10, P.jaune, 0, 14, -2.5),
    boite(0.6, 4, 0.6, P.jaune, 0, 14, 0),
  ),
  decor_conteneur: () => groupe(boite(2.4, 2.6, 6.0, P.toit, 0, 0)),
  decor_phare: () => groupe(
    cyl(1.4, 2.0, 4, P.blancCasse, 0, 0),
    cyl(1.15, 1.4, 4, P.rouge, 0, 4),
    cyl(0.95, 1.15, 3, P.blancCasse, 0, 8),
    cyl(0.8, 0.8, 1.4, P.jaune, 0, 11),
    cone(1.0, 1.6, P.rouge, 0, 12.4, 0, 8),
  ),
  decor_immeuble: () => groupe(
    boite(8, 9.4, 8, P.mur, 0, 0),
    boite(8.2, 0.6, 8.2, P.toit, 0, 9.4),
    ...[2, 5, 8].flatMap((y) => [-2.5, 0, 2.5].map((x) => boite(1.2, 1.4, 0.08, P.bleuVif, x, y - 0.8, -4.02))),
  ),
  decor_paletuvier: () => {
    const g = groupe();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const r = new THREE.CylinderGeometry(0.06, 0.08, 2.2, 4);
      r.rotateZ(0.5);
      r.translate(Math.cos(a) * 0.9, 0.9, 0);
      const racine = maillage(r, P.boisFonce);
      racine.rotation.y = a;
      g.add(racine);
    }
    g.add(cyl(0.18, 0.22, 2.2, P.boisFonce, 0, 1.6), boule(1.7, P.feuillageFonce, 0, 4.0, 0, 1.15, 0.6, 1.15));
    return g;
  },
  decor_oyat: () => {
    const g = groupe();
    for (let i = 0; i < 6; i++) {
      const brin = new THREE.ConeGeometry(0.12, 0.9, 3);
      brin.translate(0, 0.45, 0);
      const b = maillage(brin, i % 2 ? P.herbeClaire : P.sableDore);
      b.position.set(Math.cos(i * 1.1) * 0.4, 0, Math.sin(i * 1.1) * 0.4);
      b.rotation.set(Math.sin(i) * 0.3, 0, Math.cos(i) * 0.3);
      g.add(b);
    }
    return g;
  },
  decor_arbre_tropical: () => groupe(
    cyl(0.25, 0.35, 3.2, P.boisFonce, 0, 0),
    boule(2.0, P.feuillageFonce, 0, 4.2, 0, 1, 0.8, 1),
    boule(1.2, P.herbeFoncee, 0.7, 5.0, 0.4),
  ),

  // ---- Mini-îles (origine : niveau de la mer) ----
  mini_ile_banc: () => groupe(
    boule(1, P.sable, 0, -0.6, 0, 10, 1.2, 7),
    cyl(0.12, 0.18, 2.5, P.tronc, 2, 0.4, 0, 6),
    cone(1.2, 0.5, P.feuillage, 2, 2.9, 0, 6),
  ),
  mini_ile_atoll: () => {
    const g = groupe(cyl(15, 15, 0.6, P.sable, 0, -0.5, 0, 16));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      g.add(boule(2.2, P.roche, Math.cos(a) * 12.5, 0.8, Math.sin(a) * 12.5, 1.2, 1, 1));
    }
    g.add(cyl(8, 8, 0.1, P.lagon, 0, 0.12, 0, 16));
    return g;
  },
  mini_ile_epave: () => {
    const c = coque(5, 4, 12, P.boisFonce, -1.5);
    c.rotation.set(0.15, 0.4, 0.35);
    return groupe(boule(1, P.roche, 0, -0.5, 0, 6, 1.5, 3), c, cyl(0.15, 0.15, 4, P.boisFonce, 0.5, 1.5, 0, 5));
  },
};

// Le catamaran : décale les deux coques de part et d'autre.
const fabriqueCatamaran = FABRIQUES.bateau_4;
FABRIQUES.bateau_4 = () => {
  const g = fabriqueCatamaran();
  g.children[0].position.x = -2.2;
  g.children[1].position.x = 2.2;
  return g;
};

export const IDS_PROVISOIRES = Object.keys(FABRIQUES);

/** Crée la forme provisoire d'un modèle. Identifiant inconnu → cube magenta (bien visible). */
export function creerModele(id) {
  const fabrique = FABRIQUES[id];
  const objet = fabrique ? fabrique() : boite(0.5, 0.5, 0.5, P.inconnu);
  objet.name = id;
  objet.userData.provisoire = true;
  objet.userData.inconnu = !fabrique;
  return objet;
}
