import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerEtatInitial, restantIle, stockInitialIle } from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';
import { creerRng } from '../src/logique/rng.js';
import { formaterNombre, formaterPourcentage } from '../src/logique/format.js';

test('état initial sérialisable en JSON', () => {
  const e = creerEtatInitial();
  assert.deepEqual(JSON.parse(JSON.stringify(e)), e);
  assert.equal(restantIle(e, 'village'), stockInitialIle('village'));
});

test('ramasser donne des capsules sans modifier l\'ancien état', () => {
  const e0 = creerEtatInitial();
  const e1 = appliquerAction(e0, { type: 'ramasser', zone: 'sable' });
  assert.equal(e0.capsules, 0);
  assert.equal(e1.capsules, 1);
  assert.equal(e1.totalRamasse, 1);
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
  assert.equal(formaterPourcentage(1, 5_500_000_000), '0,0000000182 %');
});
