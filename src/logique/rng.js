// Générateur pseudo-aléatoire à graine (mulberry32).
// Son état est un entier 32 bits, sérialisable dans l'état du jeu.

export function creerRng(graine) {
  let s = graine >>> 0;
  return {
    /** Nombre dans [0, 1). */
    suivant() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** Entier dans [min, max] inclus. */
    entier(min, max) {
      return min + Math.floor(this.suivant() * (max - min + 1));
    },
    /** État courant, à ranger dans `etat.graine`. */
    etat() {
      return s;
    },
  };
}
