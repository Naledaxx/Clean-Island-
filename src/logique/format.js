// Formatage lisible des nombres (français). Aucune dépendance d'affichage.

const SUFFIXES = [
  { v: 1e18, s: 'Tn' },
  { v: 1e15, s: 'Bd' },
  { v: 1e12, s: 'Bn' },
  { v: 1e9, s: 'Md' },
  { v: 1e6, s: 'M' },
  { v: 1e3, s: 'K' },
];

function virgule(texte) {
  return texte.replace('.', ',');
}

/** 1234 → "1,23 K" ; 5 500 000 000 → "5,50 Md". */
export function formaterNombre(n) {
  if (!Number.isFinite(n)) return '∞';
  const signe = n < 0 ? '-' : '';
  const a = Math.abs(n);
  for (const { v, s } of SUFFIXES) {
    if (a >= v) {
      const dec = a / v >= 100 ? 1 : 2;
      // Arrondi vers le bas : on n'affiche jamais plus que ce qu'on a
      // (29 998 → « 29,99 K », pas « 30,00 K »).
      const facteur = 10 ** dec;
      const x = Math.floor((a / v) * facteur + 1e-9) / facteur;
      return `${signe}${virgule(x.toFixed(dec))} ${s}`;
    }
  }
  return signe + Math.floor(a).toString();
}

/** Nombre entier avec espaces fines : 5 500 000 000. */
export function formaterEntier(n) {
  return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** Pourcentage avec `decimales` décimales (10 par défaut), virgule française. */
export function formaterPourcentage(part, total, decimales = 10) {
  if (total <= 0) return virgule((100).toFixed(decimales)) + ' %';
  return virgule(((part / total) * 100).toFixed(decimales)) + ' %';
}

/** Nombre décimal court à la française : 6.034 → "6,03". */
export function formaterDecimal(x, decimales = 2) {
  if (!Number.isFinite(x)) return '∞';
  if (Math.abs(x) >= 1000) return formaterNombre(x);
  // Retire les zéros inutiles APRÈS la virgule seulement (600 reste 600, 2.50 → 2,5).
  const t = x.toFixed(decimales);
  return virgule(t.includes('.') ? t.replace(/\.?0+$/, '') : t);
}
