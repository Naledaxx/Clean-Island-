# Clean Island — règles du projet

Jeu incrémental de nettoyage en 3D, application Windows (.exe) de bureau.
**Nom du jeu : « Clean Island »** *(décision de l'utilisateur du 30/11/2026 ; ancien nom
« Plage Propre »). Les textes du jeu restent en français. Les anciennes sauvegardes au
format `plage-propre` restent lisibles.*
Technologies : **Electron + Three.js**, JavaScript pur, **sans framework d'interface**.
Tout le jeu (textes, interface, noms) est **en français**.

---

## 1. Concept

- Le joueur est un jeune qui ramasse des déchets sur une petite plage, vue à la
  **première personne**.
- Petit à petit : il crée une association, achète de meilleurs outils, embauche des
  bénévoles, achète des machines, puis voyage en bateau vers deux autres îles (la
  dernière, gigantesque, à plusieurs biomes) pour tout nettoyer.
- Progression **en ligne droite** : **PAS de système de prestige**. Le jeu a une
  **vraie fin**. Durée visée : **environ 20 heures** de jeu.
- Ton **positif et écologique**.

## 2. Objectif

- **5 500 000 000** déchets à ramasser au total, répartis entre **3 îles** *(décision de
  l'utilisateur du 30/11/2026 : plus d'archipel)* :
  1. **Île 1 — plage du village** : **200 000** déchets. **Automatisation bloquée** : tout
     à la main. Sert de **tutoriel** (ramasser, vendre, outils, valorisation).
  2. **Île 2** : **1 000 000** déchets. **L'automatisation devient disponible**
     (bénévoles, machines…). Deuxième partie du tutoriel.
  3. **Île 3 — île gigantesque à plusieurs biomes** : **tout le reste**, soit
     **5 498 800 000** déchets. C'est là que se joue vraiment le jeu.
- Le jeu se termine quand tous sont ramassés.
- Chaque île a un **stock fini**. Une île nettoyée est terminée, mais ses machines et
  bénévoles continuent de compter (leurs bonus restent actifs).

## 3. Économie

- Une seule monnaie : les **« capsules »**. 1 déchet **vendu** = 1 capsule de base.
- **Ramasser ne rapporte pas de capsules** : les déchets ramassés sont **portés** par
  l'objet qui les a ramassés, puis **vendus au kiosque** de l'île (touche B, bouton
  « Tout vendre », possible depuis n'importe où sur l'île). *(Décision de l'utilisateur
  du 30/11/2026, remplace « 1 déchet ramassé = 1 capsule ».)*
- Gain par déchet vendu = `1 × produit des multiplicateurs de « Valorisation » achetés`
  **au moment de la vente**. Ce gain ne change **jamais** autrement.
- **Pas de limite d'argent** : les capsules n'ont aucun plafond.
- Les déchets ramassés plus tard par les bénévoles et les machines iront eux aussi dans
  un stock à vendre (pas de capsules directes).
- Compteurs : **« total de déchets ramassés »** (ne diminue jamais) et
  **« déchets restants »**. Les capsules sont séparées et peuvent dépasser 5,5 milliards.
- Affichage lisible des grands nombres : **K, M, Md** (puis Bn, Bd… si besoin).
- **AUCUN prix n'augmente automatiquement** avec le nombre d'achats. Chaque article est
  un **palier unique à prix fixe affiché**.

## 4. Ramassage manuel

- Chaque outil ramasse une **quantité aléatoire dans une fourchette (min–max)** par
  action, avec un **délai de recharge** entre deux actions.
- Clic ignoré pendant la recharge ; **barre de recharge visible**.
- Le joueur utilise l'**outil actif** choisi dans son inventaire.
- **Chaque objet a sa propre limite** (`capacite` par niveau dans `equilibrage.js`) : il
  porte les déchets qu'il a ramassés, séparément des autres objets. **Objet plein =
  ramassage refusé** avec cet objet (rappel « vends au kiosque ») ; il faut vendre ou
  changer d'objet. Chaque niveau augmente un peu la capacité.
- Le « total de déchets ramassés » et le stock des îles changent **au ramassage** ;
  seules les capsules attendent la vente.

## 5. Inventaire (5 emplacements maximum)

- 5 emplacements pour les objets de ramassage (icône, niveau, statistiques).
- Inventaire plein : acheter un nouvel objet oblige à en **remplacer un** (le joueur
  choisit lequel). Les déchets que portait l'objet remplacé sont **vendus
  automatiquement** (rien n'est perdu).
- Certains objets ont un **bonus passif** (ex. « +10 % sur le sable »).
- Bénévoles et machines ont un **écran séparé**.

## 6. Shop

Un shop **par île**. Le shop de départ vend les bases ; chaque autre île vend des objets
spéciaux liés à son thème. Catégories :

1. **Outils** : nombre limité de niveaux à prix fixes. Améliorer coûte peu pour un gain
   modeste, de plus en plus petit à chaque niveau. L'outil suivant coûte très cher, mais
   son niveau 1 est **meilleur que le niveau max** de l'ancien.
   Outils : mains nues (gratuit), pince, filet, etc.
   **À prix proche, les outils d'un même palier ont des avantages différents**
   *(décision de l'utilisateur du 01/12/2026)* : `style` dans `equilibrage.js` —
   gros volume (beaucoup par action, recharge lente), rapide (peu par action, recharge
   très courte), grande capacité (débit un peu plus faible, énorme capacité),
   spécialiste (bonus fort sur une zone). Ligne principale : mains → pince → râteau →
   filet → crible → tamis → aspirateur dorsal.
2. **Valorisation** : paliers qui multiplient le gain par déchet (tri simple, consigne,
   tri par matière, atelier de récup', centre de recyclage, marché des artisans,
   réparation des filets, contrat avec une usine, coopérative, label écologique).
   Achetés **dans l'ordre de leur île** (un palier oublié sur une île ne bloque pas
   ceux d'une autre).
2 bis. **Équipement** et **Association** *(ajout du 01/12/2026 : beaucoup plus d'achats
   sur les îles 1 et 2)* : achats uniques à prix fixe, onglets du kiosque, sans place
   dans l'inventaire (`equipements` dans `equilibrage.js`, logique dans
   `src/logique/equipement.js`, action `acheterEquipement`, liste `etat.equipements`).
   Équipement = le joueur (capacité de tous les objets, recharge, portée, vitesse de
   marche) ; Association = bonus de ramassage par zone, chance de coup double, cadence
   des bénévoles/machines, carburant. Ils ne changent **jamais** le prix de vente.
3. **Automatisation**, en catégories successives :
   - **Bénévoles** : faible cadence. Contrainte : fatigue, local de repos.
   - **Machines** (aspirateur à plage, cribleuse) : plus chères, plus efficaces.
     Contrainte : carburant ou entretien payé en capsules.
   - **Véhicules** (camion, bateau collecteur) : cadence très forte. Contrainte : météo
     et saisons.
   - **Drones et robots** : cadence énorme. Contrainte : batterie.
   - **Usine de recyclage automatisée** : fin de jeu. Contrainte : énergie.
   - **Bloquée sur l'île 1** (tutoriel manuel), disponible à partir de l'île 2.
   - Niveaux à prix fixes. L'efficacité varie selon l'île. Les bénévoles donnent un petit
     bonus aux catégories suivantes. Chaque île visitée garde ses bénévoles et machines,
     qui continuent à nettoyer quand le joueur est ailleurs.
- Sur chaque article : afficher le **gain avant/après achat**.

## 7. Trois îles, bateau et îles secrètes

*(Remplace l'archipel — décision de l'utilisateur du 30/11/2026.)*

- **Passage à l'île suivante** : le **radar** vers l'île suivante se débloque quand l'île
  actuelle est **entièrement nettoyée** (seuil réglable dans `equilibrage.js`, 100 % par
  défaut). Il faut ensuite **acheter le bateau** (prix fixe) pour partir. On peut revenir
  sur les îles précédentes.
- Le **bateau** est un véhicule 3D **simple, qui sert seulement à se déplacer** entre les
  îles : on monte dedans au quai, on choisit l'île, court trajet animé avec temps de
  trajet, puis voyage rapide. **Pas d'améliorations du bateau.**
- **Îles secrètes** : petites îles cachées avec des **objets spéciaux** (shops d'objets
  meilleurs mais très chers). Elles se **trouvent au hasard** (générateur à graine de la
  logique), elles ne sont pas visibles d'avance.
- **Île 3** : **plein de biomes différents** (plage tropicale, port et ville, falaises,
  forêt et mangrove, etc.), chacun avec ses zones de déchets et son ambiance.
- Plus de carte d'archipel à explorer ni de radar à niveaux.
- Mise en œuvre (étape 8) — **îles secrètes** : `tortues` (Îlot des Tortues),
  `corail` (Récif de Corail), `phare` (Île du Phare oublié), dans `iles` avec
  `secrete: { apres }` et **sans déchets** (le total de 5,5 Md ne change pas).
  - Trouvées une à une, dans l'ordre, dès que l'île `apres` a été visitée
    (`src/logique/secrets.js`) : bouteille à la mer (chance par action manuelle),
    traversée (chance à l'arrivée), ou garantie après un temps de jeu ; réglages dans
    `secrets` de `equilibrage.js`. Tirages par `ctx.rng` uniquement quand une île est à
    trouver. `etat.secrets.attente` = temps accumulé pour la garantie.
  - Une île secrète est reliée à toutes les autres (`secrets.trajet`). Invisible sur la
    carte avant d'être trouvée (carte : « Îles secrètes X / 3 »).
  - Kiosque de chaque île secrète : un outil `legendaire` (meilleur que tout à son
    époque, très cher) et des articles d'équipement/association légendaires.
  - Rendu : formes `tortues`, `corail`, `phare` dans `formes.js` (zone() = null),
    recettes dans `ILES_VISUELLES`. Le simulateur ignore les îles secrètes.
- Mise en œuvre (étape 6) :
  - Logique : `src/logique/voyage.js` (radar `majDecouvertes` après chaque action,
    `empechementDepart`, `dureeTrajet`, `avancerVoyage` dans le tick) ; actions
    `acheterBateau`, `partir`. En mer, seuls `tick`, `rattraper`, `choisirEmplacement`
    sont acceptés. Données : `voyage` (prix du bateau, trajets) et `iles.<id>.acces`.
  - Île 2 = « Île aux Mouettes » (plage, galets, marais) ; son kiosque vend le Tamis,
    l'automatisation et le « Contrat avec une usine ».
  - Rendu : forme de chaque île dans `src/rendu/scene/formes.js` (relief, zones,
    couleurs ; `typeVisuel` relie une zone à sable/dune/rochers pour les déchets) ;
    recette visuelle de chaque île dans `ILES_VISUELLES` de `src/rendu/scene/decor.js`
    (départ, quai, kiosque, emplacements, décor). `main.js` reconstruit le monde quand
    l'île change (`construireIle`) ; traversée = pleine mer + barque (forme `mer`).
  - Bateau amarré au bout du quai : **E** au pied du quai pour embarquer (carte avec
    départ), **M** = carte des îles en lecture seule. Kiosque : onglet **Voyage**.
  - Ajouter une île : données (`iles`, `boutiques`, `voyage.trajets`), forme dans
    `formes.js`, recette dans `ILES_VISUELLES`, modèles éventuels au manifeste.
- Mise en œuvre (étape 7) — **Grande Île** (`grande`) :
  - 6 biomes = 6 zones : `plage_tropicale`, `port` (port et ville), `falaises`, `foret`,
    `mangrove`, `dunes`. Forme : secteurs angulaires pondérés dans `formes.js` (relief et
    profil de côte par biome, rayon ≈ 320 m) ; `typeVisuel` `urbain` pour le port.
  - Kiosque « Grand comptoir » : Aspirateur dorsal, Bottes de mangrove, Baudrier
    d'escalade (bonus de zone), label écologique, et toute l'automatisation avancée :
    camion, bateau collecteur (carburant), drone et robot (cycle `batterie`, amélioré
    par les bornes de recharge), centrale solaire → énergie de l'usine de recyclage,
    vente automatique (part de la réserve vendue seule).
  - Automatisation **générique** : toute unité avec `cadence` dans `equilibrage.js` est
    gérée par la logique (`automatisation.js`), l'écran du kiosque et le décor
    (`scene/automatisation.js` : `MODE`, `VITESSE`, `MAX_VISIBLES`, bâtiments posés à
    leur emplacement de la recette).
  - Décor répété en `InstancedMesh` via `poserEnSerie(id, liste)` dans les recettes.
  - Équilibrage vérifié par **`npm run simuler`** (`tools/simuler.mjs`) : un joueur
    automatique joue toute la partie avec la vraie logique (fin visée ≈ 17–20 h).

## 8. Gestion

Énergie/fatigue des bénévoles, **saisons** (plus de déchets en été, tempêtes en hiver qui
ralentissent les bateaux), **événements aléatoires** (marée de déchets, sponsor avec bonus
temporaire), **succès** à débloquer.

Mise en œuvre (étape 9) :
- `src/logique/gestion.js` (pur) : **saison** tirée du temps de jeu (`gestion.dureeSaison`,
  une année = 1 h ; été ×1,15 de ramassage, hiver ×0,9) ; **météo** tirée au hasard
  (`ctx.rng`) selon la saison (soleil, nuageux, pluie, tempête) : ralentit véhicules et
  bateaux collecteurs, la centrale solaire, et rallonge les traversées ; **événements**
  (marée de déchets, fête de la mer, petit vent frais, sponsor — ce dernier seulement avec
  de l'automatisation), bonus temporaires. `facteursGestion(etat)` réunit tout ;
  `etat.gestion` = { meteo, meteoFin, evenement, prochainEvenement }. **Jamais** d'effet
  sur le prix de vente. Sans `donnees.gestion`, tout vaut 1 (tests).
- `src/logique/succes.js` : succès honorifiques (données `succes`), vérifiés après chaque
  action (`etat.succes`, `etat.dernierSucces`) ; écran **J** (`src/rendu/ui/succes.js`).
- Rendu : HUD saison/météo/événement, annonces (`retours.gestion`), ambiance du ciel, de
  la brume et de la lumière selon météo et saison (`AMBIANCES` dans `theme.js`,
  `environnement.ambiance()`), pluie et éclairs ; plus de déchets visibles en été et
  pendant une marée.

## 9. Rendu 3D et vue

- Première personne : souris pour regarder, **ZQSD/WASD** pour se déplacer (codes
  physiques `KeyW/KeyA/KeyS/KeyD`, donc AZERTY et QWERTY fonctionnent), clic pour
  ramasser avec l'outil actif. Collisions simples avec le terrain.
- Les déchets sont visibles au sol autour du joueur, mais le stock réel (5,5 milliards)
  n'existe que **comme nombres dans la logique**. N'afficher qu'une partie des déchets
  proches du joueur, et les faire réapparaître selon le stock restant de la zone.
  Utiliser **InstancedMesh**.
- Les déchets disparaissent quand on les ramasse, et la zone nettoyée reste visiblement
  propre.
- **Tapis de déchets** *(décision de l'utilisateur du 02/12/2026)* : toute l'île est
  couverte d'un tapis de déchets fixe (`src/rendu/scene/dechets.js`). Les petites îles
  sont affichées en entier, la Grande Île autour du joueur. Chaque déchet affiché est un
  petit tas qui vaut K déchets du stock (30 au plus) : il rétrécit sous un petit outil et
  disparaît quand il est vide. Le tapis s'éclaircit avec le stock restant (rang fixe par
  emplacement). **Aucun déchet n'apparaît dans le champ de vision à moins de 50 m**, et
  un tas ramassé ne revient jamais. Densité **triplée** le 02/12/2026 (≈ 40 000 tas sur
  le village, ≈ 5 déchets par tas) : un ramassage cache ou rétrécit les tas sans
  recalculer le tapis ; recalcul complet seulement quand le stock d'une zone a assez
  baissé, ou tous les 8 m sur la Grande Île.
- Style : **3D low poly simple et colorée**, éclairage doux, ciel et mer animés,
  ambiance différente selon la saison et la météo.
- Option de **qualité graphique** (basse, moyenne, haute).
- **Plein écran** *(demande de l'utilisateur du 01/12/2026)* : bouton à côté de la qualité
  et **F11** (`src/rendu/ui/pleinEcran.js`). Electron : plein écran de la fenêtre
  (`fenetre:pleinEcran`, F11 dans `before-input-event`, Échap ne le quitte pas), choix
  retenu sur le PC (localStorage) ; navigateur : plein écran de la page.
- **Sauts de caméra** : la souris demande le mouvement brut (`unadjustedMovement`) et
  `scene/joueur.js` ignore les mouvements aberrants (pause après verrouillage, Alt+Tab,
  plein écran ; saut isolé bien plus grand que le mouvement habituel).
- **Palette unique** : toutes les couleurs (3D et interface) et les réglages de lumière
  sont dans `src/rendu/theme.js`. Aucune couleur codée en dur ailleurs (l'interface
  reçoit la palette via des variables CSS injectées sur `:root`).
- **Style de l'interface** : tout dans `src/rendu/style.css` (aucun style en ligne dans le
  JS, sauf les largeurs de barres calculées). Une seule police : Nunito
  (`assets/polices/`). Icônes : SVG maison dans `src/rendu/ui/icones.js` (pas d'émojis).
  Les cartes d'achat de tous les menus passent par `src/rendu/ui/cartes.js` (états :
  disponible, trop-cher, acquis, max, verrouille).
- La qualité graphique est un réglage d'affichage propre au PC (localStorage), pas une
  donnée de partie : elle ne va jamais dans la sauvegarde.
- Sons et musique : emplacements prévus (ramassage, achat, mer, musique) avec réglage du
  volume ; fichiers **libres de droits ou créés par nous uniquement**.
  - Les sons actuels sont créés par synthèse : `npm run sons` (script
    `tools/generer-sons.mjs`) régénère `assets/sons/*.wav` à l'identique. Les
    emplacements sont listés dans `src/rendu/audio.js` ; un fichier manquant = silence,
    jamais de plantage. Tout son ajouté ou remplacé est noté dans CREDITS.md.
  - Les volumes (général, effets, ambiance, musique) sont des réglages du PC
    (localStorage), jamais dans la sauvegarde de partie.
  - Étape 10 : effets (succès, événement, île secrète, coup double, tonnerre après
    chaque éclair, corne du bateau), ambiances en boucle mixées selon la position, la
    météo et l'automatisation de l'île (mer, vent, pluie, oiseaux, machines), et une
    **musique par saison** en fondu enchaîné (`audio.musique(saison)`), toutes
    composées par synthèse dans `tools/generer-sons.mjs`.
- Retours visuels et sonores : `src/rendu/retours.js` (lecture seule de l'état). Leur
  quantité suit la qualité graphique.

## 10. Système de modèles 3D (pour les modèles Blender)

- Formes provisoires simples (cubes, cylindres, sphères), une par objet du jeu, créées
  par une fonction centrale **`creerModele(id)`**.
- Tout le jeu charge ses modèles **par identifiant via un chargeur unique**. Si
  `assets/models/<id>.glb` existe, il est chargé à la place de la forme provisoire ;
  sinon la forme provisoire est utilisée. **Aucun autre code ne doit dépendre de la
  forme des modèles.**
- `assets/models/MANIFEST.json` liste **tous** les modèles nécessaires, avec pour chacun :
  `id`, `nom` (français), `description` visuelle, `taille` réelle en mètres, `origine`
  (ex. « au sol, centré »), `budgetPolygones`, `orientation` (axe avant), `animations`,
  `couleurs` principales, `statut` (« provisoire » ou « final »).
- Mode développeur (touche de débogage) : afficher tous les modèles côte à côte avec leur
  identifiant.

### Mise en œuvre (étape 3)

- Chargeur unique : `src/rendu/modeles/chargeur.js` — `obtenirModele(id)` (exemplaire à
  placer), `geometrieInstanciable(id)` (déchets et objets en grand nombre : un modèle à
  plusieurs maillages/matériaux est fusionné avec des couleurs de sommets),
  `infosModele(id)`. **Seul le chargeur importe `formesProvisoires.js`** (vérifié par
  `tests/modeles.test.js`).
- La liste des `.glb` présents est fournie par la couche Electron (lecture du dossier),
  le rendu ne touche pas au disque. Un `.glb` illisible → forme provisoire + avertissement.
- Les outils d'inventaire ont pour modèle `outil_<id de l'outil>` (ex. `outil_pince`).
- `tests/modeles.test.js` vérifie : champs du manifeste, une forme provisoire par
  modèle, **taille de chaque forme = taille du manifeste (± 35 %)**, et que tout
  identifiant utilisé dans le code existe au manifeste.
- Mode développeur : `npm run dev`, puis **F3** = galerie des modèles (rangés par
  catégorie, identifiant, source GLB/provisoire, taille mesurée, boîte verte = taille du
  manifeste, animations jouées en boucle, étiquette orange si l'échelle est fausse).
  F3 ou Échap pour revenir au jeu.

### Procédure pour la session Blender (un modèle)

1. Lire la fiche du modèle dans `assets/models/MANIFEST.json` (taille, origine, axe avant,
   budget, couleurs, animations).
2. Modéliser en mètres, Y en haut, avant vers -Z ; appliquer l'échelle ; nommer les
   objets et les animations comme indiqué.
3. Exporter en `.glb` dans `assets/models/<id>.glb`.
4. `npm run dev`, touche **F3** : le modèle doit apparaître avec « forme : GLB » et tenir
   dans sa boîte verte (pas d'étiquette orange). Vérifier aussi en jeu.
5. Passer `statut` à `"final"` dans MANIFEST.json, ajouter la ligne dans CREDITS.md, et
   lancer `npm test`.

### Conventions Blender (à respecter par la session Blender)

| Règle | Valeur |
|---|---|
| Format | glTF binaire **`.glb`** (export glTF 2.0 de Blender) |
| Fichier | `assets/models/<id>.glb`, `<id>` exactement comme dans MANIFEST.json |
| Échelle | **1 unité = 1 mètre**, échelle appliquée (Ctrl+A → Scale) avant export |
| Axe vertical | **Y vers le haut** (option « +Y Up » de l'export glTF) |
| Axe avant | **-Z** dans le jeu (= l'avant regarde vers -Y dans Blender avant export), sauf indication contraire du manifeste |
| Origine | celle indiquée par le manifeste (par défaut **au sol, centrée**) |
| Polygones | respecter `budgetPolygones` du manifeste (style low poly) |
| Matériaux | Principled BSDF simple, **couleurs unies** (vertex colors ou couleur de base), pas de texture lourde (max 256×256 si indispensable) |
| Noms | objets, maillages, matériaux et animations nommés explicitement en français ou en anglais simple (`coque`, `voile`, `roue_avant`…) |
| Animations | noms exacts listés dans le manifeste (`idle`, `marche`, `travail`…) |
| Après export | passer `statut` à `"final"` dans MANIFEST.json et ajouter la ligne dans CREDITS.md |

## 11. Interface (par-dessus la vue 3D)

- HUD : capsules, nom de l'île, barre de recharge, viseur.
- Inventaire de 5 emplacements toujours visible.
- Progression globale : déchets restants (format lisible) **et** pourcentage ramassé
  avec **au moins 9 décimales** (1 déchet ≈ 0,0000000182 %). Barre de progression par île.
- Menus (shop, automatisation, carte, succès, options) par-dessus le jeu, souris libérée.

## 12. Architecture (OBLIGATOIRE — prépare le multijoueur)

Séparation stricte en trois couches :

1. **`src/logique/`** — état et logique du jeu. **Aucun** accès à l'affichage
   (DOM, Three.js) ni au disque (fs, localStorage). Testable sous Node.
2. **`src/rendu/`** — rendu 3D et interface (Three.js + DOM).
3. **`src/electron/`** — code Electron (fenêtre, fichiers, sauvegarde disque).

Règles :
- L'état du jeu est un **objet JSON sérialisable**.
- Toute action (ramasser, acheter, voyager, changer d'objet…) passe par
  **`appliquerAction(etat, action, ctx)`** qui renvoie le **nouvel état** (l'ancien n'est
  pas modifié).
- Le rendu 3D **lit** l'état mais ne le **modifie jamais** directement.
- Le temps avance par un **`tick`** calculé à partir du temps écoulé (action `tick` avec
  `dt` en secondes).
- Le hasard passe par un **générateur à graine injecté** dans la logique
  (`ctx.rng`). Son état est conservé dans l'état du jeu (`etat.graine`) pour rester
  déterministe et sauvegardable.
- **TOUTES** les valeurs d'équilibrage (coûts, fourchettes, délais, cadences,
  multiplicateurs, stocks par île, distances, secrets) sont dans **un seul fichier de
  données** : `src/donnees/equilibrage.js`. Aucun nombre d'équilibrage ailleurs.

## 12 bis. Multijoueur coopératif (2 à 4 joueurs) — en cours

*(Demande de l'utilisateur du 01/12/2026 ; plan et partage validés.)* L'hôte (serveur) fait
autorité : il valide les actions et calcule le tick ; les clients envoient des actions et
reçoivent l'état.

- **Partagé (monde)** : stocks de chaque île et zone, total ramassé, îles découvertes et
  visitées (radar), îles secrètes, automatisation (bénévoles, machines, véhicules), réserve
  des bacs de tri, **Association** (onglet du kiosque), **bateau** (un pour l'équipe), saison,
  météo, événements (pour tous, partout), horloge, hasard (graine), tapis de déchets.
- **Individuel (joueur)** : capsules, inventaire et chargement, outils, **Équipement**,
  valorisations, succès, statistiques, recharge, traversée en cours, île actuelle, position.
- **Argent partagé** : la réserve vendue (B), la vente automatique et le carburant sont
  répartis à parts égales entre les joueurs connectés (chacun payé avec ses propres
  valorisations ; ce qu'un joueur ne peut pas payer passe aux autres) ; hors ligne
  (rattrapage de l'hôte), entre tous les joueurs de la partie. Ventes de ses propres objets :
  individuelles. Conflits : ordre de réception par le serveur.
- Partie neuve, ou départ depuis la partie solo de l'hôte (copie ; les autres commencent à
  zéro). Sauvegarde multijoueur **séparée** (format `clean-island-multi`).
- Mise en œuvre — étape 1 (logique) : `src/logique/multijoueur.js` (pur). Une partie =
  `{ monde, joueurs: { id: { pseudo, couleur, connecte, etat } }, ordre }`. **Vue joueur** :
  monde + fiche recollés = un état solo ; on applique le même `appliquerAction`, puis on
  redécoupe (`CHAMPS_JOUEUR`). Le tick est séparé en `tickMondeDebut`, `tickJoueur`,
  `tickMondeFin` (`actions.js`) ; le solo les appelle dans le même ordre qu'avant.
  Réglages : `multijoueur` dans `equilibrage.js`. Actions permises aux joueurs :
  `ACTIONS_JOUEUR` (jamais `tick`, `rattraper` ni `dev_*`).
- Étape 2 (serveur) : `src/serveur/serveurMulti.js` (Node, paquet `ws`) — un seul module,
  intégré à Electron (« Héberger ») ou autonome (`npm run serveur`, `tools/serveur-multi.mjs`,
  options `--port`, `--sauvegarde`, `--nouvelle`, `--solo`). Protocole JSON partagé et
  vérifié dans `src/reseau/protocole.js` (pur, utilisé aussi par le client) : bonjour
  (version = `package.json`, pseudo, jeton secret gardé sur le PC du joueur), action
  numérotée → réponse accepté/refusé, etat / changements (diff par champ et par île,
  4 fois par seconde), joueurs, journal, chat (1 message / 2 s, 200 caractères), ping.
  Monde : 10 ticks par seconde. Débit limité par joueur (seau à jetons), messages de
  16 Ko au plus, données nettoyées. Déconnexion : le joueur garde tout (retour avec son
  jeton). Sauvegarde séparée (`stockageFichier.js` : principal + secours, écriture
  atomique) toutes les 30 s et à l'arrêt ; au redémarrage, rattrapage hors ligne.
- Étape 3 (client) : une partie multijoueur s'ouvre en rechargeant la page avec
  `?multi=<adresse>&pseudo=…` (`&hote=1` pour l'hôte, `&profil=N` pour tester plusieurs
  joueurs sur un même PC) : le solo et sa sauvegarde ne sont jamais touchés.
  `src/rendu/reseau/moteurReseau.js` = même interface que le moteur solo (etat, envoyer,
  abonner) ; le tick local n'avance que l'affichage (recharge, traversée).
  `transport.js` isole la connexion (WebSocket direct aujourd'hui, relais en ligne plus
  tard). Jeton secret par PC (localStorage). `src/rendu/ui/multijoueur.js` : menu
  Héberger (Electron seulement) / Rejoindre, salle d'attente dans l'écran de pause,
  journal en direct, chat (T), latence. Electron : `multi:heberger` / `multi:arreter`
  (`main.cjs`) lancent le serveur dans l'application (import ESM, fonctionne dans
  l'archive du .exe), sauvegarde `multijoueur.json`, arrêt propre en quittant. Les tas
  ramassés disparaissent à la confirmation de l'hôte (`dernierRamassage`). Navigateur :
  `/version.json` sert la version du jeu (`tools/serveur.mjs`).
- Étape 4 (tapis synchronisé) : **jamais l'état des tas sur le réseau**. Le tapis est un
  modèle logique déterministe (`scene/dechets.js`) : 96 emplacements par cellule de 4 m,
  rang fixe, taille d'un tas K calculée à densité logique fixe et stock initial des
  données ; la qualité graphique n'affiche qu'une partie des emplacements. Un ramassage =
  `appliquerOp(clé du tas visé, quantité)` : le tas visé puis les voisins de la même zone
  (3 m) rangés par rang puis clé — même résultat chez tous, quelle que soit la position, la
  qualité ou le champ de vision. L'action `ramasser` porte `cible` (clé « cx,cz,i ») ;
  l'hôte ajoute [clé, quantité, couleur] au journal de l'île (sauvegardé avec la partie),
  numéroté dans l'ordre de réception, et le diffuse (message `tapis`). À la connexion :
  journal complet de chaque île ; trou détecté → `demandeTapis` (journal complet rejoué).
  En arrivant sur une île, le client rejoue son journal. Bénévoles et machines visibles ne
  font que des retraits cosmétiques locaux (hors journal). `empreinte()` : hachage du tapis
  logique (tests, vérification).
- Étape 5 (avatars et positions) : chaque client envoie sa position ~10 fois par seconde
  (message `position` : x, y, z, lacet, tangage, outil). L'hôte la vérifie
  (`multijoueur.vitesseMaxControle`, `rayonMaxIle`, pas en mer) et renvoie `recaler` sinon ;
  il ne relaie (`positions`, 10 fois par seconde, seulement si elles ont bougé) que les
  joueurs de la même île à moins de `distanceRelais`. Rendu : `src/rendu/scene/avatars.js`
  (modèle `joueur`, anneau et pseudo à la couleur du joueur, mouvement lissé, oublié après
  2 s sans nouvelles).
- **Retirer un joueur absent** *(décision de l'utilisateur du 01/12/2026)* : l'hôte =
  joueur connecté depuis le PC du serveur (adresse locale ; option `estHote` du serveur).
  Dans la salle d'attente, bouton « Retirer » (deux clics) à côté d'un absent : message
  `retirer`, `retirerJoueur` (logique) — sa fiche disparaît, ce qu'il a fait pour le monde
  reste, sa place et sa couleur se libèrent, son jeton ne vaut plus rien. Jamais un joueur
  connecté.
- Étape 6 (tests et mode d'emploi) : `npm run test-multi -- --joueurs=2..4`
  (`tools/test-multi.mjs`) lance le jeu, un serveur de test (port 4748,
  `parties/test-multi.json`, `--garder` pour reprendre) et un onglet par joueur
  (profils séparés). README : héberger, rejoindre, Tailscale/ZeroTier, ouvrir le port
  TCP 4747, tester l'hébergement dans le .exe (lancement manuel du workflow → artefact).
  Version **1.1.0**.

## 13. Technique

- Sauvegarde automatique dans un fichier du dossier de données de l'application
  (`app.getPath('userData')`), avec **copie de secours**, plus export/import.
- Progression hors ligne **avec plafond**, en tenant compte de toutes les îles.
- Mise en œuvre (étape 5) :
  - `src/logique/sauvegarde.js` (pur) : `serialiser`, `relire` (vérifie, complète une
    sauvegarde ancienne ou abîmée avec des valeurs sûres, messages d'erreur en
    français), `dureeHorsLigne` ; action `rattraper` (plafond et pas dans
    `equilibrage.js` → `horsLigne`). Format `clean-island` (ancien `plage-propre` accepté).
  - Electron (`main.cjs`) : `sauvegarde.json` + `sauvegarde-secours.json` dans `userData`,
    écriture atomique, export/import par boîtes de dialogue. Variable
    `PLAGE_PROPRE_DONNEES` = dossier de données séparé pour les tests automatiques.
  - Navigateur (le jeu peut aussi tourner dans un navigateur via un petit serveur
    local) : `src/rendu/stockage.js` utilise le stockage local du navigateur, avec copie
    de secours, export par téléchargement et import par choix de fichier.
  - Sauvegarde automatique toutes les 30 s, 2 s après chaque achat/vente, en quittant.
- **Lancer le jeu sans Electron** (pour soi ou pour d'autres joueurs, Smart App Control
  pouvant bloquer `electron.exe`) : `npm run jouer` (`tools/serveur.mjs` : serveur sans
  dépendance, 127.0.0.1 uniquement, ne sert que `src/`, `assets/` et
  `node_modules/three/`, ouvre le navigateur) ou double-clic sur `Jouer.bat` (Windows).
  Installation joueur : `npm install --omit=dev` (three.js seulement). Mode d'emploi
  dans `README.md`.
- `npm run dev` : lancement en développement. `npm run dist` : création du .exe Windows
  avec electron-builder. Fenêtre propre (nom, icône), **outils de développement
  désactivés dans la version finale**.
- `.gitignore` adapté. GitHub Actions : construire le .exe sur Windows et le publier dans
  les Releases GitHub à chaque tag de version (`v*`).
- `CREDITS.md` : chaque modèle, texture et son avec sa source et sa licence.
- Mise en œuvre (étape 11) :
  - Configuration electron-builder dans `package.json` (`build`) : installateur NSIS en
    français (choix du dossier, raccourcis) + version portable, Windows x64, icône
    `build/icon.png` (source `build/icone.svg` ; `assets/icone.png` pour la fenêtre).
    **Attention** : electron-builder exclut les dossiers `examples` de `node_modules` ;
    les modules `three/examples/jsm` sont ajoutés explicitement (`files`, `from`/`to`).
  - Mode développeur (`--dev`) **impossible dans la version installée** (`app.isPackaged`),
    outils de développement et F12 désactivés.
  - `.github/workflows/publier.yml` : sur un tag `v*`, construit sur Windows
    (`--publish never`), lance `npm test`, puis publie **une seule** release avec
    `gh release create` (les deux .exe). La version du tag doit être celle de
    `package.json`. Le .exe n'est pas signé. Les tests doivent marcher sous Windows
    (chemins avec `fileURLToPath`, jamais `URL.pathname`).
  - Publier : changer la version, fusionner dans `main`, puis depuis un clone Git
    `git tag vX.Y.Z` et `git push origin vX.Y.Z` (la session Claude ne peut pas
    envoyer de tag). Première version publiée : **v1.0.1** (01/12/2026).

## 14. Méthode de travail

Procéder étape par étape et **demander la validation de l'utilisateur avant de
continuer** à l'étape suivante :

0. Prototype 3D : fenêtre Electron, une île simple, vue première personne, déplacement,
   déchets ramassables, compteur de capsules.
1. Boucle de base complète sur UNE île (recharge de l'outil, compteurs).
2. Shop, outils, valorisation, inventaire de 5 objets.
3. Système de modèles : chargeur par identifiant, formes provisoires, MANIFEST.json,
   mode développeur.
4. Bénévoles, puis machines (visibles dans le décor). *(Fait ; bloqués sur l'île 1,
   disponibles à partir de l'île 2.)*
5. Sauvegarde dans un fichier, hors ligne, grands nombres.
6. Île 2 (1 M de déchets, automatisation), radar débloqué à 100 % de l'île 1, bateau
   simple entre les îles.
7. Île 3 gigantesque à plusieurs biomes (reste des déchets), son shop et ses objets.
8. Îles secrètes trouvées au hasard, avec objets spéciaux.
*(Plan révisé le 30/11/2026 : 3 îles au lieu d'un archipel.)*
9. Gestion (énergie, saisons, événements) et succès.
10. (Modèles Blender dans une session séparée.) Sons et musique.
11. Création du .exe et publication sur GitHub Releases.

## 15. Commandes

```bash
npm install        # dépendances
npm run dev        # lancer le jeu (mode développeur : F12 outils, F3 débogage)
npm test           # tests de la logique (Node, sans affichage)
npm run dist       # créer le .exe Windows (electron-builder)
npm run sons       # régénérer les sons (assets/sons/)
npm run jouer      # jouer dans le navigateur (petit serveur local + ouverture du jeu)
npm run simuler    # simuler une partie complète (équilibrage, durée par île)
npm run serveur    # serveur multijoueur autonome (tests) : port 4747 par défaut
npm run test-multi # test multijoueur sur un PC : -- --joueurs=2 à 4 (un onglet par joueur)
```

## 16. Arborescence

```
src/
  electron/     main.cjs, preload.cjs          (couche 3 — Electron)
  logique/      etat, actions, rng, format…    (couche 1 — pure, sans DOM ni disque)
  donnees/      equilibrage.js                 (TOUTES les valeurs d'équilibrage)
  rendu/        index.html, Three.js, HUD      (couche 2 — affichage)
  reseau/       protocole.js                   (messages multijoueur, pur : client + serveur)
  serveur/      serveurMulti.js, stockageFichier.js (serveur multijoueur, Node)
assets/models/  MANIFEST.json + <id>.glb
tests/          tests Node de la logique
```
