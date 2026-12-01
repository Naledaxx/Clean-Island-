# Crédits — Clean Island

Chaque ressource (modèle, texture, son, police, icône) est listée ici avec sa source
et sa licence. Règle du projet : uniquement des ressources **libres de droits** ou
**créées par nous**.

## Polices

| Fichier | Ressource | Auteur / source | Licence |
|---|---|---|---|
| `assets/polices/nunito-variable-latin.woff2` | Nunito (variable, sous-ensemble latin) | The Nunito Project Authors — https://github.com/googlefonts/nunito (paquet npm `@fontsource-variable/nunito` 5.3.0) | SIL Open Font License 1.1 — texte complet : `assets/polices/OFL-Nunito.txt` |

## Icônes de l'interface

| Fichier | Ressource | Auteur / source | Licence |
|---|---|---|---|
| `src/rendu/ui/icones.js` | Jeu d'icônes SVG (capsule, déchet, outils, valorisation, interface) | Créées pour Clean Island | Propriété du projet |

## Modèles 3D

| Identifiant | Fichier | Auteur / source | Licence | Statut |
|---|---|---|---|---|
| tous | — | Formes provisoires générées par le code (`src/rendu/modeles/formesProvisoires.js`) | Propriété du projet | provisoire |

Les modèles Blender finaux seront ajoutés ici au fur et à mesure (voir CLAUDE.md, conventions Blender).

## Textures

Aucune texture image : les couleurs viennent de la palette (`src/rendu/theme.js`).

## Sons et musique

Tous les sons sont **créés pour Clean Island** par synthèse, avec le script
`tools/generer-sons.mjs` (`npm run sons` les régénère à l'identique).
Licence : propriété du projet. Pour remplacer un son par un fichier libre de droits,
garder le même nom de fichier et mettre à jour cette table.

| Fichier | Usage | Auteur / source | Licence |
|---|---|---|---|
| `assets/sons/ramassage-1.wav`, `-2`, `-3` | ramassage (variantes) | synthèse maison (`tools/generer-sons.mjs`) | propriété du projet |
| `assets/sons/achat.wav` | achat au kiosque | synthèse maison | propriété du projet |
| `assets/sons/vente.wav` | vente des déchets au kiosque | synthèse maison | propriété du projet |
| `assets/sons/palier.wav` | palier de valorisation, zone propre | synthèse maison | propriété du projet |
| `assets/sons/ile.wav` | île propre | synthèse maison | propriété du projet |
| `assets/sons/clic.wav` | clic d'interface | synthèse maison | propriété du projet |
| `assets/sons/refus.wav` | clic pendant la recharge | synthèse maison | propriété du projet |
| `assets/sons/mer.wav` | ambiance mer (boucle 16 s) | synthèse maison | propriété du projet |
| `assets/sons/vent.wav` | ambiance vent (boucle 16 s) | synthèse maison | propriété du projet |
| `assets/sons/succes.wav` | succès débloqué | synthèse maison | propriété du projet |
| `assets/sons/evenement.wav` | début d'un événement | synthèse maison | propriété du projet |
| `assets/sons/decouverte.wav` | île secrète trouvée | synthèse maison | propriété du projet |
| `assets/sons/coup-double.wav` | coup double au ramassage | synthèse maison | propriété du projet |
| `assets/sons/tonnerre-1.wav`, `-2` | tonnerre pendant les tempêtes | synthèse maison | propriété du projet |
| `assets/sons/depart.wav` | corne du bateau au départ | synthèse maison | propriété du projet |
| `assets/sons/pluie.wav` | ambiance pluie (boucle 16 s) | synthèse maison | propriété du projet |
| `assets/sons/oiseaux.wav` | ambiance oiseaux et mouettes (boucle 16 s) | synthèse maison | propriété du projet |
| `assets/sons/machines.wav` | ambiance moteurs des machines (boucle 16 s) | synthèse maison | propriété du projet |
| `assets/sons/musique-printemps.wav`, `-ete`, `-automne`, `-hiver` | musique de chaque saison (boucles de 17 à 27 s) | composition et synthèse maison | propriété du projet |

## Bibliothèques

| Bibliothèque | Source | Licence |
|---|---|---|
| three.js | https://threejs.org | MIT |
| Electron | https://www.electronjs.org | MIT |
