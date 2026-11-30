// Bénévoles et machines VISIBLES dans le décor de l'île actuelle.
// Lit l'état d'automatisation (nombre d'unités, repos, panne, réserve pleine)
// et anime des modèles demandés au chargeur. Ne modifie jamais l'état : le
// vrai ramassage est calculé par la logique ; ici on montre qui travaille et
// on fait disparaître quelques déchets visibles autour d'eux.

import * as THREE from 'three';
import { obtenirModele } from '../modeles/chargeur.js';
import { hauteurAffichee as hauteur, zoneA, estMarchable } from './terrain.js';
import { capaciteReserve } from '../../logique/automatisation.js';
import { stockInitialZone } from '../../logique/etat.js';

// Purement visuel (pas de l'équilibrage) : combien d'unités on dessine au maximum.
const MAX_VISIBLES = { benevoles: 12, aspirateur: 6, cribleuse: 4 };
const VITESSE = { benevoles: 1.3, aspirateur: 0.9, cribleuse: 1.4 }; // m/s à l'écran
const MODELES = { benevoles: 'benevole', aspirateur: 'aspirateur_plage', cribleuse: 'cribleuse' };

function hasard(n) {
  const x = Math.sin(n * 157.31 + 41.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Point de plage au hasard, dans le secteur de l'île défini par sa recette (decor.js). */
function pointDePlage(plage, graine) {
  for (let i = 0; i < 30; i++) {
    const a = plage.angleMin + hasard(graine + i) * (plage.angleMax - plage.angleMin);
    const d = plage.dMin + hasard(graine * 3 + i) * (plage.dMax - plage.dMin);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (estMarchable(x, z) && zoneA(x, z) !== 'rochers') return new THREE.Vector3(x, 0, z);
  }
  return new THREE.Vector3(0, 0, 36);
}

export function creerAutomatisationVisible(decor, dechets) {
  const scene = decor.groupe; // les unités disparaissent avec l'île
  const { plage, toursMachines, reposSansLocal } = decor.conf;
  const unites = { benevoles: [], aspirateur: [], cribleuse: [] };
  let graine = 1;
  let ramasseVu = null;
  const tmp = new THREE.Vector3();

  function ajouterUnite(type) {
    const objet = obtenirModele(MODELES[type]);
    const u = { type, objet, cible: null, pause: 0, angle: hasard(graine++) * Math.PI * 2, sens: hasard(graine++) < 0.5 ? 1 : -1, graine: graine++ };
    if (type === 'benevoles') {
      const p = pointDePlage(plage, u.graine);
      objet.position.set(p.x, hauteur(p.x, p.z), p.z);
    } else {
      const r = toursMachines[type];
      objet.position.set(Math.cos(u.angle) * r, 0, Math.sin(u.angle) * r);
    }
    scene.add(objet);
    unites[type].push(u);
  }

  function orienter(objet, dx, dz) {
    if (Math.abs(dx) + Math.abs(dz) > 1e-4) objet.rotation.y = Math.atan2(-dx, -dz); // avant = -Z
  }

  /** Déplace vers un point ; renvoie true à l'arrivée. */
  function marcher(u, cible, vitesse, dt) {
    const p = u.objet.position;
    tmp.set(cible.x - p.x, 0, cible.z - p.z);
    const d = tmp.length();
    if (d < 0.4) return true;
    const pas = Math.min(d, vitesse * dt);
    orienter(u.objet, tmp.x, tmp.z);
    p.x += (tmp.x / d) * pas;
    p.z += (tmp.z / d) * pas;
    p.y = hauteur(p.x, p.z);
    return false;
  }

  return {
    mettreAJour(etat, dt, maintenant) {
      const ile = etat.ileActuelle;
      const auto = etat.iles[ile]?.auto;
      if (!auto) return;

      // Bâtiments achetés
      if ((auto.niveaux.local_repos ?? 0) > 0) decor.poserA('localRepos', 'local_repos');
      if ((auto.niveaux.reserve ?? 0) > 0) decor.poserA('bacs', 'poubelle_tri');

      // Autant d'unités visibles que d'unités achetées (avec un plafond d'affichage)
      for (const type of Object.keys(unites)) {
        const voulu = Math.min(auto.niveaux[type] ?? 0, MAX_VISIBLES[type]);
        while (unites[type].length < voulu) ajouterUnite(type);
      }

      const plein = auto.reserve >= capaciteReserve(etat, ile);
      const repos = decor.emplacements.localRepos;
      const pointRepos = (auto.niveaux.local_repos ?? 0) > 0
        ? new THREE.Vector3(repos.x, 0, repos.z - 3.2)
        : new THREE.Vector3(reposSansLocal.x, 0, reposSansLocal.z); // sans local : à l'ombre

      // Bénévoles : vont d'un déchet à l'autre, se penchent pour ramasser, ou se reposent.
      unites.benevoles.forEach((u, i) => {
        const o = u.objet;
        if (auto.enRepos) {
          const place = new THREE.Vector3(pointRepos.x + (i % 4) * 0.9 - 1.3, 0, pointRepos.z - Math.floor(i / 4) * 0.9);
          if (marcher(u, place, VITESSE.benevoles * 1.2, dt)) o.rotation.y = Math.PI; // face à la mer
          o.scale.y = 1;
          u.cible = null;
          return;
        }
        if (plein) { o.scale.y = 1; return; } // réserve pleine : ils attendent qu'on vende
        if (u.pause > 0) { // en train de ramasser : petit penché
          u.pause -= dt;
          o.scale.y = 0.82 + 0.18 * Math.abs(Math.cos(u.pause * 6));
          return;
        }
        o.scale.y = 1;
        if (!u.cible) {
          const dechet = dechets.plusProcheDe(o.position, 9);
          u.cible = dechet ? new THREE.Vector3(dechet.x, 0, dechet.z) : pointDePlage(plage, u.graine += 7);
        }
        if (marcher(u, u.cible, VITESSE.benevoles, dt)) { u.cible = null; u.pause = 1.2 + hasard(u.graine) * 1.2; }
      });

      // Machines : longent la plage (arrêt si panne de carburant ou réserve pleine).
      for (const type of ['aspirateur', 'cribleuse']) {
        for (const u of unites[type]) {
          if (auto.panne || plein) continue;
          const r = toursMachines[type] + Math.sin(u.angle * 3) * 2;
          u.angle += (u.sens * VITESSE[type] * dt) / r;
          const x = Math.cos(u.angle) * r, z = Math.sin(u.angle) * r;
          orienter(u.objet, x - u.objet.position.x, z - u.objet.position.z);
          u.objet.position.set(x, Math.max(0, hauteur(x, z)), z);
        }
      }

      // Faire disparaître quelques déchets visibles près de ceux qui travaillent,
      // au rythme de ce que la logique a vraiment ramassé sur l'île.
      if (ramasseVu === null) ramasseVu = auto.ramasseTotal;
      let nouveaux = Math.min(auto.ramasseTotal - ramasseVu, 6);
      ramasseVu = auto.ramasseTotal;
      const actifs = [
        ...unites.benevoles.filter((u) => u.pause > 0),
        ...(auto.panne ? [] : [...unites.aspirateur, ...unites.cribleuse]),
      ];
      for (let k = 0; nouveaux > 0 && actifs.length && k < 12; k++) {
        const u = actifs[Math.floor(Math.random() * actifs.length)];
        const zone = zoneA(u.objet.position.x, u.objet.position.z) ?? 'sable';
        const densite = (etat.iles[ile].zones[zone]?.restant ?? 0) / Math.max(1, stockInitialZone(ile, zone));
        nouveaux -= dechets.retirerPres(u.objet.position, u.type === 'benevoles' ? 2 : 3.5, 1, densite, maintenant).length;
      }
    },

    /** Débogage : positions et états des unités visibles. */
    compter() {
      return Object.fromEntries(Object.entries(unites).map(([t, l]) => [t, l.length]));
    },
  };
}
