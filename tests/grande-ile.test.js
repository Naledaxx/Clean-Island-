import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUILIBRAGE } from '../src/donnees/equilibrage.js';
import { creerEtatInitial } from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';
import { debitsAuto, capaciteReserve } from '../src/logique/automatisation.js';
import { serialiser, relire } from '../src/logique/sauvegarde.js';

const A = EQUILIBRAGE.automatisation;
const act = (e, a) => appliquerAction(e, a);
const ticks = (e, s, pas = 1) => { for (let t = 0; t < s; t += pas) e = act(e, { type: 'tick', dt: pas }); return e; };

/** Partie arrivée sur la Grande Île, très riche, avec des niveaux d'automatisation donnés. */
function surGrandeIle(niveaux = {}, capsules = 1e15) {
  const e = { ...creerEtatInitial(), capsules, ileActuelle: 'grande', bateau: true };
  for (const id of ['village', 'mouettes', 'grande']) { e.iles[id].decouverte = true; e.iles[id].visitee = true; }
  Object.assign(e.iles.grande.auto.niveaux, niveaux);
  return e;
}

test('le kiosque de la Grande Île vend outils spéciaux, label écologique et automatisation complète', () => {
  let e = surGrandeIle();
  e = act(e, { type: 'acheterOutil', outil: 'aspirateur_dos' });
  assert.ok(e.inventaire.some((o) => o.outil === 'aspirateur_dos'));
  e.valorisations.push(...EQUILIBRAGE.valorisations.slice(0, EQUILIBRAGE.valorisations.findIndex((v) => v.id === 'label_ecologique')).map((v) => v.id));
  e = act(e, { type: 'acheterValorisation', id: 'label_ecologique' });
  assert.ok(e.valorisations.includes('label_ecologique'));
  e = act(e, { type: 'acheterAutomatisation', id: 'camion' });
  assert.equal(e.iles.grande.auto.niveaux.camion, 0, 'camion verrouillé sans cribleuses');
  e = surGrandeIle({ benevoles: 6, aspirateur: 2, cribleuse: 3 });
  e = act(e, { type: 'acheterAutomatisation', id: 'camion' });
  assert.equal(e.iles.grande.auto.niveaux.camion, 1);
});

test('les bottes et le baudrier donnent un gros bonus dans leur biome', () => {
  let e = act(surGrandeIle(), { type: 'acheterOutil', outil: 'bottes' });
  const def = EQUILIBRAGE.outils.bottes.niveaux[0];
  assert.equal(def.passif.zone, 'mangrove');
  assert.ok(def.passif.bonus >= 0.25);
  assert.equal(EQUILIBRAGE.outils.baudrier.niveaux[0].passif.zone, 'falaises');
  assert.ok(e.inventaire.some((o) => o.outil === 'bottes'));
});

test('batterie : drones et robots travaillent puis rechargent ; les bornes raccourcissent la recharge', () => {
  const base = { benevoles: 6, aspirateur: 2, cribleuse: 3, camion: 3, bateau_collecteur: 2, drone: 1, reserve: 10, vente_automatique: 3 };
  let e = surGrandeIle(base);
  e = ticks(e, EQUILIBRAGE.cycles.batterie.travail + 1);
  assert.equal(e.iles.grande.auto.batterie.enRepos, true);
  const sans = debitsAuto(e, 'grande').parId.drone;
  const avec = debitsAuto(e, 'grande', EQUILIBRAGE, { ...base, bornes_recharge: 3 }).parId.drone;
  assert.ok(avec > sans * 1.3, `bornes : ${avec} > ${sans}`);
});

test('usine : ralentie sans assez d\'énergie, à plein avec la centrale solaire', () => {
  const n = { robot: 4, usine_recyclage: 2, centrale_solaire: 1 }; // besoin 20, fourni 10
  const d = debitsAuto(surGrandeIle(), 'grande', EQUILIBRAGE, n);
  assert.equal(d.energie.facteur, 0.5);
  const plein = debitsAuto(surGrandeIle(), 'grande', EQUILIBRAGE, { ...n, centrale_solaire: 2 });
  assert.equal(plein.energie.facteur, 1);
  assert.ok(Math.abs(plein.parId.usine_recyclage - 2 * d.parId.usine_recyclage) < 1e-6);
});

test('vente automatique : la réserve se vend toute seule, avec la part du niveau', () => {
  let e = surGrandeIle({ benevoles: 10, aspirateur: 6, cribleuse: 5, reserve: 4, vente_automatique: 1 }, 1e9);
  const c0 = e.capsules;
  e = ticks(e, 30);
  assert.equal(e.iles.grande.auto.reserve, 0);
  assert.ok(e.stats.vendus > 0);
  // capsules gagnées = vendus × part (sans valorisation), moins le carburant payé
  const gagne = e.stats.capsulesGagnees;
  assert.ok(Math.abs(gagne - e.stats.vendus * A.vente_automatique.niveaux[0].part) < 1e-6);
  assert.ok(e.capsules > c0 - e.stats.capsulesDepensees - 1);
});

test('véhicules : carburant payé en capsules (panne sans capsules)', () => {
  let e = surGrandeIle({ benevoles: 6, aspirateur: 2, cribleuse: 3, camion: 2, reserve: 10 }, 0);
  e = ticks(e, 5);
  assert.equal(e.iles.grande.auto.panne, true);
});

test('la réserve peut devenir énorme (paliers jusqu\'à des milliards)', () => {
  const e = surGrandeIle({ reserve: A.reserve.niveaux.length });
  assert.ok(capaciteReserve(e, 'grande') >= 1e10);
});

test('sauvegarde : l\'état de la batterie est conservé', () => {
  let e = surGrandeIle({ benevoles: 6, aspirateur: 2, cribleuse: 3, camion: 3, bateau_collecteur: 2, drone: 1, reserve: 10 });
  e = ticks(e, 50);
  const r = relire(serialiser(e, 1)).etat;
  assert.deepEqual(r.iles.grande.auto.batterie, e.iles.grande.auto.batterie);
});

test('valorisation : un palier oublié sur une autre île ne bloque pas ceux de la Grande Île', () => {
  let e = surGrandeIle();
  e = act(e, { type: 'acheterValorisation', id: 'label_ecologique' });
  assert.ok(e.valorisations.includes('label_ecologique'));
});
