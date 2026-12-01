import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUILIBRAGE as D } from '../src/donnees/equilibrage.js';
import { creerEtatInitial, multiplicateurGain } from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';
import { debitsAuto } from '../src/logique/automatisation.js';
import { saison, meteo, facteursGestion, evenementEnCours } from '../src/logique/gestion.js';
import { avancementSucces } from '../src/logique/succes.js';
import { dureeTrajet } from '../src/logique/voyage.js';
import { serialiser, relire } from '../src/logique/sauvegarde.js';

const act = (e, a, donnees = D) => appliquerAction(e, a, { donnees });
const ticks = (e, s, pas = 5, donnees = D) => { for (let t = 0; t < s; t += pas) e = act(e, { type: 'tick', dt: pas }, donnees); return e; };
const G = D.gestion;
const sansEvenement = { ...D, gestion: { ...G, evenements: { ...G.evenements, premier: 1e12 } } };
const avecMeteo = (e, id) => ({ ...e, gestion: { ...e.gestion, meteo: id, meteoFin: 1e12 } });

test('saisons : elles tournent avec le temps de jeu ; l\'été ramasse plus, l\'hiver moins', () => {
  const a = (t) => saison({ ...creerEtatInitial(), temps: t });
  assert.equal(a(0).id, 'printemps');
  assert.equal(a(G.dureeSaison + 1).id, 'ete');
  assert.equal(a(3 * G.dureeSaison + 1).id, 'hiver');
  assert.equal(a(4 * G.dureeSaison + 1).id, 'printemps');
  assert.equal(a(4 * G.dureeSaison + 1).annee, 1);
  const ete = { ...creerEtatInitial(), temps: G.dureeSaison + 10 };
  assert.equal(facteursGestion(ete).ramassage, 1.15);
  assert.equal(facteursGestion({ ...ete, temps: 3 * G.dureeSaison + 10 }).ramassage, 0.9);
  // L'automatisation suit la saison.
  const base = { ...creerEtatInitial(), ileActuelle: 'mouettes' };
  base.iles.mouettes.auto.niveaux.benevoles = 4;
  const printemps = debitsAuto(base, 'mouettes').benevolesPlein;
  assert.ok(Math.abs(debitsAuto({ ...base, temps: G.dureeSaison + 10 }, 'mouettes').benevolesPlein / printemps - 1.15) < 1e-9);
});

test('météo : change au hasard selon la saison (pas de tempête en été), de façon reproductible', () => {
  const compter = (debut, graine) => {
    let e = { ...creerEtatInitial(D, graine), temps: debut, gestion: { ...creerEtatInitial().gestion, meteoFin: debut } };
    const vus = {};
    for (let i = 0; i < 400; i++) { // 400 tirages : on force un changement à chaque pas
      e = act({ ...e, temps: debut, gestion: { ...e.gestion, meteoFin: debut } }, { type: 'tick', dt: 0.001 }, sansEvenement);
      vus[e.gestion.meteo] = (vus[e.gestion.meteo] ?? 0) + 1;
    }
    return vus;
  };
  const ete = compter(G.dureeSaison + 1, 3);
  assert.equal(ete.tempete ?? 0, 0);
  assert.ok(ete.soleil > 200);
  const hiver = compter(3 * G.dureeSaison + 1, 3);
  assert.ok((hiver.tempete ?? 0) > 40, `tempêtes en hiver : ${hiver.tempete}`);
  assert.deepEqual(compter(3 * G.dureeSaison + 1, 3), hiver, 'même graine, même météo');
});

test('tempête : ralentit véhicules et bateaux collecteurs, la centrale solaire et les traversées', () => {
  let e = { ...creerEtatInitial(), ileActuelle: 'grande', bateau: true };
  Object.assign(e.iles.grande.auto.niveaux, { camion: 2, bateau_collecteur: 2, centrale_solaire: 1, usine_recyclage: 1 });
  e.iles.mouettes.decouverte = true;
  const soleil = debitsAuto(avecMeteo(e, 'soleil'), 'grande');
  const tempete = debitsAuto(avecMeteo(e, 'tempete'), 'grande');
  assert.ok(Math.abs(tempete.parId.camion / soleil.parId.camion - G.meteo.types.tempete.vehicules) < 1e-9);
  assert.ok(Math.abs(tempete.parId.bateau_collecteur / soleil.parId.bateau_collecteur - G.meteo.types.tempete.bateau) < 1e-9);
  assert.ok(tempete.energie.fournie < soleil.energie.fournie);
  const depart = act(avecMeteo(e, 'tempete'), { type: 'partir', vers: 'mouettes' });
  assert.ok(Math.abs(depart.voyage.duree - dureeTrajet(e, 'mouettes') * G.meteo.types.tempete.trajet) < 1e-9);
  assert.equal(depart.stats.traverseesTempete, 1);
});

test('événements : arrivent au hasard, durent un temps fixe, puis reviennent plus tard', () => {
  let e = ticks(creerEtatInitial(), G.evenements.premier - 5);
  assert.equal(evenementEnCours(e), null);
  e = ticks(e, 10);
  const ev = evenementEnCours(e);
  assert.ok(ev, 'premier événement');
  assert.notEqual(ev.id, 'sponsor', 'pas de sponsor sans automatisation');
  assert.equal(e.stats.evenements, 1);
  e = ticks(e, ev.duree + 5);
  assert.equal(evenementEnCours(e), null);
  const prochain = e.gestion.prochainEvenement - e.temps;
  assert.ok(prochain > G.evenements.intervalleMin - 10 && prochain <= G.evenements.intervalleMax);
});

test('marée de déchets : on ramasse plus, mais le prix de vente ne change pas', () => {
  const base = { ...creerEtatInitial(), capsules: 1e6, valorisations: ['tri_simple'] };
  const maree = { ...base, gestion: { ...base.gestion, evenement: { id: 'maree', debut: 0, fin: 1e9 }, prochainEvenement: 1e12 } };
  assert.equal(facteursGestion(maree).ramassage, G.evenements.types.maree.effet.ramassage);
  base.inventaire = [{ outil: 'filet', niveau: 1, charge: 0 }];
  maree.inventaire = base.inventaire;
  const jouer = (x) => {
    for (let i = 0; i < 300; i++) x = act(act(act(x, { type: 'ramasser', zone: 'sable' }, sansEvenement), { type: 'vendre' }, sansEvenement), { type: 'tick', dt: 1 }, sansEvenement);
    return x;
  };
  const a = jouer(maree), b = jouer(base);
  assert.ok(a.stats.ramasseManuel > 1.3 * b.stats.ramasseManuel, `${a.stats.ramasseManuel} / ${b.stats.ramasseManuel}`);
  const v = act(act(a, { type: 'ramasser', zone: 'sable' }, sansEvenement), { type: 'vendre' }, sansEvenement);
  assert.equal(v.derniereVente.gain, v.derniereVente.quantite * multiplicateurGain(a));
});

test('succès : débloqués au bon moment, gardés par la sauvegarde ; données valides', () => {
  let e = act(creerEtatInitial(), { type: 'ramasser', zone: 'sable' });
  assert.ok(e.succes.premier_dechet !== undefined);
  assert.equal(e.dernierSucces.id, 'premier_dechet');
  assert.equal(e.succes.mille, undefined);
  const r = relire(serialiser(e, 0)).etat;
  assert.deepEqual(r.succes, e.succes);
  // Chaque succès a une condition connue, qui renvoie un avancement chiffré.
  const ids = new Set();
  for (const s of D.succes) {
    assert.ok(!ids.has(s.id), `succès en double : ${s.id}`); ids.add(s.id);
    const a = avancementSucces(creerEtatInitial(), s.condition);
    assert.ok(Number.isFinite(a.valeur) && a.objectif > 0, s.id);
    if (s.condition.ile) assert.ok(D.iles[s.condition.ile], s.id);
    if (s.condition.type === 'auto') assert.ok(D.automatisation[s.condition.id], s.id);
  }
  assert.equal(avancementSucces(creerEtatInitial(), { type: 'valorisations', valeur: 0 }).objectif, 0);
  assert.equal(D.succes.find((s) => s.id === 'valorisation').condition.valeur, D.valorisations.length);
});
