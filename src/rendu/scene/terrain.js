// Forme de l'île du village : fonction de hauteur, zones (sable, dunes,
// rochers) et maillage low poly. Partagé par le joueur (collisions),
// les déchets (placement) et le décor.

import * as THREE from 'three';
import { PALETTE } from '../theme.js';

const RAYON = 58;

function rayonA(angle) {
  return RAYON + 7 * Math.sin(3 * angle) + 4 * Math.sin(5 * angle + 1.3);
}

function lisse(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function infos(x, z) {
  const d = Math.hypot(x, z);
  const angle = Math.atan2(z, x);
  return { d, angle, t: d / rayonA(angle) };
}

/** Le secteur des rochers est à l'est (angle proche de 0). */
function dansSecteurRochers(angle) {
  return angle > -0.7 && angle < 0.5;
}

/** Hauteur du sol en (x, z). Le niveau de la mer est y = 0. */
export function hauteur(x, z) {
  const { t, angle } = infos(x, z);
  let h = 2.6 * (1 - lisse(0.5, 0.88, t)) + 0.55 * (1 - lisse(0.9, 1.04, t)) - 3.2 * lisse(1.0, 1.4, t);
  const bosses = Math.sin(x * 0.21) * Math.cos(z * 0.17) * 0.45 + Math.sin(x * 0.07 + z * 0.11) * 0.5;
  h += bosses * (1 - lisse(0.55, 0.85, t));
  if (dansSecteurRochers(angle) && t > 0.65 && t < 1.1) {
    h += 0.6 * Math.abs(Math.sin(x * 0.9) * Math.cos(z * 0.8)) * (1 - lisse(0.95, 1.1, t));
    h += 0.18 * Math.sin(x * 2.1 + z * 1.3) * Math.cos(z * 1.7 - x * 0.6) * (1 - lisse(0.95, 1.1, t)); // aspérités
  }
  // Rides de sable laissées par le vent (léger relief, seulement sur la plage émergée).
  const plage = lisse(0.6, 0.72, t) * (1 - lisse(0.9, 0.98, t));
  h += 0.07 * Math.sin(x * 0.9 + z * 0.35 + Math.sin(z * 0.2) * 1.5) * plage;
  return h;
}

/** Zone logique sous la position : 'sable', 'dune', 'rochers' ou null (mer). */
export function zoneA(x, z) {
  const { t, angle } = infos(x, z);
  if (hauteur(x, z) < 0.05) return null;
  if (dansSecteurRochers(angle) && t > 0.68) return 'rochers';
  if (t > 0.62) return 'sable';
  return 'dune';
}

export function estMarchable(x, z) {
  return hauteur(x, z) > 0.15;
}

const COULEURS = Object.fromEntries(
  Object.entries({
    sable: PALETTE.sable,
    sableClair: PALETTE.sableClair,
    sableDore: PALETTE.sableDore,
    sableMouille: PALETTE.sableMouille,
    fond: PALETTE.sableFond,
    herbe: PALETTE.herbe,
    herbeClaire: PALETTE.herbeClaire,
    herbeFoncee: PALETTE.herbeFoncee,
    roche: PALETTE.roche,
    rocheClaire: PALETTE.rocheClaire,
    rocheFoncee: PALETTE.rocheFoncee,
  }).map(([k, v]) => [k, new THREE.Color(v)]),
);

/** Bruit doux et déterministe dans [0, 1] pour varier les teintes. */
function bruit(x, z) {
  const n = Math.sin(x * 0.31 + Math.sin(z * 0.19) * 2.1) * Math.cos(z * 0.27 + Math.sin(x * 0.15) * 1.9);
  const fin = Math.sin(x * 1.7 + z * 2.3) * 0.25;
  return Math.min(1, Math.max(0, 0.5 + n * 0.4 + fin * 0.4));
}

/** Couleur d'une facette selon sa zone, sa hauteur et un peu de bruit. */
function couleurSol(cible, x, z, y) {
  const zone = zoneA(x, z);
  const n = bruit(x, z);
  if (y < 0.05) return cible.copy(COULEURS.fond).lerp(COULEURS.sableMouille, n * 0.4);
  if (zone === 'rochers') {
    cible.copy(COULEURS.rocheFoncee).lerp(COULEURS.rocheClaire, n);
    if (y < 0.5) cible.lerp(COULEURS.sableMouille, 0.55); // pied des rochers ensablé
    return cible;
  }
  if (zone === 'sable') {
    if (y < 0.45) return cible.copy(COULEURS.sableMouille).lerp(COULEURS.sable, n * 0.25);
    return n < 0.5
      ? cible.copy(COULEURS.sableDore).lerp(COULEURS.sable, n * 2)
      : cible.copy(COULEURS.sable).lerp(COULEURS.sableClair, (n - 0.5) * 2);
  }
  // Dunes herbeuses : trois verts, et du sable qui affleure en bordure.
  cible.copy(n < 0.5 ? COULEURS.herbeFoncee : COULEURS.herbe).lerp(n < 0.5 ? COULEURS.herbe : COULEURS.herbeClaire, (n % 0.5) * 2);
  const bordure = Math.max(0, Math.min(1, (Math.hypot(x, z) / 58 - 0.52) / 0.1));
  return cible.lerp(COULEURS.sableDore, bordure * 0.6);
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
  const segments = { basse: 70, moyenne: 110, haute: 150 }[qualite] ?? 110;
  const taille = 180;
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
