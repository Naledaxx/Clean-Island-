// Terrain de l'île active : hauteur, zones et maillage low poly. Partagé par le
// joueur (collisions), les déchets (placement), le décor et la mer.
// Les formes de chaque île sont dans formes.js.

import * as THREE from 'three';
import { FORMES } from './formes.js';

// Forme active : celle de l'île où se trouve le joueur (ou la pleine mer en traversée).
let forme = FORMES.village;
let idForme = 'village';

/** Change l'île dessinée. À appeler avant de recréer terrain, décor et déchets. */
export function activerForme(id) {
  forme = FORMES[id] ?? FORMES.village;
  idForme = FORMES[id] ? id : 'village';
  grille.segments = 0; // la grille sera recalculée par creerTerrain
}

export function formeActive() {
  return idForme;
}

/** Distance maximale du rivage pour l'île active (recherche de la côte, écume). */
export function rayonMaxActif() {
  return forme.rayonMax ?? 140;
}

/** Hauteur du sol en (x, z). Le niveau de la mer est y = 0. */
export function hauteur(x, z) {
  return forme.hauteur(x, z);
}

/** Zone logique sous la position (identifiant des données de l'île) ou null (mer). */
export function zoneA(x, z) {
  return forme.zone(x, z, forme.hauteur(x, z));
}

/** À quoi ressemble une zone (sable, dune, rochers) : densité et types de déchets affichés. */
export function typeVisuelZone(zone) {
  return forme.typeVisuel[zone] ?? 'sable';
}

export function estMarchable(x, z) {
  return hauteur(x, z) > 0.15;
}

/** Couleur d'une facette selon la forme active. */
function couleurSol(cible, x, z, y) {
  return forme.couleur(cible, x, z, y, zoneA(x, z));
}

// Grille du maillage affiché (renseignée par creerTerrain) : permet de poser
// les objets exactement sur les triangles visibles, pas sur la courbe idéale.
const grille = { segments: 0, taille: 0 };

/** Hauteur du sol telle que DESSINÉE (interpolation sur les triangles du maillage). */
export function hauteurAffichee(x, z) {
  const { segments, taille } = grille;
  if (!segments) return hauteur(x, z);
  const pas = taille / segments;
  const demi = taille / 2;
  const fx = (x + demi) / pas, fz = (z + demi) / pas;
  const ix = Math.floor(fx), iz = Math.floor(fz);
  if (ix < 0 || iz < 0 || ix >= segments || iz >= segments) return hauteur(x, z);
  const u = fx - ix, v = fz - iz;
  const x0 = ix * pas - demi, z0 = iz * pas - demi;
  const ha = hauteur(x0, z0); // (ix, iz)
  const hb = hauteur(x0, z0 + pas); // (ix, iz+1)
  const hc = hauteur(x0 + pas, z0 + pas); // (ix+1, iz+1)
  const hd = hauteur(x0 + pas, z0); // (ix+1, iz)
  // PlaneGeometry coupe chaque case par la diagonale b–d.
  if (u + v <= 1) return ha + (hd - ha) * u + (hb - ha) * v;
  return hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
}

export function creerTerrain(qualite = 'moyenne') {
  // Même finesse (taille des facettes) sur toutes les îles, avec un plafond pour la grande île.
  const taille = forme.taille ?? 180;
  const base = { basse: 70, moyenne: 110, haute: 150 }[qualite] ?? 110;
  const plafond = { basse: 150, moyenne: 230, haute: 300 }[qualite] ?? 230;
  const segments = Math.min(plafond, Math.round((base * taille) / 180));
  grille.segments = segments;
  grille.taille = taille;
  let geo = new THREE.PlaneGeometry(taille, taille, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, hauteur(pos.getX(i), pos.getZ(i)));
  }
  geo = geo.toNonIndexed(); // faces indépendantes : rendu facetté low poly
  const p = geo.attributes.position;
  const couleurs = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    couleurSol(c, cx, cz, cy);
    const v = 0.95 + ((i * 7919) % 100) / 1000; // légère variation par facette
    for (let k = 0; k < 3; k++) {
      couleurs[(i + k) * 3] = c.r * v;
      couleurs[(i + k) * 3 + 1] = c.g * v;
      couleurs[(i + k) * 3 + 2] = c.b * v;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    geo,
    new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  );
  terrain.receiveShadow = true;
  terrain.name = 'terrain';
  return terrain;
}
