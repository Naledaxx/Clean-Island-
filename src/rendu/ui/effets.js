// Effets d'interface (couche #effets, au-dessus du HUD et des menus) :
// déchets qui s'envolent vers l'inventaire, confettis, étincelles.
// Animations Web Animations API ; style dans style.css. Purement visuel.

import { icone } from './icones.js';
import { PALETTE } from '../theme.js';

const couche = () => document.getElementById('effets');
const CONFETTIS = [PALETTE.jaune, PALETTE.orange, PALETTE.vert, PALETTE.bleuVif, PALETTE.blancCasse, PALETTE.lagon];

function centre(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Une petite icône de déchet vole de (x, y) jusqu'à l'élément cible (case d'inventaire). */
export function envolerVers(x, y, cibleEl, couleur, delai = 0) {
  if (!cibleEl) return;
  const fin = centre(cibleEl);
  const el = document.createElement('div');
  el.className = 'vol-dechet';
  el.style.color = couleur;
  el.innerHTML = icone('dechet');
  couche().appendChild(el);
  // Trajectoire en arc : monte un peu puis plonge vers la case.
  const mx = (x + fin.x) / 2 + (Math.random() - 0.5) * 120;
  const my = Math.min(y, fin.y) - 80 - Math.random() * 60;
  const anim = el.animate([
    { transform: `translate(${x}px, ${y}px) scale(0.6) rotate(0deg)`, opacity: 0 },
    { transform: `translate(${x}px, ${y - 10}px) scale(1.1) rotate(-20deg)`, opacity: 1, offset: 0.12 },
    { transform: `translate(${mx}px, ${my}px) scale(1) rotate(160deg)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${fin.x}px, ${fin.y}px) scale(0.45) rotate(360deg)`, opacity: 0.9 },
  ], { duration: 620 + Math.random() * 120, delay: delai, easing: 'cubic-bezier(0.45, 0, 0.55, 1)', fill: 'backwards' });
  anim.onfinish = () => {
    el.remove();
    cibleEl.classList.remove('recoit');
    void cibleEl.offsetWidth;
    cibleEl.classList.add('recoit');
  };
}

/** Pluie de confettis depuis le haut de l'écran (paliers, île propre). */
export function confettis(nombre = 60) {
  const l = window.innerWidth;
  for (let i = 0; i < nombre; i++) {
    const el = document.createElement('i');
    el.className = 'confetti';
    el.style.background = CONFETTIS[i % CONFETTIS.length];
    couche().appendChild(el);
    const x0 = l * (0.15 + Math.random() * 0.7);
    const dx = (Math.random() - 0.5) * 300;
    const h = window.innerHeight;
    const rot = (Math.random() - 0.5) * 1440;
    el.animate([
      { transform: `translate(${x0}px, -20px) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${x0 + dx * 0.6}px, ${h * 0.55}px) rotate(${rot * 0.6}deg)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${x0 + dx}px, ${h + 20}px) rotate(${rot}deg)`, opacity: 0 },
    ], { duration: 1800 + Math.random() * 1400, delay: Math.random() * 350, easing: 'cubic-bezier(0.25, 0.4, 0.6, 1)', fill: 'backwards' })
      .onfinish = () => el.remove();
  }
}

/** Gerbe d'étincelles (petites capsules) autour d'un point {x, y} ou d'un élément : achat. */
export function etincelles(depuis, nombre = 12) {
  if (!depuis) return;
  const { x, y } = depuis instanceof Element ? centre(depuis) : depuis;
  for (let i = 0; i < nombre; i++) {
    const el = document.createElement('div');
    el.className = 'etincelle';
    el.innerHTML = icone(i % 3 === 0 ? 'etoile' : 'capsule');
    couche().appendChild(el);
    const a = (i / nombre) * Math.PI * 2 + Math.random() * 0.4;
    const d = 40 + Math.random() * 50;
    el.animate([
      { transform: `translate(${x}px, ${y}px) scale(0.4)`, opacity: 1 },
      { transform: `translate(${x + Math.cos(a) * d}px, ${y + Math.sin(a) * d - 20}px) scale(1)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${x + Math.cos(a) * d * 1.2}px, ${y + Math.sin(a) * d + 30}px) scale(0.6)`, opacity: 0 },
    ], { duration: 650 + Math.random() * 200, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }).onfinish = () => el.remove();
  }
}

/** Fait « flasher » un élément (carte achetée, solde dépensé). */
export function flash(el, classe = 'flash') {
  if (!el) return;
  el.classList.remove(classe);
  void el.offsetWidth;
  el.classList.add(classe);
}
