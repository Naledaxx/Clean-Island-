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

// ============================================================ Île 3 : Grande Île
// Grande île (≈ 640 m) : six biomes autour de la côte, forêt au centre.
// Angles (atan2(z, x)) : 0 = est, π/2 = sud (arrivée), -π/2 = nord.
const RAYON_GRANDE = 320;
const SECTEURS = [ // [biome, angle de début, angle de fin] (sens trigonométrique)
  ['port', -0.05, 0.85],
  ['plage_tropicale', 0.85, 2.25],
  ['mangrove', 2.25, 3.34], // déborde après π (≈ -2.94)
  ['foret', -2.94, -1.85],
  ['falaises', -1.85, -0.85],
  ['dunes', -0.85, -0.05],
];
const BIOMES = SECTEURS.map(([b]) => b);

function infosGrande(x, z) {
  const angle = Math.atan2(z, x);
  const r = RAYON_GRANDE + 25 * Math.sin(3 * angle + 1) + 15 * Math.sin(5 * angle) + 8 * Math.sin(9 * angle + 2);
  return { angle, t: Math.hypot(x, z) / r };
}

/** Poids de chaque biome selon l'angle (transitions douces de ±0,14 rad). */
function poidsBiomes(angle) {
  const p = {};
  let total = 0;
  for (const [b, a0, a1] of SECTEURS) {
    let a = angle;
    if (a1 > Math.PI && a < 0) a += 2 * Math.PI; // secteur qui passe par ±π
    const w = lisse(a0 - 0.14, a0 + 0.14, a) * (1 - lisse(a1 - 0.14, a1 + 0.14, a));
    p[b] = (p[b] ?? 0) + w;
    total += w;
  }
  for (const b of BIOMES) p[b] = (p[b] ?? 0) / (total || 1);
  return p;
}

/** Relief propre à chaque biome (au-dessus du niveau de la mer, avant la côte). */
const RELIEFS = {
  plage_tropicale: (x, z) => 2.4 + Math.sin(x * 0.03) * Math.cos(z * 0.025) * 0.8,
  port: () => 1.7,
  falaises: (x, z) => 20 + Math.sin(x * 0.04 + z * 0.03) * 3 + Math.abs(Math.sin(x * 0.11) * Math.cos(z * 0.09)) * 2.5,
  foret: (x, z) => 6 + Math.sin(x * 0.02) * Math.cos(z * 0.018) * 3.5 + Math.sin(x * 0.07 + z * 0.05) * 1.2,
  mangrove: (x, z) => 0.55 + 0.25 * Math.sin(x * 0.09) * Math.cos(z * 0.08),
  dunes: (x, z) => 4 + 3 * Math.abs(Math.sin(x * 0.045 + Math.sin(z * 0.02) * 2)) + Math.sin(z * 0.03) * 1.2,
};
// Où commence la descente vers la mer (falaises : à pic au bord).
const COTE = { plage_tropicale: [0.78, 0.96], port: [0.9, 0.975], falaises: [0.93, 0.985], foret: [0.8, 0.95], mangrove: [0.85, 0.99], dunes: [0.8, 0.96] };

const grande = {
  taille: 760, // côté du maillage du terrain (m)
  rayonMax: 420, // pour trouver le rivage (écume)
  hauteur(x, z) {
    const { t, angle } = infosGrande(x, z);
    const p = poidsBiomes(angle);
    const interieur = 1 - lisse(0.32, 0.5, t); // le centre de l'île est une forêt
    let h = 0;
    for (const b of BIOMES) {
      if (p[b] < 1e-3) continue;
      const [c0, c1] = COTE[b];
      const relief = RELIEFS[b](x, z) * (1 - interieur) + RELIEFS.foret(x, z) * interieur;
      h += p[b] * (relief * (1 - lisse(c0, c1, t)) + 0.45 * (1 - lisse(c1 - 0.02, 1.02, t)));
    }
    h -= 4.5 * lisse(1.0, 1.22, t);
    // Petits creux d'eau dans la mangrove (non marchables).
    const m = p.mangrove * (1 - interieur);
    if (m > 0.5 && t > 0.45 && t < 0.92) h -= Math.max(0, Math.sin(x * 0.12 + Math.sin(z * 0.05) * 3) * Math.cos(z * 0.1) - 0.75) * 2.4 * m;
    return h;
  },
  zone(x, z, h) {
    if (h < 0.05) return null;
    const { t, angle } = infosGrande(x, z);
    if (t < 0.42) return 'foret';
    const p = poidsBiomes(angle);
    let meilleur = 'foret', w = -1;
    for (const b of BIOMES) if (p[b] > w) { w = p[b]; meilleur = b; }
    return meilleur;
  },
  typeVisuel: { plage_tropicale: 'sable', port: 'urbain', falaises: 'rochers', foret: 'dune', mangrove: 'dune', dunes: 'sable' },
  couleur(cible, x, z, y, zone) {
    const n = bruit(x, z);
    if (y < 0.05) return cible.copy(C.sableFond).lerp(C.sableMouille, n * 0.4);
    if (y < 0.5 && zone !== 'port') return cible.copy(C.sableMouille).lerp(C.sable, n * 0.3); // estran
    switch (zone) {
      case 'plage_tropicale': return y > 3.2 ? cible.copy(C.herbe).lerp(C.herbeClaire, n) : couleurSable(cible, n, y);
      case 'port': return (Math.floor(x / 9) + Math.floor(z / 9)) % 5 === 0
        ? cible.copy(C.asphalte).lerp(C.quaiPierre, n * 0.3)
        : cible.copy(C.betonPort).lerp(C.quaiPierre, n * 0.5);
      case 'falaises': return y > 18.5 ? cible.copy(C.herbe).lerp(C.herbeFoncee, n)
        : cible.copy(C.calcaire).lerp(C.calcaireClair, n).lerp(C.rocheFoncee, y < 6 ? 0.35 : 0);
      case 'mangrove': {
        cible.copy(C.mangrove).lerp(C.maraisFonce, n);
        if (y < 0.55) cible.lerp(C.vaseSombre, 0.6);
        return cible;
      }
      case 'dunes': return n < 0.5 ? cible.copy(C.duneOmbre).lerp(C.duneClaire, n * 2) : cible.copy(C.duneClaire).lerp(C.sableClair, (n - 0.5) * 2);
      default: return cible.copy(n < 0.5 ? C.foretSombre : C.foret).lerp(n < 0.5 ? C.foret : C.foretClaire, (n % 0.5) * 2);
    }
  },
};

// ============================================================ Pleine mer (traversée)
// ============================================================ Îles secrètes
// Petites îles sans déchets (zone() renvoie toujours null) : seulement un kiosque et du décor.
function petiteIle(rayon, bosses, x, z) {
  const angle = Math.atan2(z, x);
  const r = rayon + bosses[0] * Math.sin(3 * angle + bosses[1]) + bosses[2] * Math.sin(5 * angle);
  return { angle, t: Math.hypot(x, z) / r };
}

const RAYON_TORTUES = 30;
const tortues = { // îlot rond : plage dorée, herbe et palmiers au centre
  hauteur(x, z) {
    const { t } = petiteIle(RAYON_TORTUES, [3, 0.4, 2], x, z);
    return 2.2 * (1 - lisse(0.35, 0.85, t)) + 0.5 * (1 - lisse(0.85, 1.02, t)) - 3 * lisse(1.0, 1.4, t)
      + 0.25 * Math.sin(x * 0.4) * Math.cos(z * 0.35) * (1 - lisse(0.4, 0.7, t));
  },
  zone: () => null,
  typeVisuel: {},
  couleur(cible, x, z, y) {
    const n = bruit(x, z);
    if (y < 0.05) return cible.copy(C.sableFond).lerp(C.lagon, 0.25);
    if (y > 1.5) return cible.copy(C.herbeFoncee).lerp(C.herbe, n);
    return couleurSable(cible, n, y);
  },
};

const RAYON_CORAIL = 26;
const corail = { // atoll de sable blanc, couronne de corail rose dans l'eau peu profonde
  hauteur(x, z) {
    const { t } = petiteIle(RAYON_CORAIL, [2, 1.1, 1.5], x, z);
    let h = 1.1 * (1 - lisse(0.4, 0.9, t)) + 0.4 * (1 - lisse(0.9, 1.02, t)) - 1.2 * lisse(1.0, 1.25, t);
    h += 0.9 * lisse(1.25, 1.45, t) * (1 - lisse(1.55, 1.8, t)); // récif juste sous la surface
    return h - 2.5 * lisse(1.8, 2.3, t);
  },
  zone: () => null,
  typeVisuel: {},
  couleur(cible, x, z, y) {
    const n = bruit(x, z);
    const { t } = petiteIle(RAYON_CORAIL, [2, 1.1, 1.5], x, z);
    if (y < 0.05) {
      if (t > 1.2 && t < 1.85) return cible.copy(C.corailFonce).lerp(C.corail, n); // récif rose
      return cible.copy(C.sableBlanc).lerp(C.lagon, 0.35);
    }
    return cible.copy(C.sableBlanc).lerp(C.sableClair, n * 0.6);
  },
};

const RAYON_PHARE = 34;
const phare = { // rocher escarpé couvert de mousse, crique de sable au sud
  hauteur(x, z) {
    const { t, angle } = petiteIle(RAYON_PHARE, [4, 2.2, 2.5], x, z);
    const crique = Math.max(0, Math.cos(angle - Math.PI / 2)) ** 3; // côté sud (z > 0)
    const plateau = 6.5 * (1 - crique * 0.8) * (1 - lisse(0.55, 0.9, t));
    const rugueux = Math.abs(Math.sin(x * 0.7) * Math.cos(z * 0.6)) * 0.9 * (1 - lisse(0.6, 1.0, t));
    return plateau + rugueux * (1 - crique) + 0.5 * (1 - lisse(0.88, 1.02, t)) - 3.5 * lisse(1.0, 1.35, t)
      + 0.3 * (1 - lisse(0.3, 0.6, t));
  },
  zone: () => null,
  typeVisuel: {},
  couleur(cible, x, z, y) {
    const n = bruit(x, z);
    if (y < 0.05) return cible.copy(C.sableFond).lerp(C.rocheFoncee, 0.4);
    if (y < 0.9) return couleurSable(cible, n, y);
    if (y > 5) return cible.copy(C.mousse).lerp(C.herbeFoncee, n);
    return cible.copy(C.rocheFoncee).lerp(C.rocheClaire, n).lerp(C.mousse, lisse(3.5, 5.5, y) * 0.6);
  },
};

const mer = {
  hauteur: () => -12,
  zone: () => null,
  typeVisuel: {},
  couleur: (cible) => cible.copy(C.oceanProfond),
};

export const FORMES = { village, mouettes, grande, tortues, corail, phare, mer };
