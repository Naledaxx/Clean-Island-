// Déchets VISIBLES : un « tapis » de déchets posé une fois pour toutes sur l'île
// (InstancedMesh, un par type de déchet). Le vrai stock n'existe que dans la logique :
// chaque emplacement de déchet a un rang fixe, et il reste visible tant que le stock
// de sa zone est assez grand pour lui. Ainsi :
//   - le tapis ne bouge pas quand on marche (pas de déchets qui « poussent » à côté) ;
//   - chaque déchet affiché est un petit tas qui représente K déchets du stock : un
//     outil faible le fait rétrécir, un outil fort en ramasse plusieurs d'un coup ;
//     un tas vidé disparaît pour de bon (aucune réapparition près du joueur) ;
//   - quand le stock d'une zone baisse (à la main ou par l'automatisation), le tapis
//     s'éclaircit petit à petit, et une zone vide reste propre ;
//   - les ajustements (tas ramassés par les machines, compensations) ne font jamais
//     apparaître un déchet sous les yeux du joueur.
// Les petites îles sont couvertes en entier ; sur la Grande Île, le tapis est affiché
// autour du joueur (rayon selon la qualité), au-delà la brume le cache.

import * as THREE from 'three';
import { geometrieInstanciable } from '../modeles/chargeur.js';
import { hauteurAffichee as hauteur, zoneA, typeVisuelZone, rayonMaxActif, formeActive } from './terrain.js';
import { stockInitialZone } from '../../logique/etat.js';

const TYPES = ['dechet_bouteille', 'dechet_sac', 'dechet_canette', 'dechet_filet', 'dechet_bouchon'];
const CELLULE = 4; // mètres
// MODÈLE LOGIQUE (identique chez tous les joueurs, quelle que soit la qualité) : 96
// emplacements par cellule, un rang fixe chacun, et les ramassages rejoués dans le même
// ordre (`appliquerOp`). L'AFFICHAGE n'en montre qu'une partie (selon la qualité, la
// distance et le champ de vision). En multijoueur, seuls les ramassages voyagent :
// (emplacement visé, quantité), quelques octets par clic.
const MAX_PAR_CELLULE = 96; // emplacements logiques par cellule (la qualité en affiche une partie)
const RAYON_VOISINS = 3; // mètres autour du tas visé
const TAS_PAR_RAMASSAGE = 12;
const PAR_CELLULE = { basse: 48, moyenne: 72, haute: 96 }; // ≈ 3 à 6 tas par m² : un vrai tapis (densité triplée le 02/12/2026)
const RAYONS = { basse: 45, moyenne: 60, haute: 80 }; // tapis affiché autour du joueur (m) — les petites îles sont couvertes en entier
const CAPACITE = 70000; // instances max par type
const MAX_EMPLACEMENTS_EN_CACHE = 400_000; // au-delà, les cellules les plus anciennes sont oubliées
const DEPLACEMENT_RECONSTRUCTION = 8; // Grande Île : le tapis suit le joueur tous les 8 m
const PETITE_ILE = 140; // île dont tout le tapis est affiché d'un coup (village, Mouettes…)
const K_MAX = 30; // un tas affiché ne représente jamais plus de 30 déchets quand on le ramasse
const DISTANCE_SANS_APPARITION = 50; // aucun déchet n'apparaît plus près que ça dans le champ de vision
const ECHELLE_MIN_TAS = 0.45; // un tas presque vide garde une taille lisible

// Purement visuel : à quel point chaque zone « paraît » sale quand elle est pleine,
// et quels déchets on y voit le plus.
const DENSITE_VISUELLE = { sable: 1, dune: 0.55, rochers: 0.85, urbain: 0.9 };
const ECHELLE = 1.5; // déchets un peu grossis pour rester lisibles en vue subjective
const TOLERANCE_VISEE = 0.4; // mètres autour du rayon de visée
const POIDS_TYPES = {
  sable: [3, 2, 3, 1, 4],
  dune: [2, 4, 2, 0, 2],
  rochers: [2, 1, 1, 4, 2],
  urbain: [3, 3, 5, 0, 3], // port et ville : canettes, bouteilles, sacs
};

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

/** Décalages de cellules dans un rayon, du plus proche au plus lointain. */
function decalages(rayon) {
  const r = Math.ceil(rayon / CELLULE);
  const liste = [];
  for (let dx = -r; dx <= r; dx++) {
    for (let dz = -r; dz <= r; dz++) if (dx * dx + dz * dz <= r * r) liste.push([dx * dx + dz * dz, dx, dz]);
  }
  return liste.sort((a, b) => a[0] - b[0]).map(([, dx, dz]) => [dx, dz]);
}

export function creerDechets(scene, qualite = 'moyenne') {
  let rayon = RAYONS[qualite] ?? 60;
  let parCellule = PAR_CELLULE[qualite] ?? 72;
  let ordre = decalages(rayon);
  const maillages = TYPES.map((id) => {
    const { geometrie, materiau } = geometrieInstanciable(id);
    const im = new THREE.InstancedMesh(geometrie, materiau, CAPACITE);
    im.name = `instances_${id}`;
    im.castShadow = qualite === 'haute';
    im.count = 0;
    im.frustumCulled = false;
    scene.add(im);
    return im;
  });

  const ramasses = new Set(); // tas vidés : ne reviennent jamais (sur cette île)
  const tas = new Map(); // tas entamés : clé → déchets restants dans le tas
  let montres = new Set(); // tas affichés à la dernière reconstruction
  let premiere = true; // première construction sur l'île : tout le tapis apparaît d'un coup
  let surfaces = null; // zone → nombre d'emplacements possibles sur toute l'île
  let stocks = {}; // zone → stock initial (déduit de restant / densité)
  const retiresParZone = {}; // zone → tas vidés par les ramassages (logique, identique chez tous)
  const cachesLocaux = new Set(); // tas « ramassés » par les bénévoles et machines visibles (cosmétique, local)
  const retiresLocaux = {}; // zone → nombre de ces tas cosmétiques (compensés dans le seuil)
  let nbOps = 0; // ramassages appliqués sur cette île
  const frustum = new THREE.Frustum();
  const pv = new THREE.Matrix4();
  const cache = new Map(); // « cx,cz » → emplacements de la cellule (calculés une fois)
  let enCache = 0;
  let occupants = TYPES.map(() => []); // par type : instance n → emplacement affiché
  let petiteIle = false;
  let centreX = Infinity, centreZ = Infinity; // position du dernier recalcul
  const grille = new Map(); // « cx,cz » → emplacements visibles de la cellule (requêtes proches)
  let nbVisibles = 0;
  let derniereSignature = '';
  let sale = true;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const v = new THREE.Vector3();

  /** Emplacements fixes d'une cellule (position, zone, rang, type, matrice). */
  function emplacements(cx, cz) {
    const k = `${cx},${cz}`;
    let liste = cache.get(k);
    if (liste) return liste;
    liste = [];
    for (let i = 0; i < MAX_PAR_CELLULE; i++) {
      const x = (cx + hash(cx, cz, i * 3 + 1)) * CELLULE;
      const z = (cz + hash(cx, cz, i * 3 + 2)) * CELLULE;
      const zone = zoneA(x, z);
      if (!zone) continue;
      const t = choisirType(zone, hash(cx, cz, i + 101));
      eul.set((hash(cx, cz, i + 7) - 0.5) * 0.4, hash(cx, cz, i + 11) * Math.PI * 2, (hash(cx, cz, i + 13) - 0.5) * 0.4);
      q.setFromEuler(eul);
      s.setScalar(ECHELLE * (0.85 + hash(cx, cz, i + 17) * 0.4));
      p.set(x, hauteur(x, z), z);
      const matrice = new Float32Array(16);
      m.compose(p, q, s).toArray(matrice);
      liste.push({ cle: `${cx},${cz},${i}`, i, x, y: p.y, z, zone, t, type: TYPES[t], rang: hash(cx, cz, i * 3 + 3), matrice,
        quat: q.toArray(), echelle: s.x });
    }
    while (enCache > MAX_EMPLACEMENTS_EN_CACHE && cache.size) { // oublie les cellules les plus anciennes
      const [k0, l0] = cache.entries().next().value;
      enCache -= l0.length;
      cache.delete(k0);
    }
    cache.set(k, liste);
    enCache += liste.length;
    return liste;
  }

  /** Nombre d'emplacements possibles par zone sur toute l'île (échantillonnage du terrain). */
  function estimerSurfaces() {
    const R = rayonMaxActif();
    const pas = Math.max(2, R / 120);
    const n = {};
    for (let x = -R; x <= R; x += pas) {
      for (let z = -R; z <= R; z += pas) {
        const zone = zoneA(x, z);
        if (zone) n[zone] = (n[zone] ?? 0) + 1;
      }
    }
    const parM2 = MAX_PAR_CELLULE / (CELLULE * CELLULE); // densité logique (même valeur pour tous)
    return Object.fromEntries(Object.entries(n).map(([z, k]) => [z, Math.max(1, k * pas * pas * parM2)]));
  }

  /** Surfaces de l'île active (calculées une fois par île, identiques chez tous). */
  function lesSurfaces() {
    surfaces ??= estimerSurfaces();
    return surfaces;
  }

  /** Déchets que représente un tas affiché dans une zone. */
  function dechetsParTas(zone) {
    const visiblesPleins = (lesSurfaces()[zone] ?? 1) * (DENSITE_VISUELLE[typeVisuelZone(zone)] ?? 0.6);
    const stock = stockInitialZone(formeActive(), zone) || stocks[zone] || 1;
    return Math.max(1, Math.min(K_MAX, stock / visiblesPleins));
  }

  /**
   * Seuil de rang : un emplacement est visible si son rang est sous le seuil. Les tas déjà
   * retirés sont compensés, pour que le nombre affiché suive le stock restant.
   */
  function seuil(zone, densites) {
    const base = (DENSITE_VISUELLE[typeVisuelZone(zone)] ?? 0.6) * Math.max(0, densites[zone] ?? 0);
    const retires = (retiresParZone[zone] ?? 0) + (retiresLocaux[zone] ?? 0);
    return Math.min(1, base + retires / (lesSurfaces()[zone] ?? 1));
  }

  function dansLeChamp(e, position) {
    if ((e.x - position.x) ** 2 + (e.z - position.z) ** 2 > DISTANCE_SANS_APPARITION ** 2) return false;
    v.set(e.x, e.y + 0.1, e.z);
    return frustum.containsPoint(v);
  }

  /** Écrit la matrice d'un tas dans son instance (plus petit s'il est entamé). */
  function ecrireMatrice(e, n) {
    const im = maillages[e.t];
    const reste = tas.get(e.cle);
    if (reste === undefined) im.instanceMatrix.array.set(e.matrice, n * 16);
    else {
      const f = Math.max(ECHELLE_MIN_TAS, Math.sqrt(reste / dechetsParTas(e.zone)));
      m.compose(p.set(e.x, e.y, e.z), q.fromArray(e.quat), s.setScalar(e.echelle * f)).toArray(im.instanceMatrix.array, n * 16);
    }
  }

  /** Cache un tas affiché sans tout recalculer : la dernière instance prend sa place. */
  function cacher(e) {
    const im = maillages[e.t];
    const n = e.slot;
    if (n === undefined || occupants[e.t][n] !== e) return;
    const dernier = im.count - 1;
    const remplacant = occupants[e.t][dernier];
    if (n !== dernier) {
      im.instanceMatrix.array.copyWithin(n * 16, dernier * 16, dernier * 16 + 16);
      occupants[e.t][n] = remplacant;
      remplacant.slot = n;
    }
    occupants[e.t].length = dernier;
    im.count = dernier;
    e.slot = undefined;
    im.instanceMatrix.needsUpdate = true;
    const k = `${Math.floor(e.x / CELLULE)},${Math.floor(e.z / CELLULE)}`;
    const liste = grille.get(k);
    if (liste) { const i = liste.indexOf(e); if (i >= 0) liste.splice(i, 1); }
    montres.delete(e.cle);
    nbVisibles--;
  }

  function reconstruire(position, densites, restants, camera) {
    for (const im of maillages) im.count = 0;
    occupants = TYPES.map(() => []);
    grille.clear();
    nbVisibles = 0;
    if (camera) frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const nouveauxMontres = new Set();
    const parZone = {};
    const ccx = Math.floor(position.x / CELLULE), ccz = Math.floor(position.z / CELLULE);
    for (const [dx, dz] of ordre) { // du plus proche au plus lointain
      const cx = ccx + dx, cz = ccz + dz;
      const liste = emplacements(cx, cz);
      let visiblesCellule = null;
      for (const e of liste) {
        if (e.i >= parCellule || ramasses.has(e.cle) || cachesLocaux.has(e.cle)) continue;
        if ((restants[e.zone] ?? 0) <= 0 || e.rang >= seuil(e.zone, densites)) continue;
        // Pas d'apparition sous les yeux du joueur (sauf à l'arrivée sur l'île).
        if (!premiere && camera && !montres.has(e.cle) && dansLeChamp(e, position)) continue;
        if ((parZone[e.zone] = (parZone[e.zone] ?? 0) + 1) > restants[e.zone]) continue; // jamais plus que le stock
        const im = maillages[e.t];
        if (im.count >= CAPACITE) continue;
        const reste = tas.get(e.cle);
        ecrireMatrice(e, im.count);
        occupants[e.t][im.count] = e;
        e.slot = im.count;
        im.count++;
        nouveauxMontres.add(e.cle);
        (visiblesCellule ??= []).push(e);
        nbVisibles++;
      }
      if (visiblesCellule) grille.set(`${cx},${cz}`, visiblesCellule);
    }
    for (const im of maillages) {
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    }
    montres = nouveauxMontres;
    premiere = false;
  }

  /** Emplacements visibles dans un rayon autour d'un point (via la grille). */
  function* proches(x, z, r) {
    const c0x = Math.floor((x - r) / CELLULE), c1x = Math.floor((x + r) / CELLULE);
    const c0z = Math.floor((z - r) / CELLULE), c1z = Math.floor((z + r) / CELLULE);
    for (let cx = c0x; cx <= c1x; cx++) {
      for (let cz = c0z; cz <= c1z; cz++) {
        const liste = grille.get(`${cx},${cz}`);
        if (!liste) continue;
        for (const e of liste) if (!ramasses.has(e.cle) && !cachesLocaux.has(e.cle) && (e.x - x) ** 2 + (e.z - z) ** 2 <= r * r) yield e;
      }
    }
  }

  /** Objet affiché pour une clé (le cache peut avoir recréé l'emplacement). */
  function affiche(e) {
    if (e.slot !== undefined && occupants[e.t][e.slot] === e) return e;
    const liste = grille.get(`${Math.floor(e.x / CELLULE)},${Math.floor(e.z / CELLULE)}`);
    return liste?.find((x) => x.cle === e.cle) ?? null;
  }

  /** Tas vidés par un ramassage (logique) : retirés pour de bon, et de l'affichage. */
  function enlever(liste) {
    for (const e of liste) {
      ramasses.add(e.cle);
      tas.delete(e.cle);
      retiresParZone[e.zone] = (retiresParZone[e.zone] ?? 0) + 1;
      if (cachesLocaux.delete(e.cle)) retiresLocaux[e.zone]--; // déjà caché par une machine
      const a = affiche(e);
      if (a) cacher(a);
    }
  }

  /** Emplacement logique d'une clé « cx,cz,i », ou null. */
  function emplacementDe(cle) {
    const m3 = /^(-?\d+),(-?\d+),(\d+)$/.exec(String(cle));
    if (!m3) return null;
    return emplacements(Number(m3[1]), Number(m3[2])).find((e) => e.i === Number(m3[3])) ?? null;
  }

  /**
   * Ramassage DÉTERMINISTE (même résultat chez tous les joueurs) : le tas visé, puis les
   * tas voisins de la même zone (rayon fixe) rangés par rang puis par clé — sans dépendre
   * de ce que chacun affiche. Renvoie les tas touchés.
   */
  function appliquerOp(cle, quantite) {
    const vise = emplacementDe(cle);
    if (!vise || !(quantite > 0)) return [];
    nbOps++;
    const k = dechetsParTas(vise.zone);
    const voisins = [];
    const c0x = Math.floor((vise.x - RAYON_VOISINS) / CELLULE), c1x = Math.floor((vise.x + RAYON_VOISINS) / CELLULE);
    const c0z = Math.floor((vise.z - RAYON_VOISINS) / CELLULE), c1z = Math.floor((vise.z + RAYON_VOISINS) / CELLULE);
    for (let cx = c0x; cx <= c1x; cx++) {
      for (let cz = c0z; cz <= c1z; cz++) {
        for (const e of emplacements(cx, cz)) {
          if (e.cle === vise.cle || e.zone !== vise.zone || ramasses.has(e.cle)) continue;
          if ((e.x - vise.x) ** 2 + (e.z - vise.z) ** 2 <= RAYON_VOISINS ** 2) voisins.push(e);
        }
      }
    }
    voisins.sort((a, b) => a.rang - b.rang || (a.cle < b.cle ? -1 : 1));
    const ordreTas = [...(ramasses.has(vise.cle) ? [] : [vise]), ...voisins].slice(0, TAS_PAR_RAMASSAGE);
    let reste = quantite;
    const touches = [], vides = [];
    for (const e of ordreTas) {
      if (reste <= 0) break;
      const dans = tas.get(e.cle) ?? k;
      const pris = Math.min(dans, reste);
      reste -= pris;
      touches.push({ x: e.x, y: e.y, z: e.z, type: e.type });
      if (pris >= dans - 1e-9) vides.push(e);
      else { // tas entamé : il rétrécit sur place
        tas.set(e.cle, dans - pris);
        const a = affiche(e);
        if (a) { ecrireMatrice(a, a.slot); maillages[a.t].instanceMatrix.needsUpdate = true; }
      }
    }
    enlever(vides);
    return touches;
  }

  const raycaster = new THREE.Raycaster();
  const centre = new THREE.Vector2(0, 0);

  return {
    /** Débogage (tests) : déchets visibles, à portée d'un point, et le plus proche. */
    compter(position, portee) {
      let proches_ = 0, plusProche = null, dMin = Infinity;
      for (const e of proches(position.x, position.z, Math.max(portee, 30))) {
        const d = Math.hypot(e.x - position.x, e.z - position.z);
        if (d <= portee) proches_++;
        if (d > 0.8 && d < dMin) { dMin = d; plusProche = { x: e.x, y: e.y, z: e.z }; }
      }
      return { visibles: nbVisibles, aPortee: proches_, plusProche };
    },

    /** Changement d'île : nouveau tapis, rien de ramassé. */
    reinitialiser() {
      ramasses.clear();
      cachesLocaux.clear();
      for (const k of Object.keys(retiresLocaux)) delete retiresLocaux[k];
      nbOps = 0;
      tas.clear();
      montres = new Set();
      premiere = true;
      surfaces = null;
      stocks = {};
      for (const k of Object.keys(retiresParZone)) delete retiresParZone[k];
      cache.clear();
      enCache = 0;
      occupants = TYPES.map(() => []);
      centreX = Infinity; centreZ = Infinity;
      grille.clear();
      for (const im of maillages) im.count = 0;
      nbVisibles = 0;
      ordre = decalages(rayon);
      ordre.rayon = rayon;
      sale = true;
    },
    /** Pendant une traversée, aucun déchet n'est affiché. */
    afficher(oui) {
      for (const im of maillages) im.visible = oui;
    },

    /** Qualité graphique : rayon et densité du tapis, ombres portées. */
    appliquerQualite(qu) {
      rayon = RAYONS[qu] ?? 60;
      parCellule = PAR_CELLULE[qu] ?? 72;
      ordre = decalages(rayon);
      ordre.rayon = rayon;
      for (const im of maillages) im.castShadow = qu === 'haute';
      surfaces = null;
      premiere = true;
      sale = true;
    },

    /** À appeler chaque image. `densites` et `restants` viennent de l'état (lecture seule). */
    mettreAJour(position, densites, restants, camera = null) {
      // Petite île : tout le tapis est affiché, où que soit le joueur.
      petiteIle = rayonMaxActif() <= PETITE_ILE;
      const r = petiteIle ? PETITE_ILE : rayon;
      if (ordre.rayon !== r) { ordre = decalages(r); ordre.rayon = r; }
      for (const z of Object.keys(restants)) if (densites[z] > 0) stocks[z] = restants[z] / densites[z];
      // Le tapis n'est recalculé que si le joueur s'est assez déplacé (Grande Île : le tapis
      // le suit ; petite île : tout est déjà affiché) ou si un stock a assez baissé pour
      // masquer des emplacements. Un ramassage ne fait que cacher ou rétrécir des tas.
      const loin = !petiteIle && Math.hypot(position.x - centreX, position.z - centreZ) > DEPLACEMENT_RECONSTRUCTION;
      const signature = Object.keys(restants).map((z) => `${z}:${Math.round(seuil(z, densites) * 2000)}:${restants[z] > 0 ? 1 : 0}`).join('|');
      if (sale || loin || signature !== derniereSignature) {
        reconstruire(position, densites, restants, camera);
        centreX = position.x; centreZ = position.z;
        derniereSignature = signature;
        sale = false;
      }
    },

    /**
     * Déchet visé au centre de l'écran, à portée ; null sinon.
     * Visée tolérante : le déchet le plus proche du rayon de visée (moins de
     * TOLERANCE_VISEE mètres), plutôt qu'un test au pixel près.
     */
    viser(camera, portee) {
      raycaster.setFromCamera(centre, camera);
      const r = raycaster.ray;
      let meilleur = null, meilleurScore = Infinity;
      for (const e of proches(camera.position.x, camera.position.z, portee)) {
        v.set(e.x, e.y + 0.05, e.z);
        if (v.clone().sub(r.origin).dot(r.direction) <= 0) continue; // derrière
        const d = Math.sqrt(r.distanceSqToPoint(v));
        if (d < TOLERANCE_VISEE && d < meilleurScore) { meilleurScore = d; meilleur = e; }
      }
      return meilleur && { cle: meilleur.cle, x: meilleur.x, z: meilleur.z, zone: meilleur.zone, type: meilleur.type };
    },

    /**
     * Fait disparaître jusqu'à `n` déchets visibles près d'un point (bénévoles, machines).
     * Renvoie les déchets retirés ({ x, y, z, type }).
     */
    retirerPres(position, rayonMax, n) {
      const liste = [...proches(position.x, position.z, rayonMax)]
        .map((e) => [e, (e.x - position.x) ** 2 + (e.z - position.z) ** 2])
        .sort((a, b) => a[1] - b[1]).slice(0, n).map(([e]) => e);
      // Cosmétique et local : le vrai stock vient de la logique (et le tapis s'éclaircit avec lui).
      for (const e of liste) {
        cachesLocaux.add(e.cle);
        retiresLocaux[e.zone] = (retiresLocaux[e.zone] ?? 0) + 1;
        cacher(e);
      }
      return liste.map((e) => ({ x: e.x, y: e.y, z: e.z, type: e.type }));
    },

    /** Déchet visible le plus proche d'un point (pour guider un bénévole), ou null. */
    plusProcheDe(position, rayonMax) {
      let meilleur = null, dMin = Infinity;
      for (const e of proches(position.x, position.z, rayonMax)) {
        const d2 = (e.x - position.x) ** 2 + (e.z - position.z) ** 2;
        if (d2 < dMin) { dMin = d2; meilleur = e; }
      }
      return meilleur;
    },

    /**
     * Ramasse `quantite` déchets en commençant par le tas visé, puis les tas voisins de la
     * même zone (3 m autour, 12 tas au plus). Un tas entamé rétrécit, un tas vidé disparaît.
     * Renvoie les déchets touchés ({ x, y, z, type }) pour les effets visuels.
     */
    retirer(cible, quantite) {
      return appliquerOp(cible.cle, quantite);
    },

    /** Ramassage synchronisé (multijoueur) : même règle chez tous. Renvoie les tas touchés. */
    appliquerOp,

    /** Nombre de ramassages appliqués et empreinte du tapis logique (tests, désynchronisation). */
    empreinte() {
      const vides = [...ramasses].sort().join(';');
      const entames = [...tas.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([c, r]) => `${c}=${r.toFixed(3)}`).join(';');
      let h = 2166136261;
      for (const ch of `${vides}|${entames}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
      return { ops: nbOps, vides: ramasses.size, entames: tas.size, hash: (h >>> 0).toString(16) };
    },
  };
}
