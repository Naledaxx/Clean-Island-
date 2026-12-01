// Sauvegarde : transformer l'état en texte et le relire, avec vérification et
// mise à niveau des anciennes versions. Fonctions pures : aucun accès au
// disque ici (c'est le rôle d'Electron ou du navigateur, dans le rendu).

import { cumulerEffets } from './equipement.js';
import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import { creerEtatInitial, VERSION_ETAT } from './etat.js';
import { creerAutomatisation } from './automatisation.js';

export const FORMAT = 'clean-island';
// Anciennes sauvegardes (le jeu s'appelait « Plage Propre ») : toujours acceptées.
export const FORMATS_ACCEPTES = [FORMAT, 'plage-propre'];

/** Texte de sauvegarde. `maintenant` (ms) est fourni par l'appelant : la logique ne lit pas l'horloge. */
export function serialiser(etat, maintenant) {
  return JSON.stringify({ format: FORMAT, version: VERSION_ETAT, enregistreLe: maintenant, etat });
}

const nombre = (v, defaut = 0) => (Number.isFinite(v) && v >= 0 ? v : defaut);

/**
 * Relit une sauvegarde. Renvoie { etat, enregistreLe } ou lève une Error en français
 * si le texte n'est pas une sauvegarde valide. Les champs manquants ou abîmés sont
 * remplacés par des valeurs sûres (une sauvegarde ne doit jamais faire planter le jeu).
 */
export function relire(texte, donnees = EQUILIBRAGE) {
  let doc;
  try {
    doc = JSON.parse(texte);
  } catch {
    throw new Error('Ce fichier n\'est pas une sauvegarde lisible (JSON invalide).');
  }
  if (!doc || !FORMATS_ACCEPTES.includes(doc.format) || typeof doc.etat !== 'object' || doc.etat === null) {
    throw new Error('Ce fichier n\'est pas une sauvegarde de Clean Island.');
  }
  if (!(doc.version >= 1 && doc.version <= VERSION_ETAT)) {
    throw new Error(`Sauvegarde d'une version inconnue (${doc.version}).`);
  }
  return { etat: completer(doc.etat, donnees), enregistreLe: nombre(doc.enregistreLe, 0) };
}

/** Met une sauvegarde (même ancienne ou abîmée) au format actuel. */
export function completer(brut, donnees = EQUILIBRAGE) {
  const base = creerEtatInitial(donnees, Number.isInteger(brut.graine) ? brut.graine : donnees.graineInitiale);
  const e = { ...base };
  e.version = VERSION_ETAT;
  e.graine = (brut.graine >>> 0) || base.graine;
  for (const c of ['temps', 'capsules', 'totalRamasse', 'recharge', 'rechargeMax']) e[c] = nombre(brut[c], base[c]);
  e.totalRamasse = Math.min(e.totalRamasse, donnees.totalDechets);
  e.stats = { ...base.stats };
  for (const [k, v] of Object.entries(brut.stats ?? {})) if (k in base.stats) e.stats[k] = nombre(v, 0);
  e.valorisations = (brut.valorisations ?? []).filter((id) => donnees.valorisations.some((v) => v.id === id));
  e.equipements = [...new Set(Array.isArray(brut.equipements) ? brut.equipements : [])]
    .filter((id) => typeof id === 'string' && donnees.equipements?.[id]);
  e.dernierRamassage = null;
  e.derniereVente = null;
  e.dernierRattrapage = null;
  e.derniereDecouverte = null;
  e.derniereArrivee = null;
  e.bateau = Boolean(brut.bateau);
  e.secrets = { attente: Math.max(0, nombre(brut.secrets?.attente, 0)) };
  // Gestion : météo connue, sinon valeurs de départ ; événement en cours gardé s'il est valide.
  const g = brut.gestion ?? {};
  e.gestion = {
    meteo: donnees.gestion?.meteo.types[g.meteo] ? g.meteo : base.gestion.meteo,
    meteoFin: nombre(g.meteoFin, base.gestion.meteoFin),
    evenement: g.evenement && donnees.gestion?.evenements.types[g.evenement.id]
      ? { id: g.evenement.id, debut: nombre(g.evenement.debut, 0), fin: nombre(g.evenement.fin, 0) } : null,
    prochainEvenement: nombre(g.prochainEvenement, base.gestion.prochainEvenement),
  };
  e.succes = Object.fromEntries(Object.entries(brut.succes ?? {})
    .filter(([id, t]) => (donnees.succes ?? []).some((s) => s.id === id) && Number.isFinite(t)));
  e.dernierSucces = brut.dernierSucces && e.succes[brut.dernierSucces.id] !== undefined
    ? { id: brut.dernierSucces.id, temps: nombre(brut.dernierSucces.temps, 0) } : null;
  // Une traversée interrompue (jeu fermé en mer) se termine à l'arrivée.
  e.voyage = null;

  // Îles : stocks bornés par les données ; automatisation complétée.
  for (const [idIle, ile] of Object.entries(base.iles)) {
    const b = brut.iles?.[idIle];
    if (!b) continue;
    ile.decouverte = Boolean(b.decouverte) || ile.decouverte;
    ile.visitee = Boolean(b.visitee) || ile.visitee;
    for (const [idZone, z] of Object.entries(ile.zones)) {
      const stock = donnees.iles[idIle].zones[idZone].stock;
      if (b.zones?.[idZone]) z.restant = Math.min(stock, Math.floor(nombre(b.zones[idZone].restant, stock)));
    }
    const auto = creerAutomatisation(donnees);
    if (b.auto) {
      for (const id of Object.keys(auto.niveaux)) {
        const max = donnees.automatisation[id].niveaux.length;
        auto.niveaux[id] = Math.min(max, Math.floor(nombre(b.auto.niveaux?.[id], 0)));
      }
      auto.reserve = Math.floor(nombre(b.auto.reserve, 0));
      auto.energie = Math.min(1, nombre(b.auto.energie, 1));
      auto.enRepos = Boolean(b.auto.enRepos);
      auto.accumulateur = Math.min(1, nombre(b.auto.accumulateur, 0));
      auto.ramasseTotal = Math.floor(nombre(b.auto.ramasseTotal, 0));
      if (b.auto.batterie) {
        auto.batterie = { energie: Math.min(1, nombre(b.auto.batterie.energie, 1)), enRepos: Boolean(b.auto.batterie.enRepos) };
      }
    }
    ile.auto = auto;
  }
  e.ileActuelle = base.iles[brut.ileActuelle] ? brut.ileActuelle : base.ileActuelle;
  if (brut.voyage && base.iles[brut.voyage.vers]) {
    e.ileActuelle = brut.voyage.vers;
    e.iles[e.ileActuelle].visitee = true;
    e.iles[e.ileActuelle].decouverte = true;
  }

  // Inventaire : outils connus, niveaux et charges bornés (capacité avec l'équipement), 5 emplacements maximum.
  const bonusCapacite = 1 + cumulerEffets(e.equipements, donnees).capacite;
  const inv = (Array.isArray(brut.inventaire) ? brut.inventaire : [])
    .filter((o) => o && donnees.outils[o.outil])
    .slice(0, donnees.emplacementsInventaire)
    .map((o) => {
      const niveaux = donnees.outils[o.outil].niveaux;
      const niveau = Math.min(niveaux.length, Math.max(1, Math.floor(nombre(o.niveau, 1))));
      return { outil: o.outil, niveau, charge: Math.min(Math.round(niveaux[niveau - 1].capacite * bonusCapacite), Math.floor(nombre(o.charge, 0))) };
    });
  e.inventaire = inv.length ? inv : base.inventaire;
  e.emplacementActif = Math.min(e.inventaire.length - 1, Math.floor(nombre(brut.emplacementActif, 0)));
  return e;
}

/**
 * Durée d'absence à rattraper (secondes), plafonnée. `maintenant` et `enregistreLe` en ms.
 * Horloge qui recule → 0.
 */
export function dureeHorsLigne(enregistreLe, maintenant, donnees = EQUILIBRAGE) {
  if (!(enregistreLe > 0) || !(maintenant > enregistreLe)) return { secondes: 0, absence: 0, plafonne: false };
  const absence = (maintenant - enregistreLe) / 1000;
  const plafond = donnees.horsLigne.plafondHeures * 3600;
  return { secondes: Math.min(absence, plafond), absence, plafonne: absence > plafond };
}
