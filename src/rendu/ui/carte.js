// Carte des îles (touche M, ou E au bateau) : îles connues, nettoyage, réserve,
// radar et départs en bateau. Lit l'état ; le départ est une action « partir ».

import { EQUILIBRAGE } from '../../donnees/equilibrage.js';
import { fractionNettoyee, conditionRadar, dureeTrajet, empechementDepart } from '../../logique/voyage.js';
import { compteSecrets } from '../../logique/secrets.js';
import { formaterNombre, formaterPourcentage } from '../../logique/format.js';
import { carteArticle, ligneComparaison } from './cartes.js';
import { icone } from './icones.js';

const $ = (id) => document.getElementById(id);

function restant(etat, ile) {
  return Object.values(etat.iles[ile].zones).reduce((s, z) => s + z.restant, 0);
}

export function creerCarte({ envoyer, surFermeture }) {
  const ecran = $('carte');
  const contenu = $('carte-contenu');
  let auBateau = false;
  let signature = '';

  function carteIle(etat, id) {
    const def = EQUILIBRAGE.iles[id];
    const ile = etat.iles[id];
    const ici = etat.ileActuelle === id;
    if (def.secrete && !ile.decouverte) return ''; // une île secrète n'apparaît qu'une fois trouvée
    if (!ile.decouverte) {
      const c = conditionRadar(etat, id);
      const depuis = EQUILIBRAGE.iles[c?.depuis]?.nom ?? '?';
      return carteArticle({
        icone: 'radar', nom: 'Île inconnue', sous: 'pas encore détectée',
        description: `Le radar la détectera quand « ${depuis} » sera propre à ${Math.round((c?.seuil ?? 1) * 100)} %.`,
        comparaison: ligneComparaison(`${depuis} nettoyée`, null, formaterPourcentage(c?.fraction ?? 0, 1, 2)),
        etat: 'verrouille', raison: 'Île pas encore détectée par le radar',
      });
    }
    const auto = ile.auto;
    const comparaison = def.secrete ? ligneComparaison('Kiosque', null, EQUILIBRAGE.boutiques[id]?.nom ?? '') : ligneComparaison('Nettoyée', null, formaterPourcentage(fractionNettoyee(etat, id), 1, 2)) +
      ligneComparaison('Déchets restants', null, formaterNombre(restant(etat, id))) +
      (auto?.niveaux.benevoles ? ligneComparaison('Bénévoles', null, `${auto.niveaux.benevoles}`) : '') +
      (auto?.reserve ? ligneComparaison('Réserve à vendre', null, formaterNombre(auto.reserve)) : '');
    const base = { icone: def.secrete ? 'ile_secrete' : 'ile', nom: def.nom, comparaison,
      description: def.secrete ? 'Île secrète : pas de déchets, mais des objets légendaires.' : '' };
    if (ici) return carteArticle({ ...base, sous: 'tu es ici', etat: 'acquis', badge: 'Tu es ici' });
    const duree = dureeTrajet(etat, id);
    base.sous = duree ? `${duree} s de traversée${ile.visitee ? ' (voyage rapide)' : ''}` : '';
    const empeche = empechementDepart(etat, id) ?? (auBateau ? null : 'Va au bateau, au bout du quai (touche E)');
    if (empeche) return carteArticle({ ...base, etat: 'verrouille', raison: empeche });
    return carteArticle({ ...base, etat: 'disponible', texteBouton: 'Partir', action: { type: 'partir', vers: id } });
  }

  function rendre(etat) {
    const s = compteSecrets(etat);
    const indice = carteArticle({
      icone: 'ile_secrete', nom: 'Îles secrètes', sous: `${s.trouvees} / ${s.total} trouvées`,
      description: s.trouvees < s.total
        ? 'De petites îles cachées, invisibles sur la carte. Ouvre l\'œil : une bouteille à la mer, une traversée… elles se trouvent au hasard.'
        : 'Tu as trouvé toutes les îles secrètes !',
      etat: s.trouvees < s.total ? 'verrouille' : 'acquis', raison: 'Encore cachées', badge: s.trouvees < s.total ? undefined : 'Toutes trouvées',
    });
    contenu.innerHTML = Object.keys(EQUILIBRAGE.iles).map((id) => carteIle(etat, id)).join('') + indice +
      (etat.bateau ? '' : `<div class="info-bloquee">${icone('bateau')}<div><b>Pas encore de bateau.</b>
        <p>Achète le bateau de l'association au kiosque (onglet Voyage) pour partir vers les îles détectées par le radar.</p></div></div>`);
    $('carte-titre-sous').textContent = auBateau ? 'Au bateau : choisis ta destination' : 'Pour partir, va au bateau au bout du quai';
  }

  contenu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-action]');
    if (!b || b.disabled) return;
    envoyer(JSON.parse(b.dataset.action));
    surFermeture('depart');
  });
  $('carte-fermer').addEventListener('click', () => surFermeture(true));

  return {
    get ouverte() { return !ecran.classList.contains('cache'); },
    ouvrir(etat, depuisBateau) {
      auBateau = depuisBateau;
      signature = '';
      ecran.classList.remove('cache');
      this.afficher(etat);
    },
    fermer() { ecran.classList.add('cache'); },
    afficher(etat) {
      if (!this.ouverte) return;
      const iles = Object.entries(etat.iles).map(([k, i]) => [k, i.decouverte, i.visitee, Math.round(restant(etat, k) / 100), i.auto?.reserve]);
      const sig = JSON.stringify([auBateau, etat.bateau, etat.ileActuelle, iles]);
      if (sig === signature) return;
      signature = sig;
      rendre(etat);
    },
  };
}
