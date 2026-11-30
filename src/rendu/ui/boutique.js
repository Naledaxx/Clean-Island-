// Écran du shop de l'île (par-dessus le jeu, souris libérée).
// Lit l'état pour afficher les articles et le gain avant/après achat ;
// chaque achat est une action envoyée à la logique.

import { EQUILIBRAGE } from '../../donnees/equilibrage.js';
import {
  statsOutil, debitMoyen, multiplicateurGain, boutiqueIle, prochaineValorisation, inventairePlein, outilActif,
} from '../../logique/etat.js';
import { formaterNombre, formaterDecimal } from '../../logique/format.js';
import { texteFourchette, textePassif, remplirEmplacement } from './inventaire.js';

const $ = (id) => document.getElementById(id);

function ligne(libelle, avant, apres) {
  if (avant === null) return `<div>${libelle} : <span class="apres">${apres}</span></div>`;
  if (avant === apres) return `<div>${libelle} : ${apres}</div>`;
  return `<div>${libelle} : <span class="avant">${avant}</span> → <span class="apres">${apres}</span></div>`;
}

function points(niveau, max) {
  return '●'.repeat(niveau) + '○'.repeat(max - niveau);
}

function bouton(texte, prix, capsules, action) {
  const ok = capsules >= prix;
  return `<button data-action='${JSON.stringify(action)}' ${ok ? '' : 'disabled'}>${texte} — ${formaterNombre(prix)} ◉</button>`;
}

export function creerBoutique({ envoyer, surFermeture }) {
  const ecran = $('boutique');
  const contenu = $('boutique-contenu');
  const ecranRemplacer = $('remplacer');
  let onglet = 'outils';
  let signature = '';
  let etatCourant = null;
  let achatEnAttente = null; // { outil } en attente du choix de l'emplacement

  // --------------------------------------------------------------- rendu
  function carteOutil(etat, id) {
    const def = EQUILIBRAGE.outils[id];
    const index = etat.inventaire.findIndex((o) => o.outil === id);
    const actif = statsOutil(outilActif(etat));
    if (index >= 0) {
      // Possédé : amélioration
      const objet = etat.inventaire[index];
      const s = statsOutil(objet);
      const n = statsOutil(objet, EQUILIBRAGE, objet.niveau + 1);
      const corps = n
        ? ligne('Niveau', `${s.niveau}`, `${n.niveau}`) +
          ligne('Par action', texteFourchette(s), texteFourchette(n)) +
          ligne('Recharge', `${formaterDecimal(s.recharge)} s`, `${formaterDecimal(n.recharge)} s`) +
          ligne('Débit', `${formaterDecimal(debitMoyen(s))}/s`, `${formaterDecimal(debitMoyen(n))}/s`) +
          (n.passif ? `<div class="bonus">Passif : ${s.passif ? textePassif(s.passif) + ' → ' : ''}${textePassif(n.passif)}</div>` : '')
        : ligne('Par action', null, texteFourchette(s)) + ligne('Débit', null, `${formaterDecimal(debitMoyen(s))}/s`) +
          (s.passif ? `<div class="bonus">Passif : ${textePassif(s.passif)}</div>` : '');
      return `<div class="article possede">
        <div class="tete"><span class="ico">${def.icone}</span><div>
          <div class="nom">${def.nom}</div><div class="niveaux">${points(s.niveau, s.niveauMax)}</div></div></div>
        <div class="desc">${def.description} <i>(emplacement ${index + 1})</i></div>
        <div class="comparaison">${corps}</div>
        ${n ? bouton(`Améliorer au niv. ${n.niveau}`, n.prix, etat.capsules, { type: 'ameliorerOutil', index })
            : '<button disabled>Niveau maximum</button>'}
      </div>`;
    }
    // Pas possédé : achat (comparé à l'objet actif)
    const n = statsOutil({ outil: id, niveau: 1 });
    const plein = inventairePlein(etat);
    return `<div class="article">
      <div class="tete"><span class="ico">${def.icone}</span><div>
        <div class="nom">${def.nom}</div><div class="niveaux">${points(0, n.niveauMax)}</div></div></div>
      <div class="desc">${def.description}</div>
      <div class="comparaison">
        <div class="avant">Comparé à : ${actif ? `${actif.icone} ${actif.nom} niv. ${actif.niveau}` : '—'}</div>
        ${ligne('Par action', actif ? texteFourchette(actif) : '—', texteFourchette(n))}
        ${ligne('Recharge', actif ? `${formaterDecimal(actif.recharge)} s` : '—', `${formaterDecimal(n.recharge)} s`)}
        ${ligne('Débit', actif ? `${formaterDecimal(debitMoyen(actif))}/s` : '—', `${formaterDecimal(debitMoyen(n))}/s`)}
        ${n.passif ? `<div class="bonus">Passif : ${textePassif(n.passif)}</div>` : ''}
      </div>
      ${bouton(plein ? 'Acheter (remplacer un objet)' : 'Acheter', n.prix, etat.capsules, { type: 'acheterOutil', outil: id })}
    </div>`;
  }

  function cartesValorisation(etat) {
    const prochaine = prochaineValorisation(etat);
    const actuel = multiplicateurGain(etat);
    const debit = debitMoyen(statsOutil(outilActif(etat)));
    return EQUILIBRAGE.valorisations.map((v) => {
      const achete = etat.valorisations.includes(v.id);
      const estProchaine = prochaine?.id === v.id;
      const ici = v.ile === etat.ileActuelle;
      if (!achete && !ici && !estProchaine) return ''; // paliers d'autres îles, plus tard
      const apres = actuel * v.multiplicateur;
      let pied;
      if (achete) pied = '<button disabled>Acquis ✔</button>';
      else if (!ici) pied = `<button disabled>Vendu sur une autre île</button>`;
      else if (!estProchaine) pied = `<button disabled>Acheter d'abord le palier précédent</button>`;
      else pied = bouton('Acheter', v.prix, etat.capsules, { type: 'acheterValorisation', id: v.id });
      return `<div class="article ${achete ? 'possede' : ''} ${!achete && !estProchaine ? 'verrouille' : ''}">
        <div class="tete"><span class="ico">${v.icone}</span><div>
          <div class="nom">${v.nom}</div><div class="niveaux">× ${formaterDecimal(v.multiplicateur)}</div></div></div>
        <div class="desc">${v.description}</div>
        <div class="comparaison">${achete
          ? ligne('Multiplicateur', null, `× ${formaterDecimal(v.multiplicateur)}`)
          : ligne('Gain par déchet', `${formaterDecimal(actuel)} ◉`, `${formaterDecimal(apres)} ◉`) +
            ligne('Avec l\'objet actif', `${formaterDecimal(debit * actuel)} ◉/s`, `${formaterDecimal(debit * apres)} ◉/s`)}</div>
        ${pied}
      </div>`;
    }).join('');
  }

  function rendre(etat) {
    const b = boutiqueIle(etat.ileActuelle);
    $('boutique-nom').textContent = b?.nom ?? 'Kiosque';
    $('boutique-ile').textContent = EQUILIBRAGE.iles[etat.ileActuelle]?.nom ?? '';
    $('boutique-capsules').lastElementChild.textContent = formaterNombre(etat.capsules);
    contenu.innerHTML = onglet === 'outils'
      ? (b?.outils ?? []).map((id) => carteOutil(etat, id)).join('')
      : cartesValorisation(etat);
  }

  // --------------------------------------------------------------- remplacement
  function ouvrirRemplacement(outil) {
    achatEnAttente = { outil };
    const def = EQUILIBRAGE.outils[outil];
    $('remplacer-texte').innerHTML = `Pour acheter <b>${def.icone} ${def.nom}</b>, choisis l'objet à remplacer :`;
    const choix = $('remplacer-choix');
    choix.innerHTML = '';
    etatCourant.inventaire.forEach((objet, i) => {
      const div = document.createElement('div');
      remplirEmplacement(div, objet, i);
      div.addEventListener('click', () => {
        envoyer({ type: 'acheterOutil', outil, remplacer: i });
        fermerRemplacement();
      });
      choix.appendChild(div);
    });
    ecranRemplacer.classList.remove('cache');
  }
  function fermerRemplacement() {
    achatEnAttente = null;
    ecranRemplacer.classList.add('cache');
  }
  $('remplacer-annuler').addEventListener('click', fermerRemplacement);

  // --------------------------------------------------------------- événements
  contenu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-action]');
    if (!b || b.disabled) return;
    const action = JSON.parse(b.dataset.action);
    if (action.type === 'acheterOutil' && inventairePlein(etatCourant)) ouvrirRemplacement(action.outil);
    else envoyer(action);
  });
  for (const b of document.querySelectorAll('#boutique .onglets button')) {
    b.addEventListener('click', () => {
      onglet = b.dataset.onglet;
      for (const x of document.querySelectorAll('#boutique .onglets button')) x.classList.toggle('actif', x === b);
      signature = '';
      rendre(etatCourant);
    });
  }
  $('boutique-fermer').addEventListener('click', () => surFermeture(true));

  return {
    get ouverte() { return !ecran.classList.contains('cache'); },
    get remplacementOuvert() { return achatEnAttente !== null; },
    ouvrir(etat) {
      etatCourant = etat;
      signature = '';
      ecran.classList.remove('cache');
      this.afficher(etat);
    },
    fermer() {
      fermerRemplacement();
      ecran.classList.add('cache');
    },
    fermerRemplacement,
    /** Appelé à chaque changement d'état ; ne redessine que si quelque chose d'utile a changé. */
    afficher(etat) {
      etatCourant = etat;
      if (!this.ouverte) return;
      const sig = JSON.stringify([onglet, Math.floor(etat.capsules), etat.inventaire, etat.valorisations, etat.emplacementActif]);
      if (sig === signature) return;
      signature = sig;
      rendre(etat);
    },
  };
}
