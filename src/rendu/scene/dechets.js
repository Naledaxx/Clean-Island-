// Déchets VISIBLES autour du joueur (InstancedMesh, un par type de déchet).
// Le vrai stock n'existe que dans la logique : ici on affiche seulement un
// échantillon proche du joueur, dont la densité suit le stock restant de
// chaque zone. Les déchets ramassés disparaissent ; ils ne reviennent
// qu'après un délai, et jamais si la zone est vide (elle reste propre).

import * as THREE from 'three';
import { geometrieInstanciable } from '../modeles/chargeur.js';
import { hauteurAffichee as hauteur, zoneA, typeVisuelZone } from './terrain.js';

const TYPES = ['dechet_bouteille', 'dechet_sac', 'dechet_canette', 'dechet_filet', 'dechet_bouchon'];
const CELLULE = 4; // mètres
const CANDIDATS = 4; // emplacements possibles par cellule
const CAPACITE = 1500; // instances max par type
const RAYONS = { basse: 22, moyenne: 30, haute: 40 };

// Purement visuel : à quel point chaque zone « paraît » sale quand elle est pleine,
// et quels déchets on y voit le plus.
const DENSITE_VISUELLE = { sable: 1, dune: 0.45, rochers: 0.8, urbain: 0.9 };
const ECHELLE = 1.5; // déchets un peu grossis pour rester lisibles en vue subjective
const TOLERANCE_VISEE = 0.4; // mètres autour du rayon de visée
const POIDS_TYPES = {
  sable: [3, 2, 3, 1, 4],
  dune: [2, 4, 2, 0, 2],
  rochers: [2, 1, 1, 4, 2],
  urbain: [3, 3, 5, 0, 3], // port et ville : canettes, bouteilles, sacs
};
const REAPPARITION_BASE = 90; // secondes avant qu'un nouveau déchet échoue au même endroit

/** Hachage entier bien mélangé (FNV-1a + finalisation murmur3) → [0, 1). */
function hash(a, b, c) {
  let h = 2166136261;
  h = Math.imul(h ^ a, 16777619);
  h = Math.imul(h ^ b, 16777619);
  h = Math.imul(h ^ c, 16777619);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function choisirType(zone, r) {
  const poids = POIDS_TYPES[typeVisuelZone(zone)] ?? POIDS_TYPES.sable;
  const total = poids.reduce((s, p) => s + p, 0);
  let x = r * total;
  for (let i = 0; i < poids.length; i++) {
    x -= poids[i];
    if (x < 0) return i;
  }
  return 0;
}

export function creerDechets(scene, qualite = 'moyenne') {
  let rayon = RAYONS[qualite] ?? 30;
  const maillages = TYPES.map((id) => {
    const { geometrie, materiau } = geometrieInstanciable(id);
    const im = new THREE.InstancedMesh(geometrie, materiau, CAPACITE);
    im.name = `instances_${id}`;
    im.castShadow = qualite === 'haute';
    im.count = 0;
    im.frustumCulled = false;
    im.userData.cles = [];
    scene.add(im);
    return im;
  });

  const ramasses = new Map(); // clé → date (s) de réapparition possible
  const visibles = new Map(); // clé → { x, z, zone }
  let derniereCellule = '';
  let prochainRecalcul = 0;
  let sale = true;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const s = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();

  function reconstruire(positionJoueur, densites, restants, maintenant) {
    for (const im of maillages) { im.count = 0; im.userData.cles.length = 0; }
    visibles.clear();
    const parZone = {};
    const ccx = Math.floor(positionJoueur.x / CELLULE);
    const ccz = Math.floor(positionJoueur.z / CELLULE);
    const r = Math.ceil(rayon / CELLULE);

    // Du plus proche au plus lointain, pour que le plafond par zone garde les proches.
    const cellules = [];
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (dx * dx + dz * dz <= r * r) cellules.push([dx * dx + dz * dz, ccx + dx, ccz + dz]);
      }
    }
    cellules.sort((a, b) => a[0] - b[0]);

    for (const [, cx, cz] of cellules) {
      for (let i = 0; i < CANDIDATS; i++) {
        const x = (cx + hash(cx, cz, i * 3 + 1)) * CELLULE;
        const z = (cz + hash(cx, cz, i * 3 + 2)) * CELLULE;
        const zone = zoneA(x, z);
        if (!zone) continue;
        const restant = restants[zone] ?? 0;
        if (restant <= 0) continue;
        if (hash(cx, cz, i * 3 + 3) >= (DENSITE_VISUELLE[typeVisuelZone(zone)] ?? 0.5) * Math.sqrt(densites[zone] ?? 0)) continue;
        const cle = `${cx},${cz},${i}`;
        const retour = ramasses.get(cle);
        if (retour !== undefined) {
          if (maintenant < retour) continue;
          ramasses.delete(cle);
        }
        if ((parZone[zone] = (parZone[zone] ?? 0) + 1) > restant) continue;
        const t = choisirType(zone, hash(cx, cz, i + 101));
        const im = maillages[t];
        if (im.count >= CAPACITE) continue;
        eul.set((hash(cx, cz, i + 7) - 0.5) * 0.4, hash(cx, cz, i + 11) * Math.PI * 2, (hash(cx, cz, i + 13) - 0.5) * 0.4);
        q.setFromEuler(eul);
        s.setScalar(ECHELLE * (0.85 + hash(cx, cz, i + 17) * 0.4));
        p.set(x, hauteur(x, z), z);
        im.setMatrixAt(im.count, m.compose(p, q, s));
        im.userData.cles[im.count] = cle;
        im.count++;
        visibles.set(cle, { x, z, zone, type: TYPES[t] });
      }
    }
    for (const im of maillages) {
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    }
  }

  const raycaster = new THREE.Raycaster();
  const centre = new THREE.Vector2(0, 0);

  return {
    /** Débogage (tests) : déchets visibles, à portée d'un point, et le plus proche. */
    compter(position, portee) {
      let n = 0, proches = 0, plusProche = null, dMin = Infinity;
      for (const v of visibles.values()) {
        n++;
        const d = Math.hypot(v.x - position.x, v.z - position.z);
        if (d <= portee) proches++;
        if (d > 0.8 && d < dMin) { dMin = d; plusProche = { x: v.x, y: hauteur(v.x, v.z), z: v.z }; }
      }
      return { visibles: n, aPortee: proches, plusProche };
    },

    /** Changement d'île : on oublie les déchets affichés et ramassés de l'île précédente. */
    reinitialiser() {
      ramasses.clear();
      visibles.clear();
      for (const im of maillages) { im.count = 0; im.userData.cles.length = 0; }
      sale = true;
    },
    /** Pendant une traversée, aucun déchet n'est affiché. */
    afficher(oui) {
      for (const im of maillages) im.visible = oui;
    },

    /** Qualité graphique : rayon d'affichage des déchets et ombres portées. */
    appliquerQualite(q) {
      rayon = RAYONS[q] ?? 30;
      for (const im of maillages) im.castShadow = q === 'haute';
      sale = true;
    },

    /** À appeler chaque image. `densites` et `restants` viennent de l'état (lecture seule). */
    mettreAJour(positionJoueur, densites, restants, maintenant) {
      const cellule = `${Math.floor(positionJoueur.x / CELLULE)},${Math.floor(positionJoueur.z / CELLULE)}`;
      if (sale || cellule !== derniereCellule || maintenant >= prochainRecalcul) {
        reconstruire(positionJoueur, densites, restants, maintenant);
        derniereCellule = cellule;
        prochainRecalcul = maintenant + 1;
        sale = false;
      }
    },

    /**
     * Déchet visé au centre de l'écran, à portée ; null sinon.
     * Visée tolérante : on prend le déchet le plus proche du rayon de visée
     * (moins de TOLERANCE_VISEE mètres), plutôt qu'un test au pixel près.
     */
    viser(camera, portee) {
      raycaster.setFromCamera(centre, camera);
      const rayon = raycaster.ray;
      let meilleur = null, meilleurScore = Infinity;
      for (const [cle, v] of visibles) {
        const dxz = Math.hypot(v.x - camera.position.x, v.z - camera.position.z);
        if (dxz > portee) continue;
        p.set(v.x, hauteur(v.x, v.z) + 0.05, v.z);
        if (p.clone().sub(rayon.origin).dot(rayon.direction) <= 0) continue; // derrière
        const d = Math.sqrt(rayon.distanceSqToPoint(p));
        if (d < TOLERANCE_VISEE && d < meilleurScore) {
          meilleurScore = d;
          meilleur = { cle, ...v };
        }
      }
      return meilleur;
    },

    /**
     * Fait disparaître jusqu'à `n` déchets visibles près d'un point (bénévoles, machines).
     * Renvoie les déchets retirés ({ x, y, z, type }).
     */
    retirerPres(position, rayonMax, n, densite, maintenant) {
      const delai = REAPPARITION_BASE / Math.max(densite, 0.05);
      const proches = [...visibles.entries()]
        .map(([cle, v]) => [cle, v, (v.x - position.x) ** 2 + (v.z - position.z) ** 2])
        .filter(([, , d2]) => d2 < rayonMax * rayonMax)
        .sort((a, b) => a[2] - b[2])
        .slice(0, n);
      for (const [cle] of proches) {
        ramasses.set(cle, maintenant + delai * (0.8 + Math.random() * 0.4));
        visibles.delete(cle);
      }
      if (proches.length) sale = true;
      return proches.map(([, v]) => ({ x: v.x, y: hauteur(v.x, v.z), z: v.z, type: v.type }));
    },

    /** Déchet visible le plus proche d'un point (pour guider un bénévole), ou null. */
    plusProcheDe(position, rayonMax) {
      let meilleur = null, dMin = rayonMax * rayonMax;
      for (const v of visibles.values()) {
        const d2 = (v.x - position.x) ** 2 + (v.z - position.z) ** 2;
        if (d2 < dMin) { dMin = d2; meilleur = v; }
      }
      return meilleur;
    },

    /**
     * Fait disparaître le déchet visé + (quantite - 1) voisins de la même zone.
     * Renvoie les déchets retirés ({ x, y, z, type }) pour les effets visuels.
     */
    retirer(cible, quantite, densite, maintenant) {
      const delai = REAPPARITION_BASE / Math.max(densite, 0.05);
      const voisins = [...visibles.entries()]
        .filter(([cle, v]) => cle !== cible.cle && v.zone === cible.zone)
        .map(([cle, v]) => [cle, (v.x - cible.x) ** 2 + (v.z - cible.z) ** 2])
        .filter(([, d2]) => d2 < 9)
        .sort((a, b) => a[1] - b[1]);
      const cles = [cible.cle, ...voisins.slice(0, Math.min(quantite, 12) - 1).map(([c]) => c)];
      const retires = [];
      for (const cle of cles) {
        const v = visibles.get(cle) ?? cible;
        retires.push({ x: v.x, y: hauteur(v.x, v.z), z: v.z, type: v.type ?? cible.type });
        ramasses.set(cle, maintenant + delai * (0.8 + Math.random() * 0.4));
        visibles.delete(cle);
      }
      sale = true;
      return retires;
    },
  };
}
