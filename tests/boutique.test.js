import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUILIBRAGE } from '../src/donnees/equilibrage.js';
import { creerEtatInitial, multiplicateurGain, statsOutil, debitMoyen, bonusZone } from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';

const riche = (capsules = 1e9) => ({ ...creerEtatInitial(), capsules });
const act = (e, a) => appliquerAction(e, a);

test('acheter un outil : prix fixe débité, ajouté à l\'inventaire et activé', () => {
  let e = act(riche(100), { type: 'acheterOutil', outil: 'pince' });
  assert.equal(e.capsules, 60);
  assert.deepEqual(e.inventaire[1], { outil: 'pince', niveau: 1, charge: 0 });
  assert.equal(e.emplacementActif, 1);
  // pas assez de capsules : rien ne change
  const e2 = act(e, { type: 'acheterOutil', outil: 'rateau' });
  assert.equal(e2, e2); assert.equal(e2.inventaire.length, 2); assert.equal(e2.capsules, 60);
  // déjà possédé : refusé
  assert.equal(act(e, { type: 'acheterOutil', outil: 'pince' }).capsules, 60);
});

test('inventaire plein : il faut choisir l\'emplacement à remplacer', () => {
  let e = riche();
  for (const o of ['pince', 'gants', 'rateau', 'sac']) e = act(e, { type: 'acheterOutil', outil: o });
  assert.equal(e.inventaire.length, 5);
  const sansChoix = act(e, { type: 'acheterOutil', outil: 'filet' });
  assert.equal(sansChoix.capsules, e.capsules);
  const remplace = act(e, { type: 'acheterOutil', outil: 'filet', remplacer: 0 });
  assert.equal(remplace.inventaire.length, 5);
  assert.equal(remplace.inventaire[0].outil, 'filet');
  assert.equal(remplace.emplacementActif, 0);
  assert.ok(!remplace.inventaire.some((o) => o.outil === 'mains'));
});

test('améliorer : prix fixe du niveau suivant, bloqué au niveau max', () => {
  let e = act(riche(1000), { type: 'acheterOutil', outil: 'pince' });
  const niveaux = EQUILIBRAGE.outils.pince.niveaux;
  for (let n = 2; n <= niveaux.length; n++) {
    const avant = e.capsules;
    e = act(e, { type: 'ameliorerOutil', index: 1 });
    assert.equal(e.inventaire[1].niveau, n);
    assert.equal(avant - e.capsules, niveaux[n - 1].prix);
  }
  const max = act(e, { type: 'ameliorerOutil', index: 1 });
  assert.equal(max.capsules, e.capsules);
});

test('aucun prix ne dépend du nombre d\'achats (paliers fixes)', () => {
  // Le même palier coûte toujours pareil, quelle que soit l'histoire de la partie.
  let a = act(riche(), { type: 'acheterOutil', outil: 'pince' });
  let b = riche();
  for (const o of ['gants', 'rateau', 'sac']) b = act(b, { type: 'acheterOutil', outil: o });
  const cb = b.capsules;
  b = act(b, { type: 'acheterOutil', outil: 'pince' });
  assert.equal(1e9 - a.capsules, cb - b.capsules);
});

test('valorisation : paliers dans l\'ordre, vendus sur leur île, multiplient le gain', () => {
  let e = riche();
  assert.equal(act(e, { type: 'acheterValorisation', id: 'tri_matiere' }).valorisations.length, 0);
  const village = EQUILIBRAGE.valorisations.filter((v) => v.ile === 'village');
  for (const v of village) e = act(e, { type: 'acheterValorisation', id: v.id });
  assert.deepEqual(e.valorisations, village.map((v) => v.id));
  const m = village.reduce((p, v) => p * v.multiplicateur, 1);
  assert.ok(Math.abs(multiplicateurGain(e) - m) < 1e-9);
  // le palier suivant est vendu sur l'Île aux Mouettes, pas au village
  const suivant = EQUILIBRAGE.valorisations[village.length];
  assert.equal(act(e, { type: 'acheterValorisation', id: suivant.id }).valorisations.length, village.length);
  const c = e.capsules;
  e = act(e, { type: 'ramasser', zone: 'dune' });
  e = act(e, { type: 'vendre' });
  assert.ok(Math.abs(e.capsules - c - e.dernierRamassage.quantite * m) < 1e-6);
});

test('bonus passif : +% de quantité tant que l\'objet est dans l\'inventaire', () => {
  let e = act(riche(), { type: 'acheterOutil', outil: 'rateau' });
  assert.equal(bonusZone(e.inventaire, 'sable'), 0.10);
  assert.equal(bonusZone(e.inventaire, 'dune'), 0);
  // En moyenne, le sable rapporte 10 % de plus que les dunes avec le même outil.
  let sable = 0, dune = 0, es = e, ed = e;
  for (let i = 0; i < 1000; i++) { // 1000 × ~8 < 12 000 : la zone des dunes ne s'épuise pas
    es = act(act(act(es, { type: 'ramasser', zone: 'sable' }), { type: 'vendre' }), { type: 'tick', dt: 1 });
    ed = act(act(act(ed, { type: 'ramasser', zone: 'dune' }), { type: 'vendre' }), { type: 'tick', dt: 1 });
  }
  sable = es.stats.ramasseManuel; dune = ed.stats.ramasseManuel;
  const ratio = sable / dune;
  assert.ok(ratio > 1.06 && ratio < 1.14, `ratio ${ratio}`);
});

test('équilibrage : le niveau 1 de l\'outil suivant bat le niveau max du précédent', () => {
  const ligne = ['mains', 'pince', 'rateau', 'filet', 'crible', 'tamis', 'aspirateur_dos'];
  for (let i = 1; i < ligne.length; i++) {
    const prec = EQUILIBRAGE.outils[ligne[i - 1]].niveaux;
    const max = statsOutil({ outil: ligne[i - 1], niveau: prec.length });
    const n1 = statsOutil({ outil: ligne[i], niveau: 1 });
    assert.ok(debitMoyen(n1) > debitMoyen(max), `${ligne[i]} niv.1 doit battre ${ligne[i - 1]} max`);
    // Et il coûte plus que toutes les améliorations de l'outil précédent réunies.
    const ameliorations = prec.slice(1).reduce((s, n) => s + n.prix, 0);
    assert.ok(n1.prix > ameliorations, `${ligne[i]} doit coûter plus que les améliorations de ${ligne[i - 1]}`);
  }
});

test('équilibrage : chaque amélioration apporte un gain de débit plus petit que la précédente', () => {
  for (const id of Object.keys(EQUILIBRAGE.outils)) {
    const n = EQUILIBRAGE.outils[id].niveaux.length;
    let gainPrec = Infinity;
    for (let k = 2; k <= n; k++) {
      const g = debitMoyen(statsOutil({ outil: id, niveau: k })) - debitMoyen(statsOutil({ outil: id, niveau: k - 1 }));
      assert.ok(g > 0, `${id} niv.${k} doit progresser`);
      assert.ok(g <= gainPrec + 1e-9, `${id} niv.${k} : gain ${g.toFixed(2)} > précédent ${gainPrec.toFixed(2)}`);
      gainPrec = g;
    }
  }
});

test('chaque objet a sa propre limite ; objet plein = ramassage refusé jusqu\'à la vente', () => {
  let e = creerEtatInitial(); // mains nues : capacité 15, 1 déchet par action
  const cap = EQUILIBRAGE.outils.mains.niveaux[0].capacite;
  for (let i = 0; i < cap + 5; i++) e = act(act(e, { type: 'ramasser', zone: 'sable' }), { type: 'tick', dt: 1 });
  assert.equal(e.inventaire[0].charge, cap);
  assert.equal(e.totalRamasse, cap);
  e = act(e, { type: 'vendre' });
  assert.equal(e.capsules, cap);
  e = act(e, { type: 'ramasser', zone: 'sable' });
  assert.equal(e.inventaire[0].charge, 1);
});

test('la quantité ramassée est coupée à la place restante dans l\'objet', () => {
  let e = act(riche(), { type: 'acheterOutil', outil: 'filet' }); // 18–24 par action
  e.inventaire[1].charge = EQUILIBRAGE.outils.filet.niveaux[0].capacite - 3;
  e = act(e, { type: 'ramasser', zone: 'sable' });
  assert.equal(e.dernierRamassage.quantite, 3);
  assert.equal(e.inventaire[1].charge, EQUILIBRAGE.outils.filet.niveaux[0].capacite);
});

test('les stocks des objets sont séparés ; la vente vide tout l\'inventaire', () => {
  let e = act(riche(40), { type: 'acheterOutil', outil: 'pince' });
  e = act(e, { type: 'ramasser', zone: 'sable' }); // avec la pince (active)
  const pince = e.inventaire[1].charge;
  e = act(act(e, { type: 'choisirEmplacement', index: 0 }), { type: 'tick', dt: 1 });
  e = act(e, { type: 'ramasser', zone: 'sable' }); // avec les mains
  assert.equal(e.inventaire[0].charge, 1);
  assert.equal(e.inventaire[1].charge, pince);
  e = act(e, { type: 'vendre' });
  assert.equal(e.capsules, pince + 1);
  assert.ok(e.inventaire.every((o) => o.charge === 0));
});

test('améliorer un objet augmente un peu sa capacité', () => {
  for (const [id, def] of Object.entries(EQUILIBRAGE.outils)) {
    for (let k = 1; k < def.niveaux.length; k++) {
      assert.ok(def.niveaux[k].capacite > def.niveaux[k - 1].capacite, `${id} niv.${k + 1}`);
    }
  }
});

test('remplacer un objet qui porte des déchets les vend automatiquement', () => {
  let e = riche();
  for (const o of ['pince', 'gants', 'rateau', 'sac']) e = act(e, { type: 'acheterOutil', outil: o });
  e.inventaire[0].charge = 10; // mains nues pleines de 10 déchets
  const avant = e.capsules;
  e = act(e, { type: 'acheterOutil', outil: 'filet', remplacer: 0 });
  assert.equal(e.capsules, avant - EQUILIBRAGE.outils.filet.niveaux[0].prix + 10);
  assert.equal(e.derniereVente.quantite, 10);
  assert.equal(e.stats.vendus, 10);
});

test('vendre sans rien porter ne change rien', () => {
  const e = creerEtatInitial();
  assert.equal(act(e, { type: 'vendre' }).derniereVente, null);
});
