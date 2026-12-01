// Interface du multijoueur : menu « Héberger » / « Rejoindre » sur l'écran d'accueil,
// puis, pendant une partie, salle d'attente (écran de pause), journal en direct, chat
// (touche T), joueurs et latence dans le HUD. Ne modifie jamais l'état du jeu.
//
// Une partie multijoueur s'ouvre en rechargeant la page avec ?multi=<adresse>&pseudo=…
// (le jeu solo et sa sauvegarde ne sont jamais touchés).

const $ = (id) => document.getElementById(id);
const echapper = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lireLocal = (cle, defaut = '') => { try { return localStorage.getItem(cle) ?? defaut; } catch { return defaut; } };
const ecrireLocal = (cle, v) => { try { localStorage.setItem(cle, v); } catch { /* non mémorisé */ } };

/** Paramètres de la partie multijoueur demandée dans l'adresse de la page, ou null (solo). */
export function partieDemandee() {
  const p = new URLSearchParams(location.search);
  const adresse = p.get('multi');
  if (!adresse) return null;
  return { adresse, pseudo: (p.get('pseudo') ?? '').slice(0, 16) || 'Joueur', hote: p.get('hote') === '1', profil: p.get('profil') ?? '' };
}

function ouvrirPartie({ adresse, pseudo, hote = false }) {
  const q = new URLSearchParams({ multi: adresse, pseudo, ...(hote ? { hote: '1' } : {}) });
  const profil = new URLSearchParams(location.search).get('profil');
  if (profil) q.set('profil', profil); // tests : plusieurs joueurs sur le même PC
  location.href = `${location.pathname}?${q}`;
}

/** Écran d'accueil du jeu solo : boutons « Héberger » (application) et « Rejoindre ». */
export function brancherMenuMulti() {
  const fenetre = $('multi');
  const peutHeberger = Boolean(window.plateforme?.multi);
  $('multi-heberger').classList.toggle('cache', !peutHeberger);
  let mode = 'rejoindre';
  let lance = null; // { port, adresses } une fois la partie hébergée

  function ouvrir(m) {
    mode = m;
    lance = null;
    $('multi-titre').textContent = m === 'heberger' ? 'Héberger une partie' : 'Rejoindre une partie';
    $('multi-sous-titre').textContent = m === 'heberger' ? 'Ton PC accueille la partie, jusqu\'à 4 joueurs' : 'Connecte-toi à la partie d\'un ami';
    $('multi-form-rejoindre').classList.toggle('cache', m !== 'rejoindre');
    $('multi-form-heberger').classList.toggle('cache', m !== 'heberger');
    $('multi-resultat').classList.add('cache');
    $('multi-erreur').textContent = '';
    $('multi-valider').textContent = m === 'heberger' ? 'Lancer la partie' : 'Rejoindre';
    $('multi-pseudo').value = lireLocal('ci-pseudo');
    $('multi-adresse').value = lireLocal('ci-adresse');
    fenetre.classList.remove('cache');
    $('multi-pseudo').focus();
  }
  const fermer = () => fenetre.classList.add('cache');

  async function valider() {
    const pseudo = $('multi-pseudo').value.replace(/[<>]/g, '').trim().slice(0, 16);
    if (!pseudo) { $('multi-erreur').textContent = 'Choisis un pseudo.'; return; }
    ecrireLocal('ci-pseudo', pseudo);
    if (mode === 'rejoindre') {
      const adresse = $('multi-adresse').value.trim();
      if (!adresse) { $('multi-erreur').textContent = 'Entre l\'adresse donnée par l\'hôte.'; return; }
      ecrireLocal('ci-adresse', adresse);
      ouvrirPartie({ adresse, pseudo });
      return;
    }
    if (lance) { ouvrirPartie({ adresse: `127.0.0.1:${lance.port}`, pseudo, hote: true }); return; }
    $('multi-valider').disabled = true;
    $('multi-erreur').textContent = '';
    const choix = document.querySelector('input[name="multi-mode"]:checked')?.value ?? 'reprendre';
    const r = await window.plateforme.multi.heberger({ mode: choix });
    $('multi-valider').disabled = false;
    if (!r?.ok) { $('multi-erreur').textContent = r?.erreur ?? 'Impossible de lancer la partie.'; return; }
    lance = r;
    const reseau = r.adresses.reseau.length ? r.adresses.reseau : [r.adresses.local];
    $('multi-resultat').innerHTML = `
      <span class="petit">Adresse à donner à tes amis :</span>
      ${reseau.map((a) => `<span class="adresse">${echapper(a)}</span>`).join('')}
      <div class="conseil"><b>Si Windows affiche « Le Pare-feu Windows a bloqué certaines fonctionnalités »</b> :
        coche <b>Réseaux privés</b> (et aussi <b>Réseaux publics</b> si vous passez par Tailscale ou ZeroTier), puis clique sur
        <b>Autoriser l'accès</b>. Sinon tes amis ne pourront pas se connecter.
        Tes amis doivent être sur le même réseau (même box), ou utiliser un VPN comme Tailscale (voir le README).</div>
      <div class="conseil"><b>Pour tester seul</b> : ouvre aussi la version navigateur (Jouer.bat) sur ce PC,
        puis <b>Rejoindre une partie</b> avec l'adresse <b>127.0.0.1:${echapper(String(r.port))}</b>.</div>`;
    $('multi-resultat').classList.remove('cache');
    $('multi-form-heberger').classList.add('cache');
    $('multi-valider').textContent = 'Entrer dans la partie';
  }

  $('multi-heberger').addEventListener('click', () => ouvrir('heberger'));
  $('multi-rejoindre').addEventListener('click', () => ouvrir('rejoindre'));
  $('multi-fermer').addEventListener('click', fermer);
  $('multi-valider').addEventListener('click', valider);
  fenetre.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); valider(); }
    if (e.key === 'Escape') { e.preventDefault(); fermer(); }
    e.stopPropagation(); // les touches du jeu (B, M, ZQSD…) ne doivent pas réagir
  });
  return { get ouvert() { return !fenetre.classList.contains('cache'); }, fermer };
}

/**
 * Pendant une partie multijoueur : salle d'attente (écran de pause), journal, chat, latence.
 * `joueur` : pour libérer / reprendre la souris autour du chat.
 */
export function brancherPartieMulti({ moteur, demande, joueur }) {
  document.body.classList.add('multijoueur');
  $('multi-accueil').classList.add('cache');
  $('partie').classList.add('cache'); // export / import / nouvelle partie : seulement en solo
  $('multi-salle').classList.remove('cache');
  $('multi-boite').classList.remove('cache');
  $('journal-multi').classList.remove('cache');
  $('multi-salle-adresse').textContent = demande.hote ? '(tu héberges)' : `(${demande.adresse})`;
  $('multi-arreter').classList.toggle('cache', !(demande.hote && window.plateforme?.multi));

  function majJoueurs(liste) {
    // L'hôte peut retirer un joueur absent (sa place se libère) : deux clics pour confirmer.
    const retirable = (j) => moteur.hote && !j.connecte && j.id !== moteur.id;
    $('multi-salle-joueurs').innerHTML = liste.map((j) => `<li class="${j.connecte ? '' : 'absent'}">
      <span class="pastille j${j.couleur}"></span>${echapper(j.pseudo)}${j.id === moteur.id ? ' (toi)' : ''}
      <span class="petit">${j.connecte ? (j.ile ? echapper(nomIle(j.ile)) : '') : 'absent'}</span>
      ${retirable(j) ? `<button class="secondaire petit-bouton retirer" data-id="${echapper(j.id)}"
        data-infobulle="Libère sa place. Ses capsules et ses outils sont perdus ; ce qu'il a fait pour l'équipe reste.">Retirer</button>` : ''}</li>`).join('');
    const n = liste.filter((j) => j.connecte).length;
    $('multi-joueurs').textContent = `${n} joueur${n > 1 ? 's' : ''}`;
  }
  const nomsIles = {};
  const nomIle = (id) => nomsIles[id] ?? id;
  import('../../donnees/equilibrage.js').then(({ EQUILIBRAGE }) => {
    for (const [id, ile] of Object.entries(EQUILIBRAGE.iles)) nomsIles[id] = ile.nom;
    majJoueurs(moteur.joueurs);
  });
  majJoueurs(moteur.joueurs);
  moteur.surJoueurs(majJoueurs);
  $('multi-salle-joueurs').addEventListener('click', (e) => {
    const b = e.target.closest('button.retirer');
    if (!b) return;
    if (!b.classList.contains('confirmer')) { b.classList.add('confirmer'); b.textContent = 'Confirmer ?'; return; }
    b.disabled = true;
    moteur.retirerJoueur(b.dataset.id);
  });

  // Journal en direct et chat : les dernières lignes s'effacent toutes seules.
  function ligne(html, classe = '') {
    const div = document.createElement('div');
    div.className = `ligne ${classe}`;
    div.innerHTML = html;
    $('journal-lignes').appendChild(div);
    while ($('journal-lignes').children.length > 7) $('journal-lignes').firstChild.remove();
    setTimeout(() => div.classList.add('vieille'), 12000);
    setTimeout(() => div.remove(), 13500);
  }
  moteur.surJournal((m) => ligne(echapper(m.texte), 'systeme'));
  moteur.surChat((m) => ligne(`<b class="j${m.couleur}">${echapper(m.pseudo)}</b> : ${echapper(m.texte)}`));

  const saisie = $('chat-saisie');
  let chatOuvert = false;
  function ouvrirChat() {
    chatOuvert = true;
    saisie.classList.remove('cache');
    joueur.liberer();
    saisie.value = '';
    setTimeout(() => saisie.focus(), 0);
  }
  function fermerChat(envoyer) {
    if (envoyer && saisie.value.trim()) moteur.envoyerChat(saisie.value.trim());
    chatOuvert = false;
    saisie.classList.add('cache');
    saisie.blur();
    joueur.verrouiller();
  }
  saisie.addEventListener('keydown', (e) => {
    e.stopPropagation(); // rien ne bouge pendant qu'on écrit
    if (e.key === 'Enter') { e.preventDefault(); fermerChat(true); }
    if (e.key === 'Escape') { e.preventDefault(); fermerChat(false); }
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyT' && !chatOuvert && joueur.actif && !e.repeat) { e.preventDefault(); ouvrirChat(); }
  });

  // Latence (ping), mise à jour chaque seconde.
  setInterval(() => {
    const l = moteur.latence;
    const el = $('multi-ping');
    el.textContent = l === null ? '' : `· ${l} ms`;
    el.classList.toggle('lent', l !== null && l > 120);
    el.classList.toggle('tres-lent', l !== null && l > 300);
  }, 1000);

  // Quitter / arrêter ; connexion perdue.
  const versSolo = () => { location.href = location.pathname; };
  $('multi-quitter').addEventListener('click', () => { moteur.fermer(); versSolo(); });
  $('multi-arreter').addEventListener('click', async () => { moteur.fermer(); await window.plateforme?.multi?.arreter(); versSolo(); });
  $('multi-reconnecter').addEventListener('click', () => location.reload());
  $('multi-solo').addEventListener('click', versSolo);
  moteur.surDeconnexion(() => {
    $('multi-perdu-texte').textContent = 'L\'hôte ne répond plus (partie arrêtée, réseau coupé ou PC éteint). Ta partie est gardée par l\'hôte.';
    $('multi-perdu').classList.remove('cache');
    joueur.liberer();
  });

  return { get chatOuvert() { return chatOuvert; } };
}

/** Échec de connexion : message clair et retour possible au solo (le jeu ne démarre pas). */
export function afficherEchecConnexion(message) {
  $('multi-perdu').querySelector('h2').textContent = 'Connexion impossible';
  $('multi-perdu-texte').textContent = message;
  $('multi-perdu').classList.remove('cache');
  $('multi-reconnecter').addEventListener('click', () => location.reload());
  $('multi-solo').addEventListener('click', () => { location.href = location.pathname; });
}
