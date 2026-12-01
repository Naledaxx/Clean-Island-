# Palette des modèles 3D — Clean Island

Copie de `PALETTE` de `src/rendu/theme.js`, **seule source des couleurs du jeu**. Les modèles
Blender n'utilisent **que** ces couleurs, avec ces codes exacts (couleur de base sRGB).
Si `theme.js` change, ce fichier et les modèles doivent suivre : les scripts de
`source/blender/` relisent directement `theme.js` à chaque construction.

Dans Blender, chaque couleur est un matériau partagé nommé `pal_<nom>` (Principled BSDF,
rugosité 0,85, **jamais métallique** : le jeu n'a pas de carte d'environnement et le métal
y paraîtrait noir). `pal_<nom>_double_face` = même couleur visible des deux côtés (poches
de filet ouvertes). Les déchets du tapis utilisent un seul matériau `dechet_couleurs`
(blanc × couleurs de sommets prises dans cette palette).


## Sable chaud

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `sable` | `#f3d9a4` | `pal_sable` |  |
| `sableClair` | `#f9e8c3` | `pal_sableClair` |  |
| `sableDore` | `#e9c88a` | `pal_sableDore` |  |
| `sableMouille` | `#d4b07a` | `pal_sableMouille` |  |
| `sableFond` | `#c7ad78` | `pal_sableFond` |  |

## Verts

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `herbe` | `#7cc457` | `pal_herbe` |  |
| `herbeClaire` | `#a5d86b` | `pal_herbeClaire` |  |
| `herbeFoncee` | `#5ba646` | `pal_herbeFoncee` |  |
| `feuillage` | `#3fae4f` | `pal_feuillage` |  |
| `feuillageFonce` | `#2b8f43` | `pal_feuillageFonce` |  |

## Rochers

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `roche` | `#9c958a` | `pal_roche` |  |
| `rocheClaire` | `#b9b2a4` | `pal_rocheClaire` |  |
| `rocheFoncee` | `#77736c` | `pal_rocheFoncee` |  |

## Bleus océan

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `lagon` | `#5fd6cf` | `pal_lagon` |  |
| `oceanClair` | `#36b4d8` | `pal_oceanClair` |  |
| `ocean` | `#2391c4` | `pal_ocean` |  |
| `oceanProfond` | `#145f94` | `pal_oceanProfond` |  |
| `ecume` | `#fbfaf3` | `pal_ecume` |  |
| `reflet` | `#e6fbff` | `pal_reflet` | reflets du soleil sur l'eau |

## Ciel

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `cielZenith` | `#3d97e0` | `pal_cielZenith` |  |
| `cielHorizon` | `#d6efff` | `pal_cielHorizon` |  |
| `brume` | `#cfe9f4` | `pal_brume` |  |
| `soleil` | `#fff0cf` | `pal_soleil` |  |
| `nuage` | `#fdfcf8` | `pal_nuage` |  |
| `nuageOmbre` | `#dfe8ef` | `pal_nuageOmbre` |  |

## Île aux Mouettes : galets et marais

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `galet` | `#bdb7aa` | `pal_galet` |  |
| `galetClair` | `#d6d0c2` | `pal_galetClair` |  |
| `galetFonce` | `#918b7f` | `pal_galetFonce` |  |
| `marais` | `#86a05c` | `pal_marais` |  |
| `maraisFonce` | `#5f7d45` | `pal_maraisFonce` |  |
| `vase` | `#8c7b58` | `pal_vase` |  |

## Grande Île : port, falaises, forêt, mangrove, dunes

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `betonPort` | `#a9a59c` | `pal_betonPort` |  |
| `asphalte` | `#6f7275` | `pal_asphalte` |  |
| `quaiPierre` | `#8f8b84` | `pal_quaiPierre` |  |
| `calcaireClair` | `#ece2cc` | `pal_calcaireClair` |  |
| `foret` | `#3f8f45` | `pal_foret` |  |
| `foretClaire` | `#5aa84e` | `pal_foretClaire` |  |
| `foretSombre` | `#2c6e37` | `pal_foretSombre` |  |
| `mangrove` | `#4f7a3f` | `pal_mangrove` |  |
| `vaseSombre` | `#6b5d43` | `pal_vaseSombre` |  |
| `duneClaire` | `#f6e2b4` | `pal_duneClaire` |  |
| `duneOmbre` | `#e2c58c` | `pal_duneOmbre` |  |

## Îles secrètes

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `corail` | `#ff8a8a` | `pal_corail` |  |
| `corailFonce` | `#d9576b` | `pal_corailFonce` |  |
| `sableBlanc` | `#fbf3df` | `pal_sableBlanc` |  |
| `mousse` | `#4f8f3a` | `pal_mousse` |  |

## Météo

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `pluie` | `#d6e8f5` | `pal_pluie` |  |
| `eclair` | `#f4f7ff` | `pal_eclair` |  |

## Bois et village

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `bois` | `#a9794a` | `pal_bois` |  |
| `boisFonce` | `#6e4a2c` | `pal_boisFonce` |  |
| `tronc` | `#9c6b3f` | `pal_tronc` |  |
| `mur` | `#f2dcb0` | `pal_mur` |  |
| `toit` | `#e0663f` | `pal_toit` |  |
| `porte` | `#7a4a2a` | `pal_porte` |  |

## Matériaux des formes provisoires (machines, bâtiments)

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `metal` | `#c9ced3` | `pal_metal` |  |
| `sombre` | `#2b3a44` | `pal_sombre` |  |
| `beton` | `#8d8f94` | `pal_beton` |  |
| `calcaire` | `#e3d7c1` | `pal_calcaire` |  |
| `peau` | `#f2c9a0` | `pal_peau` |  |
| `violet` | `#7b5ea7` | `pal_violet` |  |
| `gantVert` | `#9be07a` | `pal_gantVert` |  |
| `inconnu` | `#ff00ff` | `pal_inconnu` | modèle sans forme : magenta bien visible |

## Neutres et accents vifs

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `blancCasse` | `#fbf8ef` | `pal_blancCasse` |  |
| `nuit` | `#0c2838` | `pal_nuit` |  |
| `orange` | `#ff8c42` | `pal_orange` |  |
| `jaune` | `#ffcf4a` | `pal_jaune` |  |
| `vert` | `#5fd38d` | `pal_vert` |  |
| `rouge` | `#e8513f` | `pal_rouge` |  |
| `bleuVif` | `#3aa6d8` | `pal_bleuVif` |  |

## Déchets (couleurs vives : bien visibles sur le sable)

| Nom | Code | Matériau Blender | Remarque |
|---|---|---|---|
| `dechetBouteille` | `#5ec4e8` | `pal_dechetBouteille` |  |
| `dechetSac` | `#f6f4ee` | `pal_dechetSac` |  |
| `dechetCanette` | `#e0463c` | `pal_dechetCanette` |  |
| `dechetFilet` | `#2f9a6e` | `pal_dechetFilet` |  |
| `dechetBouchon` | `#ff9d2e` | `pal_dechetBouchon` |  |

## Couleurs du manifeste remplacées

Quelques fiches de `MANIFEST.json` citaient des codes absents de la palette. Ils ont été
remplacés par la couleur de la palette la plus proche (fiches mises à jour) :

| Modèle | Code demandé | Couleur utilisée |
|---|---|---|
| `outil_pince` (mâchoires) | `#222` | `sombre` `#2b3a44` |
| `outil_sac`, `outil_baudrier` (anses, corde) | `#f6f1e4` | `blancCasse` `#fbf8ef` |
| `outil_seau`, `outil_chariot` | `#2f7fd1` | `ocean` `#2391c4` (intérieur `oceanProfond`) |
| `outil_brouette`, `outil_filet_tortues` | `#3fae6a` | `feuillage` `#3fae4f` |
| `outil_filet_tortues`, `outil_hotte` (bois sombre) | `#6b4a2b` | `boisFonce` `#6e4a2c` |
| `outil_epuisette` (poche turquoise) | `#3fb7c4` | `lagon` `#5fd6cf` |
| `bateau_1` (coque bleue) | `#2f7fc1` | `ocean` `#2391c4` |
| `bateau_4` (mât, gréement) | `#1d2b36` | `sombre` `#2b3a44` |
| `centrale_solaire` (cellules) | `#2b5c8a` | `oceanProfond` `#145f94` |
| `decor_arbre_tropical` (tronc) | `#7a5232` | `porte` `#7a4a2a` |
| `decor_oyat` (brins) | `#b9c27a` | `herbeClaire` `#a5d86b` |
| `decor_tortue` (carapace) | `#2f6b3a` | `foretSombre` `#2c6e37` |
| `decor_tortue` (tête, nageoires) | `#3fae6a` | `dechetFilet` `#2f9a6e` |
