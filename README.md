# Clean Island

Jeu incrémental de nettoyage de plages en 3D : ramasse les déchets, vends-les au
kiosque, achète de meilleurs outils, recrute des bénévoles… et nettoie trois îles.

## Installer le jeu sur Windows (.exe)

Sur la page **Releases** du dépôt GitHub, télécharge l'un des deux fichiers de la
dernière version :

- **`Clean-Island-Installation-<version>.exe`** : installe le jeu (raccourcis sur le
  bureau et dans le menu Démarrer, désinstallation par les Paramètres de Windows).
- **`Clean-Island-Portable-<version>.exe`** : se lance directement, sans installation.

La partie est sauvegardée dans le dossier de données de Windows
(`%APPDATA%\Clean Island`), avec une copie de secours.

**Avertissement de Windows** : le jeu n'est pas signé (un certificat de signature
coûte cher). Windows peut afficher « Windows a protégé votre ordinateur » : clique sur
**Informations complémentaires → Exécuter quand même**. Si **Smart App Control** est
activé, il peut bloquer complètement le .exe : utilise alors la version navigateur
ci-dessous.

## Jouer (dans ton navigateur)

### 1. Une seule fois : installer Node.js

Télécharge la version **LTS** sur <https://nodejs.org> et installe-la (options par
défaut).

### 2. Une seule fois : récupérer le jeu

- Avec Git :
  ```
  git clone https://github.com/Naledaxx/Clean-Island-.git
  ```
- Ou sur la page GitHub du dépôt : bouton vert **Code → Download ZIP**, puis
  décompresse le dossier.

(Le dépôt est privé : il faut avoir été invité dessus pour le voir.)

### 3. Lancer le jeu

- **Windows** : double-clique sur **`Jouer.bat`** dans le dossier du jeu.
  La première fois, il installe le moteur 3D (environ 25 Mo), puis ouvre le jeu.
- **Ou, sur n'importe quel PC**, dans un terminal ouvert dans le dossier du jeu :
  ```
  npm install --omit=dev
  npm run jouer
  ```

Le jeu s'ouvre dans ton navigateur à l'adresse
`http://127.0.0.1:8080/src/rendu/index.html`. **Laisse la fenêtre noire ouverte**
pendant que tu joues (c'est le petit serveur du jeu). Pour arrêter : **Ctrl+C**.

Le serveur ne fonctionne que sur ton PC (127.0.0.1) : personne d'autre ne peut s'y
connecter depuis Internet ou le réseau.

### Ta partie

- Sauvegarde automatique, dans le navigateur que tu utilises, sur ce PC.
- Pour la garder ailleurs : écran de pause (Échap) → **Exporter** (fichier `.json`),
  puis **Importer** sur l'autre PC ou navigateur.

### Commandes

| Touche | Action |
|---|---|
| Souris | regarder |
| Z Q S D / W A S D | se déplacer (Maj : courir) |
| Clic gauche | ramasser le déchet visé |
| 1 à 5 / molette | changer d'objet |
| B | kiosque : vendre tes déchets, acheter |
| M | carte des îles · E : monter dans le bateau (au bout du quai) |
| J | succès |
| T | écrire à l'équipe (multijoueur) |
| Échap | pause, réglages, sauvegarde |
| F11 | plein écran (ou bouton « Plein écran » sur l'écran de pause) |

### Un problème ?

- **« npm n'est pas reconnu »** : Node.js n'est pas installé, ou la fenêtre a été
  ouverte avant l'installation (ferme-la et rouvre-la).
- **« L'exécution de scripts est désactivée »** (PowerShell) : utilise `Jouer.bat`, ou
  l'Invite de commandes (cmd) au lieu de PowerShell.
- **Le jeu est lent** : choisis la qualité **Basse** sur l'écran d'accueil.
- **Le port 8080 est déjà pris** : le jeu choisit tout seul le suivant (8081…) et
  affiche la bonne adresse.

## Jouer à plusieurs (2 à 4 joueurs, en coopération)

Un joueur **héberge** la partie sur son PC (il est « l'hôte »), les autres la
**rejoignent**. Tout le monde nettoie les mêmes îles : les stocks de déchets,
l'automatisation, l'association, le bateau, la saison et la météo sont communs ;
capsules, outils, équipement et valorisations restent à chacun. L'argent des ventes
communes (réserve, vente automatique) est partagé à parts égales.

Ta partie solo n'est jamais touchée : la partie multijoueur a sa propre sauvegarde,
gardée **sur le PC de l'hôte**.

### Héberger (version .exe seulement)

1. Écran d'accueil → **Héberger une partie**, choisis ton pseudo et :
   - **Reprendre la partie multijoueur** (ou en commencer une s'il n'y en a pas) ;
   - **Nouvelle partie** (tout le monde commence au village) ;
   - **Partir de ma partie solo** (copiée : ta partie solo reste intacte).
2. **Lancer la partie.** Le jeu affiche l'adresse à donner à tes amis, par exemple
   `192.168.1.20:4747`.
3. **Pare-feu de Windows** : s'il affiche « Le Pare-feu Windows a bloqué certaines
   fonctionnalités », coche **Réseaux privés** puis **Autoriser l'accès**. Sinon
   personne ne pourra se connecter.
4. **Entrer dans la partie.** Écran de pause (Échap) : liste des joueurs, **Quitter la
   partie** (elle continue pour les autres) ou **Arrêter la partie** (pour tout le
   monde ; elle est sauvegardée).

Tant que l'hôte joue, les bénévoles et machines travaillent ; quand il arrête, la
partie est sauvegardée, et au redémarrage le temps passé est rattrapé (avec un
plafond, comme en solo).

### Rejoindre (.exe ou navigateur)

Écran d'accueil → **Rejoindre une partie**, ton pseudo, et l'adresse donnée par
l'hôte. **Tout le monde doit avoir la même version du jeu** (sinon le jeu le dit).

Si tu quittes, tu gardes tout : en revenant depuis le **même PC** (et le même
navigateur), tu retrouves ta progression. L'hôte peut **retirer** un joueur absent
(bouton « Retirer » dans l'écran de pause) pour libérer sa place : ce joueur perd ses
capsules et ses outils, mais ce qu'il a fait pour l'équipe reste.

### Pendant la partie

- **T** : écrire à l'équipe (Entrée pour envoyer, Échap pour annuler).
- En haut à gauche : nombre de joueurs et **latence** (ms ; jaune au-dessus de 120,
  rouge au-dessus de 300).
- Le journal en bas à gauche annonce les arrivées, les achats importants et les
  événements.

### Jouer à distance (pas sur la même box)

L'adresse `192.168…` ne marche que **sur le même réseau** (même box ou même Wi-Fi).
Pour jouer avec des amis ailleurs, deux solutions :

1. **Un VPN de jeu (le plus simple et le plus sûr)** : **Tailscale**
   (<https://tailscale.com>) ou **ZeroTier** (<https://www.zerotier.com>), gratuits pour
   un usage perso. Chacun l'installe et rejoint le même réseau (Tailscale : l'hôte
   invite ses amis dans son « tailnet » ; ZeroTier : tout le monde entre le même
   identifiant de réseau). L'hôte donne alors son adresse Tailscale (`100.x.y.z`) ou
   ZeroTier, suivie de `:4747`, par exemple `100.101.102.103:4747`. Rien n'est ouvert
   sur Internet. **Si la connexion échoue** : Windows voit parfois ce réseau comme
   « public » ; sur l'alerte du pare-feu, coche aussi **Réseaux publics** (ou, dans
   « Pare-feu Windows → Autoriser une application », coche Clean Island pour les deux).
2. **Ouvrir un port sur la box de l'hôte** (plus technique) : dans l'interface de la
   box, rediriger le port **TCP 4747** vers l'adresse locale du PC de l'hôte
   (`192.168…`), puis donner aux amis l'**adresse IP publique** de la box (par exemple
   sur <https://ifconfig.me>) suivie de `:4747`. Attention : la partie est alors
   joignable par n'importe qui sur Internet qui connaît l'adresse. Le serveur vérifie
   tout ce qu'il reçoit et accepte 4 joueurs au plus, mais **ferme la redirection
   quand vous avez fini de jouer**.

### Tester le multijoueur sur un seul PC

- **Le .exe héberge, le navigateur rejoint** : dans le .exe, **Héberger une partie**
  puis **Entrer dans la partie** ; ensuite double-clique sur `Jouer.bat` et, dans le
  navigateur, **Rejoindre une partie** avec un autre pseudo et l'adresse
  `127.0.0.1:4747`. Deux joueurs dans la même partie, sans second PC (le pare-feu et le
  réseau ne sont pas testés ainsi).

- **Navigateur, 2 à 4 joueurs d'un coup** (dans le dossier du jeu) :
  ```
  npm run test-multi -- --joueurs=3
  ```
  Ouvre un onglet par joueur (Alex, Bo, Cy, Dana), chacun avec son propre profil, dans
  une partie de test neuve (`parties/test-multi.json` ; `--garder` pour la reprendre).
  Sépare les onglets en fenêtres côte à côte : un onglet caché est mis en pause par le
  navigateur.
- **Serveur seul** : `npm run serveur` (port 4747 ; options `--nouvelle`, `--port=…`,
  `--sauvegarde=…`, `--solo=ma-partie.json`) ; les joueurs utilisent **Rejoindre**.
- **Héberger depuis le .exe avant de publier une version** : une fois la branche
  envoyée sur GitHub, onglet **Actions** du dépôt → **Publier le .exe Windows** →
  **Run workflow** → choisir la branche. À la fin (≈ 10 min), en bas de la page de
  l'exécution, **Artifacts → clean-island-windows** contient les deux .exe (rien n'est
  publié). Lance la version portable, **Héberger une partie**, puis rejoins-la depuis
  un autre PC du réseau, ou sur le même PC avec la version navigateur
  (`npm run jouer` → **Rejoindre** → `127.0.0.1:4747`).

### Un problème en multijoueur ?

- **« Connexion impossible »** : vérifie l'adresse et le port, que l'hôte a bien lancé
  la partie, et le pare-feu de son PC (étape 3 ci-dessus). Avec un VPN, vérifie que
  les deux PC y sont connectés.
- **« Version différente »** : installez tous la même version (page Releases).
- **« La partie est complète »** : 4 joueurs au plus ; l'hôte peut retirer un absent.
- **« L'hôte ne répond plus »** : l'hôte a arrêté la partie, ou le réseau est coupé.
  Ta progression est gardée par l'hôte : **Se reconnecter** quand il est revenu.

## Développement

Voir `CLAUDE.md` (règles du projet). Commandes : `npm install`, `npm run dev`
(version Electron, mode développeur), `npm test`, `npm run sons`, `npm run simuler`,
`npm run serveur` et `npm run test-multi` (multijoueur).

### Publier une nouvelle version (.exe)

1. Changer `"version"` dans `package.json` (ex. `1.0.1`) et faire un commit.
2. Créer et envoyer le tag correspondant :
   ```
   git tag v1.0.1
   git push origin v1.0.1
   ```
3. GitHub Actions (`.github/workflows/publier.yml`) construit le jeu sur Windows,
   lance les tests et publie l'installateur et la version portable dans **Releases**.

`npm run dist` construit le .exe en local (sur un PC Windows).
