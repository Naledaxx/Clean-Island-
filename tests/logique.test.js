import { EQUILIBRAGE } from '../src/donnees/equilibrage.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  creerEtatInitial, restantIle, stockInitialIle, progression, ileNettoyee, fractionRecharge, jeuTermine,
} from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';
import { creerRng } from '../src/logique/rng.js';
import { formaterNombre, formaterPourcentage, formaterDecimal } from '../src/logique/format.js';

test('état initial sérialisable en JSON', () => {
  const e = creerEtatInitial();
  assert.deepEqual(JSON.parse(JSON.stringify(e)), e);
  assert.equal(restantIle(e, 'village'), stockInitialIle('village'));
});

test('ramasser remplit l\'objet actif (pas de capsules avant la vente), sans modifier l\'ancien état', () => {
  const e0 = creerEtatInitial();
  const e1 = appliquerAction(e0, { type: 'ramasser', zone: 'sable' });
  assert.equal(e0.inventaire[0].charge, 0);
  assert.equal(e1.inventaire[0].charge, 1);
  assert.equal(e1.capsules, 0);
  assert.equal(e1.totalRamasse, 1);
  const e2 = appliquerAction(e1, { type: 'vendre' });
  assert.equal(e2.capsules, 1);
  assert.equal(e2.inventaire[0].charge, 0);
  assert.deepEqual(e2.derniereVente, { quantite: 1, gain: 1, temps: 0 });
  assert.equal(e1.iles.village.zones.sable.restant, e0.iles.village.zones.sable.restant - 1);
});

test('clic ignoré pendant la recharge, puis accepté après un tick', () => {
  let e = creerEtatInitial();
  e = appliquerAction(e, { type: 'ramasser', zone: 'sable' });
  const e2 = appliquerAction(e, { type: 'ramasser', zone: 'sable' });
  assert.equal(e2.totalRamasse, 1);
  e = appliquerAction(e2, { type: 'tick', dt: 1 });
  e = appliquerAction(e, { type: 'ramasser', zone: 'sable' });
  assert.equal(e.totalRamasse, 2);
});

test('générateur déterministe', () => {
  const a = creerRng(42), b = creerRng(42);
  for (let i = 0; i < 10; i++) assert.equal(a.suivant(), b.suivant());
});

test('formatage des grands nombres et du pourcentage', () => {
  assert.equal(formaterNombre(999), '999');
  assert.equal(formaterNombre(1500), '1,50 K');
  assert.equal(formaterNombre(5_500_000_000), '5,50 Md');
  assert.equal(formaterNombre(29_998), '29,99 K');
  assert.equal(formaterNombre(5_499_999_999), '5,49 Md');
  assert.equal(formaterPourcentage(1, 5_500_000_000), '0,0000000182 %');
});

test('barre de recharge : 0 juste après une action, 1 quand l\'outil est prêt', () => {
  let e = creerEtatInitial();
  assert.equal(fractionRecharge(e), 1);
  e = appliquerAction(e, { type: 'ramasser', zone: 'sable' });
  assert.equal(fractionRecharge(e), 0);
  e = appliquerAction(e, { type: 'tick', dt: 0.25 });
  assert.equal(fractionRecharge(e), 0.5);
});

test('progression globale et par île', () => {
  let e = creerEtatInitial();
  e = appliquerAction(e, { type: 'ramasser', zone: 'dune' });
  const p = progression(e);
  assert.equal(p.ramasses, 1);
  assert.equal(p.restants, 5_500_000_000 - 1);
  assert.equal(p.ile.ramasses, 1);
  assert.equal(p.zones.find((z) => z.id === 'dune').restant, EQUILIBRAGE.iles.village.zones.dune.stock - 1);
});

test('une zone vide ne rapporte plus rien ; île nettoyée quand tout est vide', () => {
  let e = creerEtatInitial();
  for (const z of Object.values(e.iles.village.zones)) z.restant = 0;
  e.iles.village.zones.sable.restant = 1;
  e = appliquerAction(e, { type: 'ramasser', zone: 'sable' });
  assert.equal(e.inventaire[0].charge, 1);
  assert.equal(ileNettoyee(e, 'village'), true);
  e = appliquerAction(e, { type: 'tick', dt: 1 });
  const e2 = appliquerAction(e, { type: 'ramasser', zone: 'sable' });
  assert.equal(e2.inventaire[0].charge, 1);
  assert.equal(jeuTermine(e2), false);
});

test('les actions de développement sont refusées hors mode dev', () => {
  const e = creerEtatInitial();
  const refuse = appliquerAction(e, { type: 'dev_definirRestant', zone: 'sable', restant: 3 });
  assert.equal(refuse.iles.village.zones.sable.restant, EQUILIBRAGE.iles.village.zones.sable.stock);
  const accepte = appliquerAction(e, { type: 'dev_definirRestant', zone: 'sable', restant: 3 }, { dev: true });
  assert.equal(accepte.iles.village.zones.sable.restant, 3);
  assert.equal(accepte.totalRamasse, EQUILIBRAGE.iles.village.zones.sable.stock - 3);
});

test('formaterDecimal garde les zéros de la partie entière', () => {
  assert.equal(formaterDecimal(600, 0), '600');
  assert.equal(formaterDecimal(10), '10');
  assert.equal(formaterDecimal(2.5), '2,5');
  assert.equal(formaterDecimal(4.17), '4,17');
  assert.equal(formaterDecimal(3.0), '3');
});
