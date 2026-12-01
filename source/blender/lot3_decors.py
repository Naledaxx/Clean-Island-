# Clean Island — lot 3 : décors du village et de l'Île aux Mouettes, radar, coffre, bouée
# (créé avec Claude et Blender).
# Coordonnées du jeu : X à droite, Y en haut, avant vers -Z ; origine au sol, centrée
# (sauf indication du manifeste). Palmier, rocher et cabane sont aussi posés en série
# (instanciation) sur la Grande Île : ils restent légers.

import math

from clean_island_blender import Modele, Piece, animer

PI = math.pi


def boucle(valeurs, duree):
    n = len(valeurs) - 1
    return [(duree * i / n, v) for i, v in enumerate(valeurs)]


def alea(i):
    """Pseudo-hasard fixe (les modèles sont identiques à chaque construction)."""
    x = math.sin(i * 127.1 + 311.7) * 43758.5453
    return x - math.floor(x)


# ---------------------------------------------------------------- palmier
def palme(p, angle, longueur, c, base=(0.0, 0.0, 0.0), montee=0.6):
    """Palme pliée en V le long de sa nervure, de `base` vers l'angle donné (radians, autour de Y)."""
    bm = p.bm
    ca, sa = math.cos(angle), math.sin(angle)

    def point(d, cote):
        largeur = {0: 0.0, 1: 0.42, 2: 0.32, 3: 0.0}[cote[0]] * cote[1]
        y = montee * d - 0.3 * d * d - (0.12 if cote[1] else 0.0)
        # local : X le long de la palme, Z en travers ; puis rotation autour de Y
        lx, lz = d, largeur
        return bm.verts.new((base[0] + lx * ca - lz * sa, base[1] + y, base[2] + lx * sa + lz * ca))

    pas = [0.0, longueur * 0.4, longueur * 0.75, longueur]
    nervure = [point(d, (k, 0)) for k, d in enumerate(pas)]
    gauche = [point(pas[k], (k, -1)) for k in (1, 2)]
    droite = [point(pas[k], (k, 1)) for k in (1, 2)]
    faces = [
        (nervure[0], gauche[0], nervure[1]), (nervure[0], nervure[1], droite[0]),
        (nervure[1], gauche[0], gauche[1]), (nervure[1], gauche[1], nervure[2]),
        (nervure[1], nervure[2], droite[1]), (nervure[1], droite[1], droite[0]),
        (nervure[2], gauche[1], nervure[3]), (nervure[2], nervure[3], droite[1]),
    ]
    # deux faces dos à dos (pas de matériau double face) : le palmier est aussi instancié
    # sur la Grande Île, où le jeu fusionne tout dans un matériau simple face
    i = p._index(c)
    for f in faces:
        envers = [bm.verts.new(v.co) for v in reversed(f)]
        for sommets in (f, envers):
            face = bm.faces.new(sommets)
            face.material_index = i
            face.smooth = False


def palmier():
    m = Modele('decor_palmier')
    t = Piece('tronc')
    anneaux = [(0.21, 0.0), (0.18, 1.3), (0.16, 2.6), (0.14, 3.9), (0.12, 5.2)]
    t.tour(anneaux, 'tronc', seg=6, axe='y', couleurs=['tronc', 'bois', 'tronc', 'bois'])
    t.deformer(lambda c: (c[0] + (c[1] / 5.2) ** 2 * 0.6, c[1], c[2]))  # tronc courbé vers +X
    m.ajouter(t)
    haut = (0.6, 5.2, 0.0)
    f = Piece('palmes')
    f.recalculer_normales = False  # palmes à deux faces orientées à la main
    for i in range(7):
        a = i * 2 * PI / 7 + 0.3
        palme(f, a, 2.55 - 0.25 * alea(i), 'feuillage' if i % 2 else 'feuillageFonce', base=haut,
              montee=0.55 + 0.15 * alea(i + 9))
    for i in range(3):  # noix de coco
        a = i * 2 * PI / 3
        f.boule(0.12, 'boisFonce', pos=(haut[0] + math.cos(a) * 0.16, haut[1] - 0.12, math.sin(a) * 0.16), subdiv=1)
    palmes = m.ajouter(f, pivot=haut)
    m.mobile(palmes, 'rotation', 'z', haut)
    animer(palmes, 'vent', boucle([0, 0.05, -0.02, 0.04, 0], 4.0), 'rotation', 'z')
    return m


# ---------------------------------------------------------------- rocher
def rocher():
    m = Modele('decor_rocher', racine=False)
    p = Piece('rocher')
    p.boule(1.0, 'roche', subdiv=2)  # 80 facettes
    for i, v in enumerate(p.bm.verts):
        k = 0.82 + 0.3 * alea(i)
        x, y, z = v.co.x * k * 1.2, v.co.y * k * 0.92, v.co.z * k
        v.co = (x, max(y, -0.35) + 0.25 * (0.5 if y > 0.5 else 0), z)
    # facettes plus sombres en bas et çà et là, plus claires au sommet
    for i, f in enumerate(p.bm.faces):
        f.normal_update()
        if f.normal.y < 0.1 or alea(i + 50) < 0.18:
            f.material_index = p._index('rocheFoncee')
    p.deformer(lambda c: (c[0], c[1] + 0.12, c[2]))  # posé, un peu enfoncé dans le sable
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- cabane du village
def cabane():
    m = Modele('decor_cabane', racine=False)
    p = Piece('cabane')
    p.boite(3.1, 0.25, 2.7, 'rocheClaire')  # soubassement en pierre
    p.boite(3.0, 2.0, 2.6, 'mur', pos=(0, 0.2, 0))
    p.cylindre(2.5, 0.0, 1.5, 'toit', seg=4, pos=(0, 2.95, 0), axe='y', rot=(0, PI / 4, 0))
    p.boite(0.35, 0.8, 0.35, 'rocheFoncee', pos=(0.8, 2.6, 0.5))  # cheminée
    p.boite(0.8, 1.5, 0.06, 'porte', pos=(-0.6, 0.2, -1.31))
    p.boite(0.06, 0.06, 0.04, 'jaune', pos=(-0.3, 0.95, -1.35))  # poignée
    for x, z, ry in ((0.75, -1.31, 0.0), (1.51, 0.0, PI / 2), (-1.51, 0.3, PI / 2)):
        p.boite(0.7, 0.6, 0.06, 'oceanClair', pos=(x, 1.05, z), rot=(0, ry, 0))  # fenêtres
        p.boite(0.82, 0.08, 0.1, 'blancCasse', pos=(x, 0.98, z), rot=(0, ry, 0))
    p.boite(0.75, 0.15, 0.2, 'bois', pos=(0.75, 0.82, -1.4))  # jardinière
    for x in (0.55, 0.75, 0.95):
        p.boule(0.08, 'rouge' if x != 0.75 else 'jaune', pos=(x, 1.02, -1.4), subdiv=1)
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- quai
def quai():
    m = Modele('decor_quai', racine=False)
    p = Piece('quai')
    # tablier de planches (dessus à 0,87 m au-dessus de l'eau), de z = 0 (terre) à z = -10
    p.boite(2.0, 0.12, 10.0, 'bois', pos=(0, 0.75, -5.0))
    for i in range(9):  # joints entre les planches
        p.boite(2.02, 0.01, 0.04, 'boisFonce', pos=(0, 0.865, -0.6 - i * 1.1))
    for x in (-0.97, 0.97):  # longerons
        p.boite(0.08, 0.2, 10.0, 'boisFonce', pos=(x, 0.6, -5.0))
    for z in (-0.6, -3.6, -6.6, -9.6):  # pilotis enfoncés dans l'eau
        for x in (-0.85, 0.85):
            p.cylindre(0.1, 0.1, 3.1, 'boisFonce', seg=5, pos=(x, -0.7, z), axe='y')
    for z in (-6.6, -9.6):  # bittes d'amarrage côté bateau (+X)
        p.cylindre(0.09, 0.11, 0.25, 'sombre', seg=6, pos=(0.82, 0.99, z), axe='y')
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- parasol
def parasol():
    m = Modele('decor_parasol')
    p = Piece('pied')
    p.cylindre(0.03, 0.03, 2.25, 'bois', seg=5, pos=(0, 1.125, 0), axe='y')
    p.cylindre(0.12, 0.16, 0.08, 'sableDore', seg=6, pos=(0, 0.04, 0), axe='y')  # sable tassé au pied
    m.ajouter(p)
    t = Piece('toile')
    bm = t.bm
    sommet = bm.verts.new((0, 2.4, 0))
    bord = [bm.verts.new((math.cos(2 * PI * i / 8) * 1.1, 1.95, math.sin(2 * PI * i / 8) * 1.1)) for i in range(8)]
    for i in range(8):
        f = bm.faces.new((sommet, bord[(i + 1) % 8], bord[i]))
        f.material_index = t._index(('orange' if i % 2 == 0 else 'blancCasse') + '|double')
        f.smooth = False
    t.boule(0.05, 'bois', pos=(0, 2.42, 0), subdiv=1)
    toile = m.ajouter(t, pivot=(0, 2.2, 0))
    m.mobile(toile, 'rotation', 'z', (0, 2.2, 0))
    animer(toile, 'vent', boucle([0, 0.04, -0.03, 0.03, 0], 3.0), 'rotation', 'z')
    return m


# ---------------------------------------------------------------- transat
def transat():
    m = Modele('decor_transat', racine=False)
    p = Piece('transat')
    for x in (-0.32, 0.32):
        p.boite(0.05, 0.06, 1.2, 'bois', pos=(x, 0.3, 0.3))  # longerons de l'assise
        p.boite(0.05, 0.05, 0.75, 'bois', pos=(x, 0.56, -0.55), rot=(0.75, 0, 0), base=False)  # dossier incliné
        for z in (0.85, -0.2):
            p.boite(0.05, 0.3, 0.05, 'bois', pos=(x, 0.0, z))  # pieds
    p.boite(0.69, 0.05, 0.05, 'bois', pos=(0, 0.33, 0.88))
    # toile bleue : assise un peu creusée, dossier
    p.boite(0.6, 0.03, 0.55, 'bleuVif', pos=(0, 0.3, 0.6))
    p.boite(0.6, 0.03, 0.6, 'bleuVif', pos=(0, 0.28, 0.02), rot=(0.08, 0, 0))
    p.boite(0.6, 0.03, 0.72, 'bleuVif', pos=(0, 0.58, -0.55), rot=(0.75, 0, 0), base=False)
    p.boite(0.6, 0.012, 0.1, 'blancCasse', pos=(0, 0.33, 0.6))  # rayure de la toile
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- cabane du pêcheur (kiosque des Mouettes)
def shop_falaises():
    m = Modele('shop_falaises', racine=False)
    p = Piece('cabane_pecheur')
    for x in (-1.45, 1.45):  # pilotis
        for z in (-1.45, 1.45):
            p.cylindre(0.1, 0.1, 0.85, 'boisFonce', seg=5, pos=(x, 0.42, z), axe='y')
    p.boite(3.3, 0.12, 3.3, 'bois', pos=(0, 0.8, 0))  # plancher
    for x in (-0.3, 0.3):  # échelle devant la porte (-Z)
        p.boite(0.05, 0.95, 0.05, 'boisFonce', pos=(-0.9 + x, 0.0, -1.72), rot=(-0.15, 0, 0))
    for y in (0.22, 0.47, 0.72):
        p.boite(0.6, 0.04, 0.06, 'bois', pos=(-0.9, y, -1.73 + y * 0.15))
    p.boite(2.8, 1.75, 2.4, 'bois', pos=(0, 0.92, 0.25))  # murs en planches
    for y in (1.35, 1.8, 2.25):
        p.boite(2.82, 0.03, 2.42, 'boisFonce', pos=(0, y, 0.25))
    # comptoir et volet relevé en façade
    p.boite(1.5, 0.75, 0.06, 'sombre', pos=(0.45, 1.55, -0.96))
    p.boite(1.7, 0.08, 0.4, 'boisFonce', pos=(0.45, 1.45, -1.12))
    p.boite(1.6, 0.05, 0.6, 'bois', pos=(0.45, 2.42, -1.25), rot=(0.35, 0, 0))
    p.boite(0.7, 1.45, 0.06, 'porte', pos=(-0.9, 0.92, -0.97))
    # toit d'ardoise à deux pans, débordant
    toit = [(-1.85, 2.62), (1.85, 2.62), (1.85, 2.72), (0.0, 3.5), (-1.85, 2.72)]
    v = p.prisme([(z, y) for z, y in toit], -1.75, 1.75, 'beton')
    for s in v:
        x, y, z = s.co
        s.co = (y, z, x)
    p.boite(2.82, 0.7, 0.05, 'bois', pos=(0, 2.62, 1.45))
    # filets de pêche suspendus sur le côté (+X) et flotteurs
    filet = [(1.47, 2.4, -0.7), (1.47, 2.4, 1.0), (1.55, 1.2, 1.1), (1.62, 1.0, 0.2), (1.55, 1.25, -0.8)]
    vs = [p.bm.verts.new(c) for c in filet]
    f = p.bm.faces.new(vs)
    f.material_index = p._index('dechetFilet|double')
    for z, c in ((-0.6, 'rouge'), (0.2, 'blancCasse'), (0.9, 'rouge')):
        p.boule(0.09, c, pos=(1.58, 1.25, z), subdiv=1)
    # enseigne : planche claire et poisson bleu
    p.boite(1.2, 0.35, 0.05, 'blancCasse', pos=(0.45, 2.0, -1.0))
    p.boite(0.4, 0.14, 0.02, 'oceanClair', pos=(0.4, 2.1, -1.04))
    p.cylindre(0.08, 0.08, 0.02, 'oceanClair', seg=3, pos=(0.66, 2.17, -1.04), axe='z')
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- radar
def radar():
    m = Modele('radar')
    p = Piece('mat')
    p.boite(0.92, 0.3, 0.92, 'beton')
    p.boite(0.6, 0.08, 0.6, 'betonPort', pos=(0, 0.3, 0))
    p.cylindre(0.055, 0.065, 2.25, 'metal', seg=6, pos=(0, 1.5, 0), axe='y')
    p.boite(0.2, 0.25, 0.14, 'sombre', pos=(0, 0.7, -0.08))  # boîtier électrique
    m.ajouter(p)
    a = Piece('antenne')
    a.cylindre(0.1, 0.1, 0.15, 'sombre', seg=6, pos=(0, 2.68, 0), axe='y')  # moteur
    # réflecteur incurvé (face vers -Z), visible des deux côtés
    bm = a.bm
    colonnes = []
    for i in range(5):
        u = -0.5 + i * 0.25
        z = -0.12 + 0.35 * u * u
        colonnes.append([bm.verts.new((u, 2.62, z)), bm.verts.new((u, 2.92, z))])
    for i in range(4):
        f = bm.faces.new((colonnes[i][0], colonnes[i + 1][0], colonnes[i + 1][1], colonnes[i][1]))
        f.material_index = a._index('metal|double')
    a.boite(0.06, 0.06, 0.2, 'metal', pos=(0, 2.74, -0.04))  # bras du réflecteur
    a.boule(0.06, 'rouge', pos=(0, 2.95, 0.04), subdiv=1)  # lampe rouge
    ant = m.ajouter(a, pivot=(0, 2.6, 0))
    m.mobile(ant, 'rotation', 'y', (0, 2.6, 0))
    animer(ant, 'rotation', [(0, 0), (4.0, 2 * PI)], 'rotation', 'y', lineaire=True)
    return m


# ---------------------------------------------------------------- coffre
def coffre():
    m = Modele('coffre')
    p = Piece('caisse')
    p.boite(0.78, 0.36, 0.48, 'bois', pos=(0, -0.02, 0))
    for x in (-0.25, 0.25):  # cerclages dorés
        p.boite(0.06, 0.37, 0.5, 'jaune', pos=(x, -0.02, 0))
    p.boite(0.12, 0.14, 0.04, 'jaune', pos=(0, 0.2, -0.25))  # serrure
    # sable qui l'ensable un peu
    p.cylindre(0.43, 0.38, 0.08, 'sable', seg=8, pos=(0, 0.02, 0), axe='y', ech=(1.0, 0.62))
    m.ajouter(p)
    c = Piece('couvercle')
    v = c.cylindre(0.24, 0.24, 0.78, 'bois', seg=8, pos=(0, 0.34, 0), axe='x')
    c.deformer(lambda q: (q[0], max(q[1], 0.34), q[2]), v)  # demi-cylindre (bas aplati)
    for x in (-0.25, 0.25):
        w = c.cylindre(0.25, 0.25, 0.06, 'jaune', seg=8, pos=(x, 0.34, 0), axe='x')
        c.deformer(lambda q: (q[0], max(q[1], 0.335), q[2]), w)
    couv = m.ajouter(c, pivot=(0, 0.34, 0.24))
    m.mobile(couv, 'rotation', 'x', (0, 0.34, 0.24))
    animer(couv, 'ouverture', boucle([0, 1.1, 1.1, 0], 2.4), 'rotation', 'x')
    return m


# ---------------------------------------------------------------- bouée
def bouee():
    m = Modele('bouee')
    p = Piece('bouee')
    profil = [(0.08, -0.45), (0.24, -0.3), (0.3, -0.05), (0.3, 0.12), (0.25, 0.28), (0.15, 0.4), (0.05, 0.44)]
    p.tour(profil, 'rouge', seg=8, axe='y',
           couleurs=['rouge', 'rouge', 'blancCasse', 'rouge', 'blancCasse', 'rouge'])
    p.cylindre(0.02, 0.02, 0.12, 'sombre', seg=5, pos=(0, 0.48, 0), axe='y')  # mât
    p.boule(0.035, 'jaune', pos=(0, 0.55, 0), subdiv=1)  # feu
    corps = m.ajouter(p)
    m.mobile(corps, 'rotation', 'z', (0, 0, 0))
    animer(m.racine, 'flotter', boucle([0, 0.05, 0, -0.04, 0], 3.0), 'position', 'y')
    animer(corps, 'flotter', boucle([0, 0.08, 0, -0.08, 0], 3.0), 'rotation', 'z')
    return m


MODELES = [palmier, rocher, cabane, quai, parasol, transat, shop_falaises, radar, coffre, bouee]
