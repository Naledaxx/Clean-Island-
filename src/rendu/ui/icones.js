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

/** Balise SVG d'une icône. `classe` s'ajoute à la classe « icone ». */
export function icone(id, classe = '') {
  const d = DESSINS[id] ?? DESSINS.info;
  return `<svg class="icone ${classe}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
}

export const IDS_ICONES = Object.keys(DESSINS);
