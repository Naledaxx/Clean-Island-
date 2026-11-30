// Génère les sons de Plage Propre par synthèse (créés pour le projet).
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
