// Interface par-dessus la vue 3D. Lit l'état, ne le modifie jamais.

import { formaterNombre, formaterEntier, formaterPourcentage } from '../../logique/format.js';
import { progression, fractionRecharge, outilActif, statsOutil } from '../../logique/etat.js';

const $ = (id) => document.getElementById(id);

/** Ne touche au DOM que si la valeur a changé. */
function creerEcrivain() {
  const cache = new Map();
  return (el, prop, valeur) => {
    const cle = el.id + ':' + prop;
    if (cache.get(cle) === valeur) return;
    cache.set(cle, valeur);
    if (prop === 'texte') el.textContent = valeur;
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
    ileNom: $('ile-nom'),
    ilePourcent: $('ile-pourcent'),
    ileBarre: $('ile-barre'),
    ileDetail: $('ile-detail'),
    zones: $('zones'),
    globalRestants: $('global-restants'),
    globalPourcent: $('global-pourcent'),
    globalRamasses: $('global-ramasses'),
    viseur: $('viseur'),
    recharge: $('recharge'),
    rechargeBarre: $('recharge-barre'),
    outilIcone: $('outil-icone'),
    outilNom: $('outil-nom'),
    outilStats: $('outil-stats'),
    bulles: $('bulles'),
    annonces: $('annonces'),
  };
  const zonesEl = new Map();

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

      // Île actuelle
      ecrire(el.ileNom, 'texte', p.ile.nom);
      ecrire(el.ilePourcent, 'texte', formaterPourcentage(p.ile.ramasses, p.ile.initial, 3));
      ecrire(el.ileBarre, 'width', `${(p.ile.ramasses / Math.max(1, p.ile.initial)) * 100}%`);
      ecrire(el.ileDetail, 'texte', p.ile.restant > 0
        ? `${formaterEntier(p.ile.restant)} ${pluriel(p.ile.restant, 'déchet')} sur l'île`
        : 'Île nettoyée ✔');
      for (const z of p.zones) {
        const ze = zoneElement(z);
        const t = `${z.nom} ${z.restant > 0 ? formaterNombre(z.restant) : '✔'}`;
        if (ze.texte.textContent !== t) ze.texte.textContent = t;
        ze.barre.style.width = `${((z.initial - z.restant) / Math.max(1, z.initial)) * 100}%`;
        ze.div.classList.toggle('propre', z.restant <= 0);
      }

      // Progression globale
      ecrire(el.globalRestants, 'texte', formaterNombre(p.restants));
      ecrire(el.globalPourcent, 'texte', `${formaterPourcentage(p.ramasses, p.total, 10)} ramassés`);
      ecrire(el.globalRamasses, 'texte',
        `${formaterEntier(p.ramasses)} ${pluriel(p.ramasses, 'déchet')} ${pluriel(p.ramasses, 'ramassé')} au total`);

      // Recharge
      const f = fractionRecharge(etat);
      ecrire(el.rechargeBarre, 'width', `${f * 100}%`);
      el.recharge.classList.toggle('en-cours', f < 1);

      // Outil actif
      const s = statsOutil(outilActif(etat));
      if (s) {
        ecrire(el.outilIcone, 'texte', s.icone);
        ecrire(el.outilNom, 'texte', s.nom);
        const qte = s.min === s.max ? `${s.min}` : `${s.min}–${s.max}`;
        ecrire(el.outilStats, 'texte',
          `${qte} ${pluriel(s.max, 'déchet')} / action · recharge ${String(s.recharge).replace('.', ',')} s · portée ${String(s.portee).replace('.', ',')} m`);
      }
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

    bulle(texte) {
      const b = document.createElement('div');
      b.className = 'bulle';
      b.textContent = texte;
      b.style.left = `${(Math.random() - 0.5) * 40}px`;
      el.bulles.appendChild(b);
      setTimeout(() => b.remove(), 950);
    },

    annonce(texte) {
      const a = document.createElement('div');
      a.className = 'annonce';
      a.textContent = texte;
      el.annonces.appendChild(a);
      setTimeout(() => a.remove(), 3600);
    },
  };
}
