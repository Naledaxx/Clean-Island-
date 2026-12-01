# Clean Island — lot 4 : machines, véhicules et bateaux (créé avec Claude et Blender).
# Coordonnées du jeu : X à droite, Y en haut, avant vers -Z.
# Unités mobiles (aspirateur, cribleuse, camion, bateau collecteur, drone, robot) : le jeu
# en montre jusqu'à une quarantaine à la fois → une primitive par pièce (couleurs de sommets).
# Bâtiments et bateaux du joueur : un matériau par couleur de la palette.

import math

from clean_island_blender import Modele, Piece, animer

PI = math.pi


def boucle(valeurs, duree):
    n = len(valeurs) - 1
    return [(duree * i / n, v) for i, v in enumerate(valeurs)]


def Pv(nom):  # noqa: N802 — pièce d'une unité mobile : un seul matériau à couleurs de sommets
    return Piece(nom, couleurs_sommets=True, materiau_sommets='machine_couleurs')


def tourner(obj, nom, axe, duree, sens=-1):
    """Rotation continue (roues, hélices, tambour) : un tour complet par `duree` secondes."""
    animer(obj, nom, [(0, 0), (duree, sens * 2 * PI)], 'rotation', axe, lineaire=True)


def roue(nom, r, largeur, pneu='sombre', jante='metal', seg=10, sommets=True):
    """Roue d'axe X, construite autour de son centre (à poser avec local=True)."""
    p = Pv(nom) if sommets else Piece(nom)
    p.tour([(r * 0.72, -largeur / 2), (r, -largeur * 0.32), (r, largeur * 0.32), (r * 0.72, largeur / 2)],
           pneu, seg=seg, axe='x')
    p.cylindre(r * 0.45, r * 0.45, largeur * 1.04, jante, seg=6, axe='x')
    p.boite(largeur * 1.08, r * 0.12, r * 0.7, pneu, base=False)  # rayon : on voit la roue tourner
    return p


def poser_roues(m, roues, r, largeur, anim, duree=1.0, **k):
    objets = []
    for nom, pos in roues:
        o = m.ajouter(roue(nom, r, largeur, **k), pivot=pos, local=True)
        m.mobile(o, 'rotation', 'x', pos)
        tourner(o, anim, 'x', duree)
        objets.append(o)
    return objets


# ---------------------------------------------------------------- coque de bateau
def coque(p, longueur, largeur, haut, bas, fond, ext, bande, interieur, plat, epaisseur=0.06,
          sections=7, x0=0.0, hauteur_bande=0.12, tableau=None):
    """Coque creuse à la ligne de flottaison (y = 0) : poupe en +Z, proue effilée en -Z.
    haut = plat-bord, bas = quille, fond = plancher intérieur (ou pont si proche de haut)."""
    bm = p.bm
    anneaux = []
    for i in range(sections):
        t = i / (sections - 1)  # 0 = poupe, 1 = proue
        z = longueur / 2 - t * longueur
        effile = max(0.0, (t - 0.5) / 0.5) ** 1.7
        w = max(0.03, largeur / 2 * (1 - effile * 0.97))
        hb = haut + 0.12 * t * t * (haut - bas)  # tonture : la proue remonte
        kb = bas + max(0.0, t - 0.6) / 0.4 * (haut - bas) * 0.55  # la quille remonte vers la proue
        fd = min(max(fond, kb + epaisseur), hb - 0.02)
        mi = kb + 0.5 * (hb - kb)
        e = min(epaisseur, w * 0.5)
        pts = [(-w, hb), (-w * 0.98, hb - hauteur_bande), (-w * 0.93, mi), (-w * 0.45, kb), (w * 0.45, kb),
               (w * 0.93, mi), (w * 0.98, hb - hauteur_bande), (w, hb),
               (w - e, hb), (w * 0.9 - e, mi + 0.02), (w * 0.4, fd), (-w * 0.4, fd), (-w * 0.9 + e, mi + 0.02),
               (-w + e, hb)]
        anneaux.append([bm.verts.new((x0 + x, y, z)) for x, y in pts])
    couleurs = [bande, ext, ext, ext, ext, ext, bande, plat, interieur, interieur, interieur, interieur, interieur, plat]
    n = 14
    for i in range(sections - 1):
        a, b = anneaux[i], anneaux[i + 1]
        for j in range(n):
            k = (j + 1) % n
            f = bm.faces.new((a[j], a[k], b[k], b[j]))
            f.material_index = p._index(couleurs[j])
            f.smooth = False
    poupe = bm.faces.new(list(reversed(anneaux[0])))
    poupe.material_index = p._index(tableau or ext)
    proue = bm.faces.new(anneaux[-1])
    proue.material_index = p._index(ext)
    return [v for a in anneaux for v in a]


# ---------------------------------------------------------------- aspirateur de plage
def aspirateur_plage():
    m = Modele('aspirateur_plage')
    p = Pv('chassis')
    p.boite(0.8, 0.12, 1.1, 'sombre', pos=(0, 0.2, 0.0))  # châssis
    p.cylindre(0.4, 0.38, 0.5, 'orange', seg=10, pos=(0, 0.57, 0.05), axe='y')  # réservoir rond
    p.cylindre(0.3, 0.36, 0.08, 'metal', seg=10, pos=(0, 0.86, 0.05), axe='y')  # couvercle
    p.cylindre(0.05, 0.05, 0.06, 'sombre', seg=6, pos=(0, 0.92, 0.05), axe='y')
    p.boite(0.5, 0.06, 0.02, 'blancCasse', pos=(0, 0.55, -0.37), rot=(0, 0, 0))  # bande
    p.boite(1.1, 0.14, 0.3, 'metal', pos=(0, 0.04, -0.65))  # buse large
    p.boite(1.1, 0.05, 0.04, 'sombre', pos=(0, 0.0, -0.8))  # bavette en caoutchouc
    p.boite(0.2, 0.2, 0.45, 'metal', pos=(0, 0.15, -0.38), rot=(0.35, 0, 0))  # conduit buse → réservoir
    for x in (-0.25, 0.25):  # guidon
        p.cylindre(0.022, 0.022, 0.85, 'metal', seg=5, pos=(x, 0.62, 0.62), axe='y', rot=(0.55, 0, 0))
    p.cylindre(0.03, 0.03, 0.62, 'sombre', seg=6, pos=(0, 0.98, 0.8), axe='x')  # poignée
    p.boite(0.16, 0.1, 0.06, 'vert', pos=(0.18, 0.95, 0.72))  # interrupteur
    m.ajouter(p)
    r = 0.22
    poser_roues(m, [('roue_avant_gauche', (-0.5, r, -0.4)), ('roue_avant_droite', (0.5, r, -0.4)),
                    ('roue_arriere_gauche', (-0.5, r, 0.42)), ('roue_arriere_droite', (0.5, r, 0.42))],
                r, 0.16, 'travail', 1.2)
    b = Pv('brosse')
    b.cylindre(0.07, 0.07, 1.0, 'sombre', seg=6, axe='x')
    for i in range(3):
        b.boite(1.0, 0.02, 0.16, 'orange', rot=(i * PI / 3, 0, 0), base=False)
    piv = (0, 0.08, -0.62)
    bo = m.ajouter(b, pivot=piv, local=True)
    m.mobile(bo, 'rotation', 'x', piv)
    tourner(bo, 'travail', 'x', 0.6)
    return m


# ---------------------------------------------------------------- cribleuse
def cribleuse():
    m = Modele('cribleuse')
    p = Pv('chassis')
    for x in (-0.95, 0.95):  # longerons
        p.boite(0.16, 0.25, 3.4, 'jaune', pos=(x, 0.55, 0.1))
        for z in (-1.0, 0.1, 1.2):  # montants du tambour
            p.boite(0.12, 0.6, 0.12, 'jaune', pos=(x, 0.75, z))
    p.boite(2.0, 0.12, 0.2, 'jaune', pos=(0, 0.55, -1.55))
    p.boite(2.0, 0.12, 0.2, 'jaune', pos=(0, 0.55, 1.75))
    # timon d'attelage triangulaire vers l'avant
    for x in (-0.6, 0.6):
        p.boite(0.1, 0.1, 0.6, 'jaune', pos=(x * 0.5, 0.5, -1.75), rot=(0, -x * 0.9, 0))
    p.cylindre(0.06, 0.06, 0.12, 'sombre', seg=6, pos=(0, 0.52, -1.98), axe='y')  # anneau
    p.cylindre(0.03, 0.03, 0.5, 'metal', seg=5, pos=(0, 0.25, -1.9), axe='y')  # béquille
    # trémie à l'avant, goulotte et bac à déchets à l'arrière
    p.cylindre(0.75, 0.35, 0.5, 'beton', seg=4, pos=(0, 1.55, -1.15), axe='y', rot=(0, PI / 4, 0))
    p.boite(0.8, 0.08, 0.6, 'beton', pos=(0, 0.9, 1.6), rot=(-0.4, 0, 0))
    p.boite(1.2, 0.55, 0.5, 'sombre', pos=(0, 0.25, 1.72))
    p.boite(0.5, 0.35, 0.4, 'sombre', pos=(0.6, 0.85, 1.4))  # moteur
    p.boite(0.08, 0.08, 0.06, 'rouge', pos=(-0.95, 0.65, 1.86))  # feux
    p.boite(0.08, 0.08, 0.06, 'rouge', pos=(0.95, 0.65, 1.86))
    m.ajouter(p)
    t = Pv('tambour')  # tamis rotatif, axe Z
    t.cylindre(0.58, 0.58, 2.4, 'beton', seg=8, axe='z', bouchons=False)
    t.cylindre(0.5, 0.5, 2.38, 'sombre', seg=8, axe='z')  # intérieur sombre
    for z in (-1.0, 0.0, 1.0):
        t.cylindre(0.62, 0.62, 0.1, 'sombre', seg=8, pos=(0, 0, z), axe='z')  # cerclages
    for i in range(4):
        a = i * PI / 2 + PI / 8
        t.boite(0.08, 0.08, 2.42, 'jaune', pos=(math.cos(a) * 0.6, math.sin(a) * 0.6, 0), base=False)
    piv = (0, 1.18, 0.1)
    to = m.ajouter(t, pivot=piv, local=True)
    m.mobile(to, 'rotation', 'z', piv)
    tourner(to, 'travail', 'z', 3.0)
    poser_roues(m, [('roue_gauche', (-1.08, 0.4, 0.55)), ('roue_droite', (1.08, 0.4, 0.55))], 0.4, 0.26, 'travail', 2.0)
    return m


# ---------------------------------------------------------------- camion benne
def camion():
    m = Modele('camion')
    p = Pv('camion')
    p.boite(1.6, 0.35, 6.4, 'sombre', pos=(0, 0.55, 0.1))  # châssis
    # cabine (avant, -Z)
    p.boite(2.4, 1.7, 1.9, 'dechetFilet', pos=(0, 0.95, -2.4))
    p.boite(2.3, 0.25, 1.7, 'dechetFilet', pos=(0, 2.65, -2.35))
    p.boite(2.2, 0.85, 0.06, 'oceanClair', pos=(0, 1.75, -3.33), rot=(0.12, 0, 0))  # pare-brise
    for x in (-1.21, 1.21):
        p.boite(0.06, 0.65, 0.9, 'oceanClair', pos=(x, 1.85, -2.7))  # vitres latérales
        p.boite(0.04, 0.5, 0.5, 'blancCasse', pos=(x * 1.01, 1.15, -2.2), base=False)  # logo : disque blanc
        p.boite(0.05, 0.26, 0.26, 'vert', pos=(x * 1.02, 1.15, -2.2), rot=(PI / 4, 0, 0), base=False)  # feuille
        p.boite(0.06, 0.06, 0.25, 'sombre', pos=(x * 1.08, 1.9, -3.25))  # rétroviseurs
    p.boite(2.3, 0.6, 0.06, 'sombre', pos=(0, 0.95, -3.36))  # calandre
    for x in (-0.85, 0.85):
        p.boite(0.35, 0.2, 0.05, 'jaune', pos=(x, 1.15, -3.39))  # phares
    p.boite(2.5, 0.3, 0.2, 'sombre', pos=(0, 0.55, -3.45))  # pare-chocs
    p.boite(1.2, 0.12, 0.25, 'orange', pos=(0, 2.9, -2.4))  # gyrophare
    # benne (arrière), relevée de bandes blanches, logo feuille
    p.boite(2.5, 1.6, 4.1, 'dechetFilet', pos=(0, 1.0, 1.15))
    p.boite(2.3, 0.06, 3.9, 'sombre', pos=(0, 2.56, 1.15))  # chargement (dessus)
    for x in (-1.26, 1.26):
        p.boite(0.04, 0.18, 4.12, 'blancCasse', pos=(x, 1.25, 1.15))
        p.boite(0.04, 0.7, 0.7, 'blancCasse', pos=(x * 1.005, 1.9, 1.2), rot=(PI / 4, 0, 0), base=False)
        p.boite(0.05, 0.36, 0.36, 'vert', pos=(x * 1.01, 1.9, 1.2), rot=(PI / 4, 0, 0), base=False)
    p.boite(2.52, 1.62, 0.08, 'feuillageFonce', pos=(0, 0.99, 3.2))  # hayon
    for x in (-1.0, 1.0):
        p.boite(0.2, 0.15, 0.05, 'rouge', pos=(x, 0.75, 3.25))
    m.ajouter(p)
    r = 0.5
    poser_roues(m, [('roue_avant_gauche', (-1.02, r, -2.3)), ('roue_avant_droite', (1.02, r, -2.3)),
                    ('roue_milieu_gauche', (-1.02, r, 1.0)), ('roue_milieu_droite', (1.02, r, 1.0)),
                    ('roue_arriere_gauche', (-1.02, r, 2.2)), ('roue_arriere_droite', (1.02, r, 2.2))],
                r, 0.42, 'roues', 1.2)
    return m


# ---------------------------------------------------------------- bateau collecteur
def bateau_collecteur():
    m = Modele('bateau_collecteur')
    p = Pv('coque')
    coque(p, 8.0, 3.0, 0.7, -0.5, 0.55, 'orange', 'blancCasse', 'sombre', 'blancCasse', epaisseur=0.1)
    # cabine blanche à l'arrière, vitres sombres, mât
    p.boite(1.9, 1.05, 2.0, 'blancCasse', pos=(0, 0.55, 2.0))
    p.boite(2.1, 0.12, 2.2, 'orange', pos=(0, 1.6, 2.0))
    p.boite(1.7, 0.4, 0.04, 'sombre', pos=(0, 1.1, 0.99))
    for x in (-0.96, 0.96):
        p.boite(0.04, 0.35, 1.2, 'sombre', pos=(x, 1.12, 2.0))
    p.cylindre(0.04, 0.04, 0.3, 'metal', seg=5, pos=(0, 1.87, 2.4), axe='y')
    p.boule(0.06, 'orange', pos=(0, 2.04, 2.4), subdiv=1)
    p.boite(1.6, 0.6, 1.4, 'sombre', pos=(0, 0.55, 0.2))  # bac de collecte
    # bras flottants en V vers l'avant : flotteurs blancs et barrière orange
    for cote in (-1, 1):
        ang = cote * 0.62
        cx, cz = cote * 1.55, -2.6
        p.boite(0.25, 0.25, 2.2, 'blancCasse', pos=(cx + cote * 0.25, -0.05, cz - 0.2), rot=(0, ang, 0))
        p.boite(0.06, 0.25, 2.2, 'orange', pos=(cx + cote * 0.28, 0.2, cz - 0.2), rot=(0, ang, 0))
        p.cylindre(0.06, 0.06, 1.0, 'metal', seg=5, pos=(cote * 1.35, 0.55, -2.0), axe='x')
    # rampe du tapis à l'avant (entre les bras), qui plonge dans l'eau
    for x in (-0.7, 0.7):
        p.boite(0.08, 0.2, 2.8, 'metal', pos=(x, 0.1, -2.6), rot=(-0.32, 0, 0), base=False)
    m.ajouter(p)
    t = Pv('tapis')  # bande du tapis avec tasseaux : défile vers le bac (animation : translation)
    t.boite(1.3, 0.04, 2.8, 'sombre', rot=(-0.32, 0, 0), base=False)
    for i in range(6):
        d = -1.2 + i * 0.48
        t.boite(1.3, 0.08, 0.05, 'orange', pos=(0, 0.04 + d * math.sin(0.32), d * math.cos(0.32)), rot=(-0.32, 0, 0), base=False)
    piv = (0, 0.12, -2.6)
    to = m.ajouter(t, pivot=piv, local=True)
    m.mobile(to, 'translation', 'z', piv)
    animer(to, 'tapis', [(0, 0), (1.0, 0.45)], 'position', 'z', lineaire=True)
    animer(m.racine, 'tangage', boucle([0, 0.04, 0, -0.04, 0], 4.0), 'rotation', 'x')
    return m


# ---------------------------------------------------------------- bateaux du joueur
def bateau_1():
    m = Modele('bateau_1')
    p = Piece('barque')
    coque(p, 4.0, 1.5, 0.55, -0.4, -0.15, 'ocean', 'blancCasse', 'bois', 'blancCasse', epaisseur=0.06)
    p.boite(1.3, 0.06, 0.35, 'bois', pos=(0, 0.3, 0.2))  # banc central
    p.boite(1.0, 0.06, 0.3, 'bois', pos=(0, 0.25, 1.3))  # banc arrière
    for x in (-0.25, 0.25):  # plancher à lattes
        p.boite(0.18, 0.03, 2.6, 'boisFonce', pos=(x, -0.14, 0.2))
    for cote in (-1, 1):  # rames rangées et dames de nage
        p.cylindre(0.025, 0.025, 2.0, 'bois', seg=5, pos=(cote * 0.45, 0.4, 0.3), axe='z', rot=(0, cote * 0.08, 0))
        p.boite(0.12, 0.02, 0.4, 'bois', pos=(cote * 0.5, 0.4, -0.75), rot=(0, cote * 0.08, 0), base=False)
        p.boite(0.04, 0.12, 0.04, 'metal', pos=(cote * 0.72, 0.53, 0.2))
    p.boite(0.25, 0.25, 0.04, 'blancCasse', pos=(0.45, 0.2, 2.02), base=False)  # numéro au tableau arrière
    m.ajouter(p)
    animer(m.racine, 'tangage', boucle([0, 0.04, 0, -0.04, 0], 3.0), 'rotation', 'x')
    return m


def bateau_2():
    m = Modele('bateau_2')
    p = Piece('hors_bord')
    coque(p, 5.2, 2.0, 0.75, -0.5, 0.25, 'blancCasse', 'orange', 'blancCasse', 'orange', epaisseur=0.07,
          hauteur_bande=0.2)
    p.boite(0.8, 0.5, 0.7, 'blancCasse', pos=(0.3, 0.25, -0.4))  # console de pilotage
    p.boite(0.9, 0.4, 0.05, 'sombre', pos=(0.3, 0.75, -0.78), rot=(0.4, 0, 0))  # pare-brise
    p.cylindre(0.14, 0.14, 0.04, 'sombre', seg=8, pos=(0.3, 0.8, -0.4), axe='z', rot=(0.5, 0, 0))  # volant
    for x in (-0.4, 0.4):  # sièges
        p.boite(0.5, 0.35, 0.5, 'orange', pos=(x, 0.25, 0.5))
        p.boite(0.5, 0.5, 0.1, 'orange', pos=(x, 0.55, 0.78))
    p.boite(1.6, 0.35, 0.6, 'orange', pos=(0, 0.25, 1.85))  # banquette arrière
    # moteur hors-bord accroché au tableau arrière
    p.boite(0.45, 0.45, 0.45, 'sombre', pos=(0, 0.5, 2.85))
    p.boite(0.47, 0.08, 0.47, 'orange', pos=(0, 0.92, 2.85))
    p.boite(0.12, 0.9, 0.16, 'sombre', pos=(0, -0.38, 2.85))
    p.boite(0.08, 0.06, 0.3, 'metal', pos=(0, -0.4, 2.85))
    m.ajouter(p)
    animer(m.racine, 'tangage', boucle([0, 0.035, 0, -0.035, 0], 3.0), 'rotation', 'x')
    return m


def bateau_3():
    m = Modele('bateau_3')
    p = Piece('chalutier')
    coque(p, 10.0, 3.5, 1.0, -0.7, 0.7, 'dechetFilet', 'blancCasse', 'rouge', 'blancCasse', epaisseur=0.12,
          hauteur_bande=0.25)
    p.boite(2.4, 1.9, 2.6, 'blancCasse', pos=(0, 0.75, -0.6))  # timonerie
    p.boite(2.6, 0.15, 2.8, 'rouge', pos=(0, 2.65, -0.6))
    p.boite(2.0, 0.6, 0.05, 'oceanClair', pos=(0, 1.85, -1.92))  # vitres
    for x in (-1.21, 1.21):
        p.boite(0.05, 0.5, 1.6, 'oceanClair', pos=(x, 1.9, -0.6))
    p.boite(0.8, 1.6, 0.05, 'porte', pos=(0.5, 0.75, 0.71))
    p.cylindre(0.08, 0.1, 2.7, 'sombre', seg=6, pos=(0, 2.25, -2.6), axe='y')  # mât (pont avant)
    p.cylindre(0.03, 0.03, 1.4, 'sombre', seg=5, pos=(0, 3.0, -2.6), axe='x')  # vergue
    p.boule(0.1, 'rouge', pos=(0, 3.62, -2.6), subdiv=1)
    p.boite(0.25, 0.25, 0.25, 'orange', pos=(0.9, 0.85, 2.8))  # bouées
    p.boite(0.25, 0.25, 0.25, 'jaune', pos=(-0.9, 0.85, 3.4))
    m.ajouter(p)
    # grue à filet à l'arrière (rotation autour de Y)
    g = Piece('grue')
    g.cylindre(0.18, 0.22, 0.4, 'rouge', seg=6, pos=(0, 0.9, 3.3), axe='y')
    g.cylindre(0.08, 0.08, 1.8, 'rouge', seg=6, pos=(0, 1.9, 3.3), axe='y')
    g.boite(0.14, 0.14, 2.4, 'rouge', pos=(0, 2.6, 2.4), rot=(-0.35, 0, 0), base=False)  # flèche
    g.cylindre(0.015, 0.015, 1.1, 'sombre', seg=4, pos=(0, 2.4, 1.3), axe='y')  # câble
    filet = g.tour([(0.05, 1.85), (0.35, 1.55), (0.3, 1.2), (0.05, 1.05)], 'dechetFilet', seg=8, pos=(0, 0, 1.3),
                   axe='y')
    gr = m.ajouter(g, pivot=(0, 1.0, 3.3))
    m.mobile(gr, 'rotation', 'y', (0, 1.0, 3.3))
    animer(gr, 'grue', boucle([0, 0.6, 0.6, -0.6, -0.6, 0], 6.0), 'rotation', 'y')
    animer(m.racine, 'tangage', boucle([0, 0.03, 0, -0.03, 0], 4.0), 'rotation', 'x')
    return m


def bateau_4():
    m = Modele('bateau_4')
    p = Piece('catamaran')
    for x in (-2.2, 2.2):
        coque(p, 12.0, 1.6, 0.8, -0.65, 0.72, 'blancCasse', 'bleuVif', 'blancCasse', 'blancCasse', epaisseur=0.1,
              x0=x, hauteur_bande=0.18)
    p.boite(5.6, 0.25, 7.0, 'blancCasse', pos=(0, 0.6, 1.0))  # plateforme entre les coques
    p.boite(3.0, 1.1, 3.0, 'blancCasse', pos=(0, 0.85, 2.2))  # rouf
    p.boite(3.1, 0.5, 0.05, 'sombre', pos=(0, 1.35, 0.68))  # vitres du rouf
    for i in range(3):  # panneaux solaires sur le rouf et à l'arrière
        p.boite(0.9, 0.05, 1.4, 'bleuVif', pos=(-1.0 + i, 1.97, 2.2))
        p.boite(0.92, 0.02, 0.02, 'metal', pos=(-1.0 + i, 2.0, 2.2))
    for i in range(4):
        p.boite(1.1, 0.04, 0.9, 'bleuVif', pos=(-1.65 + i * 1.1, 0.86, 4.1))
    p.cylindre(0.1, 0.12, 8.2, 'sombre', seg=6, pos=(0, 0.85 + 4.1, -0.3), axe='y')  # mât
    for x in (-2.2, 2.2):  # haubans
        p.cylindre(0.012, 0.012, 8.4, 'sombre', seg=3, pos=(x * 0.5, 4.95, -0.3), axe='y', rot=(0, 0, -x * 0.13))
    p.boite(5.6, 0.08, 0.08, 'sombre', pos=(0, 0.75, -2.5))  # filet de trampoline (bord)
    p.boite(5.0, 0.03, 2.8, 'sombre', pos=(0, 0.62, -3.8))
    m.ajouter(p)
    v = Piece('voiles')  # grand-voile et foc, pivot au pied du mât (rotation Y)
    bm = v.bm

    def voile(points, c):
        vs = [bm.verts.new(q) for q in points]
        f = bm.faces.new(vs)
        f.material_index = v._index(c + '|double')

    voile([(0, 1.3, -0.2), (0, 8.8, -0.2), (0, 1.35, 3.8)], 'blancCasse')  # grand-voile vers l'arrière
    v.cylindre(0.06, 0.06, 4.1, 'sombre', seg=5, pos=(0, 1.3, 1.75), axe='z')  # bôme
    voile([(0, 7.6, -0.4), (0, 0.9, -0.4), (0, 0.9, -5.6)], 'blancCasse')  # foc vers l'avant
    voile([(0.01, 4.0, 0.6), (0.01, 5.0, 0.6), (0.01, 4.0, 1.4)], 'bleuVif')  # bande bleue
    vo = m.ajouter(v, pivot=(0, 0.85, -0.3))
    m.mobile(vo, 'rotation', 'y', (0, 0.85, -0.3))
    animer(vo, 'voiles', boucle([0, 0.25, 0.25, -0.25, -0.25, 0], 8.0), 'rotation', 'y')
    animer(m.racine, 'tangage', boucle([0, 0.02, 0, -0.02, 0], 5.0), 'rotation', 'x')
    return m


# ---------------------------------------------------------------- drone
def drone():
    m = Modele('drone')
    p = Pv('corps')
    p.boule(0.16, 'blancCasse', ech=(1.0, 0.45, 1.25), subdiv=1)
    p.boite(0.06, 0.05, 0.36, 'bleuVif', pos=(0, 0.04, 0), base=False)  # bande bleue
    p.boite(0.1, 0.06, 0.04, 'sombre', pos=(0, -0.02, -0.19), base=False)  # caméra
    p.boule(0.025, 'bleuVif', pos=(0, -0.02, -0.215), subdiv=1)
    for i, (x, z) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        a = math.atan2(z, x)
        p.boite(0.32, 0.03, 0.04, 'bleuVif', pos=(x * 0.14, 0.0, z * 0.14), rot=(0, -a, 0), base=False)  # bras
        p.cylindre(0.03, 0.035, 0.07, 'sombre', seg=6, pos=(x * 0.28, 0.02, z * 0.28), axe='y')  # moteur
        p.cylindre(0.012, 0.012, 0.1, 'sombre', seg=4, pos=(x * 0.28, -0.07, z * 0.28), axe='y')  # pied
    p.cylindre(0.015, 0.015, 0.08, 'sombre', seg=4, pos=(0, -0.1, 0), axe='y')  # pince sous le ventre
    for cote in (-1, 1):
        p.boite(0.015, 0.06, 0.05, 'sombre', pos=(cote * 0.03, -0.17, 0), rot=(0, 0, cote * 0.3), base=False)
    m.ajouter(p)
    for i, (x, z) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        h = Pv(f'helice_{i + 1}')
        h.boite(0.24, 0.008, 0.035, 'sombre', rot=(0, PI / 4, 0), base=False)
        h.boite(0.035, 0.012, 0.035, 'blancCasse', base=False)
        piv = (x * 0.28, 0.065, z * 0.28)
        o = m.ajouter(h, pivot=piv, local=True)
        m.mobile(o, 'rotation', 'y', piv)
        tourner(o, 'helices', 'y', 0.25, sens=1 if (x * z) > 0 else -1)
    animer(m.racine, 'vol', boucle([0, 0.04, 0, -0.03, 0], 2.0), 'position', 'y')
    return m


# ---------------------------------------------------------------- robot
def robot():
    m = Modele('robot')
    p = Pv('corps')
    # chenilles (contour arrondi, extrudé le long de X)
    chenille = [(-0.5, 0.12), (-0.42, 0.27), (0.42, 0.27), (0.5, 0.12), (0.42, 0.0), (-0.42, 0.0)]
    for x in (-0.33, 0.33):
        p.prisme_x([(z, y) for z, y in chenille], x - 0.12, x + 0.12, 'sombre')
    # caisse, bac de collecte, panneau solaire
    p.boite(0.5, 0.42, 0.85, 'metal', pos=(0, 0.25, 0.05))
    p.boite(0.52, 0.06, 0.87, 'bleuVif', pos=(0, 0.4, 0.05))  # bande bleue
    p.boite(0.46, 0.3, 0.32, 'sombre', pos=(0, 0.67, 0.3))  # bac
    p.cylindre(0.03, 0.03, 0.25, 'metal', seg=5, pos=(0, 0.8, -0.05), axe='y')  # mât
    p.boite(0.7, 0.04, 0.55, 'bleuVif', pos=(0, 0.93, 0.05), rot=(-0.2, 0, 0))  # panneau solaire
    for x in (-0.17, 0.0, 0.17):
        p.boite(0.01, 0.045, 0.56, 'metal', pos=(x, 0.93, 0.05), rot=(-0.2, 0, 0))
    # tête-caméra à l'avant
    p.boite(0.3, 0.16, 0.18, 'blancCasse', pos=(0, 0.67, -0.2))
    for x in (-0.07, 0.07):
        p.cylindre(0.04, 0.04, 0.03, 'bleuVif', seg=6, pos=(x, 0.75, -0.3), axe='z')
    p.boite(0.04, 0.12, 0.04, 'metal', pos=(0.12, 0.83, -0.2))  # antenne
    p.boule(0.025, 'vert', pos=(0.12, 0.96, -0.2), subdiv=1)
    m.ajouter(p)
    for x, nom in ((-0.33, 'galets_gauche'), (0.33, 'galets_droite')):  # galets visibles dans les chenilles
        g = Pv(nom)
        g.cylindre(0.09, 0.09, 0.25, 'metal', seg=6, axe='x')
        g.boite(0.26, 0.04, 0.16, 'sombre', base=False)
        piv = (x, 0.135, 0.0)
        o = m.ajouter(g, pivot=piv, local=True)
        m.mobile(o, 'rotation', 'x', piv)
        tourner(o, 'chenilles', 'x', 1.0)
    b = Pv('bras')  # bras ramasseur : épaule à l'avant de la caisse, pince au bout
    b.boite(0.08, 0.08, 0.3, 'metal', pos=(0, 0.5, -0.47), rot=(0.55, 0, 0), base=False)
    b.boite(0.07, 0.07, 0.26, 'metal', pos=(0, 0.33, -0.62), rot=(1.2, 0, 0), base=False)
    b.boite(0.12, 0.05, 0.08, 'sombre', pos=(0, 0.19, -0.66))
    for cote in (-1, 1):
        b.boite(0.02, 0.1, 0.03, 'sombre', pos=(cote * 0.05, 0.13, -0.66), base=False)
    piv = (0, 0.55, -0.35)
    br = m.ajouter(b, pivot=piv)
    m.mobile(br, 'rotation', 'x', piv)
    animer(br, 'travail', boucle([0, 0.35, 0.35, -0.2, 0], 2.0), 'rotation', 'x')
    return m


# ---------------------------------------------------------------- borne de recharge
def borne_recharge():
    m = Modele('borne_recharge')
    p = Piece('borne')
    p.boite(0.5, 0.1, 0.5, 'beton')
    p.boite(0.34, 1.6, 0.3, 'blancCasse', pos=(0, 0.1, 0))
    p.boite(0.36, 0.08, 0.32, 'bleuVif', pos=(0, 1.2, 0))  # bande bleue
    p.boite(0.2, 0.28, 0.03, 'sombre', pos=(0, 0.85, -0.16))  # écran
    p.boite(0.08, 0.1, 0.06, 'sombre', pos=(0.1, 0.55, -0.18))  # prise
    p.cylindre(0.015, 0.015, 0.6, 'sombre', seg=4, pos=(0.17, 0.4, -0.12), axe='y')  # câble
    p.cylindre(0.04, 0.04, 0.5, 'metal', seg=5, pos=(0, 1.9, 0), axe='y')  # support
    p.boite(0.8, 0.05, 0.85, 'metal', pos=(0, 2.0, 0), rot=(-0.45, 0, 0), base=False)  # cadre
    p.boite(0.74, 0.03, 0.79, 'bleuVif', pos=(0, 2.03, 0.01), rot=(-0.45, 0, 0), base=False)  # panneau
    for x in (-0.18, 0.0, 0.18):
        p.boite(0.012, 0.035, 0.8, 'metal', pos=(x, 2.04, 0.01), rot=(-0.45, 0, 0), base=False)
    m.ajouter(p)
    v = Piece('voyant')
    v.boule(0.05, 'vert', subdiv=1)
    piv = (0, 1.4, -0.16)
    o = m.ajouter(v, pivot=piv, local=True)
    m.mobile(o, 'echelle', 'xyz', piv)
    animer(o, 'voyant', boucle([1.0, 1.35, 1.0, 1.0], 1.5), 'echelle')
    return m


# ---------------------------------------------------------------- centrale solaire
def centrale_solaire():
    m = Modele('centrale_solaire', racine=False)
    p = Piece('centrale')
    for z in (-1.45, 1.55):  # deux rangées de 4 panneaux sur des longerons partagés
        for x in (-6.0, -3.0, 0.0, 3.0, 6.0):  # pieds : courts devant, longs derrière
            p.boite(0.1, 0.95, 0.1, 'metal', pos=(min(max(x, -5.9), 5.9), 0.0, z - 0.7))
            p.boite(0.1, 1.9, 0.1, 'metal', pos=(min(max(x, -5.9), 5.9), 0.0, z + 0.65))
        p.boite(11.9, 0.1, 0.1, 'metal', pos=(0, 0.95, z - 0.7))
        p.boite(11.9, 0.1, 0.1, 'metal', pos=(0, 1.9, z + 0.65))
        for i in range(4):
            x = -4.5 + i * 3.0
            p.boite(2.9, 0.08, 2.3, 'metal', pos=(x, 1.55, z), rot=(-0.62, 0, 0), base=False)  # cadre
            p.boite(2.8, 0.04, 2.2, 'oceanProfond', pos=(x, 1.595, z + 0.02), rot=(-0.62, 0, 0), base=False)
            for k in (-0.46, 0.46):  # séparations entre cellules
                p.boite(0.025, 0.045, 2.2, 'metal', pos=(x + k, 1.6, z + 0.02), rot=(-0.62, 0, 0), base=False)
    p.boite(0.8, 1.0, 0.5, 'blancCasse', pos=(5.6, 0, 0.0))  # onduleur
    p.boite(0.5, 0.15, 0.04, 'vert', pos=(5.6, 0.7, -0.27))
    p.boite(0.08, 0.08, 6.0, 'sombre', pos=(0, 0.0, 0.0))  # câble au sol
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- usine de recyclage
def usine_recyclage():
    m = Modele('usine_recyclage')
    p = Piece('usine')
    p.boite(20.0, 0.2, 16.0, 'betonPort')  # dalle
    # grand hall (gauche) à toit végétalisé
    p.boite(11.0, 7.5, 13.0, 'blancCasse', pos=(-4.2, 0.2, 0.5))
    p.boite(11.4, 0.4, 13.4, 'beton', pos=(-4.2, 7.7, 0.5))
    p.boite(11.0, 0.3, 13.0, 'vert', pos=(-4.2, 8.1, 0.5))  # toit végétalisé
    for i in range(7):  # massifs et petits arbres sur le toit
        x, z = -8.5 + (i % 4) * 2.8, -3.5 + (i // 4) * 6.5 + (i % 2)
        p.boule(0.7, 'feuillage' if i % 2 else 'feuillageFonce', pos=(x, 8.6, z), ech=(1.0, 0.7, 1.0), subdiv=1)
    p.boite(10.8, 1.2, 0.08, 'oceanClair', pos=(-4.2, 5.2, -6.04))  # bandeau vitré
    p.boite(4.0, 4.5, 0.1, 'sombre', pos=(-6.0, 0.2, -6.05))  # grande porte
    for k in range(4):
        p.boite(4.0, 0.06, 0.12, 'beton', pos=(-6.0, 1.2 + k * 1.0, -6.1))
    # logo : feuille verte sur disque blanc
    p.cylindre(1.3, 1.3, 0.1, 'blancCasse', seg=8, pos=(-1.0, 5.4, -6.1), axe='z')
    p.boite(1.3, 1.3, 0.12, 'vert', pos=(-1.0, 5.4, -6.15), rot=(0, 0, PI / 4), base=False)
    p.boite(0.12, 1.6, 0.14, 'feuillageFonce', pos=(-1.0, 5.3, -6.2), rot=(0, 0, PI / 4), base=False)
    # second hall (droite) métallique, panneaux solaires
    p.boite(7.5, 5.0, 10.0, 'metal', pos=(6.0, 0.2, 1.5))
    for k in range(5):
        p.boite(0.08, 5.0, 10.02, 'beton', pos=(2.6 + k * 1.7, 0.2, 1.5))
    p.boite(7.9, 0.3, 10.4, 'beton', pos=(6.0, 5.2, 1.5))
    for i in range(3):
        for j in range(3):
            p.boite(2.2, 0.08, 2.6, 'bleuVif', pos=(3.7 + i * 2.35, 5.75, -1.8 + j * 3.2), rot=(-0.3, 0, 0), base=False)
    p.boite(3.0, 3.0, 0.1, 'sombre', pos=(6.0, 0.2, -3.55))  # quai de chargement
    p.boite(4.0, 1.0, 1.6, 'beton', pos=(6.0, 0.2, -4.4))
    # trémie au sol et tapis roulant qui monte vers le second hall
    p.cylindre(1.1, 0.6, 1.0, 'sombre', seg=4, pos=(4.0, 0.9, -7.2), axe='y', rot=(0, PI / 4, 0))
    for x in (3.55, 4.45):  # rails du tapis et pieds
        p.boite(0.1, 0.25, 4.2, 'metal', pos=(x, 2.2, -5.3), rot=(-0.615, 0, 0), base=False)
        p.cylindre(0.08, 0.08, 1.9, 'metal', seg=5, pos=(x, 1.15, -5.3), axe='y')
    # cheminée à vapeur (béton, bande verte), bacs de tri géants
    p.cylindre(1.0, 0.75, 10.2, 'beton', seg=8, pos=(-8.2, 5.3, -5.6), axe='y')
    p.cylindre(0.8, 0.8, 0.7, 'vert', seg=8, pos=(-8.2, 9.6, -5.6), axe='y')
    for i, c in enumerate(('jaune', 'vert', 'bleuVif')):
        p.boite(1.6, 1.5, 1.4, c, pos=(-3.4 + i * 1.8, 0.2, -7.1))
    m.ajouter(p)
    t = Piece('tapis')  # bande du tapis roulant : défile vers le hall (translation)
    t.boite(0.8, 0.06, 4.1, 'sombre', rot=(-0.615, 0, 0), base=False)
    for i in range(7):  # déchets posés sur la bande
        d = -1.8 + i * 0.6
        t.boite(0.3, 0.12, 0.2, ('orange', 'dechetBouteille', 'dechetCanette')[i % 3],
                pos=(0.15 * (i % 2 * 2 - 1), 0.08 + d * math.sin(0.615), d * math.cos(0.615)), rot=(-0.615, 0, 0), base=False)
    piv = (4.0, 2.3, -5.3)
    to = m.ajouter(t, pivot=piv, local=True)
    m.mobile(to, 'translation', 'z', piv)
    animer(to, 'travail', [(0, 0), (1.5, 0.5)], 'position', 'z', lineaire=True)
    for i in range(3):  # bouffées de vapeur au-dessus de la cheminée
        v = Piece(f'vapeur_{i + 1}')
        v.boule(0.8 - i * 0.15, 'nuage', subdiv=1)
        piv = (-8.2 + i * 0.4, 10.6 + i * 0.45, -5.6)
        o = m.ajouter(v, pivot=piv, local=True)
        m.mobile(o, 'translation', 'y', piv)
        animer(o, 'vapeur', [(0, 0), (3.0, 1.4)], 'position', 'y', lineaire=True)  # monte en boucle
    return m


MODELES = [aspirateur_plage, cribleuse, camion, bateau_collecteur, bateau_1, bateau_2, bateau_3, bateau_4,
           drone, robot, borne_recharge, centrale_solaire, usine_recyclage]
