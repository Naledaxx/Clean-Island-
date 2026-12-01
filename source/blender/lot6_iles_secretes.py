# Clean Island — lot 6 : îles secrètes (créé avec Claude et Blender).
# Tortue, phare, marchand mystérieux, station de recherche, et les trois mini-îles
# (banc de sable, atoll, épave), modélisées même si le jeu ne les pose pas encore.
# Coordonnées du jeu : X à droite, Y en haut, avant vers -Z ; origine au sol, centrée,
# ou au niveau de la mer pour les mini-îles (partie immergée comprise).

import math

from mathutils import Vector

from clean_island_blender import Modele, Piece, animer, matrice_jeu
from lot3_decors import palme
from lot4_machines import coque

PI = math.pi


def boucle(valeurs, duree):
    n = len(valeurs) - 1
    return [(duree * i / n, v) for i, v in enumerate(valeurs)]


def alea(i):
    x = math.sin(i * 127.1 + 311.7) * 43758.5453
    return x - math.floor(x)


def petit_palmier(p, x, z, h=3.2, sol=0.0, k=0):
    """Palmier réduit (tronc + 6 palmes à deux faces) dans une pièce existante."""
    p.tour([(0.16, sol), (0.13, sol + h * 0.5), (0.1, sol + h)], 'tronc', seg=6, pos=(x, 0, z), axe='y',
           couleurs=['tronc', 'bois'])
    for i in range(6):
        palme(p, i * PI / 3 + 0.4 * k, 1.8, 'feuillage' if i % 2 else 'feuillageFonce', base=(x, sol + h, z),
              montee=0.5)


# ---------------------------------------------------------------- tortue
def tortue():
    m = Modele('decor_tortue')
    c = Piece('carapace')
    v = c.boule(1.0, 'foretSombre', subdiv=2)
    c.deformer(lambda q: (q[0] * 0.32, max(q[1], -0.2) * 0.2 + 0.13, q[2] * 0.42), v)
    for i, f in enumerate(c.bm.faces):  # écailles plus claires, en damier
        f.normal_update()
        if f.normal.y > 0.3 and i % 3 == 0:
            f.material_index = c._index('foret')
    o = m.ajouter(c, pivot=(0, 0.1, 0))
    m.mobile(o, 'echelle', 'xyz', (0, 0.1, 0))
    animer(o, 'respirer', boucle([1.0, 1.04, 1.0, 1.0], 3.0), 'echelle')
    p = Piece('corps')
    p.boule(0.1, 'dechetFilet', pos=(0, 0.11, -0.47), ech=(0.9, 0.75, 1.2), subdiv=1)  # tête
    for x in (-0.07, 0.07):
        p.boite(0.02, 0.022, 0.022, 'sombre', pos=(x, 0.135, -0.52))  # yeux, sur les côtés de la tête
    p.cylindre(0.07, 0.08, 0.12, 'dechetFilet', seg=5, pos=(0, 0.1, -0.36), axe='z')  # cou
    for cote in (-1, 1):  # nageoires avant (longues, vers l'arrière) et arrière
        p.boite(0.24, 0.03, 0.12, 'dechetFilet', pos=(cote * 0.25, 0.04, -0.2), rot=(0, cote * 0.55, 0), base=False)
        p.boite(0.16, 0.03, 0.12, 'dechetFilet', pos=(cote * 0.22, 0.03, 0.38), rot=(0, -cote * 0.6, 0), base=False)
    p.cylindre(0.0, 0.03, 0.1, 'dechetFilet', seg=4, pos=(0, 0.05, 0.48), axe='z')  # queue
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- phare
def phare():
    m = Modele('decor_phare')
    p = Piece('tour')
    p.cylindre(2.0, 2.0, 0.4, 'rocheClaire', seg=10, pos=(0, 0.2, 0), axe='y')  # socle
    profil = [(1.7, 0.4), (1.5, 3.6), (1.33, 6.8), (1.16, 10.0), (1.05, 11.0)]
    p.tour(profil, 'blancCasse', seg=10, axe='y', couleurs=['blancCasse', 'rouge', 'blancCasse', 'rouge'])
    p.boite(0.7, 1.4, 0.06, 'porte', pos=(0, 0.4, -1.69))  # porte
    for y, ang in ((4.2, 0.0), (7.4, PI)):
        p.boite(0.35, 0.55, 0.06, 'oceanProfond', pos=(math.sin(ang) * -1.43, y, math.cos(ang) * -1.43),
                rot=(0, ang, 0))  # fenêtres
    p.cylindre(1.6, 1.6, 0.2, 'sombre', seg=10, pos=(0, 11.1, 0), axe='y')  # galerie
    p.cylindre(1.55, 1.55, 0.5, 'sombre', seg=10, pos=(0, 11.45, 0), axe='y', bouchons=False)  # garde-corps
    p.cylindre(0.85, 0.85, 1.5, 'oceanClair', seg=8, pos=(0, 11.95, 0), axe='y')  # lanterne vitrée
    for i in range(8):  # montants de la lanterne
        a = i * PI / 4 + PI / 8
        p.boite(0.06, 1.5, 0.06, 'rouge', pos=(math.cos(a) * 0.82, 11.2, math.sin(a) * 0.82))
    p.cylindre(1.0, 0.0, 1.1, 'rouge', seg=8, pos=(0, 13.25, 0), axe='y')  # coupole
    p.boule(0.15, 'rouge', pos=(0, 13.9, 0), subdiv=1)
    m.ajouter(p)
    lum = Piece('lumiere')  # optique tournante : deux faisceaux jaunes
    lum.cylindre(0.35, 0.35, 0.6, 'jaune', seg=8, axe='y')
    for cote in (-1, 1):
        lum.boite(0.25, 0.3, 0.6, 'jaune', pos=(0, 0, cote * 0.5), base=False)
    o = m.ajouter(lum, pivot=(0, 11.95, 0), local=True)
    m.mobile(o, 'rotation', 'y', (0, 11.95, 0))
    animer(o, 'lumiere', [(0, 0), (4.0, 2 * PI)], 'rotation', 'y', lineaire=True)
    return m


# ---------------------------------------------------------------- marchand mystérieux
def shop_mini_ile():
    m = Modele('shop_mini_ile')
    p = Piece('tente')
    p.cylindre(1.0, 1.15, 0.12, 'bois', seg=8, pos=(0, 0.06, 0), axe='y')  # plancher
    p.cylindre(1.15, 0.05, 2.5, 'violet', seg=8, pos=(0, 1.35, 0), axe='y', rot=(0, PI / 8, 0))  # tente
    p.cylindre(0.03, 0.03, 0.4, 'bois', seg=4, pos=(0, 2.75, 0), axe='y')  # mât
    p.boite(0.3, 0.2, 0.01, 'jaune', pos=(0.15, 2.85, 0))  # fanion
    # entrée sombre en façade (-Z) et pans relevés
    bm = p.bm
    porte = [(-0.45, 0.12, -1.0), (0.45, 0.12, -1.0), (0.0, 1.5, -0.6)]
    vs = [bm.verts.new(q) for q in porte]
    f = bm.faces.new(vs[::-1])
    f.material_index = p._index('sombre')
    # étoiles dorées sur la toile
    for i in range(7):
        a = i * 2 * PI / 7 + 0.5
        h = 0.5 + 1.2 * alea(i)
        r = 1.15 - (h - 0.1) / 2.5 * 1.1 + 0.02
        p.boite(0.12, 0.12, 0.02, 'jaune', pos=(math.cos(a) * r, h, math.sin(a) * r),
                rot=(0, -a + PI / 2, PI / 4), base=False)
    # coffre ouvert plein d'or, à côté de l'entrée
    p.boite(0.6, 0.35, 0.4, 'bois', pos=(0.85, 0.0, -0.9))
    p.boite(0.55, 0.06, 0.35, 'jaune', pos=(0.85, 0.34, -0.9))
    p.boite(0.6, 0.38, 0.06, 'bois', pos=(0.85, 0.5, -0.68), rot=(-0.3, 0, 0))
    m.ajouter(p)
    # lanterne suspendue à une potence, qui se balance (pivot au crochet)
    po = Piece('potence')
    po.cylindre(0.04, 0.04, 2.0, 'bois', seg=4, pos=(-1.0, 1.0, -0.9), axe='y')
    po.boite(0.5, 0.05, 0.05, 'bois', pos=(-0.8, 1.95, -0.9))
    m.ajouter(po)
    la = Piece('lanterne')
    la.cylindre(0.008, 0.008, 0.25, 'sombre', seg=3, pos=(0, -0.12, 0), axe='y')
    la.boite(0.16, 0.22, 0.16, 'jaune', pos=(0, -0.45, 0))
    la.cylindre(0.12, 0.0, 0.1, 'sombre', seg=4, pos=(0, -0.18, 0), axe='y', rot=(0, PI / 4, 0))
    piv = (-0.6, 1.93, -0.9)
    o = m.ajouter(la, pivot=piv, local=True)
    m.mobile(o, 'rotation', 'z', piv)
    animer(o, 'lanterne', boucle([0, 0.15, 0, -0.15, 0], 2.5), 'rotation', 'z')
    return m


# ---------------------------------------------------------------- station de recherche
def shop_oceanique():
    m = Modele('shop_oceanique', racine=False)
    p = Piece('station')
    for x in (-2.2, 2.2):  # pilotis
        for z in (-2.2, 2.2):
            p.cylindre(0.15, 0.15, 0.6, 'metal', seg=6, pos=(x, 0.3, z), axe='y')
    p.boite(5.0, 0.25, 5.0, 'beton', pos=(0, 0.55, 0))  # plateforme
    p.boite(4.9, 0.05, 0.05, 'jaune', pos=(0, 0.8, -2.45))  # bord de sécurité
    p.tour([(1.4, 0.8), (1.5, 1.0), (1.5, 2.8), (1.2, 3.25), (0.0, 3.35)], 'blancCasse', seg=10, pos=(-0.3, 0, 0.3),
           axe='y', couleurs=['blancCasse', 'blancCasse', 'blancCasse', 'blancCasse'])  # module rond
    p.cylindre(1.52, 1.52, 0.25, 'orange', seg=10, pos=(-0.3, 1.25, 0.3), axe='y')  # bande orange
    for i in range(5):  # hublots
        a = -PI / 2 + (i - 2) * 0.55
        p.cylindre(0.2, 0.2, 0.08, 'bleuVif', seg=8, pos=(-0.3 + math.cos(a) * 1.5, 2.0, 0.3 + math.sin(a) * 1.5),
                   axe='z', rot=(0, -a - PI / 2, 0))
    p.boite(0.8, 1.6, 0.08, 'sombre', pos=(0.5, 0.8, -1.12), rot=(0, 0.5, 0))  # sas
    p.cylindre(0.04, 0.04, 0.8, 'sombre', seg=4, pos=(0.4, 3.65, 0.8), axe='y')  # antenne
    p.cylindre(0.35, 0.05, 0.15, 'blancCasse', seg=8, pos=(0.4, 3.6, 0.8), axe='y', rot=(0.6, 0, 0))  # parabole
    p.boite(1.6, 0.05, 1.0, 'bleuVif', pos=(1.4, 1.6, 1.6), rot=(-0.5, 0, 0), base=False)  # panneau solaire
    p.boite(0.08, 0.8, 0.08, 'metal', pos=(1.4, 0.8, 1.6))
    # petite grue de mise à l'eau et bouée orange
    p.cylindre(0.08, 0.08, 1.6, 'orange', seg=5, pos=(2.1, 1.6, -1.6), axe='y')
    p.boite(0.12, 0.12, 0.9, 'orange', pos=(2.1, 2.4, -1.95), base=False)
    p.cylindre(0.2, 0.2, 0.35, 'orange', seg=6, pos=(2.1, 1.7, -2.3), axe='y')
    for y in (0.15, 0.4):  # échelle
        p.boite(0.5, 0.04, 0.05, 'metal', pos=(-1.8, y, -2.55))
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- mini-îles (origine : niveau de la mer)
def colorer_sable(p, mouille_sous=0.15):
    for f in p.bm.faces:
        if f.calc_center_median().y < mouille_sous:
            f.material_index = p._index('sableMouille')


def banc():
    m = Modele('mini_ile_banc', racine=False)
    p = Piece('banc')
    v = p.boule(1.0, 'sable', subdiv=2)
    p.deformer(lambda q: (q[0] * 10 * (1 + 0.05 * math.sin(q[2] * 5)), q[1] * 1.0 if q[1] > 0 else q[1] * 2.6, q[2] * 7), v)
    p.deformer(lambda q: (q[0], max(q[1], -1.8), q[2]), v)
    colorer_sable(p)
    petit_palmier(p, 2.0, 0.3, h=2.6, sol=0.85)
    for i in range(4):  # coquillages et étoile de mer
        p.boule(0.15, 'corail' if i % 2 else 'blancCasse', pos=(-4 + i * 2.2, 0.9 + 0.3 * alea(i), -2 + i), subdiv=1,
                ech=(1.0, 0.5, 1.0))
    p.boule(0.7, 'roche', pos=(-6.0, 0.3, 2.0), ech=(1.3, 0.8, 1.0), subdiv=1)
    m.ajouter(p)
    return m


def atoll():
    m = Modele('mini_ile_atoll', racine=False)
    p = Piece('atoll')
    # anneau de sable (de r = 6 à r = 15), qui plonge à l'extérieur
    p.tour([(15.0, -1.8), (13.5, -0.2), (11.5, 0.5), (8.5, 0.5), (6.5, 0.0), (5.5, -0.4)], 'sable', seg=16, axe='y',
           bouchons=False, couleurs=['sableMouille', 'sable', 'sable', 'sable', 'sableMouille'])
    p.cylindre(6.0, 6.0, 0.1, 'lagon', seg=16, pos=(0, -0.05, 0), axe='y')  # lagon minuscule
    p.cylindre(15.0, 15.0, 0.05, 'sableFond', seg=16, pos=(0, -1.82, 0), axe='y')  # fond
    for i in range(11):  # rochers sur l'anneau
        a = i * 2 * PI / 11 + 0.3 * alea(i)
        r = 10.0 + 1.6 * alea(i + 20)
        h = 0.8 + 0.6 * alea(i + 40)
        v = p.boule(1.0, 'roche' if i % 3 else 'rocheFoncee', pos=(math.cos(a) * r, 0.4, math.sin(a) * r),
                    ech=(1.4 + alea(i + 3), h * 1.1, 1.2), subdiv=1)
    petit_palmier(p, 10.0, 3.0, h=1.6, sol=0.5)
    m.ajouter(p)
    return m


def epave():
    m = Modele('mini_ile_epave', racine=False)
    p = Piece('recif')
    for i in range(7):  # récif rocheux
        a = i * 2 * PI / 7
        p.boule(1.0, 'roche' if i % 2 else 'rocheFoncee',
                pos=(math.cos(a) * (3.5 + 2 * alea(i)), -0.4, math.sin(a) * (3.0 + 2 * alea(i + 9))),
                ech=(2.4, 1.3 + 0.6 * alea(i + 4), 1.8), subdiv=1)
    p.boule(1.0, 'sableMouille', pos=(0, -1.0, 0), ech=(6.5, 1.0, 6.0), subdiv=1)
    m.ajouter(p)
    c = Piece('coque')
    v = coque(c, 12.0, 4.6, 1.6, -1.6, -0.9, 'boisFonce', 'dechetFilet', 'bois', 'boisFonce', epaisseur=0.15,
              hauteur_bande=0.5)
    for i in range(6):  # bordages arrachés sur le flanc
        c.boite(0.12, 0.25, 1.4, 'bois', pos=(2.35, 0.6 - i * 0.3, -2 + i * 0.9), rot=(0, 0, 0.3 * alea(i)))
    c.cylindre(0.2, 0.15, 6.5, 'boisFonce', seg=6, pos=(0, 3.4, -1.0), axe='y', rot=(0.25, 0, 0.3))  # mât brisé
    for i in range(5):  # algues
        c.boule(0.4, 'dechetFilet', pos=(-1.8 + i * 0.9, -0.6, 3.0 - i * 1.3), ech=(1.0, 0.4, 1.4), subdiv=1)
    M = matrice_jeu((0.5, 0.6, 0.0), (0.15, 0.4, 0.35))
    c.deformer(lambda q: tuple(M @ Vector(q)))  # couchée de travers sur le récif
    m.ajouter(c)
    return m


MODELES = [tortue, phare, shop_mini_ile, shop_oceanique, banc, atoll, epave]
