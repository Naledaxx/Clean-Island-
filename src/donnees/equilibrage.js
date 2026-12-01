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
  // suivant de la ligne principale (mains → pince → râteau → filet → crible →
  // tamis → aspirateur dorsal) coûte très cher mais son niveau 1 bat le niveau
  // max du précédent.
  // `style` : à prix proche, les outils d'un même palier ont des avantages différents :
  //   'volume'      beaucoup par action, recharge lente
  //   'rapide'      peu par action, recharge très courte (il faut cliquer souvent)
  //   'porteur'     débit un peu plus faible, mais énorme capacité (moins de ventes)
  //   'specialiste' bonus passif fort sur une zone
  //   'equilibre'   un peu de tout
  //   'legendaire'  objet des îles secrètes : meilleur que tout à son époque, très cher
  // `passif` (optionnel) : bonus de quantité tant que l'objet est dans
  // l'inventaire (actif ou non). zone = identifiant de zone ou 'partout'.
  // Le bonus d'un niveau remplace celui du niveau précédent.
  // Commentaires « /s » : débit moyen (déchets par seconde, hors bonus).
  outils: {
    mains: {
      nom: 'Mains nues',
      style: 'equilibre',
      description: 'Tes deux mains. Gratuites et toujours là.',
      niveaux: [
        { min: 1, max: 1, recharge: 0.5, portee: 2.6, capacite: 15, prix: 0 },
      ],
    },
    pince: {
      nom: 'Pince à déchets',
      style: 'equilibre',
      description: 'Une longue pince pour attraper sans se baisser.',
      niveaux: [
        { min: 2, max: 3, recharge: 0.6, portee: 3.0, capacite: 30, prix: 40 }, // 4,17 /s
        { min: 2, max: 4, recharge: 0.58, portee: 3.0, capacite: 35, prix: 12 }, // 5,17 /s
        { min: 3, max: 4, recharge: 0.58, portee: 3.1, capacite: 40, prix: 25 }, // 6,03 /s
        { min: 3, max: 4, recharge: 0.54, portee: 3.1, capacite: 44, prix: 45 }, // 6,48 /s
        { min: 3, max: 4, recharge: 0.51, portee: 3.2, capacite: 47, prix: 80 }, // 6,86 /s
      ],
    },
    // ---- Île 1, palier des ~350 capsules : trois façons de ramasser
    pelle: {
      nom: 'Pelle de plage',
      style: 'volume',
      description: 'Une grosse pelletée : beaucoup de déchets d\'un coup, mais il faut reprendre son souffle.',
      niveaux: [
        { min: 7, max: 10, recharge: 0.9, portee: 3.0, capacite: 60, prix: 350 }, // 9,44 /s
        { min: 8, max: 11, recharge: 0.9, portee: 3.0, capacite: 68, prix: 100 }, // 10,56 /s
        { min: 8, max: 12, recharge: 0.88, portee: 3.1, capacite: 74, prix: 180 }, // 11,36 /s
        { min: 9, max: 12, recharge: 0.87, portee: 3.1, capacite: 78, prix: 280 }, // 12,07 /s
      ],
    },
    pique: {
      nom: 'Pique-déchets',
      style: 'rapide',
      description: 'Un bâton pointu : un ou deux déchets à la fois, mais à toute vitesse.',
      niveaux: [
        { min: 2, max: 3, recharge: 0.25, portee: 3.2, capacite: 45, prix: 380 }, // 10,00 /s
        { min: 2, max: 3, recharge: 0.23, portee: 3.2, capacite: 50, prix: 100 }, // 10,87 /s
        { min: 2, max: 4, recharge: 0.26, portee: 3.3, capacite: 55, prix: 180 }, // 11,54 /s
        { min: 2, max: 4, recharge: 0.25, portee: 3.3, capacite: 58, prix: 280 }, // 12,00 /s
      ],
    },
    seau: {
      nom: 'Seau de plage',
      style: 'porteur',
      description: 'Un grand seau : on ramasse moins vite, mais on le remplit longtemps avant d\'aller vendre.',
      niveaux: [
        { min: 4, max: 5, recharge: 0.6, portee: 2.8, capacite: 180, prix: 300 }, // 7,50 /s
        { min: 4, max: 6, recharge: 0.6, portee: 2.8, capacite: 220, prix: 100 }, // 8,33 /s
        { min: 5, max: 6, recharge: 0.6, portee: 2.8, capacite: 250, prix: 180 }, // 9,17 /s
        { min: 5, max: 7, recharge: 0.62, portee: 2.8, capacite: 280, prix: 280 }, // 9,68 /s
      ],
    },
    gants: {
      nom: 'Gants renforcés',
      style: 'specialiste',
      description: 'Pour fouiller les rochers sans se couper.',
      niveaux: [
        { min: 2, max: 3, recharge: 0.5, portee: 2.8, capacite: 25, prix: 300, passif: { zone: 'rochers', bonus: 0.1 } }, // 5,00 /s
        { min: 2, max: 4, recharge: 0.5, portee: 2.8, capacite: 30, prix: 120, passif: { zone: 'rochers', bonus: 0.15 } }, // 6,00 /s
        { min: 3, max: 4, recharge: 0.5, portee: 2.8, capacite: 34, prix: 260, passif: { zone: 'rochers', bonus: 0.2 } }, // 7,00 /s
      ],
    },
    // ---- Île 1, palier des ~1 500 capsules
    rateau: {
      nom: 'Râteau à sable',
      style: 'volume',
      description: 'Ratisse le sable et regroupe les petits déchets.',
      niveaux: [
        { min: 9, max: 13, recharge: 0.7, portee: 3.4, capacite: 80, prix: 1_200, passif: { zone: 'sable', bonus: 0.1 } }, // 15,71 /s
        { min: 10, max: 15, recharge: 0.7, portee: 3.4, capacite: 95, prix: 250, passif: { zone: 'sable', bonus: 0.1 } }, // 17,86 /s
        { min: 11, max: 16, recharge: 0.68, portee: 3.5, capacite: 108, prix: 450, passif: { zone: 'sable', bonus: 0.12 } }, // 19,85 /s
        { min: 12, max: 16, recharge: 0.66, portee: 3.5, capacite: 118, prix: 700, passif: { zone: 'sable', bonus: 0.12 } }, // 21,21 /s
        { min: 12, max: 17, recharge: 0.65, portee: 3.6, capacite: 125, prix: 1_000, passif: { zone: 'sable', bonus: 0.15 } }, // 22,31 /s
      ],
    },
    telescopique: {
      nom: 'Pince télescopique',
      style: 'rapide',
      description: 'Une pince qui s\'allonge : rapide et elle attrape de loin.',
      niveaux: [
        { min: 4, max: 6, recharge: 0.32, portee: 4.2, capacite: 100, prix: 1_600 }, // 15,62 /s
        { min: 4, max: 6, recharge: 0.29, portee: 4.2, capacite: 110, prix: 400 }, // 17,24 /s
        { min: 4, max: 7, recharge: 0.3, portee: 4.4, capacite: 118, prix: 700 }, // 18,33 /s
        { min: 5, max: 7, recharge: 0.31, portee: 4.4, capacite: 125, prix: 1_000 }, // 19,35 /s
      ],
    },
    sac: {
      nom: 'Grand sac de collecte',
      style: 'porteur',
      description: 'Un grand sac solide : il contient beaucoup de déchets avant d\'aller vendre.',
      niveaux: [
        { min: 8, max: 11, recharge: 0.65, portee: 2.8, capacite: 400, prix: 1_500 }, // 14,62 /s
        { min: 9, max: 12, recharge: 0.65, portee: 2.8, capacite: 480, prix: 400 }, // 16,15 /s
        { min: 9, max: 13, recharge: 0.64, portee: 2.8, capacite: 550, prix: 700 }, // 17,19 /s
        { min: 10, max: 13, recharge: 0.64, portee: 2.8, capacite: 600, prix: 1_000 }, // 17,97 /s
      ],
    },
    // ---- Île 1, palier des ~10 000 capsules
    filet: {
      nom: 'Filet de ramassage',
      style: 'volume',
      description: 'Un filet à large maille qui ramasse tout un coin de plage.',
      niveaux: [
        { min: 30, max: 40, recharge: 0.8, portee: 4.0, capacite: 500, prix: 9_000 }, // 43,75 /s
        { min: 34, max: 44, recharge: 0.8, portee: 4.0, capacite: 560, prix: 1_800 }, // 48,75 /s
        { min: 37, max: 47, recharge: 0.8, portee: 4.2, capacite: 610, prix: 3_000 }, // 52,50 /s
        { min: 39, max: 50, recharge: 0.8, portee: 4.2, capacite: 650, prix: 4_500 }, // 55,62 /s
      ],
    },
    pince_double: {
      nom: 'Pince double',
      style: 'rapide',
      description: 'Deux pinces en une : on enchaîne les prises sans s\'arrêter.',
      niveaux: [
        { min: 12, max: 16, recharge: 0.33, portee: 3.4, capacite: 350, prix: 9_500 }, // 42,42 /s
        { min: 13, max: 17, recharge: 0.32, portee: 3.4, capacite: 390, prix: 1_800 }, // 46,88 /s
        { min: 14, max: 18, recharge: 0.32, portee: 3.5, capacite: 420, prix: 3_000 }, // 50,00 /s
        { min: 14, max: 19, recharge: 0.32, portee: 3.5, capacite: 450, prix: 4_500 }, // 51,56 /s
      ],
    },
    brouette: {
      nom: 'Brouette',
      style: 'porteur',
      description: 'Un peu plus lente, mais elle en porte énormément avant d\'aller vendre.',
      niveaux: [
        { min: 20, max: 28, recharge: 0.6, portee: 3.0, capacite: 1_800, prix: 10_000 }, // 40,00 /s
        { min: 22, max: 30, recharge: 0.6, portee: 3.0, capacite: 2_200, prix: 2_000 }, // 43,33 /s
        { min: 23, max: 32, recharge: 0.6, portee: 3.0, capacite: 2_600, prix: 3_500 }, // 45,83 /s
        { min: 24, max: 33, recharge: 0.6, portee: 3.0, capacite: 3_000, prix: 5_000 }, // 47,50 /s
      ],
    },
    // ---- Île 1, palier des ~70 000 capsules
    crible: {
      nom: 'Crible à main',
      style: 'volume',
      description: 'Un grand cadre grillagé qu\'on secoue : le sable tombe, les déchets restent.',
      niveaux: [
        { min: 50, max: 64, recharge: 0.9, portee: 4.2, capacite: 750, prix: 70_000 }, // 63,33 /s
        { min: 52, max: 68, recharge: 0.9, portee: 4.2, capacite: 820, prix: 15_000 }, // 66,67 /s
        { min: 55, max: 70, recharge: 0.9, portee: 4.3, capacite: 880, prix: 25_000 }, // 69,44 /s
        { min: 56, max: 72, recharge: 0.9, portee: 4.3, capacite: 920, prix: 40_000 }, // 71,11 /s
      ],
    },
    pince_pro: {
      nom: 'Pince de compétition',
      style: 'rapide',
      description: 'La pince des champions de nettoyage : légère, précise, ultra rapide.',
      niveaux: [
        { min: 20, max: 26, recharge: 0.36, portee: 3.6, capacite: 900, prix: 75_000 }, // 63,89 /s
        { min: 21, max: 27, recharge: 0.35, portee: 3.6, capacite: 960, prix: 15_000 }, // 68,57 /s
        { min: 22, max: 28, recharge: 0.35, portee: 3.7, capacite: 1_000, prix: 25_000 }, // 71,43 /s
        { min: 22, max: 29, recharge: 0.35, portee: 3.7, capacite: 1_050, prix: 40_000 }, // 72,86 /s
      ],
    },
    chariot: {
      nom: 'Chariot de plage',
      style: 'porteur',
      description: 'Un chariot à grosses roues : il avale des milliers de déchets avant la vente.',
      niveaux: [
        { min: 30, max: 40, recharge: 0.6, portee: 3.2, capacite: 5_000, prix: 65_000 }, // 58,33 /s
        { min: 32, max: 42, recharge: 0.6, portee: 3.2, capacite: 5_800, prix: 15_000 }, // 61,67 /s
        { min: 33, max: 44, recharge: 0.6, portee: 3.2, capacite: 6_500, prix: 25_000 }, // 64,17 /s
      ],
    },
    // ---- Île aux Mouettes (palier des ~150 000 capsules)
    tamis: {
      nom: 'Tamis des pêcheurs',
      style: 'volume',
      description: 'Un grand tamis : le sable passe, les déchets restent.',
      niveaux: [
        { min: 52, max: 66, recharge: 0.75, portee: 4.4, capacite: 900, prix: 150_000, passif: { zone: 'plage', bonus: 0.1 } }, // 78,67 /s
        { min: 58, max: 72, recharge: 0.75, portee: 4.4, capacite: 1_000, prix: 12_000, passif: { zone: 'plage', bonus: 0.1 } }, // 86,67 /s
        { min: 62, max: 76, recharge: 0.75, portee: 4.6, capacite: 1_080, prix: 20_000, passif: { zone: 'plage', bonus: 0.12 } }, // 92,00 /s
        { min: 64, max: 80, recharge: 0.75, portee: 4.6, capacite: 1_150, prix: 32_000, passif: { zone: 'plage', bonus: 0.15 } }, // 96,00 /s
      ],
    },
    crochet: {
      nom: 'Crochet à galets',
      style: 'rapide',
      description: 'Vif comme une mouette : il pique entre les galets à toute vitesse.',
      niveaux: [
        { min: 26, max: 34, recharge: 0.36, portee: 3.6, capacite: 1_000, prix: 140_000, passif: { zone: 'galets', bonus: 0.15 } }, // 83,33 /s
        { min: 27, max: 36, recharge: 0.35, portee: 3.6, capacite: 1_080, prix: 12_000, passif: { zone: 'galets', bonus: 0.15 } }, // 90,00 /s
        { min: 28, max: 37, recharge: 0.34, portee: 3.7, capacite: 1_150, prix: 20_000, passif: { zone: 'galets', bonus: 0.18 } }, // 95,59 /s
        { min: 29, max: 38, recharge: 0.34, portee: 3.7, capacite: 1_200, prix: 32_000, passif: { zone: 'galets', bonus: 0.2 } }, // 98,53 /s
      ],
    },
    hotte: {
      nom: 'Hotte de pêcheur',
      style: 'porteur',
      description: 'Une grande hotte en osier portée sur le dos : de quoi tenir très longtemps sans vendre.',
      niveaux: [
        { min: 40, max: 52, recharge: 0.65, portee: 3.2, capacite: 12_000, prix: 160_000 }, // 70,77 /s
        { min: 42, max: 55, recharge: 0.65, portee: 3.2, capacite: 14_000, prix: 12_000 }, // 74,62 /s
        { min: 44, max: 57, recharge: 0.65, portee: 3.2, capacite: 16_000, prix: 20_000 }, // 77,69 /s
        { min: 45, max: 59, recharge: 0.65, portee: 3.2, capacite: 18_000, prix: 32_000 }, // 80,00 /s
      ],
    },
    epuisette: {
      nom: 'Épuisette des marais',
      style: 'specialiste',
      description: 'Une épuisette à long manche pour repêcher ce qui flotte dans le marais.',
      niveaux: [
        { min: 40, max: 52, recharge: 0.6, portee: 4.6, capacite: 1_200, prix: 120_000, passif: { zone: 'marais', bonus: 0.25 } }, // 76,67 /s
        { min: 42, max: 56, recharge: 0.6, portee: 4.6, capacite: 1_300, prix: 12_000, passif: { zone: 'marais', bonus: 0.3 } }, // 81,67 /s
        { min: 44, max: 58, recharge: 0.6, portee: 4.8, capacite: 1_400, prix: 20_000, passif: { zone: 'marais', bonus: 0.35 } }, // 85,00 /s
      ],
    },
    // ---- Îles secrètes : objets légendaires (meilleurs, mais très chers)
    filet_tortues: {
      nom: 'Filet des tortues',
      style: 'legendaire',
      description: 'Tissé par l\'ermite de l\'îlot avec des fibres d\'algues : léger, immense, increvable.',
      niveaux: [
        { min: 100, max: 130, recharge: 0.7, portee: 5.0, capacite: 3_000, prix: 2_500_000, passif: { zone: 'partout', bonus: 0.10 } }, // 164,29 /s
        { min: 110, max: 140, recharge: 0.7, portee: 5.0, capacite: 3_400, prix: 600_000, passif: { zone: 'partout', bonus: 0.12 } }, // 178,57 /s
        { min: 116, max: 146, recharge: 0.7, portee: 5.2, capacite: 3_700, prix: 1_000_000, passif: { zone: 'partout', bonus: 0.15 } }, // 187,14 /s
      ],
    },
    trident_corail: {
      nom: 'Trident de corail',
      style: 'legendaire',
      description: 'Un trident rose taillé dans du corail mort : il pique les déchets plus vite que l\'éclair.',
      niveaux: [
        { min: 70, max: 90, recharge: 0.3, portee: 5.5, capacite: 6_000, prix: 60_000_000, passif: { zone: 'partout', bonus: 0.12 } }, // 266,67 /s
        { min: 75, max: 95, recharge: 0.29, portee: 5.5, capacite: 6_800, prix: 15_000_000, passif: { zone: 'partout', bonus: 0.15 } }, // 293,10 /s
        { min: 78, max: 100, recharge: 0.29, portee: 5.8, capacite: 7_500, prix: 25_000_000, passif: { zone: 'partout', bonus: 0.18 } }, // 306,90 /s
      ],
    },
    gant_gardien: {
      nom: 'Gant du gardien',
      style: 'legendaire',
      description: 'Le gant de fer du vieux gardien du phare : chaque geste ramasse tout un coin de plage.',
      niveaux: [
        { min: 300, max: 380, recharge: 0.6, portee: 6.0, capacite: 20_000, prix: 5_000_000_000, passif: { zone: 'partout', bonus: 0.15 } }, // 566,67 /s
        { min: 330, max: 410, recharge: 0.6, portee: 6.0, capacite: 24_000, prix: 1_500_000_000, passif: { zone: 'partout', bonus: 0.18 } }, // 616,67 /s
        { min: 350, max: 440, recharge: 0.6, portee: 6.3, capacite: 28_000, prix: 2_500_000_000, passif: { zone: 'partout', bonus: 0.20 } }, // 658,33 /s
      ],
    },
    aspirateur_dos: {
      nom: 'Aspirateur dorsal',
      style: 'volume',
      description: 'Un aspirateur à dos sur batterie : il avale tout ce qui traîne. Vendu sur la Grande Île.',
      niveaux: [
        { min: 100, max: 130, recharge: 0.7, portee: 5.0, capacite: 2_200, prix: 900_000, passif: { zone: 'partout', bonus: 0.05 } }, // 164,29 /s
        { min: 110, max: 140, recharge: 0.7, portee: 5.0, capacite: 2_400, prix: 150_000, passif: { zone: 'partout', bonus: 0.06 } }, // 178,57 /s
        { min: 118, max: 146, recharge: 0.7, portee: 5.2, capacite: 2_550, prix: 260_000, passif: { zone: 'partout', bonus: 0.07 } }, // 188,57 /s
        { min: 122, max: 152, recharge: 0.7, portee: 5.2, capacite: 2_650, prix: 420_000, passif: { zone: 'partout', bonus: 0.08 } }, // 195,71 /s
      ],
    },
    bottes: {
      nom: 'Bottes de mangrove',
      style: 'specialiste',
      description: 'De hautes bottes étanches pour fouiller la mangrove sans s\'enliser.',
      niveaux: [
        { min: 20, max: 30, recharge: 0.6, portee: 3.6, capacite: 400, prix: 250_000, passif: { zone: 'mangrove', bonus: 0.25 } },
        { min: 24, max: 34, recharge: 0.6, portee: 3.6, capacite: 450, prix: 120_000, passif: { zone: 'mangrove', bonus: 0.30 } },
        { min: 26, max: 38, recharge: 0.6, portee: 3.8, capacite: 500, prix: 200_000, passif: { zone: 'mangrove', bonus: 0.35 } },
      ],
    },
    baudrier: {
      nom: 'Baudrier d\'escalade',
      style: 'specialiste',
      description: 'Corde et baudrier : les déchets coincés dans les falaises ne t\'échappent plus.',
      niveaux: [
        { min: 20, max: 30, recharge: 0.6, portee: 3.6, capacite: 400, prix: 250_000, passif: { zone: 'falaises', bonus: 0.25 } },
        { min: 24, max: 34, recharge: 0.6, portee: 3.6, capacite: 450, prix: 120_000, passif: { zone: 'falaises', bonus: 0.30 } },
        { min: 26, max: 38, recharge: 0.6, portee: 3.8, capacite: 500, prix: 200_000, passif: { zone: 'falaises', bonus: 0.35 } },
      ],
    },
  },

  // --- Valorisation -----------------------------------------------------------
  // Paliers achetés dans l'ordre de leur île. Gain par déchet = 1 × produit des
  // multiplicateurs achetés. `ile` : île dont le shop vend le palier.
  valorisations: [
    { id: 'tri_simple', nom: 'Tri simple', icone: '🗑️', multiplicateur: 1.5, prix: 150, ile: 'village',
      description: 'Des poubelles de tri : plastique d\'un côté, le reste de l\'autre.' },
    { id: 'consigne', nom: 'Consigne des canettes', icone: '🥫', multiplicateur: 1.2, prix: 800, ile: 'village',
      description: 'L\'épicerie du village reprend les canettes et les bouteilles consignées.' },
    { id: 'tri_matiere', nom: 'Tri par matière', icone: '♻️', multiplicateur: 1.6, prix: 2_500, ile: 'village',
      description: 'Verre, métal, plastiques, filets : chaque matière se revend mieux.' },
    { id: 'atelier_upcycling', nom: 'Atelier de récup\'', icone: '🧵', multiplicateur: 1.25, prix: 12_000, ile: 'village',
      description: 'Des bénévoles transforment les filets et les bouchons en sacs et en porte-clés.' },
    { id: 'centre_recyclage', nom: 'Centre de recyclage', icone: '🏭', multiplicateur: 2.5, prix: 40_000, ile: 'village',
      description: 'L\'association ouvre son petit centre de recyclage au village.' },
    { id: 'marche_artisans', nom: 'Marché des artisans', icone: '🧺', multiplicateur: 1.2, prix: 150_000, ile: 'village',
      description: 'Chaque dimanche, les objets recyclés se vendent sur la place du village.' },
    { id: 'reparation_filets', nom: 'Réparation des filets', icone: '🪢', multiplicateur: 1.25, prix: 300_000, ile: 'mouettes',
      description: 'Les vieux filets de pêche sont réparés et revendus aux pêcheurs de l\'île.' },
    { id: 'contrat_usine', nom: 'Contrat avec une usine', icone: '📜', multiplicateur: 2.5, prix: 1_500_000, ile: 'mouettes',
      description: 'Une usine rachète toute la matière triée à bon prix.' },
    { id: 'cooperative', nom: 'Coopérative des Mouettes', icone: '🤝', multiplicateur: 1.35, prix: 4_000_000, ile: 'mouettes',
      description: 'Pêcheurs et association s\'unissent : la matière part directement chez les fabricants.' },
    { id: 'label_ecologique', nom: 'Label écologique', icone: '🌿', multiplicateur: 10, prix: 200_000_000, ile: 'grande',
      description: 'Le label reconnu dans tout l\'archipel : tes matières valent de l\'or.' },
  ],

  // --- Équipement et association ------------------------------------------------
  // Achats uniques à prix fixe, vendus par le kiosque de leur île (`ile`), qui ne
  // prennent pas de place dans l'inventaire. `categorie` : 'equipement' (le joueur)
  // ou 'association'. `requiert` : autre article à posséder avant. Effets (cumulés) :
  //   capacite  : +x (fraction) de capacité pour tous les objets
  //   recharge  : -x (fraction) sur la recharge de tous les objets (multiplicatif)
  //   portee    : +x mètres de portée
  //   vitesse   : +x (fraction) de vitesse de marche
  //   quantite  : { zone | 'partout': +x } déchets en plus par action
  //   double    : +x de chance qu'une action ramasse le double
  //   cadence   : { categorie | 'toutes': +x } cadence de l'automatisation (toutes les îles)
  //   entretien : -x (fraction) sur le carburant des machines (multiplicatif)
  equipements: {
    // ---- Île 1 : équipement du joueur
    casquette: { nom: 'Casquette', categorie: 'equipement', ile: 'village', prix: 400,
      description: 'À l\'ombre, on ramasse sans s\'arrêter.', effet: { recharge: 0.05 } },
    sac_a_dos: { nom: 'Sac à dos', categorie: 'equipement', ile: 'village', prix: 950,
      description: 'Une poche en plus pour chaque objet : tout le monde porte plus.', effet: { capacite: 0.2 } },
    baskets: { nom: 'Baskets de course', categorie: 'equipement', ile: 'village', prix: 2_500,
      description: 'Légères et souples : tu traverses la plage en un rien de temps.', effet: { vitesse: 0.15 } },
    gourde: { nom: 'Gourde isotherme', categorie: 'equipement', ile: 'village', prix: 6_500,
      description: 'De l\'eau fraîche toute la journée : moins de pauses.', effet: { recharge: 0.05 } },
    lunettes: { nom: 'Lunettes de soleil', categorie: 'equipement', ile: 'village', prix: 15_000,
      description: 'Plus d\'éblouissement : tu repères les déchets de plus loin.', effet: { portee: 0.4 } },
    sac_rando: { nom: 'Sac de randonnée', categorie: 'equipement', ile: 'village', prix: 35_000, requiert: 'sac_a_dos',
      description: 'Un grand sac à armature : encore plus de place pour tous tes objets.', effet: { capacite: 0.3 } },
    velo: { nom: 'Vélo de plage', categorie: 'equipement', ile: 'village', prix: 80_000, requiert: 'baskets',
      description: 'Gros pneus pour rouler sur le sable.', effet: { vitesse: 0.25 } },
    montre: { nom: 'Montre de sport', categorie: 'equipement', ile: 'village', prix: 200_000,
      description: 'Elle compte tes gestes et t\'aide à garder le rythme.', effet: { recharge: 0.07 } },
    // ---- Île 1 : association
    panneau_asso: { nom: 'Panneau de l\'association', categorie: 'association', ile: 'village', prix: 800,
      description: 'Un panneau à l\'entrée de la plage : les promeneurs laissent moins traîner leurs déchets… et t\'aident.',
      effet: { quantite: { partout: 0.05 } } },
    tshirts: { nom: 'T-shirts de l\'association', categorie: 'association', ile: 'village', prix: 5_000,
      description: 'Tout le monde te reconnaît : de temps en temps, quelqu\'un te tend un déchet de plus.',
      effet: { double: 0.04 } },
    fete_plage: { nom: 'Fête de la plage', categorie: 'association', ile: 'village', prix: 15_000,
      description: 'Une grande journée de nettoyage : on connaît maintenant chaque recoin du sable.',
      effet: { quantite: { sable: 0.10 } } },
    ganivelles: { nom: 'Ganivelles des dunes', categorie: 'association', ile: 'village', prix: 40_000,
      description: 'Des barrières en bois retiennent le sable… et les déchets qui s\'envolent.',
      effet: { quantite: { dune: 0.15 } } },
    club_plongee: { nom: 'Club de plongée', categorie: 'association', ile: 'village', prix: 65_000,
      description: 'Les plongeurs t\'indiquent les meilleurs coins entre les rochers.',
      effet: { quantite: { rochers: 0.15 } } },
    journal: { nom: 'Article dans le journal', categorie: 'association', ile: 'village', prix: 150_000,
      description: 'Tout le village parle de toi : les coups de main se multiplient.',
      effet: { double: 0.04 } },
    // ---- Île 2 : équipement du joueur
    cire: { nom: 'Ciré de pêcheur', categorie: 'equipement', ile: 'mouettes', prix: 100_000,
      description: 'Ni la pluie ni les embruns ne te ralentissent.', effet: { recharge: 0.06 } },
    chaussures_trail: { nom: 'Chaussures de trail', categorie: 'equipement', ile: 'mouettes', prix: 400_000,
      description: 'Elles accrochent sur les galets comme sur la vase.', effet: { vitesse: 0.2 } },
    gilet: { nom: 'Gilet multipoches', categorie: 'equipement', ile: 'mouettes', prix: 450_000, requiert: 'sac_rando',
      description: 'Des poches partout : chaque objet porte encore plus.', effet: { capacite: 0.4 } },
    jumelles: { nom: 'Jumelles', categorie: 'equipement', ile: 'mouettes', prix: 900_000,
      description: 'Tu vois les déchets de loin et tu les attrapes avant les mouettes.', effet: { portee: 0.6 } },
    chronometre: { nom: 'Chronomètre', categorie: 'equipement', ile: 'mouettes', prix: 2_000_000,
      description: 'Entraînement de champion : chaque geste est plus rapide.', effet: { recharge: 0.08 } },
    // ---- Île 2 : association
    cabane_asso: { nom: 'Cabane de l\'association', categorie: 'association', ile: 'mouettes', prix: 90_000,
      description: 'L\'association a sa base sur l\'île : matériel rangé, équipe motivée.',
      effet: { quantite: { partout: 0.08 } } },
    fete_mouettes: { nom: 'Fête des Mouettes', categorie: 'association', ile: 'mouettes', prix: 200_000,
      description: 'Tout le monde nettoie la grande plage avant le feu d\'artifice.',
      effet: { quantite: { plage: 0.20 } } },
    pacte_pecheurs: { nom: 'Pacte avec les pêcheurs', categorie: 'association', ile: 'mouettes', prix: 200_000,
      description: 'Les pêcheurs rapportent ce qu\'ils trouvent entre les galets.',
      effet: { quantite: { galets: 0.20 } } },
    sentier_marais: { nom: 'Sentier du marais', categorie: 'association', ile: 'mouettes', prix: 200_000,
      description: 'Un ponton de bois pour atteindre le cœur du marais sans s\'enliser.',
      effet: { quantite: { marais: 0.20 } } },
    gouter: { nom: 'Goûter des bénévoles', categorie: 'association', ile: 'mouettes', prix: 400_000,
      description: 'Crêpes et jus de fruits : les bénévoles ramassent avec le sourire.',
      effet: { cadence: { benevoles: 0.20 } } },
    concours: { nom: 'Concours de ramassage', categorie: 'association', ile: 'mouettes', prix: 600_000,
      description: 'Un trophée en jeu chaque semaine : tout le monde s\'y met.',
      effet: { double: 0.05 } },
    atelier_meca: { nom: 'Atelier mécanique', categorie: 'association', ile: 'mouettes', prix: 1_000_000,
      description: 'Des machines bien réglées consomment moins de carburant.',
      effet: { entretien: 0.25 } },
    formation: { nom: 'Formation des bénévoles', categorie: 'association', ile: 'mouettes', prix: 3_000_000, requiert: 'gouter',
      description: 'Gestes efficaces et bons outils : les bénévoles vont deux fois plus loin.',
      effet: { cadence: { benevoles: 0.25 } } },
    mecaniciens: { nom: 'Mécaniciens bénévoles', categorie: 'association', ile: 'mouettes', prix: 4_500_000, requiert: 'atelier_meca',
      description: 'Des passionnés bichonnent les machines : elles tournent plus vite.',
      effet: { cadence: { machines: 0.15 } } },
    // ---- Îlot des Tortues (île secrète)
    boussole: { nom: 'Boussole ancienne', categorie: 'equipement', ile: 'tortues', prix: 800_000,
      description: 'Elle ne montre pas le nord, mais toujours le chemin le plus court.', effet: { vitesse: 0.35 } },
    coquillage: { nom: 'Coquillage porte-bonheur', categorie: 'association', ile: 'tortues', prix: 1_500_000,
      description: 'Accroché au kiosque, il porte chance à toute l\'association.', effet: { double: 0.06 } },
    // ---- Récif de Corail (île secrète)
    sac_sans_fond: { nom: 'Sac sans fond', categorie: 'equipement', ile: 'corail', prix: 25_000_000,
      description: 'On ne sait pas comment, mais il y a toujours de la place dedans.', effet: { capacite: 1.0 } },
    longue_vue: { nom: 'Longue-vue de corsaire', categorie: 'equipement', ile: 'corail', prix: 15_000_000,
      description: 'Rien ne t\'échappe, même au bout de la plage.', effet: { portee: 1.5 } },
    conque: { nom: 'Conque des récifs', categorie: 'association', ile: 'corail', prix: 400_000_000,
      description: 'Quand elle sonne, toute l\'association accélère : bénévoles, machines, robots.',
      effet: { cadence: { toutes: 0.10 } } },
    // ---- Île du Phare oublié (île secrète)
    moteur_solaire: { nom: 'Moteurs solaires', categorie: 'association', ile: 'phare', prix: 3_000_000_000,
      description: 'Les plans du gardien : toutes les machines roulent presque sans carburant.', effet: { entretien: 0.4 } },
    cristal_mer: { nom: 'Cristal de mer', categorie: 'association', ile: 'phare', prix: 60_000_000_000,
      description: 'Une pierre qui brille au soleil et recharge les batteries des drones et des robots.',
      effet: { cadence: { robots: 0.15 } } },
    lanterne: { nom: 'Lanterne du gardien', categorie: 'association', ile: 'phare', prix: 200_000_000_000,
      description: 'La vieille lanterne du phare éclaire l\'usine jour et nuit.', effet: { cadence: { usine: 0.10 } } },
  },

  // --- Gestion : saisons, météo, événements ---------------------------------------
  // Le temps de jeu fait tourner les saisons ; la météo change au hasard (générateur à
  // graine) selon la saison ; des événements aléatoires donnent un bonus temporaire.
  // Rien ici ne change le prix de vente (seule la Valorisation le fait).
  //   ramassage : multiplie les déchets ramassés (à la main et par l'automatisation)
  //   vehicules / bateau : cadence des véhicules (camion) et du bateau collecteur
  //   solaire : énergie de la centrale solaire ; trajet : durée des traversées
  gestion: {
    dureeSaison: 900, // secondes de jeu par saison (une année = 1 heure)
    saisons: [
      { id: 'printemps', nom: 'Printemps', ramassage: 1,
        meteo: { soleil: 0.5, nuageux: 0.3, pluie: 0.2, tempete: 0 } },
      { id: 'ete', nom: 'Été', ramassage: 1.15, // les vacanciers laissent plus de déchets sur les plages
        meteo: { soleil: 0.75, nuageux: 0.2, pluie: 0.05, tempete: 0 } },
      { id: 'automne', nom: 'Automne', ramassage: 1,
        meteo: { soleil: 0.3, nuageux: 0.35, pluie: 0.3, tempete: 0.05 } },
      { id: 'hiver', nom: 'Hiver', ramassage: 0.9,
        meteo: { soleil: 0.2, nuageux: 0.35, pluie: 0.25, tempete: 0.2 } },
    ],
    meteo: {
      dureeMin: 120, dureeMax: 300, // secondes avant le prochain changement de temps
      types: {
        soleil: { nom: 'Grand soleil', vehicules: 1, bateau: 1, solaire: 1, trajet: 1 },
        nuageux: { nom: 'Nuageux', vehicules: 1, bateau: 1, solaire: 0.85, trajet: 1 },
        pluie: { nom: 'Pluie', vehicules: 0.85, bateau: 0.8, solaire: 0.7, trajet: 1.15 },
        tempete: { nom: 'Tempête', vehicules: 0.6, bateau: 0.35, solaire: 0.5, trajet: 1.6 },
      },
    },
    evenements: {
      premier: 240, // secondes de jeu avant le premier événement
      intervalleMin: 360, intervalleMax: 720, // entre la fin d'un événement et le suivant
      types: {
        maree: { nom: 'Marée de déchets', duree: 90, effet: { ramassage: 1.5 },
          description: 'La marée a déposé des tas de déchets sur la plage : tout le monde ramasse plus !' },
        fete_mer: { nom: 'Fête de la mer', duree: 75, effet: { double: 0.2 },
          description: 'Tout le village vient aider : beaucoup de coups doubles !' },
        vent_frais: { nom: 'Petit vent frais', duree: 120, effet: { recharge: 0.8 },
          description: 'Il fait bon : tes gestes sont plus rapides.' },
        sponsor: { nom: 'Sponsor', duree: 150, effet: { cadence: 1.5 }, requiertAuto: true,
          description: 'Une entreprise locale offre du carburant et des goûters : l\'automatisation tourne à plein régime.' },
      },
    },
  },

  // --- Succès ------------------------------------------------------------------------
  // Purement honorifiques (aucun bonus). Conditions :
  //   total (déchets ramassés), gagne (capsules gagnées), propre (île nettoyée),
  //   secrets (îles secrètes trouvées), auto (niveau d'un article d'automatisation sur
  //   une île), valorisations, equipements, legendaire (objet légendaire possédé),
  //   stat (compteur de etat.stats), annees (années de jeu), fin (jeu terminé).
  succes: [
    { id: 'premier_dechet', nom: 'Premier geste', description: 'Ramasser ton premier déchet.', condition: { type: 'total', valeur: 1 } },
    { id: 'mille', nom: 'Mille déchets', description: 'Ramasser 1 000 déchets.', condition: { type: 'total', valeur: 1_000 } },
    { id: 'cent_mille', nom: 'Plage en vue', description: 'Ramasser 100 000 déchets.', condition: { type: 'total', valeur: 100_000 } },
    { id: 'million', nom: 'Millionnaire du propre', description: 'Ramasser 1 million de déchets.', condition: { type: 'total', valeur: 1_000_000 } },
    { id: 'cent_millions', nom: 'Raz-de-marée vert', description: 'Ramasser 100 millions de déchets.', condition: { type: 'total', valeur: 100_000_000 } },
    { id: 'milliard', nom: 'Un milliard !', description: 'Ramasser 1 milliard de déchets.', condition: { type: 'total', valeur: 1_000_000_000 } },
    { id: 'premiere_vente', nom: 'Première vente', description: 'Vendre des déchets au kiosque.', condition: { type: 'gagne', valeur: 1 } },
    { id: 'riche', nom: 'Trésorier', description: 'Gagner 1 million de capsules au total.', condition: { type: 'gagne', valeur: 1_000_000 } },
    { id: 'tres_riche', nom: 'Grand mécène', description: 'Gagner 1 000 milliards de capsules au total.', condition: { type: 'gagne', valeur: 1_000_000_000_000 } },
    { id: 'village_propre', nom: 'Le village respire', description: 'Nettoyer la plage du village à 100 %.', condition: { type: 'propre', ile: 'village' } },
    { id: 'mouettes_propre', nom: 'Les mouettes disent merci', description: 'Nettoyer l\'Île aux Mouettes à 100 %.', condition: { type: 'propre', ile: 'mouettes' } },
    { id: 'secret_1', nom: 'Bouteille à la mer', description: 'Trouver une île secrète.', condition: { type: 'secrets', valeur: 1 } },
    { id: 'secret_3', nom: 'Explorateur', description: 'Trouver les trois îles secrètes.', condition: { type: 'secrets', valeur: 3 } },
    { id: 'legendaire', nom: 'Légende des plages', description: 'Posséder un objet légendaire.', condition: { type: 'legendaire' } },
    { id: 'benevole', nom: 'L\'union fait la force', description: 'Recruter un premier bénévole.', condition: { type: 'auto', id: 'benevoles', valeur: 1 } },
    { id: 'dix_benevoles', nom: 'Une vraie équipe', description: 'Avoir 10 bénévoles sur une île.', condition: { type: 'auto', id: 'benevoles', valeur: 10 } },
    { id: 'premiere_machine', nom: 'Vroum !', description: 'Acheter un aspirateur à plage.', condition: { type: 'auto', id: 'aspirateur', valeur: 1 } },
    { id: 'drone', nom: 'Vue d\'en haut', description: 'Acheter un drone de collecte.', condition: { type: 'auto', id: 'drone', valeur: 1 } },
    { id: 'robot', nom: 'Les robots arrivent', description: 'Acheter un robot de plage.', condition: { type: 'auto', id: 'robot', valeur: 1 } },
    { id: 'usine', nom: 'Usine verte', description: 'Construire l\'usine de recyclage automatisée.', condition: { type: 'auto', id: 'usine_recyclage', valeur: 1 } },
    { id: 'valorisation', nom: 'Rien ne se perd', description: 'Acheter tous les paliers de valorisation.', condition: { type: 'valorisations', valeur: 10 } },
    { id: 'equipe', nom: 'Bien équipé', description: 'Acheter 10 articles d\'équipement ou de l\'association.', condition: { type: 'equipements', valeur: 10 } },
    { id: 'coup_double', nom: 'Coup double', description: 'Réussir 100 coups doubles.', condition: { type: 'stat', stat: 'coupsDoubles', valeur: 100 } },
    { id: 'evenements', nom: 'Toujours là', description: 'Vivre 10 événements.', condition: { type: 'stat', stat: 'evenements', valeur: 10 } },
    { id: 'tempete', nom: 'Loup de mer', description: 'Traverser la mer pendant une tempête.', condition: { type: 'stat', stat: 'traverseesTempete', valeur: 1 } },
    { id: 'une_annee', nom: 'Quatre saisons', description: 'Passer une année entière sur les îles.', condition: { type: 'annees', valeur: 1 } },
    { id: 'fin', nom: 'Clean Island', description: 'Ramasser les 5,5 milliards de déchets.', condition: { type: 'fin' } },
  ],

  // --- Multijoueur coopératif (2 à 4 joueurs) -----------------------------------------
  // Le serveur (hôte) fait autorité. Le monde est partagé (stocks, îles, automatisation,
  // association, bateau, saison, météo, événements) ; chaque joueur garde ses capsules,
  // son inventaire, son équipement, ses valorisations, ses succès et sa position.
  multijoueur: {
    joueursMax: 4,
    // Tolérance sur la recharge (latence réseau) : un clic arrivé un peu tôt est accepté.
    toleranceRecharge: 0.15,
    // Revenus de l'automatisation (vente automatique, réserve vendue) et carburant :
    // répartis à parts égales entre les joueurs connectés ; hors ligne, entre tous.
    repartition: 'egale',
    pasTickServeur: 0.1, // secondes de jeu calculées à chaque tick du serveur
    // Positions des joueurs (avatars) : envoyées et relayées 10 fois par seconde, seulement
    // aux joueurs de la même île à moins de `distanceRelais` mètres.
    positionsParSeconde: 10,
    distanceRelais: 150,
    // Contrôle des déplacements par l'hôte (m/s, large : course + meilleur équipement +
    // latence) et limite de l'île (m du centre) ; au-delà, le joueur est replacé.
    vitesseMaxControle: 30,
    rayonMaxIle: 450,
  },

  // --- Îles secrètes --------------------------------------------------------------
  // Petites îles cachées (iles.<id>.secrete), sans déchets, avec un kiosque d'objets
  // légendaires. Elles ne sont pas visibles d'avance : on les trouve AU HASARD (générateur
  // à graine de la logique), une à la fois, dans l'ordre des données, dès que l'île
  // `secrete.apres` a été visitée :
  //   - une bouteille à la mer en ramassant à la main (chance par action),
  //   - en mer, pendant une traversée (chance par traversée),
  //   - sinon, au plus tard après `garantie` secondes de jeu passées à pouvoir la trouver.
  secrets: {
    chanceBouteille: 0.0005,
    chanceTraversee: 0.35,
    garantie: 2_700, // 45 minutes
    trajet: { duree: 40, dureeRapide: 8 }, // vers ou depuis une île secrète
  },

  // --- Automatisation ------------------------------------------------------------
  // Chaque article est une suite de paliers à prix fixes (niveau n = n-ième achat).
  // Ce qui est ramassé va dans la RÉSERVE de l'île (bacs de tri), à vendre au
  // kiosque comme les déchets portés par les objets. Réserve pleine = arrêt.
  automatisation: {
    // --- Île 2 et suivantes : bénévoles et machines ---
    benevoles: {
      nom: 'Bénévoles', categorie: 'benevoles', modele: 'benevole',
      description: 'Des jeunes du village rejoignent l\'association et ramassent avec toi.',
      unite: 'bénévole',
      cadence: 0.3, // déchets par seconde et par bénévole au travail
      cycle: 'fatigue', // travail puis repos (voir `cycles`)
      niveaux: [{ prix: 600 }, { prix: 1_000 }, { prix: 1_600 }, { prix: 2_400 }, { prix: 3_500 },
        { prix: 5_000 }, { prix: 7_000 }, { prix: 9_500 }, { prix: 13_000 }, { prix: 17_500 }],
    },
    local_repos: {
      nom: 'Local de repos', categorie: 'benevoles', modele: 'local_repos',
      description: 'Une cabane à l\'ombre avec de l\'eau fraîche : les bénévoles récupèrent plus vite.',
      requiert: { benevoles: 1 },
      niveaux: [{ prix: 2_000, repos: 24 }, { prix: 7_500, repos: 14 }, { prix: 25_000, repos: 7 }],
    },
    reserve: {
      nom: 'Bacs de tri', categorie: 'reserve', modele: 'poubelle_tri',
      description: 'La réserve de l\'île : ce que ramasse l\'automatisation y attend la vente.',
      capaciteDeBase: 150, // sans bacs de tri
      niveaux: [{ prix: 1_250, capacite: 600 }, { prix: 6_000, capacite: 2_000 }, { prix: 25_000, capacite: 6_000 },
        { prix: 75_000, capacite: 15_000 }, { prix: 300_000, capacite: 60_000 }, { prix: 400_000, capacite: 400_000 },
        { prix: 3_000_000, capacite: 4_000_000 }, { prix: 25_000_000, capacite: 50_000_000 },
        { prix: 250_000_000, capacite: 800_000_000 }, { prix: 2_500_000_000, capacite: 15_000_000_000 }],
    },
    aspirateur: {
      nom: 'Aspirateur à plage', categorie: 'machines', modele: 'aspirateur_plage',
      description: 'Il aspire bouchons et petits plastiques sans abîmer le sable.',
      unite: 'aspirateur',
      requiert: { benevoles: 3 },
      cadence: 4, // déchets par seconde et par machine
      entretien: 0.35, // capsules par seconde et par machine (carburant)
      niveaux: [{ prix: 25_000 }, { prix: 40_000 }, { prix: 60_000 }, { prix: 85_000 }, { prix: 120_000 }, { prix: 165_000 }],
    },
    cribleuse: {
      nom: 'Cribleuse', categorie: 'machines', modele: 'cribleuse',
      description: 'Elle tamise toute la plage et sépare les déchets du sable.',
      unite: 'cribleuse',
      requiert: { benevoles: 6, aspirateur: 2 },
      cadence: 15,
      entretien: 1.2,
      niveaux: [{ prix: 150_000 }, { prix: 240_000 }, { prix: 350_000 }, { prix: 500_000 }, { prix: 700_000 }],
    },

    // --- Grande Île : véhicules, drones et robots, usine, vente automatique ---
    camion: {
      nom: 'Camion de collecte', categorie: 'vehicules', modele: 'camion',
      description: 'Il sillonne les routes de l\'île et vide les gros dépôts sauvages.',
      unite: 'camion',
      requiert: { cribleuse: 3 },
      cadence: 90,
      entretien: 10, // carburant (la météo et les saisons arriveront à l'étape 9)
      niveaux: [{ prix: 4_100_000 }, { prix: 5_700_000 }, { prix: 8_100_000 }, { prix: 11_000_000 },
        { prix: 16_000_000 }, { prix: 23_000_000 }],
    },
    bateau_collecteur: {
      nom: 'Bateau collecteur', categorie: 'vehicules', modele: 'bateau_collecteur',
      description: 'Ses bras flottants ramassent les déchets le long des côtes et dans la mangrove.',
      unite: 'bateau collecteur',
      requiert: { camion: 3 },
      cadence: 400,
      entretien: 35,
      niveaux: [{ prix: 54_000_000 }, { prix: 74_000_000 }, { prix: 100_000_000 }, { prix: 140_000_000 },
        { prix: 200_000_000 }, { prix: 270_000_000 }],
    },
    drone: {
      nom: 'Drone de collecte', categorie: 'robots', modele: 'drone',
      description: 'Il repère et attrape les déchets là où personne ne passe : falaises, cimes, toits.',
      unite: 'drone',
      requiert: { bateau_collecteur: 2 },
      cadence: 2_500,
      cycle: 'batterie',
      niveaux: [{ prix: 1_000_000_000 }, { prix: 1_400_000_000 }, { prix: 2_000_000_000 }, { prix: 2_700_000_000 },
        { prix: 3_800_000_000 }, { prix: 5_300_000_000 }, { prix: 7_400_000_000 }, { prix: 10_000_000_000 }],
    },
    robot: {
      nom: 'Robot de plage', categorie: 'robots', modele: 'robot',
      description: 'Un robot à chenilles infatigable… tant que sa batterie tient.',
      unite: 'robot',
      requiert: { drone: 4 },
      cadence: 12_000,
      cycle: 'batterie',
      niveaux: [{ prix: 20_000_000_000 }, { prix: 28_000_000_000 }, { prix: 40_000_000_000 }, { prix: 55_000_000_000 },
        { prix: 78_000_000_000 }, { prix: 110_000_000_000 }, { prix: 150_000_000_000 }, { prix: 210_000_000_000 }],
    },
    bornes_recharge: {
      nom: 'Bornes de recharge', categorie: 'robots', modele: 'borne_recharge',
      description: 'Des bornes solaires : drones et robots rechargent leur batterie plus vite.',
      requiert: { drone: 1 },
      niveaux: [{ prix: 1_700_000_000, repos: 55 }, { prix: 14_000_000_000, repos: 30 }, { prix: 100_000_000_000, repos: 12 }],
    },
    centrale_solaire: {
      nom: 'Centrale solaire', categorie: 'usine', modele: 'centrale_solaire',
      description: 'Des champs de panneaux solaires qui alimentent l\'usine de recyclage.',
      requiert: { robot: 2 },
      niveaux: [{ prix: 68_000_000_000, energie: 10 }, { prix: 120_000_000_000, energie: 20 },
        { prix: 200_000_000_000, energie: 35 }, { prix: 340_000_000_000, energie: 55 }],
    },
    usine_recyclage: {
      nom: 'Usine de recyclage automatisée', categorie: 'usine', modele: 'usine_recyclage',
      description: 'La fin du voyage : une usine qui avale et trie des montagnes de déchets.',
      unite: 'usine',
      requiert: { robot: 4, centrale_solaire: 1 },
      cadence: 50_000,
      besoinEnergie: 10, // par usine ; sans assez d'énergie, elle ralentit
      niveaux: [{ prix: 140_000_000_000 }, { prix: 220_000_000_000 }, { prix: 350_000_000_000 },
        { prix: 560_000_000_000 }, { prix: 880_000_000_000 }],
    },
    vente_automatique: {
      nom: 'Vente automatique', categorie: 'reserve', modele: 'camion',
      description: 'Un camion de livraison emporte la réserve et la vend à ta place, en continu.',
      niveaux: [{ prix: 2_000_000, part: 0.8 }, { prix: 30_000_000, part: 0.9 }, { prix: 500_000_000, part: 1 }],
    },
  },
  // Cycles de travail : `travail` s puis `repos` s ; l'article `ameliore` réduit le repos.
  cycles: {
    fatigue: { travail: 60, repos: 40, ameliore: 'local_repos' }, // bénévoles
    batterie: { travail: 120, repos: 90, ameliore: 'bornes_recharge' }, // drones, robots
  },
  // Chaque bénévole donne ce bonus de cadence aux catégories suivantes (machines…).
  bonusBenevole: 0.03,

  // --- Shops : ce que vend chaque île ------------------------------------------
  boutiques: {
    village: {
      nom: 'Kiosque de la plage',
      outils: ['pince', 'pelle', 'pique', 'seau', 'gants', 'rateau', 'telescopique', 'sac', 'filet', 'pince_double',
        'brouette', 'crible', 'pince_pro', 'chariot'],
      automatisation: [], // île 1 = tutoriel manuel : automatisation bloquée (disponible dès l'île 2)
    },
    mouettes: {
      nom: 'Cabane des pêcheurs',
      outils: ['tamis', 'crochet', 'hotte', 'epuisette'],
      automatisation: ['benevoles', 'local_repos', 'reserve', 'aspirateur', 'cribleuse'],
    },
    tortues: {
      nom: 'Cabane de l\'ermite',
      outils: ['filet_tortues'],
      automatisation: [],
    },
    corail: {
      nom: 'Comptoir du récif',
      outils: ['trident_corail'],
      automatisation: [],
    },
    phare: {
      nom: 'Atelier du gardien',
      outils: ['gant_gardien'],
      automatisation: [],
    },
    grande: {
      nom: 'Grand comptoir',
      outils: ['aspirateur_dos', 'bottes', 'baudrier'],
      automatisation: ['benevoles', 'local_repos', 'reserve', 'aspirateur', 'cribleuse', 'camion',
        'bateau_collecteur', 'drone', 'robot', 'bornes_recharge', 'centrale_solaire', 'usine_recyclage',
        'vente_automatique'],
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
      { entre: ['mouettes', 'grande'], duree: 45, dureeRapide: 8 },
      { entre: ['village', 'grande'], duree: 60, dureeRapide: 10 },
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
    grande: {
      nom: 'Grande Île',
      efficacite: { benevoles: 1, machines: 1, vehicules: 1, robots: 1, usine: 1 },
      acces: { depuis: 'mouettes', seuil: 1 }, // radar : île 2 propre à 100 %
      // Six biomes : tout le reste des déchets (5 498 800 000).
      zones: {
        plage_tropicale: { nom: 'Plage tropicale', stock: 600_000_000 },
        port: { nom: 'Port et ville', stock: 1_100_000_000 },
        falaises: { nom: 'Falaises', stock: 800_000_000 },
        foret: { nom: 'Forêt', stock: 900_000_000 },
        mangrove: { nom: 'Mangrove', stock: 1_000_000_000 },
        dunes: { nom: 'Dunes', stock: 1_098_800_000 },
      },
    },
    // --- Îles secrètes : sans déchets, trouvées au hasard (voir `secrets`) ---
    tortues: {
      nom: 'Îlot des Tortues',
      secrete: { apres: 'village' },
      efficacite: {},
      zones: {},
    },
    corail: {
      nom: 'Récif de Corail',
      secrete: { apres: 'mouettes' },
      efficacite: {},
      zones: {},
    },
    phare: {
      nom: 'Île du Phare oublié',
      secrete: { apres: 'grande' },
      efficacite: {},
      zones: {},
    },
  },

  ileDepart: 'village',
});
