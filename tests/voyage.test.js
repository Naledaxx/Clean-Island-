import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUILIBRAGE } from '../src/donnees/equilibrage.js';
import { creerEtatInitial } from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';
import { destinations, empechementDepart, fractionNettoyee } from '../src/logique/voyage.js';
import { serialiser, relire } from '../src/logique/sauvegarde.js';

const V = EQUILIBRAGE.voyage;
const act = (e, a) => appliquerAction(e, a);
const ticks = (e, s, pas = 0.5) => { for (let t = 0; t < s; t += pas) e = act(e, { type: 'tick', dt: pas }); return e; };

/** Île 1 presque propre : il ne reste que `n` déchets dans le sable. */
function ile1PresquePropre(n = 1, capsules = 1e7) {
  const e = { ...creerEtatInitial(), capsules };
  for (const z of Object.values(e.iles.village.zones)) z.restant = 0;
  e.iles.village.zones.sable.restant = n;
  return e;
}

test('les stocks des îles sont ceux du plan, et leur somme vaut exactement 5,5 milliards', () => {
  const stock = (i) => Object.values(EQUILIBRAGE.iles[i].zones).reduce((s, z) => s + z.stock, 0);
  assert.equal(stock('village'), 200_000);
  assert.equal(stock('mouettes'), 1_000_000);
  assert.equal(stock('grande'), 5_498_800_000);
  assert.equal(Object.keys(EQUILIBRAGE.iles).reduce((s, i) => s + stock(i), 0), EQUILIBRAGE.totalDechets);
  assert.equal(Object.keys(EQUILIBRAGE.iles.grande.zones).length, 6, 'six biomes');
});

test('radar : l\'île 2 est détectée seulement quand l\'île 1 est propre à 100 %', () => {
  let e = ile1PresquePropre(1);
  e = act(e, { type: 'tick', dt: 1 });
  assert.equal(e.iles.mouettes.decouverte, false);
  assert.ok(fractionNettoyee(e, 'village') < 1);
  e = act(e, { type: 'ramasser', zone: 'sable' });
  assert.equal(e.iles.mouettes.decouverte, true);
  assert.equal(e.derniereDecouverte.ile, 'mouettes');
});

test('bateau : achat unique à prix fixe ; sans bateau on ne part pas', () => {
  let e = act(ile1PresquePropre(1), { type: 'ramasser', zone: 'sable' });
  assert.match(empechementDepart(e, 'mouettes'), /acheter le bateau/);
  assert.equal(act(e, { type: 'partir', vers: 'mouettes' }).voyage, null);
  const c = e.capsules;
  e = act(e, { type: 'acheterBateau' });
  assert.equal(e.bateau, true);
  assert.equal(c - e.capsules, V.prixBateau);
  assert.equal(act(e, { type: 'acheterBateau' }).capsules, e.capsules, 'pas de deuxième achat');
});

test('île non détectée : départ impossible', () => {
  let e = act({ ...creerEtatInitial(), capsules: 1e7 }, { type: 'acheterBateau' });
  assert.match(empechementDepart(e, 'mouettes'), /radar/);
  assert.deepEqual(destinations(e), []);
});

test('traversée : durée complète la 1re fois, voyage rapide ensuite ; rien à faire en mer', () => {
  let e = act(act(ile1PresquePropre(1), { type: 'ramasser', zone: 'sable' }), { type: 'acheterBateau' });
  const t = V.trajets[0];
  assert.deepEqual(destinations(e), [{ id: 'mouettes', duree: t.duree, visitee: false }]);
  e = act(e, { type: 'partir', vers: 'mouettes' });
  assert.deepEqual(e.voyage, { de: 'village', vers: 'mouettes', duree: t.duree, ecoule: 0 });
  // En mer : pas de ramassage, d'achat ni de vente
  const enMer = e;
  assert.equal(act(enMer, { type: 'ramasser', zone: 'sable' }), enMer);
  assert.equal(act(enMer, { type: 'vendre' }), enMer);
  e = ticks(e, t.duree - 1);
  assert.equal(e.ileActuelle, 'village');
  e = ticks(e, 1.5);
  assert.equal(e.ileActuelle, 'mouettes');
  assert.equal(e.voyage, null);
  assert.equal(e.iles.mouettes.visitee, true);
  assert.equal(e.derniereArrivee.ile, 'mouettes');
  // Retour : l'île 1 est déjà visitée → voyage rapide
  e = act(e, { type: 'partir', vers: 'village' });
  assert.equal(e.voyage.duree, t.dureeRapide);
});

test('île 2 : automatisation disponible, tamis et contrat avec une usine en vente', () => {
  let e = act(act(ile1PresquePropre(1), { type: 'ramasser', zone: 'sable' }), { type: 'acheterBateau' });
  e = ticks(act(e, { type: 'partir', vers: 'mouettes' }), V.trajets[0].duree + 1);
  e = act(e, { type: 'acheterAutomatisation', id: 'benevoles' });
  assert.equal(e.iles.mouettes.auto.niveaux.benevoles, 1);
  e = act(e, { type: 'acheterOutil', outil: 'tamis' });
  assert.ok(e.inventaire.some((o) => o.outil === 'tamis'));
  e.valorisations.push(...EQUILIBRAGE.valorisations.slice(0, EQUILIBRAGE.valorisations.findIndex((v) => v.id === 'contrat_usine')).map((v) => v.id));
  e = act(e, { type: 'acheterValorisation', id: 'contrat_usine' });
  assert.ok(e.valorisations.includes('contrat_usine'));
  // Le tamis n'est pas vendu au village, ni l'automatisation.
  const village = { ...creerEtatInitial(), capsules: 1e7 };
  assert.ok(!act(village, { type: 'acheterOutil', outil: 'tamis' }).inventaire.some((o) => o.outil === 'tamis'));
});

test('chaque île garde son automatisation, qui travaille quand on est ailleurs ; la vente ne prend que la réserve de l\'île actuelle', () => {
  let e = act(act(ile1PresquePropre(1), { type: 'ramasser', zone: 'sable' }), { type: 'acheterBateau' });
  e = ticks(act(e, { type: 'partir', vers: 'mouettes' }), V.trajets[0].duree + 1);
  for (let i = 0; i < 3; i++) e = act(e, { type: 'acheterAutomatisation', id: 'benevoles' });
  e = ticks(act(e, { type: 'partir', vers: 'village' }), V.trajets[0].dureeRapide + 1);
  assert.equal(e.ileActuelle, 'village');
  const avant = e.iles.mouettes.auto.reserve;
  e = ticks(e, 20);
  assert.ok(e.iles.mouettes.auto.reserve > avant, 'les bénévoles de l\'île 2 continuent');
  const reserveIle2 = e.iles.mouettes.auto.reserve;
  e = act(e, { type: 'vendre' });
  assert.equal(e.iles.mouettes.auto.reserve, reserveIle2, 'la réserve de l\'île 2 se vend sur l\'île 2');
});

test('sauvegarde : bateau et îles conservés ; une traversée interrompue arrive à destination', () => {
  let e = act(act(ile1PresquePropre(1), { type: 'ramasser', zone: 'sable' }), { type: 'acheterBateau' });
  e = ticks(act(e, { type: 'partir', vers: 'mouettes' }), 5);
  const r = relire(serialiser(e, 1)).etat;
  assert.equal(r.bateau, true);
  assert.equal(r.voyage, null);
  assert.equal(r.ileActuelle, 'mouettes');
  assert.equal(r.iles.mouettes.decouverte, true);
  assert.equal(r.iles.village.visitee, true);
});
