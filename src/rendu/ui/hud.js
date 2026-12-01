// Interface par-dessus la vue 3D. Lit l'état, ne le modifie jamais.

import { formaterNombre, formaterEntier, formaterPourcentage } from '../../logique/format.js';
import { progression, fractionRecharge, aVendre } from '../../logique/etat.js';
import { capaciteReserve, dureeRepos } from '../../logique/automatisation.js';
import { saison, meteo, evenementEnCours } from '../../logique/gestion.js';
import { icone } from './icones.js';

const $ = (id) => document.getElementById(id);

/** Ne touche au DOM que si la valeur a changé. */
function creerEcrivain() {
  const cache = new Map();
  return (el, prop, valeur) => {
    const cle = el.id + ':' + prop;
    if (cache.get(cle) === valeur) return;
    cache.set(cle, valeur);
    if (prop === 'texte') el.textContent = valeur;
    else if (prop === 'infobulle') el.dataset.infobulle = valeur;
    else if (prop === 'html') el.innerHTML = valeur;
    else el.style[prop] = valeur;
  };
}

function pluriel(n, mot) {
  return `${mot}${n >= 2 ? 's' : ''}`;
}

export function creerHud() {
  const ecrire = creerEcrivain();
  const el = {
    capsules: $('capsules'),
    capsulesBoite: $('capsules-boite'),
    portes: $('portes'),
    autoBoite: $('auto-boite'),
    autoTexte: $('auto-texte'),
    ileNom: $('ile-nom'),
    ilePourcent: $('ile-pourcent'),
    ileBarre: $('ile-barre'),
    zones: $('zones'),
    globalRestants: $('global-restants'),
    globalBarre: $('global-barre'),
    globalPourcent: $('global-pourcent'),
    globalRamasses: $('global-ramasses'),
    viseur: $('viseur'),
    recharge: $('recharge'),
    rechargeBarre: $('recharge-barre'),
    bulles: $('bulles'),
    annonces: $('annonces'),
    gestion: $('gestion-boite'),
    saisonIcone: $('saison-icone'),
    saisonTexte: $('saison-texte'),
    meteoIcone: $('meteo-icone'),
    meteoTexte: $('meteo-texte'),
    evenement: $('evenement-boite'),
    evenementIcone: $('evenement-icone'),
    evenementTexte: $('evenement-texte'),
    evenementTemps: $('evenement-temps'),
    evenementBarre: $('evenement-barre'),
  };
  const zonesEl = new Map();
  let ileZones = null; // île dont les zones sont affichées
  let capsulesAvant = null;

  function zoneElement(z) {
    if (!zonesEl.has(z.id)) {
      const div = document.createElement('div');
      div.className = 'zone';
      div.innerHTML = `<span></span><div class="barre"><div class="remplissage"></div></div>`;
      el.zones.appendChild(div);
      zonesEl.set(z.id, { div, texte: div.querySelector('span'), barre: div.querySelector('.remplissage') });
    }
    return zonesEl.get(z.id);
  }

  return {
    afficher(etat) {
      const p = progression(etat);

      ecrire(el.capsules, 'texte', formaterNombre(etat.capsules));
      if (capsulesAvant !== null && etat.capsules > capsulesAvant) {
        el.capsulesBoite.classList.remove('gagne');
        void el.capsulesBoite.offsetWidth; // relance la petite animation
        el.capsulesBoite.classList.add('gagne');
      }
      capsulesAvant = etat.capsules;
      ecrire(el.portes, 'texte', formaterNombre(aVendre(etat)));

      // Association (bénévoles, machines, réserve de l'île), dès le premier achat
      const auto = etat.iles[etat.ileActuelle].auto;
      const nb = auto.niveaux.benevoles ?? 0;
      el.autoBoite.classList.toggle('cache', nb === 0);
      if (nb > 0) {
        const cap = capaciteReserve(etat, etat.ileActuelle);
        const etatB = auto.enRepos
          ? `<span class="repos">au repos ${Math.ceil((1 - auto.energie) * dureeRepos(etat, etat.ileActuelle))} s</span>`
          : 'au travail';
        const alerte = auto.reserve >= cap ? ' · <span class="alerte">réserve pleine</span>'
          : auto.panne ? ' · <span class="alerte">machines en panne</span>' : '';
        ecrire(el.autoTexte, 'html', `${nb} bénévole${nb >= 2 ? 's' : ''} ${etatB} · réserve ${formaterNombre(auto.reserve)}/${formaterNombre(cap)}${alerte}`);
      }

      // Saison, météo et événement en cours
      const sa = saison(etat), me = meteo(etat);
      if (sa && me) {
        ecrire(el.saisonIcone, 'html', icone(sa.id));
        ecrire(el.saisonTexte, 'texte', sa.nom);
        ecrire(el.meteoIcone, 'html', icone(me.id));
        ecrire(el.meteoTexte, 'texte', me.nom);
        el.gestion.classList.toggle('tempete', me.id === 'tempete');
        const effets = [sa.ramassage !== 1 ? `ramassage ${sa.ramassage > 1 ? '+' : '−'}${Math.round(Math.abs(sa.ramassage - 1) * 100)} %` : '',
          me.bateau < 1 ? 'bateaux et véhicules ralentis' : '', me.solaire < 1 ? 'moins d\'énergie solaire' : ''].filter(Boolean);
        ecrire(el.gestion, 'infobulle', `${sa.nom}, année ${sa.annee + 1}${effets.length ? ' — ' + effets.join(', ') : ''}`);
      }
      const ev = evenementEnCours(etat);
      el.evenement.classList.toggle('cache', !ev);
      if (ev) {
        ecrire(el.evenementIcone, 'html', icone(ev.id));
        ecrire(el.evenementTexte, 'texte', ev.nom);
        ecrire(el.evenementTemps, 'texte', `${Math.ceil(ev.restant)} s`);
        ecrire(el.evenementBarre, 'width', `${(ev.restant / ev.duree) * 100}%`);
      }

      // Île actuelle
      ecrire(el.ileNom, 'texte', p.ile.nom);
      ecrire(el.ilePourcent, 'texte', p.ile.initial === 0 ? 'Île secrète · objets légendaires au kiosque'
        : p.ile.restant > 0
          ? `${formaterNombre(p.ile.restant)} restants · ${formaterPourcentage(p.ile.ramasses, p.ile.initial, 2)}`
          : 'Île propre !');
      ecrire(el.ileBarre, 'width', `${(p.ile.ramasses / Math.max(1, p.ile.initial)) * 100}%`);
      if (ileZones !== etat.ileActuelle) { // nouvelle île : nouvelles zones
        ileZones = etat.ileActuelle;
        zonesEl.clear();
        el.zones.innerHTML = '';
      }
      for (const z of p.zones) {
        const ze = zoneElement(z);
        const t = `${z.nom} ${z.restant > 0 ? formaterNombre(z.restant) : 'propre'}`;
        if (ze.texte.textContent !== t) ze.texte.textContent = t;
        ze.barre.style.width = `${((z.initial - z.restant) / Math.max(1, z.initial)) * 100}%`;
        ze.div.classList.toggle('propre', z.restant <= 0);
      }

      // Progression globale
      ecrire(el.globalRestants, 'html', `${formaterNombre(p.restants)} <small>déchets restants</small>`);
      ecrire(el.globalBarre, 'width', `${(p.ramasses / p.total) * 100}%`);
      ecrire(el.globalPourcent, 'texte', `${formaterPourcentage(p.ramasses, p.total, 10)} ramassés`);
      ecrire(el.globalRamasses, 'texte',
        `${formaterEntier(p.ramasses)} ${pluriel(p.ramasses, 'déchet')} ${pluriel(p.ramasses, 'ramassé')}`);

      // Recharge
      const f = fractionRecharge(etat);
      ecrire(el.rechargeBarre, 'width', `${f * 100}%`);
      el.recharge.classList.toggle('en-cours', f < 1);
    },

    cible(active) {
      el.viseur.classList.toggle('cible', active);
    },

    /** Clic pendant la recharge : petite secousse de la barre. */
    refus() {
      el.recharge.classList.remove('refus');
      void el.recharge.offsetWidth; // relance l'animation
      el.recharge.classList.add('refus');
    },

    /** « +X » qui monte depuis le viseur, avec une icône (déchets ramassés, capsules gagnées). */
    bulle(texte, ico = 'capsule') {
      const b = document.createElement('div');
      b.className = 'bulle';
      b.innerHTML = `${texte}${icone(ico)}`;
      b.style.left = `${(Math.random() - 0.5) * 40}px`;
      el.bulles.appendChild(b);
      setTimeout(() => b.remove(), 1150);
    },

    /** Annonce en haut de l'écran (au-dessus des menus). `grande` : moment fort. */
    annonce(texte, { grande = false, alerte = false, icone: ico = 'etoile' } = {}) {
      const a = document.createElement('div');
      a.className = 'annonce' + (grande ? ' grande' : '') + (alerte ? ' alerte' : '');
      a.innerHTML = icone(ico);
      a.append(texte);
      el.annonces.appendChild(a);
      setTimeout(() => a.remove(), 3600);
    },
  };
}
