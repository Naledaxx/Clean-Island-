// CHARGEUR UNIQUE des modèles 3D, par identifiant.
// - Si assets/models/<id>.glb existe (liste fournie par Electron), il est
//   chargé et utilisé ;
// - sinon, la forme provisoire creerModele(id) est utilisée.
// Tout le jeu passe par ici : aucun autre code ne dépend de la forme des modèles.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as clonerAvecSquelette } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { creerModele } from './formesProvisoires.js';

const DOSSIER = '../../assets/models/';
const TOLERANCE_TAILLE = 0.35; // écart toléré avec la taille du manifeste avant avertissement

const gabarits = new Map(); // id → { source, objet, animations, erreur?, taille }
let manifeste = { modeles: [] };
const parId = new Map();

function tailleDe(objet) {
  objet.updateMatrixWorld(true);
  const t = new THREE.Box3().setFromObject(objet).getSize(new THREE.Vector3());
  return { largeur: t.x, hauteur: t.y, profondeur: t.z };
}

/** Prévient (console) si un .glb n'a pas l'échelle prévue : aide la session Blender. */
function verifierTaille(id, taille) {
  const attendu = parId.get(id)?.taille;
  if (!attendu) {
    console.warn(`[modèles] ${id}.glb n'est pas dans MANIFEST.json`);
    return;
  }
  for (const d of ['largeur', 'hauteur', 'profondeur']) {
    const r = taille[d] / attendu[d];
    if (Math.abs(r - 1) > TOLERANCE_TAILLE) {
      console.warn(`[modèles] ${id}.glb : ${d} ${taille[d].toFixed(2)} m au lieu de ${attendu[d]} m (échelle appliquée ? unités en mètres ?)`);
    }
  }
}

/** À appeler une fois au démarrage, avant de construire la scène. */
export async function prechargerModeles() {
  try {
    manifeste = await (await fetch(DOSSIER + 'MANIFEST.json')).json();
  } catch {
    console.warn('[modèles] MANIFEST.json illisible');
  }
  for (const m of manifeste.modeles ?? []) parId.set(m.id, m);

  const presents = window.plateforme?.modelesGlb ?? [];
  const chargeur = new GLTFLoader();
  await Promise.all(presents.map(async (id) => {
    try {
      const gltf = await chargeur.loadAsync(`${DOSSIER}${id}.glb`);
      gltf.scene.traverse((o) => {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      });
      gltf.scene.name = id;
      const taille = tailleDe(gltf.scene);
      verifierTaille(id, taille);
      gabarits.set(id, { source: 'glb', objet: gltf.scene, animations: gltf.animations ?? [], taille });
    } catch (e) {
      console.warn(`[modèles] ${id}.glb illisible, forme provisoire utilisée :`, e?.message ?? e);
      gabarits.set(id, { source: 'provisoire', erreur: String(e?.message ?? e) });
    }
  }));
}

function gabarit(id) {
  let g = gabarits.get(id);
  if (!g || !g.objet) {
    const objet = creerModele(id);
    g = { ...g, source: g?.source ?? 'provisoire', objet, animations: [], taille: tailleDe(objet) };
    gabarits.set(id, g);
  }
  return g;
}

/**
 * Nouvel exemplaire d'un modèle, prêt à placer dans la scène.
 * Les géométries et matériaux sont partagés entre exemplaires (économie de mémoire).
 * Les animations éventuelles sont dans objet.userData.animations.
 */
export function obtenirModele(id) {
  const g = gabarit(id);
  const objet = g.source === 'glb' ? clonerAvecSquelette(g.objet) : g.objet.clone(true);
  objet.name = id;
  objet.userData.idModele = id;
  objet.userData.animations = g.animations;
  return objet;
}

/**
 * Géométrie + matériau uniques d'un modèle, pour l'instanciation (InstancedMesh).
 * Un modèle à plusieurs maillages ou matériaux est fusionné en un seul maillage
 * dont les couleurs deviennent des couleurs de sommets.
 */
export function geometrieInstanciable(id) {
  const objet = obtenirModele(id);
  objet.updateMatrixWorld(true);
  const maillages = [];
  objet.traverse((o) => { if (o.isMesh) maillages.push(o); });
  if (maillages.length === 1 && !Array.isArray(maillages[0].material)) {
    const m = maillages[0];
    return { geometrie: m.geometry.clone().applyMatrix4(m.matrixWorld), materiau: m.material };
  }
  const morceaux = maillages.map((m) => {
    let g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (g.index) g = g.toNonIndexed();
    const couleur = new THREE.Color((Array.isArray(m.material) ? m.material[0] : m.material)?.color ?? '#ffffff');
    const n = g.attributes.position.count;
    const couleurs = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) couleurs.set([couleur.r, couleur.g, couleur.b], i * 3);
    if (!g.attributes.normal) g.computeVertexNormals();
    const propre = new THREE.BufferGeometry();
    propre.setAttribute('position', g.attributes.position);
    propre.setAttribute('normal', g.attributes.normal);
    propre.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    return propre;
  });
  return {
    geometrie: mergeGeometries(morceaux) ?? new THREE.BoxGeometry(0.2, 0.2, 0.2),
    materiau: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  };
}

/** Infos pour le mode développeur : source réelle, taille mesurée, fiche du manifeste. */
export function infosModele(id) {
  const g = gabarit(id);
  return { id, source: g.source, erreur: g.erreur ?? null, taille: g.taille, fiche: parId.get(id) ?? null };
}

export function listeManifeste() {
  return manifeste.modeles ?? [];
}
