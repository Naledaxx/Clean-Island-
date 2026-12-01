# Clean Island — lot 5 : éléments modulaires de la Grande Île (créé avec Claude et Blender).
# Biomes : plage tropicale (palmier du lot 3), port et ville (conteneur, immeuble, grue,
# entrepôt), falaises (pan de falaise, rocher du lot 3), forêt (arbre tropical, cabane du
# lot 3), mangrove (palétuvier), dunes (oyat). Kiosque principal : paillote boutique.
# La plupart sont posés en série (instanciés, fusionnés par le jeu en un seul maillage
# simple face) : légers, sans matériau double face (les brins fins ont deux vraies faces).
# Coordonnées du jeu : X à droite, Y en haut, avant vers -Z ; origine au sol, centrée.

import math

from clean_island_blender import Modele, Piece, animer

PI = math.pi


def boucle(valeurs, duree):
    n = len(valeurs) - 1
    return [(duree * i / n, v) for i, v in enumerate(valeurs)]


def alea(i):
    x = math.sin(i * 127.1 + 311.7) * 43758.5453
    return x - math.floor(x)


def lame(p, points, c):
    """Surface fine (brin, voile) à deux vraies faces : visible des deux côtés même fusionnée."""
    bm = p.bm
    i = p._index(c)
    endroit = [bm.verts.new(q) for q in points]
    envers = [bm.verts.new(q) for q in reversed(points)]
    for vs in (endroit, envers):
        f = bm.faces.new(vs)
        f.material_index = i
        f.smooth = False


# ---------------------------------------------------------------- falaise (biome falaises)
def falaise():
    """Pan de falaise modulaire de 20 m : paroi à strates côté +Z (la mer, une fois posé
    par le jeu), dos en pente douce côté -Z (l'intérieur de l'île), herbe au sommet.
    Les bords X = ±10 m se recouvrent avec les pans voisins."""
    m = Modele('decor_falaise', racine=False)
    p = Piece('falaise')
    strates = [(0.0, 5.2, 'calcaire', 4.0, 0.0), (5.2, 10.0, 'rocheClaire', 3.4, 1), (10.0, 14.6, 'calcaireClair', 2.8, 2)]
    for y0, y1, c, avant, k in strates:
        contour = []
        for i in range(11):  # paroi avant découpée
            x = -10 + i * 2
            contour.append((x, avant - 1.5 * alea(i + 13 * k) - (0.4 if i % 3 == k else 0)))
        dos = -4.0 + 1.3 * k  # le dos recule en montant (pente vers l'intérieur)
        contour += [(10, dos), (-10, dos)]
        p.prisme([(x, z) for x, z in reversed(contour)], y0, y1, c)
    # sommet herbeux qui déborde un peu, touffes, éboulis au pied
    p.boite(20.0, 0.4, 5.6, 'herbe', pos=(0, 14.6, -0.1))
    for i in range(6):
        p.boule(0.6, 'herbeFoncee', pos=(-8.5 + i * 3.4, 15.0, -1.0 + alea(i + 40) * 2.5), ech=(1.4, 0.6, 1.0), subdiv=1)
    for i in range(5):
        p.boule(0.7 + 0.4 * alea(i + 60), 'roche', pos=(-8 + i * 3.8 + alea(i) * 1.2, 0.3, 3.4), ech=(1.2, 0.7, 1.0), subdiv=1)
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- grue portuaire (port)
def grue():
    m = Modele('decor_grue')
    p = Piece('portique')
    for x in (-1.8, 1.8):
        for z in (-1.8, 1.8):
            p.boite(0.45, 12.0, 0.45, 'jaune', pos=(x, 0, z))
            p.boite(0.7, 0.4, 0.7, 'sombre', pos=(x, 0, z))  # bogies sur les rails
    for y in (4.0, 8.0, 11.6):  # entretoises
        for z in (-1.8, 1.8):
            p.boite(3.6, 0.3, 0.3, 'jaune', pos=(0, y, z))
        for x in (-1.8, 1.8):
            p.boite(0.3, 0.3, 3.6, 'jaune', pos=(x, y, 0))
    for z in (-1.8, 1.8):  # croix de Saint-André entre les pieds
        for s in (-1, 1):
            p.boite(0.18, 5.6, 0.18, 'sombre', pos=(0, 6.0, z), rot=(0, 0, s * 0.57), base=False)
    m.ajouter(p)
    t = Piece('tourelle')  # cabine, flèche et contre-flèche : tourne autour de Y
    t.cylindre(1.6, 1.6, 0.4, 'sombre', seg=8, pos=(0, 12.2, 0), axe='y')
    t.boite(3.0, 2.2, 3.4, 'jaune', pos=(0, 12.4, 0.6))
    t.boite(1.4, 1.2, 1.2, 'jaune', pos=(1.0, 13.0, -1.4))  # cabine du grutier
    t.boite(1.2, 0.8, 0.05, 'oceanClair', pos=(1.0, 13.3, -2.02))
    t.boite(0.8, 0.8, 7.2, 'jaune', pos=(0, 14.3, -3.0))  # flèche
    for i in range(5):  # treillis de la flèche
        t.boite(0.12, 1.0, 0.12, 'sombre', pos=(0, 14.7, -0.6 - i * 1.6), rot=(0.7, 0, 0), base=False)
    t.boite(1.6, 1.4, 1.4, 'sombre', pos=(0, 13.6, 2.4))  # contrepoids (arrière)
    t.boite(0.3, 3.4, 0.3, 'jaune', pos=(0, 14.6, 0.6))  # chevalet
    t.cylindre(0.03, 0.03, 8.0, 'sombre', seg=3, pos=(0, 16.2, -2.9), axe='z', rot=(-0.2, 0, 0))  # haubans
    t.cylindre(0.03, 0.03, 4.0, 'sombre', seg=3, pos=(0, 11.9, -6.2), axe='y')  # câble et crochet
    t.boite(0.4, 0.4, 0.3, 'rouge', pos=(0, 9.6, -6.2))
    t.boule(0.15, 'rouge', pos=(0, 18.0, 0.6), subdiv=1)  # feu
    o = m.ajouter(t, pivot=(0, 12.2, 0))
    m.mobile(o, 'rotation', 'y', (0, 12.2, 0))
    animer(o, 'rotation', boucle([0, 0.8, 0.8, -0.6, -0.6, 0], 16.0), 'rotation', 'y')
    return m


# ---------------------------------------------------------------- conteneur (port)
def conteneur():
    m = Modele('decor_conteneur', racine=False)
    p = Piece('conteneur')
    # caisse ondulée : contour en zigzag sur les grands côtés, extrudé en hauteur
    contour = []
    n = 8
    for i in range(n + 1):  # côté +X, de l'avant à l'arrière
        z = -2.85 + i * 5.7 / n
        contour.append((1.2 - (0.06 if i % 2 else 0.0), z))
    for i in range(n + 1):  # côté -X, de l'arrière à l'avant
        z = 2.85 - i * 5.7 / n
        contour.append((-1.2 + (0.06 if i % 2 else 0.0), z))
    p.prisme([(x, z) for x, z in reversed(contour)], 0.12, 2.48, 'toit')
    for z in (-2.95, 2.95):  # cadres d'extrémité (portes à l'arrière)
        p.boite(2.42, 2.6, 0.12, 'rouge', pos=(0, 0.0, z))
    for x in (-0.4, 0.4):
        p.boite(0.06, 2.3, 0.05, 'metal', pos=(x, 0.15, 3.03))  # barres de fermeture
    p.boite(2.42, 0.12, 5.9, 'sombre', pos=(0, 0.0, 0))  # longerons de base
    p.boite(2.42, 0.12, 5.9, 'rouge', pos=(0, 2.48, 0))  # cadre du toit
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- immeuble (ville)
def immeuble():
    m = Modele('decor_immeuble', racine=False)
    p = Piece('immeuble')
    p.boite(7.6, 9.4, 7.6, 'mur')
    p.boite(8.0, 0.5, 8.0, 'toit', pos=(0, 9.4, 0))  # corniche
    p.boite(7.7, 3.0, 7.7, 'calcaireClair', pos=(0, 0, 0))  # rez-de-chaussée plus clair
    bm = p.bm
    bleu = p._index('bleuVif')
    # fenêtres : simples faces posées sur les 4 façades (3 étages × 3)
    for cote in range(4):
        a = cote * PI / 2
        ca, sa = math.cos(a), math.sin(a)
        for etage in (3.6, 5.6, 7.6):
            for u in (-2.4, 0.0, 2.4):
                pts = [(u - 0.55, etage), (u + 0.55, etage), (u + 0.55, etage + 1.2), (u - 0.55, etage + 1.2)]
                vs = []
                for x, y in pts:  # façade -Z tournée de `a` autour de Y
                    lx, lz = x, -3.81
                    vs.append(bm.verts.new((lx * ca + lz * sa, y, -lx * sa + lz * ca)))
                f = bm.faces.new(vs)
                f.material_index = bleu
    # boutique au rez-de-chaussée (façade avant) : vitrine, porte, store
    p.boite(4.0, 1.8, 0.06, 'oceanClair', pos=(-1.2, 0.4, -3.86))
    p.boite(1.0, 2.2, 0.06, 'porte', pos=(2.0, 0.0, -3.86))
    p.boite(4.4, 0.08, 1.0, 'orange', pos=(-1.2, 2.5, -4.3), rot=(-0.3, 0, 0))
    for x in (-2.4, 2.4):  # balcons
        p.boite(1.6, 0.12, 0.6, 'toit', pos=(x, 5.5, -4.1))
    p.boite(1.2, 0.9, 1.2, 'beton', pos=(2.0, 9.9, 1.8))  # machinerie sur le toit
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- palétuvier (mangrove)
def racine_arquee(p, angle, r_sol, h, c):
    """Racine-échasse : du tronc (hauteur h) jusqu'au sol (distance r_sol), en arc."""
    pts = []
    for k in range(4):
        t = k / 3
        d = 0.15 + t * (r_sol - 0.15)
        y = h * (1 - t * t)
        pts.append((math.cos(angle) * d, y, math.sin(angle) * d))
    for k in range(3):
        p.baton(pts[k], pts[k + 1], 0.08 - k * 0.012, 0.068 - k * 0.012, c, seg=4)


def paletuvier():
    m = Modele('decor_paletuvier')
    t = Piece('tronc')
    t.cylindre(0.14, 0.2, 2.6, 'boisFonce', seg=6, pos=(0, 2.2, 0), axe='y')
    for i in range(6):
        racine_arquee(t, i * PI / 3 + 0.3, 1.5 + 0.3 * alea(i), 1.3 + 0.4 * alea(i + 7), 'boisFonce')
    for i in range(3):  # branches vers la couronne
        a = i * 2 * PI / 3
        t.baton((0, 3.2, 0), (math.cos(a) * 0.9, 4.1, math.sin(a) * 0.9), 0.09, 0.05, 'boisFonce', seg=4)
    m.ajouter(t)
    f = Piece('feuillage')
    for i, (x, y, z, r, c) in enumerate(((0, 4.2, 0, 1.4, 'feuillageFonce'), (1.0, 3.9, 0.5, 1.0, 'mangrove'),
                                         (-0.9, 4.0, -0.5, 1.0, 'mangrove'), (0.2, 3.8, -1.1, 0.9, 'feuillageFonce'),
                                         (-0.4, 4.5, 0.9, 0.8, 'mangrove'))):
        f.boule(r, c, pos=(x, y, z), ech=(1.1, 0.65, 1.1), subdiv=1)
    o = m.ajouter(f, pivot=(0, 3.4, 0))
    m.mobile(o, 'rotation', 'z', (0, 3.4, 0))
    animer(o, 'vent', boucle([0, 0.03, -0.02, 0.025, 0], 5.0), 'rotation', 'z')
    return m


# ---------------------------------------------------------------- oyat (dunes)
def oyat():
    m = Modele('decor_oyat')
    s = Piece('sable')
    s.cylindre(0.5, 0.25, 0.12, 'sableDore', seg=5, pos=(0, 0.06, 0), axe='y')  # petit monticule
    m.ajouter(s)
    b = Piece('brins')
    for i in range(9):  # brins fins et arqués, à deux faces
        a = i * 2.4
        r0 = 0.12 + 0.12 * alea(i)
        h = 0.6 + 0.3 * alea(i + 5)
        pench = 0.2 + 0.22 * alea(i + 9)
        ca, sa = math.cos(a), math.sin(a)
        bx, bz = ca * r0, sa * r0
        lame(b, [(bx - sa * 0.04, 0.05, bz + ca * 0.04), (bx + sa * 0.04, 0.05, bz - ca * 0.04),
                 (bx + ca * pench, h, bz + sa * pench)], 'herbeClaire' if i % 3 else 'sableDore')
    o = m.ajouter(b, pivot=(0, 0.05, 0))
    m.mobile(o, 'rotation', 'z', (0, 0.05, 0))
    animer(o, 'vent', boucle([0, 0.08, -0.04, 0.06, 0], 3.0), 'rotation', 'z')
    return m


# ---------------------------------------------------------------- arbre tropical (forêt)
def arbre_tropical():
    m = Modele('decor_arbre_tropical')
    t = Piece('tronc')
    t.tour([(0.34, 0.0), (0.24, 1.2), (0.2, 3.0)], 'porte', seg=6, axe='y')
    for a in (0.4, 2.5, 4.4):  # maîtresses branches
        t.baton((0, 2.8, 0), (math.cos(a) * 0.9, 4.0, math.sin(a) * 0.9), 0.13, 0.07, 'porte', seg=4)
    m.ajouter(t)
    f = Piece('couronne')
    for i, (x, y, z, r, c) in enumerate(((0, 4.4, 0, 1.6, 'feuillageFonce'), (1.0, 4.2, 0.4, 1.1, 'herbeFoncee'),
                                         (-0.9, 4.3, -0.6, 1.1, 'herbeFoncee'), (0.3, 4.1, -1.1, 1.0, 'feuillageFonce'),
                                         (-0.3, 5.1, 0.6, 0.9, 'herbeFoncee'))):
        f.boule(r, c, pos=(x, y, z), ech=(1.05, 0.85, 1.05), subdiv=1)
    o = m.ajouter(f, pivot=(0, 3.2, 0))
    m.mobile(o, 'rotation', 'z', (0, 3.2, 0))
    animer(o, 'vent', boucle([0, 0.025, -0.02, 0.02, 0], 5.0), 'rotation', 'z')
    return m


# ---------------------------------------------------------------- entrepôt du port (kiosque)
def shop_port():
    m = Modele('shop_port', racine=False)
    p = Piece('entrepot')
    p.boite(6.0, 0.15, 4.6, 'betonPort', pos=(0, 0, 0.2))
    p.boite(5.8, 3.4, 4.2, 'bleuVif', pos=(0, 0.15, 0.3))
    for i in range(11):  # tôle ondulée : nervures verticales sur la façade et les côtés
        x = -2.7 + i * 0.54
        if abs(x) > 1.35:
            p.boite(0.08, 3.4, 0.05, 'oceanClair', pos=(x, 0.15, -1.82))
    for z in (-1.0, 0.2, 1.4):
        for x in (-2.93, 2.93):
            p.boite(0.05, 3.4, 0.08, 'oceanClair', pos=(x, 0.15, z))
    toit = [(-2.45, 3.5), (2.45, 3.5), (2.45, 3.62), (0.3, 4.5), (-2.45, 3.62)]
    p.prisme_x([(z + 0.3, y) for z, y in toit], -3.05, 3.05, 'metal')
    # grande porte coulissante entrouverte, rail, intérieur sombre
    p.boite(2.6, 2.9, 0.06, 'sombre', pos=(0, 0.15, -1.8))
    p.boite(2.0, 3.0, 0.08, 'metal', pos=(0.9, 0.15, -1.9))
    for y in (0.9, 1.9):
        p.boite(2.0, 0.06, 0.1, 'beton', pos=(0.9, y, -1.95))
    p.boite(4.6, 0.12, 0.12, 'sombre', pos=(0.5, 3.15, -1.92))
    # enseigne : planche blanche et ancre bleue
    p.boite(2.2, 0.6, 0.06, 'blancCasse', pos=(-1.6, 3.6, -1.95))
    p.boite(0.08, 0.4, 0.04, 'oceanProfond', pos=(-1.6, 3.7, -1.99))
    p.boite(0.36, 0.06, 0.04, 'oceanProfond', pos=(-1.6, 3.72, -1.99))
    p.tore(0.17, 0.035, 'oceanProfond', seg=6, seg_tube=3, arc=PI, pos=(-1.6, 3.82, -2.0), rot=(PI / 2, 0, 0))
    # caisses et palette devant
    for x, y, rz, c in ((-2.4, 0.0, 0.1, 'bois'), (-1.65, 0.0, -0.15, 'bois'), (-2.0, 0.8, 0.3, 'boisFonce'),
                        (2.5, 0.0, 0.0, 'bois')):
        p.boite(0.75, 0.75, 0.75, c, pos=(x, y + 0.15, -2.15), rot=(0, rz, 0))
        p.boite(0.77, 0.06, 0.06, 'boisFonce', pos=(x, y + 0.5, -2.53), rot=(0, rz, 0))
    p.boite(1.2, 0.15, 1.0, 'bois', pos=(2.5, 0.0, -0.2 - 2.0))
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- paillote boutique (kiosque)
def shop_touristique():
    m = Modele('shop_touristique', racine=False)
    p = Piece('paillote')
    p.boite(3.6, 0.15, 3.6, 'bois')  # plancher
    for x in (-1.6, 1.6):  # poteaux en bois brut
        for z in (-1.6, 1.6):
            p.cylindre(0.09, 0.11, 2.5, 'bois', seg=6, pos=(x, 1.35, z), axe='y')
    p.boite(3.2, 2.0, 0.12, 'sableDore', pos=(0, 0.15, 1.5))  # cloison du fond en bambou
    for k in range(9):
        p.boite(0.04, 2.0, 0.14, 'bois', pos=(-1.5 + k * 0.375, 0.15, 1.5))
    # toit de palmes : deux nappes coniques et une frange
    p.cylindre(2.28, 0.0, 1.0, 'herbeClaire', seg=8, pos=(0, 3.0, 0), axe='y', rot=(0, PI / 8, 0))
    p.cylindre(1.7, 0.0, 0.9, 'herbe', seg=8, pos=(0, 3.25, 0), axe='y')
    p.cylindre(2.24, 2.3, 0.25, 'herbeFoncee', seg=8, pos=(0, 2.4, 0), axe='y', rot=(0, PI / 8, 0))
    # comptoir et présentoirs colorés
    p.boite(2.6, 1.0, 0.6, 'sableDore', pos=(0, 0.15, -1.15))
    p.boite(2.8, 0.08, 0.75, 'bois', pos=(0, 1.15, -1.15))
    for i, c in enumerate(('orange', 'lagon', 'jaune', 'corail', 'vert')):
        p.boite(0.32, 0.25, 0.3, c, pos=(-1.1 + i * 0.55, 1.23, -1.15))
    for y in (0.6, 1.2):  # étagère du fond
        p.boite(2.6, 0.06, 0.35, 'bois', pos=(0, y, 1.25))
        for i, c in enumerate(('jaune', 'orange', 'lagon', 'rouge')):
            p.cylindre(0.1, 0.1, 0.25, c, seg=6, pos=(-0.9 + i * 0.6, y + 0.19, 1.25), axe='y')
    # guirlande de fanions colorés le long du bord du toit (côté avant)
    couleurs = ('rouge', 'jaune', 'vert', 'bleuVif', 'orange')
    for i in range(9):
        x = -1.6 + i * 0.4
        y = 2.3 - 0.12 * math.sin(PI * i / 8)
        p.boule(0.07, couleurs[i % 5], pos=(x, y, -1.75), subdiv=1)
    p.cylindre(0.012, 0.012, 3.4, 'sombre', seg=3, pos=(0, 2.3, -1.75), axe='x')
    # pancarte « Grand comptoir »
    p.boite(1.4, 0.4, 0.06, 'blancCasse', pos=(0, 2.45, -1.95))
    p.boite(0.25, 0.25, 0.03, 'vert', pos=(-0.45, 2.53, -1.99), rot=(0, 0, PI / 4))
    p.boite(0.7, 0.07, 0.03, 'orange', pos=(0.2, 2.62, -1.99))
    m.ajouter(p)
    return m


MODELES = [falaise, grue, conteneur, immeuble, paletuvier, oyat, arbre_tropical, shop_port, shop_touristique]
