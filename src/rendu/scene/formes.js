// Formes des îles (purement visuel) : relief, zone logique sous chaque point,
// couleur du sol. Les zones renvoyées sont celles de la logique
// (donnees.iles[id].zones) ; `typeVisuel` dit à quoi elles ressemblent
// (sable, dune, rochers) pour l'affichage des déchets.

import * as THREE from 'three';
import { PALETTE } from '../theme.js';

export function lisse(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Bruit doux et déterministe dans [0, 1] pour varier les teintes. */
function bruit(x, z) {
  const n = Math.sin(x * 0.31 + Math.sin(z * 0.19) * 2.1) * Math.cos(z * 0.27 + Math.sin(x * 0.15) * 1.9);
  const fin = Math.sin(x * 1.7 + z * 2.3) * 0.25;
  return Math.min(1, Math.max(0, 0.5 + n * 0.4 + fin * 0.4));
}

const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, new THREE.Color(v)]));

function couleurSable(cible, n, y) {
  if (y < 0.45) return cible.copy(C.sableMouille).lerp(C.sable, n * 0.25);
  return n < 0.5 ? cible.copy(C.sableDore).lerp(C.sable, n * 2) : cible.copy(C.sable).lerp(C.sableClair, (n - 0.5) * 2);
}

// ============================================================ Île 1 : plage du village
const RAYON_VILLAGE = 58;
function infosVillage(x, z) {
  const angle = Math.atan2(z, x);
  const r = RAYON_VILLAGE + 7 * Math.sin(3 * angle) + 4 * Math.sin(5 * angle + 1.3);
  return { angle, t: Math.hypot(x, z) / r };
}
const rochersVillage = (angle) => angle > -0.7 && angle < 0.5; // secteur est

const village = {
  hauteur(x, z) {
    const { t, angle } = infosVillage(x, z);
    let h = 2.6 * (1 - lisse(0.5, 0.88, t)) + 0.55 * (1 - lisse(0.9, 1.04, t)) - 3.2 * lisse(1.0, 1.4, t);
    const bosses = Math.sin(x * 0.21) * Math.cos(z * 0.17) * 0.45 + Math.sin(x * 0.07 + z * 0.11) * 0.5;
    h += bosses * (1 - lisse(0.55, 0.85, t));
    if (rochersVillage(angle) && t > 0.65 && t < 1.1) {
      h += 0.6 * Math.abs(Math.sin(x * 0.9) * Math.cos(z * 0.8)) * (1 - lisse(0.95, 1.1, t));
      h += 0.18 * Math.sin(x * 2.1 + z * 1.3) * Math.cos(z * 1.7 - x * 0.6) * (1 - lisse(0.95, 1.1, t)); // aspérités
    }
    // Rides de sable laissées par le vent (léger relief, seulement sur la plage émergée).
    const plage = lisse(0.6, 0.72, t) * (1 - lisse(0.9, 0.98, t));
    h += 0.07 * Math.sin(x * 0.9 + z * 0.35 + Math.sin(z * 0.2) * 1.5) * plage;
    return h;
  },
  zone(x, z, h) {
    const { t, angle } = infosVillage(x, z);
    if (h < 0.05) return null;
    if (rochersVillage(angle) && t > 0.68) return 'rochers';
    if (t > 0.62) return 'sable';
    return 'dune';
  },
  typeVisuel: { sable: 'sable', dune: 'dune', rochers: 'rochers' },
  couleur(cible, x, z, y, zone) {
    const n = bruit(x, z);
    if (y < 0.05) return cible.copy(C.sableFond).lerp(C.sableMouille, n * 0.4);
    if (zone === 'rochers') {
      cible.copy(C.rocheFoncee).lerp(C.rocheClaire, n);
      if (y < 0.5) cible.lerp(C.sableMouille, 0.55); // pied des rochers ensablé
      return cible;
    }
    if (zone === 'sable') return couleurSable(cible, n, y);
    // Dunes herbeuses : trois verts, et du sable qui affleure en bordure.
    cible.copy(n < 0.5 ? C.herbeFoncee : C.herbe).lerp(n < 0.5 ? C.herbe : C.herbeClaire, (n % 0.5) * 2);
    const bordure = Math.max(0, Math.min(1, (Math.hypot(x, z) / RAYON_VILLAGE - 0.52) / 0.1));
    return cible.lerp(C.sableDore, bordure * 0.6);
  },
};

// ============================================================ Île 2 : Île aux Mouettes
// Île basse et ronde : plage de sable au sud, plage de galets au nord, marais au centre.
const RAYON_MOUETTES = 52;
function infosMouettes(x, z) {
  const angle = Math.atan2(z, x);
  const r = RAYON_MOUETTES + 5 * Math.sin(2 * angle + 0.5) + 3 * Math.sin(4 * angle) + 2 * Math.sin(7 * angle + 2);
  return { angle, t: Math.hypot(x, z) / r };
}
const galetsMouettes = (angle) => angle < -0.55 && angle > -2.7; // côté nord (z négatif)

const mouettes = {
  hauteur(x, z) {
    const { t, angle } = infosMouettes(x, z);
    let h = 1.5 * (1 - lisse(0.55, 0.9, t)) + 0.5 * (1 - lisse(0.9, 1.03, t)) - 3 * lisse(1.0, 1.35, t);
    // Marais : cuvette basse au centre, avec de petites buttes.
    h -= 0.85 * (1 - lisse(0.15, 0.5, t));
    h += (Math.sin(x * 0.33) * Math.cos(z * 0.29) * 0.22 + Math.sin(x * 0.12 - z * 0.09) * 0.25) * (1 - lisse(0.45, 0.8, t));
    if (galetsMouettes(angle) && t > 0.55 && t < 1.08) {
      // Cordon de galets : bourrelet et surface bosselée.
      h += 0.35 * lisse(0.6, 0.8, t) * (1 - lisse(0.92, 1.05, t));
      h += 0.12 * Math.abs(Math.sin(x * 1.9) * Math.cos(z * 1.7)) * (1 - lisse(0.95, 1.08, t));
    }
    const plage = lisse(0.6, 0.72, t) * (1 - lisse(0.9, 0.98, t));
    h += 0.06 * Math.sin(x * 0.8 - z * 0.4 + Math.sin(x * 0.2) * 1.5) * plage;
    return h;
  },
  zone(x, z, h) {
    const { t, angle } = infosMouettes(x, z);
    if (h < 0.05) return null;
    if (galetsMouettes(angle) && t > 0.6) return 'galets';
    if (t > 0.6) return 'plage';
    return 'marais';
  },
  typeVisuel: { plage: 'sable', galets: 'rochers', marais: 'dune' },
  couleur(cible, x, z, y, zone) {
    const n = bruit(x, z);
    if (y < 0.05) return cible.copy(C.sableFond).lerp(C.galetFonce, n * 0.3);
    if (zone === 'galets') {
      cible.copy(C.galetFonce).lerp(C.galetClair, n);
      if (y < 0.4) cible.lerp(C.sableMouille, 0.35);
      return cible;
    }
    if (zone === 'plage') return couleurSable(cible, n, y);
    // Marais : herbes olive, vase brune dans les creux.
    cible.copy(C.maraisFonce).lerp(C.marais, n);
    if (y < 0.75) cible.lerp(C.vase, lisse(0.75, 0.45, y) * 0.7);
    return cible;
  },
};

// ============================================================ Pleine mer (traversée)
const mer = {
  hauteur: () => -12,
  zone: () => null,
  typeVisuel: {},
  couleur: (cible) => cible.copy(C.oceanProfond),
};

export const FORMES = { village, mouettes, mer };
