// Simulateur d'équilibrage : un joueur automatique joue une partie complète avec
// la VRAIE logique du jeu (appliquerAction) et affiche le temps passé sur chaque île.
// Usage : npm run simuler   (option : --heures=30 pour arrêter plus tôt/tard)
//
// Le joueur simulé : ramasse à la main (efficacité réglable), vend quand ses objets
// sont pleins (et régulièrement la réserve), achète l'article qui rapporte le plus
// par capsule dépensée, et prend le bateau dès qu'une île est détectée.

import { EQUILIBRAGE as D } from '../src/donnees/equilibrage.js';
import { creerEtatInitial, statsEffectives, bonusRamassage, chanceDouble, debitMoyen, multiplicateurGain, placeRestante, restantIle } from '../src/logique/etat.js';
import { empechementEquipement } from '../src/logique/equipement.js';
import { appliquerAction } from '../src/logique/actions.js';
import { debitsAuto, prochainNiveauAuto, prerequisManquants, capaciteReserve } from '../src/logique/automatisation.js';
import { destinations } from '../src/logique/voyage.js';

const EFFICACITE_MANUELLE = 0.7; // un vrai joueur ne clique pas à chaque fin de recharge
const HEURES_MAX = Number(process.argv.find((a) => a.startsWith('--heures='))?.split('=')[1] ?? 40);

let e = creerEtatInitial();
const act = (a) => { e = appliquerAction(e, a); return e; };
const jalons = [];
const jalon = (texte) => { jalons.push([e.temps, texte]); console.log(`${heure(e.temps).padStart(8)}  ${texte}`); };
function heure(s) { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return `${h} h ${String(m).padStart(2, '0')}`; }

const ile = () => e.ileActuelle;
const zonePleine = () => {
  const zs = Object.entries(e.iles[ile()].zones).filter(([, z]) => z.restant > 0);
  zs.sort((a, b) => b[1].restant - a[1].restant);
  return zs[0]?.[0] ?? null;
};
const debitManuel = (objet, etat = e) => {
  const s = statsEffectives(etat, objet);
  const z = zonePleine();
  return s && z ? debitMoyen(s, bonusRamassage(etat, z)) * (1 + chanceDouble(etat)) * EFFICACITE_MANUELLE : 0;
};
const revenuParSeconde = (etat = e) => {
  let auto = 0, carburant = 0;
  for (const id of Object.keys(etat.iles)) { const d = debitsAuto(etat, id); auto += d.moyen; carburant += d.entretien; }
  const manuel = restantIle(etat, etat.ileActuelle) > 0 ? debitManuel(etat.inventaire[etat.emplacementActif], etat) : 0;
  return (manuel + auto) * multiplicateurGain(etat) - carburant;
};

/** Capsules qu'on peut dépenser : on garde 2 minutes de carburant pour ne pas tomber en panne. */
const dispo = () => e.capsules - 120 * Object.keys(e.iles).reduce((s, id) => s + debitsAuto(e, id).entretien, 0);

/** Achats : tant qu'un article rentable est abordable, acheter le meilleur (gain / prix). */
function acheter() {
  for (let garde = 0; garde < 50; garde++) {
    const base = revenuParSeconde();
    const candidats = [];
    const essai = (action, prix) => {
      if (!(prix <= dispo())) return;
      const apres = appliquerAction(e, action);
      if (apres === e || apres.capsules === e.capsules) return; // refusé
      const gain = revenuParSeconde(apres) - base;
      if (gain > 0) candidats.push({ action, score: gain / prix });
    };
    const boutique = D.boutiques[ile()];
    // Outils : améliorer, ou acheter (en remplaçant l'objet le moins utile)
    e.inventaire.forEach((o, index) => {
      const n = D.outils[o.outil].niveaux[o.niveau];
      if (n) essai({ type: 'ameliorerOutil', index }, n.prix);
    });
    for (const id of boutique?.outils ?? []) {
      if (e.inventaire.some((o) => o.outil === id)) continue;
      const remplacer = e.inventaire.length >= D.emplacementsInventaire
        ? e.inventaire.reduce((m, o, i, t) => (debitManuel(o) < debitManuel(t[m]) ? i : m), 0) : undefined;
      essai({ type: 'acheterOutil', outil: id, remplacer }, D.outils[id].niveaux[0].prix);
    }
    // Équipement et association : achetés s'ils augmentent le revenu ; sinon (capacité,
    // vitesse, portée) dès qu'ils coûtent moins de 20 % des capsules.
    for (const [id, def] of Object.entries(D.equipements)) {
      if (empechementEquipement(e, id) || def.prix > dispo()) continue;
      const f = def.effet;
      if (f.capacite || f.vitesse || f.portee) {
        if (def.prix <= dispo() * 0.2) candidats.push({ action: { type: 'acheterEquipement', id }, score: 1e9 });
      } else essai({ type: 'acheterEquipement', id }, def.prix);
    }
    // Valorisation
    const v = D.valorisations.find((x) => !e.valorisations.includes(x.id));
    if (v) essai({ type: 'acheterValorisation', id: v.id }, v.prix);
    // Automatisation
    for (const id of boutique?.automatisation ?? []) {
      const s = prochainNiveauAuto(e, ile(), id);
      if (!s || Object.keys(prerequisManquants(e, ile(), id)).length) continue;
      if (id === 'reserve') { // la réserve doit tenir au moins 2 min de production
        if (capaciteReserve(e, ile()) < debitsAuto(e, ile()).moyen * 120 && s.prix <= dispo()) candidats.push({ action: { type: 'acheterAutomatisation', id }, score: Infinity });
        continue;
      }
      if (id === 'vente_automatique' || id === 'local_repos' || id === 'bornes_recharge' || id === 'centrale_solaire') {
        // utiles indirectement : achetés dès qu'ils sont abordables à moins de 20 % des capsules
        if (s.prix <= dispo() * 0.2 || (id === 'centrale_solaire' && debitsAuto(e, ile()).energie.facteur < 1 && s.prix <= dispo())) {
          candidats.push({ action: { type: 'acheterAutomatisation', id }, score: 1e9 });
        }
        continue;
      }
      essai({ type: 'acheterAutomatisation', id }, s.prix);
    }
    if (!candidats.length) return;
    candidats.sort((a, b) => b.score - a.score);
    const choix = candidats[0].action;
    act(choix);
    if (choix.type === 'acheterAutomatisation' && e.iles[ile()].auto.niveaux[choix.id] === 1) {
      jalon(`  1er achat : ${D.automatisation[choix.id].nom} (${D.iles[ile()].nom})`);
    }
    if (choix.type === 'acheterValorisation') jalon(`  palier : ${D.valorisations.find((x) => x.id === choix.id).nom}`);
    if (choix.type === 'acheterOutil') jalon(`  outil : ${D.outils[choix.outil].nom}`);
    if (choix.type === 'acheterEquipement') jalon(`  ${D.equipements[choix.id].categorie} : ${D.equipements[choix.id].nom}`);
  }
}

/** Garder actif le meilleur outil qui a encore de la place. */
function choisirOutil() {
  let meilleur = -1, debit = -1;
  e.inventaire.forEach((o, i) => { const d = debitManuel(o); if (placeRestante(o, D, e) > 0 && d > debit) { debit = d; meilleur = i; } });
  if (meilleur >= 0 && meilleur !== e.emplacementActif) act({ type: 'choisirEmplacement', index: meilleur });
}

let prochaineDecision = 0;
const iles = Object.keys(D.iles).filter((id) => !D.iles[id].secrete); // îles secrètes : bonus non comptés
const propre = new Set();
console.log('Simulation (efficacité manuelle', EFFICACITE_MANUELLE * 100, '%)…\n');
while (e.temps < HEURES_MAX * 3600 && e.totalRamasse < D.totalDechets) {
  if (e.voyage) { act({ type: 'tick', dt: 1 }); if (!e.voyage) jalon(`arrivée : ${D.iles[ile()].nom}`); continue; }
  // Ramassage manuel tant qu'il compte (inutile une fois l'automatisation 100× plus forte)
  const auto = Object.keys(e.iles).reduce((s, id) => s + debitsAuto(e, id).moyen, 0);
  const manuel = debitManuel(e.inventaire[e.emplacementActif]);
  const z = zonePleine();
  if (z && manuel * 100 > auto) {
    choisirOutil();
    if (placeRestante(e.inventaire[e.emplacementActif], D, e) <= 0) act({ type: 'vendre' });
    act({ type: 'ramasser', zone: z });
    act({ type: 'tick', dt: statsEffectives(e, e.inventaire[e.emplacementActif]).recharge / EFFICACITE_MANUELLE });
  } else {
    act({ type: 'tick', dt: auto > 1e5 ? 10 : 2 });
  }
  if (e.temps >= prochaineDecision) {
    prochaineDecision = e.temps + 20;
    act({ type: 'vendre' }); // vend objets + réserve de l'île
    acheter();
    for (const id of iles) {
      if (!propre.has(id) && restantIle(e, id) === 0) { propre.add(id); jalon(`${D.iles[id].nom} propre à 100 %`); }
    }
    const dest = destinations(e).filter((d) => !e.iles[d.id].visitee && !D.iles[d.id].secrete);
    if (dest.length && restantIle(e, ile()) === 0) {
      if (!e.bateau && e.capsules >= D.voyage.prixBateau) { act({ type: 'acheterBateau' }); jalon('bateau acheté'); }
      if (e.bateau) { act({ type: 'partir', vers: dest[0].id }); }
    }
  }
}
console.log('');
if (e.totalRamasse >= D.totalDechets) jalon('FIN DU JEU : 5,5 milliards ramassés');
else console.log(`Arrêt à ${heure(e.temps)} : ${(e.totalRamasse / D.totalDechets * 100).toFixed(3)} % ramassés, ${Math.round(revenuParSeconde())} capsules/s`);
const a = e.iles.grande.auto.niveaux;
console.log(`Équipement et association : ${e.equipements.length}/${Object.keys(D.equipements).length}`);
console.log('Automatisation Grande Île :', Object.entries(a).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(', '));
