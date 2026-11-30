// Gestion de la partie côté interface : chargement au démarrage (avec copie de
// secours), progression hors ligne, sauvegarde automatique, export / import /
// nouvelle partie depuis l'écran de pause. La logique (relire, serialiser,
// dureeHorsLigne, action « rattraper ») est dans src/logique/sauvegarde.js.

import { relire, serialiser, dureeHorsLigne } from '../../logique/sauvegarde.js';
import { formaterNombre } from '../../logique/format.js';

const PERIODE_AUTO = 30_000; // sauvegarde automatique toutes les 30 s
const APRES_ACTION = 2_000; // et 2 s après un achat ou une vente

const $ = (id) => document.getElementById(id);

function texteDuree(secondes) {
  const h = Math.floor(secondes / 3600), m = Math.floor((secondes % 3600) / 60);
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`;
  if (m > 0) return `${m} min`;
  return `${Math.round(secondes)} s`;
}

/** Lit la sauvegarde (principale, sinon copie de secours). Ne lève jamais d'erreur. */
export async function chargerPartie(stockage) {
  let lu;
  try { lu = await stockage.lire(); } catch { lu = {}; }
  for (const [cle, origine] of [['principal', 'principale'], ['secours', 'secours']]) {
    if (!lu?.[cle]) continue;
    try {
      const r = relire(lu[cle]);
      return { ...r, origine, avertissement: origine === 'secours' ? 'La sauvegarde principale était abîmée : la copie de secours a été chargée.' : null };
    } catch { /* on essaie la suivante */ }
  }
  return { etat: null, enregistreLe: 0, origine: null, avertissement: lu?.principal ? 'Sauvegarde illisible : nouvelle partie.' : null };
}

/**
 * Branche la sauvegarde automatique et les boutons de l'écran de pause.
 * Renvoie { sauvegarder, rattraper }.
 */
export function brancherPartie({ moteur, stockage }) {
  let active = true; // désactivée juste avant un rechargement (nouvelle partie, import)
  let derniere = 0;
  let enAttente = null;

  async function sauvegarder() {
    if (!active) return;
    const r = await stockage.ecrire(serialiser(moteur.etat, Date.now()));
    if (r?.ok) derniere = Date.now();
    majEtat(r?.ok ? null : `Échec de la sauvegarde : ${r?.erreur ?? 'erreur inconnue'}`);
  }
  function sauvegarderBientot() {
    clearTimeout(enAttente);
    enAttente = setTimeout(sauvegarder, APRES_ACTION);
  }

  setInterval(sauvegarder, PERIODE_AUTO);
  moteur.abonner((_e, _a, action) => { if (action.type !== 'tick') sauvegarderBientot(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) sauvegarder(); });
  window.addEventListener('beforeunload', () => {
    if (active) stockage.ecrireSync(serialiser(moteur.etat, Date.now()));
  });

  // ---------------------------------------------------------------- écran de pause
  function majEtat(erreur = null) {
    const el = $('partie-etat');
    if (erreur) { el.textContent = erreur; el.classList.add('alerte'); return; }
    el.classList.remove('alerte');
    const s = derniere ? Math.round((Date.now() - derniere) / 1000) : null;
    el.textContent = s === null ? `Sauvegarde automatique · ${stockage.description}`
      : `Sauvegardé il y a ${texteDuree(s)} · ${stockage.description}`;
  }
  setInterval(() => majEtat(), 5000);
  majEtat();

  function message(texte, erreur = false) {
    const m = $('partie-message');
    m.textContent = texte;
    m.classList.toggle('alerte', erreur);
  }

  $('exporter').addEventListener('click', async () => {
    const r = await stockage.exporter(serialiser(moteur.etat, Date.now()));
    if (r?.ok) message(r.chemin ? `Exportée : ${r.chemin}` : 'Sauvegarde exportée (fichier téléchargé).');
    else if (!r?.annule) message(`Export impossible : ${r?.erreur ?? 'erreur inconnue'}`, true);
  });

  $('importer').addEventListener('click', async () => {
    const r = await stockage.importer();
    if (!r?.ok) { if (!r?.annule) message(`Import impossible : ${r?.erreur ?? 'erreur inconnue'}`, true); return; }
    try {
      const { etat } = relire(r.texte); // vérifie le fichier avant de remplacer quoi que ce soit
      active = false;
      // Pas de progression hors ligne pour un fichier importé : il repart de maintenant.
      await stockage.ecrire(serialiser(etat, Date.now()));
      location.reload();
    } catch (e) {
      message(e.message, true);
    }
  });

  const bNouvelle = $('nouvelle');
  let confirmation = null;
  bNouvelle.addEventListener('click', async () => {
    if (!confirmation) {
      bNouvelle.textContent = 'Sûr ? Tout sera effacé';
      bNouvelle.classList.add('confirmer');
      confirmation = setTimeout(() => {
        bNouvelle.textContent = 'Nouvelle partie';
        bNouvelle.classList.remove('confirmer');
        confirmation = null;
      }, 4000);
      return;
    }
    active = false;
    await stockage.effacer();
    location.reload();
  });

  return {
    sauvegarder,
    /** Progression hors ligne au démarrage, puis message de bienvenue. */
    rattraper(enregistreLe, avertissement) {
      const d = dureeHorsLigne(enregistreLe, Date.now());
      const lignes = [];
      if (avertissement) lignes.push(avertissement);
      if (d.secondes >= 10) {
        moteur.envoyer({ type: 'rattraper', secondes: d.secondes });
        const r = moteur.etat.dernierRattrapage;
        let t = `Te revoilà ! Absence : ${texteDuree(d.absence)}.`;
        if (r?.ramasse > 0) t += ` Pendant ce temps, l'association a ramassé ${formaterNombre(r.ramasse)} déchets (dans la réserve, à vendre au kiosque).`;
        if (d.plafonne) t += ` (Au-delà de ${texteDuree(d.secondes)}, l'association s'arrête.)`;
        lignes.push(t);
      }
      if (lignes.length) {
        const b = $('bienvenue');
        b.textContent = lignes.join(' ');
        b.classList.remove('cache');
      }
    },
  };
}
