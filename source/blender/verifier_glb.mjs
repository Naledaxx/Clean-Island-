// Clean Island — vérifie les .glb exportés avec le GLTFLoader du jeu (three.js) :
// taille comparée au manifeste, origine, triangles, couleurs (toutes dans la palette),
// nombre de matériaux, animations. Créé avec Claude et Blender.
// Usage : node source/blender/verifier_glb.mjs [id …]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PALETTE } from '../../src/rendu/theme.js';

const dossier = fileURLToPath(new URL('../../assets/models/', import.meta.url));
const manifeste = JSON.parse(readFileSync(dossier + 'MANIFEST.json', 'utf8'));
const parId = new Map(manifeste.modeles.map((m) => [m.id, m]));
const codes = new Map(Object.entries(PALETTE).map(([n, c]) => [c.toLowerCase(), n]));

const demandes = process.argv.slice(2);
const ids = demandes.length ? demandes : readdirSync(dossier).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)).sort();

function hexDe(c) {
  return '#' + c.getHexString(); // getHexString convertit déjà de l'espace linéaire vers sRGB
}

function proche(hex) {
  if (codes.has(hex)) return codes.get(hex);
  // tolérance d'arrondi 8 bits → flottant → 8 bits
  const a = new THREE.Color(hex);
  for (const [code, nom] of codes) {
    const b = new THREE.Color(code);
    if (Math.abs(a.r - b.r) < 0.006 && Math.abs(a.g - b.g) < 0.006 && Math.abs(a.b - b.b) < 0.006) return nom;
  }
  return null;
}

let erreurs = 0;
const resultats = {};
for (const id of ids) {
  const chemin = dossier + id + '.glb';
  if (!existsSync(chemin)) { console.log(`${id} : pas de .glb`); erreurs++; continue; }
  const octets = readFileSync(chemin);
  const tampon = octets.buffer.slice(octets.byteOffset, octets.byteOffset + octets.byteLength);
  const gltf = await new Promise((ok, ko) => new GLTFLoader().parse(tampon, '', ok, ko));
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  const boite = new THREE.Box3().setFromObject(scene);
  const t = boite.getSize(new THREE.Vector3());
  let triangles = 0, maillages = 0;
  const materiaux = new Set();
  const couleurs = new Set();
  const horsPalette = new Set();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    maillages++;
    const g = o.geometry;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    for (const m of [o.material].flat()) {
      materiaux.add(m.name || m.uuid);
      if (m.metalness > 0) horsPalette.add(`${m.name} métallique`);
      if (m.map) horsPalette.add(`${m.name} texture`);
      const base = hexDe(m.color);
      if (!g.attributes.color) {
        const nom = proche(base);
        couleurs.add(nom ?? base);
        if (!nom) horsPalette.add(base);
      } else if (base !== '#ffffff') horsPalette.add(`${m.name} : base ${base} sous couleurs de sommets`);
    }
    if (g.attributes.color) {
      const c = g.attributes.color;
      for (let i = 0; i < c.count; i++) {
        const hex = hexDe(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)));
        const nom = proche(hex);
        couleurs.add(nom ?? hex);
        if (!nom) horsPalette.add(hex);
      }
    }
  });
  const fiche = parId.get(id);
  const ecarts = [];
  if (!fiche) ecarts.push('absent du manifeste');
  else {
    for (const [d, v] of [['largeur', t.x], ['hauteur', t.y], ['profondeur', t.z]]) {
      const r = v / fiche.taille[d];
      if (r < 0.9 || r > 1.1) ecarts.push(`${d} ${v.toFixed(3)} m / ${fiche.taille[d]} (${Math.round(r * 100)} %)`);
    }
    if (triangles > fiche.budgetPolygones) ecarts.push(`${triangles} triangles > budget ${fiche.budgetPolygones}`);
    const anims = gltf.animations.map((a) => a.name).sort();
    const voulues = [...fiche.animations].sort();
    if (JSON.stringify(anims) !== JSON.stringify(voulues)) ecarts.push(`animations ${JSON.stringify(anims)} ≠ ${JSON.stringify(voulues)}`);
  }
  if (horsPalette.size) ecarts.push(`hors palette : ${[...horsPalette].join(', ')}`);
  const fmt = (v) => v.toFixed(3);
  console.log(`${ecarts.length ? '✗' : '✓'} ${id.padEnd(22)} ${String(triangles).padStart(4)} tri, ${maillages} maill., ${materiaux.size} mat. `
    + `taille ${fmt(t.x)}×${fmt(t.y)}×${fmt(t.z)}  min y ${fmt(boite.min.y)}  x[${fmt(boite.min.x)},${fmt(boite.max.x)}] z[${fmt(boite.min.z)},${fmt(boite.max.z)}]`
    + `  ${(octets.length / 1024).toFixed(1)} Ko  [${[...couleurs].join(', ')}]${gltf.animations.length ? '  anim : ' + gltf.animations.map((a) => `${a.name} ${a.duration.toFixed(2)} s`).join(', ') : ''}`);
  for (const e of ecarts) console.log('    → ' + e);
  if (ecarts.length) erreurs++;
  resultats[id] = { triangles, octets: octets.length };
}
console.log(`\n${ids.length} modèles, ${erreurs} avec écart. Total ${(Object.values(resultats).reduce((s, r) => s + r.octets, 0) / 1024).toFixed(1)} Ko.`);
process.exitCode = erreurs ? 1 : 0;
