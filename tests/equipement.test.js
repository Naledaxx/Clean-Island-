import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUILIBRAGE as D } from '../src/donnees/equilibrage.js';
import { creerEtatInitial, placeRestante, statsEffectives, statsOutil, bonusRamassage, facteurVitesse, debitMoyen } from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';
import { debitsAuto } from '../src/logique/automatisation.js';
import { serialiser, relire } from '../src/logique/sauvegarde.js';

const act = (e, a) => appliquerAction(e, a);
const riche = (ile = 'village') => ({ ...creerEtatInitial(), capsules: 1e9, ileActuelle: ile });
const acheter = (e, id) => act(e, { type: 'acheterEquipement', id });

test('équipement : achat unique, sur son île, prérequis respectés, prix fixe', () => {
  let e = riche();
  e = acheter(e, 'casquette');
  assert.deepEqual(e.equipements, ['casquette']);
  assert.equal(e.capsules, 1e9 - D.equipements.casquette.prix);
  assert.equal(acheter(e, 'casquette').capsules, e.capsules, 'pas deux fois');
  assert.equal(acheter(e, 'cire').equipements.length, 1, 'le ciré est vendu sur l\'Île aux Mouettes');
  assert.equal(acheter(e, 'sac_rando').equipements.length, 1, 'il faut d\'abord le sac à dos');
  e = acheter(acheter(e, 'sac_a_dos'), 'sac_rando');
  assert.ok(e.equipements.includes('sac_rando'));
  const pauvre = { ...creerEtatInitial(), capsules: 10 };
  assert.equal(acheter(pauvre, 'montre').equipements.length, 0);
});

test('équipement : capacité, recharge, portée et vitesse s\'appliquent à tous les objets', () => {
  let e = riche();
  const base = statsOutil(e.inventaire[0]);
  e = acheter(acheter(acheter(acheter(e, 'sac_a_dos'), 'casquette'), 'lunettes'), 'baskets');
  const s = statsEffectives(e, e.inventaire[0]);
  assert.equal(s.capacite, Math.round(base.capacite * 1.2));
  assert.ok(Math.abs(s.recharge - base.recharge * 0.95) < 1e-9);
  assert.ok(Math.abs(s.portee - (base.portee + 0.4)) < 1e-9);
  assert.equal(placeRestante(e.inventaire[0], D, e), s.capacite);
  assert.ok(Math.abs(facteurVitesse(e) - 1.15) < 1e-9);
  e = act(e, { type: 'ramasser', zone: 'sable' });
  assert.ok(Math.abs(e.rechargeMax - base.recharge * 0.95) < 1e-9, 'la recharge utilise l\'équipement');
});

test('association : bonus de zone et coups doubles', () => {
  let e = riche();
  e = acheter(acheter(e, 'panneau_asso'), 'fete_plage');
  assert.ok(Math.abs(bonusRamassage(e, 'sable') - 0.15) < 1e-9);
  assert.ok(Math.abs(bonusRamassage(e, 'dune') - 0.05) < 1e-9);
  // Coups doubles : sur beaucoup d'actions, environ +8 % avec t-shirts et journal.
  const sans = riche();
  const avec = acheter(acheter(riche(), 'tshirts'), 'journal');
  const jouer = (x) => {
    for (let i = 0; i < 3000; i++) x = act(act(act(x, { type: 'ramasser', zone: 'sable' }), { type: 'vendre' }), { type: 'tick', dt: 1 });
    return x;
  };
  const a = jouer(avec), b = jouer(sans);
  const ratio = a.stats.ramasseManuel / b.stats.ramasseManuel;
  assert.ok(ratio > 1.05 && ratio < 1.11, `ratio ${ratio}`);
});

test('association : cadence des bénévoles et carburant des machines (toutes les îles)', () => {
  let e = riche('mouettes');
  e.iles.mouettes.auto.niveaux = { ...e.iles.mouettes.auto.niveaux, benevoles: 5, aspirateur: 2 };
  const avant = debitsAuto(e, 'mouettes');
  e = acheter(acheter(e, 'gouter'), 'atelier_meca');
  const apres = debitsAuto(e, 'mouettes');
  assert.ok(Math.abs(apres.benevolesPlein / avant.benevolesPlein - 1.2) < 1e-9);
  assert.ok(Math.abs(apres.entretien / avant.entretien - 0.75) < 1e-9);
});

test('équipement : conservé par la sauvegarde ; un identifiant inconnu est ignoré', () => {
  let e = acheter(acheter(riche(), 'sac_a_dos'), 'tshirts');
  const r = relire(serialiser(e, 0));
  assert.deepEqual(r.etat.equipements, ['sac_a_dos', 'tshirts']);
  const abime = JSON.parse(serialiser(e, 0));
  abime.etat.equipements.push('inconnu', 'sac_a_dos');
  assert.deepEqual(relire(JSON.stringify(abime)).etat.equipements, ['sac_a_dos', 'tshirts']);
});

test('outils : à chaque palier de prix, plusieurs styles différents (volume, rapide, porteur…)', () => {
  const styles = new Set(['volume', 'rapide', 'porteur', 'specialiste', 'equilibre', 'legendaire']);
  for (const [id, o] of Object.entries(D.outils)) assert.ok(styles.has(o.style), `${id} : style manquant`);
  // Outils vendus à un prix proche (facteur 1,5) : au moins deux styles différents.
  for (const b of [D.boutiques.village, D.boutiques.mouettes]) {
    for (const id of b.outils) {
      const p = D.outils[id].niveaux[0].prix;
      const voisins = b.outils.filter((x) => { const q = D.outils[x].niveaux[0].prix; return q >= p / 1.5 && q <= p * 1.5; });
      if (voisins.length < 2) continue;
      assert.ok(new Set(voisins.map((x) => D.outils[x].style)).size >= 2, `palier de ${id} : styles tous identiques`);
    }
  }
  // Le porteur porte beaucoup plus, le rapide recharge beaucoup plus vite, à débit proche.
  const n1 = (id) => statsOutil({ outil: id, niveau: 1 });
  assert.ok(n1('brouette').capacite > 3 * n1('filet').capacite);
  assert.ok(n1('pince_double').recharge < 0.5 * n1('filet').recharge);
  assert.ok(debitMoyen(n1('brouette')) / debitMoyen(n1('filet')) > 0.85);
});

test('chaque outil, article d\'équipement et palier de valorisation a son icône', async () => {
  const { IDS_ICONES } = await import('../src/rendu/ui/icones.js');
  const ids = [...Object.keys(D.outils), ...Object.keys(D.equipements), ...D.valorisations.map((v) => v.id)];
  assert.deepEqual(ids.filter((id) => !IDS_ICONES.includes(id)), []);
});
