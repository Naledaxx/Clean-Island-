// Plein écran : bouton de l'écran d'accueil / pause, et touche F11.
// - Application (Electron) : plein écran de la fenêtre (Échap ne le quitte pas, Échap =
//   pause) ; F11 est géré par la couche Electron ; le choix est retenu sur ce PC.
// - Navigateur : plein écran de la page (F11 reste celui du navigateur ; Échap le quitte,
//   c'est une règle des navigateurs).
// Réglage d'affichage propre au PC (localStorage), jamais dans la sauvegarde.

const CLE = 'ci-plein-ecran';
const memoriser = (v) => { try { localStorage.setItem(CLE, v ? '1' : '0'); } catch { /* non mémorisé */ } };
const memorise = () => { try { return localStorage.getItem(CLE) === '1'; } catch { return false; } };

export function brancherPleinEcran(bouton) {
  const fenetre = window.plateforme?.fenetre;
  let actif = false;
  const maj = (v) => {
    actif = v;
    bouton.classList.toggle('actif', v);
    bouton.textContent = v ? 'Quitter le plein écran' : 'Plein écran';
  };

  if (fenetre) {
    fenetre.surPleinEcran((v) => { maj(v); memoriser(v); });
    fenetre.pleinEcran(memorise() ? true : undefined).then(maj).catch(() => {});
    bouton.addEventListener('click', () => fenetre.pleinEcran(!actif).then(maj).catch(() => {}));
  } else {
    const dedans = () => Boolean(document.fullscreenElement);
    document.addEventListener('fullscreenchange', () => maj(dedans()));
    bouton.addEventListener('click', () => {
      if (dedans()) document.exitFullscreen?.().catch(() => {});
      else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    });
    if (!document.documentElement.requestFullscreen) bouton.classList.add('cache');
    maj(dedans());
  }
}
