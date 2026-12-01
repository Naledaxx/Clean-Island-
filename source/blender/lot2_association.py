# Clean Island — lot 2 : l'association (créé avec Claude et Blender).
# Bénévole (articulé, 4 animations), local de repos, bacs de tri, kiosque de la plage.
# Coordonnées du jeu : X à droite, Y en haut, avant vers -Z ; origine au sol, centrée.
# Le jeu pose le kiosque, le local et les bacs tournés de 180° : leur face avant (-Z)
# regarde alors le joueur qui arrive par la plage.

import math

from clean_island_blender import Modele, Piece as _Piece, animer

PI = math.pi


def Piece(nom):  # noqa: N802 — une seule primitive par pièce : couleurs de sommets
    return _Piece(nom, couleurs_sommets=True, materiau_sommets='personnage_couleurs')


def PieceDecor(nom):  # noqa: N802 — bâtiments : un matériau par couleur de la palette
    return _Piece(nom)


def boucle(valeurs, duree):
    n = len(valeurs) - 1
    return [(duree * i / n, v) for i, v in enumerate(valeurs)]


# ---------------------------------------------------------------- bénévole
HANCHE = 0.86
EPAULE = 1.40
COU = 1.47


def benevole():
    m = Modele('benevole')

    # Torse (pivot aux hanches) : short, t-shirt vert de l'association, badge, cou
    t = Piece('torse')
    t.cylindre(0.15, 0.16, 0.16, 'sombre', seg=8, pos=(0, HANCHE + 0.03, 0), axe='y', ech=(1.0, 0.68))  # ceinture du short
    t.cylindre(0.165, 0.19, 0.5, 'vert', seg=8, pos=(0, 1.18, 0), axe='y', ech=(1.0, 0.62))  # t-shirt
    t.cylindre(0.12, 0.165, 0.06, 'vert', seg=8, pos=(0, 1.46, 0), axe='y', ech=(1.0, 0.7))  # épaules
    t.boite(0.08, 0.08, 0.012, 'blancCasse', pos=(0.07, 1.27, -0.118), base=False)  # badge de l'association
    t.boite(0.045, 0.045, 0.014, 'vert', pos=(0.07, 1.27, -0.122), rot=(0, 0, PI / 4), base=False)  # feuille du badge
    t.cylindre(0.045, 0.045, 0.08, 'peau', seg=6, pos=(0, COU, 0), axe='y')  # cou
    torse = m.ajouter(t, pivot=(0, HANCHE, 0))

    # Tête (pivot au cou) : visage, cheveux, casquette verte à visière (vers -Z), yeux
    h = Piece('tete')
    h.boule(0.12, 'peau', pos=(0, 1.6, 0), ech=(0.9, 1.05, 0.95), subdiv=2)
    h.boule(0.12, 'boisFonce', pos=(0, 1.62, 0.025), ech=(0.95, 0.9, 0.9), subdiv=1)  # cheveux (nuque)
    h.cylindre(0.118, 0.112, 0.08, 'vert', seg=8, pos=(0, 1.69, 0.005), axe='y')  # calotte
    h.boule(0.112, 'vert', pos=(0, 1.72, 0.005), ech=(1.0, 0.45, 1.0), subdiv=1)  # dessus arrondi
    h.boite(0.17, 0.018, 0.09, 'vert', pos=(0, 1.66, -0.14), rot=(0.12, 0, 0))  # visière
    h.boite(0.04, 0.02, 0.02, 'blancCasse', pos=(0, 1.7, -0.11))  # logo de la casquette
    for x in (-0.04, 0.04):
        h.boite(0.022, 0.026, 0.01, 'sombre', pos=(x, 1.6, -0.112), base=False)  # yeux
    h.boite(0.05, 0.012, 0.01, 'toit', pos=(0, 1.535, -0.108), base=False)  # sourire
    tete = m.ajouter(h, pivot=(0, COU, 0), parent=torse)

    # Jambes (pivot à la hanche) : short sombre, jambe nue, basket blanche à semelle sombre
    jambes = []
    for nom, x in (('jambe_gauche', -0.085), ('jambe_droite', 0.085)):
        j = Piece(nom)
        j.cylindre(0.065, 0.078, 0.3, 'sombre', seg=6, pos=(x, HANCHE - 0.13, 0), axe='y')  # short
        j.cylindre(0.042, 0.055, 0.5, 'peau', seg=6, pos=(x, 0.36, 0), axe='y')  # jambe
        j.boite(0.11, 0.08, 0.2, 'blancCasse', pos=(x, 0.02, -0.03))  # basket
        j.boite(0.115, 0.025, 0.22, 'sombre', pos=(x, 0.0, -0.035))  # semelle
        jambes.append(m.ajouter(j, pivot=(x, HANCHE, 0)))

    # Bras (pivot à l'épaule) : manche verte, avant-bras, main
    bras = []
    for nom, x, cote in (('bras_gauche', -0.2, -1), ('bras_droit', 0.2, 1)):
        b = Piece(nom)
        b.cylindre(0.05, 0.058, 0.2, 'vert', seg=6, pos=(x, EPAULE - 0.07, 0), axe='y')  # manche
        b.cylindre(0.034, 0.042, 0.3, 'peau', seg=6, pos=(x + cote * 0.01, 1.11, 0), axe='y')  # bras
        b.boite(0.06, 0.09, 0.07, 'peau', pos=(x + cote * 0.012, 0.88, 0))  # main
        bras.append(m.ajouter(b, pivot=(x, EPAULE, 0), parent=torse))

    # Pince dans la main droite, sac bleu de collecte dans la main gauche
    p = Piece('pince')
    p.boite(0.03, 0.1, 0.04, 'jaune', pos=(0.22, 0.87, -0.01))  # poignée
    p.cylindre(0.009, 0.009, 0.74, 'metal', seg=5, pos=(0.22, 0.53, -0.06), axe='y', rot=(-0.14, 0, 0))
    p.boite(0.03, 0.05, 0.02, 'sombre', pos=(0.22, 0.12, -0.11))  # mâchoires
    m.ajouter(p, pivot=(0.22, 0.92, 0), parent=bras[1])
    s = Piece('sac')
    s.boite(0.07, 0.3, 0.2, 'bleuVif', pos=(-0.235, 0.52, 0))
    s.deformer(lambda c: (c[0] * (1.0 if c[1] > 0.7 else 1.04), c[1], c[2] * (0.8 if c[1] > 0.7 else 1.0)))
    s.boite(0.012, 0.08, 0.06, 'blancCasse', pos=(-0.235, 0.82, 0))  # anse
    m.ajouter(s, pivot=(-0.22, 0.92, 0), parent=bras[0])

    jg, jd = jambes
    bg, bd = bras
    # Toutes les animations clés tous les canaux de chaque pièce (aucun mélange à l'export).
    # Ordre de création = ordre des pistes : la dernière est au-dessus et donne la pose
    # exportée (repos du modèle). idle et ramasser commencent debout, au neutre.
    m.optimiser_animations = False  # garder les poses constantes (assis) dans « repos »
    k = dict(tous_canaux=True)
    # repos : assis par terre, jambes devant, bras sur les genoux, respire lentement
    animer(m.racine, 'repos', boucle([-0.6, -0.6, -0.6], 3.0), 'position', 'y', **k)
    for o in (jg, jd):
        animer(o, 'repos', boucle([1.45, 1.45, 1.45], 3.0), 'rotation', 'x', **k)
    for o in (bg, bd):
        animer(o, 'repos', boucle([0.55, 0.5, 0.55], 3.0), 'rotation', 'x', **k)
    animer(torse, 'repos', boucle([0.1, 0.06, 0.1], 3.0), 'rotation', 'x', **k)
    animer(tete, 'repos', boucle([0, 0.12, 0], 3.0), 'rotation', 'x', **k)
    # marche : jambes et bras en opposition
    for o, sens in ((jg, 1), (jd, -1), (bg, -1), (bd, 1)):
        amp = 0.45 if o in (jg, jd) else 0.32
        animer(o, 'marche', boucle([sens * amp, -sens * amp, sens * amp], 1.0), 'rotation', 'x', **k)
    animer(torse, 'marche', boucle([0, -0.04, 0, -0.04, 0], 1.0), 'rotation', 'x', **k)
    # ramasser : se penche, tend la pince, se relève
    animer(torse, 'ramasser', boucle([0, -0.75, -0.75, 0], 1.2), 'rotation', 'x', **k)
    animer(bd, 'ramasser', boucle([0, 0.6, 0.35, 0], 1.2), 'rotation', 'x', **k)
    animer(tete, 'ramasser', boucle([0, -0.3, -0.3, 0], 1.2), 'rotation', 'x', **k)
    for o in (jg, jd):
        animer(o, 'ramasser', boucle([0, 0.15, 0.15, 0], 1.2), 'rotation', 'x', **k)
    # idle : respire et regarde autour de lui (piste du dessus : pose debout)
    animer(m.racine, 'idle', boucle([0, 0], 3.0), 'position', 'y', **k)
    animer(torse, 'idle', boucle([0, -0.03, 0, -0.03, 0], 3.0), 'rotation', 'x', **k)
    animer(tete, 'idle', boucle([0, 0.35, 0.35, -0.3, -0.3, 0], 3.0), 'rotation', 'y', **k)
    animer(bg, 'idle', boucle([0, 0.05, 0, 0.05, 0], 3.0), 'rotation', 'z', **k)
    for o, piv in ((torse, (0, HANCHE, 0)), (tete, (0, COU, 0)), (jg, (-0.085, HANCHE, 0)), (jd, (0.085, HANCHE, 0)),
                   (bg, (-0.2, EPAULE, 0)), (bd, (0.2, EPAULE, 0))):
        m.mobile(o, 'rotation', 'x' if o is not tete else 'y', piv)
    return m


# ---------------------------------------------------------------- local de repos
def local_repos():
    m = Modele('local_repos', racine=False)
    p = PieceDecor('local')
    p.boite(4.0, 0.15, 4.0, 'bois')  # plancher
    for i in range(5):  # lames du plancher
        p.boite(0.03, 0.01, 4.0, 'boisFonce', pos=(-1.6 + i * 0.8, 0.15, 0))
    # cabane (au fond, côté +Z), murs en planches claires
    p.boite(3.2, 2.2, 2.0, 'sableDore', pos=(0, 0.15, 0.9))
    for y in (0.6, 1.1, 1.6):  # joints des planches (façade et côtés)
        p.boite(3.22, 0.03, 2.02, 'bois', pos=(0, y, 0.9))
    p.boite(0.9, 1.75, 0.06, 'porte', pos=(-0.7, 0.15, -0.11))  # porte
    p.boite(0.08, 0.08, 0.04, 'jaune', pos=(-0.38, 0.95, -0.15))  # poignée
    p.boite(0.8, 0.6, 0.06, 'oceanClair', pos=(0.75, 1.05, -0.11))  # fenêtre
    p.boite(0.9, 0.08, 0.1, 'blancCasse', pos=(0.75, 0.97, -0.13))  # appui
    p.boite(0.9, 0.06, 0.08, 'blancCasse', pos=(0.75, 1.65, -0.12))
    # toit vert à deux pans, prolongé en auvent au-dessus de la terrasse (-Z)
    toit = [(-2.05, 2.3), (2.05, 2.3), (2.05, 2.42), (0.0, 3.0), (-2.05, 2.42)]
    p.prisme([(z, y) for z, y in toit], -2.1, 2.1, 'dechetFilet')
    m_toit = list(p.bm.verts)[-10:]
    for v in m_toit:  # prisme construit dans le plan (x, z) : on le couche le long de X
        x, y, z = v.co
        v.co = (y, z, x)
    p.boite(3.25, 0.7, 0.05, 'sableDore', pos=(0, 2.35, 1.9))  # pignon arrière
    for x in (-1.85, 1.85):  # poteaux de l'auvent
        p.cylindre(0.07, 0.07, 2.2, 'bois', seg=6, pos=(x, 1.25, -1.85), axe='y')
    # banc sous l'auvent, glacière
    p.boite(1.8, 0.08, 0.42, 'bois', pos=(-0.4, 0.5, -1.15))
    for x in (-1.15, 0.35):
        p.boite(0.08, 0.35, 0.36, 'boisFonce', pos=(x, 0.15, -1.15))
    p.boite(1.8, 0.35, 0.06, 'bois', pos=(-0.4, 0.62, -0.95), rot=(-0.15, 0, 0))  # dossier
    p.boite(0.55, 0.38, 0.38, 'blancCasse', pos=(1.3, 0.15, -1.2))  # glacière
    p.boite(0.58, 0.08, 0.41, 'bleuVif', pos=(1.3, 0.53, -1.2))  # couvercle
    p.boite(0.25, 0.04, 0.05, 'sombre', pos=(1.3, 0.61, -1.2))  # poignée
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- bacs de tri
def poubelle_tri():
    m = Modele('poubelle_tri', racine=False)
    p = PieceDecor('bacs')
    for x, c in ((0.6, 'jaune'), (0.0, 'vert'), (-0.6, 'bleuVif')):  # vus de face : jaune à gauche
        v = p.boite(0.52, 0.82, 0.5, c, pos=(x, 0.0, 0.0))
        p.deformer(lambda q: (x + (q[0] - x) * (1.06 if q[1] > 0.4 else 0.94), q[1], q[2] * (1.06 if q[1] > 0.4 else 0.94)), v)
        p.boite(0.56, 0.06, 0.56, c, pos=(x, 0.82, 0.01), rot=(0.06, 0, 0))  # couvercle
        p.boite(0.2, 0.08, 0.02, 'blancCasse', pos=(x, 0.86, -0.27))  # fente
        # étiquette blanche avec le triangle du tri
        p.boite(0.26, 0.26, 0.02, 'blancCasse', pos=(x, 0.38, -0.275))
        p.cylindre(0.08, 0.08, 0.02, c, seg=3, pos=(x, 0.4, -0.29), axe='z')  # pointe vers le haut
    # petit toit en bois sur deux poteaux, légèrement penché vers l'avant
    for x in (-0.88, 0.88):
        p.cylindre(0.03, 0.03, 1.04, 'bois', seg=5, pos=(x, 0.52, 0.22), axe='y')
    p.boite(1.8, 0.05, 0.6, 'bois', pos=(0, 1.02, 0.0), rot=(-0.08, 0, 0))
    p.boite(1.8, 0.04, 0.04, 'boisFonce', pos=(0, 1.0, -0.29))
    m.ajouter(p)
    return m


# ---------------------------------------------------------------- kiosque de la plage
def shop_village():
    m = Modele('shop_village', racine=False)
    p = PieceDecor('kiosque')
    p.boite(2.6, 0.12, 2.6, 'bois')  # socle
    # murs : fond et côtés pleins, façade ouverte au-dessus du comptoir
    p.boite(2.4, 2.2, 0.12, 'sableDore', pos=(0, 0.12, 1.14))
    for x in (-1.14, 1.14):
        p.boite(0.12, 2.2, 2.4, 'sableDore', pos=(x, 0.12, 0))
        p.boite(0.16, 2.24, 0.16, 'bois', pos=(x, 0.12, -1.18))  # poteaux d'angle
        p.boite(0.16, 2.24, 0.16, 'bois', pos=(x, 0.12, 1.18))
    p.boite(2.4, 0.95, 0.12, 'sableDore', pos=(0, 0.12, -1.14))  # bas de façade
    p.boite(2.4, 0.3, 0.12, 'sableDore', pos=(0, 2.02, -1.14))  # linteau
    p.boite(2.7, 0.1, 0.55, 'bois', pos=(0, 1.0, -1.3))  # comptoir
    for x in (-1.0, 1.0):
        p.boite(0.08, 0.3, 0.08, 'boisFonce', pos=(x, 0.72, -1.5))  # consoles
    # étagère et bocaux de capsules dans le kiosque
    p.boite(2.0, 0.05, 0.35, 'bois', pos=(0, 1.5, 0.9))
    for x in (-0.6, 0.0, 0.6):
        p.cylindre(0.1, 0.1, 0.22, 'jaune', seg=6, pos=(x, 1.66, 0.9), axe='y')
    # auvent rayé rouge et blanc au-dessus du comptoir
    for i in range(6):
        c = 'toit' if i % 2 == 0 else 'blancCasse'
        p.boite(0.45, 0.04, 0.55, c, pos=(-1.125 + i * 0.45, 2.0, -1.45), rot=(-0.35, 0, 0))
    # toit rouge en pyramide (4 pans), débordant
    p.cylindre(2.12, 0.0, 0.88, 'toit', seg=4, pos=(0, 2.76, 0), axe='y', rot=(0, PI / 4, 0))
    p.boite(0.12, 0.12, 0.12, 'jaune', pos=(0, 3.18, 0))  # épi de faîtage
    # panneau « Clean Island » : planche blanche, feuille verte et vagues bleues
    p.boite(1.7, 0.42, 0.06, 'blancCasse', pos=(0, 2.32, -1.42))
    p.boite(0.18, 0.18, 0.02, 'vert', pos=(-0.62, 2.53, -1.46), rot=(0, 0, PI / 4), base=False)
    p.boite(0.9, 0.05, 0.02, 'bleuVif', pos=(0.15, 2.58, -1.46), base=False)
    p.boite(0.7, 0.05, 0.02, 'oceanClair', pos=(0.05, 2.47, -1.46), base=False)
    p.boite(1.75, 0.05, 0.08, 'bois', pos=(0, 2.3, -1.42))
    m.ajouter(p)
    return m


MODELES = [benevole, local_repos, poubelle_tri, shop_village]
