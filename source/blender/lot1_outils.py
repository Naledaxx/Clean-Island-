# Clean Island — lot 1b : outils tenus en main (créé avec Claude et Blender).
# Coordonnées du jeu : X à droite, Y en haut, l'outil pointe vers -Z.
# Origine = point de prise (« poignée ») sauf indication du manifeste.
# Pièces mobiles en objets séparés (mâchoires, roues, doigts, segment télescopique),
# pivot à leur articulation ; animations nommées comme dans le manifeste.

import math

from clean_island_blender import Modele, Piece, animer

PI = math.pi


def manche(p, longueur, z_arriere, c='bois', r=0.017, y=0.05, seg=6):
    """Manche cylindrique le long de Z, de z_arriere vers l'avant (-Z)."""
    p.cylindre(r, r, longueur, c, seg=seg, pos=(0, y, z_arriere - longueur / 2), axe='z')


def bague(p, z, c='metal', r=0.022, long=0.04, y=0.05, seg=6):
    p.cylindre(r, r, long, c, seg=seg, pos=(0, y, z), axe='z')


def oscillation(valeurs, duree):
    n = len(valeurs) - 1
    return [(duree * i / n, v) for i, v in enumerate(valeurs)]


# ---------------------------------------------------------------- mains et gants
def main_gantee(nom, cote, gant, peau=None, paume=None, ech=(1.0, 1.0, 1.0)):
    """Une main à plat, doigts vers -Z, poignet en z = 0. cote = +1 (droite) / -1 (gauche)."""
    p = Piece(nom)
    if peau:  # poignet nu, avant-bras court
        p.cylindre(0.028, 0.03, 0.11, peau, seg=6, pos=(0, 0.035, 0.055), axe='z', ech=(1.2, 1.0))
    p.boite(0.095, 0.045, 0.05, gant, pos=(0, 0.012, -0.005))  # revers du gant
    p.boite(0.088, 0.032, 0.1, gant, pos=(0, 0.015, -0.075), rot=(0.08, 0, 0))  # dos de la main
    if paume:
        p.boite(0.07, 0.006, 0.07, paume, pos=(0, 0.047, -0.075), rot=(0.08, 0, 0))
    for i, x in enumerate((-0.03, -0.01, 0.01, 0.03)):
        long = (0.06, 0.07, 0.068, 0.055)[i] if cote > 0 else (0.055, 0.068, 0.07, 0.06)[i]
        p.boite(0.019, 0.022, long, gant, pos=(x, 0.008, -0.125 - long / 2), rot=(-0.18, 0, 0))
    p.boite(0.022, 0.022, 0.06, gant, pos=(-cote * 0.052, 0.012, -0.075), rot=(0, cote * 0.6, 0))  # pouce
    p.deformer(lambda c: (c[0] * ech[0], c[1] * ech[1], c[2] * ech[2]))
    return p


def mains():
    m = Modele('outil_mains')
    # origine : poignet droit ; la main gauche est à 34 cm sur la gauche
    d = m.ajouter(main_gantee('main_droite', 1, 'gantVert', 'peau', ech=(1.1, 1.4, 1.0)))
    g = m.ajouter(main_gantee('main_gauche', -1, 'gantVert', 'peau', ech=(1.1, 1.4, 1.0)), pivot=(-0.34, 0, 0), local=True)
    for o, piv in ((d, (0, 0, 0)), (g, (-0.34, 0, 0))):
        m.mobile(o, 'rotation', 'x', piv)
        animer(o, 'ramasser', oscillation([0, -0.4, -0.4, 0], 0.8), 'rotation', 'x')
    return m


def gants():
    m = Modele('outil_gants')
    # origine : entre les deux poignets ; gant gauche paume en l'air (paume grise)
    epais = (1.25, 1.45, 1.15)  # gants épais, renforcés
    d = m.ajouter(main_gantee('gant_droit', 1, 'orange', paume=None, ech=epais), pivot=(0.09, 0, 0), local=True)
    g = m.ajouter(main_gantee('gant_gauche', -1, 'orange', paume='beton', ech=epais), pivot=(-0.09, 0, 0), local=True)
    for o, x in ((d, 0.09), (g, -0.09)):
        m.mobile(o, 'rotation', 'x', (x, 0, 0))
        animer(o, 'ramasser', oscillation([0, -0.4, -0.4, 0], 0.8), 'rotation', 'x')
    return m


# ---------------------------------------------------------------- pinces
def machoire(nom, cote, c, longueur=0.08, epaisseur=0.012, hauteur=0.022):
    """Mâchoire de pince, pivot à sa base (z = 0 local), ouverte vers le côté `cote`."""
    p = Piece(nom)
    p.boite(epaisseur, hauteur, longueur, c, pos=(cote * 0.008, -hauteur / 2, -longueur / 2))
    p.boite(0.014, hauteur, 0.014, c, pos=(cote * 0.002, -hauteur / 2, -longueur + 0.007))  # bec replié
    return p


def pince():
    m = Modele('outil_pince')
    p = Piece('corps')
    p.boite(0.036, 0.035, 0.13, 'jaune', pos=(0, 0.05, 0.035))  # tête de poignée
    p.boite(0.034, 0.09, 0.045, 'jaune', pos=(0, -0.005, 0.07), rot=(-0.3, 0, 0))  # crosse
    p.boite(0.014, 0.045, 0.02, 'jaune', pos=(0, 0.01, 0.0), rot=(0.4, 0, 0))  # gâchette
    manche(p, 0.70, -0.02, 'metal', r=0.011, y=0.068)
    p.boite(0.03, 0.03, 0.03, 'sombre', pos=(0, 0.053, -0.71))  # tête des mâchoires
    m.ajouter(p)
    for nom, cote in (('machoire_gauche', -1), ('machoire_droite', 1)):
        piv = (cote * 0.008, 0.08, -0.72)
        o = m.ajouter(machoire(nom, cote, 'sombre'), pivot=piv, local=True)
        m.mobile(o, 'rotation', 'y', piv)
        animer(o, 'pincer', oscillation([-cote * 0.22, 0.05 * cote, 0.05 * cote, -cote * 0.22], 0.8), 'rotation', 'y')
    return m


def telescopique():
    m = Modele('outil_telescopique')
    p = Piece('corps')
    p.cylindre(0.02, 0.022, 0.13, 'jaune', seg=6, pos=(0, 0.04, 0.02), axe='z')  # poignée
    p.boite(0.014, 0.035, 0.03, 'jaune', pos=(0, 0.0, -0.015), rot=(0.3, 0, 0))  # gâchette
    manche(p, 0.66, -0.045, 'metal', r=0.016, y=0.04)
    bague(p, -0.69, 'jaune', r=0.021, long=0.035, y=0.04)  # bague de serrage
    m.ajouter(p)
    s = Piece('segment')
    s.cylindre(0.011, 0.011, 0.62, 'metal', seg=6, pos=(0, 0.04, -1.0), axe='z')
    s.boite(0.026, 0.026, 0.03, 'metal', pos=(0, 0.027, -1.32))
    seg_obj = m.ajouter(s, pivot=(0, 0.04, -0.69))
    m.mobile(seg_obj, 'translation', 'z', (0, 0.04, -0.69))
    animer(seg_obj, 'attraper', oscillation([0.08, 0, 0, 0.08], 1.0), 'position', 'z')
    for nom, cote in (('machoire_gauche', -1), ('machoire_droite', 1)):
        piv = (cote * 0.008, 0.052, -1.335)
        o = m.ajouter(machoire(nom, cote, 'jaune', longueur=0.08, hauteur=0.024), pivot=piv, parent=seg_obj, local=True)
        m.mobile(o, 'rotation', 'y', piv)
        animer(o, 'attraper', oscillation([-cote * 0.12, -cote * 0.12, 0.05 * cote, -cote * 0.12], 1.0), 'rotation', 'y')
    return m


def pince_pro():
    m = Modele('outil_pince_pro')
    p = Piece('corps')
    p.cylindre(0.017, 0.02, 0.15, 'orange', seg=6, pos=(0, 0.025, 0.0), axe='z')  # poignée
    p.boite(0.012, 0.02, 0.03, 'orange', pos=(0, 0.002, -0.06), rot=(0.4, 0, 0))  # gâchette
    manche(p, 0.98, -0.075, 'orange', r=0.009, y=0.03, seg=5)
    p.cylindre(0.013, 0.013, 0.03, 'metal', seg=6, pos=(0, 0.03, -1.065), axe='z')
    m.ajouter(p)
    for nom, cote in (('machoire_gauche', -1), ('machoire_droite', 1)):
        piv = (cote * 0.006, 0.04, -1.08)
        o = m.ajouter(machoire(nom, cote, 'metal', longueur=0.075, epaisseur=0.01, hauteur=0.02), pivot=piv, local=True)
        m.mobile(o, 'rotation', 'y', piv)
        animer(o, 'attraper', oscillation([-cote * 0.2, 0.04 * cote, 0.04 * cote, -cote * 0.2], 0.6), 'rotation', 'y')
    return m


def pince_double():
    m = Modele('outil_pince_double')
    p = Piece('corps')
    for x in (-0.07, 0.07):
        p.cylindre(0.015, 0.015, 0.93, 'bois', seg=6, pos=(x, 0.035, -0.445), axe='z')
    p.boite(0.18, 0.03, 0.035, 'bois', pos=(0, 0.02, 0.015))  # poignée transversale
    p.boite(0.18, 0.025, 0.03, 'bois', pos=(0, 0.022, -0.45))  # entretoise
    p.boite(0.2, 0.03, 0.035, 'metal', pos=(0, 0.02, -0.905))  # traverse des mâchoires
    m.ajouter(p)
    for nom, x, cote in (('machoires_gauche', -0.07, -1), ('machoires_droite', 0.07, 1)):
        piv = (x, 0.07, -0.92)
        o = m.ajouter(machoire(nom, cote, 'metal', longueur=0.075, epaisseur=0.012, hauteur=0.035), pivot=piv, local=True)
        m.mobile(o, 'rotation', 'y', piv)
        animer(o, 'attraper', oscillation([-cote * 0.15, cote * 0.25, cote * 0.25, -cote * 0.15], 0.9), 'rotation', 'y')
    return m


# ---------------------------------------------------------------- outils à manche
def rateau():
    m = Modele('outil_rateau')
    p = Piece('rateau')
    manche(p, 1.45, 0.1, 'bois', r=0.018, y=0.1)
    p.boite(0.6, 0.04, 0.05, 'bois', pos=(0, 0.07, -1.43))  # traverse
    p.boite(0.12, 0.03, 0.12, 'bois', pos=(0, 0.08, -1.37), rot=(0, PI / 4, 0))  # renfort
    for i in range(9):
        x = -0.27 + i * 0.0675
        p.boite(0.012, 0.08, 0.012, 'metal', pos=(x, 0.0, -1.445))
    m.ajouter(p)
    animer(m.racine, 'ratisser', oscillation([0, 0.18, 0], 1.0), 'position', 'z')
    return m


def pelle():
    m = Modele('outil_pelle')
    p = Piece('pelle')
    p.boite(0.12, 0.025, 0.03, 'bois', pos=(0, 0.017, 0.035))  # poignée en T
    manche(p, 0.88, 0.03, 'bois', r=0.016, y=0.03)
    p.cylindre(0.02, 0.024, 0.08, 'metal', seg=6, pos=(0, 0.028, -0.87), axe='z')  # douille
    lame = [(-0.1, 0.0), (0.1, 0.0), (0.12, -0.2), (0.06, -0.27), (-0.06, -0.27), (-0.12, -0.2)]
    p.prisme([(x, z - 0.9) for x, z in lame], 0.004, 0.016, 'metal')
    m.ajouter(p)
    animer(m.racine, 'pelleter', oscillation([0, -0.25, 0.2, 0], 1.0), 'rotation', 'x')
    return m


def pique():
    m = Modele('outil_pique')
    p = Piece('pique')
    # poignée en D verticale
    p.boite(0.03, 0.11, 0.018, 'bois', pos=(0, 0.0, 0.045))
    p.boite(0.03, 0.018, 0.06, 'bois', pos=(0, 0.11, 0.025))
    manche(p, 0.92, 0.0, 'bois', r=0.012, y=0.115, seg=5)
    p.cylindre(0.004, 0.014, 0.1, 'metal', seg=5, pos=(0, 0.115, -0.96), axe='z')  # pointe
    m.ajouter(p)
    animer(m.racine, 'piquer', oscillation([0, -0.15, 0], 0.6), 'position', 'z')
    return m


def crochet():
    m = Modele('outil_crochet')
    p = Piece('crochet')
    manche(p, 0.8, 0.04, 'bois', r=0.016, y=0.04)
    bague(p, -0.77, 'metal', r=0.02, long=0.05, y=0.04)
    p.cylindre(0.008, 0.008, 0.04, 'metal', seg=5, pos=(0, 0.04, -0.81), axe='z')
    # crochet arrondi incliné vers le haut et le côté
    p.tore(0.065, 0.012, 'metal', seg=8, seg_tube=4, arc=1.3 * PI, pos=(0.065, 0.045, -0.83),
           rot=(0, PI, 0.58))
    m.ajouter(p)
    animer(m.racine, 'fouiller', oscillation([0, 0.3, -0.2, 0], 1.0), 'rotation', 'z')
    return m


def trident_corail():
    m = Modele('outil_trident_corail')
    p = Piece('trident')
    manche(p, 1.12, 0.06, 'corail', r=0.021, y=0.05)
    p.boite(0.27, 0.035, 0.04, 'corail', pos=(0, 0.035, -1.08))  # traverse
    for x in (-0.12, 0.0, 0.12):
        p.boite(0.03, 0.03, 0.06, 'corail', pos=(x * 0.9, 0.037, -1.12))
        p.cylindre(0.0, 0.02, 0.17, 'corailFonce', seg=5, pos=(x, 0.052, -1.2 - (0.02 if x == 0 else 0)), axe='z',
                   rot=(0, -x * 0.8, 0))
    # petites branches de corail qui poussent sur le manche
    for z, cote, h in ((-0.95, 1, 0.1), (-0.85, -1, 0.07), (-0.7, 1, 0.06), (-0.9, -1, -0.06)):
        haut = h > 0
        p.cylindre(0.012, 0.004, abs(h), 'corail', seg=4, pos=(cote * 0.02, 0.05 + h / 2, z),
                   axe='y', rot=(0, 0, -cote * 0.35 * (1 if haut else -1)))
        p.boule(0.012, 'corailFonce', pos=(cote * (0.02 + abs(h) * 0.35), 0.05 + h, z), subdiv=1)
    m.ajouter(p)
    animer(m.racine, 'piquer', oscillation([0, -0.2, 0], 0.6), 'position', 'z')
    return m


# ---------------------------------------------------------------- filets
def epuisette_generique(id_modele, anim, manche_c, cercle_c, poche_c, R, r_cercle, z_cercle,
                        long_manche, profondeur_poche, seg=12, deco=None, recul=0.06):
    m = Modele(id_modele)
    p = Piece('manche')
    manche(p, long_manche, recul, manche_c, r=0.018, y=0.05)
    bague(p, recul - long_manche + 0.01, cercle_c, r=0.022, long=0.04)
    if deco:
        deco(p)
    p.tore(R, r_cercle, cercle_c, seg=seg, seg_tube=4, pos=(0, 0.05, z_cercle))
    p.cylindre(0.014, 0.014, abs(z_cercle + R - (recul - long_manche)) + 0.02, cercle_c, seg=5,
               pos=(0, 0.05, (recul - long_manche + z_cercle + R) / 2), axe='z')
    m.ajouter(p)
    poche = Piece('poche')
    poche.tour([(R - 0.01, 0.05), (R * 0.72, 0.05 - profondeur_poche * 0.55), (R * 0.2, 0.05 - profondeur_poche)],
               poche_c + '|double', seg=seg, pos=(0, 0, z_cercle), axe='y', bouchons=False)
    poche.deformer(lambda v: (v[0], v[1], v[2] + (0.05 - v[1]) * 0.25))  # la poche traîne vers l'arrière
    m.ajouter(poche)
    animer(m.racine, anim[0], anim[1], 'rotation', anim[2])
    return m


def filet():
    return epuisette_generique('outil_filet', ('balayer', oscillation([0, 0.35, -0.35, 0], 1.2), 'y'),
                               'bois', 'metal', 'dechetFilet', R=0.28, r_cercle=0.018, z_cercle=-1.08,
                               long_manche=0.8, profondeur_poche=0.3)


def epuisette():
    return epuisette_generique('outil_epuisette', ('repecher', oscillation([0, -0.45, 0.1, 0], 1.0), 'x'),
                               'bois', 'metal', 'lagon', R=0.2, r_cercle=0.014, z_cercle=-1.26,
                               long_manche=1.08, profondeur_poche=0.25, seg=10)


def filet_tortues():
    def deco(p):  # bagues dorées et écaille de tortue à la jonction
        for z in (-0.2, -0.5):
            bague(p, z, 'jaune', r=0.024, long=0.025)
        p.boule(0.035, 'jaune', pos=(0, 0.075, -0.72), ech=(1.0, 0.45, 1.25), subdiv=1)
    return epuisette_generique('outil_filet_tortues', ('ramasser', oscillation([0, -0.5, 0], 1.0), 'x'),
                               'boisFonce', 'jaune', 'feuillage', R=0.36, r_cercle=0.022, z_cercle=-1.13,
                               long_manche=0.78, profondeur_poche=0.4, seg=14, deco=deco, recul=0.02)


# ---------------------------------------------------------------- tamis et crible
def tamis():
    m = Modele('outil_tamis')
    p = Piece('tamis')
    p.tore(0.31, 0.05, 'bois', seg=12, seg_tube=4, pos=(0, 0.035, 0))
    for i in (-1, 0, 1):
        long = 0.6 if i == 0 else 0.52
        p.boite(long, 0.008, 0.008, 'metal', pos=(0, 0.02, i * 0.15))
        p.boite(0.008, 0.008, long, 'metal', pos=(i * 0.15, 0.028, 0))
    for x in (-0.32, 0.32):
        p.boite(0.06, 0.03, 0.06, 'bois', pos=(x, 0.02, 0))
    m.ajouter(p)
    m.origine = 'centre du tamis (entre les deux poignées)'
    animer(m.racine, 'tamiser', oscillation([0, 0.03, -0.03, 0.03, -0.03, 0], 0.8), 'position', 'x')
    return m


def crible():
    m = Modele('outil_crible')
    p = Piece('crible')
    for z in (-0.23, 0.23):
        p.boite(0.6, 0.06, 0.04, 'bois', pos=(0, 0.0, z))
    for x in (-0.28, 0.28):
        p.boite(0.04, 0.06, 0.42, 'bois', pos=(x, 0.0, 0))
    for i in range(5):
        p.boite(0.008, 0.008, 0.42, 'metal', pos=(-0.2 + i * 0.1, 0.012, 0))
    for i in range(3):
        p.boite(0.52, 0.008, 0.008, 'metal', pos=(0, 0.02, -0.12 + i * 0.12))
    for x in (-0.33, 0.33):
        p.boite(0.06, 0.03, 0.08, 'bois', pos=(x, 0.015, 0))
    m.ajouter(p)
    m.origine = 'centre du crible (entre les deux poignées)'
    animer(m.racine, 'secouer', oscillation([0, 0.04, -0.04, 0.04, 0], 0.6), 'position', 'x')
    return m


# ---------------------------------------------------------------- portés
def sac():
    m = Modele('outil_sac')
    p = Piece('sac')
    v = p.boite(0.42, 0.42, 0.22, 'bleuVif', pos=(0, -0.55, 0))
    # toile souple : le bas un peu plus large, le haut pincé
    p.deformer(lambda c: (c[0] * (0.92 if c[1] > -0.3 else 1.07), c[1], c[2] * (0.85 if c[1] > -0.3 else 1.1)), v)
    # logo de recyclage sur la face avant (-Z) : trois flèches en triangle
    for k in range(3):
        a = PI / 2 + k * 2 * PI / 3
        b = a + 2 * PI / 3
        x0, y0 = math.cos(a) * 0.06, -0.34 + math.sin(a) * 0.06
        x1, y1 = math.cos(b) * 0.06, -0.34 + math.sin(b) * 0.06
        angle = math.atan2(y1 - y0, x1 - x0)
        p.boite(0.075, 0.016, 0.006, 'blancCasse', pos=((x0 * 0.6 + x1 * 0.4), (y0 * 0.6 + y1 * 0.4), -0.112),
                rot=(0, 0, angle), base=False)
        p.cylindre(0.017, 0.017, 0.006, 'blancCasse', seg=3, pos=(x0 * 0.15 + x1 * 0.85, y0 * 0.15 + y1 * 0.85, -0.112),
                   axe='z', rot=(0, 0, angle - PI / 2))
    for zz in (-0.07, 0.07):
        p.tore(0.1, 0.012, 'blancCasse', seg=6, seg_tube=4, arc=PI, pos=(0, -0.12, zz), rot=(-PI / 2, 0, 0))
    m.ajouter(p)
    return m


def seau():
    m = Modele('outil_seau')
    p = Piece('seau')
    p.tour([(0.115, 0.0), (0.15, 0.25), (0.157, 0.255), (0.157, 0.28), (0.142, 0.28), (0.105, 0.025)],
           'ocean', seg=10, axe='y')
    for f in p.bm.faces:  # fond intérieur un peu plus sombre
        if len(f.verts) == 10 and f.calc_center_median().y > 0.01:
            f.material_index = p._index('oceanProfond')
    for x in (-0.152, 0.152):
        p.boite(0.012, 0.03, 0.03, 'metal', pos=(x, 0.215, 0))
    p.tore(0.152, 0.007, 'metal', seg=8, seg_tube=3, arc=PI, pos=(0, 0.225, 0), rot=(-0.467, 0, 0))  # anse rabattue
    m.ajouter(p)
    return m


def hotte():
    m = Modele('outil_hotte')
    p = Piece('hotte')
    profil = [(0.15, 0.0), (0.165, 0.12), (0.18, 0.24), (0.192, 0.36), (0.205, 0.48), (0.21, 0.6),
              (0.19, 0.6), (0.135, 0.03)]
    # osier tressé : bandes claires et foncées alternées
    p.tour(profil, 'bois', seg=10, axe='y',
           couleurs=['boisFonce', 'bois', 'boisFonce', 'bois', 'boisFonce', 'boisFonce', 'boisFonce'])
    for x in (-0.09, 0.09):  # bretelles en bois, côté dos (+Z)
        p.boite(0.035, 0.42, 0.02, 'boisFonce', pos=(x, 0.1, 0.205), rot=(-0.06, 0, 0))
        p.boite(0.035, 0.02, 0.05, 'boisFonce', pos=(x, 0.5, 0.2))
    m.ajouter(p)
    return m


def aspirateur_dos():
    m = Modele('outil_aspirateur_dos')
    p = Piece('reservoir')
    p.boite(0.34, 0.28, 0.2, 'orange', pos=(0, 0.04, 0.47))
    p.boite(0.3, 0.04, 0.18, 'orange', pos=(0, 0.32, 0.47))
    p.cylindre(0.06, 0.06, 0.04, 'sombre', seg=8, pos=(0.07, 0.36, 0.47), axe='y')  # bouchon
    for x in (-0.1, 0.1):  # sangles
        p.boite(0.04, 0.3, 0.015, 'sombre', pos=(x, 0.05, 0.578))
    p.boite(0.36, 0.03, 0.06, 'sombre', pos=(0, 0.04, 0.47))  # ceinture basse
    m.ajouter(p)
    t = Piece('tuyau')
    # tuyau annelé : anneaux larges et étroits alternés, de la poignée (z ≈ 0,05) au réservoir
    profil = []
    for i in range(9):
        z = 0.06 + i * 0.035
        profil.append((0.032 if i % 2 else 0.027, z))
    t.tour(profil, 'sombre', seg=6, axe='z', bouchons=False)
    t.deformer(lambda c: (c[0], c[1] + 0.07 + max(0, c[2] - 0.06) * 0.35, c[2]))
    m.ajouter(t)
    b = Piece('buse')
    b.cylindre(0.024, 0.024, 0.12, 'metal', seg=6, pos=(0, 0.06, 0.0), axe='z')  # poignée
    b.boite(0.02, 0.04, 0.03, 'sombre', pos=(0, 0.0, -0.01), rot=(0.3, 0, 0))  # gâchette
    b.cylindre(0.02, 0.02, 0.52, 'metal', seg=6, pos=(0, 0.06, -0.32), axe='z')
    bec = [(-0.03, 0.0), (0.03, 0.0), (0.15, -0.1), (0.15, -0.12), (-0.15, -0.12), (-0.15, -0.1)]
    b.prisme([(x, z - 0.58) for x, z in bec], 0.01, 0.07, 'sombre')
    bo = m.ajouter(b)
    m.mobile(bo, 'rotation', 'x', (0, 0, 0))
    animer(bo, 'aspirer', oscillation([0, 0.04, -0.02, 0.04, 0], 0.5), 'rotation', 'x')
    return m


# ---------------------------------------------------------------- à roues
def roue(nom, r, largeur, seg=10, moyeu='metal', pneu='sombre'):
    """Roue le long de X (axe de rotation X), centrée sur son axe."""
    p = Piece(nom)
    p.tour([(r * 0.7, -largeur / 2), (r, -largeur * 0.3), (r, largeur * 0.3), (r * 0.7, largeur / 2)],
           pneu, seg=seg, axe='x')
    p.cylindre(r * 0.35, r * 0.35, largeur * 1.15, moyeu, seg=6, axe='x')
    return p


def brouette():
    m = Modele('outil_brouette')
    p = Piece('caisse')
    v = p.boite(0.38, 0.26, 0.55, 'feuillage', pos=(0, 0.25, -0.05))
    # caisse évasée : le haut s'ouvre, l'avant penche vers la roue
    p.deformer(lambda c: (c[0] * (1.45 if c[1] > 0.4 else 1.0), c[1],
                          c[2] * (1.3 if c[1] > 0.4 else 1.0) - (0.1 if c[1] > 0.4 and c[2] < -0.1 else 0)), v)
    for f in p.bm.faces:
        if f.normal.y > 0.9 and f.calc_center_median().y > 0.45:
            f.material_index = p._index('feuillageFonce')  # intérieur
    for x in (-0.22, 0.22):
        # brancard : de l'axe de la roue jusqu'aux poignées
        a, b = (x * 0.55, 0.18, -0.6), (x, 0.53, 0.88)
        long = math.dist(a, b)
        pente = math.atan2(b[1] - a[1], b[2] - a[2])
        ouverture = math.atan2(b[0] - a[0], b[2] - a[2])
        p.cylindre(0.02, 0.02, long, 'bois', seg=5, pos=tuple((a[i] + b[i]) / 2 for i in range(3)), axe='z',
                   rot=(-pente, ouverture, 0))
        p.boite(0.03, 0.28, 0.03, 'sombre', pos=(x * 0.9, 0.0, 0.42))  # pieds
    m.ajouter(p)
    piv = (0, 0.18, -0.6)
    r = m.ajouter(roue('roue', 0.18, 0.08), pivot=piv, local=True)
    m.mobile(r, 'rotation', 'x', piv)
    animer(r, 'rouler', [(0, 0), (1.0, -2 * PI)], 'rotation', 'x', lineaire=True)
    return m


def chariot():
    m = Modele('outil_chariot')
    p = Piece('chariot')
    v = p.boite(0.7, 0.3, 0.86, 'ocean', pos=(0, 0.3, -0.03))
    p.deformer(lambda c: (c[0] * (1.06 if c[1] > 0.5 else 1.0), c[1], c[2] * (1.04 if c[1] > 0.5 else 1.0)), v)
    for f in p.bm.faces:
        if f.normal.y > 0.9 and f.calc_center_median().y > 0.5:
            f.material_index = p._index('oceanProfond')  # intérieur
    p.cylindre(0.02, 0.02, 0.98, 'metal', seg=6, pos=(0, 0.22, 0.05), axe='x')  # essieu
    for x in (-0.25, 0.25):  # poignée de poussée en U
        p.cylindre(0.015, 0.015, 0.28, 'metal', seg=5, pos=(x, 0.57, 0.45), axe='y', rot=(-0.35, 0, 0))
    p.cylindre(0.016, 0.016, 0.54, 'metal', seg=6, pos=(0, 0.69, 0.495), axe='x')
    p.boite(0.04, 0.3, 0.04, 'metal', pos=(0, 0.0, -0.4))  # béquille avant
    m.ajouter(p)
    for nom, x in (('roue_gauche', -0.47), ('roue_droite', 0.47)):
        piv = (x, 0.22, 0.05)
        o = m.ajouter(roue(nom, 0.22, 0.18, seg=10), pivot=piv, local=True)
        m.mobile(o, 'rotation', 'x', piv)
        animer(o, 'rouler', [(0, 0), (1.2, -2 * PI)], 'rotation', 'x', lineaire=True)
    return m


# ---------------------------------------------------------------- portés sur soi
def bottes():
    m = Modele('outil_bottes')
    p = Piece('bottes')
    for x in (-0.09, 0.09):
        p.tour([(0.06, 0.06), (0.066, 0.43), (0.07, 0.46), (0.07, 0.5), (0.062, 0.5)], 'dechetFilet', seg=8,
               pos=(x, 0, 0.05), axe='y', couleurs=['dechetFilet', 'sombre', 'sombre', 'sombre'])
        p.boite(0.12, 0.1, 0.22, 'dechetFilet', pos=(x, 0.025, -0.04))  # pied
        p.boite(0.105, 0.05, 0.06, 'dechetFilet', pos=(x, 0.025, -0.165), rot=(0.5, 0, 0))  # bout arrondi
        p.boite(0.13, 0.03, 0.31, 'sombre', pos=(x, 0.0, -0.015))  # semelle
    m.ajouter(p)
    return m


def baudrier():
    m = Modele('outil_baudrier')
    p = Piece('baudrier')
    v = p.tore(0.15, 0.018, 'rouge', seg=8, seg_tube=4, pos=(0, 0.115, 0))
    p.deformer(lambda c: (c[0] * 1.22, c[1], c[2] * 0.75), v)  # ceinture ovale
    for x in (-0.09, 0.09):  # tours de cuisse
        p.tore(0.065, 0.016, 'rouge', seg=6, seg_tube=4, pos=(x, -0.06, 0.0), rot=(0.9, 0, 0))
    for x in (-0.06, 0.06):  # mousquetons
        p.tore(0.026, 0.006, 'jaune', seg=5, seg_tube=3, pos=(x, 0.03, -0.1), rot=(PI / 2, 0, 0))
    p.tore(0.125, 0.02, 'blancCasse', seg=8, seg_tube=4, pos=(0.0, -0.02, 0.03), rot=(PI / 2, 0, 0))  # corde
    m.ajouter(p)
    # origine au centre de la boîte
    return m


def gant_gardien():
    m = Modele('outil_gant_gardien')
    p = Piece('gant')
    p.cylindre(0.05, 0.055, 0.11, 'jaune', seg=8, pos=(0, 0.0, 0.145), axe='z', ech=(1.25, 0.8))  # poignet en cuir
    p.boite(0.12, 0.05, 0.11, 'metal', pos=(0, -0.03, 0.04))  # dos de la main
    for i, z in enumerate((0.11, 0.075)):  # plaques articulées
        p.boite(0.13 - i * 0.01, 0.018, 0.05, 'metal', pos=(0, 0.015 + i * 0.006, z), rot=(-0.12, 0, 0))
    p.boite(0.03, 0.03, 0.07, 'metal', pos=(-0.07, -0.025, 0.03), rot=(0, 0.5, 0))  # pouce
    m.ajouter(p)
    d = Piece('doigts')
    for x in (-0.042, -0.014, 0.014, 0.042):
        d.boite(0.024, 0.026, 0.075, 'metal', pos=(x, -0.028, -0.055))
        d.boite(0.022, 0.024, 0.07, 'metal', pos=(x, -0.03, -0.13), rot=(-0.15, 0, 0))
        d.cylindre(0.0, 0.011, 0.03, 'metal', seg=4, pos=(x, -0.022, -0.178), axe='z')  # griffe
        d.boite(0.014, 0.008, 0.014, 'jaune', pos=(x, -0.003, -0.02))  # rivets dorés
    piv = (0, 0.0, -0.015)
    o = m.ajouter(d, pivot=piv)
    m.mobile(o, 'rotation', 'x', piv)
    animer(o, 'saisir', oscillation([0, -0.9, -0.9, 0], 0.9), 'rotation', 'x')
    return m


MODELES = [mains, pince, gants, rateau, sac, filet, tamis, aspirateur_dos, bottes, baudrier,
           filet_tortues, trident_corail, gant_gardien, pelle, pique, seau, telescopique, pince_double,
           brouette, crible, pince_pro, chariot, crochet, hotte, epuisette]
