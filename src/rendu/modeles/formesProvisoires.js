// Formes PROVISOIRES des modèles 3D, en attendant les modèles Blender.
// Une entrée par identifiant de modèle. Le reste du jeu ne doit jamais
// dépendre de ces formes : il demande un modèle par son identifiant.
// Convention : mètres, Y vers le haut, avant vers -Z, origine au sol centrée.

import * as THREE from 'three';
import { PALETTE } from '../theme.js';

const cacheMateriaux = new Map();
function mat(couleur) {
  if (!cacheMateriaux.has(couleur)) {
    cacheMateriaux.set(couleur, new THREE.MeshLambertMaterial({ color: couleur, flatShading: true }));
  }
  return cacheMateriaux.get(couleur);
}

function maillage(geo, couleur, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat(couleur));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function groupe(nom, ...enfants) {
  const g = new THREE.Group();
  g.name = nom;
  for (const e of enfants) g.add(e);
  return g;
}

const FABRIQUES = {
  // ---- Déchets (un seul maillage chacun : ils sont instanciés) ----
  dechet_bouteille: () => {
    const geo = new THREE.CylinderGeometry(0.035, 0.04, 0.26, 6);
    geo.rotateZ(Math.PI / 2);
    geo.translate(0, 0.04, 0);
    return maillage(geo, PALETTE.dechetBouteille);
  },
  dechet_sac: () => {
    const geo = new THREE.IcosahedronGeometry(0.14, 0);
    geo.scale(1.2, 0.35, 0.9);
    geo.translate(0, 0.04, 0);
    return maillage(geo, PALETTE.dechetSac);
  },
  dechet_canette: () => {
    const geo = new THREE.CylinderGeometry(0.033, 0.033, 0.12, 7);
    geo.rotateZ(Math.PI / 2);
    geo.translate(0, 0.033, 0);
    return maillage(geo, PALETTE.dechetCanette);
  },
  dechet_filet: () => {
    const geo = new THREE.BoxGeometry(0.45, 0.05, 0.32, 2, 1, 2);
    geo.translate(0, 0.025, 0);
    return maillage(geo, PALETTE.dechetFilet);
  },
  dechet_bouchon: () => {
    const geo = new THREE.CylinderGeometry(0.025, 0.025, 0.02, 6);
    geo.translate(0, 0.01, 0);
    return maillage(geo, PALETTE.dechetBouchon);
  },

  // ---- Décor de l'île du village ----
  decor_palmier: () => {
    const tronc = new THREE.CylinderGeometry(0.12, 0.2, 5, 6, 3);
    tronc.translate(0, 2.5, 0);
    const pos = tronc.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) + (pos.getY(i) / 5) ** 2 * 0.6);
    const g = groupe('decor_palmier', maillage(tronc, PALETTE.tronc));
    for (let i = 0; i < 6; i++) {
      const feuille = new THREE.ConeGeometry(0.35, 2.4, 4);
      feuille.rotateX(Math.PI / 2);
      feuille.translate(0, 0, 1.1);
      const f = maillage(feuille, i % 2 ? PALETTE.feuillage : PALETTE.feuillageFonce, 0.6, 5, 0);
      f.rotation.set(0.35, (i / 6) * Math.PI * 2, 0, 'YXZ');
      g.add(f);
    }
    return g;
  },
  decor_rocher: () => {
    const geo = new THREE.DodecahedronGeometry(1, 0);
    geo.scale(1.2, 0.75, 1);
    geo.translate(0, 0.35, 0);
    return groupe('decor_rocher', maillage(geo, PALETTE.roche));
  },
  decor_cabane: () => {
    const murs = new THREE.BoxGeometry(3, 2.2, 2.6);
    murs.translate(0, 1.1, 0);
    const toit = new THREE.ConeGeometry(2.5, 1.5, 4);
    toit.rotateY(Math.PI / 4);
    toit.translate(0, 2.95, 0);
    const porte = new THREE.BoxGeometry(0.8, 1.5, 0.05);
    porte.translate(0, 0.75, -1.32);
    return groupe('decor_cabane', maillage(murs, PALETTE.mur), maillage(toit, PALETTE.toit), maillage(porte, PALETTE.porte));
  },
  decor_quai: () => {
    const g = groupe('decor_quai');
    const planches = new THREE.BoxGeometry(2, 0.15, 10);
    planches.translate(0, 0.8, -5);
    g.add(maillage(planches, PALETTE.bois));
    for (const z of [-1, -4, -7, -9.6]) {
      for (const x of [-0.85, 0.85]) {
        const p = new THREE.CylinderGeometry(0.1, 0.1, 3, 5);
        p.translate(x, -0.6, z);
        g.add(maillage(p, PALETTE.boisFonce));
      }
    }
    return g;
  },
};

export const IDS_PROVISOIRES = Object.keys(FABRIQUES);

/** Crée la forme provisoire d'un modèle. Identifiant inconnu → cube magenta. */
export function creerModele(id) {
  const fabrique = FABRIQUES[id];
  if (fabrique) {
    const objet = fabrique();
    objet.name = id;
    return objet;
  }
  const geo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  geo.translate(0, 0.25, 0);
  const m = maillage(geo, '#ff00ff');
  m.name = id;
  return m;
}
