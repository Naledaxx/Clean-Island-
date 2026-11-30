// Barre d'inventaire (5 emplacements, toujours visible) et ligne de détail
// de l'objet actif. Lit l'état ; les changements passent par `envoyer`.

import { EQUILIBRAGE } from '../../donnees/equilibrage.js';
import { statsOutil, bonusZone, placeRestante } from '../../logique/etat.js';
import { formaterDecimal } from '../../logique/format.js';
import { icone } from './icones.js';

const NOMS_ZONES = { sable: 'sable', dune: 'dunes', rochers: 'rochers', partout: 'partout' };

export function texteFourchette(s) {
  return s.min === s.max ? `${s.min}` : `${s.min}–${s.max}`;
}

export function textePassif(passif) {
  if (!passif) return '';
  const ou = passif.zone === 'partout' ? 'partout'
    : `sur ${passif.zone === 'dune' ? 'les dunes' : passif.zone === 'rochers' ? 'les rochers' : 'le sable'}`;
  return `+${Math.round(passif.bonus * 100)} % ${ou}`;
}

/** Texte d'infobulle d'un objet d'inventaire. */
export function infobulleObjet(s) {
  return `${s.nom} — niveau ${s.niveau}/${s.niveauMax}\n` +
    `Porte ${s.chargeActuelle ?? 0} / ${s.capacite} déchets\n` +
    `${texteFourchette(s)} déchet${s.max > 1 ? 's' : ''} par action, recharge ${formaterDecimal(s.recharge)} s, ` +
    `portée ${formaterDecimal(s.portee, 1)} m` + (s.passif ? `\nPassif : ${textePassif(s.passif)}` : '');
}

/** Remplit un emplacement (aussi utilisé par la fenêtre de remplacement). */
export function remplirEmplacement(div, objet, index) {
  div.className = 'emplacement' + (objet ? '' : ' vide');
  if (!objet) {
    div.removeAttribute('data-infobulle');
    div.innerHTML = `<span class="touche">${index + 1}</span>`;
    return;
  }
  const s = { ...statsOutil(objet), chargeActuelle: objet.charge ?? 0 };
  div.dataset.infobulle = infobulleObjet(s);
  const max = s.niveau === s.niveauMax;
  const plein = placeRestante(objet) <= 0;
  div.classList.toggle('plein', plein);
  div.innerHTML = `
    <span class="touche">${index + 1}</span>
    ${s.passif ? `<span class="passif">${icone('etoile')}</span>` : ''}
    ${icone(s.id)}
    <span class="jauge"><i style="width:${Math.min(100, (s.chargeActuelle / s.capacite) * 100)}%"></i></span>
    <span class="niv ${max ? 'max' : ''}">${max ? 'MAX' : `NIV ${s.niveau}`}</span>`;
}

export function creerInventaire({ envoyer }) {
  const conteneur = document.getElementById('inventaire');
  const detail = document.getElementById('outil-detail');
  const cases = [];
  for (let i = 0; i < EQUILIBRAGE.emplacementsInventaire; i++) {
    const div = document.createElement('div');
    conteneur.appendChild(div);
    cases.push(div);
  }
  let signature = '';

  return {
    afficher(etat) {
      const sig = JSON.stringify([etat.inventaire, etat.emplacementActif]);
      if (sig === signature) return;
      signature = sig;
      cases.forEach((div, i) => {
        remplirEmplacement(div, etat.inventaire[i], i);
        div.classList.toggle('actif', i === etat.emplacementActif);
      });
      const objet = etat.inventaire[etat.emplacementActif];
      const s = statsOutil(objet);
      if (!s) { detail.textContent = ''; return; }
      const plein = placeRestante(objet) <= 0;
      const bonus = ['sable', 'dune', 'rochers']
        .map((z) => [z, bonusZone(etat.inventaire, z)])
        .filter(([, b]) => b > 0)
        .map(([z, b]) => `+${Math.round(b * 100)} % ${NOMS_ZONES[z]}`);
      detail.innerHTML = `<b>${s.nom}</b> · <span class="charge${plein ? ' plein' : ''}">${objet.charge ?? 0}/${s.capacite} portés${plein ? ' — plein, vends au kiosque (B)' : ''}</span> · ` +
        `${texteFourchette(s)} / action · ` +
        `recharge ${formaterDecimal(s.recharge)} s · portée ${formaterDecimal(s.portee, 1)} m` +
        (bonus.length ? ` · <span class="bonus">${bonus.join(', ')}</span>` : '');
    },

    /** Change d'emplacement : direct (1 à 5) ou relatif (molette). */
    choisir(etat, index) {
      if (index >= 0 && index < etat.inventaire.length) envoyer({ type: 'choisirEmplacement', index });
    },
    decaler(etat, sens) {
      const n = etat.inventaire.length;
      if (n > 1) envoyer({ type: 'choisirEmplacement', index: (etat.emplacementActif + sens + n) % n });
    },
  };
}
