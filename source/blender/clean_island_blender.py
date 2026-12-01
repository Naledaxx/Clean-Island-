# Clean Island — outils de modélisation pour Blender (bpy).
# Créé avec Claude et Blender.
#
# Utilisation : les scripts de lot (lot1.py, …) importent ce module, décrivent
# chaque modèle en COORDONNÉES DU JEU (mètres, X à droite, Y en haut, avant vers -Z),
# puis l'exportent en assets/models/<id>.glb. La conversion vers les axes de Blender
# (Z en haut) est faite ici, et l'export glTF « +Y Up » la refait à l'envers :
# le .glb est donc exactement dans les axes du jeu.
#
# Couleurs : lues dans src/rendu/theme.js (PALETTE) — aucune couleur codée ici.

import math
import os
import re

import bmesh
import bpy
from mathutils import Matrix, Vector

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DOSSIER_MODELES = os.path.join(RACINE, 'assets', 'models')


# ---------------------------------------------------------------- palette
def lire_palette():
    texte = open(os.path.join(RACINE, 'src', 'rendu', 'theme.js'), encoding='utf-8').read()
    bloc = texte[texte.index('export const PALETTE'):]
    bloc = bloc[:bloc.index('});')]
    return {nom: code.lower() for nom, code in re.findall(r"(\w+):\s*'(#[0-9a-fA-F]{6})'", bloc)}


PALETTE = lire_palette()


def srgb_vers_lineaire(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def couleur_lineaire(nom):
    h = PALETTE[nom]
    return tuple(srgb_vers_lineaire(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1.0,)


# ---------------------------------------------------------------- matériaux
RUGOSITE = 0.85  # aspect mat, cartoon ; jamais métallique (pas de carte d'environnement en jeu)


def materiau(nom_couleur):
    """Un matériau par couleur de la palette, partagé par tous les modèles : « pal_<nom> ».
    « <nom>|double » : même couleur, visible des deux côtés (poches de filet ouvertes)."""
    double = nom_couleur.endswith('|double')
    nom_couleur = nom_couleur.split('|')[0]
    nom = f'pal_{nom_couleur}' + ('_double_face' if double else '')
    m = bpy.data.materials.get(nom)
    if m:
        return m
    m = bpy.data.materials.new(nom)
    m.use_backface_culling = not double  # export glTF : doubleSided seulement si nécessaire
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = couleur_lineaire(nom_couleur)
    bsdf.inputs['Roughness'].default_value = RUGOSITE
    bsdf.inputs['Metallic'].default_value = 0.0
    m.diffuse_color = couleur_lineaire(nom_couleur)
    return m


def materiau_couleurs_sommets(nom='dechet_couleurs'):
    """Matériau unique blanc × couleurs de sommets (déchets instanciés, personnages nombreux)."""
    m = bpy.data.materials.get(nom)
    if m:
        return m
    m = bpy.data.materials.new(nom)
    m.use_backface_culling = True
    m.use_nodes = True
    arbre = m.node_tree
    bsdf = arbre.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = RUGOSITE
    bsdf.inputs['Metallic'].default_value = 0.0
    attr = arbre.nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'Couleur'
    arbre.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
    return m


# ---------------------------------------------------------------- axes
# jeu (x, y, z) → Blender (x, -z, y)
JEU_VERS_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def vers_blender(p):
    return Vector((p[0], -p[2], p[1]))


def matrice_jeu(pos=(0, 0, 0), rot=(0, 0, 0), echelle=(1, 1, 1)):
    """Matrice en coordonnées du jeu : échelle, puis rotations X, Y, Z (radians), puis position."""
    m = Matrix.Translation(Vector(pos))
    m = m @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')
    s = Matrix.Diagonal(Vector((echelle[0], echelle[1], echelle[2], 1)))
    return m @ s


# ---------------------------------------------------------------- pièces
class Piece:
    """Un objet Blender construit par primitives, en coordonnées du jeu.

    couleurs_sommets=True : un seul matériau, la couleur de chaque face va dans
    l'attribut « Couleur » (déchets instanciés). Sinon : un matériau par couleur.
    """

    def __init__(self, nom, couleurs_sommets=False, materiau_sommets='dechet_couleurs'):
        self.nom = nom
        self.materiau_sommets = materiau_sommets
        self.bm = bmesh.new()
        self.couleurs_sommets = couleurs_sommets
        self.couleurs = []  # index de matériau → nom de couleur
        self.face_couleur = {}

    def _index(self, c):
        if c.split('|')[0] not in PALETTE:
            raise KeyError(f'couleur hors palette : {c}')
        if c not in self.couleurs:
            self.couleurs.append(c)
        return self.couleurs.index(c)

    def _colorier(self, verts, c, m):
        """Transforme les nouveaux sommets (matrice du jeu) et colore leurs faces."""
        bmesh.ops.transform(self.bm, matrix=m, verts=verts)
        i = self._index(c)
        faces = {f for v in verts for f in v.link_faces}
        for f in faces:
            f.material_index = i
            f.smooth = False
        return verts

    # --- primitives (toutes centrées sur leur boîte englobante sauf indication)
    def boite(self, l, h, p, c, pos=(0, 0, 0), rot=(0, 0, 0), base=True):
        """Boîte l×h×p ; base=True : posée avec sa base à pos.y."""
        r = bmesh.ops.create_cube(self.bm, size=1.0)
        y = pos[1] + (h / 2 if base else 0)
        m = matrice_jeu((pos[0], y, pos[2]), rot) @ Matrix.Diagonal(Vector((l, h, p, 1)))
        return self._colorier(r['verts'], c, m)

    def cylindre(self, r1, r2, longueur, c, seg=6, pos=(0, 0, 0), rot=(0, 0, 0), axe='y',
                 bouchons=True, ech=(1, 1)):
        """Cylindre/cône le long de l'axe ('x', 'y', 'z'), centré en pos.
        r1 = rayon côté négatif de l'axe, r2 = côté positif. ech = aplatissement de la section."""
        r = bmesh.ops.create_cone(self.bm, cap_ends=bouchons, cap_tris=False, segments=seg,
                                  radius1=r1, radius2=r2, depth=longueur)
        # create_cone : axe Z local. On le couche selon l'axe voulu (en coordonnées du jeu).
        orient = {'z': Matrix.Identity(4),
                  'y': Matrix.Rotation(-math.pi / 2, 4, 'X'),
                  'x': Matrix.Rotation(math.pi / 2, 4, 'Y')}[axe]
        sx, sy = ech
        m = matrice_jeu(pos, rot) @ orient @ Matrix.Diagonal(Vector((sx, sy, 1, 1)))
        return self._colorier(r['verts'], c, m)

    def boule(self, rayon, c, pos=(0, 0, 0), ech=(1, 1, 1), rot=(0, 0, 0), subdiv=1):
        r = bmesh.ops.create_icosphere(self.bm, subdivisions=subdiv, radius=rayon)
        m = matrice_jeu(pos, rot, ech)
        return self._colorier(r['verts'], c, m)

    def tore(self, R, r, c, seg=12, seg_tube=4, arc=2 * math.pi, pos=(0, 0, 0), rot=(0, 0, 0)):
        """Anneau dans le plan XZ du jeu (horizontal), centré en pos. arc < 2π : anneau ouvert."""
        ferme = arc >= 2 * math.pi - 1e-6
        n = seg if ferme else seg + 1
        anneaux = []
        for i in range(n):
            a = arc * i / seg
            centre = Vector((math.cos(a) * R, 0, math.sin(a) * R))
            radial = Vector((math.cos(a), 0, math.sin(a)))
            anneau = []
            for j in range(seg_tube):
                b = 2 * math.pi * j / seg_tube + math.pi / seg_tube
                p = centre + radial * (math.cos(b) * r) + Vector((0, math.sin(b) * r, 0))
                anneau.append(self.bm.verts.new(p))
            anneaux.append(anneau)
        verts = [v for a in anneaux for v in a]
        bornes = n if ferme else n - 1
        for i in range(bornes):
            a, b = anneaux[i], anneaux[(i + 1) % n]
            for j in range(seg_tube):
                k = (j + 1) % seg_tube
                self.bm.faces.new((a[j], a[k], b[k], b[j]))
        if not ferme:
            self.bm.faces.new(list(reversed(anneaux[0])))
            self.bm.faces.new(anneaux[-1])
        return self._colorier(verts, c, matrice_jeu(pos, rot))

    def tour(self, profil, c, seg=8, pos=(0, 0, 0), rot=(0, 0, 0), axe='y', bouchons=True, couleurs=None):
        """Solide de révolution : profil = [(rayon, hauteur), …] le long de l'axe.
        couleurs = liste (une par tronçon) pour colorer chaque tronçon différemment."""
        anneaux = []
        for (rr, hh) in profil:
            anneau = []
            for j in range(seg):
                a = 2 * math.pi * j / seg
                anneau.append(self.bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, hh)))
            anneaux.append(anneau)
        faces_par_troncon = []
        for i in range(len(anneaux) - 1):
            a, b = anneaux[i], anneaux[i + 1]
            fs = [self.bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j])) for j in range(seg)]
            faces_par_troncon.append(fs)
        bouts = []
        if bouchons:
            if profil[0][0] > 1e-6:
                bouts.append(self.bm.faces.new(list(reversed(anneaux[0]))))
            if profil[-1][0] > 1e-6:
                bouts.append(self.bm.faces.new(anneaux[-1]))
        verts = [v for a in anneaux for v in a]
        orient = {'z': Matrix.Identity(4),
                  'y': Matrix.Rotation(-math.pi / 2, 4, 'X'),
                  'x': Matrix.Rotation(math.pi / 2, 4, 'Y')}[axe]
        self._colorier(verts, c, matrice_jeu(pos, rot) @ orient)
        bmesh.ops.recalc_face_normals(self.bm, faces=[f for fs in faces_par_troncon for f in fs] + bouts)
        if couleurs:
            for fs, cc in zip(faces_par_troncon, couleurs):
                for f in fs:
                    f.material_index = self._index(cc)
            if bouts:
                bouts[0].material_index = self._index(couleurs[0])
                bouts[-1].material_index = self._index(couleurs[-1])
        return verts

    def poly(self, points, c):
        """Polygone libre (points en coordonnées du jeu, ordre anti-horaire vu de l'extérieur)."""
        vs = [self.bm.verts.new(p) for p in points]
        f = self.bm.faces.new(vs)
        f.material_index = self._index(c)
        f.smooth = False
        return vs

    def prisme(self, contour, y0, y1, c, rot=(0, 0, 0), pos=(0, 0, 0)):
        """Extrusion verticale d'un contour (x, z) entre y0 et y1 (contour anti-horaire vu du dessus)."""
        bas = [self.bm.verts.new((x, y0, z)) for x, z in contour]
        haut = [self.bm.verts.new((x, y1, z)) for x, z in contour]
        n = len(contour)
        faces = [self.bm.faces.new(list(reversed(haut))), self.bm.faces.new(bas)]
        for i in range(n):
            j = (i + 1) % n
            faces.append(self.bm.faces.new((bas[i], bas[j], haut[j], haut[i])))
        self._colorier(bas + haut, c, matrice_jeu(pos, rot))
        bmesh.ops.recalc_face_normals(self.bm, faces=faces)
        return bas + haut

    def baton(self, a, b, r1, r2, c, seg=5):
        """Cylindre (ou cône) qui relie exactement le point a (rayon r1) au point b (rayon r2)."""
        a, b = Vector(a), Vector(b)
        d = b - a
        r = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg,
                                  radius1=r1, radius2=r2, depth=d.length)
        rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        m = Matrix.Translation((a + b) / 2) @ rot
        return self._colorier(r['verts'], c, m)

    def prisme_x(self, contour_zy, x0, x1, c):
        """Extrusion le long de X d'un contour (z, y) : toits à deux pans, chenilles, coques…"""
        v = self.prisme(list(contour_zy), x0, x1, c)
        for s in v:
            a, b, d = s.co
            s.co = (b, d, a)
        return v

    def deformer(self, fonction, verts=None):
        """Applique fonction(Vector) → Vector à des sommets (tous par défaut), en coordonnées du jeu."""
        for v in (verts if verts is not None else self.bm.verts):
            v.co = Vector(fonction(v.co.copy()))

    def triangles(self):
        return sum(len(f.verts) - 2 for f in self.bm.faces)

    def finir(self, parent=None, pivot=(0, 0, 0), collection=None, local=False):
        """Crée l'objet Blender. pivot (jeu) = origine de l'objet (axe des pièces mobiles).
        local=False : la pièce a été construite en coordonnées du modèle ;
        local=True : elle a été construite autour de son propre pivot (roue, mâchoire…)."""
        if not local:
            bmesh.ops.translate(self.bm, vec=-Vector(pivot), verts=self.bm.verts)
        bmesh.ops.transform(self.bm, matrix=JEU_VERS_BLENDER, verts=self.bm.verts)
        if getattr(self, 'recalculer_normales', True):
            bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        maillage = bpy.data.meshes.new(self.nom)
        if self.couleurs_sommets:
            couche = self.bm.loops.layers.float_color.new('Couleur')
            for f in self.bm.faces:
                coul = couleur_lineaire(self.couleurs[f.material_index].split('|')[0])
                for boucle in f.loops:
                    boucle[couche] = coul
                f.material_index = 0
        self.bm.to_mesh(maillage)
        self.bm.free()
        if self.couleurs_sommets:
            maillage.materials.append(materiau_couleurs_sommets(self.materiau_sommets))
            maillage.color_attributes.active_color = maillage.color_attributes['Couleur']
        else:
            for c in self.couleurs:
                maillage.materials.append(materiau(c))
        for p in maillage.polygons:
            p.use_smooth = False
        obj = bpy.data.objects.new(self.nom, maillage)
        (collection or bpy.context.scene.collection).objects.link(obj)
        if parent is not None:
            obj.parent = parent
            # pivot en coordonnées du modèle : on retire la position (cumulée) des parents,
            # qui ne sont jamais tournés au moment de la construction
            position_parent = Vector((0, 0, 0))
            p = parent
            while p is not None:
                position_parent += p.location
                p = p.parent
            obj.location = vers_blender(pivot) - position_parent
        else:
            obj.location = vers_blender(pivot)
        return obj


# ---------------------------------------------------------------- modèles
class Modele:
    """Un modèle = une collection Blender, une racine (vide) à l'origine du manifeste."""

    def __init__(self, id_modele, racine=True):
        self.id = id_modele
        self.collection = bpy.data.collections.new(id_modele)
        bpy.context.scene.collection.children.link(self.collection)
        self.racine = None
        if racine:
            # « racine », jamais l'identifiant : le jeu nomme déjà ainsi l'objet qu'il place,
            # et une animation de la racine viserait alors cet objet (le modèle partirait à l'origine)
            self.racine = bpy.data.objects.new('racine', None)
            self.racine.empty_display_size = 0.05
            self.collection.objects.link(self.racine)
        self.pieces = []
        self.mobiles = []  # pièces mobiles : notées dans le manifeste (objet, mouvement, axe, pivot)

    def mobile(self, obj, mouvement, axe, pivot):
        self.mobiles.append({'objet': obj.name, 'mouvement': mouvement, 'axe': axe.upper(),
                             'pivot': [round(v, 3) for v in pivot]})

    def couleurs(self):
        noms = []
        for o in self.pieces:
            for m in o.data.materials:
                if m.name.startswith('pal_'):
                    n = m.name[4:].replace('_double_face', '')
                    if n not in noms:
                        noms.append(n)
            if 'Couleur' in o.data.color_attributes:
                attr = o.data.color_attributes['Couleur']
                for d in attr.data:
                    c = tuple(round(x, 4) for x in d.color[:3])
                    for n in PALETTE:
                        if tuple(round(x, 4) for x in couleur_lineaire(n)[:3]) == c and n not in noms:
                            noms.append(n)
        return noms

    def ajouter(self, piece, pivot=(0, 0, 0), parent=None, local=False):
        obj = piece.finir(parent=parent or self.racine, pivot=pivot, collection=self.collection, local=local)
        self.pieces.append(obj)
        return obj

    def triangles(self):
        n = 0
        for o in self.pieces:
            n += sum(len(p.vertices) - 2 for p in o.data.polygons)
        return n


# Rotations en coordonnées du jeu → canal de rotation_euler de Blender.
# jeu X = Blender X ; jeu Y = Blender Z ; jeu Z = -Blender Y
AXES = {'x': (0, 1), 'y': (2, 1), 'z': (1, -1)}
POSITIONS = {'x': (0, 1), 'y': (2, 1), 'z': (1, -1)}


def animer(obj, nom, cles, propriete='rotation', axe='x', ips=24, lineaire=False, maintien=True,
           tous_canaux=False):
    """Ajoute l'animation `nom` (piste NLA du même nom) à obj.
    cles = [(temps en s, valeur)] ; rotation en radians ou déplacement en mètres, axe du jeu.
    Plusieurs objets peuvent porter une piste du même nom : l'export les réunit en un clip."""
    if propriete == 'echelle':  # échelle uniforme (voyant qui clignote, vapeur qui gonfle)
        obj.animation_data_create()
        action = bpy.data.actions.new(f'{nom}_{obj.name}')
        obj.animation_data.action = action
        for t, v in cles:
            obj.scale = (v, v, v)
            obj.keyframe_insert('scale', frame=1 + t * ips)
        obj.scale = (1, 1, 1)
        piste = obj.animation_data.nla_tracks.new()
        piste.name = nom
        piste.strips.new(nom, 1, action)
        obj.animation_data.action = None
        return
    canal, signe = (AXES if propriete == 'rotation' else POSITIONS)[axe]
    chemin = 'rotation_euler' if propriete == 'rotation' else 'location'
    depart = getattr(obj, chemin)[canal]
    obj.animation_data_create()
    action = bpy.data.actions.new(f'{nom}_{obj.name}')
    obj.animation_data.action = action
    for t, v in cles:
        valeurs = getattr(obj, chemin)
        valeurs[canal] = depart + signe * v
        if tous_canaux:
            # tous les canaux de rotation et de position sont clés : à l'export, cette
            # animation remplace entièrement les autres pistes de l'objet (pas de mélange)
            obj.keyframe_insert('rotation_euler', frame=1 + t * ips)
            obj.keyframe_insert('location', frame=1 + t * ips)
        else:
            obj.keyframe_insert(chemin, index=canal, frame=1 + t * ips)
    valeurs = getattr(obj, chemin)
    valeurs[canal] = depart
    if lineaire:
        for courbe in action.fcurves:
            for k in courbe.keyframe_points:
                k.interpolation = 'LINEAR'
    piste = obj.animation_data.nla_tracks.new()
    piste.name = nom
    bande = piste.strips.new(nom, 1, action)
    if not maintien:
        # hors de sa plage, l'animation n'agit pas : le modèle exporté garde sa pose de repos
        bande.extrapolation = 'NOTHING'
    
    obj.animation_data.action = None


def vider_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.actions, bpy.data.cameras, bpy.data.lights):
        for d in list(coll):
            coll.remove(d)


def exporter(modele):
    """Exporte la collection du modèle seule dans assets/models/<id>.glb."""
    couche = bpy.context.view_layer.layer_collection.children[modele.collection.name]
    bpy.context.view_layer.active_layer_collection = couche
    chemin = os.path.join(DOSSIER_MODELES, f'{modele.id}.glb')
    bpy.context.scene.frame_set(0)  # avant toute animation : pose de repos
    bpy.ops.export_scene.gltf(
        filepath=chemin,
        export_format='GLB',
        use_active_collection=True,
        use_active_collection_with_nested=True,
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=False,
        export_tangents=False,
        export_materials='EXPORT',
        export_vertex_color='MATERIAL',
        export_all_vertex_colors=False,
        export_cameras=False,
        export_lights=False,
        export_extras=False,
        export_animations=True,
        export_animation_mode='NLA_TRACKS',
        export_force_sampling=True,
        export_optimize_animation_size=getattr(modele, 'optimiser_animations', True),
        export_optimize_animation_keep_anim_object=not getattr(modele, 'optimiser_animations', True),
        export_skins=False,
        export_morph=False,
    )
    return chemin
