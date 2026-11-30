// Placement du décor de l'île du village (palmiers, rochers, cabanes, quai).
// Les modèles sont demandés par identifiant : le décor ne connaît pas leur forme.
// Renvoie aussi les obstacles (cercles) utilisés pour les collisions.

import { obtenirModele } from '../modeles/chargeur.js';
import { hauteurAffichee as hauteur, zoneA } from './terrain.js';

function hasard(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function creerDecor(scene) {
  const obstacles = [];

  function poser(id, x, z, rotation = 0, echelle = 1, rayon = 0) {
    const o = obtenirModele(id);
    o.position.set(x, hauteur(x, z), z);
    o.rotation.y = rotation;
    o.scale.setScalar(echelle);
    scene.add(o);
    if (rayon > 0) obstacles.push({ x, z, rayon: rayon * echelle });
    return o;
  }

  // Palmiers sur les dunes et le haut de plage.
  let poses = 0;
  for (let i = 0; poses < 34 && i < 400; i++) {
    const a = hasard(i) * Math.PI * 2;
    const d = 8 + hasard(i + 50) * 42;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const zone = zoneA(x, z);
    if (zone !== 'dune' && !(zone === 'sable' && hauteur(x, z) > 1)) continue;
    if (Math.hypot(x, z - 40) < 5) continue; // dégager le point de départ
    poser('decor_palmier', x, z, hasard(i + 9) * 6.28, 0.8 + hasard(i + 3) * 0.5, 0.35);
    poses++;
  }

  // Rochers dans le secteur est.
  poses = 0;
  for (let i = 0; poses < 26 && i < 400; i++) {
    const a = -0.7 + hasard(i + 700) * 1.2;
    const d = 38 + hasard(i + 800) * 26;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (zoneA(x, z) !== 'rochers') continue;
    poser('decor_rocher', x, z, hasard(i) * 6.28, 0.6 + hasard(i + 5) * 1.3, 1.0);
    poses++;
  }

  // Petit village de cabanes au centre-nord.
  const cabanes = [[-10, -6, 0.3], [-2, -12, -0.2], [7, -8, -0.6], [-14, 4, 1.2]];
  for (const [x, z, r] of cabanes) poser('decor_cabane', x, z, r, 1, 2.0);

  // Kiosque (shop de l'île) près du point de départ, face à la mer.
  poser('shop_village', -7, 31, Math.PI, 1, 1.9);

  // Emplacements prévus pour l'automatisation (les modèles apparaissent à l'achat).
  const emplacements = {
    localRepos: { x: 9, z: 29, rotation: Math.PI * 0.9, rayon: 2.4 },
    bacs: { x: -2.5, z: 30.5, rotation: Math.PI, rayon: 1.1 },
  };

  // Quai au sud, vers la mer (point d'arrivée du futur bateau).
  const quai = obtenirModele('decor_quai');
  quai.position.set(-6, 0, 55);
  quai.rotation.y = Math.PI;
  scene.add(quai);

  /** Pose un modèle à un emplacement nommé (une seule fois) ; renvoie l'objet. */
  const dejaPoses = new Map();
  function poserA(nom, id) {
    if (dejaPoses.has(nom)) return dejaPoses.get(nom);
    const e = emplacements[nom];
    const o = poser(id, e.x, e.z, e.rotation, 1, e.rayon);
    dejaPoses.set(nom, o);
    return o;
  }

  return { obstacles, emplacements, poserA };
}
