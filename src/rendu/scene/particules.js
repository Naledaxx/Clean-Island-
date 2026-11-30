// Petites particules low poly (tétraèdres) : gerbe de sable et de débris au
// ramassage. Un seul InstancedMesh, réserve d'instances recyclées.
// Purement visuel.

import * as THREE from 'three';

const CAPACITE = 260;
const GRAVITE = 9;

export function creerParticules(scene) {
  const geo = new THREE.TetrahedronGeometry(0.045, 0);
  const mat = new THREE.MeshLambertMaterial({ flatShading: true });
  const im = new THREE.InstancedMesh(geo, mat, CAPACITE);
  im.name = 'particules';
  im.frustumCulled = false;
  im.count = 0;
  const blanc = new THREE.Color('#ffffff');
  for (let i = 0; i < CAPACITE; i++) im.setColorAt(i, blanc);
  scene.add(im);

  const parts = []; // { p, v, rot, vr, vie, duree, taille }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  const c = new THREE.Color();

  return {
    /** Gerbe de `n` particules au point `pos`, aux couleurs données. */
    emettre(pos, couleurs, n = 10) {
      for (let k = 0; k < n; k++) {
        if (parts.length >= CAPACITE) parts.shift();
        const a = Math.random() * Math.PI * 2;
        const v = 0.8 + Math.random() * 1.6;
        parts.push({
          p: new THREE.Vector3(pos.x, pos.y + 0.05, pos.z),
          v: new THREE.Vector3(Math.cos(a) * v, 1.6 + Math.random() * 1.8, Math.sin(a) * v),
          rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
          vr: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
          vie: 0,
          duree: 0.45 + Math.random() * 0.35,
          taille: 0.6 + Math.random() * 0.9,
          couleur: couleurs[k % couleurs.length],
        });
      }
    },
    mettreAJour(dt) {
      if (!parts.length && im.count === 0) return;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.vie += dt;
        if (p.vie >= p.duree) { parts.splice(i, 1); continue; }
        p.v.y -= GRAVITE * dt;
        p.p.addScaledVector(p.v, dt);
        p.rot.addScaledVector(p.vr, dt);
      }
      parts.forEach((p, i) => {
        const f = 1 - p.vie / p.duree;
        e.set(p.rot.x, p.rot.y, p.rot.z);
        q.setFromEuler(e);
        s.setScalar(p.taille * (0.3 + 0.7 * f));
        im.setMatrixAt(i, m.compose(p.p, q, s));
        im.setColorAt(i, c.set(p.couleur));
      });
      im.count = parts.length;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    },
  };
}
