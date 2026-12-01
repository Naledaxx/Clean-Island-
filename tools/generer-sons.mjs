// Génère les sons de Clean Island par synthèse (créés pour le projet).
// Usage : npm run sons   →   écrit assets/sons/*.wav
// Déterministe : le bruit vient d'un générateur à graine, les fichiers sont
// identiques à chaque génération. Pour remplacer un son par un autre fichier
// libre de droits, garder le même nom et le noter dans CREDITS.md.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOSSIER = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sons');
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- utilitaires
function aleatoire(graine) {
  let s = graine >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ecrireWav(nom, echantillons, frequence) {
  const n = echantillons.length;
  const tampon = Buffer.alloc(44 + n * 2);
  tampon.write('RIFF', 0); tampon.writeUInt32LE(36 + n * 2, 4); tampon.write('WAVE', 8);
  tampon.write('fmt ', 12); tampon.writeUInt32LE(16, 16); tampon.writeUInt16LE(1, 20); tampon.writeUInt16LE(1, 22);
  tampon.writeUInt32LE(frequence, 24); tampon.writeUInt32LE(frequence * 2, 28); tampon.writeUInt16LE(2, 32); tampon.writeUInt16LE(16, 34);
  tampon.write('data', 36); tampon.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, echantillons[i]));
    tampon.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  writeFileSync(join(DOSSIER, nom), tampon);
  console.log(`${nom.padEnd(18)} ${(n / frequence).toFixed(2)} s  ${(tampon.length / 1024).toFixed(0)} Ko`);
}

function normaliser(s, crete = 0.9) {
  let m = 0;
  for (const v of s) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < s.length; i++) s[i] *= crete / m;
  return s;
}

/** Petits fondus aux extrémités pour éviter les clics. */
function adoucirBords(s, fr, ms = 4) {
  const k = Math.floor((fr * ms) / 1000);
  for (let i = 0; i < k && i < s.length; i++) { s[i] *= i / k; s[s.length - 1 - i] *= i / k; }
  return s;
}

/** Boucle sans couture : fond le début avec la fin, puis retire la fin. */
function bouclerSansCouture(s, fr, secondes) {
  const x = Math.floor(fr * secondes);
  const n = s.length - x;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = s[i];
  for (let i = 0; i < x; i++) {
    const t = i / x;
    out[i] = s[i] * Math.sqrt(t) + s[n + i] * Math.sqrt(1 - t);
  }
  return out;
}

function passeBas(s, coupure, fr) {
  const a = 1 - Math.exp((-TAU * coupure) / fr);
  let y = 0;
  for (let i = 0; i < s.length; i++) { y += a * (s[i] - y); s[i] = y; }
  return s;
}

/** Cloche : somme de partiels inharmoniques à décroissance exponentielle. */
function cloche(s, fr, debut, f, duree, volume, partiels = [[1, 1], [2.76, 0.4], [5.4, 0.18], [8.9, 0.07]]) {
  const d0 = Math.floor(debut * fr);
  const n = Math.floor(duree * fr);
  for (let i = 0; i < n && d0 + i < s.length; i++) {
    const t = i / fr;
    const att = Math.min(1, t / 0.004);
    let v = 0;
    for (const [r, a] of partiels) v += a * Math.sin(TAU * f * r * t) * Math.exp((-t * (3 + r)) / duree);
    s[d0 + i] += v * att * volume;
  }
}

/** Note douce (sinus + un peu d'harmonique 3) pour les mélodies. */
function note(s, fr, debut, f, duree, volume) {
  const d0 = Math.floor(debut * fr);
  const n = Math.floor(duree * fr);
  for (let i = 0; i < n && d0 + i < s.length; i++) {
    const t = i / fr;
    const env = Math.min(1, t / 0.01) * Math.exp((-t * 4.5) / duree);
    s[d0 + i] += (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * f * 3 * t) + 0.1 * Math.sin(TAU * f * 2 * t)) * env * volume;
  }
}

// ---------------------------------------------------------------- effets
const FR = 44100;

function ramassage(nom, f0, graine) {
  const s = new Float32Array(Math.floor(0.22 * FR));
  const alea = aleatoire(graine);
  let phase = 0;
  for (let i = 0; i < s.length; i++) {
    const t = i / FR;
    const f = f0 * (1 + 0.9 * (1 - Math.exp(-t / 0.03))); // petit « pop » qui monte
    phase += (TAU * f) / FR;
    s[i] = Math.sin(phase) * Math.exp(-t / 0.05) * 0.8;
  }
  // froissement de sable au début
  const bruit = new Float32Array(Math.floor(0.06 * FR)).map(() => alea() * 2 - 1);
  passeBas(bruit, 3500, FR);
  for (let i = 0; i < bruit.length; i++) s[i] += bruit[i] * Math.exp(-(i / FR) / 0.015) * 0.9;
  ecrireWav(nom, adoucirBords(normaliser(s, 0.7), FR), FR);
}

function achat() {
  const s = new Float32Array(Math.floor(0.7 * FR));
  cloche(s, FR, 0, 1318.5, 0.5, 0.6);
  cloche(s, FR, 0.085, 1975.5, 0.6, 0.55);
  const alea = aleatoire(7);
  for (let i = 0; i < 0.03 * FR; i++) s[i] += (alea() * 2 - 1) * Math.exp(-(i / FR) / 0.006) * 0.3;
  ecrireWav('achat.wav', adoucirBords(normaliser(s, 0.75), FR), FR);
}

function vente() {
  // Cascade de pièces : petites cloches aiguës rapprochées, de plus en plus douces.
  const s = new Float32Array(Math.floor(0.9 * FR));
  const notes = [1568, 2093, 1760, 2349, 1975, 2637];
  notes.forEach((f, k) => cloche(s, FR, k * 0.055, f, 0.35, 0.55 * (1 - k * 0.1)));
  const alea = aleatoire(55);
  for (let k = 0; k < 6; k++) {
    const d0 = Math.floor(k * 0.055 * FR);
    for (let i = 0; i < 0.012 * FR; i++) s[d0 + i] += (alea() * 2 - 1) * Math.exp(-(i / FR) / 0.003) * 0.25;
  }
  ecrireWav('vente.wav', adoucirBords(normaliser(s, 0.75), FR), FR);
}

function palier() {
  const s = new Float32Array(Math.floor(1.3 * FR));
  [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => note(s, FR, k * 0.09, f, 0.9, 0.5));
  cloche(s, FR, 0.36, 2093, 0.8, 0.25);
  ecrireWav('palier.wav', adoucirBords(normaliser(s, 0.75), FR), FR);
}

function ile() {
  const s = new Float32Array(Math.floor(2.2 * FR));
  [523.25, 659.25, 783.99].forEach((f, k) => note(s, FR, k * 0.13, f, 0.5, 0.45));
  for (const f of [523.25, 659.25, 783.99, 1046.5]) note(s, FR, 0.45, f, 1.6, 0.32);
  cloche(s, FR, 0.45, 2093, 1.2, 0.2);
  ecrireWav('ile.wav', adoucirBords(normaliser(s, 0.75), FR), FR);
}

function clic() {
  const s = new Float32Array(Math.floor(0.04 * FR));
  for (let i = 0; i < s.length; i++) {
    const t = i / FR;
    s[i] = Math.sin(TAU * 1700 * t) * Math.exp(-t / 0.008);
  }
  ecrireWav('clic.wav', adoucirBords(normaliser(s, 0.5), FR, 1), FR);
}

function refus() {
  const s = new Float32Array(Math.floor(0.14 * FR));
  let phase = 0;
  for (let i = 0; i < s.length; i++) {
    const t = i / FR;
    phase += (TAU * (190 - 60 * t / 0.14)) / FR;
    s[i] = (Math.sin(phase) + 0.3 * Math.sin(phase * 2)) * Math.exp(-t / 0.05);
  }
  ecrireWav('refus.wav', adoucirBords(normaliser(s, 0.5), FR), FR);
}

// ---------------------------------------------------------------- ambiances (boucles)
const FA = 22050;
const DUREE_BOUCLE = 16;

function mer() {
  const extra = 2;
  const n = Math.floor((DUREE_BOUCLE + extra) * FA);
  const alea = aleatoire(1234);
  const s = new Float32Array(n);
  let brun = 0, ecumeLp = 0, ecumeHp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / FA;
    const blanc = alea() * 2 - 1;
    brun = (brun + blanc * 0.02) * 0.997; // grondement grave
    // houle : vagues toutes les ~5,3 s (3 par boucle) + variation lente
    const houle = 0.5 + 0.5 * Math.sin((TAU * 3 * t) / DUREE_BOUCLE - 1.2);
    const lente = 0.5 + 0.5 * Math.sin((TAU * t) / DUREE_BOUCLE);
    // déferlement : bruit plus clair sur les crêtes
    ecumeLp += 0.25 * (blanc - ecumeLp);
    ecumeHp = blanc - ecumeLp;
    const deferle = houle ** 4;
    s[i] = brun * (0.6 + 0.6 * houle) * 3 + (ecumeLp * 0.5 + ecumeHp * 0.25) * deferle * (0.7 + 0.3 * lente);
  }
  passeBas(s, 2500, FA);
  ecrireWav('mer.wav', normaliser(bouclerSansCouture(s, FA, extra), 0.6), FA);
}

function vent() {
  const extra = 2;
  const n = Math.floor((DUREE_BOUCLE + extra) * FA);
  const alea = aleatoire(98765);
  const s = new Float32Array(n);
  let bas = 0, bande = 0; // filtre passe-bande d'état (Chamberlin)
  for (let i = 0; i < n; i++) {
    const t = i / FA;
    const centre = 380 + 260 * Math.sin((TAU * 2 * t) / DUREE_BOUCLE) + 120 * Math.sin((TAU * 5 * t) / DUREE_BOUCLE + 1);
    const f = 2 * Math.sin((Math.PI * centre) / FA);
    const q = 0.35;
    const entree = alea() * 2 - 1;
    const haut = entree - bas - q * bande;
    bande += f * haut;
    bas += f * bande;
    const souffle = 0.55 + 0.45 * Math.sin((TAU * 3 * t) / DUREE_BOUCLE + 0.5) ** 2;
    s[i] = bande * souffle;
  }
  ecrireWav('vent.wav', normaliser(bouclerSansCouture(s, FA, extra), 0.5), FA);
}

// ---------------------------------------------------------------- effets ajoutés (étape 10)
function succes() {
  // Petite fanfare : arpège montant, accord tenu et étincelles.
  const s = new Float32Array(Math.floor(1.8 * FR));
  [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => note(s, FR, k * 0.075, f, 0.5, 0.45));
  for (const f of [523.25, 659.25, 783.99, 1046.5, 1318.5]) note(s, FR, 0.32, f, 1.3, 0.22);
  [2093, 2637, 3136].forEach((f, k) => cloche(s, FR, 0.34 + k * 0.07, f, 0.6, 0.18));
  ecrireWav('succes.wav', adoucirBords(normaliser(s, 0.75), FR), FR);
}

function evenement() {
  // « Ding-dong » joyeux puis petit scintillement qui monte.
  const s = new Float32Array(Math.floor(1.6 * FR));
  cloche(s, FR, 0, 987.77, 1.0, 0.6);
  cloche(s, FR, 0.22, 1318.5, 1.2, 0.6);
  [1568, 1760, 2093, 2349, 2637].forEach((f, k) => cloche(s, FR, 0.5 + k * 0.05, f, 0.4, 0.12));
  ecrireWav('evenement.wav', adoucirBords(normaliser(s, 0.75), FR), FR);
}

function decouverte() {
  // Île secrète : arpège mystérieux (la mineur, neuvième) avec écho, et un souffle.
  const s = new Float32Array(Math.floor(3.2 * FR));
  const notes = [440, 523.25, 659.25, 987.77, 1046.5];
  for (const [retard, vol] of [[0, 0.5], [0.33, 0.22], [0.66, 0.1]]) {
    notes.forEach((f, k) => cloche(s, FR, retard + k * 0.16, f, 1.4, vol));
  }
  const alea = aleatoire(404);
  const souffle = new Float32Array(s.length).map(() => alea() * 2 - 1);
  passeBas(souffle, 900, FR);
  for (let i = 0; i < s.length; i++) {
    const t = i / FR;
    s[i] += souffle[i] * Math.sin(Math.PI * Math.min(1, t / 3.2)) * 0.5;
  }
  ecrireWav('decouverte.wav', adoucirBords(normaliser(s, 0.75), FR), FR);
}

function coupDouble() {
  const s = new Float32Array(Math.floor(0.35 * FR));
  for (const [debut, f0] of [[0, 760], [0.09, 1020]]) {
    let phase = 0;
    const d0 = Math.floor(debut * FR);
    for (let i = 0; d0 + i < s.length; i++) {
      const t = i / FR;
      phase += (TAU * f0 * (1 + 0.8 * (1 - Math.exp(-t / 0.025)))) / FR;
      s[d0 + i] += Math.sin(phase) * Math.exp(-t / 0.05) * 0.7;
    }
  }
  cloche(s, FR, 0.1, 2637, 0.25, 0.25);
  ecrireWav('coup-double.wav', adoucirBords(normaliser(s, 0.7), FR), FR);
}

function tonnerre(nom, graine) {
  // Craquement puis long grondement (bruit brun filtré, roulements lents).
  const s = new Float32Array(Math.floor(4 * FA));
  const alea = aleatoire(graine);
  let brun = 0;
  for (let i = 0; i < s.length; i++) {
    const t = i / FA;
    const blanc = alea() * 2 - 1;
    brun = (brun + blanc * 0.04) * 0.996;
    const craque = blanc * Math.exp(-t / 0.08) * 0.8;
    const roule = 0.6 + 0.4 * Math.sin(TAU * (1.3 + alea() * 0.01) * t + graine);
    s[i] = craque + brun * 4 * Math.min(1, t / 0.05) * Math.exp(-t / 1.4) * roule;
  }
  passeBas(s, 1400, FA);
  ecrireWav(nom, adoucirBords(normaliser(s, 0.8), FA, 20), FA);
}

function depart() {
  // Corne de bateau : deux notes graves avec léger vibrato.
  const s = new Float32Array(Math.floor(1.6 * FR));
  let p1 = 0, p2 = 0;
  for (let i = 0; i < s.length; i++) {
    const t = i / FR;
    const vib = 1 + 0.004 * Math.sin(TAU * 5 * t);
    p1 += (TAU * 110 * vib) / FR;
    p2 += (TAU * 164.8 * vib) / FR;
    const env = Math.min(1, t / 0.12) * Math.min(1, (1.6 - t) / 0.35);
    let v = 0;
    for (let h = 1; h <= 6; h++) v += (Math.sin(p1 * h) + 0.7 * Math.sin(p2 * h)) / h;
    s[i] = v * env;
  }
  passeBas(s, 900, FR);
  ecrireWav('depart.wav', adoucirBords(normaliser(s, 0.7), FR), FR);
}

// ---------------------------------------------------------------- ambiances ajoutées
function pluie() {
  const extra = 2;
  const n = Math.floor((DUREE_BOUCLE + extra) * FA);
  const alea = aleatoire(2468);
  const s = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const blanc = alea() * 2 - 1;
    lp += 0.35 * (blanc - lp);
    s[i] = lp * 0.35 + (blanc - lp) * 0.12; // bruissement continu
    if (alea() < 0.0035) { // gouttes : petits « plic » aigus
      const f = 2500 + alea() * 3500, d = Math.floor(0.012 * FA), a = 0.25 + alea() * 0.35;
      for (let k = 0; k < d && i + k < n; k++) s[i + k] += Math.sin((TAU * f * k) / FA) * Math.exp(-k / (d * 0.3)) * a;
    }
  }
  ecrireWav('pluie.wav', normaliser(bouclerSansCouture(s, FA, extra), 0.5), FA);
}

function oiseaux() {
  // Petits chants et cris de mouettes, espacés, pour les jours calmes.
  const extra = 2;
  const n = Math.floor((DUREE_BOUCLE + extra) * FA);
  const alea = aleatoire(1357);
  const s = new Float32Array(n);
  for (let k = 0; k < 14; k++) { // gazouillis
    const d0 = Math.floor(alea() * (n - FA)), f0 = 2600 + alea() * 1600, notes = 2 + Math.floor(alea() * 4);
    for (let j = 0; j < notes; j++) {
      const debut = d0 + Math.floor(j * 0.11 * FA), d = Math.floor(0.08 * FA);
      let phase = 0;
      for (let i = 0; i < d && debut + i < n; i++) {
        const t = i / d;
        phase += (TAU * f0 * (1 + 0.25 * Math.sin(Math.PI * t))) / FA;
        s[debut + i] += Math.sin(phase) * Math.sin(Math.PI * t) * 0.25;
      }
    }
  }
  for (let k = 0; k < 3; k++) { // mouettes : glissando descendant
    const d0 = Math.floor(alea() * (n - FA)), d = Math.floor(0.45 * FA);
    let phase = 0;
    for (let i = 0; i < d; i++) {
      const t = i / d;
      phase += (TAU * (1300 - 500 * t)) / FA;
      s[d0 + i] += (Math.sin(phase) + 0.4 * Math.sin(phase * 2)) * Math.sin(Math.PI * t) ** 0.5 * 0.3;
    }
  }
  ecrireWav('oiseaux.wav', normaliser(bouclerSansCouture(s, FA, extra), 0.45), FA);
}

function machines() {
  // Ronronnement de moteurs au loin : fondamentale grave, harmoniques, battement lent.
  const extra = 2;
  const n = Math.floor((DUREE_BOUCLE + extra) * FA);
  const alea = aleatoire(8080);
  const s = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / FA;
    let v = 0;
    for (let h = 1; h <= 5; h++) v += Math.sin(TAU * 49 * h * t + h) / h;
    v += 0.6 * Math.sin(TAU * 61.5 * t); // deuxième moteur, léger battement
    lp += 0.05 * ((alea() * 2 - 1) - lp);
    s[i] = (v * 0.4 + lp * 1.5) * (0.8 + 0.2 * Math.sin((TAU * 4 * t) / DUREE_BOUCLE));
  }
  passeBas(s, 700, FA);
  ecrireWav('machines.wav', normaliser(bouclerSansCouture(s, FA, extra), 0.45), FA);
}

// ---------------------------------------------------------------- musique (une par saison)
// Boucles parfaites : on joue `mesures` mesures puis on replie la queue des notes au début.
function pad(s, fr, debut, freqs, duree, volume) {
  const d0 = Math.floor(debut * fr), n = Math.floor(duree * fr);
  for (let i = 0; i < n; i++) {
    const t = i / fr;
    const env = Math.min(1, t / 0.6) * Math.min(1, (duree - t) / 0.8);
    let v = 0;
    for (const f of freqs) v += Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2.003 * t) + 0.12 * Math.sin(TAU * f * 3 * t);
    s[(d0 + i) % s.length] += v * env * volume;
  }
}
function pince(s, fr, debut, f, duree, volume, brillance = 1) {
  const d0 = Math.floor(debut * fr), n = Math.floor(duree * fr);
  for (let i = 0; i < n; i++) {
    const t = i / fr;
    const env = Math.min(1, t / 0.005) * Math.exp(-t / (duree * 0.35));
    const v = Math.sin(TAU * f * t) + 0.35 * brillance * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 6) + 0.15 * Math.sin(TAU * f * 4 * t) * Math.exp(-t * 12);
    s[(d0 + i) % s.length] += v * env * volume;
  }
}
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function musique(nom, { bpm, tonique, gamme, accords, graine, mesures = 8, brillance = 1, basse = true, cloches = false }) {
  const temps = 60 / bpm, duree = mesures * 4 * temps;
  const s = new Float32Array(Math.floor(duree * FA));
  const alea = aleatoire(graine);
  // Accords tenus (une mesure chacun) et basse.
  for (let m = 0; m < mesures; m++) {
    const acc = accords[m % accords.length].map((d) => hz(tonique + d));
    pad(s, FA, m * 4 * temps, acc, 4 * temps + 0.6, 0.05);
    if (basse) for (let b = 0; b < 4; b += 2) pince(s, FA, (m * 4 + b) * temps, hz(tonique - 12 + accords[m % accords.length][0]), temps * 2, 0.22, 0.3);
  }
  // Mélodie : marche aléatoire sur la gamme pentatonique, rythme en croches et noires.
  let degre = 2;
  for (let t = 0; t < mesures * 4; ) {
    const pas = alea() < 0.6 ? 0.5 : 1;
    if (alea() < 0.8) {
      degre = Math.max(0, Math.min(gamme.length * 2 - 1, degre + Math.round((alea() - 0.5) * 3)));
      const midi = tonique + 12 + gamme[degre % gamme.length] + 12 * Math.floor(degre / gamme.length);
      if (cloches) cloche(s, FA, t * temps, hz(midi), 1.4, 0.12);
      else pince(s, FA, t * temps, hz(midi), temps * 1.6, 0.16, brillance);
    }
    t += pas;
  }
  ecrireWav(nom, normaliser(s, 0.55), FA);
}

// ---------------------------------------------------------------- génération
mkdirSync(DOSSIER, { recursive: true });
ramassage('ramassage-1.wav', 520, 11);
ramassage('ramassage-2.wav', 610, 22);
ramassage('ramassage-3.wav', 700, 33);
achat();
vente();
palier();
ile();
clic();
refus();
mer();
vent();
// étape 10
succes();
evenement();
decouverte();
coupDouble();
tonnerre('tonnerre-1.wav', 71);
tonnerre('tonnerre-2.wav', 72);
depart();
pluie();
oiseaux();
machines();
const PENTA_MAJ = [0, 2, 4, 7, 9], PENTA_MIN = [0, 3, 5, 7, 10];
musique('musique-printemps.wav', { bpm: 96, tonique: 60, gamme: PENTA_MAJ, accords: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], graine: 101 });
musique('musique-ete.wav', { bpm: 112, tonique: 62, gamme: PENTA_MAJ, accords: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [7, 11, 14]], graine: 202, brillance: 1.4 });
musique('musique-automne.wav', { bpm: 84, tonique: 57, gamme: PENTA_MIN, accords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]], graine: 303, brillance: 0.7 });
musique('musique-hiver.wav', { bpm: 70, tonique: 64, gamme: PENTA_MIN, accords: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [-2, 2, 5]], graine: 404, basse: false, cloches: true });
