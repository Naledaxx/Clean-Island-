// Outils d'interface communs : icônes déclarées dans le HTML (data-icone)
// et infobulles (data-infobulle) pour les menus, où la souris est libre.

import { icone } from './icones.js';

/** Remplace chaque <span data-icone="id"> par l'icône SVG correspondante. */
export function remplirIcones(racine = document) {
  for (const el of racine.querySelectorAll('[data-icone]')) {
    el.outerHTML = icone(el.dataset.icone);
  }
}

/** Infobulle unique qui suit la souris au-dessus des éléments [data-infobulle]. */
export function activerInfobulles() {
  const bulle = document.getElementById('infobulle');
  let cible = null;

  function placer(x, y) {
    const m = 14;
    const r = bulle.getBoundingClientRect();
    let gx = x + m, gy = y + m;
    if (gx + r.width > window.innerWidth - 6) gx = x - r.width - m;
    if (gy + r.height > window.innerHeight - 6) gy = y - r.height - m;
    bulle.style.left = `${Math.max(6, gx)}px`;
    bulle.style.top = `${Math.max(6, gy)}px`;
  }

  document.addEventListener('mouseover', (e) => {
    if (document.pointerLockElement) return;
    const el = e.target.closest?.('[data-infobulle]');
    if (el === cible) return;
    cible = el;
    if (!el) { bulle.classList.remove('visible'); return; }
    bulle.textContent = el.dataset.infobulle;
    bulle.classList.add('visible');
    placer(e.clientX, e.clientY);
  });
  document.addEventListener('mousemove', (e) => {
    if (cible) placer(e.clientX, e.clientY);
  });
  const cacher = () => { cible = null; bulle.classList.remove('visible'); };
  document.addEventListener('pointerlockchange', cacher);
  document.addEventListener('mousedown', cacher);
}
