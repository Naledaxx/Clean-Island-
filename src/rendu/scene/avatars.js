// Avatars des autres joueurs (multijoueur) : modèle « joueur » (forme provisoire si le
// .glb manque), anneau et pseudo à la couleur du joueur, mouvement lissé entre les
// positions reçues (10 par seconde). Lecture seule : rien ici ne modifie l'état.

import * as THREE from 'three';
import { obtenirModele } from '../modeles/chargeur.js';
import { PALETTE } from '../theme.js';
import { hauteurAffichee as hauteur } from './terrain.js';

const COULEURS = [PALETTE.joueur0, PALETTE.joueur1, PALETTE.joueur2, PALETTE.joueur3];
const OUBLI = 2; // secondes sans nouvelle position : l'avatar disparaît
const LISSAGE = 10; // plus grand = suit plus vite

/** Étiquette (sprite) avec le pseudo, dessinée sur un petit canvas. */
function etiquette(texte, couleur) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const g = canvas.getContext('2d');
  g.font = '900 30px Nunito, sans-serif';
  const l = Math.min(240, g.measureText(texte).width + 28);
  g.fillStyle = PALETTE.nuit;
  g.globalAlpha = 0.72;
  g.beginPath();
  g.roundRect((256 - l) / 2, 10, l, 44, 22);
  g.fill();
  g.globalAlpha = 1;
  g.fillStyle = couleur;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(texte, 128, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sprite.scale.set(1.6, 0.4, 1);
  sprite.renderOrder = 10;
  return sprite;
}

export function creerAvatars(scene) {
  const avatars = new Map(); // id → { groupe, corps, cible, lacet, vu, pas }
  let temps = 0;

  function creer(id, pseudo, couleurIndex) {
    const couleur = COULEURS[couleurIndex] ?? PALETTE.blancCasse;
    const groupe = new THREE.Group();
    groupe.name = `avatar_${id}`;
    const corps = obtenirModele('joueur');
    groupe.add(corps);
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 20), new THREE.MeshBasicMaterial({ color: couleur }));
    anneau.rotation.x = Math.PI / 2;
    anneau.position.y = 1.98;
    groupe.add(anneau);
    const nom = etiquette(pseudo, couleur);
    nom.position.y = 2.35;
    groupe.add(nom);
    scene.add(groupe);
    return { groupe, corps, anneau, nom, pseudo, couleurIndex, cible: null, lacet: 0, vu: temps, pas: 0 };
  }

  function retirer(id) {
    const a = avatars.get(id);
    if (!a) return;
    scene.remove(a.groupe);
    a.nom.material.map.dispose();
    a.nom.material.dispose();
    avatars.delete(id);
  }

  return {
    /** Positions reçues de l'hôte ; `joueurs` = liste publique (pseudo, couleur). */
    maj(liste, joueurs) {
      for (const p of liste) {
        const info = joueurs.find((j) => j.id === p.id);
        if (!info) continue;
        let a = avatars.get(p.id);
        if (a && (a.pseudo !== info.pseudo || a.couleurIndex !== info.couleur)) { retirer(p.id); a = null; }
        if (!a) {
          a = creer(p.id, info.pseudo, info.couleur);
          a.groupe.position.set(p.x, hauteur(p.x, p.z), p.z); // première fois : directement à sa place
          a.lacet = p.lacet;
          avatars.set(p.id, a);
        }
        a.cible = { x: p.x, z: p.z, lacet: p.lacet };
        a.vu = temps;
      }
    },
    /** Lissage du mouvement, petit balancement de marche ; oubli des joueurs partis. */
    animer(dt) {
      temps += dt;
      const k = 1 - Math.exp(-dt * LISSAGE);
      for (const [id, a] of avatars) {
        if (temps - a.vu > OUBLI) { retirer(id); continue; }
        if (!a.cible) continue;
        const g = a.groupe.position;
        const avant = { x: g.x, z: g.z };
        g.x += (a.cible.x - g.x) * k;
        g.z += (a.cible.z - g.z) * k;
        const vitesse = Math.hypot(g.x - avant.x, g.z - avant.z) / Math.max(dt, 1e-3);
        a.pas += dt * Math.min(12, vitesse * 2.2);
        g.y = hauteur(g.x, g.z) + (vitesse > 0.3 ? Math.abs(Math.sin(a.pas)) * 0.06 : 0);
        let d = a.cible.lacet - a.lacet;
        d = Math.atan2(Math.sin(d), Math.cos(d)); // par le plus court chemin
        a.lacet += d * k;
        a.corps.rotation.y = a.lacet;
        a.anneau.rotation.z = temps * 1.5;
      }
    },
    /** Changement d'île ou traversée : plus personne autour. */
    vider() { for (const id of [...avatars.keys()]) retirer(id); },
    compter: () => avatars.size,
  };
}
