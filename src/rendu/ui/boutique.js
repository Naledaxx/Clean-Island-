// Écran du shop de l'île (par-dessus le jeu, souris libérée).
// Lit l'état pour afficher les articles et le gain avant/après achat ;
// chaque achat est une action envoyée à la logique.

import { EQUILIBRAGE } from '../../donnees/equilibrage.js';
import {
  statsEffectives, debitMoyen, multiplicateurGain, boutiqueIle, prochaineValorisation, inventairePlein, outilActif,
  valeurVente, aVendre, reserveIle, bonusRamassage, chanceDouble, facteurVitesse,
} from '../../logique/etat.js';
import { effetsEquipement, empechementEquipement, articlesEquipement, bonusCadence } from '../../logique/equipement.js';
import {
  debitsAuto, prochainNiveauAuto, prerequisManquants, capaciteReserve, dureeRepos, niveauAuto,
} from '../../logique/automatisation.js';
import { conditionRadar } from '../../logique/voyage.js';
import { formaterNombre, formaterDecimal } from '../../logique/format.js';
import { texteFourchette, textePassif, remplirEmplacement, nomZone, STYLES_OUTILS } from './inventaire.js';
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
  let dernierRendu = 0;
  let sourisEnfoncee = false;
  ecran.addEventListener('pointerdown', () => { sourisEnfoncee = true; });
  window.addEventListener('pointerup', () => { sourisEnfoncee = false; });

  // --------------------------------------------------------------- outils
  function carteOutil(etat, id) {
    const def = EQUILIBRAGE.outils[id];
    const index = etat.inventaire.findIndex((o) => o.outil === id);

    if (index >= 0) {
      // Déjà dans l'inventaire : amélioration au niveau suivant.
      const objet = etat.inventaire[index];
      const s = statsEffectives(etat, objet);
      const n = statsEffectives(etat, objet, EQUILIBRAGE, objet.niveau + 1);
      const base = { icone: id, nom: def.nom, niveau: s.niveau, niveauMax: s.niveauMax, sous: `${STYLES_OUTILS[def.style] ?? ''} · emplacement ${index + 1}`, description: def.description };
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
    const actif = statsEffectives(etat, outilActif(etat));
    const n = statsEffectives(etat, { outil: id, niveau: 1 });
    const plein = inventairePlein(etat);
    return carteArticle({
      icone: id, nom: def.nom, niveau: 0, niveauMax: n.niveauMax,
      sous: `${STYLES_OUTILS[def.style] ?? ''} · ${plein ? 'remplacera un objet' : 'nouvel objet'}`,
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
    const debit = debitMoyen(statsEffectives(etat, outilActif(etat)));
    return EQUILIBRAGE.valorisations.map((v) => {
      const achete = etat.valorisations.includes(v.id);
      const estProchaine = prochaine?.id === v.id;
      const ici = v.ile === etat.ileActuelle;
      if (!achete && !ici) return ''; // paliers vendus sur une autre île
      const apres = actuel * v.multiplicateur;
      const base = { icone: v.id, nom: v.nom, sous: `gain × ${formaterDecimal(v.multiplicateur)}`, description: v.description };
      if (achete) {
        return carteArticle({ ...base, etat: 'acquis', comparaison: ligneComparaison('Multiplicateur', null, `× ${formaterDecimal(v.multiplicateur)}`) });
      }
      const comparaison = ligneComparaison('Gain par déchet', `${formaterDecimal(actuel)}`, `${formaterDecimal(apres)}`, variation(actuel, apres)) +
        ligneComparaison('Objet actif', `${formaterDecimal(debit * actuel)}/s`, `${formaterDecimal(debit * apres)}/s`) +
        ligneReference('S\'applique à la vente : vends après l\'achat pour en profiter.');
      if (!estProchaine) return carteArticle({ ...base, etat: 'verrouille', prix: v.prix, comparaison, raison: 'Achète d\'abord le palier précédent' });
      return carteArticle({
        ...base, etat: etatPrix(v.prix, etat.capsules), prix: v.prix, capsules: etat.capsules,
        texteBouton: 'Acheter', action: { type: 'acheterValorisation', id: v.id }, comparaison,
      });
    }).join('');
  }

  // --------------------------------------------------------------- équipement et association
  const pourcent = (x) => `${formaterDecimal(x * 100, 0)} %`;
  const NOMS_CATEGORIES = { benevoles: 'bénévoles', machines: 'machines', vehicules: 'véhicules', robots: 'drones et robots', usine: 'usine', toutes: 'toute l\'automatisation' };

  /** Lignes avant → après d'un article d'équipement (l'état « après » est simulé). */
  function comparaisonEquipement(etat, id) {
    const f = EQUILIBRAGE.equipements[id].effet;
    const apres = { ...etat, equipements: [...(etat.equipements ?? []), id] };
    const ea = effetsEquipement(etat), ep = effetsEquipement(apres);
    const objet = outilActif(etat);
    const sa = statsEffectives(etat, objet), sp = statsEffectives(apres, objet);
    let h = '';
    if (f.capacite || f.recharge) h += ligneReference(`Pour ton objet actif (${sa.nom}) et tous les autres :`);
    if (f.capacite) h += ligneComparaison('Capacité', `${sa.capacite}`, `${sp.capacite}`, variation(sa.capacite, sp.capacite));
    if (f.recharge) h += ligneComparaison('Recharge', secondes(sa.recharge), secondes(sp.recharge)) +
      ligneComparaison('Débit', parSeconde(debitMoyen(sa)), parSeconde(debitMoyen(sp)), variation(debitMoyen(sa), debitMoyen(sp)));
    if (f.portee) h += ligneComparaison('Portée', `${formaterDecimal(sa.portee, 1)} m`, `${formaterDecimal(sp.portee, 1)} m`);
    if (f.vitesse) h += ligneComparaison('Vitesse de marche', pourcent(facteurVitesse(etat)), pourcent(facteurVitesse(apres)));
    for (const z of Object.keys(f.quantite ?? {})) {
      const zone = z === 'partout' ? Object.keys(EQUILIBRAGE.iles[etat.ileActuelle].zones)[0] : z;
      h += ligneComparaison(z === 'partout' ? 'Ramassage partout' : `Ramassage sur ${nomZone(z)}`,
        `+${pourcent(bonusRamassage(etat, zone))}`, `+${pourcent(bonusRamassage(apres, zone))}`);
    }
    if (f.double) h += ligneComparaison('Chance de coup double', pourcent(chanceDouble(etat)), pourcent(chanceDouble(apres)));
    for (const c of Object.keys(f.cadence ?? {})) {
      h += ligneComparaison(`Cadence : ${NOMS_CATEGORIES[c] ?? c}`, `+${pourcent(bonusCadence(ea, c))}`, `+${pourcent(bonusCadence(ep, c))}`) +
        ligneReference('Sur toutes les îles');
    }
    if (f.entretien) h += ligneComparaison('Carburant des machines', pourcent(ea.entretien), pourcent(ep.entretien));
    return h;
  }

  /** Résumé court de l'effet d'un article (cartes déjà achetées). */
  function texteEffet(f) {
    const t = [];
    if (f.capacite) t.push(`+${pourcent(f.capacite)} de capacité`);
    if (f.recharge) t.push(`−${pourcent(f.recharge)} de recharge`);
    if (f.portee) t.push(`+${formaterDecimal(f.portee, 1)} m de portée`);
    if (f.vitesse) t.push(`+${pourcent(f.vitesse)} de vitesse de marche`);
    for (const [z, b] of Object.entries(f.quantite ?? {})) t.push(`+${pourcent(b)} ${z === 'partout' ? 'partout' : `sur ${nomZone(z)}`}`);
    if (f.double) t.push(`+${pourcent(f.double)} de coups doubles`);
    for (const [c, b] of Object.entries(f.cadence ?? {})) t.push(`+${pourcent(b)} de cadence (${NOMS_CATEGORIES[c] ?? c})`);
    if (f.entretien) t.push(`−${pourcent(f.entretien)} de carburant`);
    return t.join(', ');
  }

  function cartesEquipement(etat, categorie) {
    const ids = articlesEquipement(etat.ileActuelle, categorie);
    if (!ids.length) {
      return `<div class="info-bloquee">${icone('verrou')}<div><b>Rien de nouveau ici.</b>
        <p>Les articles de cette île sont déjà en vente ailleurs, ou arriveront plus tard.</p></div></div>`;
    }
    return ids.map((id) => {
      const def = EQUILIBRAGE.equipements[id];
      const base = { icone: id, nom: def.nom, sous: 'achat unique', description: def.description };
      if ((etat.equipements ?? []).includes(id)) return carteArticle({ ...base, etat: 'acquis', comparaison: lignePassif(texteEffet(def.effet)) });
      const comparaison = comparaisonEquipement(etat, id);
      const raison = empechementEquipement(etat, id);
      if (raison) return carteArticle({ ...base, etat: 'verrouille', prix: def.prix, comparaison, raison });
      return carteArticle({
        ...base, etat: etatPrix(def.prix, etat.capsules), prix: def.prix, capsules: etat.capsules,
        texteBouton: 'Acheter', action: { type: 'acheterEquipement', id }, comparaison,
      });
    }).join('');
  }

  // --------------------------------------------------------------- automatisation
  const parMinute = (x) => `${formaterDecimal(x * 60, x * 60 >= 100 ? 0 : 1)}/min`;

  function statutAutomatisation(etat) {
    const ile = etat.ileActuelle;
    const auto = etat.iles[ile].auto;
    const d = debitsAuto(etat, ile);
    const cap = capaciteReserve(etat, ile);
    const nb = niveauAuto(etat, ile, 'benevoles');
    const plein = auto.reserve >= cap;
    const etatBenevoles = nb === 0 ? '<span class="petit">Aucun bénévole pour l\'instant</span>'
      : auto.enRepos
        ? `<span class="attente">Au repos — retour dans ${Math.ceil((1 - auto.energie) * dureeRepos(etat, ile))} s</span>`
        : `<span class="ok">Au travail — énergie ${Math.round(auto.energie * 100)} %</span>`;
    const machines = d.entretien > 0
      ? (auto.panne ? '<span class="alerte">En panne : plus de capsules pour le carburant</span>'
        : `<span class="ok">En marche</span> · carburant ${formaterDecimal(d.entretien * 60, 1)} capsules/min`)
      : '<span class="petit">Aucune machine pour l\'instant</span>';
    // Batterie (drones, robots) et énergie (usine), seulement quand elles servent.
    const nbRobots = niveauAuto(etat, ile, 'drone') + niveauAuto(etat, ile, 'robot');
    const bat = auto.batterie ?? { energie: 1, enRepos: false };
    const blocBatterie = nbRobots ? `<div class="bloc"><span class="titre-bloc">${icone('bornes_recharge')}Batterie (drones, robots)</span>
        ${bat.enRepos ? `<span class="attente">En recharge — ${Math.ceil((1 - bat.energie) * dureeRepos(etat, ile, EQUILIBRAGE, 'batterie'))} s</span>`
    : `<span class="ok">En vol / au travail — ${Math.round(bat.energie * 100)} %</span>`}
        <div class="barre"><div class="remplissage" style="width:${bat.energie * 100}%"></div></div></div>` : '';
    const blocEnergie = d.energie.besoin > 0 ? `<div class="bloc"><span class="titre-bloc">${icone('centrale_solaire')}Énergie de l'usine</span>
        <span class="valeur">${d.energie.fournie} / ${d.energie.besoin}</span>
        ${d.energie.facteur < 1 ? `<span class="alerte">Usine ralentie (${Math.round(d.energie.facteur * 100)} %) : agrandis la centrale</span>` : '<span class="ok">Énergie suffisante</span>'}</div>` : '';
    return `<div class="statut-auto">
      <div class="bloc"><span class="titre-bloc">${icone('benevoles')}Bénévoles : ${nb}</span>${etatBenevoles}
        <div class="barre"><div class="remplissage" style="width:${auto.energie * 100}%"></div></div></div>
      <div class="bloc"><span class="titre-bloc">${icone('aspirateur')}Machines</span>${machines}</div>
      <div class="bloc"><span class="titre-bloc">${icone('reserve')}Réserve de l'île</span>
        <span class="valeur">${formaterNombre(auto.reserve)} / ${formaterNombre(cap)}</span>
        ${plein ? '<span class="alerte">Pleine : vends pour relancer le ramassage</span>' : `<span class="petit">≈ ${parMinute(d.moyen)} en moyenne</span>`}
        <div class="barre"><div class="remplissage" style="width:${Math.min(100, (auto.reserve / cap) * 100)}%"></div></div></div>
      ${blocBatterie}${blocEnergie}
    </div>`;
  }

  function carteAutomatisation(etat, id) {
    const ile = etat.ileActuelle;
    const def = EQUILIBRAGE.automatisation[id];
    const n = niveauAuto(etat, ile, id);
    const suivant = prochainNiveauAuto(etat, ile, id);
    const base = { icone: id === 'benevoles' ? 'benevoles' : id, nom: def.nom, niveau: n, niveauMax: def.niveaux.length, description: def.description };
    const niveaux = etat.iles[ile].auto.niveaux;
    const apresNiveaux = { ...niveaux, [id]: n + 1 };
    const av = debitsAuto(etat, ile, EQUILIBRAGE, niveaux);
    const ap = debitsAuto(etat, ile, EQUILIBRAGE, apresNiveaux);
    let comparaison = '';
    if (def.cadence) { // articles qui ramassent
      base.sous = `${n} ${def.unite}${n >= 2 && !def.unite.endsWith('s') ? 's' : ''}`;
      comparaison = ligneComparaison('Nombre', `${n}`, `${n + 1}`) +
        ligneComparaison('Ramassage moyen', parMinute(av.moyen), parMinute(ap.moyen), variation(av.moyen, ap.moyen));
      if (def.entretien) comparaison += ligneComparaison('Carburant', `${formaterDecimal(av.entretien * 60, 1)}/min`, `${formaterDecimal(ap.entretien * 60, 1)}/min`);
      if (def.besoinEnergie) comparaison += ligneComparaison('Énergie demandée', `${av.energie.besoin}`, `${ap.energie.besoin}`);
      if (def.cycle === 'batterie') comparaison += ligneReference('Fonctionne sur batterie : pauses de recharge');
      if (id === 'benevoles') comparaison += ligneReference(`Chaque bénévole : +${Math.round(EQUILIBRAGE.bonusBenevole * 100)} % de cadence aux autres catégories`);
    } else if (id === 'local_repos' || id === 'bornes_recharge') {
      const cycle = id === 'local_repos' ? 'fatigue' : 'batterie';
      const reposAv = dureeRepos(etat, ile, EQUILIBRAGE, cycle);
      const reposAp = suivant ? suivant.repos : reposAv;
      comparaison = ligneComparaison(id === 'local_repos' ? 'Repos des bénévoles' : 'Temps de recharge', `${reposAv} s`, `${reposAp} s`, variation(reposAv, reposAp)) +
        ligneComparaison('Ramassage moyen', parMinute(av.moyen), parMinute(ap.moyen), variation(av.moyen, ap.moyen));
    } else if (id === 'reserve') {
      const capAv = capaciteReserve(etat, ile);
      comparaison = ligneComparaison('Capacité de la réserve', formaterNombre(capAv), formaterNombre(suivant ? suivant.capacite : capAv), suivant ? variation(capAv, suivant.capacite) : null);
    } else if (id === 'centrale_solaire') {
      comparaison = ligneComparaison('Énergie fournie', `${av.energie.fournie}`, `${ap.energie.fournie}`) +
        ligneComparaison('Ramassage moyen', parMinute(av.moyen), parMinute(ap.moyen), variation(av.moyen, ap.moyen));
    } else if (id === 'vente_automatique') {
      const partAv = n > 0 ? def.niveaux[n - 1].part : 0;
      comparaison = ligneComparaison('Part du prix de vente', `${Math.round(partAv * 100)} %`, `${Math.round((suivant?.part ?? partAv) * 100)} %`) +
        ligneReference('La réserve de cette île se vend toute seule, en continu');
    }
    if (!suivant) return carteArticle({ ...base, etat: 'max', comparaison: '' });
    const manque = prerequisManquants(etat, ile, id);
    if (Object.keys(manque).length) {
      const raison = 'Il faut ' + Object.entries(manque).map(([r, k]) => `${k} ${EQUILIBRAGE.automatisation[r].unite ?? EQUILIBRAGE.automatisation[r].nom}${k >= 2 ? 's' : ''}`).join(' et ');
      return carteArticle({ ...base, etat: 'verrouille', comparaison, raison });
    }
    return carteArticle({
      ...base, etat: etatPrix(suivant.prix, etat.capsules), prix: suivant.prix, capsules: etat.capsules,
      texteBouton: n === 0 ? 'Acheter' : `Niveau ${suivant.niveau}`, action: { type: 'acheterAutomatisation', id }, comparaison,
    });
  }

  // --------------------------------------------------------------- voyage
  function cartesVoyage(etat) {
    const prixBateau = EQUILIBRAGE.voyage.prixBateau;
    const bateau = etat.bateau
      ? carteArticle({ icone: 'bateau', nom: 'Bateau de l\'association', sous: 'amarré au bout du quai',
        description: 'Va au bout du quai et appuie sur E pour choisir ta destination.', etat: 'acquis' })
      : carteArticle({
        icone: 'bateau', nom: 'Bateau de l\'association', sous: 'achat unique',
        description: 'Une barque solide pour rejoindre les îles détectées par le radar. Elle t\'attendra au bout du quai.',
        etat: etatPrix(prixBateau, etat.capsules), prix: prixBateau, capsules: etat.capsules,
        texteBouton: 'Acheter', action: { type: 'acheterBateau' },
      });
    const radars = Object.keys(EQUILIBRAGE.iles).filter((id) => EQUILIBRAGE.iles[id].acces).map((id) => {
      const c = conditionRadar(etat, id);
      const depuis = EQUILIBRAGE.iles[c.depuis].nom;
      if (etat.iles[id].decouverte) {
        return carteArticle({ icone: 'radar', nom: `Radar : ${EQUILIBRAGE.iles[id].nom}`, sous: 'île détectée',
          description: 'Ouvre la carte (M) pour la voir, et prends le bateau pour y aller.', etat: 'acquis' });
      }
      return carteArticle({
        icone: 'radar', nom: 'Radar', sous: 'cherche une nouvelle île',
        description: `Nettoie « ${depuis} » à ${Math.round(c.seuil * 100)} % : le radar détectera la prochaine île.`,
        comparaison: ligneComparaison(`${depuis} nettoyée`, null, `${formaterDecimal(c.fraction * 100, 2)} %`),
        etat: 'verrouille', raison: `Nettoie « ${depuis} » à ${Math.round(c.seuil * 100)} %`,
      });
    });
    return bateau + radars.join('');
  }

  function rendre(etat) {
    const b = boutiqueIle(etat.ileActuelle);
    $('boutique-nom').textContent = b?.nom ?? 'Kiosque';
    $('boutique-ile').textContent = EQUILIBRAGE.iles[etat.ileActuelle]?.nom ?? '';
    $('boutique-capsules').querySelector('.chiffre').textContent = formaterNombre(etat.capsules);
    // Bandeau de vente : déchets portés par l'inventaire + réserve de l'île → capsules.
    const portes = aVendre(etat);
    const reserve = reserveIle(etat);
    $('vente-quantite').textContent = `${formaterNombre(portes)} déchet${portes >= 2 ? 's' : ''}` +
      (reserve > 0 ? ` (dont ${formaterNombre(reserve)} en réserve)` : '');
    $('vente-valeur').innerHTML = prix(valeurVente(etat));
    $('vente-bouton').disabled = portes <= 0;
    $('boutique-vente').classList.toggle('vide', portes <= 0);
    if (onglet === 'outils') contenu.innerHTML = (b?.outils ?? []).map((id) => carteOutil(etat, id)).join('');
    else if (onglet === 'valorisation') contenu.innerHTML = cartesValorisation(etat);
    else if (onglet === 'equipement' || onglet === 'association') contenu.innerHTML = cartesEquipement(etat, onglet);
    else if (onglet === 'voyage') contenu.innerHTML = cartesVoyage(etat);
    else if (EQUILIBRAGE.iles[etat.ileActuelle]?.secrete) {
      contenu.innerHTML = `<div class="info-bloquee">${icone('ile_secrete')}
        <div><b>Une île trop petite pour des machines.</b>
        <p>Ici, pas de déchets ni d'automatisation : seulement des objets légendaires, dans les onglets Outils, Équipement et Association.</p></div></div>`;
    } else if (!(b?.automatisation ?? []).length) {
      // Île 1 : tutoriel manuel, automatisation pas encore disponible.
      contenu.innerHTML = `<div class="info-bloquee">${icone('verrou')}
        <div><b>Pas encore de bénévoles ni de machines ici.</b>
        <p>Sur cette première île, tout se fait à la main : apprends à ramasser, vendre et choisir tes outils.
        L'association pourra recruter des bénévoles et acheter des machines sur la deuxième île.</p></div></div>`;
    } else contenu.innerHTML = statutAutomatisation(etat) + b.automatisation.map((id) => carteAutomatisation(etat, id)).join('');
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
      remplirEmplacement(div, objet, i, etatCourant);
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
      dernierRendu = 0;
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
      // L'automatisation change l'état en continu : on redessine au plus 3 fois par seconde,
      // et jamais pendant un clic (sinon le bouton serait remplacé sous la souris).
      const t = performance.now();
      if (sourisEnfoncee || t - dernierRendu < 330) return;
      const auto = etat.iles[etat.ileActuelle].auto;
      const sig = JSON.stringify([onglet, Math.floor(etat.capsules), etat.inventaire, etat.valorisations, etat.equipements, etat.emplacementActif,
        etat.bateau, etat.ileActuelle, onglet === 'voyage' ? Math.floor(etat.totalRamasse / 20) : 0,
        auto.niveaux, auto.reserve, auto.enRepos, auto.panne, Math.round(auto.energie * 50)]);
      if (sig === signature) return;
      signature = sig;
      dernierRendu = t;
      rendre(etat);
    },
  };
}
