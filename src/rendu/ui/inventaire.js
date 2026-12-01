// Barre d'inventaire (5 emplacements, toujours visible) et ligne de détail
// de l'objet actif. Lit l'état ; les changements passent par `envoyer`.

import { EQUILIBRAGE } from '../../donnees/equilibrage.js';
import { statsEffectives, bonusRamassage, placeRestante } from '../../logique/etat.js';
import { formaterDecimal } from '../../logique/format.js';
import { icone } from './icones.js';

// Nom affiché d'une zone (toutes les îles), en minuscules : « sable », « galets »…
const NOMS_ZONES = Object.fromEntries(Object.values(EQUILIBRAGE.iles)
  .flatMap((ile) => Object.entries(ile.zones).map(([id, z]) => [id, z.nom.toLowerCase()])));

/** Nom d'une zone pour les textes (« partout » compris). */
export function nomZone(zone) {
  return zone === 'partout' ? 'partout' : (NOMS_ZONES[zone] ?? zone);
}

/** Libellé d'un style d'outil. */
export const STYLES_OUTILS = {
  volume: 'Gros volume', rapide: 'Rapide', porteur: 'Grande capacité', specialiste: 'Spécialiste', equilibre: 'Polyvalent',
  legendaire: 'Légendaire',
};

export function texteFourchette(s) {
  return s.min === s.max ? `${s.min}` : `${s.min}–${s.max}`;
}

export function textePassif(passif) {
  if (!passif) return '';
  const ou = passif.zone === 'partout' ? 'partout' : `sur ${nomZone(passif.zone)}`;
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
export function remplirEmplacement(div, objet, index, etat = null) {
  div.className = 'emplacement' + (objet ? '' : ' vide');
  if (!objet) {
    div.removeAttribute('data-infobulle');
    div.innerHTML = `<span class="touche">${index + 1}</span>`;
    return;
  }
  const s = { ...statsEffectives(etat, objet), chargeActuelle: objet.charge ?? 0 };
  div.dataset.infobulle = infobulleObjet(s);
  const max = s.niveau === s.niveauMax;
  const plein = placeRestante(objet, EQUILIBRAGE, etat) <= 0;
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
      const sig = JSON.stringify([etat.inventaire, etat.emplacementActif, etat.equipements, etat.ileActuelle]);
      if (sig === signature) return;
      signature = sig;
      cases.forEach((div, i) => {
        remplirEmplacement(div, etat.inventaire[i], i, etat);
        div.classList.toggle('actif', i === etat.emplacementActif);
      });
      const objet = etat.inventaire[etat.emplacementActif];
      const s = statsEffectives(etat, objet);
      if (!s) { detail.textContent = ''; return; }
      const plein = placeRestante(objet, EQUILIBRAGE, etat) <= 0;
      const bonus = Object.keys(EQUILIBRAGE.iles[etat.ileActuelle]?.zones ?? {})
        .map((z) => [z, bonusRamassage(etat, z)])
        .filter(([, b]) => b > 0)
        .map(([z, b]) => `+${Math.round(b * 100)} % ${nomZone(z)}`);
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
