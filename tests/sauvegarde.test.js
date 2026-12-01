import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUILIBRAGE } from '../src/donnees/equilibrage.js';
import { creerEtatInitial } from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';
import { serialiser, relire, dureeHorsLigne } from '../src/logique/sauvegarde.js';
import { formaterNombre } from '../src/logique/format.js';

const D = { // variante « île 2 » : l'île vend l'automatisation
  ...EQUILIBRAGE,
  boutiques: { ...EQUILIBRAGE.boutiques, village: { ...EQUILIBRAGE.boutiques.village, automatisation: Object.keys(EQUILIBRAGE.automatisation) } },
};
const act = (e, a, donnees = EQUILIBRAGE) => appliquerAction(e, a, { donnees });

function partieAvancee() {
  let e = { ...creerEtatInitial(), capsules: 50_000 };
  e = act(e, { type: 'acheterOutil', outil: 'rateau' });
  e = act(e, { type: 'ameliorerOutil', index: 1 });
  e = act(e, { type: 'acheterValorisation', id: 'tri_simple' });
  for (let i = 0; i < 5; i++) e = act(act(e, { type: 'ramasser', zone: 'sable' }), { type: 'tick', dt: 1 });
  for (let i = 0; i < 4; i++) e = act(e, { type: 'acheterAutomatisation', id: 'benevoles' }, D);
  return act(e, { type: 'tick', dt: 30 });
}

test('sauvegarder puis relire redonne exactement le même état', () => {
  const e = partieAvancee();
  const { etat, enregistreLe } = relire(serialiser(e, 1_700_000_000_000));
  assert.equal(enregistreLe, 1_700_000_000_000);
  // Les « derniers événements » (lus par les effets visuels) sont remis à zéro au chargement.
  assert.deepEqual(etat, { ...e, dernierRamassage: null, derniereVente: null, dernierRattrapage: null });
});

test('une partie relue continue à l\'identique (générateur à graine conservé)', () => {
  const e = partieAvancee();
  const r = relire(serialiser(e, 1)).etat;
  const a = act(act(e, { type: 'tick', dt: 5 }), { type: 'ramasser', zone: 'dune' });
  const b = act(act(r, { type: 'tick', dt: 5 }), { type: 'ramasser', zone: 'dune' });
  assert.deepEqual(a, b);
});

test('fichier invalide : message clair en français, jamais de plantage', () => {
  assert.throws(() => relire('pas du json'), /JSON invalide/);
  assert.throws(() => relire('{"format":"autre"}'), /pas une sauvegarde de Clean Island/);
  assert.throws(() => relire(JSON.stringify({ format: 'plage-propre', version: 99, etat: {} })), /version inconnue/);
});

test('sauvegarde abîmée ou ancienne : complétée avec des valeurs sûres', () => {
  const brut = {
    format: 'plage-propre', version: 1, enregistreLe: 5,
    etat: {
      capsules: -50, totalRamasse: 'beaucoup', graine: 7,
      inventaire: [{ outil: 'pince', niveau: 99 }, { outil: 'inconnu', niveau: 1 }, { outil: 'mains', niveau: 1, charge: 9999 }],
      iles: { village: { zones: { sable: { restant: 1e12 }, dune: { restant: 10 } } } },
      valorisations: ['tri_simple', 'faux'],
    },
  };
  const { etat } = relire(JSON.stringify(brut));
  assert.equal(etat.capsules, 0);
  assert.equal(etat.totalRamasse, 0);
  assert.deepEqual(etat.inventaire.map((o) => [o.outil, o.niveau]), [['pince', EQUILIBRAGE.outils.pince.niveaux.length], ['mains', 1]]);
  assert.equal(etat.inventaire[1].charge, EQUILIBRAGE.outils.mains.niveaux[0].capacite);
  assert.equal(etat.iles.village.zones.sable.restant, EQUILIBRAGE.iles.village.zones.sable.stock);
  assert.equal(etat.iles.village.zones.dune.restant, 10);
  assert.deepEqual(etat.valorisations, ['tri_simple']);
  assert.ok(etat.iles.village.auto, 'automatisation ajoutée');
  // et le jeu continue sans erreur
  act(act(etat, { type: 'tick', dt: 1 }), { type: 'ramasser', zone: 'sable' });
});

test('hors ligne : durée plafonnée, horloge qui recule = 0', () => {
  const h = 3600 * 1000;
  assert.deepEqual(dureeHorsLigne(0, 10 * h), { secondes: 0, absence: 0, plafonne: false });
  assert.equal(dureeHorsLigne(10 * h, 5 * h).secondes, 0);
  assert.equal(dureeHorsLigne(1 * h, 3 * h).secondes, 7200);
  const long = dureeHorsLigne(1, 100 * h);
  assert.equal(long.secondes, EQUILIBRAGE.horsLigne.plafondHeures * 3600);
  assert.equal(long.plafonne, true);
});

test('hors ligne : l\'automatisation de toutes les îles rattrape le temps, comme en jeu', () => {
  let e = { ...creerEtatInitial(), capsules: 1e6 };
  for (let i = 0; i < 6; i++) e = act(e, { type: 'acheterAutomatisation', id: 'benevoles' }, D);
  for (let i = 0; i < 4; i++) e = act(e, { type: 'acheterAutomatisation', id: 'reserve' }, D);
  // Sans météo ni événements (tirés au hasard à des instants qui dépendent du pas).
  const calme = { donnees: { ...EQUILIBRAGE, gestion: undefined } };
  const hors = appliquerAction(e, { type: 'rattraper', secondes: 1200 }, calme);
  let enJeu = e;
  for (let t = 0; t < 1200; t += 0.5) enJeu = appliquerAction(enJeu, { type: 'tick', dt: 0.5 }, calme);
  assert.ok(hors.dernierRattrapage.ramasse > 0);
  const ecart = Math.abs(hors.totalRamasse - enJeu.totalRamasse) / enJeu.totalRamasse;
  assert.ok(ecart < 0.02, `hors ligne ${hors.totalRamasse} ≈ en jeu ${enJeu.totalRamasse}`);
  // plafond appliqué même si l'appelant demande plus
  const tropLong = act(e, { type: 'rattraper', secondes: 1e9 });
  assert.equal(tropLong.dernierRattrapage.secondes, EQUILIBRAGE.horsLigne.plafondHeures * 3600);
});

test('île 1 sans automatisation : rien à rattraper hors ligne', () => {
  const e = act(creerEtatInitial(), { type: 'rattraper', secondes: 3600 });
  assert.equal(e.dernierRattrapage.ramasse, 0);
});

test('grands nombres lisibles bien au-delà de 5,5 milliards', () => {
  assert.equal(formaterNombre(5_498_800_000), '5,49 Md');
  assert.equal(formaterNombre(2.5e12), '2,50 Bn');
  assert.equal(formaterNombre(7.25e15), '7,25 Bd');
  assert.equal(formaterNombre(3e18), '3,00 Tn');
  assert.equal(formaterNombre(123_456_789_012), '123,4 Md');
});

test('nouveau nom : format « clean-island », anciennes sauvegardes « plage-propre » acceptées', () => {
  const e = creerEtatInitial();
  assert.equal(JSON.parse(serialiser(e, 1)).format, 'clean-island');
  const ancienne = JSON.stringify({ format: 'plage-propre', version: 3, enregistreLe: 1, etat: e });
  assert.deepEqual(relire(ancienne).etat, e);
});
