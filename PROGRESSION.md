# Clean Island — état du projet (01/12/2026, après la v1.0.1)

Jeu incrémental 3D de nettoyage, vue à la première personne, Electron + Three.js, JavaScript pur, tout en français. Les règles complètes sont dans `CLAUDE.md`.

## 1. Dépôt et branches
- **Dépôt** : `Naledaxx/Clean-Island-` (privé). Branche de travail : `claude/plage-propre-incremental-game-kqaz23`.
- **`main` contient tout** : les PR #1 à #6 sont fusionnées (étapes 0 à 11, tapis de déchets, correctif des tests Windows, workflow à une seule release). Rien n'est sur la branche sans être dans `main`, sauf ce fichier une fois committé.
- Aucune PR ouverte. Tag `v1.0.1` (l'ancien `v1.0.0` a été supprimé).

## 2. Étapes
- **Terminées** : 0 à 11.
- **Étape 11** :
  - `package.json` en version **1.0.1** ;
  - electron-builder construit un installateur NSIS en français et une version portable (Windows x64), avec une icône île et palmier ;
  - mode développeur et F12 impossibles dans le `.exe` ;
  - le workflow `.github/workflows/publier.yml` s'exécute sur un tag `v*` : tests, construction, puis **une seule** release avec `gh release create` ;
  - release **v1.0.1** publiée : installateur 125 Mo, portable 114 Mo ;
  - **non signé** (avertissement SmartScreen ; Smart App Control peut bloquer) ;
  - le workflow corrigé (une seule release) n'a pas encore servi pour une nouvelle version.
- **À faire / proposé** :
  - modèles Blender (session séparée) ;
  - mode développeur pour la version navigateur (`Jouer-dev.bat` et panneau F4 : capsules, nettoyer l'île, tout débloquer, aller sur une île) : proposé, **en attente de ta réponse** ;
  - signature du `.exe` : non faite.

## 3. Règles codées (changements depuis le résumé précédent)
- Les règles de jeu sont inchangées : économie, 3 îles et 3 îles secrètes, 25 outils (dont 3 légendaires), 36 articles d'équipement et d'association, 10 paliers de valorisation, 13 articles d'automatisation, saisons, météo, événements, 27 succès.
- **Affichage des déchets** : un tapis fixe remplace la réapparition autour du joueur (voir §4). La saison et la marée ne changent plus le nombre de déchets visibles (elles changent toujours le ramassage).
- **Écarts avec CLAUDE.md** :
  - §8 dit encore « plus de déchets visibles en été et pendant une marée » : ce n'est plus vrai ;
  - §9 dit encore « réapparaître selon le stock » : le paragraphe « Tapis de déchets » le remplace ;
  - la date « 02/12/2026 » écrite dans CLAUDE.md pour le tapis est fausse (c'était le 01/12/2026) ;
  - durée simulée ≈ 17 h 18 (dernière mesure), contre ≈ 20 h visées ;
  - les îles secrètes n'ont pas de déchets.

## 4. Décisions demandées depuis le résumé précédent
- Étapes 9 et 10 validées. Étape 11 lancée, PR fusionnées, publication v1.0.1.
- **Tapis de déchets** : toute l'île est couverte, aucun déchet n'apparaît à côté du joueur, et la densité a été **triplée**. Il y a environ 40 000 tas sur le village, de 5 déchets chacun environ ; un tas rétrécit sous un petit outil.
- Release en double et tag `v1.0.0` supprimés par toi.

## 5. Code et fichiers clés
- `src/logique/` (pur, testable) : `etat`, `actions`, `automatisation`, `voyage`, `equipement`, `secrets`, `gestion`, `succes`, `sauvegarde`.
- `src/donnees/equilibrage.js` : toutes les valeurs.
- `src/rendu/` : `theme.js`, `style.css`, `ui/` (HUD, kiosque, carte, succès, icônes), `scene/`, `modeles/`, `audio.js`.
- `src/electron/` : fenêtre et sauvegardes.
- **Modifiés ou ajoutés récemment** :
  - `scene/dechets.js` (tapis réécrit) ;
  - `audio.js` et `tools/generer-sons.mjs` (14 sons et 4 musiques) ;
  - `package.json` (section `build`) ;
  - `build/icon.png` et `build/icone.svg`, `assets/icone.png` ;
  - `.github/workflows/publier.yml` ;
  - `tests/modeles.test.js` (chemins compatibles Windows) ;
  - `README.md` et `CREDITS.md`.

## 6. Commandes
- **Développer et tester** : `npm install` · `npm run dev` (F3 : galerie des modèles) · `npm test` (86 tests) · `npm run simuler` · `npm run sons`.
- **Jouer dans le navigateur** : `npm run jouer` ou `Jouer.bat`.
- **`.exe` en local** : `npm run dist`, sur Windows seulement (sous Linux, il faut Wine).
- **Nouvelle version** :
  1. changer `version`, puis fusionner dans `main` ;
  2. depuis un clone Git (`C:\GitHub\Clean-Island-git`) : `git pull`, `git tag vX.Y.Z`, `git push origin vX.Y.Z` ;
  3. récupérer le `.exe` dans **Releases** (ou dans les fichiers de l'exécution, onglet Actions).
- La session Claude ne peut pas envoyer de tag.

## 7. Multijoueur et modèles Blender
- **Multijoueur** :
  - existe : la préparation de l'architecture (état JSON, `appliquerAction` pure, hasard à graine, `moteur.js` où `envoyer` partira vers un serveur) ;
  - manque : serveur, réseau, comptes, synchronisation.
- **Modèles** : `MANIFEST.json` liste **73 modèles, tous « provisoire »**, avec 0 fichier `.glb`. Les fiches sont complètes (taille, origine, budget, couleurs, animations) et la procédure est dans CLAUDE.md §10.

## 8. Problèmes connus et points à surveiller
- `.exe` non signé : SmartScreen avertit, Smart App Control peut bloquer. Solution de repli : `Jouer.bat`.
- La sauvegarde du `.exe` et celle du navigateur sont séparées : passer par Exporter puis Importer.
- **Performances** : le tapis triplé fait environ 1 million de triangles sur le village ; la qualité « Basse » est aussi triplée. À surveiller sur un vieux PC.
- Durée de jeu ≈ 17 h, contre 20 h visées, encore plus courte avec les objets légendaires (non simulés).
- Les outils « rapides » demandent de cliquer souvent (maintenir le clic ne répète pas).
- `assets/sons` : 8,7 Mo de WAV non compressé.
- CLAUDE.md est à corriger (§3 ci-dessus).
