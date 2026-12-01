// ============================================================================
// Clean Island — THÈME VISUEL
// Palette unique du jeu : toutes les couleurs de la 3D ET de l'interface
// viennent d'ici. Pour changer l'ambiance, modifier ce fichier seulement.
// (Purement visuel : aucune règle de jeu ici.)
// ============================================================================

export const PALETTE = Object.freeze({
  // Sable chaud
  sable: '#f3d9a4',
  sableClair: '#f9e8c3',
  sableDore: '#e9c88a',
  sableMouille: '#d4b07a',
  sableFond: '#c7ad78',

  // Verts
  herbe: '#7cc457',
  herbeClaire: '#a5d86b',
  herbeFoncee: '#5ba646',
  feuillage: '#3fae4f',
  feuillageFonce: '#2b8f43',

  // Rochers
  roche: '#9c958a',
  rocheClaire: '#b9b2a4',
  rocheFoncee: '#77736c',

  // Bleus océan
  lagon: '#5fd6cf',
  oceanClair: '#36b4d8',
  ocean: '#2391c4',
  oceanProfond: '#145f94',
  ecume: '#fbfaf3',
  reflet: '#e6fbff', // reflets du soleil sur l'eau

  // Ciel
  cielZenith: '#3d97e0',
  cielHorizon: '#d6efff',
  brume: '#cfe9f4',
  soleil: '#fff0cf',
  nuage: '#fdfcf8',
  nuageOmbre: '#dfe8ef',

  // Île aux Mouettes : galets et marais
  galet: '#bdb7aa',
  galetClair: '#d6d0c2',
  galetFonce: '#918b7f',
  marais: '#86a05c',
  maraisFonce: '#5f7d45',
  vase: '#8c7b58',

  // Grande Île : port, falaises, forêt, mangrove, dunes
  betonPort: '#a9a59c',
  asphalte: '#6f7275',
  quaiPierre: '#8f8b84',
  calcaireClair: '#ece2cc',
  foret: '#3f8f45',
  foretClaire: '#5aa84e',
  foretSombre: '#2c6e37',
  mangrove: '#4f7a3f',
  vaseSombre: '#6b5d43',
  duneClaire: '#f6e2b4',
  duneOmbre: '#e2c58c',
  // Îles secrètes
  corail: '#ff8a8a',
  corailFonce: '#d9576b',
  sableBlanc: '#fbf3df',
  mousse: '#4f8f3a',
  // Multijoueur : une couleur par joueur (pseudo, avatar, chat)
  joueur0: '#ffcf4a',
  joueur1: '#4fc3f7',
  joueur2: '#ff7a8a',
  joueur3: '#7ddc6f',
  // Météo
  pluie: '#d6e8f5',
  eclair: '#f4f7ff',

  // Bois et village
  bois: '#a9794a',
  boisFonce: '#6e4a2c',
  tronc: '#9c6b3f',
  mur: '#f2dcb0',
  toit: '#e0663f',
  porte: '#7a4a2a',

  // Matériaux des formes provisoires (machines, bâtiments)
  metal: '#c9ced3',
  sombre: '#2b3a44',
  beton: '#8d8f94',
  calcaire: '#e3d7c1',
  peau: '#f2c9a0',
  violet: '#7b5ea7',
  gantVert: '#9be07a',
  inconnu: '#ff00ff', // modèle sans forme : magenta bien visible

  // Neutres et accents vifs
  blancCasse: '#fbf8ef',
  nuit: '#0c2838',
  orange: '#ff8c42',
  jaune: '#ffcf4a',
  vert: '#5fd38d',
  rouge: '#e8513f',
  bleuVif: '#3aa6d8',

  // Déchets (couleurs vives : bien visibles sur le sable)
  dechetBouteille: '#5ec4e8',
  dechetSac: '#f6f4ee',
  dechetCanette: '#e0463c',
  dechetFilet: '#2f9a6e',
  dechetBouchon: '#ff9d2e',
});

// Couleur de chaque type de déchet (modèles provisoires, particules, icônes volantes).
export const COULEURS_DECHETS = Object.freeze({
  dechet_bouteille: PALETTE.dechetBouteille,
  dechet_sac: PALETTE.dechetSac,
  dechet_canette: PALETTE.dechetCanette,
  dechet_filet: PALETTE.dechetFilet,
  dechet_bouchon: PALETTE.dechetBouchon,
});

// Intensités et réglages de lumière (ambiance de jour, temps clair).
export const LUMIERE = Object.freeze({
  soleilCouleur: '#ffe9c4',
  soleilIntensite: 2.1,
  soleilDirection: [0.45, 0.62, -0.64], // vers le soleil (normalisé plus tard)
  hemisphereCiel: '#fff2dc', // lumière ambiante chaude venue du ciel
  hemisphereSol: '#e8c993', // rebond chaud du sable
  hemisphereIntensite: 1.15,
  ambianteCouleur: '#ffe2bd',
  ambianteIntensite: 0.25,
  brouillardDensite: 0.0042,
});

// Ambiance selon la météo et la saison (lue par scene/environnement.js) : couleurs du
// ciel et de la brume, densité du brouillard et lumière du soleil (facteurs), pluie.
export const AMBIANCES = Object.freeze({
  meteo: {
    soleil: { zenith: PALETTE.cielZenith, horizon: PALETTE.cielHorizon, brume: PALETTE.brume, brouillard: 1, soleil: 1, nuages: PALETTE.nuage, pluie: 0 },
    nuageux: { zenith: '#6f9cc0', horizon: '#c6d5df', brume: '#c2d0d8', brouillard: 1.35, soleil: 0.72, nuages: '#e4e8eb', pluie: 0 },
    pluie: { zenith: '#56738a', horizon: '#9db0bb', brume: '#9cacb5', brouillard: 2.1, soleil: 0.45, nuages: '#aab4bb', pluie: 1 },
    tempete: { zenith: '#34444f', horizon: '#6b7a84', brume: '#6c7a83', brouillard: 3, soleil: 0.25, nuages: '#77828a', pluie: 2.2, eclairs: true },
  },
  // Teinte de la lumière du soleil et du ciel selon la saison (mélange avec `force`).
  saisons: {
    printemps: { teinte: '#ffffff', force: 0 },
    ete: { teinte: '#fff0cf', force: 0.18 },
    automne: { teinte: '#ffcf96', force: 0.22 },
    hiver: { teinte: '#cfe0ff', force: 0.3 },
  },
});

// Interface : variables CSS injectées sur :root (style.css les utilise).
const VARIABLES_CSS = {
  '--texte': PALETTE.blancCasse,
  '--accent': PALETTE.jaune,
  '--accent-2': PALETTE.orange,
  '--vert': PALETTE.vert,
  '--bleu': PALETTE.bleuVif,
  '--rouge': PALETTE.rouge,
  '--nuit': PALETTE.nuit,
  '--joueur-0': PALETTE.joueur0,
  '--joueur-1': PALETTE.joueur1,
  '--joueur-2': PALETTE.joueur2,
  '--joueur-3': PALETTE.joueur3,
  '--fond-panneau': 'rgba(12, 40, 56, 0.62)',
  '--fond-fenetre': 'rgba(12, 40, 56, 0.92)',
};

export function appliquerThemeCss(racine = document.documentElement) {
  for (const [nom, valeur] of Object.entries(VARIABLES_CSS)) racine.style.setProperty(nom, valeur);
}
