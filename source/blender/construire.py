# Clean Island — construit un lot de modèles, exporte les .glb et enregistre le .blend.
# Créé avec Claude et Blender.
# Usage : python construire.py lot1_dechets [lot1_outils …] [--seul id1,id2]
#   (Blender 4.2 en module Python « bpy », ou : blender -b -P construire.py -- lot1_dechets)

import importlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

import clean_island_blender as cib  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
seul = None
maj_manifeste = '--manifeste' in args
args = [a for a in args if a != '--manifeste']
if '--seul' in args:
    i = args.index('--seul')
    seul = set(args[i + 1].split(','))
    args = args[:i] + args[i + 2:]

for lot in args:
    module = importlib.import_module(lot)
    cib.vider_scene()
    bilan = {}
    fiches = {}
    for fabrique in module.MODELES:
        modele = fabrique()
        bilan[modele.id] = modele.triangles()
        fiches[modele.id] = {'triangles': modele.triangles(), 'couleurs': modele.couleurs(), 'mobiles': modele.mobiles,
                             'origine': getattr(modele, 'origine', None)}
        if seul is None or modele.id in seul:
            cib.exporter(modele)
        # Dans le .blend, les noms doivent être uniques : une fois exporté, chaque objet prend
        # le préfixe de son modèle (« outil_pince:machoire_gauche »), le suivant garde des noms propres.
        for o in modele.collection.all_objects:
            o.name = f'{modele.id}:{o.name}'
            if o.data is not None:
                o.data.name = f'{modele.id}:{o.data.name}'
        for o in modele.collection.all_objects:
            if o.animation_data:
                for piste in o.animation_data.nla_tracks:
                    for bande in piste.strips:
                        if bande.action:
                            bande.action.name = f'{modele.id}:{bande.action.name}' 
    chemin_blend = os.path.join(os.path.dirname(os.path.abspath(__file__)), f'{lot}.blend')
    bpy.context.preferences.filepaths.use_file_compression = True
    bpy.context.preferences.filepaths.save_version = 0  # pas de copie .blend1
    bpy.ops.wm.save_as_mainfile(filepath=chemin_blend, compress=True)
    print('BILAN', lot, json.dumps(bilan))
    if maj_manifeste:
        chemin = os.path.join(cib.DOSSIER_MODELES, 'MANIFEST.json')
        manifeste = json.load(open(chemin, encoding='utf-8'))
        for m in manifeste['modeles']:
            f = fiches.get(m['id'])
            if not f or (seul and m['id'] not in seul):
                continue
            m['statut'] = 'final'
            m['polygonesReels'] = f['triangles']  # triangles réellement exportés
            m['couleurs'] = [cib.PALETTE[c] for c in f['couleurs']]
            if f['origine']:
                m['origine'] = f['origine']
            if f['mobiles']:
                m['piecesMobiles'] = f['mobiles']
            elif 'piecesMobiles' in m:
                del m['piecesMobiles']
        with open(chemin, 'w', encoding='utf-8') as sortie:
            sortie.write(json.dumps(manifeste, indent=2, ensure_ascii=False) + '\n')
        print('MANIFESTE mis à jour :', len(fiches), 'fiches')
