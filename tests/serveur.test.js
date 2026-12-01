import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import { creerServeurMulti } from '../src/serveur/serveurMulti.js';
import { stockageFichier } from '../src/serveur/stockageFichier.js';
import { separer, vueJoueur } from '../src/logique/multijoueur.js';
import { creerEtatInitial } from '../src/logique/etat.js';
import { lireMessageClient, diffVue, appliquerDiff, validerAction } from '../src/reseau/protocole.js';

const VERSION = '9.9.9';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const jeton = (k) => `jeton-de-test-${String(k).padStart(4, '0')}-abcdef`;

/** Client de test : garde sa vue à jour comme le fera le vrai jeu. */
async function client(port, { pseudo = 'J', k = 1, version = VERSION, hote = false } = {}) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}`, hote ? { headers: { 'x-test-hote': '1' } } : {});
  const c = { ws, recus: [], vue: null, id: null, ferme: false };
  ws.on('message', (d) => {
    const m = JSON.parse(String(d));
    c.recus.push(m);
    if (m.t === 'bienvenue') c.id = m.id;
    if (m.t === 'etat') c.vue = m.vue;
    if (m.t === 'changements') c.vue = appliquerDiff(c.vue, m.diff);
  });
  ws.on('close', () => { c.ferme = true; });
  await new Promise((ok) => ws.once('open', ok));
  c.envoyer = (m) => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  c.envoyer({ t: 'bonjour', version, pseudo, jeton: jeton(k) });
  c.attendre = async (pred, ms = 3000) => {
    const fin = Date.now() + ms;
    while (Date.now() < fin) { const m = c.recus.find(pred); if (m) return m; await attendre(10); }
    throw new Error(`message attendu non reçu (${pseudo})`);
  };
  c.fermer = () => new Promise((ok) => { if (c.ferme) ok(); else { ws.once('close', ok); ws.close(); } });
  return c;
}

/** Serveur de test sur un port libre, horloge figée (l'état ne bouge que par les actions). */
async function serveur(o = {}) {
  const dossier = mkdtempSync(join(tmpdir(), 'clean-island-multi-'));
  let t = 1_000_000;
  const s = creerServeurMulti({ version: VERSION, port: 0, hoteAdresse: '127.0.0.1',
    stockage: stockageFichier(join(dossier, 'multijoueur.json')), maintenant: () => t, ...o });
  const { port } = await s.demarrer();
  return { s, port, dossier, avancer: (ms) => { t += ms; } };
}

test('protocole : messages vérifiés, champs inconnus retirés, actions interdites refusées', () => {
  assert.equal(lireMessageClient('pas du json').ok, false);
  assert.equal(lireMessageClient(JSON.stringify({ t: 'bonjour', version: '1', jeton: 'court' })).ok, false);
  const b = lireMessageClient(JSON.stringify({ t: 'bonjour', version: '1', jeton: jeton(1), pseudo: '<img>Alex\u0007', autre: 1 }));
  assert.deepEqual(b.message, { t: 'bonjour', version: '1', jeton: jeton(1), pseudo: 'imgAlex' });
  assert.equal(validerAction({ type: 'tick', dt: 99 }), null);
  assert.equal(validerAction({ type: 'dev_ajouterCapsules', quantite: 1e9 }), null);
  assert.deepEqual(validerAction({ type: 'ramasser', zone: 'sable', piege: 'x' }), { type: 'ramasser', zone: 'sable' });
  assert.equal(validerAction({ type: 'acheterOutil', outil: 'pince', remplacer: 9 }), null);
  assert.equal(lireMessageClient(JSON.stringify({ t: 'position', x: 1e9, y: 0, z: 0, lacet: 0, tangage: 0 })).ok, false);
  assert.equal(lireMessageClient('x'.repeat(20000)).ok, false);
});

test('protocole : seuls les changements partent, et ils reconstruisent la même vue', () => {
  const a = creerEtatInitial();
  const b = structuredClone(a);
  b.capsules = 50;
  b.iles.village.zones.sable.restant -= 10;
  const d = diffVue(a, b);
  assert.deepEqual(Object.keys(d.champs), ['capsules']);
  assert.deepEqual(Object.keys(d.iles), ['village']);
  assert.deepEqual(appliquerDiff(a, d), b);
  assert.equal(diffVue(b, structuredClone(b)), null);
});

test('serveur : 3 joueurs, actions validées par l\'hôte, même monde chez tous', async () => {
  const { s, port } = await serveur();
  const [a, b, c] = await Promise.all([client(port, { pseudo: 'Alex', k: 1 }), client(port, { pseudo: 'Bo', k: 2 }), client(port, { pseudo: 'Cy', k: 3 })]);
  for (const x of [a, b, c]) await x.attendre((m) => m.t === 'etat');
  const couleurs = new Set([a, b, c].map((x) => x.recus.find((m) => m.t === 'bienvenue').couleur));
  assert.equal(couleurs.size, 3);
  a.envoyer({ t: 'action', n: 1, action: { type: 'ramasser', zone: 'sable' } });
  b.envoyer({ t: 'action', n: 1, action: { type: 'ramasser', zone: 'dune' } });
  c.envoyer({ t: 'action', n: 7, action: { type: 'tick', dt: 999 } }); // interdit : ignoré
  const ra = await a.attendre((m) => m.t === 'reponse' && m.n === 1);
  assert.equal(ra.accepte, true);
  await attendre(400); // un envoi de changements à tous
  const mondes = [a, b, c].map((x) => JSON.stringify(separer(x.vue).monde));
  assert.equal(mondes[0], mondes[1]);
  assert.equal(mondes[1], mondes[2]);
  for (const x of [a, b, c]) assert.deepEqual(x.vue, vueJoueur(s.partie, x.id), 'chacun a exactement sa vue');
  assert.ok(a.vue.inventaire[0].charge > 0 && c.vue.inventaire[0].charge === 0, 'inventaires individuels');
  assert.ok(!c.recus.some((m) => m.t === 'reponse' && m.n === 7), 'action interdite sans réponse');
  await Promise.all([a, b, c].map((x) => x.fermer()));
  await s.arreter();
});

test('serveur : version différente refusée ; partie complète à 4 ; même joueur deux fois refusé', async () => {
  const { s, port } = await serveur();
  const v = await client(port, { version: '0.0.1', k: 9 });
  const refus = await v.attendre((m) => m.t === 'refus');
  assert.match(refus.raison, /Version différente/);
  const quatre = await Promise.all([1, 2, 3, 4].map((k) => client(port, { pseudo: `J${k}`, k })));
  for (const x of quatre) await x.attendre((m) => m.t === 'bienvenue');
  const cinq = await client(port, { pseudo: 'J5', k: 5 });
  assert.match((await cinq.attendre((m) => m.t === 'refus')).raison, /complète/);
  const double = await client(port, { pseudo: 'J1', k: 1 });
  assert.match((await double.attendre((m) => m.t === 'refus')).raison, /déjà connecté/);
  await Promise.all(quatre.map((x) => x.fermer()));
  await s.arreter();
});

test('serveur : déconnexion puis retour avec le même jeton (capsules et inventaire gardés)', async () => {
  const { s, port } = await serveur();
  const a = await client(port, { pseudo: 'Alex', k: 1 });
  await a.attendre((m) => m.t === 'etat');
  for (let n = 1; n <= 3; n++) {
    a.envoyer({ t: 'action', n, action: { type: 'ramasser', zone: 'sable' } });
    await a.attendre((m) => m.t === 'reponse' && m.n === n);
    s._tick(); // (horloge figée : la recharge ne bouge pas, le 2e et le 3e sont refusés)
  }
  a.envoyer({ t: 'action', n: 4, action: { type: 'vendre' } });
  await a.attendre((m) => m.t === 'reponse' && m.n === 4);
  const id = a.id;
  const capsules = s.partie.joueurs[id].etat.capsules;
  assert.ok(capsules > 0);
  await a.fermer();
  await attendre(50);
  assert.equal(s.partie.joueurs[id].connecte, false);
  const retour = await client(port, { pseudo: 'Alex', k: 1 });
  await retour.attendre((m) => m.t === 'etat');
  assert.equal(retour.id, id);
  assert.equal(retour.vue.capsules, capsules);
  assert.equal(s.partie.joueurs[id].connecte, true);
  await retour.fermer();
  await s.arreter();
});

test('serveur : sauvegarde séparée à l\'arrêt, partie reprise au redémarrage', async () => {
  const { s, port, dossier } = await serveur();
  const a = await client(port, { pseudo: 'Alex', k: 1 });
  await a.attendre((m) => m.t === 'etat');
  a.envoyer({ t: 'action', n: 1, action: { type: 'ramasser', zone: 'sable' } });
  await a.attendre((m) => m.t === 'reponse');
  const total = s.partie.monde.totalRamasse;
  await a.fermer();
  await s.arreter();
  const s2 = creerServeurMulti({ version: VERSION, port: 0, hoteAdresse: '127.0.0.1', stockage: stockageFichier(join(dossier, 'multijoueur.json')) });
  const { port: p2 } = await s2.demarrer();
  assert.equal(s2.partie.monde.totalRamasse, total);
  const b = await client(p2, { pseudo: 'Alex', k: 1 });
  await b.attendre((m) => m.t === 'etat');
  assert.equal(b.id, a.id, 'le jeton retrouve le même joueur après redémarrage');
  await b.fermer();
  await s2.arreter();
});

test('serveur : messages invalides ignorés, débit limité, chat nettoyé et anti-spam', async () => {
  const { s, port } = await serveur();
  const a = await client(port, { pseudo: 'Alex', k: 1 });
  const b = await client(port, { pseudo: 'Bo', k: 2 });
  await a.attendre((m) => m.t === 'etat');
  for (const brut of ['{', '[]', '{"t":"action","n":-1}', '{"t":"inconnu"}', JSON.stringify({ t: 'action', n: 1, action: { type: 'dev_ajouterCapsules', quantite: 1e12 } })]) a.envoyer(brut);
  for (let i = 0; i < 200; i++) a.envoyer({ t: 'ping', n: i });
  await attendre(300);
  const pongs = a.recus.filter((m) => m.t === 'pong').length;
  assert.ok(pongs > 10 && pongs < 120, `débit limité : ${pongs} pongs sur 200 pings`);
  assert.equal(s.partie.joueurs[a.id].etat.capsules, 0, 'aucune triche passée');
  b.envoyer({ t: 'chat', texte: '  Salut <b>tout</b> le monde !  ' });
  b.envoyer({ t: 'chat', texte: 'encore' }); // trop tôt : refusé
  const chat = await a.attendre((m) => m.t === 'chat');
  assert.equal(chat.texte, 'Salut btout/b le monde !');
  await attendre(100);
  assert.equal(a.recus.filter((m) => m.t === 'chat').length, 1);
  await Promise.all([a.fermer(), b.fermer()]);
  await s.arreter();
});

test('serveur : partie créée depuis le solo de l\'hôte (le premier joueur reprend sa fiche)', async () => {
  const solo = { ...creerEtatInitial(), capsules: 4321, totalRamasse: 77 };
  const { s, port } = await serveur({ depuisSolo: solo, nouvelle: true });
  const hote = await client(port, { pseudo: 'Hôte', k: 1 });
  const ami = await client(port, { pseudo: 'Ami', k: 2 });
  await hote.attendre((m) => m.t === 'etat');
  await ami.attendre((m) => m.t === 'etat');
  assert.equal(hote.vue.capsules, 4321);
  assert.equal(ami.vue.capsules, 0);
  assert.equal(ami.vue.totalRamasse, 77, 'le monde vient du solo');
  await Promise.all([hote.fermer(), ami.fermer()]);
  await s.arreter();
});

test('tapis : chaque ramassage part à tous dans le même ordre ; un retardataire reçoit tout le journal', async () => {
  const { s, port, avancer } = await serveur();
  const a = await client(port, { pseudo: 'Alex', k: 1 });
  const b = await client(port, { pseudo: 'Bo', k: 2 });
  await a.attendre((m) => m.t === 'etat');
  await b.attendre((m) => m.t === 'etat');
  const cles = ['0,10,5', '1,10,7', '-2,9,30'];
  for (let i = 0; i < cles.length; i++) {
    const x = i % 2 ? b : a;
    x.envoyer({ t: 'action', n: 100 + i, action: { type: 'ramasser', zone: 'sable', cible: cles[i] } });
    await x.attendre((m) => m.t === 'reponse' && m.n === 100 + i);
    avancer(1000); s._tick(); // la recharge passe
  }
  a.envoyer({ t: 'action', n: 200, action: { type: 'ramasser', zone: 'sable', cible: 'pas une clé' } });
  await attendre(200);
  const opsDe = (x) => x.recus.filter((m) => m.t === 'tapis' && m.ile === 'village').flatMap((m) => m.ops);
  assert.equal(opsDe(a).length, 3);
  assert.deepEqual(opsDe(a), opsDe(b), 'même journal, même ordre');
  assert.deepEqual(opsDe(a).map((o) => o[0]), cles);
  assert.ok(!a.recus.some((m) => m.t === 'reponse' && m.n === 200), 'clé de tas invalide : action ignorée');
  const c = await client(port, { pseudo: 'Cy', k: 3 });
  const complet = await c.attendre((m) => m.t === 'tapis' && m.ile === 'village');
  assert.equal(complet.debut, 0);
  assert.deepEqual(complet.ops, opsDe(a));
  c.envoyer({ t: 'demandeTapis', ile: 'village' });
  await attendre(150);
  assert.equal(c.recus.filter((m) => m.t === 'tapis').length, 2, 'journal renvoyé sur demande');
  await Promise.all([a, b, c].map((x) => x.fermer()));
  await s.arreter();
});

test('positions : relayées aux joueurs proches de la même île, triche de vitesse replacée', async () => {
  const { s, port, avancer } = await serveur();
  const a = await client(port, { pseudo: 'Alex', k: 1 });
  const b = await client(port, { pseudo: 'Bo', k: 2 });
  await a.attendre((m) => m.t === 'etat');
  await b.attendre((m) => m.t === 'etat');
  const pos = (x, z) => ({ t: 'position', x, y: 2, z, lacet: 0.5, tangage: 0, outil: 0 });
  a.envoyer(pos(0, 40));
  b.envoyer(pos(5, 38));
  await attendre(100);
  s._relayerPositions();
  const recuB = await b.attendre((m) => m.t === 'positions' && m.liste.length === 1);
  assert.equal(recuB.liste[0].id, a.id);
  assert.equal(recuB.liste[0].x, 0);
  // Déplacement normal : accepté ; téléportation de 100 m en 0,1 s : replacée.
  avancer(500);
  a.envoyer(pos(2, 40));
  await attendre(60);
  avancer(100);
  a.envoyer(pos(102, 40));
  const recaler = await a.attendre((m) => m.t === 'recaler');
  assert.equal(recaler.x, 2, 'replacé à sa dernière position valide');
  // Trop loin (au-delà de la distance de relais) : B ne voit plus A.
  avancer(20_000);
  a.envoyer(pos(-200, 150));
  await attendre(300); // le serveur relaie de lui-même, 10 fois par seconde
  const derniere = b.recus.filter((m) => m.t === 'positions').at(-1);
  assert.equal(derniere.liste.length, 0, 'joueur lointain non relayé');
  assert.equal(a.recus.filter((m) => m.t === 'recaler').length, 1);
  await Promise.all([a.fermer(), b.fermer()]);
  await s.arreter();
});

test('hôte : retire un joueur absent (place libérée), jamais un connecté ; les autres ne peuvent pas', async () => {
  // Dans ce test, l'hôte est le client qui envoie l'en-tête de test (en vrai : connecté depuis le PC du serveur).
  const { s, port } = await serveur({ estHote: (req) => req.headers['x-test-hote'] === '1' });
  const h = await client(port, { pseudo: 'Hote', k: 1, hote: true });
  const b = await client(port, { pseudo: 'Bo', k: 2 });
  const c = await client(port, { pseudo: 'Cy', k: 3 });
  for (const x of [h, b, c]) await x.attendre((m) => m.t === 'etat');
  assert.equal(h.recus.find((m) => m.t === 'bienvenue').hote, true);
  assert.equal(b.recus.find((m) => m.t === 'bienvenue').hote, false);

  // Un joueur connecté ne peut pas être retiré, et un non-hôte ne peut rien retirer.
  h.envoyer({ t: 'retirer', id: c.id });
  await h.attendre((m) => m.t === 'journal' && /connecté/.test(m.texte));
  const idC = c.id;
  await c.fermer();
  await attendre(80);
  b.envoyer({ t: 'retirer', id: idC });
  await b.attendre((m) => m.t === 'journal' && /Seul l'hôte/.test(m.texte));
  assert.ok(s.partie.joueurs[idC], 'toujours dans la partie');

  // L'hôte retire l'absent : place et couleur libérées, son jeton ne vaut plus rien.
  const couleurC = s.partie.joueurs[idC].couleur;
  h.envoyer({ t: 'retirer', id: idC });
  await b.attendre((m) => m.t === 'journal' && /retiré/.test(m.texte));
  assert.equal(s.partie.joueurs[idC], undefined);
  assert.deepEqual(s.partie.ordre.length, 2);
  const listes = b.recus.filter((m) => m.t === 'joueurs');
  assert.equal(listes.at(-1).liste.length, 2);
  // Cy revient avec son ancien jeton : c'est un nouveau joueur, qui repart de zéro.
  const c2 = await client(port, { pseudo: 'Cy', k: 3 });
  await c2.attendre((m) => m.t === 'etat');
  assert.notEqual(c2.id, idC);
  assert.equal(c2.recus.find((m) => m.t === 'bienvenue').couleur, couleurC);
  for (const x of [h, b, c2]) await x.fermer();
  await s.arreter();
});
