# Clean Island — lot 1a : déchets du tapis (créé avec Claude et Blender).
# Très légers (20 à 36 triangles), UN maillage, UN matériau (couleurs de sommets) :
# ils sont instanciés par dizaines de milliers (InstancedMesh).
# Coordonnées du jeu : X à droite, Y en haut, avant -Z ; origine au sol, centrée.

import math

from clean_island_blender import Modele, Piece


def bouteille():
    m = Modele('dechet_bouteille', racine=False)
    p = Piece('bouteille', couleurs_sommets=True)
    # couchée le long de X : fond à -X, goulot et bouchon blanc à +X
    p.tour([(0.037, -0.13), (0.04, 0.035), (0.017, 0.085), (0.017, 0.13)], 'dechetBouteille', seg=5,
           pos=(0, 0.04, 0), axe='x', couleurs=['dechetBouteille', 'dechetBouteille', 'dechetSac'])
    m.ajouter(p)
    return m


def sac():
    m = Modele('dechet_sac', racine=False)
    p = Piece('sac', couleurs_sommets=True)
    p.boule(1.0, 'dechetSac', subdiv=1)  # icosaèdre : 20 triangles

    froisse = [(1.0, 0.9), (0.85, 1.3), (1.1, 0.7), (0.9, 1.1), (1.05, 1.2), (0.8, 0.8),
               (1.0, 1.0), (1.15, 0.9), (0.9, 1.25), (1.0, 0.75), (0.95, 1.1), (1.1, 1.0)]
    verts = list(p.bm.verts)

    def plier(i, v):
        fr, fy = froisse[i % len(froisse)]
        x, y, z = v.x * 0.175 * fr, v.y * 0.05 * fy, v.z * 0.125 * fr
        if v.y < -0.3:
            y = 0.0  # dessous aplati sur le sable
        else:
            y = max(0.0, y + 0.05)
        if v.x > 0.8:  # les deux anses, tirées en arrière et un peu relevées
            x += 0.03
            y += 0.02
        return (x, y, z)

    for i, v in enumerate(verts):
        v.co = plier(i, v.co)
    m.ajouter(p)
    return m


def canette():
    m = Modele('dechet_canette', racine=False)
    p = Piece('canette', couleurs_sommets=True)
    # section hexagonale étirée (×1,155) pour garder 7 cm de haut, pointe à pointe comme plat à plat
    p.cylindre(0.034, 0.034, 0.12, 'dechetCanette', seg=6, pos=(0, 0.035, 0), axe='x', ech=(1.155, 1.0))
    # fonds en aluminium
    for f in p.bm.faces:
        if len(f.verts) == 6:
            f.material_index = p._index('metal')
    # légèrement cabossée : un sommet du dessus enfoncé
    haut = max(p.bm.verts, key=lambda v: v.co.y + 0.001 * v.co.x)
    haut.co.y -= 0.006
    m.ajouter(p)
    return m


def filet():
    m = Modele('dechet_filet', racine=False)
    p = Piece('filet', couleurs_sommets=True)
    bm = p.bm
    # bord irrégulier posé au sol (8 points), 4 bosses de mailles emmêlées, un sommet
    rayons = [1.0, 0.82, 0.95, 0.75, 1.0, 0.88, 0.97, 0.8]
    bord = []
    for i in range(8):
        a = 2 * math.pi * i / 8 + 0.2
        bord.append(bm.verts.new((math.cos(a) * 0.225 * rayons[i], 0.0, math.sin(a) * 0.16 * rayons[i])))
    hauteurs = [0.035, 0.05, 0.03, 0.045]
    bosses = []
    for i in range(4):
        a = 2 * math.pi * (2 * i + 1) / 8 + 0.2
        bosses.append(bm.verts.new((math.cos(a) * 0.11, hauteurs[i], math.sin(a) * 0.08)))
    centre = bm.verts.new((0.01, 0.03, 0.0))
    faces = []
    for i in range(4):
        b, b2 = bosses[i], bosses[(i + 1) % 4]
        r0, r1, r2 = bord[2 * i], bord[2 * i + 1], bord[(2 * i + 2) % 8]
        faces += [bm.faces.new((b, r1, r0)), bm.faces.new((b, r2, r1)), bm.faces.new((b, b2, r2)),
                  bm.faces.new((centre, b2, b))]
    vert = p._index('dechetFilet')
    for f in faces:
        f.material_index = vert
        f.smooth = False
    # flotteur orange pris dans le filet (pyramide à 4 faces)
    p.cylindre(0.03, 0.0, 0.035, 'dechetBouchon', seg=4, pos=(0.12, 0.03, 0.05), axe='y', bouchons=True)
    m.ajouter(p)
    return m


def bouchon():
    m = Modele('dechet_bouchon', racine=False)
    p = Piece('bouchon', couleurs_sommets=True)
    p.cylindre(0.025, 0.025, 0.02, 'dechetBouchon', seg=6, pos=(0, 0.01, 0), axe='y', ech=(1.155, 1.0))
    m.ajouter(p)
    return m


MODELES = [bouteille, sac, canette, filet, bouchon]
