// Succès : conditions lues sur l'état (données `succes` d'equilibrage.js). Module pur.

import { EQUILIBRAGE } from '../donnees/equilibrage.js';
import { compteSecrets } from './secrets.js';

function restant(etat, ile) {
  return Object.values(etat.iles[ile]?.zones ?? {}).reduce((s, z) => s + z.restant, 0);
}

/** Avancement d'une condition : { valeur, objectif } (atteint quand valeur ≥ objectif). */
export function avancementSucces(etat, cond, donnees = EQUILIBRAGE) {
  switch (cond.type) {
    case 'total': return { valeur: etat.totalRamasse, objectif: cond.valeur };
    case 'gagne': return { valeur: etat.stats.capsulesGagnees, objectif: cond.valeur };
    case 'propre': return { valeur: restant(etat, cond.ile) === 0 && etat.iles[cond.ile]?.visitee ? 1 : 0, objectif: 1 };
    case 'secrets': return { valeur: compteSecrets(etat, donnees).trouvees, objectif: cond.valeur };
    case 'auto': return { valeur: Math.max(0, ...Object.values(etat.iles).map((i) => i.auto?.niveaux?.[cond.id] ?? 0)), objectif: cond.valeur };
    case 'valorisations': return { valeur: etat.valorisations.length, objectif: cond.valeur };
    case 'equipements': return { valeur: (etat.equipements ?? []).length, objectif: cond.valeur };
    case 'legendaire': return { valeur: etat.inventaire.some((o) => donnees.outils[o.outil]?.style === 'legendaire') ? 1 : 0, objectif: 1 };
    case 'stat': return { valeur: etat.stats[cond.stat] ?? 0, objectif: cond.valeur };
    case 'annees': return { valeur: donnees.gestion ? etat.temps / (donnees.gestion.dureeSaison * donnees.gestion.saisons.length) : 0, objectif: cond.valeur };
    case 'fin': return { valeur: etat.totalRamasse >= donnees.totalDechets ? 1 : 0, objectif: 1 };
    default: return { valeur: 0, objectif: 1 };
  }
}

/** Débloque les succès atteints (appelé après chaque action). */
export function majSucces(etat, donnees = EQUILIBRAGE) {
  etat.succes ??= {};
  for (const s of donnees.succes ?? []) {
    if (etat.succes[s.id] !== undefined) continue;
    const a = avancementSucces(etat, s.condition, donnees);
    if (a.valeur >= a.objectif) {
      etat.succes[s.id] = etat.temps;
      etat.dernierSucces = { id: s.id, temps: etat.temps };
    }
  }
}
