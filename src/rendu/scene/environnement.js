// Ambiance 3D : ciel en dégradé avec soleil, nuages low poly, lumières
// chaudes, brume de distance, mer animée (couleur selon la profondeur,
// transparence, petites vagues) et écume au bord de l'île.
// Purement visuel : ne lit ni ne modifie l'état du jeu.

import * as THREE from 'three';
import { PALETTE, LUMIERE } from '../theme.js';
import { hauteur, rayonMaxActif } from './terrain.js';

const c = (hex) => new THREE.Color(hex);

// Même formule de vagues pour la mer (CPU) et l'écume (GPU) : elles bougent ensemble.
const VAGUES = { ax: 0.08, vx: 1.1, hx: 0.16, az: 0.11, vz: 0.8, hz: 0.14 };
function vague(x, z, t) {
  return Math.sin(x * VAGUES.ax + t * VAGUES.vx) * VAGUES.hx + Math.cos(z * VAGUES.az + t * VAGUES.vz) * VAGUES.hz;
}

const REGLAGES = {
  basse: { ombres: false, carteOmbre: 512, nuages: 6, anneauxMer: 34, secteursMer: 64, pixelMax: 1 },
  moyenne: { ombres: true, carteOmbre: 1024, nuages: 12, anneauxMer: 46, secteursMer: 96, pixelMax: 1.25 },
  haute: { ombres: true, carteOmbre: 2048, nuages: 18, anneauxMer: 60, secteursMer: 128, pixelMax: 2 },
};

// ---------------------------------------------------------------- ciel
function creerCiel() {
  const soleilDir = new THREE.Vector3(...LUMIERE.soleilDirection).normalize();
  const ciel = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        zenith: { value: c(PALETTE.cielZenith) },
        horizon: { value: c(PALETTE.cielHorizon) },
        brume: { value: c(PALETTE.brume) },
        soleilCouleur: { value: c(PALETTE.soleil) },
        soleilDir: { value: soleilDir },
      },
      vertexShader: `varying vec3 vDir;
        void main(){ vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 zenith; uniform vec3 horizon; uniform vec3 brume;
        uniform vec3 soleilCouleur; uniform vec3 soleilDir; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(horizon, zenith, pow(h, 0.55));
          col = mix(brume, col, smoothstep(-0.02, 0.12, d.y));       // brume sur l'horizon
          float s = max(dot(d, soleilDir), 0.0);
          col += soleilCouleur * (pow(s, 900.0) * 1.6 + pow(s, 60.0) * 0.25 + pow(s, 6.0) * 0.12);
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  ciel.name = 'ciel';
  ciel.renderOrder = -1;
  return { ciel, soleilDir };
}

// ---------------------------------------------------------------- nuages
function creerNuages(nombreMax) {
  const groupe = new THREE.Group();
  groupe.name = 'nuages';
  const mat = new THREE.MeshLambertMaterial({
    color: PALETTE.nuage, emissive: PALETTE.nuageOmbre, emissiveIntensity: 0.55, flatShading: true, fog: false,
  });
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const alea = (n) => { const x = Math.sin(n * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < nombreMax; i++) {
    const nuage = new THREE.Group();
    const bouts = 3 + Math.floor(alea(i) * 3);
    for (let k = 0; k < bouts; k++) {
      const m = new THREE.Mesh(geo, mat);
      const t = 5 + alea(i * 7 + k) * 7;
      m.scale.set(t * 1.4, t * 0.75, t);
      m.position.set((k - bouts / 2) * 9 + alea(i + k * 3) * 5, alea(k + i * 5) * 4, alea(i * 3 + k) * 8 - 4);
      nuage.add(m);
    }
    const angle = alea(i + 100) * Math.PI * 2;
    const distance = 140 + alea(i + 200) * 320;
    nuage.position.set(Math.cos(angle) * distance, 75 + alea(i + 300) * 45, Math.sin(angle) * distance);
    nuage.rotation.y = alea(i + 400) * Math.PI;
    nuage.userData.vitesse = 1.2 + alea(i + 500) * 1.8;
    groupe.add(nuage);
  }
  return groupe;
}

// ---------------------------------------------------------------- mer
// Grille polaire : dense près de l'île (vagues et couleurs fines), large au loin.
function creerMer(anneaux, secteurs) {
  const rayons = [];
  for (let i = 0; i <= anneaux; i++) rayons.push(25 + 675 * (i / anneaux) ** 2.2);
  const positions = [];
  const couleurs = [];
  const col = new THREE.Color();
  const lagon = c(PALETTE.lagon), clair = c(PALETTE.oceanClair), moyen = c(PALETTE.ocean), profond = c(PALETTE.oceanProfond);
  for (const r of rayons) {
    for (let j = 0; j < secteurs; j++) {
      const a = (j / secteurs) * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      positions.push(x, 0, z);
      // Couleur selon la profondeur du fond (lagon clair près du bord) puis le large.
      const profondeur = Math.max(0, -hauteur(x, z));
      if (profondeur < 1.2) col.copy(lagon).lerp(clair, profondeur / 1.2);
      else col.copy(clair).lerp(moyen, Math.min(1, (profondeur - 1.2) / 2));
      col.lerp(profond, THREE.MathUtils.smoothstep(r, 95, 320));
      couleurs.push(col.r, col.g, col.b);
    }
  }
  const index = [];
  for (let i = 0; i < anneaux; i++) {
    for (let j = 0; j < secteurs; j++) {
      const a = i * secteurs + j, b = i * secteurs + ((j + 1) % secteurs);
      const d = (i + 1) * secteurs + j, e = (i + 1) * secteurs + ((j + 1) % secteurs);
      index.push(a, b, d, b, e, d); // sens antihoraire vu du dessus : faces tournées vers le ciel
    }
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(couleurs, 3));
  geo.setIndex(index);
  geo = geo.toNonIndexed(); // facettes nettes (low poly)
  const base = Float32Array.from(geo.attributes.position.array);
  const mer = new THREE.Mesh(
    geo,
    new THREE.MeshPhongMaterial({
      vertexColors: true, specular: PALETTE.reflet, shininess: 70, flatShading: true,
      transparent: true, opacity: 0.84, depthWrite: false,
    }),
  );
  mer.name = 'mer';
  mer.renderOrder = 1;
  return {
    mer,
    animer(t) {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, vague(base[i * 3], base[i * 3 + 2], t));
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

// ---------------------------------------------------------------- écume
// Bande qui suit le rivage (trouvé par dichotomie le long de rayons), animée
// par un shader : lignes d'écume qui avancent vers la plage puis s'effacent.
function rayonRivage(angle) {
  // Depuis le large vers l'intérieur : premier point émergé (les mares intérieures sont ignorées).
  const c = Math.cos(angle), sn = Math.sin(angle);
  let dehors = rayonMaxActif();
  while (dehors > 12 && hauteur(c * (dehors - 2), sn * (dehors - 2)) <= 0) dehors -= 2;
  let dedans = Math.max(10, dehors - 2);
  for (let k = 0; k < 20; k++) {
    const m = (dedans + dehors) / 2;
    if (hauteur(Math.cos(angle) * m, Math.sin(angle) * m) > 0) dedans = m;
    else dehors = m;
  }
  return dedans;
}

function creerEcume(segments) {
  const positions = [], bords = [], angles = [];
  const LARGEUR_TERRE = 1.2, LARGEUR_MER = 3.5;
  for (let j = 0; j <= segments; j++) {
    const a = (j / segments) * Math.PI * 2;
    const r = rayonRivage(a);
    for (const [dr, bord] of [[-LARGEUR_TERRE, 0], [LARGEUR_MER, 1]]) {
      positions.push(Math.cos(a) * (r + dr), 0, Math.sin(a) * (r + dr));
      bords.push(bord);
      angles.push(a);
    }
  }
  const index = [];
  for (let j = 0; j < segments; j++) {
    const a = j * 2, b = a + 1, d = a + 2, e = a + 3;
    index.push(a, d, b, d, e, b); // faces tournées vers le ciel
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('bord', new THREE.Float32BufferAttribute(bords, 1));
  geo.setAttribute('angle', new THREE.Float32BufferAttribute(angles, 1));
  geo.setIndex(index);
  const materiau = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { temps: { value: 0 }, couleur: { value: c(PALETTE.ecume) } },
    ]),
    vertexShader: `attribute float bord; attribute float angle; uniform float temps;
      varying float vBord; varying float vAngle;
      #include <fog_pars_vertex>
      void main(){
        vBord = bord; vAngle = angle;
        vec3 p = position;
        p.y = sin(p.x * ${VAGUES.ax} + temps * ${VAGUES.vx}) * ${VAGUES.hx}
            + cos(p.z * ${VAGUES.az} + temps * ${VAGUES.vz}) * ${VAGUES.hz} + 0.035;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float temps; uniform vec3 couleur; varying float vBord; varying float vAngle;
      #include <fog_pars_fragment>
      void main(){
        float bruit = sin(vAngle * 37.0) * 0.5 + sin(vAngle * 91.0 + 1.7) * 0.25;
        float vagues = fract(vBord * 2.2 + temps * 0.18 + bruit * 0.08);   // lignes qui avancent
        float ligne = smoothstep(0.80, 0.95, vagues) * (1.0 - smoothstep(0.95, 1.0, vagues));
        float rivage = 1.0 - smoothstep(0.18, 0.34, vBord);               // écume collée au sable
        float a = max(ligne * (1.0 - vBord) * 0.9, rivage * (0.65 + 0.25 * sin(temps * 1.3 + vAngle * 13.0)));
        gl_FragColor = vec4(couleur, a * 0.85);
        #include <fog_fragment>
      }`,
  });
  const ecume = new THREE.Mesh(geo, materiau);
  ecume.name = 'ecume';
  ecume.renderOrder = 2;
  return { ecume, materiau };
}

// ---------------------------------------------------------------- assemblage
export function creerEnvironnement(scene, renderer, qualite = 'moyenne') {
  const reg = REGLAGES[qualite] ?? REGLAGES.moyenne;
  scene.background = c(PALETTE.brume);
  scene.fog = new THREE.FogExp2(PALETTE.brume, LUMIERE.brouillardDensite);

  const { ciel, soleilDir } = creerCiel();
  scene.add(ciel);

  // Lumières : ciel chaud + rebond du sable + soleil avec ombres douces.
  scene.add(new THREE.HemisphereLight(LUMIERE.hemisphereCiel, LUMIERE.hemisphereSol, LUMIERE.hemisphereIntensite));
  scene.add(new THREE.AmbientLight(LUMIERE.ambianteCouleur, LUMIERE.ambianteIntensite));
  const soleil = new THREE.DirectionalLight(LUMIERE.soleilCouleur, LUMIERE.soleilIntensite);
  const cam = soleil.shadow.camera;
  cam.left = -45; cam.right = 45; cam.top = 45; cam.bottom = -45; cam.near = 1; cam.far = 260;
  soleil.shadow.bias = -0.0006;
  soleil.shadow.normalBias = 0.03;
  soleil.shadow.radius = 4; // bords adoucis
  scene.add(soleil, soleil.target);

  const nuages = creerNuages(REGLAGES.haute.nuages);
  scene.add(nuages);

  let mer = creerMer(reg.anneauxMer, reg.secteursMer);
  scene.add(mer.mer);
  // L'écume suit le rivage de l'île active (aucune en pleine mer).
  let { ecume, materiau: matEcume } = creerEcume(360);
  scene.add(ecume);
  ecume.visible = hauteur(0, 0) > 0;

  function appliquerQualite(q) {
    const r = REGLAGES[q] ?? REGLAGES.moyenne;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, r.pixelMax));
    const changeOmbres = renderer.shadowMap.enabled !== r.ombres;
    renderer.shadowMap.enabled = r.ombres;
    soleil.castShadow = r.ombres;
    if (r.ombres && soleil.shadow.mapSize.x !== r.carteOmbre) {
      soleil.shadow.mapSize.set(r.carteOmbre, r.carteOmbre);
      soleil.shadow.map?.dispose();
      soleil.shadow.map = null;
    }
    if (changeOmbres) scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    nuages.children.forEach((n, i) => { n.visible = i < r.nuages; });
    if (mer.anneaux !== r.anneauxMer) {
      scene.remove(mer.mer);
      mer.mer.geometry.dispose();
      mer = creerMer(r.anneauxMer, r.secteursMer);
      mer.anneaux = r.anneauxMer;
      scene.add(mer.mer);
    }
  }
  mer.anneaux = reg.anneauxMer;
  appliquerQualite(qualite);
  let reglageMer = reg;

  /** Changement d'île (ou départ en mer) : couleurs de l'eau et écume recalculées. */
  function changerIle() {
    scene.remove(mer.mer);
    mer.mer.geometry.dispose();
    const anneaux = mer.anneaux;
    const r = Object.values(REGLAGES).find((x) => x.anneauxMer === anneaux) ?? reglageMer;
    mer = creerMer(r.anneauxMer, r.secteursMer);
    mer.anneaux = r.anneauxMer;
    scene.add(mer.mer);
    scene.remove(ecume);
    ecume.geometry.dispose();
    ({ ecume, materiau: matEcume } = creerEcume(360));
    ecume.visible = hauteur(0, 0) > 0;
    scene.add(ecume);
    // Pleine mer : eau opaque (pas de fond visible au travers).
    const pleineMer = hauteur(0, 0) < 0;
    mer.mer.material.transparent = !pleineMer;
    mer.mer.material.opacity = pleineMer ? 1 : 0.84;
    mer.mer.material.depthWrite = pleineMer;
    mer.mer.material.needsUpdate = true;
  }

  let temps = 0;
  return {
    soleil,
    appliquerQualite,
    changerIle,
    mettreAJour(dt, positionJoueur) {
      temps += dt;
      mer.animer(temps);
      matEcume.uniforms.temps.value = temps;
      for (const n of nuages.children) {
        n.position.x += n.userData.vitesse * dt;
        if (n.position.x - positionJoueur.x > 480) n.position.x -= 960; // les nuages font le tour
      }
      // Le ciel suit le joueur ; la zone d'ombre aussi.
      ciel.position.copy(positionJoueur);
      soleil.position.set(positionJoueur.x + soleilDir.x * 120, soleilDir.y * 120, positionJoueur.z + soleilDir.z * 120);
      soleil.target.position.set(positionJoueur.x, 0, positionJoueur.z);
    },
  };
}
