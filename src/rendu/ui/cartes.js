// Carte d'article commune à tous les menus d'achat (shop, et plus tard
// automatisation, bateau, radar…). Une carte montre : icône, nom, niveau,
// description, gain avant/après, prix fixe, et un ÉTAT :
//   disponible · trop-cher · acquis · max · verrouille
// Tout le style est dans style.css (.article, .etat-…).

import { icone } from './icones.js';
import { formaterNombre, formaterDecimal } from '../../logique/format.js';

const BADGES = {
  'trop-cher': ['capsule', 'Trop cher'],
  acquis: ['coche', 'Acquis'],
  max: ['coche', 'Niveau max'],
  verrouille: ['verrou', 'Verrouillé'],
};

/** Ligne de comparaison avant → après. `delta` : variation relative à afficher (ex. 0.24 → « +24 % »). */
export function ligneComparaison(libelle, avant, apres, delta = null) {
  if (avant === null || avant === undefined) {
    return `<span class="lib">${libelle}</span><span class="seul">${apres}</span>`;
  }
  const d = delta !== null && Number.isFinite(delta) && Math.abs(delta) >= 0.005
    ? `${delta > 0 ? '+' : '−'}${formaterDecimal(Math.abs(delta) * 100, 0)} %` : '';
  const sens = delta !== null && delta < 0 ? ' baisse' : '';
  return `<span class="lib">${libelle}</span><span class="avant">${avant}</span>` +
    `<span class="fl">${icone('fleche')}</span><span class="apres">${apres}</span><span class="delta${sens}">${d}</span>`;
}

export function lignePassif(texte) {
  return `<span class="ligne-passif">${icone('etoile')}${texte}</span>`;
}

export function ligneReference(texte) {
  return `<span class="ref">${texte}</span>`;
}

export function prix(montant) {
  return `<span class="prix">${icone('capsule')}${formaterNombre(montant)}</span>`;
}

function pastillesNiveau(niveau, max) {
  if (!max) return '';
  let h = '<span class="niveaux">';
  for (let i = 1; i <= max; i++) h += `<i class="${i <= niveau ? 'plein' : ''}"></i>`;
  return h + '</span>';
}

/**
 * @param {object} o
 * @param {string} o.icone      identifiant d'icône (icones.js)
 * @param {string} o.nom
 * @param {string} [o.sous]     texte court sous le nom
 * @param {number} [o.niveau]   niveau actuel (pastilles)
 * @param {number} [o.niveauMax]
 * @param {string} [o.description]
 * @param {string} [o.comparaison]  lignes HTML (ligneComparaison…)
 * @param {number|null} [o.prix]    prix fixe ; null = pas de prix
 * @param {string} o.etat       disponible | trop-cher | acquis | max | verrouille
 * @param {string} [o.texteBouton]
 * @param {object} [o.action]   action envoyée au clic (si l'état le permet)
 * @param {number} [o.capsules] pour « Il manque X »
 * @param {string} [o.raison]   explication du verrouillage
 * @param {string} [o.badge]    texte du badge (remplace celui de l'état)
 */
export function carteArticle(o) {
  const [icoBadge, texteParDefaut] = BADGES[o.etat] ?? ['info', ''];
  const texteBadge = o.badge ?? texteParDefaut;
  let bouton;
  if (o.etat === 'disponible') {
    bouton = `<button data-action='${JSON.stringify(o.action)}'>${o.texteBouton ?? 'Acheter'}</button>`;
  } else if (o.etat === 'trop-cher') {
    bouton = `<button disabled>Il manque ${formaterNombre(Math.ceil(o.prix - (o.capsules ?? 0)))}</button>`;
  } else if (o.etat === 'verrouille') {
    bouton = `<button disabled>${o.raison ?? 'Verrouillé'}</button>`;
  } else {
    bouton = '';
  }
  const prixHtml = o.prix !== null && o.prix !== undefined && (o.etat === 'disponible' || o.etat === 'trop-cher')
    ? prix(o.prix) : '';
  return `<div class="article etat-${o.etat}" ${o.raison ? `data-infobulle="${o.raison}"` : ''}>
    <span class="badge">${icone(icoBadge)}${texteBadge}</span>
    <div class="tete">
      <div class="vignette">${icone(o.icone)}</div>
      <div>
        <div class="nom">${o.nom}</div>
        <div class="sous">${pastillesNiveau(o.niveau ?? 0, o.niveauMax)}${o.sous ?? ''}</div>
      </div>
    </div>
    ${o.description ? `<div class="desc">${o.description}</div>` : ''}
    ${o.comparaison ? `<div class="comparaison">${o.comparaison}</div>` : ''}
    ${prixHtml || bouton ? `<div class="pied">${prixHtml}${bouton}</div>` : ''}
  </div>`;
}

/** État d'un article payant selon le solde. */
export function etatPrix(prixArticle, capsules) {
  return capsules >= prixArticle ? 'disponible' : 'trop-cher';
}
