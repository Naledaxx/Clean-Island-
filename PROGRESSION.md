# Clean Island — état du projet (01/12/2026)

**Dépôt** : `Naledaxx/Clean-Island-` · **branche** : `claude/plage-propre-incremental-game-kqaz23`.
`main` contient les étapes 0 à 5 (PR #3 fusionnée). Les étapes 6 à 9 sont sur la branche, mais pas encore fusionnées (PR à ouvrir).
Jeu incrémental 3D de nettoyage, vue à la première personne, Electron + Three.js, JavaScript pur, tout en français. Les règles complètes sont dans `CLAUDE.md`.

## Étapes
- **Terminées** :
  - 0 à 3 : prototype, boucle de jeu, shop et inventaire, modèles 3D ;
  - 4 : bénévoles et machines ;
  - 5 : sauvegarde et progression hors ligne ;
  - 6 : île 2 et bateau ;
  - 7 : Grande Île ;
  - 8 : îles secrètes ;
  - 9 : saisons, météo, événements, succès (validée le 01/12/2026) ;
  - 10 : sons et musique (validée) ; tapis de déchets fixe et triplé (02/12/2026) ;
  - 11 : `.exe` publié : release **v1.0.1** sur GitHub (installateur + portable), 01/12/2026.
- **À faire** :
  - fusionner dans `main` la correction du workflow (une seule release par tag) avant la prochaine version ;
  - modèles Blender (session séparée) : **lots 1 à 6 faits : les 73 modèles du manifeste sont finaux**, voir plus bas.

## Règles codées aujourd'hui
- **Économie** :
  - ramasser ne rapporte rien : les déchets sont portés par l'objet, puis vendus au kiosque (touche B, depuis n'importe où sur l'île) ;
  - 1 déchet vendu = 1 capsule × le produit des Valorisations ; rien d'autre ne change ce prix ;
  - aucune limite d'argent, prix fixes, pas de prestige, vraie fin.
- **Îles** :
  - **village** : 200 000 déchets, zones sable / dunes / rochers, sans automatisation ;
  - **Île aux Mouettes** : 1 000 000 déchets, zones plage / galets / marais ;
  - **Grande Île** : 5 498 800 000 déchets, 6 biomes = 6 zones (plage tropicale, port et ville, falaises, forêt, mangrove, dunes).
- **Voyage** : le radar s'active quand l'île précédente est propre à 100 %. Il faut acheter le bateau (100 000 capsules, simple, sans amélioration). Le voyage est plus rapide vers une île déjà visitée.
- **Îles secrètes** (Tortues, Corail, Phare) :
  - sans déchets ; chacune a un kiosque d'objets légendaires très chers ;
  - trouvées au hasard : bouteille à la mer, traversée, ou garantie au bout de 45 minutes.
- **Inventaire** : 5 emplacements, chaque objet a sa propre capacité. Un objet remplacé voit son chargement vendu automatiquement.
- **Outils** :
  - 22 outils à niveaux fixes ;
  - à prix proche, les styles diffèrent : gros volume, rapide, grande capacité, spécialiste d'une zone ;
  - ligne principale : mains → pince → râteau → filet → crible → tamis → aspirateur dorsal.
- **Shop (onglets)** :
  - Outils ;
  - **Équipement** : capacité, recharge, portée, vitesse de marche ;
  - **Association** : bonus de ramassage par zone, coups doubles, cadence, carburant ;
  - Valorisation : 10 paliers, achetés dans l'ordre **de leur île** ;
  - Automatisation ;
  - Voyage.
- **Automatisation** (à partir de l'île 2), dans l'ordre : bénévoles (fatigue, local de repos) → aspirateur, cribleuse (carburant) → camion, bateau collecteur → drone, robot (batterie, bornes) → centrale solaire et usine (énergie) → vente automatique.
  - Tout ce qui est ramassé va dans la réserve de l'île (bacs de tri), à vendre.
  - Chaque île continue de travailler quand le joueur est ailleurs.
- **Gestion** :
  - une année = 1 h de jeu ; été ×1,15 de ramassage, hiver ×0,9 ;
  - la météo est tirée au hasard ; la tempête ralentit véhicules, bateaux, énergie solaire et traversées ;
  - événements temporaires : marée de déchets, fête de la mer, vent frais, sponsor ;
  - 27 succès honorifiques (touche J).
- **Écarts avec CLAUDE.md** :
  - le simulateur finit la partie en ≈ 17 h 18, contre ≈ 20 h visées ;
  - « plus de déchets en été » est codé comme +15 % de ramassage, car les stocks sont fixes ;
  - les îles secrètes n'ont pas de déchets.

## Décisions demandées par l'utilisateur
- Les déchets se vendent au kiosque, au lieu d'1 capsule par déchet ramassé.
- Une limite par objet, sans limite d'argent.
- 3 îles au lieu d'un archipel ; la 3e est gigantesque, avec plusieurs biomes.
- Radar à 100 %, bateau simple.
- Îles secrètes trouvées au hasard, avec objets spéciaux.
- Le jeu est renommé « Clean Island » (les anciennes sauvegardes `plage-propre` restent lisibles).
- Commande pour que d'autres puissent jouer dans le navigateur (`npm run jouer`, `Jouer.bat`).
- Beaucoup plus d'achats sur les îles 1 et 2 ; outils aux avantages différents à prix proche.
- Apparence améliorée sans changer les règles.
- Méthode : jamais de push forcé ; vérifier qu'aucun secret n'est envoyé ; commits en français ; PR seulement sur demande ; validation après chaque étape.

## Dossiers et fichiers clés
- `src/logique/` : logique pure, testable sous Node, `appliquerAction(etat, action, ctx)`, hasard à graine. Fichiers : `etat`, `actions`, `automatisation`, `voyage`, `equipement`, `secrets`, `gestion`, `succes`, `sauvegarde`.
- `src/donnees/equilibrage.js` : **toutes** les valeurs (prix, stocks, outils, équipement, saisons, succès…).
- `src/rendu/` : Three.js et interface.
  - `theme.js` : palette unique, lumières, ambiances météo ;
  - `style.css` : tous les styles ;
  - `ui/` : HUD, kiosque, carte, succès, icônes SVG ;
  - `scene/` : `formes.js` (relief des îles), `decor.js` (recettes visuelles), déchets, automatisation visible ;
  - `modeles/` : chargeur unique et formes provisoires.
- `src/electron/` : fenêtre et sauvegarde disque (fichier + copie de secours).
- `assets/models/MANIFEST.json` : 73 modèles, tous provisoires (fiches prêtes pour la session Blender). `assets/sons/` : sons de synthèse.
- `tests/` : 86 tests. `tools/simuler.mjs` : partie complète simulée.

## Modèles Blender (session séparée)
Sources dans `source/blender/` (scripts Python + `.blend`, « créé avec Claude et Blender »),
palette dans `assets/models/PALETTE.md`, mode d'emploi dans `source/blender/README.md`.
Une branche par lot, chacune partant de la précédente : `modeles-blender-lot1` (depuis
`main`), `-lot2` … `-lot6`. Lots 1 à 5 validés, lot 6 en attente. Aucune n'est fusionnée.
Décision du 01/12/2026 : les modèles que le jeu n'utilise pas sont modélisés quand même.
- **Lot 1 — fait (01/12/2026)** : 30 modèles finaux, 331 Ko de `.glb` au total.
  - 5 déchets du tapis : 20 à 36 triangles, 1 maillage, 1 matériau (couleurs de sommets).
    Le tapis garde ≈ 25 triangles par tas en moyenne, comme les formes provisoires.
  - 25 outils (dont les 3 légendaires) : 56 à 288 triangles, pièces mobiles séparées
    (mâchoires, roues, doigts, segment télescopique) notées dans `piecesMobiles` du manifeste,
    animations du manifeste (jouées dans la galerie F3).
- **Lot 2 — fait (01/12/2026)** : `benevole`, `local_repos`, `poubelle_tri`, `shop_village`.
  - Bénévole articulé : 8 pièces (torse, tête, bras, jambes, pince, sac), 632 triangles,
    1 matériau à couleurs de sommets (8 appels de dessin par bénévole au lieu de 25) ;
    animations `idle`, `marche`, `ramasser`, `repos` (assis) ; pose exportée : debout.
  - Bâtiments : 224 à 378 triangles, un matériau par couleur de la palette.
  - Correctif du lot 1 : la racine des modèles s'appelle `racine` (et non plus l'identifiant,
    déjà porté par l'objet que place le jeu) ; sinon les animations de la racine (râteau,
    pelle, bénévole assis…) envoyaient le modèle à l'origine du monde dans la galerie.
- **Lot 3 — fait (01/12/2026)** : décors du village et de l'Île aux Mouettes (`decor_palmier`,
  `decor_rocher`, `decor_cabane`, `decor_quai`, `decor_parasol`, `decor_transat`), kiosque des
  Mouettes `shop_falaises` (cabane du pêcheur sur pilotis), `radar`, `coffre`, `bouee`.
  - Palmier (228 triangles), rocher (80) et cabane (210) restent légers : ils sont instanciés
    sur la Grande Île ; leur fusion par `geometrieInstanciable` a été vérifiée dans le jeu.
  - Palmes à deux faces dans la géométrie (pas de matériau double face, perdu à la fusion).
  - Animations pour la galerie : `vent` (palmier, parasol), `rotation` (radar),
    `ouverture` (coffre), `flotter` (bouée).
- **Lot 4 — fait (01/12/2026)** : `aspirateur_plage`, `cribleuse`, `camion`, `bateau_collecteur`,
  `drone`, `robot` (unités mobiles : 1 matériau à couleurs de sommets, une primitive par pièce),
  `borne_recharge`, `centrale_solaire`, `usine_recyclage`, et les bateaux `bateau_1` (barque,
  creuse : on s'y tient pendant les traversées) à `bateau_4` (catamaran).
  - Pièces mobiles : roues, brosse, tambour rotatif, hélices, galets de chenilles, bras du robot,
    tapis roulants, grue du chalutier, voiles, voyant, bouffées de vapeur.
  - 168 à 984 triangles, tous sous leur budget.
- **Lot 5 — fait (01/12/2026)** : Grande Île, éléments modulaires par biome — port et ville
  (`decor_conteneur`, `decor_immeuble`, `decor_grue`, kiosque `shop_port`), falaises
  (`decor_falaise` : pan de 20 m raccordable, paroi à strates côté +Z = mer une fois posé),
  forêt (`decor_arbre_tropical`), mangrove (`decor_paletuvier` sur racines-échasses), dunes
  (`decor_oyat`), kiosque principal `shop_touristique` (paillote) ; la plage tropicale réutilise
  palmier et rocher du lot 3.
  - Vérifié en jeu sur la Grande Île avec une sauvegarde de test (paillote, bacs, local,
    bénévoles, machines, palmiers, arbres, immeubles) ; fusion d'instanciation vérifiée.
  - Les modèles posés en série ont une seule couleur pour tous les exemplaires (ex. tous les
    conteneurs sont rouges) : varier les couleurs demanderait du code (couleur par instance).
- **Lot 6 — fait (01/12/2026)** : îles secrètes — `decor_tortue` (instanciée), `decor_phare`
  (optique tournante), `shop_mini_ile` (tente du marchand, lanterne qui se balance),
  `shop_oceanique` (station de recherche), et les mini-îles `mini_ile_banc`, `mini_ile_atoll`,
  `mini_ile_epave` (non utilisées en jeu, modélisées quand même). Vérifié en jeu sur les trois
  îles secrètes avec des sauvegardes de test.
- **Reste** :
  - lot 7 : avatar de joueur — **absent du manifeste** (à ajouter avant ce lot).
- **Constats à trancher** (code non modifié par la session Blender) :
  - les outils ne sont affichés nulle part en jeu (seulement dans la galerie F3) ;
  - le jeu n'utilise pas les animations du bénévole (il l'écrase en hauteur pour le pencher) ;
  - les bénévoles au repos se placent à 3,2 m côté terre du local (derrière la cabane),
    alors que le banc est devant, sous l'auvent ;
  - non utilisés par le jeu : `bateau_2`, `bateau_3`, `bateau_4` (le bateau n'a plus
    d'améliorations), `radar`, `coffre`, `bouee`, `mini_ile_banc`, `mini_ile_atoll`,
    `mini_ile_epave` (modélisés quand même, décision du 01/12/2026) ;
  - aucune animation des décors n'est jouée en jeu (seulement dans la galerie F3) ;
  - dans le navigateur (`npm run jouer`), aucun `.glb` n'est chargé et F3 n'existe pas :
    `window.plateforme` n'est défini que par Electron ;
  - la Grande Île n'a pas d'autres éléments modulaires au manifeste (quais, racines, dunes
    séparés…) : le lot 5 a rendu modulaires les modèles existants, sans en ajouter.

## Commandes
`npm install` · `npm run dev` (F3 : galerie des modèles) · `npm test` · `npm run simuler` · `npm run jouer` ou `Jouer.bat` (navigateur) · `npm run dist` (`.exe`) · `npm run sons`.

## Problèmes connus
- Smart App Control (Windows) bloque `electron.exe` : utiliser `npm run jouer`. Le futur `.exe` devra être signé.
- Durée de jeu ≈ 17 h, contre 20 h visées. Les objets légendaires raccourcissent encore la partie (le simulateur ne les utilise pas).
- Les outils « rapides » demandent de cliquer souvent : maintenir le clic ne ramasse pas en continu.
- Modèles provisoires et sons de synthèse uniquement. Il y a moins de machines visibles que dans les chiffres (volontaire, pour les performances).
