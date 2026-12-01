// Lance Clean Island dans le navigateur : petit serveur web local + ouverture
// automatique du jeu. Aucune dépendance (uniquement Node.js).
// Usage : npm run jouer   (ou double-clic sur Jouer.bat sous Windows)
//
// Sécurité : le serveur n'écoute que sur 127.0.0.1 (ce PC seulement, rien n'est
// visible depuis le réseau ni Internet) et ne sert que les fichiers du jeu.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const RACINE = normalize(join(fileURLToPath(import.meta.url), '..', '..'));
const PAGE = '/src/rendu/index.html';
const HOTE = '127.0.0.1';
const PORT_PREFERE = 8080;

// Seuls ces dossiers sont servis (le reste du disque est inaccessible).
const DOSSIERS_AUTORISES = ['src', 'assets', join('node_modules', 'three')];

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function cheminAutorise(urlChemin) {
  let relatif;
  try { relatif = decodeURIComponent(urlChemin.split('?')[0]); } catch { return null; }
  const complet = normalize(join(RACINE, relatif));
  if (!complet.startsWith(RACINE + sep)) return null; // pas de sortie du dossier du jeu
  const dansLeJeu = complet.slice(RACINE.length + 1);
  return DOSSIERS_AUTORISES.some((d) => dansLeJeu === d || dansLeJeu.startsWith(d + sep)) ? complet : null;
}

const serveur = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  if (req.url === '/' || req.url === '') { res.writeHead(302, { Location: PAGE }).end(); return; }
  // Version du jeu (le multijoueur refuse les versions différentes).
  if (req.url === '/version.json') {
    const { version } = JSON.parse(await readFile(join(RACINE, 'package.json'), 'utf8'));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify({ version }));
    return;
  }
  const chemin = cheminAutorise(req.url);
  try {
    if (!chemin || !(await stat(chemin)).isFile()) throw new Error('absent');
    const contenu = await readFile(chemin);
    res.writeHead(200, {
      'Content-Type': TYPES[extname(chemin).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-store', // toujours la dernière version après un « git pull »
    });
    res.end(req.method === 'HEAD' ? undefined : contenu);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Fichier introuvable');
  }
});

function ouvrirNavigateur(url) {
  const commandes = {
    win32: ['cmd', ['/c', 'start', '""', url]],
    darwin: ['open', [url]],
  };
  const [cmd, args] = commandes[process.platform] ?? ['xdg-open', [url]];
  try {
    spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  } catch { /* l'adresse est affichée : on peut l'ouvrir à la main */ }
}

function demarrer(port, essais = 10) {
  serveur.once('error', (e) => {
    if (e.code === 'EADDRINUSE' && essais > 0) demarrer(port + 1, essais - 1); // port occupé : le suivant
    else { console.error('Impossible de démarrer le serveur :', e.message); process.exit(1); }
  });
  serveur.listen(port, HOTE, () => {
    const url = `http://${HOTE}:${port}${PAGE}`;
    console.log('');
    console.log('  Clean Island est lancé !');
    console.log(`  Ouvre cette adresse dans ton navigateur si elle ne s'ouvre pas toute seule :`);
    console.log(`  ${url}`);
    console.log('');
    console.log('  Laisse cette fenêtre ouverte pendant que tu joues. Pour arrêter : Ctrl+C.');
    console.log('');
    if (!process.argv.includes('--sans-navigateur')) ouvrirNavigateur(url);
  });
}

try {
  await stat(join(RACINE, 'node_modules', 'three', 'build', 'three.module.js'));
} catch {
  console.error('\n  Il manque les fichiers du moteur 3D. Lance d\'abord :  npm install\n');
  process.exit(1);
}
demarrer(PORT_PREFERE);
