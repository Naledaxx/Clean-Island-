// Jeu d'icônes de l'interface : SVG 24×24 dessinés pour Clean Island
// (création originale, voir CREDITS.md). Style unique : trait arrondi de 2 px
// en `currentColor` + aplat léger (classe .aplat), pour une lecture cohérente.
// Purement visuel : la logique ne connaît que les identifiants.

const A = 'class="aplat"'; // aplat semi-transparent (opacité réglée dans style.css)

const DESSINS = {
  // ---- Monnaie et ressources ----
  capsule: `<circle cx="12" cy="12" r="9" ${A}/><path d="M12 3l1.6 1.4 2.1-.5.8 2 2 .8-.5 2.1L21 12l-1.4 1.6.5 2.1-2 .8-.8 2-2.1-.5L12 21l-1.6-1.4-2.1.5-.8-2-2-.8.5-2.1L3 12l1.4-1.6-.5-2.1 2-.8.8-2 2.1.5z"/><circle cx="12" cy="12" r="4.5"/>`,
  dechet: `<path d="M10 2.5h4v3l1.5 2.5v12.5a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5V8L10 5.5z" ${A}/><path d="M10 2.5h4v3l1.5 2.5v12.5a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5V8L10 5.5z"/><path d="M8.5 12h7M8.5 16h7"/>`,
  ile: `<path d="M3 17c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><path d="M5 14.5c1.5-3 4-4.5 7-4.5s5.5 1.5 7 4.5" ${A}/><path d="M12 10V5M12 5c-1-1.5-3-2-4.5-1.5M12 5c1-1.5 3-2 4.5-1.5M12 5c0-1.5 1-2.5 2.5-3"/>`,
  globe: `<circle cx="12" cy="12" r="9" ${A}/><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9M12 3c-2.5 2.5-3.5 5.5-3.5 9s1 6.5 3.5 9"/>`,

  // ---- Outils ----
  mains: `<path d="M7 13V6.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V10m0 0V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.8 15.5a1.6 1.6 0 0 1 2.6-1.9L7 14.5" ${A}/><path d="M7 13V6.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V10m0 0V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.8 15.5a1.6 1.6 0 0 1 2.6-1.9L7 14.5"/>`,
  pince: `<path d="M5 3l7 13M9 2l5 14" /><rect x="10" y="15.5" width="5" height="6" rx="1.5" ${A}/><rect x="10" y="15.5" width="5" height="6" rx="1.5"/><path d="M4 3.5l2-1M8 2.5l2 0"/>`,
  gants: `<path d="M7 21v-4L4.5 12.5a1.6 1.6 0 0 1 2.7-1.7L8.5 13V5a1.5 1.5 0 0 1 3 0v6-7.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v7.5c0 2-.5 3.5-1.5 4.5v4z" ${A}/><path d="M7 21v-4L4.5 12.5a1.6 1.6 0 0 1 2.7-1.7L8.5 13V5a1.5 1.5 0 0 1 3 0v6-7.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v7.5c0 2-.5 3.5-1.5 4.5v4z"/><path d="M7 18h9"/>`,
  rateau: `<path d="M12 2v13"/><path d="M5 15h14v2H5z" ${A}/><path d="M5 15h14M5 15v2h14v-2M6.5 17v4.5M10 17v4.5M14 17v4.5M17.5 17v4.5"/>`,
  sac: `<path d="M5 8h14l-1.2 12a1.5 1.5 0 0 1-1.5 1.4H7.7a1.5 1.5 0 0 1-1.5-1.4z" ${A}/><path d="M5 8h14l-1.2 12a1.5 1.5 0 0 1-1.5 1.4H7.7a1.5 1.5 0 0 1-1.5-1.4z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>`,
  filet: `<circle cx="14" cy="10" r="7" ${A}/><circle cx="14" cy="10" r="7"/><path d="M9 5.5l10 9M8.5 10h11M10.5 15l7-10M14 3v14"/><path d="M9 15l-6 6"/>`,

  // ---- Valorisation ----
  tri_simple: `<path d="M6 7h12l-1 13.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 20.5z" ${A}/><path d="M6 7h12l-1 13.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 20.5zM4 7h16M9.5 4h5M10 11v7M14 11v7"/>`,
  tri_matiere: `<path d="M12 3.5l2.6 4.5M9.4 8L12 3.5M4 18l2.6-4.5M7 20.5H4l3-5M20 18l-2.6-4.5M17 20.5h3l-3-5" /><path d="M9 20.5h6M8 9.5l-2.5 4M16 9.5l2.5 4" /><circle cx="12" cy="14" r="2.5" ${A}/>`,
  centre_recyclage: `<path d="M3 21V11l5 3V11l5 3V8h3l1 3h4v10z" ${A}/><path d="M3 21V11l5 3V11l5 3V8h3l1 3h4v10zM2 21h20M7 17.5h2M12 17.5h2M17 17.5h2"/><path d="M16.5 8V4.5h2V8"/>`,
  contrat_usine: `<path d="M6 2.5h9l4 4v15H6z" ${A}/><path d="M6 2.5h9l4 4v15H6zM15 2.5v4h4M9 9h6M9 12.5h7"/><circle cx="12.5" cy="17" r="2.2"/><path d="M11 19l-1 2.5M14 19l1 2.5"/>`,
  label_ecologique: `<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15z" ${A}/><path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15zM5 19l8-8"/>`,

  // ---- Nouveaux outils, valorisation, équipement et association ----
  pelle: `<path d="M8 13h8l-1 6a3 3 0 0 1-6 0z" ${A}/><path d="M12 2v11M10 2h4M8 13h8l-1 6a3 3 0 0 1-6 0z"/>`,
  pique: `<rect x="9" y="11" width="6" height="3.5" rx="1" ${A}/><path d="M12 2v15M10 2h4M12 17l-1.5 5h3zM9 11h6v3.5H9z"/>`,
  seau: `<path d="M5 9h14l-2 12H7z" ${A}/><path d="M5 9h14l-2 12H7zM5 9c0-5 14-5 14 0M8 13h8"/>`,
  telescopique: `<rect x="11" y="16.5" width="5" height="5" rx="1.5" ${A}/><path d="M4 3l9 14M8 2l7 15M5.5 7l3-1.2M8.5 12l3-1.2"/><rect x="11" y="16.5" width="5" height="5" rx="1.5"/>`,
  pince_double: `<rect x="7" y="15" width="10" height="6" rx="1.5" ${A}/><path d="M3 3l6 12M7 2l3 13M14 2l3 13M21 3l-6 12"/><rect x="7" y="15" width="10" height="6" rx="1.5"/>`,
  brouette: `<path d="M2 8h14l-2 7H5z" ${A}/><path d="M2 8h14l-2 7H5zM16 10l3 5M7 15l-1 5M12 15l1 5"/><circle cx="19" cy="17.5" r="2.5"/>`,
  crible: `<rect x="3" y="4" width="18" height="12" rx="1.5" ${A}/><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M3 8h18M3 12h18M8 4v12M12 4v12M16 4v12M8 19v1M12 19v2M16 19v1"/>`,
  pince_pro: `<rect x="9" y="15.5" width="5" height="6" rx="1.5" ${A}/><path d="M4 3l7 13M8 2l5 14"/><rect x="9" y="15.5" width="5" height="6" rx="1.5"/><path d="M19 2l-2.5 4.5h3L17 11"/>`,
  chariot: `<rect x="3" y="5" width="15" height="10" rx="1.5" ${A}/><rect x="3" y="5" width="15" height="10" rx="1.5"/><path d="M18 8h3M7 9v2M11 9v2M15 9v2"/><circle cx="7" cy="18.5" r="2.5"/><circle cx="15" cy="18.5" r="2.5"/>`,
  crochet: `<ellipse cx="17" cy="18" rx="4" ry="2.8" ${A}/><path d="M9 2v11a4 4 0 0 1-8 0v-1.5M1 11.5l2 1"/><ellipse cx="17" cy="18" rx="4" ry="2.8"/><path d="M12 21.5h1.5"/>`,
  hotte: `<path d="M6 5h12l-1.5 16h-9z" ${A}/><path d="M6 5h12l-1.5 16h-9zM6.5 10h11M7 15h10M9 5V2.5M15 5V2.5"/>`,
  epuisette: `<circle cx="15" cy="8" r="6" ${A}/><circle cx="15" cy="8" r="6"/><path d="M11 6l8 4M11 10l6-7M11.5 12.5L4 20M2 21c1.5-1 3-1 4.5 0s3 1 4.5 0"/>`,
  consigne: `<rect x="7" y="4" width="10" height="17" rx="2" ${A}/><rect x="7" y="4" width="10" height="17" rx="2"/><path d="M7 8h10M9 2.5h6M9.5 14l2 2 3.5-4"/>`,
  atelier_upcycling: `<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.2 16L19 3M15.8 16L5 3"/>`,
  marche_artisans: `<path d="M3 9l2-5h14l2 5z" ${A}/><path d="M3 9l2-5h14l2 5zM3 9a2.2 2.2 0 0 0 4.5 0 2.2 2.2 0 0 0 4.5 0 2.2 2.2 0 0 0 4.5 0 2.2 2.2 0 0 0 4.5 0M5 11v10M19 11v10M3 21h18M9 21v-5h6v5"/>`,
  reparation_filets: `<path d="M4 4h16v16H4z" ${A}/><path d="M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/><path d="M17 17l5 5"/>`,
  cooperative: `<path d="M2 11l4-4 5 2 5-2 6 4-6 6-4-3-4 3z" ${A}/><path d="M2 11l4-4 5 2 5-2 6 4M8 15l3 3M11 13l3 3M14 12l2.5 2.5M2 11l6 6"/>`,
  casquette: `<path d="M4 15a8 8 0 0 1 16 0z" ${A}/><path d="M4 15a8 8 0 0 1 16 0zM4 15h18M12 7V5.5"/>`,
  sac_a_dos: `<rect x="5" y="6" width="14" height="15" rx="3" ${A}/><rect x="5" y="6" width="14" height="15" rx="3"/><path d="M9 6V4.5a3 3 0 0 1 6 0V6M8.5 13h7v4h-7z"/>`,
  sac_rando: `<rect x="5" y="4" width="14" height="17" rx="3" ${A}/><rect x="5" y="4" width="14" height="17" rx="3"/><path d="M5 9h14M9 13h6M12 4V2M3 12v6M21 12v6"/>`,
  chaussure: `<path d="M3 17v-6l5-1 2 2 5 1 4 1a2 2 0 0 1 2 2v1z" ${A}/><path d="M3 17v-6l5-1 2 2 5 1 4 1a2 2 0 0 1 2 2v1zM3 20h18M10 12l1-2.5M13 13l1-2.5"/>`,
  gourde: `<path d="M9 2h6v3l2 3v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8l2-3z" ${A}/><path d="M9 2h6v3l2 3v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8l2-3zM7 12h10"/>`,
  lunettes: `<circle cx="7" cy="13" r="4" ${A}/><circle cx="17" cy="13" r="4" ${A}/><circle cx="7" cy="13" r="4"/><circle cx="17" cy="13" r="4"/><path d="M11 13h2M3 13l-1-4M21 13l1-4"/>`,
  velo: `<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-7h6l2 7M10 9l3 7M8.5 6h3M15 6l1 3"/>`,
  chrono: `<circle cx="12" cy="13" r="7.5" ${A}/><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l3 2M10 2h4M12 2v3.5"/>`,
  cire: `<path d="M8 3h8l4 6-3 2v10H7V11L4 9z" ${A}/><path d="M8 3h8l4 6-3 2v10H7V11L4 9zM12 6v15M10 3a2 2 0 0 0 4 0"/>`,
  gilet: `<path d="M8 3l4 4 4-4 3 3v15H5V6z" ${A}/><path d="M8 3l4 4 4-4 3 3v15H5V6zM12 7v14M7 12h3M14 12h3M7 16h3M14 16h3"/>`,
  jumelles: `<circle cx="7" cy="16" r="4" ${A}/><circle cx="17" cy="16" r="4" ${A}/><circle cx="7" cy="16" r="4"/><circle cx="17" cy="16" r="4"/><path d="M4.5 13l1-8h3l1 7M14.5 12l1-7h3l1 8M10 10h4"/>`,
  panneau_asso: `<rect x="3" y="4" width="18" height="10" rx="1.5" ${A}/><rect x="3" y="4" width="18" height="10" rx="1.5"/><path d="M8 14v7M16 14v7M7 8h10M7 11h6"/>`,
  tshirts: `<path d="M8 3L3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z" ${A}/><path d="M8 3L3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>`,
  fete: `<path d="M5 6.3l1.5 5 1.6-4.4M11 7.2l1 5 1-5M16 6.8l1.6 4.4 1.4-5" ${A}/><path d="M2 5c6 3 14 3 20 0M5 6.3l1.5 5 1.6-4.4M11 7.2l1 5 1-5M16 6.8l1.6 4.4 1.4-5M2 20c3-2 7-2 10 0s7 2 10 0"/>`,
  ganivelles: `<path d="M5 6v13M9 5v14M13 6v13M17 5v14M3 10h18M3 15h18M2 21c3-2 7-2 10 0s7 2 10 0"/>`,
  club_plongee: `<path d="M3 8h18v5a3 3 0 0 1-3 3h-2.5l-2-2h-3l-2 2H6a3 3 0 0 1-3-3z" ${A}/><path d="M3 8h18v5a3 3 0 0 1-3 3h-2.5l-2-2h-3l-2 2H6a3 3 0 0 1-3-3zM20 8V3M2 20c3-2 7-2 10 0s7 2 10 0"/>`,
  journal: `<rect x="3" y="4" width="15" height="16" rx="1.5" ${A}/><path d="M3 4h15v16H5a2 2 0 0 1-2-2zM18 8h3v10a2 2 0 0 1-2 2M6 8h9M6 12h9M6 16h6"/>`,
  pacte_pecheurs: `<path d="M3 12c3-5 10-6 14 0-4 6-11 5-14 0z" ${A}/><path d="M3 12c3-5 10-6 14 0-4 6-11 5-14 0zM17 12l4-3v6zM8 11v.5"/>`,
  sentier_marais: `<path d="M2 17h20M2 13.5h20M4 17v4M10 17v4M16 17v4M6 13.5V5M9 13.5V7.5M18 13.5V4M20.5 13.5V8"/>`,
  gouter: `<path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" ${A}/><path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 11h2a2.5 2.5 0 0 1 0 5h-2M8 2.5c-1 1.5 1 2.5 0 4M12 2.5c-1 1.5 1 2.5 0 4"/>`,
  concours: `<path d="M7 3h10v5a5 5 0 0 1-10 0z" ${A}/><path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4M12 13v4M8 21h8l-1-4H9z"/>`,
  formation: `<path d="M2 9l10-5 10 5-10 5z" ${A}/><path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6"/>`,

  // ---- Îles secrètes ----
  filet_tortues: `<circle cx="14" cy="10" r="7" ${A}/><circle cx="14" cy="10" r="7"/><path d="M9 5.5l10 9M8.5 10h11M10.5 15l7-10M9 15l-6 6"/><path d="M19.5 2.5l.7 1.5 1.6.3-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.3z"/>`,
  trident_corail: `<path d="M12 22V8M7 3v4a5 5 0 0 0 10 0V3M12 2v6" /><path d="M7 3l-1.5 2M17 3l1.5 2M12 2l-1 2M12 2l1 2"/><circle cx="12" cy="13" r="1.5" ${A}/>`,
  gant_gardien: `<path d="M7 21v-4L4.5 12.5a1.6 1.6 0 0 1 2.7-1.7L8.5 13V5a1.5 1.5 0 0 1 3 0v6-7.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v7.5c0 2-.5 3.5-1.5 4.5v4z" ${A}/><path d="M7 21v-4L4.5 12.5a1.6 1.6 0 0 1 2.7-1.7L8.5 13V5a1.5 1.5 0 0 1 3 0v6-7.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v7.5c0 2-.5 3.5-1.5 4.5v4zM7 17.5h9.5M7 19.5h9.5"/>`,
  boussole: `<circle cx="12" cy="12" r="9" ${A}/><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>`,
  coquillage: `<path d="M12 21L4 11a8 8 0 0 1 16 0z" ${A}/><path d="M12 21L4 11a8 8 0 0 1 16 0zM12 21L8 5.5M12 21l4-15.5M12 21V3.5M12 21L5 8M12 21l7-13"/>`,
  sac_sans_fond: `<path d="M5 8h14l-1.2 12a1.5 1.5 0 0 1-1.5 1.4H7.7a1.5 1.5 0 0 1-1.5-1.4z" ${A}/><path d="M5 8h14l-1.2 12a1.5 1.5 0 0 1-1.5 1.4H7.7a1.5 1.5 0 0 1-1.5-1.4zM9 8V6a3 3 0 0 1 6 0v2"/><path d="M9.5 14.5c0-1.4 2.2-1.4 2.5 0s2.5 1.4 2.5 0-2.2-1.4-2.5 0-2.5 1.4-2.5 0z"/>`,
  longue_vue: `<path d="M3 15l14-8 2 3.5-14 8z" ${A}/><path d="M3 15l14-8 2 3.5-14 8zM7.5 12.4l2 3.5M12 9.8l2 3.5M8 18l-2 4M10 17l2 5"/>`,
  conque: `<path d="M4 15c0-6 5-11 12-11l4 4c0 7-5 12-11 12z" ${A}/><path d="M4 15c0-6 5-11 12-11l4 4c0 7-5 12-11 12zM4 15l5 5M9 9c2 0 4 2 4 4M12 6.5c3 .5 5 2.5 5.5 5.5"/>`,
  moteur_solaire: `<rect x="3" y="11" width="18" height="9" rx="1" ${A}/><path d="M3 11h18v9H3zM3 15.5h18M9 11v9M15 11v9"/><circle cx="12" cy="5" r="2"/><path d="M12 1.5v.5M8 5h-.5M16.5 5H16M9.3 2.3l.4.4M14.3 2.7l.4-.4"/>`,
  cristal_mer: `<path d="M12 2l6 6-6 14-6-14z" ${A}/><path d="M12 2l6 6-6 14-6-14zM6 8h12M12 2l-2 6 2 14 2-14z"/>`,
  lanterne: `<path d="M7 8h10v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" ${A}/><path d="M7 8h10v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM9 8V6h6v2M12 6V3M10 3h4M12 11v5"/>`,
  bouteille_mer: `<path d="M9.5 2h5v3l2 3v12a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V8l2-3z" ${A}/><path d="M9.5 2h5v3l2 3v12a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V8l2-3zM10 12h4v5h-4z"/>`,
  ile_secrete: `<path d="M5 15.5c1.5-3 4-4.5 7-4.5s5.5 1.5 7 4.5" ${A}/><path d="M3 18c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M5 15.5c1.5-3 4-4.5 7-4.5s5.5 1.5 7 4.5M10 4.5a2.5 2.5 0 1 1 3.5 2.3c-.9.4-1.5 1-1.5 2v.7"/>`,

  // ---- Saisons, météo, événements, succès ----
  printemps: `<circle cx="12" cy="10" r="2.5" ${A}/><path d="M12 7.5a2.5 2.5 0 1 1 2.4 1.7M14.4 9.2a2.5 2.5 0 1 1-.9 3M13.5 12.2a2.5 2.5 0 1 1-3 0M10.5 12.2a2.5 2.5 0 1 1-.9-3M9.6 9.2A2.5 2.5 0 1 1 12 7.5M12 12.5V21M12 17c-2-2-4-2-5.5-1.5M12 18.5c2-2 4-2 5.5-1.5"/>`,
  ete: `<circle cx="12" cy="12" r="4.5" ${A}/><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>`,
  automne: `<path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15z" ${A}/><path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15zM3 21l9-9M9.5 14.5h4M12 12V8"/>`,
  hiver: `<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2 2M12 2l2 2M12 22l-2-2M12 22l2-2M3.3 7l.7 2.7M3.3 7L6 6.3M20.7 17l-.7-2.7M20.7 17l-2.7.7M3.3 17L6 17.7M3.3 17l.7-2.7M20.7 7l-2.7-.7M20.7 7l-.7 2.7"/>`,
  soleil: `<circle cx="12" cy="12" r="4.5" ${A}/><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>`,
  nuageux: `<path d="M7 19h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 10.5 4.3 4.3 0 0 0 7 19z" ${A}/><path d="M7 19h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 10.5 4.3 4.3 0 0 0 7 19z"/>`,
  pluie: `<path d="M7 15h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 6.5 4.3 4.3 0 0 0 7 15z" ${A}/><path d="M7 15h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 6.5 4.3 4.3 0 0 0 7 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3"/>`,
  tempete: `<path d="M7 14h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 5.5 4.3 4.3 0 0 0 7 14z" ${A}/><path d="M7 14h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 5.5 4.3 4.3 0 0 0 7 14zM13 14l-3 4h4l-3 4"/>`,
  maree: `<path d="M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0v6H2z" ${A}/><path d="M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><rect x="9" y="5" width="3" height="6" rx="1"/><path d="M15 9l3-2 1 3z"/>`,
  fete_mer: `<path d="M5 6.3l1.5 5 1.6-4.4M11 7.2l1 5 1-5M16 6.8l1.6 4.4 1.4-5" ${A}/><path d="M2 5c6 3 14 3 20 0M5 6.3l1.5 5 1.6-4.4M11 7.2l1 5 1-5M16 6.8l1.6 4.4 1.4-5M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>`,
  vent_frais: `<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8a2.5 2.5 0 1 1-2.5 2.5"/>`,
  sponsor: `<path d="M4 10h16v4H4z" ${A}/><rect x="3" y="7" width="18" height="4" rx="1"/><path d="M5 11v10h14V11M12 7v14M12 7c-1.5-3-6-3.5-6-1s4 1 6 1M12 7c1.5-3 6-3.5 6-1s-4 1-6 1"/>`,
  trophee: `<path d="M7 3h10v5a5 5 0 0 1-10 0z" ${A}/><path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4M12 13v4M8 21h8l-1-4H9z"/>`,

  // ---- Automatisation ----
  benevoles: `<circle cx="9" cy="6.5" r="3" ${A}/><circle cx="9" cy="6.5" r="3"/><path d="M3.5 21v-3.5A5.5 5.5 0 0 1 9 12a5.5 5.5 0 0 1 5.5 5.5V21" ${A}/><path d="M3.5 21v-3.5A5.5 5.5 0 0 1 9 12a5.5 5.5 0 0 1 5.5 5.5V21"/><circle cx="17" cy="8" r="2.3"/><path d="M16.5 12.5a4.5 4.5 0 0 1 4.5 4.5v4"/>`,
  local_repos: `<path d="M3 11l9-7 9 7" /><path d="M5 10v11h14V10" ${A}/><path d="M5 10v11h14V10M9.5 21v-5h5v5"/><path d="M16 4.5V7"/>`,
  reserve: `<path d="M4 8h16l-1.5 12.5a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5z" ${A}/><path d="M4 8h16l-1.5 12.5a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5zM2.5 8h19M9 4h6v4M9.5 12v6M14.5 12v6"/>`,
  aspirateur: `<circle cx="7" cy="18.5" r="2.5"/><circle cx="17" cy="18.5" r="2.5"/><rect x="5" y="9" width="11" height="7" rx="2" ${A}/><rect x="5" y="9" width="11" height="7" rx="2"/><path d="M16 12h3l2 4M9 9V5h6"/>`,
  cribleuse: `<circle cx="6" cy="18.5" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><rect x="3" y="8" width="18" height="7" rx="1.5" ${A}/><rect x="3" y="8" width="18" height="7" rx="1.5"/><path d="M7 8v7M11 8v7M15 8v7M19 8v7"/>`,
  carburant: `<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16" ${A}/><path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h14M8 7h4M15 10h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V9l-3-3"/>`,
  energie: `<path d="M13 2L4 14h7l-1 8 9-12h-7z" ${A}/><path d="M13 2L4 14h7l-1 8 9-12h-7z"/>`,

  // ---- Outils de la Grande Île et de l'Île aux Mouettes ----
  tamis: `<circle cx="12" cy="11" r="7" ${A}/><circle cx="12" cy="11" r="7"/><path d="M7 8h10M5.5 11h13M7 14h10M10 4.5v13M14 4.5v13M3 11h2M19 11h2"/>`,
  aspirateur_dos: `<rect x="3" y="4" width="8" height="12" rx="2.5" ${A}/><rect x="3" y="4" width="8" height="12" rx="2.5"/><path d="M11 9c4 0 5 2 5 5v4M13.5 18h5l1.5 2.5h-8z"/>`,
  bottes: `<path d="M5 3h5v11l3 2.5v4.5H5z" ${A}/><path d="M5 3h5v11l3 2.5v4.5H5zM5 17h8M14 3h4v10l2.5 2v6H14"/>`,
  baudrier: `<path d="M5 9c2 2 5 3 7 3s5-1 7-3" ${A}/><path d="M5 9c2 2 5 3 7 3s5-1 7-3M7 11l-1 9M17 11l1 9M12 12v3"/><circle cx="12" cy="17.5" r="2.5"/><path d="M12 2v7"/>`,
  // ---- Automatisation de la Grande Île ----
  camion: `<rect x="2" y="7" width="12" height="9" rx="1" ${A}/><path d="M2 7h12v9H2zM14 10h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/>`,
  bateau_collecteur: `<path d="M4 14h16l-2 5H6z" ${A}/><path d="M4 14h16l-2 5H6zM9 14V9h6v5M1.5 12l4 2M22.5 12l-4 2"/><path d="M2 21.5c1.5 0 2-.8 3.5-.8s2 .8 3.5.8 2-.8 3.5-.8 2 .8 3.5.8 2-.8 3.5-.8"/>`,
  drone: `<rect x="9" y="10" width="6" height="4" rx="1" ${A}/><rect x="9" y="10" width="6" height="4" rx="1"/><path d="M9 11L5 7M15 11l4-4M9 13l-4 4M15 13l4 4"/><circle cx="5" cy="7" r="2.5"/><circle cx="19" cy="7" r="2.5"/><circle cx="5" cy="17" r="2.5"/><circle cx="19" cy="17" r="2.5"/>`,
  robot: `<rect x="6" y="6" width="12" height="9" rx="2" ${A}/><rect x="6" y="6" width="12" height="9" rx="2"/><circle cx="10" cy="10.5" r="1.2"/><circle cx="14" cy="10.5" r="1.2"/><path d="M12 6V3M4 21h16M6 15v6M18 15v6"/>`,
  bornes_recharge: `<rect x="7" y="7" width="8" height="14" rx="1.5" ${A}/><rect x="7" y="7" width="8" height="14" rx="1.5"/><path d="M11.5 10l-2 4h3l-2 4M15 11h2a2 2 0 0 1 2 2v3M5 3h12"/>`,
  centrale_solaire: `<path d="M3 15l3-9h12l3 9z" ${A}/><path d="M3 15l3-9h12l3 9zM4.5 10.5h15M10 6l-1 9M14 6l1 9M12 15v6M8 21h8"/>`,
  usine_recyclage: `<path d="M3 21V11l5 3V11l5 3V8h3l1 3h4v10z" ${A}/><path d="M3 21V11l5 3V11l5 3V8h3l1 3h4v10zM2 21h20"/><path d="M10.5 17.5a1.8 1.8 0 1 0 3 0"/>`,
  vente_automatique: `<path d="M3 7h11v9H3z" ${A}/><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/><path d="M8.5 9.5v4M7 10.5h2.5a1 1 0 0 1 0 2H7"/>`,

  // ---- Voyage ----
  bateau: `<path d="M3 15h18l-2.5 5H5.5z" ${A}/><path d="M3 15h18l-2.5 5H5.5zM12 3v12M12 4l6 9h-6M12 6l-5 7h5"/><path d="M2 21.5c1.5 0 2-.8 3.5-.8s2 .8 3.5.8 2-.8 3.5-.8 2 .8 3.5.8 2-.8 3.5-.8"/>`,
  radar: `<circle cx="12" cy="12" r="9" ${A}/><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12l6-6"/><circle cx="16.5" cy="9" r="1.2"/>`,
  carte: `<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5z" ${A}/><path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5zM9 3.5v14.5M15 6v14.5"/>`,

  // ---- Interface ----
  fermer: `<path d="M6 6l12 12M18 6L6 18"/>`,
  verrou: `<rect x="5" y="10.5" width="14" height="10.5" rx="2" ${A}/><rect x="5" y="10.5" width="14" height="10.5" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3M12 14.5v3"/>`,
  coche: `<path d="M5 12.5l4.5 4.5L19 7.5"/>`,
  fleche: `<path d="M5 12h14M13 6l6 6-6 6"/>`,
  etoile: `<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" ${A}/><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>`,
  boutique: `<path d="M4 9.5V20h16V9.5" ${A}/><path d="M3 9.5l2-5.5h14l2 5.5a2.5 2.5 0 0 1-4.5 1.5 2.5 2.5 0 0 1-4.5 0 2.5 2.5 0 0 1-4.5 0A2.5 2.5 0 0 1 3 9.5zM4 11v9h16v-9M10 20v-5h4v5"/>`,
  outils: `<path d="M14.5 6.5a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9a4 4 0 0 1-2-2z" ${A}/><path d="M14.5 6.5a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9a4 4 0 0 1 5-5l-2.5 2.5.5 2 2 .5 2.5-2.5"/>`,
  recyclage: `<path d="M7 19H4.5l3.5-6M17 19h2.5L16 13M9.5 6.5L12 2.5l2.5 4M8 13l-1.5-2.5M16 13l1.5-2.5M12 2.5l3.5 6M7.5 19h9"/>`,
  qualite: `<path d="M3 17l5-6 4 4 3-3 6 5z" ${A}/><rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M3 17l5-6 4 4 3-3 6 5"/><circle cx="16" cy="8.5" r="1.5"/>`,
  son: `<path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" ${A}/><path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>`,
  info: `<circle cx="12" cy="12" r="9" ${A}/><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>`,
};

// Articles qui partagent un dessin.
const ALIAS = {
  baskets: 'chaussure', chaussures_trail: 'chaussure', montre: 'chrono', chronometre: 'chrono',
  fete_plage: 'fete', fete_mouettes: 'fete', cabane_asso: 'local_repos', atelier_meca: 'outils', mecaniciens: 'outils',
};

/** Balise SVG d'une icône. `classe` s'ajoute à la classe « icone ». */
export function icone(id, classe = '') {
  const d = DESSINS[id] ?? DESSINS[ALIAS[id]] ?? DESSINS.info;
  return `<svg class="icone ${classe}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
}

export const IDS_ICONES = [...Object.keys(DESSINS), ...Object.keys(ALIAS)];
