# Sources Blender des modèles — Clean Island

Modèles **créés avec Claude et Blender** (Blender 4.2 LTS). Chaque modèle est décrit par
un script Python : on peut le reconstruire à l'identique, ou ouvrir le `.blend` pour le
retoucher à la main.

| Fichier | Rôle |
|---|---|
| `clean_island_blender.py` | Bibliothèque : palette lue dans `src/rendu/theme.js`, matériaux `pal_<couleur>`, primitives low poly en **coordonnées du jeu** (X droite, Y haut, avant -Z), pièces mobiles, animations (pistes NLA), export `.glb`. |
| `construire.py` | Construit un ou plusieurs lots, exporte `assets/models/<id>.glb`, enregistre `<lot>.blend`, et avec `--manifeste` met à jour `MANIFEST.json` (statut, triangles réels, couleurs, pièces mobiles). |
| `lot1_dechets.py` / `.blend` | Lot 1a : les 5 déchets du tapis (20 à 36 triangles, 1 maillage, 1 matériau). |
| `lot1_outils.py` / `.blend` | Lot 1b : les 25 outils (dont 3 légendaires). |
| `verifier_glb.mjs` | Relit chaque `.glb` avec le GLTFLoader du jeu : taille (±10 % du manifeste), budget, couleurs **exactement** dans la palette, animations attendues. |

## Reconstruire

Avec Blender installé (version 4.2 conseillée) :

```bash
blender -b -P source/blender/construire.py -- lot1_dechets lot1_outils --manifeste
```

Ou avec le module Python `bpy` (Python 3.11) : `pip install bpy==4.2.*`, puis
`python source/blender/construire.py lot1_dechets lot1_outils --manifeste`.

Vérifier ensuite :

```bash
node source/blender/verifier_glb.mjs
```

`--seul id1,id2` n'exporte que ces modèles (le `.blend` du lot est quand même réécrit).

## Retoucher un modèle à la main

Ouvrir le `.blend` du lot : une collection par modèle, une racine (objet vide) `racine`
à l'origine du manifeste (jamais nommée comme l'identifiant : le jeu donne déjà ce nom à
l'objet qu'il place, et une animation de la racine le déplacerait). Les objets des modèles sont préfixés
(`outil_pince:machoire_gauche`) car Blender impose des noms uniques ; dans le `.glb`,
les noms sont sans préfixe. Après une retouche manuelle, exporter la collection seule
(glTF binaire, +Y Up, animations : pistes NLA, une piste par animation, du même nom sur chaque pièce) — mais attention, relancer
`construire.py` écrase le `.glb` avec la version du script.

## Règles suivies

- 1 unité = 1 m, Y en haut, avant vers -Z, origine du manifeste.
- Couleurs unies de la palette (`assets/models/PALETTE.md`), pas de texture, pas de métal.
- Faces arrière masquées (sauf poches de filet ouvertes : matériau `_double_face`).
- Ombrage plat (low poly). Pièces mobiles en objets séparés, pivot à l'articulation ;
  leur axe et leur pivot sont notés dans `piecesMobiles` du manifeste.
- Déchets du tapis : un seul maillage et un seul matériau (couleurs de sommets),
  pour l'instanciation par dizaines de milliers.
