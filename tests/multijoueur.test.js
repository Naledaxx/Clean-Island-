import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUILIBRAGE as D } from '../src/donnees/equilibrage.js';
import { creerEtatInitial, multiplicateurGain } from '../src/logique/etat.js';
import { appliquerAction } from '../src/logique/actions.js';
import {
  separer, assembler, creerPartie, ajouterJoueur, vueJoueur, appliquerActionJoueur, tickPartie,
  rattraperPartie, definirConnexion, retirerJoueur, serialiserPartie, relirePartie,
} from '../src/logique/multijoueur.js';

const trier = (e) => ({ ...e, equipements: [...e.equipements].sort() });
const action = (p, id, a) => { const r = appliquerActionJoueur(p, id, a); return r; };
const deux = () => { const p = creerPartie({ hote: { id: 'a', pseudo: 'Alex' } }); ajouterJoueur(p, 'b', { pseudo: 'Bo' }); return p; };
/** Partie sur l'Île aux Mouettes (bateau, île visitée), joueurs riches. */
function surMouettes(n = 2) {
  const p = creerPartie({ hote: { id: 'a', pseudo: 'Alex' } });
  for (let k = 1; k < n; k++) ajouterJoueur(p, 'bcd'[k - 1], { pseudo: `J${k}` });
  p.monde.bateau = true;
  p.monde.iles.mouettes.decouverte = true;
  p.monde.iles.mouettes.visitee = true;
  for (const id of p.ordre) { p.joueurs[id].etat.ileActuelle = 'mouettes'; p.joueurs[id].etat.capsules = 1e7; }
  return p;
}

test('vue joueur : découper puis recoller un état solo redonne le même état', () => {
  const e = { ...creerEtatInitial(), capsules: 123, equipements: ['casquette', 'panneau_asso'] };
  const { monde, joueur } = separer(e);
  assert.deepEqual(monde.association, ['panneau_asso'], 'l\'association est partagée');
  assert.deepEqual(joueur.equipements, ['casquette'], 'l\'équipement est individuel');
  assert.equal(joueur.capsules, 123);
  assert.equal(monde.capsules, undefined);
  assert.deepEqual(trier(assembler(monde, joueur)), trier(e));
});

test('un joueur seul joue exactement comme en solo (même logique, même hasard)', () => {
  let solo = creerEtatInitial();
  let p = creerPartie({ hote: { id: 'a', pseudo: 'Alex' }, depuisSolo: solo });
  const suite = [];
  for (let i = 0; i < 400; i++) {
    suite.push({ type: 'ramasser', zone: i % 3 === 0 ? 'dune' : 'sable' });
    if (i % 7 === 0) suite.push({ type: 'vendre' });
    if (i === 60) suite.push({ type: 'acheterOutil', outil: 'pince' });
    if (i === 120) suite.push({ type: 'acheterValorisation', id: 'tri_simple' });
    suite.push({ type: 'tick', dt: 0.6 });
  }
  for (const a of suite) {
    if (a.type === 'tick') { solo = appliquerAction(solo, a); p = tickPartie(p, a.dt); continue; }
    solo = appliquerAction(solo, a);
    p = appliquerActionJoueur(p, 'a', a).partie;
  }
  assert.ok(solo.totalRamasse > 400);
  assert.deepEqual(trier(vueJoueur(p, 'a')), trier(solo));
});

test('même suite d\'actions = même partie, octet pour octet (déterminisme)', () => {
  const jouer = () => {
    let p = surMouettes(3);
    for (let i = 0; i < 150; i++) {
      for (const id of p.ordre) p = action(p, id, { type: 'ramasser', zone: ['plage', 'galets', 'marais'][i % 3] }).partie;
      if (i === 10) p = action(p, 'b', { type: 'acheterAutomatisation', id: 'benevoles' }).partie;
      if (i % 20 === 0) p = action(p, 'c', { type: 'vendre' }).partie;
      p = tickPartie(p, 0.7);
    }
    return p;
  };
  assert.equal(JSON.stringify(jouer()), JSON.stringify(jouer()));
});

test('monde partagé, joueurs individuels : stocks communs, capsules et inventaire à chacun', () => {
  let p = deux();
  const avant = vueJoueur(p, 'b').iles.village.zones.sable.restant;
  p = action(p, 'a', { type: 'ramasser', zone: 'sable' }).partie;
  const vb = vueJoueur(p, 'b'), va = vueJoueur(p, 'a');
  assert.equal(vb.iles.village.zones.sable.restant, avant - va.inventaire[0].charge, 'le stock baisse pour tous');
  assert.equal(vb.inventaire[0].charge, 0, 'B ne porte rien');
  assert.equal(va.totalRamasse, vb.totalRamasse, 'total commun');
  p = action(p, 'a', { type: 'vendre' }).partie;
  assert.ok(vueJoueur(p, 'a').capsules > 0);
  assert.equal(vueJoueur(p, 'b').capsules, 0, 'la vente au kiosque est individuelle');
});

test('association et bateau partagés, équipement individuel', () => {
  let p = surMouettes(2);
  p = action(p, 'a', { type: 'acheterEquipement', id: 'gouter' }).partie;
  assert.ok(vueJoueur(p, 'b').equipements.includes('gouter'), 'l\'association profite à tous');
  p = action(p, 'b', { type: 'acheterEquipement', id: 'gouter' }).partie;
  assert.equal(p.joueurs.b.etat.capsules, 1e7, 'pas payée deux fois');
  p = action(p, 'a', { type: 'acheterEquipement', id: 'cire' }).partie;
  assert.ok(!vueJoueur(p, 'b').equipements.includes('cire'), 'l\'équipement reste à son acheteur');
  // Bateau : un seul achat pour l'équipe.
  let q = deux();
  q.joueurs.a.etat.capsules = 1e6;
  q.monde.iles.mouettes.decouverte = true;
  q = action(q, 'a', { type: 'acheterBateau' }).partie;
  assert.equal(vueJoueur(q, 'b').bateau, true);
  const r = action(q, 'b', { type: 'partir', vers: 'mouettes' });
  assert.ok(r.accepte, 'B peut partir avec le bateau de l\'équipe');
  assert.ok(vueJoueur(r.partie, 'b').voyage && !vueJoueur(r.partie, 'a').voyage, 'chacun voyage de son côté');
});

test('réserve des bacs de tri : partagée à parts égales, chacun à son multiplicateur', () => {
  let p = surMouettes(2);
  p.monde.iles.mouettes.auto.reserve = 1000;
  p.joueurs.b.etat.valorisations = ['tri_simple']; // ×1,5 pour B seulement
  const [ca, cb] = [p.joueurs.a.etat.capsules, p.joueurs.b.etat.capsules];
  const r = action(p, 'a', { type: 'vendre' });
  assert.ok(r.accepte);
  assert.equal(r.partie.monde.iles.mouettes.auto.reserve, 0);
  assert.equal(r.partie.joueurs.a.etat.capsules - ca, 500);
  assert.equal(r.partie.joueurs.b.etat.capsules - cb, 750);
  assert.equal(r.partie.joueurs.a.etat.derniereVente.quantite, 1000);
});

test('carburant à parts égales ; vente automatique partagée ; un absent ne touche rien', () => {
  let p = surMouettes(3);
  Object.assign(p.monde.iles.mouettes.auto.niveaux, { benevoles: 6, aspirateur: 2 });
  p.monde.gestion.prochainEvenement = 1e12;
  p.joueurs.c.etat.capsules = 1; // C ne peut presque rien payer
  p = definirConnexion(p, 'b', false);
  const c0 = { a: p.joueurs.a.etat.capsules, b: p.joueurs.b.etat.capsules };
  p = tickPartie(p, 10);
  assert.equal(p.joueurs.b.etat.capsules, c0.b, 'B est déconnecté : il ne paie pas');
  assert.equal(p.joueurs.c.etat.capsules, 0, 'C paie ce qu\'il peut');
  assert.ok(p.joueurs.a.etat.capsules < c0.a, 'A paie le reste');
  // Vente automatique : la réserve se vend seule et l'argent est partagé.
  let v = surMouettes(2);
  Object.assign(v.monde.iles.mouettes.auto.niveaux, { benevoles: 6, reserve: 3, vente_automatique: 1 });
  v.monde.gestion.prochainEvenement = 1e12;
  v.joueurs.b.etat.valorisations = ['tri_simple'];
  const v0 = { a: v.joueurs.a.etat.capsules, b: v.joueurs.b.etat.capsules };
  for (let i = 0; i < 60; i++) v = tickPartie(v, 1);
  const ga = v.joueurs.a.etat.capsules - v0.a, gb = v.joueurs.b.etat.capsules - v0.b;
  assert.ok(ga > 0 && Math.abs(gb / ga - 1.5) < 1e-6, `parts : ${ga} / ${gb}`);
});

test('hors ligne : revenus partagés avec tous les joueurs, même absents', () => {
  let p = surMouettes(2);
  Object.assign(p.monde.iles.mouettes.auto.niveaux, { benevoles: 6, reserve: 3, vente_automatique: 1 });
  p = definirConnexion(definirConnexion(p, 'a', false), 'b', false);
  const c0 = p.joueurs.b.etat.capsules;
  p = rattraperPartie(p, 600);
  assert.ok(p.joueurs.b.etat.capsules > c0);
  assert.ok(Math.abs((p.joueurs.a.etat.capsules - 1e7) - (p.joueurs.b.etat.capsules - c0)) < 1e-6);
});

test('le serveur tranche : le dernier déchet va au premier arrivé', () => {
  let p = deux();
  for (const z of Object.values(p.monde.iles.village.zones)) z.restant = 0;
  p.monde.iles.village.zones.sable.restant = 1;
  const r1 = action(p, 'b', { type: 'ramasser', zone: 'sable' });
  const r2 = action(r1.partie, 'a', { type: 'ramasser', zone: 'sable' });
  assert.ok(r1.accepte && !r2.accepte);
  assert.equal(r1.partie.joueurs.b.etat.inventaire[0].charge, 1);
});

test('actions interdites aux joueurs : temps, rattrapage, développeur, inconnues', () => {
  const p = deux();
  for (const a of [{ type: 'tick', dt: 999 }, { type: 'rattraper', secondes: 3600 }, { type: 'dev_ajouterCapsules', quantite: 1e9 },
    { type: 'nimporte' }, null, { type: 5 }]) {
    assert.equal(appliquerActionJoueur(p, 'a', a).accepte, false, JSON.stringify(a));
  }
  assert.equal(appliquerActionJoueur(p, 'zzz', { type: 'vendre' }).accepte, false, 'joueur inconnu');
});

test('4 joueurs au plus, couleurs différentes ; pseudo nettoyé', () => {
  const p = creerPartie({ hote: { id: 'a', pseudo: 'Alex' } });
  for (const id of ['b', 'c', 'd']) assert.ok(ajouterJoueur(p, id, { pseudo: id }));
  assert.equal(ajouterJoueur(p, 'e', { pseudo: 'e' }), null);
  assert.deepEqual(p.ordre.map((id) => p.joueurs[id].couleur), [0, 1, 2, 3]);
  const q = creerPartie({ hote: { id: 'x', pseudo: '<script>  ' } });
  assert.equal(q.joueurs.x.pseudo, 'script');
});

test('partir de la partie solo de l\'hôte ; sauvegarde multijoueur relue à l\'identique', () => {
  const solo = { ...creerEtatInitial(), capsules: 5000, equipements: ['casquette', 'panneau_asso'], totalRamasse: 42 };
  let p = creerPartie({ hote: { id: 'a', pseudo: 'Alex' }, depuisSolo: solo });
  ajouterJoueur(p, 'b', { pseudo: 'Bo' });
  assert.equal(p.joueurs.a.etat.capsules, 5000);
  assert.equal(p.joueurs.b.etat.capsules, 0, 'les autres commencent à zéro');
  assert.equal(p.monde.totalRamasse, 42);
  assert.deepEqual(p.monde.association, ['panneau_asso']);
  p = tickPartie(action(p, 'b', { type: 'ramasser', zone: 'sable' }).partie, 1);
  const r = relirePartie(serialiserPartie(p, 7));
  assert.equal(r.enregistreLe, 7);
  assert.deepEqual(r.partie.monde, p.monde);
  // Comme en solo, les « derniers événements » (lus par l'affichage) repartent à zéro au chargement.
  const sansEvenements = ({ dernierRamassage, derniereVente, derniereArrivee, ...reste }) => reste;
  for (const id of p.ordre) {
    assert.deepEqual(sansEvenements(r.partie.joueurs[id].etat), sansEvenements(p.joueurs[id].etat));
    assert.equal(r.partie.joueurs[id].connecte, false);
  }
  assert.throws(() => relirePartie('{"format":"clean-island"}'), /pas une partie multijoueur/);
  assert.equal(multiplicateurGain({ valorisations: [] }), 1);
});

test('retirer un joueur absent : place libérée, monde intact ; jamais un joueur connecté', () => {
  const p = creerPartie({ hote: { id: 'a', pseudo: 'Alex' } });
  for (const id of ['b', 'c', 'd']) ajouterJoueur(p, id, { pseudo: id });
  assert.equal(retirerJoueur(p, 'c'), null, 'connecté');
  assert.equal(retirerJoueur(p, 'zz'), null, 'inconnu');
  const q = retirerJoueur(definirConnexion(p, 'c', false), 'c');
  assert.deepEqual(q.ordre, ['a', 'b', 'd']);
  assert.equal(q.joueurs.c, undefined);
  assert.equal(q.monde, p.monde);
  assert.ok(p.joueurs.c, 'partie d\'origine intacte');
  assert.equal(ajouterJoueur(q, 'e', { pseudo: 'e' }).couleur, 2, 'couleur libérée reprise');
});
