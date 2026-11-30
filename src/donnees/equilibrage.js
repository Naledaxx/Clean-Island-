// ============================================================================
// Plage Propre — FICHIER UNIQUE D'ÉQUILIBRAGE
// Toutes les valeurs de jeu (coûts, fourchettes, délais, cadences,
// multiplicateurs, stocks par île, distances, secrets) vivent ici et nulle part
// ailleurs. La logique et le rendu lisent ce fichier ; ils ne le modifient pas.
// ============================================================================

export const EQUILIBRAGE = Object.freeze({
  // Nombre total de déchets à ramasser dans tout le jeu.
  totalDechets: 5_500_000_000,

  // Graine par défaut d'une nouvelle partie (le générateur est déterministe).
  graineInitiale: 20260601,

  // --- Outils de ramassage manuel -----------------------------------------
  // Chaque niveau : fourchette min–max ramassée par action, recharge en
  // secondes, portée en mètres, prix fixe en capsules.
  outils: {
    mains: {
      nom: 'Mains nues',
      icone: '✋',
      niveaux: [
        { min: 1, max: 1, recharge: 0.5, portee: 2.6, prix: 0 },
      ],
    },
  },

  // --- Îles ----------------------------------------------------------------
  // Stocks finis par zone. (Les autres îles arrivent à l'étape 7 ; la somme de
  // tous les stocks devra alors valoir exactement `totalDechets`.)
  iles: {
    village: {
      nom: 'Plage du village',
      zones: {
        sable: { nom: 'Sable', stock: 30_000 },
        dune: { nom: 'Dunes', stock: 12_000 },
        rochers: { nom: 'Rochers', stock: 8_000 },
      },
    },
  },

  ileDepart: 'village',
});
