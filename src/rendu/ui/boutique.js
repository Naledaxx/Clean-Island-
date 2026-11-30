// Écran du shop de l'île (par-dessus le jeu, souris libérée).
// Lit l'état pour afficher les articles et le gain avant/après achat ;
// chaque achat est une action envoyée à la logique.

import { EQUILIBRAGE } from '../../donnees/equilibrage.js';
import {
  statsOutil, debitMoyen, multiplicateurGain, boutiqueIle, prochaineValorisation, inventairePlein, outilActif,
  chargeTotale, valeurVente,
} from '../../logique/etat.js';
import { formaterNombre, formaterDecimal } from '../../logique/format.js';
import { texteFourchette, textePassif, remplirEmplacement } from './inventaire.js';
import { icone } from './icones.js';
import { carteArticle, ligneComparaison, lignePassif, ligneReference, etatPrix, prix } from './cartes.js';

const $ = (id) => document.getElementById(id);
const parSeconde = (x) => `${formaterDecimal(x)}/s`;
const secondes = (x) => `${formaterDecimal(x)} s`;
const variation = (avant, apres) => (avant > 0 ? apres / avant - 1 : null);

export function creerBoutique({ envoyer, surFermeture }) {
  const ecran = $('boutique');
  const contenu = $('boutique-contenu');
  const ecranRemplacer = $('remplacer');
  let onglet = 'outils';
  let signature = '';
  let etatCourant = null;
  let achatEnAttente = null; // { outil } en attente du choix de l'emplacement

  // --------------------------------------------------------------- outils
  function carteOutil(etat, id) {
    const def = EQUILIBRAGE.outils[id];
    const index = etat.inventaire.findIndex((o) => o.outil === id);

    if (index >= 0) {
      // Déjà dans l'inventaire : amélioration au niveau suivant.
      const objet = etat.inventaire[index];
      const s = statsOutil(objet);
      const n = statsOutil(objet, EQUILIBRAGE, objet.niveau + 1);
      const base = { icone: id, nom: def.nom, niveau: s.niveau, niveauMax: s.niveauMax, sous: `emplacement ${index + 1}`, description: def.description };
      if (!n) {
        return carteArticle({
          ...base, etat: 'max',
          comparaison: ligneComparaison('Par action', null, texteFourchette(s)) +
            ligneComparaison('Capacité', null, `${s.capacite} déchets`) +
            ligneComparaison('Débit', null, parSeconde(debitMoyen(s))) +
            (s.passif ? lignePassif(textePassif(s.passif)) : ''),
        });
      }
      return carteArticle({
        ...base,
        etat: etatPrix(n.prix, etat.capsules), prix: n.prix, capsules: etat.capsules,
        texteBouton: `Niveau ${n.niveau}`, action: { type: 'ameliorerOutil', index },
        comparaison: ligneReference(`Amélioration niveau ${s.niveau} → ${n.niveau}`) +
          ligneComparaison('Par action', texteFourchette(s), texteFourchette(n)) +
          ligneComparaison('Recharge', secondes(s.recharge), secondes(n.recharge)) +
          ligneComparaison('Capacité', `${s.capacite}`, `${n.capacite}`, variation(s.capacite, n.capacite)) +
          ligneComparaison('Débit', parSeconde(debitMoyen(s)), parSeconde(debitMoyen(n)), variation(debitMoyen(s), debitMoyen(n))) +
          (n.passif ? lignePassif(s.passif && textePassif(s.passif) !== textePassif(n.passif)
            ? `${textePassif(s.passif)} → ${textePassif(n.passif)}` : textePassif(n.passif)) : ''),
      });
    }

    // Pas encore possédé : achat, comparé à l'objet actif.
    const actif = statsOutil(outilActif(etat));
    const n = statsOutil({ outil: id, niveau: 1 });
    const plein = inventairePlein(etat);
    return carteArticle({
      icone: id, nom: def.nom, niveau: 0, niveauMax: n.niveauMax, sous: plein ? 'remplacera un objet' : 'nouvel objet',
      description: def.description,
      etat: etatPrix(n.prix, etat.capsules), prix: n.prix, capsules: etat.capsules,
      texteBouton: 'Acheter', action: { type: 'acheterOutil', outil: id },
      comparaison: (actif ? ligneReference(`Comparé à ton objet actif : ${actif.nom} niv. ${actif.niveau}`) : '') +
        ligneComparaison('Par action', actif ? texteFourchette(actif) : null, texteFourchette(n)) +
        ligneComparaison('Recharge', actif ? secondes(actif.recharge) : null, secondes(n.recharge)) +
        ligneComparaison('Capacité', actif ? `${actif.capacite}` : null, `${n.capacite}`, actif ? variation(actif.capacite, n.capacite) : null) +
        ligneComparaison('Débit', actif ? parSeconde(debitMoyen(actif)) : null, parSeconde(debitMoyen(n)),
          actif ? variation(debitMoyen(actif), debitMoyen(n)) : null) +
        (n.passif ? lignePassif(`Passif : ${textePassif(n.passif)}`) : ''),
    });
  }

  // --------------------------------------------------------------- valorisation
  function cartesValorisation(etat) {
    const prochaine = prochaineValorisation(etat);
    const actuel = multiplicateurGain(etat);
    const debit = debitMoyen(statsOutil(outilActif(etat)));
    return EQUILIBRAGE.valorisations.map((v) => {
      const achete = etat.valorisations.includes(v.id);
      const estProchaine = prochaine?.id === v.id;
      const ici = v.ile === etat.ileActuelle;
      if (!achete && !ici && !estProchaine) return ''; // paliers vendus ailleurs, révélés plus tard
      const apres = actuel * v.multiplicateur;
      const base = { icone: v.id, nom: v.nom, sous: `gain × ${formaterDecimal(v.multiplicateur)}`, description: v.description };
      if (achete) {
        return carteArticle({ ...base, etat: 'acquis', comparaison: ligneComparaison('Multiplicateur', null, `× ${formaterDecimal(v.multiplicateur)}`) });
      }
      const comparaison = ligneComparaison('Gain par déchet', `${formaterDecimal(actuel)}`, `${formaterDecimal(apres)}`, variation(actuel, apres)) +
        ligneComparaison('Objet actif', `${formaterDecimal(debit * actuel)}/s`, `${formaterDecimal(debit * apres)}/s`) +
        ligneReference('S\'applique à la vente : vends après l\'achat pour en profiter.');
      if (!ici) return carteArticle({ ...base, etat: 'verrouille', prix: v.prix, comparaison, raison: 'Vendu sur une autre île' });
      if (!estProchaine) return carteArticle({ ...base, etat: 'verrouille', prix: v.prix, comparaison, raison: 'Achète d\'abord le palier précédent' });
      return carteArticle({
        ...base, etat: etatPrix(v.prix, etat.capsules), prix: v.prix, capsules: etat.capsules,
        texteBouton: 'Acheter', action: { type: 'acheterValorisation', id: v.id }, comparaison,
      });
    }).join('');
  }

  function rendre(etat) {
    const b = boutiqueIle(etat.ileActuelle);
    $('boutique-nom').textContent = b?.nom ?? 'Kiosque';
    $('boutique-ile').textContent = EQUILIBRAGE.iles[etat.ileActuelle]?.nom ?? '';
    $('boutique-capsules').querySelector('.chiffre').textContent = formaterNombre(etat.capsules);
    // Bandeau de vente : déchets portés par tout l'inventaire → capsules.
    const portes = chargeTotale(etat);
    $('vente-quantite').textContent = `${formaterNombre(portes)} déchet${portes >= 2 ? 's' : ''}`;
    $('vente-valeur').innerHTML = prix(valeurVente(etat));
    $('vente-bouton').disabled = portes <= 0;
    $('boutique-vente').classList.toggle('vide', portes <= 0);
    contenu.innerHTML = onglet === 'outils'
      ? (b?.outils ?? []).map((id) => carteOutil(etat, id)).join('')
      : cartesValorisation(etat);
  }

  // --------------------------------------------------------------- remplacement
  function ouvrirRemplacement(outil) {
    achatEnAttente = { outil };
    const def = EQUILIBRAGE.outils[outil];
    $('remplacer-texte').innerHTML = `Pour acheter ${icone(outil)} <b>${def.nom}</b>, choisis l'objet à remplacer :`;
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
  $('vente-bouton').addEventListener('click', () => envoyer({ type: 'vendre' }));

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
