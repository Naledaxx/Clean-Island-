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
| Échap | pause, réglages, sauvegarde |

### Un problème ?

- **« npm n'est pas reconnu »** : Node.js n'est pas installé, ou la fenêtre a été
  ouverte avant l'installation (ferme-la et rouvre-la).
- **« L'exécution de scripts est désactivée »** (PowerShell) : utilise `Jouer.bat`, ou
  l'Invite de commandes (cmd) au lieu de PowerShell.
- **Le jeu est lent** : choisis la qualité **Basse** sur l'écran d'accueil.
- **Le port 8080 est déjà pris** : le jeu choisit tout seul le suivant (8081…) et
  affiche la bonne adresse.

## Développement

Voir `CLAUDE.md` (règles du projet). Commandes : `npm install`, `npm run dev`
(version Electron, mode développeur), `npm test`, `npm run sons`, `npm run simuler`.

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
