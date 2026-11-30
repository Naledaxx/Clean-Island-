// Ciel dégradé, soleil, lumières douces et mer animée low poly.

import * as THREE from 'three';

export function creerEnvironnement(scene, qualite = 'moyenne') {
  // --- Ciel : sphère avec dégradé vertical ---
  const ciel = new THREE.Mesh(
    new THREE.SphereGeometry(900, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        haut: { value: new THREE.Color('#3f9fe0') },
        horizon: { value: new THREE.Color('#cfefff') },
        soleilDir: { value: new THREE.Vector3(0.4, 0.55, -0.7).normalize() },
      },
      vertexShader: `varying vec3 vDir;
        void main(){ vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 haut; uniform vec3 horizon; uniform vec3 soleilDir; varying vec3 vDir;
        void main(){ float h = clamp(vDir.y, 0.0, 1.0);
          vec3 c = mix(horizon, haut, pow(h, 0.6));
          float s = max(dot(normalize(vDir), soleilDir), 0.0);
          c += vec3(1.0, 0.92, 0.7) * (pow(s, 400.0) * 1.2 + pow(s, 12.0) * 0.18);
          gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  ciel.name = 'ciel';
  scene.add(ciel);
  scene.fog = new THREE.Fog('#cfefff', 90, 420);

  // --- Lumières douces ---
  scene.add(new THREE.HemisphereLight('#dff4ff', '#e6cf96', 1.25));
  const soleil = new THREE.DirectionalLight('#fff3d6', 1.9);
  soleil.position.set(40, 60, -70);
  if (qualite !== 'basse') {
    soleil.castShadow = true;
    const t = qualite === 'haute' ? 2048 : 1024;
    soleil.shadow.mapSize.set(t, t);
    const c = soleil.shadow.camera;
    c.left = -45; c.right = 45; c.top = 45; c.bottom = -45; c.near = 1; c.far = 220;
    soleil.shadow.bias = -0.0008;
  }
  scene.add(soleil, soleil.target);

  // --- Mer : grille low poly animée sur le CPU ---
  const seg = { basse: 40, moyenne: 64, haute: 90 }[qualite] ?? 64;
  const geoMer = new THREE.PlaneGeometry(700, 700, seg, seg);
  geoMer.rotateX(-Math.PI / 2);
  const base = Float32Array.from(geoMer.attributes.position.array);
  const mer = new THREE.Mesh(
    geoMer,
    new THREE.MeshPhongMaterial({
      color: '#2f9fd0', emissive: '#0b3550', specular: '#bfefff', shininess: 60,
      flatShading: true, transparent: true, opacity: 0.86,
    }),
  );
  mer.name = 'mer';
  mer.receiveShadow = qualite !== 'basse';
  scene.add(mer);

  let temps = 0;
  return {
    soleil,
    mettreAJour(dt, positionJoueur) {
      temps += dt;
      const pos = geoMer.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], z = base[i * 3 + 2];
        pos.setY(i, Math.sin(x * 0.08 + temps * 1.1) * 0.18 + Math.cos(z * 0.11 + temps * 0.8) * 0.16);
      }
      pos.needsUpdate = true;
      geoMer.computeVertexNormals();
      // Le ciel et l'ombre suivent le joueur.
      ciel.position.copy(positionJoueur);
      soleil.position.set(positionJoueur.x + 40, 60, positionJoueur.z - 70);
      soleil.target.position.set(positionJoueur.x, 0, positionJoueur.z);
    },
  };
}
