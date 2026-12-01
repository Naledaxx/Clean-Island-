// Retours visuels et sonores : réagit aux changements d'état (lecture seule)
// et aux gestes du joueur. Ne modifie jamais l'état du jeu.

import * as THREE from 'three';
import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import { ileNettoyee } from '../logique/etat.js';
import { capaciteReserve } from '../logique/automatisation.js';
import { saison, meteo, evenementEnCours } from '../logique/gestion.js';
import { formaterNombre, formaterDecimal } from '../logique/format.js';
import { PALETTE, COULEURS_DECHETS } from './theme.js';
import { hauteur } from './scene/terrain.js';
import { envolerVers, confettis, etincelles, flash } from './ui/effets.js';

// Quantité d'effets selon la qualité graphique (les petits PC en font moins).
const NIVEAUX_EFFETS = {
  basse: { volants: 2, particules: 0.4, confettis: 0.4 },
  moyenne: { volants: 6, particules: 1, confettis: 1 },
  haute: { volants: 8, particules: 1.4, confettis: 1.3 },
};

export function creerRetours({ audio, hud, particules, camera, qualite = 'moyenne' }) {
  let niveau = NIVEAUX_EFFETS[qualite] ?? NIVEAUX_EFFETS.moyenne;
  let dernierClic = null; // position du dernier clic de souris (étincelles d'achat)
  let dernierRappelPlein = -Infinity;
  const v = new THREE.Vector3();

  // Tout geste du joueur peut (re)démarrer le son, exigence du navigateur.
  document.addEventListener('pointerdown', (e) => {
    dernierClic = { x: e.clientX, y: e.clientY };
    audio.reprendre();
  }, true);
  document.addEventListener('keydown', () => audio.reprendre(), true);
  // Petit clic sur les boutons d'interface (les achats ont leur propre son).
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button, .choix-emplacements .emplacement');
    if (b && !b.disabled && !b.dataset.action && !('sansClic' in b.dataset)) audio.jouer('clic', { volume: 0.7 });
  }, true);
  document.addEventListener('visibilitychange', () => audio.suspendre(document.hidden));

  function versEcran(p) {
    v.set(p.x, p.y + 0.05, p.z).project(camera);
    return { x: ((v.x + 1) / 2) * window.innerWidth, y: ((1 - v.y) / 2) * window.innerHeight, devant: v.z < 1 };
  }

  return {
    /** Déchets ramassés : son, gerbe de particules, icônes qui volent vers l'objet, « +X déchets ». */
    ramassage(retires, quantite, double = false) {
      audio.jouer(double ? 'coupDouble' : 'ramassage', { vitesse: 0.92 + Math.random() * 0.2 });
      const slot = document.querySelector('#inventaire .emplacement.actif');
      retires.forEach((d, i) => {
        const couleur = COULEURS_DECHETS[d.type] ?? PALETTE.blancCasse;
        particules.emettre(d, [couleur, PALETTE.sable, PALETTE.sableClair], Math.round((i === 0 ? 12 : 5) * niveau.particules));
        if (i < niveau.volants) {
          const e = versEcran(d);
          if (e.devant) envolerVers(e.x, e.y, slot, couleur, i * 45);
        }
      });
      hud.bulle(double ? `Coup double ! +${formaterNombre(quantite)}` : `+${formaterNombre(quantite)}`, 'dechet');
    },

    /** Ramassage d'un autre joueur (multijoueur) : quelques particules, sans son ni compteur. */
    ramassageAutre(retires) {
      retires.forEach((d, i) => {
        const couleur = COULEURS_DECHETS[d.type] ?? PALETTE.blancCasse;
        particules.emettre(d, [couleur, PALETTE.sable], Math.round((i === 0 ? 6 : 2) * niveau.particules));
      });
    },

    /** Clic avec un objet plein : rappel (au plus toutes les 4 s) d'aller vendre. */
    plein(nomObjet) {
      audio.jouer('refus', { volume: 0.6 });
      const t = performance.now();
      if (t - dernierRappelPlein < 4000) return;
      dernierRappelPlein = t;
      hud.annonce(`${nomObjet} est plein ! Vends tes déchets au kiosque (B)`, { alerte: true, icone: 'dechet' });
    },

    appliquerQualite(q) {
      niveau = NIVEAUX_EFFETS[q] ?? NIVEAUX_EFFETS.moyenne;
    },

    refus() {
      audio.jouer('refus', { volume: 0.6 });
    },

    /** Compare deux états successifs et déclenche les effets correspondants. */
    changement(etat, avant) {
      // Vente : pièces, étincelles, « +X capsules »
      if (etat.derniereVente && etat.derniereVente !== avant.derniereVente &&
          etat.stats.vendus > avant.stats.vendus) {
        const v = etat.derniereVente;
        audio.jouer('vente');
        if (dernierClic) etincelles(dernierClic, 16);
        flash(document.getElementById('boutique-capsules'));
        hud.annonce(`Vendu : ${formaterNombre(v.quantite)} déchets → ${formaterNombre(v.gain)} capsules`, { icone: 'capsule' });
      }
      // Achats (outil, amélioration, palier)
      if (etat.stats.achats > avant.stats.achats) {
        audio.jouer('achat');
        if (dernierClic) etincelles(dernierClic);
        flash(document.getElementById('boutique-capsules'));
        etat.inventaire.forEach((o, i) => {
          const a = avant.inventaire[i];
          if (!a || a.outil !== o.outil || a.niveau !== o.niveau) {
            flash(document.querySelectorAll('#inventaire .emplacement')[i], 'recoit');
          }
        });
      }
      // Nouveau palier de valorisation : moment fort
      for (const id of etat.valorisations) {
        if (avant.valorisations.includes(id)) continue;
        const pal = EQUILIBRAGE.valorisations.find((x) => x.id === id);
        audio.jouer('palier');
        confettis(Math.round(70 * niveau.confettis));
        hud.annonce(`Nouveau palier : ${pal.nom} — gain × ${formaterDecimal(pal.multiplicateur)}`, { grande: true, icone: id });
      }
      // Zones et île nettoyées
      if (etat.totalRamasse === avant.totalRamasse) return;
      const ile = etat.ileActuelle;
      for (const [id, z] of Object.entries(etat.iles[ile].zones)) {
        if (z.restant <= 0 && avant.iles[ile].zones[id].restant > 0) {
          audio.jouer('palier', { volume: 0.7 });
          hud.annonce(`${EQUILIBRAGE.iles[ile].zones[id].nom} : zone propre !`);
        }
      }
      if (ileNettoyee(etat, ile) && !ileNettoyee(avant, ile)) {
        audio.jouer('ile');
        confettis(Math.round(140 * niveau.confettis));
        hud.annonce(`${EQUILIBRAGE.iles[ile].nom} est propre !`, { grande: true, icone: 'ile' });
      }
    },

    /** Voyage : le radar détecte une île ; arrivée sur une île. */
    voyage(etat, avant) {
      if (etat.voyage && !avant.voyage) audio.jouer('depart'); // corne du bateau au départ
      // (comparaison par valeur : l'état est recopié à chaque action, les objets changent toujours)
      if (etat.derniereDecouverte && etat.derniereDecouverte.ile !== avant.derniereDecouverte?.ile) {
        const d = etat.derniereDecouverte;
        const nom = EQUILIBRAGE.iles[d.ile].nom;
        const partir = etat.bateau ? 'Prends le bateau au bout du quai' : 'Achète le bateau au kiosque';
        audio.jouer(d.secrete ? 'decouverte' : 'palier');
        confettis(Math.round((d.secrete ? 90 : 60) * niveau.confettis));
        if (!d.secrete) hud.annonce(`Radar : nouvelle île détectée — ${nom} ! ${partir}`, { grande: true, icone: 'radar' });
        else {
          const comment = { bouteille: 'Une bouteille à la mer ! Dedans, une vieille carte', traversee: 'Terre en vue ! Une île inconnue au loin',
            garantie: 'Un pêcheur te confie un secret' }[d.comment] ?? 'Île secrète trouvée';
          hud.annonce(`${comment} : ${nom} ! ${partir}`, { grande: true, icone: d.comment === 'bouteille' ? 'bouteille_mer' : 'ile_secrete' });
        }
      }
      if (etat.derniereArrivee && etat.derniereArrivee.temps !== avant.derniereArrivee?.temps) {
        audio.jouer('ile', { volume: 0.7 });
        hud.annonce(`Bienvenue sur ${EQUILIBRAGE.iles[etat.derniereArrivee.ile].nom} !`, { grande: true, icone: 'ile' });
      }
    },

    /** Gestion : nouvelle saison, tempête, événements, succès débloqués. */
    gestion(etat, avant) {
      const sa = saison(etat), sb = saison(avant);
      if (sa && sb && sa.id !== sb.id) hud.annonce(`C'est ${sa.id === 'ete' ? 'l\'été' : sa.id === 'hiver' ? 'l\'hiver' : sa.id === 'automne' ? 'l\'automne' : 'le printemps'} !${sa.ramassage > 1 ? ' Plus de déchets sur les plages.' : sa.ramassage < 1 ? ' Les tempêtes arrivent.' : ''}`, { icone: sa.id });
      const ma = meteo(etat), mb = meteo(avant);
      if (ma && mb && ma.id !== mb.id && (ma.id === 'tempete' || mb.id === 'tempete')) {
        hud.annonce(ma.id === 'tempete' ? 'Tempête ! Bateaux et véhicules ralentis' : 'La tempête est passée', { icone: ma.id, alerte: ma.id === 'tempete' });
      }
      const ea = evenementEnCours(etat), eb = evenementEnCours(avant);
      if (ea && ea.id !== eb?.id) {
        audio.jouer('evenement');
        hud.annonce(`${ea.nom} ! ${ea.description}`, { grande: true, icone: ea.id });
      } else if (!ea && eb) hud.annonce(`Fin de l'événement : ${eb.nom}`, { icone: eb.id });
      const s = etat.dernierSucces;
      if (s && s.id !== avant.dernierSucces?.id) {
        const def = EQUILIBRAGE.succes.find((x) => x.id === s.id);
        if (def) {
          audio.jouer('succes');
          confettis(Math.round(40 * niveau.confettis));
          hud.annonce(`Succès débloqué : ${def.nom}`, { grande: true, icone: 'trophee' });
        }
      }
    },

    /** Automatisation : prévient quand la réserve se remplit ou que les machines tombent en panne. */
    automatisation(etat, avant) {
      const ile = etat.ileActuelle;
      const a = etat.iles[ile].auto, b = avant.iles[ile]?.auto;
      if (!a || !b) return;
      const cap = capaciteReserve(etat, ile);
      if (a.reserve >= cap && b.reserve < cap) {
        audio.jouer('refus', { volume: 0.5 });
        hud.annonce('Réserve de l\'île pleine : vends au kiosque (B) pour relancer le ramassage', { alerte: true, icone: 'reserve' });
      }
      if (a.panne && !b.panne) {
        audio.jouer('refus', { volume: 0.5 });
        hud.annonce('Machines en panne : plus de capsules pour le carburant', { alerte: true, icone: 'carburant' });
      }
    },

    /**
     * Ambiance : la mer s'entend surtout près du rivage, le vent sur les hauteurs ;
     * pluie et tempête selon la météo affichée ; oiseaux par beau temps ; machines
     * quand l'île en a. `pluie` = intensité affichée (0 à ~2,2).
     */
    ambiance(position, actif, { pluie = 0, machines = 0, enMer = false } = {}) {
      const h = enMer ? 0 : hauteur(position.x, position.z);
      const f = actif ? 1 : 0.5;
      const mer = enMer ? 1 : THREE.MathUtils.clamp(1.15 - h / 2.6, 0.3, 1);
      const vent = THREE.MathUtils.clamp(0.2 + h / 5 + pluie * 0.2, 0.2, 0.9);
      const oiseaux = enMer ? 0.15 : THREE.MathUtils.clamp(0.55 - pluie * 0.5, 0, 0.55);
      audio.reglerAmbiance({ mer: mer * f, vent: vent * f, pluie: Math.min(1, pluie / 1.6) * f,
        oiseaux: oiseaux * f, machines: enMer ? 0 : Math.min(0.5, machines) * f });
    },
    /** Éclair de tempête : le tonnerre suit, un peu plus tard. */
    eclair() {
      audio.jouerApres(0.4 + Math.random() * 1.6, 'tonnerre', { volume: 0.6 + Math.random() * 0.4 });
    },
  };
}
