import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { activerForme } from '../src/rendu/scene/terrain.js';
import { creerDechets } from '../src/rendu/scene/dechets.js';

// Le tapis de déchets est un modèle déterministe : les ramassages (emplacement visé,
// quantité) rejoués dans le même ordre donnent exactement le même tapis chez tous les
// joueurs, quels que soient leur position, leur qualité graphique ou ce qu'ils voient.

const RESTANTS = { sable: 120000, dune: 48000, rochers: 32000 };
const DENSITES = { sable: 1, dune: 1, rochers: 1 };

function tapis(qualite, position) {
  const d = creerDechets(new THREE.Scene(), qualite);
  d.mettreAJour(position, DENSITES, RESTANTS, null);
  return d;
}

/** Suite de ramassages sur des emplacements existants (tirés autour de la plage). */
function suite(n) {
  const ops = [];
  for (let k = 0; k < n; k++) ops.push([`${(k * 7) % 9 - 4},${8 + (k % 4)},${(k * 13) % 96}`, 1 + ((k * 37) % 60)]);
  return ops;
}

test('tapis : mêmes ramassages = même tapis, quelle que soit la qualité ou la position du joueur', () => {
  activerForme('village');
  const a = tapis('basse', { x: 0, y: 2, z: 40 });
  const b = tapis('haute', { x: 30, y: 2, z: -25 });
  const c = tapis('moyenne', { x: -40, y: 2, z: 0 });
  for (const [cle, q] of suite(300)) for (const t of [a, b, c]) t.appliquerOp(cle, q);
  const [ea, eb, ec] = [a, b, c].map((t) => t.empreinte());
  assert.ok(ea.vides > 100, `des tas ont été vidés (${ea.vides})`);
  assert.deepEqual(ea, eb);
  assert.deepEqual(eb, ec);
});

test('tapis : rejouer le journal après un changement d\'île redonne le même tapis', () => {
  activerForme('village');
  const a = tapis('moyenne', { x: 0, y: 2, z: 40 });
  const ops = suite(120);
  for (const [cle, q] of ops) a.appliquerOp(cle, q);
  const avant = a.empreinte();
  a.reinitialiser();
  assert.equal(a.empreinte().vides, 0);
  for (const [cle, q] of ops) a.appliquerOp(cle, q);
  assert.deepEqual(a.empreinte(), avant);
  // Un ordre différent donne (en général) un autre tapis : l'ordre du serveur compte.
  const b = tapis('moyenne', { x: 0, y: 2, z: 40 });
  for (const [cle, q] of [...ops].reverse()) b.appliquerOp(cle, q);
  assert.notEqual(b.empreinte().hash, avant.hash);
});

test('tapis : les ramassages cosmétiques des machines ne changent pas le tapis partagé', () => {
  activerForme('village');
  const a = tapis('moyenne', { x: 0, y: 2, z: 40 });
  const b = tapis('moyenne', { x: 0, y: 2, z: 40 });
  a.retirerPres({ x: 0, z: 40 }, 6, 20); // un bénévole visible chez A seulement
  for (const [cle, q] of suite(50)) { a.appliquerOp(cle, q); b.appliquerOp(cle, q); }
  assert.deepEqual(a.empreinte(), b.empreinte());
  assert.equal(a.appliquerOp('pas,une,cle', 5).length, 0, 'clé invalide ignorée');
});
