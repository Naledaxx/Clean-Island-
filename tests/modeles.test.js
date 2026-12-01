// Système de modèles : le manifeste est complet et cohérent, et chaque forme
// provisoire a la taille réelle annoncée (pour guider la session Blender).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { creerModele, IDS_PROVISOIRES } from '../src/rendu/modeles/formesProvisoires.js';

const manifeste = JSON.parse(readFileSync(new URL('../assets/models/MANIFEST.json', import.meta.url), 'utf8'));
const CHAMPS = ['id', 'nom', 'description', 'taille', 'origine', 'budgetPolygones', 'orientation', 'animations', 'couleurs', 'statut'];

test('manifeste : champs obligatoires, identifiants uniques, statuts valides', () => {
  const ids = new Set();
  for (const m of manifeste.modeles) {
    for (const c of CHAMPS) assert.ok(c in m, `${m.id} : champ « ${c} » manquant`);
    assert.ok(!ids.has(m.id), `identifiant en double : ${m.id}`);
    ids.add(m.id);
    assert.match(m.id, /^[a-z0-9_]+$/, `${m.id} : identifiant de fichier invalide`);
    assert.ok(['provisoire', 'final'].includes(m.statut), `${m.id} : statut invalide`);
    for (const d of ['largeur', 'hauteur', 'profondeur']) assert.ok(m.taille[d] > 0, `${m.id} : taille.${d}`);
    assert.ok(Number.isInteger(m.budgetPolygones) && m.budgetPolygones > 0);
    assert.ok(Array.isArray(m.animations) && Array.isArray(m.couleurs) && m.couleurs.length > 0);
  }
});

test('manifeste : couvre tous les modèles demandés', () => {
  const ids = new Set(manifeste.modeles.map((m) => m.id));
  const attendus = [
    'bateau_1', 'bateau_2', 'outil_mains', 'outil_pince', 'outil_filet', 'benevole', 'aspirateur_plage', 'cribleuse',
    'camion', 'drone', 'robot', 'usine_recyclage', 'local_repos', 'poubelle_tri', 'shop_village', 'radar', 'coffre',
    'dechet_bouteille', 'dechet_sac', 'dechet_canette', 'dechet_filet', 'dechet_bouchon',
    'decor_rocher', 'decor_palmier', 'decor_cabane', 'decor_quai', 'decor_falaise', 'mini_ile_banc',
  ];
  for (const id of attendus) assert.ok(ids.has(id), `modèle manquant au manifeste : ${id}`);
});

test('une forme provisoire par modèle du manifeste, et aucune en trop', () => {
  const ids = manifeste.modeles.map((m) => m.id);
  for (const id of ids) assert.ok(IDS_PROVISOIRES.includes(id), `pas de forme provisoire pour ${id}`);
  for (const id of IDS_PROVISOIRES) assert.ok(ids.includes(id), `forme provisoire hors manifeste : ${id}`);
});

test('chaque forme provisoire a la taille du manifeste (± 35 %)', () => {
  const erreurs = [];
  for (const m of manifeste.modeles) {
    const objet = creerModele(m.id);
    objet.updateMatrixWorld(true);
    const t = new THREE.Box3().setFromObject(objet).getSize(new THREE.Vector3());
    const mesure = { largeur: t.x, hauteur: t.y, profondeur: t.z };
    for (const [d, v] of Object.entries(mesure)) {
      const r = v / m.taille[d];
      if (r < 0.65 || r > 1.35) erreurs.push(`${m.id}.${d} : ${v.toFixed(2)} m au lieu de ${m.taille[d]} m`);
    }
  }
  assert.deepEqual(erreurs, []);
});

test('identifiant inconnu : cube magenta signalé, jamais de plantage', () => {
  const o = creerModele('nexiste_pas');
  assert.equal(o.userData.inconnu, true);
});

test('seul le chargeur utilise les formes provisoires (aucun code ne dépend de la forme)', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const racine = fileURLToPath(new URL('../src/', import.meta.url));
  const fautifs = [];
  const parcourir = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) parcourir(p);
      else if (n.endsWith('.js') && !p.endsWith(join('modeles', 'chargeur.js')) && !p.endsWith(join('modeles', 'formesProvisoires.js'))) {
        if (/formesProvisoires|creerModele/.test(readFileSync(p, 'utf8'))) fautifs.push(p.slice(racine.length));
      }
    }
  };
  parcourir(racine);
  assert.deepEqual(fautifs, []);
});

test('tous les identifiants de modèles utilisés par le code sont au manifeste', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const ids = new Set(manifeste.modeles.map((m) => m.id));
  const racine = fileURLToPath(new URL('../src/rendu/', import.meta.url));
  const inconnus = [];
  const parcourir = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) parcourir(p);
      else if (n.endsWith('.js') && !n.startsWith('formesProvisoires')) {
        const texte = readFileSync(p, 'utf8');
        const motif = /'((?:bateau|outil|dechet|decor|shop|mini_ile)_[a-z0-9_]+)'|obtenirModele\('([a-z0-9_]+)'\)/g;
        for (const [, a, b] of texte.matchAll(motif)) {
          const id = a ?? b;
          if (!ids.has(id)) inconnus.push(`${n} : ${id}`);
        }
      }
    }
  };
  parcourir(racine);
  assert.deepEqual(inconnus, []);
});
