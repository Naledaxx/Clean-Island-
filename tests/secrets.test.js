import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUILIBRAGE as D } from '../src/donnees/equilibrage.js';
import { creerEtatInitial, statsOutil, debitMoyen } from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';
import { destinations, trajet } from '../src/logique/voyage.js';
import { secretATrouver, compteSecrets, ilesSecretes } from '../src/logique/secrets.js';
import { serialiser, relire } from '../src/logique/sauvegarde.js';

const act = (e, a, donnees = D) => appliquerAction(e, a, { donnees });
const ticks = (e, s, pas = 10, donnees = D) => { for (let t = 0; t < s; t += pas) e = act(e, { type: 'tick', dt: pas }, donnees); return e; };
const avec = (secrets) => ({ ...D, secrets: { ...D.secrets, ...secrets } });
const SANS_HASARD = { chanceBouteille: 0, chanceTraversee: 0 };

test('îles secrètes : cachées au départ, sans déchets, absentes des destinations', () => {
  const e = { ...creerEtatInitial(), bateau: true };
  assert.deepEqual(ilesSecretes(), ['tortues', 'corail', 'phare']);
  for (const id of ilesSecretes()) {
    assert.equal(e.iles[id].decouverte, false);
    assert.equal(Object.keys(D.iles[id].zones).length, 0, 'le total de 5,5 milliards ne change pas');
  }
  assert.deepEqual(compteSecrets(e), { trouvees: 0, total: 3 });
  assert.ok(!destinations(e).some((d) => d.id === 'tortues'));
  assert.equal(act(e, { type: 'partir', vers: 'tortues' }).voyage, null);
});

test('garantie : après assez de temps, la prochaine île secrète est trouvée ; les suivantes attendent leur île', () => {
  const d = avec(SANS_HASARD);
  let e = ticks(creerEtatInitial(), D.secrets.garantie - 10, 10, d);
  assert.equal(e.iles.tortues.decouverte, false);
  e = ticks(e, 20, 10, d);
  assert.equal(e.iles.tortues.decouverte, true);
  assert.deepEqual(e.derniereDecouverte && { ile: e.derniereDecouverte.ile, comment: e.derniereDecouverte.comment, secrete: e.derniereDecouverte.secrete },
    { ile: 'tortues', comment: 'garantie', secrete: true });
  // Le Récif de Corail ne se cherche qu'après avoir visité l'Île aux Mouettes.
  assert.equal(secretATrouver(e), null);
  e = ticks(e, D.secrets.garantie * 2, 60, d);
  assert.equal(e.iles.corail.decouverte, false);
  e.iles.mouettes.visitee = true;
  assert.equal(secretATrouver(e), 'corail');
});

test('bouteille à la mer : une action manuelle peut révéler une île secrète (hasard à graine)', () => {
  const d = avec({ chanceBouteille: 1 });
  const e = act(creerEtatInitial(), { type: 'ramasser', zone: 'sable' }, d);
  assert.equal(e.iles.tortues.decouverte, true);
  assert.equal(e.derniereDecouverte.comment, 'bouteille');
  // Déterministe : même graine, même résultat ; sans chance, rien.
  const normal = (g) => { let x = creerEtatInitial(D, g); for (let i = 0; i < 3000; i++) x = act(act(act(x, { type: 'ramasser', zone: 'sable' }), { type: 'vendre' }), { type: 'tick', dt: 0.6 }); return x; };
  assert.deepEqual(normal(7).iles.tortues, normal(7).iles.tortues);
  assert.equal(act(creerEtatInitial(), { type: 'ramasser', zone: 'sable' }, avec(SANS_HASARD)).iles.tortues.decouverte, false);
});

test('traversée : en mer, on peut apercevoir une île secrète', () => {
  const d = avec({ chanceTraversee: 1, chanceBouteille: 0 });
  let e = { ...creerEtatInitial(), bateau: true };
  e.iles.mouettes.decouverte = true;
  e = act(e, { type: 'partir', vers: 'mouettes' }, d);
  assert.equal(e.iles.tortues.decouverte, false, 'rien avant l\'arrivée');
  e = ticks(e, D.voyage.trajets[0].duree + 1, 1, d);
  assert.equal(e.ileActuelle, 'mouettes');
  assert.equal(e.iles.tortues.decouverte, true);
  assert.equal(e.derniereDecouverte.comment, 'traversee');
});

test('île secrète trouvée : on y va en bateau, on y vend et on y achète des objets légendaires', () => {
  let e = { ...creerEtatInitial(), bateau: true, capsules: 1e8 };
  e.iles.tortues.decouverte = true;
  e.inventaire[0].charge = 10;
  assert.ok(trajet('village', 'tortues'));
  assert.ok(destinations(e).some((d) => d.id === 'tortues'));
  e = ticks(act(e, { type: 'partir', vers: 'tortues' }), D.secrets.trajet.duree + 1, 1);
  assert.equal(e.ileActuelle, 'tortues');
  e = act(e, { type: 'vendre' });
  assert.equal(e.inventaire[0].charge, 0);
  e = act(e, { type: 'acheterOutil', outil: 'filet_tortues' });
  assert.ok(e.inventaire.some((o) => o.outil === 'filet_tortues'));
  e = act(e, { type: 'acheterEquipement', id: 'coquillage' });
  assert.ok(e.equipements.includes('coquillage'));
  assert.equal(act(e, { type: 'acheterAutomatisation', id: 'benevoles' }).iles.tortues.auto.niveaux.benevoles ?? 0, 0);
  // Retour rapide vers les îles déjà visitées.
  assert.equal(destinations(e).find((d) => d.id === 'village').duree, D.secrets.trajet.dureeRapide);
});

test('objets légendaires : meilleurs que les meilleurs outils de leur époque, mais bien plus chers', () => {
  const max = (id) => statsOutil({ outil: id, niveau: D.outils[id].niveaux.length });
  const n1 = (id) => statsOutil({ outil: id, niveau: 1 });
  for (const [leg, epoque] of [['filet_tortues', 'tamis'], ['trident_corail', 'aspirateur_dos'], ['gant_gardien', 'trident_corail']]) {
    assert.ok(debitMoyen(n1(leg)) > debitMoyen(max(epoque)), `${leg} bat ${epoque}`);
    assert.ok(n1(leg).prix > 10 * n1(epoque).prix, `${leg} coûte bien plus que ${epoque}`);
  }
});

test('sauvegarde : îles secrètes trouvées et attente conservées', () => {
  let e = ticks(creerEtatInitial(), 600, 10, avec(SANS_HASARD));
  e.iles.tortues.decouverte = true;
  const r = relire(serialiser(e, 0)).etat;
  assert.equal(r.iles.tortues.decouverte, true);
  assert.equal(r.secrets.attente, e.secrets.attente);
});
