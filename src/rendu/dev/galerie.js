// MODE DÉVELOPPEUR — Galerie des modèles (touche F3).
// Affiche tous les modèles du manifeste côte à côte, rangés par catégorie,
// avec leur identifiant, leur source (GLB ou provisoire), leur taille mesurée
// et, en filaire, la boîte de la taille attendue par MANIFEST.json.
// Sert à vérifier les modèles Blender. Ne touche pas à l'état du jeu.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { obtenirModele, infosModele, listeManifeste } from '../modeles/chargeur.js';
import { PALETTE } from '../theme.js';

const ECART = 1.6; // mètres entre deux modèles
const NOMS_CATEGORIES = {
  bateau: 'Bateau', outil: 'Outils', automatisation: 'Automatisation', shop: 'Shops', exploration: 'Exploration',
  dechet: 'Déchets', decor: 'Décor', mini_ile: 'Mini-îles',
};

function f(x) { return x.toFixed(2).replace('.', ','); }

export function creerGalerie(renderer) {
  const conteneur = document.getElementById('galerie');
  const liste = document.getElementById('galerie-liste');
  const resume = document.getElementById('galerie-resume');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.brume);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 2000);
  const controles = new OrbitControls(camera, renderer.domElement);
  controles.enabled = false;
  controles.enableDamping = true;

  const etiquettes = new CSS2DRenderer();
  etiquettes.domElement.className = 'galerie-etiquettes';
  conteneur.appendChild(etiquettes.domElement);

  scene.add(new THREE.HemisphereLight('#ffffff', PALETTE.sableFond, 1.6));
  const soleil = new THREE.DirectionalLight('#ffffff', 1.6);
  soleil.position.set(30, 60, 40);
  scene.add(soleil);

  const melangeurs = [];
  const objetsEtiquettes = [];
  const positions = new Map(); // id → { centre, rayon }
  let construite = false;
  let actif = false;

  function construire() {
    construite = true;
    const modeles = listeManifeste();
    const parCategorie = new Map();
    for (const m of modeles) {
      if (!parCategorie.has(m.categorie)) parCategorie.set(m.categorie, []);
      parCategorie.get(m.categorie).push(m);
    }
    let z = 0;
    let largeurMax = 0;
    let nbGlb = 0;
    liste.innerHTML = '';
    for (const [categorie, fiches] of parCategorie) {
      const titre = document.createElement('div');
      titre.className = 'galerie-categorie';
      titre.textContent = NOMS_CATEGORIES[categorie] ?? categorie;
      liste.appendChild(titre);

      const profondeurRangee = Math.max(...fiches.map((m) => m.taille.profondeur));
      let x = 0;
      for (const fiche of fiches) {
        const objet = obtenirModele(fiche.id);
        const info = infosModele(fiche.id);
        if (info.source === 'glb') nbGlb++;
        const t = fiche.taille;
        objet.position.set(x + t.largeur / 2, 0, z + profondeurRangee / 2);
        scene.add(objet);

        // Boîte de la taille attendue (manifeste), posée sur le bas réel du modèle.
        const boite = new THREE.Box3().setFromObject(objet);
        const attendue = new THREE.Box3(
          new THREE.Vector3(objet.position.x - t.largeur / 2, boite.min.y, objet.position.z - t.profondeur / 2),
          new THREE.Vector3(objet.position.x + t.largeur / 2, boite.min.y + t.hauteur, objet.position.z + t.profondeur / 2),
        );
        scene.add(new THREE.Box3Helper(attendue, new THREE.Color(PALETTE.vert)));

        // Étiquette
        const ecarts = ['largeur', 'hauteur', 'profondeur'].filter((d) => Math.abs(info.taille[d] / t[d] - 1) > 0.35);
        const div = document.createElement('div');
        div.className = `galerie-etiquette ${info.source}${ecarts.length ? ' ecart' : ''}`;
        div.innerHTML = `<b>${fiche.id}</b><span>${fiche.nom}</span>` +
          `<span class="src">forme : ${info.source === 'glb' ? 'GLB' : 'provisoire'} · statut : ${fiche.statut}</span>` +
          `<span>${f(info.taille.largeur)} × ${f(info.taille.hauteur)} × ${f(info.taille.profondeur)} m</span>` +
          (ecarts.length ? `<span class="alerte">≠ manifeste : ${ecarts.join(', ')}</span>` : '') +
          (info.erreur ? `<span class="alerte">${info.erreur}</span>` : '');
        const etiquette = new CSS2DObject(div);
        etiquette.position.set(objet.position.x, boite.max.y + 0.15 + Math.min(1, t.hauteur * 0.1), objet.position.z);
        etiquette.userData.portee = Math.max(14, Math.max(t.largeur, t.hauteur, t.profondeur) * 5);
        scene.add(etiquette);
        objetsEtiquettes.push(etiquette);

        // Animations du .glb : jouées en boucle pour vérification.
        if (objet.userData.animations?.length) {
          const mel = new THREE.AnimationMixer(objet);
          for (const clip of objet.userData.animations) mel.clipAction(clip).play();
          melangeurs.push(mel);
        }

        const centre = new THREE.Vector3(objet.position.x, (boite.min.y + boite.max.y) / 2, objet.position.z);
        positions.set(fiche.id, { centre, rayon: Math.max(t.largeur, t.hauteur, t.profondeur) });
        const bouton = document.createElement('button');
        bouton.className = `galerie-lien ${info.source}`;
        bouton.textContent = fiche.id;
        bouton.addEventListener('click', () => viser(fiche.id));
        liste.appendChild(bouton);

        x += t.largeur + ECART;
      }
      largeurMax = Math.max(largeurMax, x);
      z += profondeurRangee + ECART * 3;
    }
    const sol = new THREE.GridHelper(Math.ceil(Math.max(largeurMax, z) + 20), Math.ceil(Math.max(largeurMax, z) + 20), PALETTE.sombre, PALETTE.beton);
    sol.position.set(largeurMax / 2, -0.001, z / 2);
    scene.add(sol);
    resume.textContent = `${modeles.length} modèles · ${nbGlb} GLB · ${modeles.length - nbGlb} provisoires · grille de 1 m · boîte verte = taille du manifeste`;
    camera.position.set(largeurMax * 0.25, 18, z + 14);
    controles.target.set(largeurMax * 0.25, 0, z * 0.45);
  }

  function viser(id) {
    const p = positions.get(id);
    if (!p) return;
    controles.target.copy(p.centre);
    const d = Math.max(1.2, p.rayon * 2.2);
    camera.position.set(p.centre.x + d * 0.6, p.centre.y + d * 0.45, p.centre.z + d);
  }

  function redimensionner() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    etiquettes.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', redimensionner);

  return {
    get actif() { return actif; },
    ouvrir() {
      if (!construite) construire();
      actif = true;
      controles.enabled = true;
      conteneur.classList.remove('cache');
      redimensionner();
    },
    fermer() {
      actif = false;
      controles.enabled = false;
      conteneur.classList.add('cache');
    },
    viser,
    rendre(dt) {
      controles.update();
      for (const m of melangeurs) m.update(dt);
      // Étiquettes lisibles : seules celles des modèles proches de la caméra sont affichées.
      for (const e of objetsEtiquettes) e.visible = camera.position.distanceTo(e.position) < e.userData.portee;
      renderer.render(scene, camera);
      etiquettes.render(scene, camera);
    },
  };
}
