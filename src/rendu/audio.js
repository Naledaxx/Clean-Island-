// Moteur audio (Web Audio). Purement de l'affichage sonore : il ne lit ni ne
// modifie l'état du jeu. Chaque son est un « emplacement » : si le fichier
// manque, le jeu continue en silence pour ce son.
//
// Canaux : général → effets / ambiance / musique, chacun avec son volume
// (réglages propres au PC, gardés dans localStorage, hors sauvegarde de partie).

const DOSSIER = '../../assets/sons/';

// Emplacements de sons. Plusieurs fichiers = variante choisie au hasard.
const SONS = {
  ramassage: ['ramassage-1.wav', 'ramassage-2.wav', 'ramassage-3.wav'],
  achat: ['achat.wav'],
  vente: ['vente.wav'],
  palier: ['palier.wav'],
  ile: ['ile.wav'],
  clic: ['clic.wav'],
  refus: ['refus.wav'],
};
const AMBIANCES = { mer: 'mer.wav', vent: 'vent.wav' };
const MUSIQUE = null; // emplacement prévu : ex. 'musique.ogg' (fichier libre de droits ou créé par nous)

const VOLUMES_DEFAUT = { general: 0.8, effets: 0.8, ambiance: 0.6, musique: 0.5 };
const CLE = 'pp-volumes';

function lireVolumes() {
  try { return { ...VOLUMES_DEFAUT, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { return { ...VOLUMES_DEFAUT }; }
}

export function creerAudio() {
  const Ctx = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctx) return creerAudioMuet();
  const ctx = new Ctx();
  const volumes = lireVolumes();

  const general = ctx.createGain();
  general.connect(ctx.destination);
  const bus = {};
  for (const nom of ['effets', 'ambiance', 'musique']) {
    bus[nom] = ctx.createGain();
    bus[nom].connect(general);
  }
  function appliquerVolumes() {
    general.gain.setTargetAtTime(volumes.general, ctx.currentTime, 0.05);
    for (const nom of Object.keys(bus)) bus[nom].gain.setTargetAtTime(volumes[nom], ctx.currentTime, 0.05);
  }
  appliquerVolumes();

  const tampons = new Map(); // fichier → AudioBuffer (ou null si absent)
  async function charger(fichier) {
    if (tampons.has(fichier)) return tampons.get(fichier);
    tampons.set(fichier, null);
    try {
      const rep = await fetch(DOSSIER + fichier);
      if (!rep.ok) return null;
      const buf = await ctx.decodeAudioData(await rep.arrayBuffer());
      tampons.set(fichier, buf);
      return buf;
    } catch {
      return null; // emplacement vide : silence
    }
  }
  const pret = Promise.all([
    ...Object.values(SONS).flat(), ...Object.values(AMBIANCES), ...(MUSIQUE ? [MUSIQUE] : []),
  ].map(charger));

  // Ambiances en boucle, chacune avec son propre gain (mer près du rivage, vent en hauteur).
  const ambiances = {};
  let ambianceLancee = false;
  async function lancerAmbiances() {
    if (ambianceLancee) return;
    ambianceLancee = true;
    await pret;
    for (const [nom, fichier] of Object.entries(AMBIANCES)) {
      const buf = tampons.get(fichier);
      if (!buf) continue;
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(bus.ambiance);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(g);
      src.start(0, Math.random() * buf.duration);
      ambiances[nom] = g;
    }
    if (MUSIQUE && tampons.get(MUSIQUE)) {
      const src = ctx.createBufferSource();
      src.buffer = tampons.get(MUSIQUE);
      src.loop = true;
      src.connect(bus.musique);
      src.start();
    }
  }

  const derniers = new Map(); // anti-saturation : un même son pas plus de N fois par 40 ms
  return {
    volumes,
    /** À appeler sur un geste du joueur (le navigateur l'exige pour démarrer le son). */
    reprendre() {
      if (ctx.state !== 'running') ctx.resume();
      lancerAmbiances();
    },
    jouer(nom, { vitesse = 1, volume = 1 } = {}) {
      const liste = SONS[nom];
      if (!liste || ctx.state !== 'running') return;
      const maintenant = ctx.currentTime;
      const d = derniers.get(nom) ?? { t: 0, n: 0 };
      if (maintenant - d.t < 0.04) { if (d.n >= 3) return; d.n++; } else { d.t = maintenant; d.n = 1; }
      derniers.set(nom, d);
      const buf = tampons.get(liste[Math.floor(Math.random() * liste.length)]);
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = vitesse;
      const g = ctx.createGain();
      g.gain.value = volume;
      src.connect(g).connect(bus.effets);
      src.start();
    },
    /** Niveaux d'ambiance 0..1 (lissés). */
    reglerAmbiance({ mer = 0, vent = 0 }) {
      const t = ctx.currentTime;
      ambiances.mer?.gain.setTargetAtTime(mer, t, 0.6);
      ambiances.vent?.gain.setTargetAtTime(vent, t, 0.8);
    },
    definirVolume(canal, valeur) {
      volumes[canal] = Math.max(0, Math.min(1, valeur));
      appliquerVolumes();
      try { localStorage.setItem(CLE, JSON.stringify(volumes)); } catch { /* non mémorisé */ }
    },
    /** Couper le son quand la fenêtre est en arrière-plan. */
    suspendre(oui) {
      if (oui) ctx.suspend(); else if (ambianceLancee) ctx.resume();
    },
    get pret() { return pret; },
  };
}

function creerAudioMuet() {
  const volumes = { ...VOLUMES_DEFAUT };
  return {
    volumes, reprendre() {}, jouer() {}, reglerAmbiance() {}, definirVolume(c, v) { volumes[c] = v; }, suspendre() {}, pret: Promise.resolve(),
  };
}
