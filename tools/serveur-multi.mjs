// Serveur multijoueur autonome, pour les tests : npm run serveur
// Options : --port=4747  --sauvegarde=parties/multijoueur.json  --nouvelle  --solo=fichier.json
// Les joueurs se connectent depuis le jeu (navigateur ou Electron) avec « Rejoindre ».

import { readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { creerServeurMulti } from '../src/serveur/serveurMulti.js';
import { stockageFichier } from '../src/serveur/stockageFichier.js';
import { relire } from '../src/logique/sauvegarde.js';
import { PORT_PAR_DEFAUT } from '../src/reseau/protocole.js';

const option = (nom, defaut) => process.argv.find((a) => a.startsWith(`--${nom}=`))?.split('=').slice(1).join('=') ?? defaut;
const racine = fileURLToPath(new URL('..', import.meta.url));
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const port = Number(option('port', PORT_PAR_DEFAUT));
const chemin = option('sauvegarde', `${racine}parties/multijoueur.json`);
let depuisSolo = null;
if (option('solo', null)) {
  try { depuisSolo = relire(readFileSync(option('solo'), 'utf8')).etat; } catch (e) { console.error(`Partie solo illisible : ${e.message}`); process.exit(1); }
}

const heure = () => new Date().toLocaleTimeString('fr-FR');
const serveur = creerServeurMulti({
  version, port, stockage: stockageFichier(chemin), depuisSolo,
  nouvelle: process.argv.includes('--nouvelle'),
  journal: (t) => console.log(`[${heure()}] ${t}`),
});
const { port: ecoute } = await serveur.demarrer();

const adresses = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
console.log(`\nClean Island ${version} — serveur multijoueur`);
console.log(`Sauvegarde : ${chemin}`);
console.log('Adresse à donner aux joueurs :');
console.log(`  sur ce PC          : 127.0.0.1:${ecoute}`);
for (const a of adresses) console.log(`  sur le réseau local : ${a}:${ecoute}`);
console.log('Ctrl+C pour arrêter (la partie est sauvegardée).\n');

let arret = false;
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    if (arret) return;
    arret = true;
    await serveur.arreter();
    process.exit(0);
  });
}
