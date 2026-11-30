// ============================================================================
// Clean Island — FICHIER UNIQUE D'ÉQUILIBRAGE
// Toutes les valeurs de jeu (coûts, fourchettes, délais, cadences,
// multiplicateurs, stocks par île, distances, secrets) vivent ici et nulle part
// ailleurs. La logique et le rendu lisent ce fichier ; ils ne le modifient pas.
// ============================================================================

export const EQUILIBRAGE = Object.freeze({
  // Nombre total de déchets à ramasser dans tout le jeu.
  totalDechets: 5_500_000_000,

  // Graine par défaut d'une nouvelle partie (le générateur est déterministe).
  graineInitiale: 20260601,

  // --- Progression hors ligne ---------------------------------------------------
  // Le temps d'absence est rattrapé (automatisation de toutes les îles), plafonné.
  horsLigne: {
    plafondHeures: 8, // au-delà, l'association s'est arrêtée
    pas: 30, // secondes simulées par étape (précision du rattrapage)
  },

  // --- Inventaire -----------------------------------------------------------
  emplacementsInventaire: 5,

  // --- Outils de ramassage manuel -----------------------------------------
  // Chaque niveau : fourchette min–max ramassée par action, recharge en
  // secondes, portée en mètres, capacité (déchets que l'objet peut porter avant
  // d'aller les vendre au kiosque), prix fixe en capsules (prix du niveau 1 =
  // prix d'achat de l'outil ; niveaux suivants = prix de l'amélioration).
  // Règle : améliorer coûte peu pour un gain de plus en plus petit ; l'outil
  // suivant coûte très cher mais son niveau 1 bat le niveau max du précédent.
  // `passif` (optionnel) : bonus de quantité tant que l'objet est dans
  // l'inventaire (actif ou non). zone = 'sable' | 'dune' | 'rochers' | 'partout'.
  // Le bonus d'un niveau remplace celui du niveau précédent.
  // Commentaires « /s » : débit moyen (déchets par seconde, hors bonus).
  outils: {
    mains: {
      nom: 'Mains nues',
      icone: '✋',
      description: 'Tes deux mains. Gratuites et toujours là.',
      niveaux: [
        { min: 1, max: 1, recharge: 0.5, portee: 2.6, capacite: 15, prix: 0 },
      ],
    },
    pince: {
      nom: 'Pince à déchets',
      icone: '🥢',
      description: 'Une longue pince pour attraper sans se baisser.',
      niveaux: [
        { min: 2, max: 3, recharge: 0.6, portee: 3.0, capacite: 30, prix: 40 }, //     4,17 /s
        { min: 2, max: 4, recharge: 0.58, portee: 3.0, capacite: 35, prix: 12 }, //    5,17 /s (+1,01)
        { min: 3, max: 4, recharge: 0.58, portee: 3.1, capacite: 40, prix: 25 }, //    6,03 /s (+0,86)
        { min: 3, max: 4, recharge: 0.54, portee: 3.1, capacite: 44, prix: 45 }, //    6,48 /s (+0,45)
        { min: 3, max: 4, recharge: 0.51, portee: 3.2, capacite: 47, prix: 80 }, //    6,86 /s (+0,38)
      ],
    },
    gants: {
      nom: 'Gants renforcés',
      icone: '🧤',
      description: 'Pour fouiller les rochers sans se couper.',
      niveaux: [
        { min: 2, max: 3, recharge: 0.5, portee: 2.8, capacite: 25, prix: 300, passif: { zone: 'rochers', bonus: 0.10 } },
        { min: 2, max: 4, recharge: 0.5, portee: 2.8, capacite: 30, prix: 120, passif: { zone: 'rochers', bonus: 0.15 } },
        { min: 3, max: 4, recharge: 0.5, portee: 2.8, capacite: 34, prix: 260, passif: { zone: 'rochers', bonus: 0.20 } },
      ],
    },
    rateau: {
      nom: 'Râteau à sable',
      icone: '🧹',
      description: 'Ratisse le sable et regroupe les petits déchets.',
      niveaux: [
        { min: 6, max: 9, recharge: 0.7, portee: 3.4, capacite: 80, prix: 1_200, passif: { zone: 'sable', bonus: 0.10 } }, //  10,71 /s
        { min: 7, max: 10, recharge: 0.7, portee: 3.4, capacite: 95, prix: 250, passif: { zone: 'sable', bonus: 0.10 } }, //  12,14 /s (+1,43)
        { min: 8, max: 10, recharge: 0.68, portee: 3.5, capacite: 108, prix: 450, passif: { zone: 'sable', bonus: 0.12 } }, // 13,24 /s (+1,10)
        { min: 8, max: 11, recharge: 0.68, portee: 3.5, capacite: 118, prix: 700, passif: { zone: 'sable', bonus: 0.12 } }, // 13,97 /s (+0,74)
        { min: 8, max: 11, recharge: 0.66, portee: 3.6, capacite: 125, prix: 1_000, passif: { zone: 'sable', bonus: 0.15 } }, // 14,39 /s (+0,42)
      ],
    },
    sac: {
      nom: 'Grand sac de collecte',
      icone: '👜',
      description: 'Un grand sac solide : il peut contenir beaucoup de déchets avant d\'aller vendre.',
      niveaux: [
        { min: 2, max: 4, recharge: 0.45, portee: 2.8, capacite: 250, prix: 2_000, passif: { zone: 'partout', bonus: 0.05 } },
        { min: 3, max: 4, recharge: 0.45, portee: 2.8, capacite: 320, prix: 900, passif: { zone: 'partout', bonus: 0.08 } },
        { min: 3, max: 5, recharge: 0.45, portee: 2.8, capacite: 380, prix: 2_200, passif: { zone: 'partout', bonus: 0.10 } },
      ],
    },
    filet: {
      nom: 'Filet de ramassage',
      icone: '🥅',
      description: 'Un filet à large maille qui ramasse tout un coin de plage.',
      niveaux: [
        { min: 18, max: 24, recharge: 0.8, portee: 4.0, capacite: 300, prix: 9_000 }, //  26,25 /s
        { min: 20, max: 26, recharge: 0.8, portee: 4.0, capacite: 340, prix: 1_800 }, //  28,75 /s (+2,50)
        { min: 21, max: 28, recharge: 0.8, portee: 4.2, capacite: 370, prix: 3_000 }, //  30,63 /s (+1,88)
        { min: 22, max: 29, recharge: 0.8, portee: 4.2, capacite: 390, prix: 4_500 }, //  31,88 /s (+1,25)
      ],
    },
    tamis: {
      nom: 'Tamis des pêcheurs',
      icone: '🪣',
      description: 'Un grand tamis : le sable passe, les déchets restent. Vendu sur l\'Île aux Mouettes.',
      niveaux: [
        { min: 32, max: 42, recharge: 0.75, portee: 4.4, capacite: 600, prix: 60_000, passif: { zone: 'plage', bonus: 0.10 } }, // 49,33 /s
        { min: 36, max: 46, recharge: 0.75, portee: 4.4, capacite: 680, prix: 12_000, passif: { zone: 'plage', bonus: 0.10 } }, // 54,67 /s (+5,33)
        { min: 39, max: 49, recharge: 0.75, portee: 4.6, capacite: 740, prix: 20_000, passif: { zone: 'plage', bonus: 0.12 } }, // 58,67 /s (+4,00)
        { min: 41, max: 51, recharge: 0.75, portee: 4.6, capacite: 780, prix: 32_000, passif: { zone: 'plage', bonus: 0.15 } }, // 61,33 /s (+2,67)
      ],
    },
  },

  // --- Valorisation -----------------------------------------------------------
  // Paliers achetés dans l'ordre. Gain par déchet = 1 × produit des
  // multiplicateurs achetés. `ile` : île dont le shop vend le palier.
  valorisations: [
    { id: 'tri_simple', nom: 'Tri simple', icone: '🗑️', multiplicateur: 1.5, prix: 150, ile: 'village',
      description: 'Des poubelles de tri : plastique d\'un côté, le reste de l\'autre.' },
    { id: 'tri_matiere', nom: 'Tri par matière', icone: '♻️', multiplicateur: 2, prix: 2_500, ile: 'village',
      description: 'Verre, métal, plastiques, filets : chaque matière se revend mieux.' },
    { id: 'centre_recyclage', nom: 'Centre de recyclage', icone: '🏭', multiplicateur: 3, prix: 40_000, ile: 'village',
      description: 'L\'association ouvre son petit centre de recyclage au village.' },
    { id: 'contrat_usine', nom: 'Contrat avec une usine', icone: '📜', multiplicateur: 5, prix: 750_000, ile: 'mouettes',
      description: 'Une usine rachète toute la matière triée à bon prix.' },
    { id: 'label_ecologique', nom: 'Label écologique', icone: '🌿', multiplicateur: 10, prix: 25_000_000, ile: 'oceanique',
      description: 'Le label reconnu dans tout l\'archipel : tes matières valent de l\'or.' },
  ],

  // --- Automatisation ------------------------------------------------------------
  // Chaque article est une suite de paliers à prix fixes (niveau n = n-ième achat).
  // Ce qui est ramassé va dans la RÉSERVE de l'île (bacs de tri), à vendre au
  // kiosque comme les déchets portés par les objets. Réserve pleine = arrêt.
  automatisation: {
    benevoles: {
      nom: 'Bénévoles', categorie: 'benevoles', modele: 'benevole',
      description: 'Des jeunes du village rejoignent l\'association et ramassent avec toi.',
      unite: 'bénévole',
      cadence: 0.3, // déchets par seconde et par bénévole au travail
      fatigue: { travail: 60, repos: 40 }, // secondes de travail, puis de repos (sans local)
      niveaux: [{ prix: 120 }, { prix: 200 }, { prix: 320 }, { prix: 480 }, { prix: 700 },
        { prix: 1_000 }, { prix: 1_400 }, { prix: 1_900 }, { prix: 2_600 }, { prix: 3_500 }],
    },
    local_repos: {
      nom: 'Local de repos', categorie: 'benevoles', modele: 'local_repos',
      description: 'Une cabane à l\'ombre avec de l\'eau fraîche : les bénévoles récupèrent plus vite.',
      requiert: { benevoles: 1 },
      niveaux: [{ prix: 400, repos: 24 }, { prix: 1_500, repos: 14 }, { prix: 5_000, repos: 7 }],
    },
    reserve: {
      nom: 'Bacs de tri', categorie: 'reserve', modele: 'poubelle_tri',
      description: 'La réserve de l\'île : ce que ramassent bénévoles et machines y attend la vente.',
      capaciteDeBase: 150, // sans bacs de tri
      niveaux: [{ prix: 250, capacite: 600 }, { prix: 1_200, capacite: 2_000 }, { prix: 5_000, capacite: 6_000 },
        { prix: 15_000, capacite: 15_000 }],
    },
    aspirateur: {
      nom: 'Aspirateur à plage', categorie: 'machines', modele: 'aspirateur_plage',
      description: 'Il aspire bouchons et petits plastiques sans abîmer le sable.',
      unite: 'aspirateur',
      requiert: { benevoles: 3 },
      cadence: 2.2, // déchets par seconde et par machine
      entretien: 0.35, // capsules par seconde et par machine (carburant)
      niveaux: [{ prix: 5_000 }, { prix: 8_000 }, { prix: 12_000 }, { prix: 17_000 }],
    },
    cribleuse: {
      nom: 'Cribleuse', categorie: 'machines', modele: 'cribleuse',
      description: 'Elle tamise toute la plage et sépare les déchets du sable.',
      unite: 'cribleuse',
      requiert: { benevoles: 6, aspirateur: 2 },
      cadence: 7,
      entretien: 1.2,
      niveaux: [{ prix: 30_000 }, { prix: 48_000 }, { prix: 70_000 }],
    },
  },
  // Chaque bénévole donne ce bonus de cadence aux catégories suivantes (machines…).
  bonusBenevole: 0.03,

  // --- Shops : ce que vend chaque île ------------------------------------------
  boutiques: {
    village: {
      nom: 'Kiosque de la plage',
      outils: ['pince', 'gants', 'rateau', 'sac', 'filet'],
      automatisation: [], // île 1 = tutoriel manuel : automatisation bloquée (disponible dès l'île 2)
    },
    mouettes: {
      nom: 'Cabane des pêcheurs',
      outils: ['tamis'],
      automatisation: ['benevoles', 'local_repos', 'reserve', 'aspirateur', 'cribleuse'],
    },
  },

  // --- Voyage entre les îles -----------------------------------------------------
  // Le radar révèle une île quand l'île `acces.depuis` est nettoyée à `acces.seuil`
  // (1 = 100 %). Le bateau s'achète une fois (prix fixe) ; trajet en secondes, plus
  // court une fois l'île d'arrivée déjà visitée (voyage rapide).
  voyage: {
    prixBateau: 100_000,
    trajets: [
      { entre: ['village', 'mouettes'], duree: 30, dureeRapide: 6 },
    ],
  },

  // --- Îles ----------------------------------------------------------------
  // Stocks finis par zone. Plan à 3 îles : île 1 = 200 000 (tutoriel manuel),
  // île 2 = 1 000 000 (automatisation), île 3 = le reste (5 498 800 000).
  // La somme de tous les stocks devra valoir exactement `totalDechets`.
  iles: {
    village: {
      nom: 'Plage du village',
      // Efficacité de l'automatisation sur cette île (1 = normale).
      efficacite: { benevoles: 1, machines: 1 },
      zones: {
        sable: { nom: 'Sable', stock: 120_000 },
        dune: { nom: 'Dunes', stock: 48_000 },
        rochers: { nom: 'Rochers', stock: 32_000 },
      },
    },
    mouettes: {
      nom: 'Île aux Mouettes',
      efficacite: { benevoles: 1, machines: 1 },
      acces: { depuis: 'village', seuil: 1 }, // radar : île 1 propre à 100 %
      zones: {
        plage: { nom: 'Plage', stock: 450_000 },
        galets: { nom: 'Galets', stock: 330_000 },
        marais: { nom: 'Marais', stock: 220_000 },
      },
    },
  },

  ileDepart: 'village',
});
