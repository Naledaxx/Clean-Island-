import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUILIBRAGE } from '../src/donnees/equilibrage.js';
import { creerEtatInitial, restantIle, stockInitialIle } from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';
import { debitsAuto, capaciteReserve, prerequisManquants } from '../src/logique/automatisation.js';

const A = EQUILIBRAGE.automatisation;
// L'île 1 bloque l'automatisation (tutoriel manuel). Pour tester la mécanique, on
// utilise une variante des données où l'île vend l'automatisation, comme l'île 2.
const D = {
  ...EQUILIBRAGE,
  boutiques: { ...EQUILIBRAGE.boutiques, village: { ...EQUILIBRAGE.boutiques.village, automatisation: Object.keys(A) } },
};
const act = (e, a) => appliquerAction(e, a, { donnees: D });

test('île 1 (tutoriel) : l\'automatisation est bloquée', () => {
  const e = appliquerAction({ ...creerEtatInitial(), capsules: 1e9 }, { type: 'acheterAutomatisation', id: 'benevoles' });
  assert.equal(e.iles.village.auto.niveaux.benevoles, 0);
  assert.equal(e.capsules, 1e9);
});
const riche = (c = 1e9) => ({ ...creerEtatInitial(), capsules: c });
const acheter = (e, id, fois = 1) => { for (let i = 0; i < fois; i++) e = act(e, { type: 'acheterAutomatisation', id }); return e; };
const attendre = (e, secondes, pas = 0.5) => { for (let t = 0; t < secondes; t += pas) e = act(e, { type: 'tick', dt: pas }); return e; };

test('acheter des bénévoles : paliers à prix fixes, un bénévole par palier', () => {
  let e = riche(1e6);
  e = acheter(e, 'benevoles', 3);
  assert.equal(e.iles.village.auto.niveaux.benevoles, 3);
  assert.equal(1e6 - e.capsules, A.benevoles.niveaux[0].prix + A.benevoles.niveaux[1].prix + A.benevoles.niveaux[2].prix);
});

test('les bénévoles ramassent dans la réserve de l\'île (pas de capsules directes)', () => {
  let e = acheter(riche(1e6), 'benevoles', 2);
  const c = e.capsules;
  e = attendre(e, 20);
  const attendu = 2 * A.benevoles.cadence * 20;
  assert.ok(Math.abs(e.iles.village.auto.reserve - attendu) <= 1, `réserve ${e.iles.village.auto.reserve} ≈ ${attendu}`);
  assert.equal(e.capsules, c);
  assert.equal(e.totalRamasse, e.iles.village.auto.reserve);
  assert.equal(restantIle(e, 'village'), stockInitialIle('village') - e.totalRamasse);
});

test('fatigue : les bénévoles se reposent, le local de repos raccourcit le repos', () => {
  let e = acheter(riche(), 'benevoles', 1);
  e = attendre(e, EQUILIBRAGE.cycles.fatigue.travail + 1);
  assert.equal(e.iles.village.auto.enRepos, true);
  const r = e.iles.village.auto.reserve;
  e = attendre(e, 10);
  assert.equal(e.iles.village.auto.reserve, r, 'aucun ramassage pendant le repos');
  // Sur un long moment, le débit moyen suit travail / (travail + repos).
  // (grande réserve pour que la limite ne fausse pas la comparaison)
  const base = () => acheter(acheter(riche(), 'reserve', 4), 'benevoles', 1);
  let sans = attendre(base(), 1000);
  let avec = attendre(acheter(base(), 'local_repos', 3), 1000);
  assert.ok(avec.iles.village.auto.ramasseTotal > sans.iles.village.auto.ramasseTotal * 1.3);
  const d = debitsAuto(sans, 'village');
  assert.ok(Math.abs(sans.iles.village.auto.ramasseTotal / 1000 - d.benevolesMoyen) < 0.02);
});

test('réserve pleine : tout s\'arrête jusqu\'à la vente au kiosque', () => {
  let e = acheter(riche(), 'benevoles', 10);
  e = attendre(e, 300);
  const cap = capaciteReserve(e, 'village');
  assert.equal(e.iles.village.auto.reserve, cap);
  const total = e.totalRamasse;
  e = attendre(e, 30);
  assert.equal(e.totalRamasse, total);
  const c = e.capsules;
  e = act(e, { type: 'vendre' });
  assert.equal(e.capsules - c, cap);
  assert.equal(e.iles.village.auto.reserve, 0);
});

test('machines : débloquées par les bénévoles, carburant payé en capsules, arrêt sans capsules', () => {
  let e = riche();
  assert.deepEqual(prerequisManquants(e, 'village', 'aspirateur'), { benevoles: A.aspirateur.requiert.benevoles });
  assert.equal(acheter(e, 'aspirateur').iles.village.auto.niveaux.aspirateur, 0, 'verrouillé sans bénévoles');
  e = acheter(acheter(acheter(e, 'benevoles', 3), 'reserve', 4), 'aspirateur');
  assert.equal(e.iles.village.auto.niveaux.aspirateur, 1);
  // Avec des capsules : l'aspirateur ramasse et consomme du carburant.
  const c = e.capsules;
  e = attendre(e, 10);
  assert.ok(c - e.capsules > 0, 'carburant payé');
  assert.ok(Math.abs((c - e.capsules) - A.aspirateur.entretien * 10) < 0.01);
  // Sans capsules : panne, seuls les bénévoles ramassent.
  e = { ...e, capsules: 0 };
  const avant = e.iles.village.auto.ramasseTotal;
  e = attendre(e, 10);
  assert.equal(e.iles.village.auto.panne, true);
  const benevolesSeuls = 3 * A.benevoles.cadence * 10;
  assert.ok(e.iles.village.auto.ramasseTotal - avant <= benevolesSeuls + 1);
  assert.equal(e.capsules, 0);
});

test('les bénévoles donnent un bonus aux machines', () => {
  const base = { benevoles: 3, aspirateur: 1 };
  const plus = { benevoles: 6, aspirateur: 1 };
  const e = creerEtatInitial();
  assert.ok(debitsAuto(e, 'village', EQUILIBRAGE, plus).machines > debitsAuto(e, 'village', EQUILIBRAGE, base).machines);
});

test('une île vide n\'est plus ramassée ; rien ne passe sous zéro', () => {
  let e = acheter(acheter(riche(), 'benevoles', 10), 'reserve', 4);
  for (const z of Object.values(e.iles.village.zones)) z.restant = 3;
  e = attendre(e, 60);
  assert.equal(restantIle(e, 'village'), 0);
  assert.equal(e.iles.village.auto.reserve, 9);
  assert.ok(Object.values(e.iles.village.zones).every((z) => z.restant === 0));
});

test('aucun prix d\'automatisation ne dépend des achats passés (paliers fixes)', () => {
  for (const [id, def] of Object.entries(A)) {
    for (const n of def.niveaux) assert.ok(n.prix > 0, `${id} : prix fixe`);
  }
  // Le 3e bénévole coûte son prix affiché, quoi qu'on ait acheté avant.
  let a = acheter(riche(), 'benevoles', 2);
  let b = acheter(acheter(riche(), 'reserve', 2), 'benevoles', 2);
  const ca = a.capsules, cb = b.capsules;
  a = acheter(a, 'benevoles'); b = acheter(b, 'benevoles');
  assert.equal(ca - a.capsules, cb - b.capsules);
  assert.equal(ca - a.capsules, A.benevoles.niveaux[2].prix);
});
