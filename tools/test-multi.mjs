// Mode test du multijoueur sur UN seul PC : npm run test-multi
// Lance le jeu (petit serveur web local), un serveur multijoueur de test, puis ouvre
// 2 à 4 onglets du navigateur, chacun étant un joueur différent (profil séparé : jeton,
// pseudo et couleur à lui). Le jeu solo et sa sauvegarde ne sont jamais touchés.
//
// Options : --joueurs=2 (2 à 4)  --port=4748  --garder (reprendre la partie de test
//           précédente au lieu d'en commencer une neuve)  --sans-navigateur
// La partie de test est sauvegardée dans parties/test-multi.json (ignoré par Git).

import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { creerServeurMulti } from '../src/serveur/serveurMulti.js';
import { stockageFichier } from '../src/serveur/stockageFichier.js';

const option = (nom, defaut) => process.argv.find((a) => a.startsWith(`--${nom}=`))?.split('=').slice(1).join('=') ?? defaut;
const racine = fileURLToPath(new URL('..', import.meta.url));
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const nbJoueurs = Math.min(4, Math.max(2, Number(option('joueurs', 2)) || 2));
const portMulti = Number(option('port', 4748)); // différent de 4747 : n'empêche pas d'héberger une vraie partie
const PSEUDOS = ['Alex', 'Bo', 'Cy', 'Dana'];
const heure = () => new Date().toLocaleTimeString('fr-FR');

function ouvrirNavigateur(url) {
  const commandes = { win32: ['cmd', ['/c', 'start', '""', url]], darwin: ['open', [url]] };
  const [cmd, args] = commandes[process.platform] ?? ['xdg-open', [url]];
  try { spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch { /* adresse affichée */ }
}

// 1. Le serveur multijoueur de test (dans ce processus).
const serveur = creerServeurMulti({
  version, port: portMulti, hoteAdresse: '127.0.0.1',
  stockage: stockageFichier(`${racine}parties/test-multi.json`),
  nouvelle: !process.argv.includes('--garder'),
  journal: (t) => console.log(`  [${heure()}] ${t}`),
});
const { port } = await serveur.demarrer();

// 2. Le jeu, servi par tools/serveur.mjs (il choisit lui-même un port libre).
const web = spawn(process.execPath, [`${racine}tools/serveur.mjs`, '--sans-navigateur'], { stdio: ['ignore', 'pipe', 'inherit'] });
const page = await new Promise((ok, ko) => {
  let texte = '';
  web.stdout.on('data', (d) => {
    texte += d;
    const m = texte.match(/http:\/\/\S+/);
    if (m) ok(m[0]);
  });
  web.once('exit', () => ko(new Error('Le serveur du jeu s\'est arrêté (as-tu lancé « npm install » ?).')));
}).catch((e) => { console.error(`\n  ${e.message}\n`); process.exit(1); });

// 3. Un onglet par joueur (profil = jeton séparé ; le premier est l'hôte).
const liens = PSEUDOS.slice(0, nbJoueurs).map((pseudo, i) => {
  const q = new URLSearchParams({ multi: `127.0.0.1:${port}`, pseudo, profil: `test${i + 1}`, ...(i === 0 ? { hote: '1' } : {}) });
  return `${page}?${q}`;
});
console.log(`\n  Clean Island ${version} — test multijoueur à ${nbJoueurs} joueurs sur ce PC`);
console.log(`  Partie de test : ${process.argv.includes('--garder') ? 'reprise' : 'neuve'} (parties/test-multi.json)\n`);
liens.forEach((l, i) => console.log(`  ${PSEUDOS[i].padEnd(5)} ${l}`));
console.log(`
  Conseil : sépare les onglets en fenêtres côte à côte (fais glisser chaque onglet hors
  de la fenêtre). Un onglet caché est mis en pause par le navigateur : son joueur
  semble alors figé ou disparaît pour les autres, c'est normal.
  Ctrl+C pour tout arrêter (la partie de test est sauvegardée).
`);
if (!process.argv.includes('--sans-navigateur')) {
  for (const [i, l] of liens.entries()) setTimeout(() => ouvrirNavigateur(l), i * 1500);
}

let arret = false;
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    if (arret) return;
    arret = true;
    web.kill();
    await serveur.arreter();
    process.exit(0);
  });
}
